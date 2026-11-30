import Message from "../models/Message.js";
import User from "../models/User.js";

// POST /api/chat/messages
export const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user.userId;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message content cannot be empty." });
    }

    const savedMessage = await Message.create({
      message: message.trim(),
      UserId: userId
    });

    const formattedMessage = {
      id: savedMessage.id,
      message: savedMessage.message,
      userId: savedMessage.UserId,
      senderName: req.user.name,
      createdAt: savedMessage.createdAt
    };

    // Broadcast message live to all connected WebSocket clients
    const io = req.app.get("io");
    io.emit("new_message", formattedMessage);

    res.status(201).json({
      message: "Message sent successfully.",
      data: formattedMessage
    });
  } catch (error) {
    console.error("Send Message Error:", error);
    res.status(500).json({ message: "Failed to save message." });
  }
};

// GET /api/chat/messages
export const getMessages = async (req, res) => {
  try {
    const rawMessages = await Message.findAll({
      include: [
        {
          model: User,
          attributes: ["id", "name"]
        }
      ],
      order: [["createdAt", "ASC"]]
    });

    const messages = rawMessages.map((msg) => ({
      id: msg.id,
      message: msg.message,
      userId: msg.UserId,
      senderName: msg.User ? msg.User.name : "Unknown",
      createdAt: msg.createdAt
    }));

    res.status(200).json({
      success: true,
      messages
    });
  } catch (error) {
    console.error("Get Messages Error:", error);
    res.status(500).json({ message: "Failed to fetch messages." });
  }
};