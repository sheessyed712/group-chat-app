import Message from "../models/Message.js";
import User from "../models/User.js";
import { uploadToS3 } from "../services/s3Service.js";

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
      UserId: userId,
      GroupId: null
    });

    const formattedMessage = {
      id: savedMessage.id,
      message: savedMessage.message,
      mediaUrl: null,
      mediaType: null,
      userId: savedMessage.UserId,
      senderName: req.user.name,
      createdAt: savedMessage.createdAt
    };

    const io = req.app.get("io");
    io.emit("new_message", formattedMessage);

    res.status(201).json({ message: "Message sent.", data: formattedMessage });
  } catch (error) {
    console.error("Send Message Error:", error);
    res.status(500).json({ message: "Failed to save message." });
  }
};

// POST /api/chat/upload - Upload media to S3 & broadcast via Socket.IO
export const uploadMediaMessage = async (req, res) => {
  try {
    const file = req.file;
    const { roomId = null, groupId = null, caption = "" } = req.body;
    const userId = req.user.userId;

    if (!file) {
      return res.status(400).json({ message: "No file uploaded." });
    }

    // 1. Upload file to AWS S3
    const mediaUrl = await uploadToS3(file);
    const mediaType = file.mimetype;

    // 2. Save to MySQL (for General Chat or named Group Chat)
    let savedMessage = null;
    if (!roomId || groupId) {
      savedMessage = await Message.create({
        message: caption.trim() || file.originalname,
        mediaUrl,
        mediaType,
        UserId: userId,
        GroupId: groupId ? Number(groupId) : null
      });
    }

    const payload = {
      id: savedMessage ? savedMessage.id : Date.now(),
      roomId: roomId || null,
      groupId: groupId ? Number(groupId) : null,
      message: caption.trim() || file.originalname,
      mediaUrl,
      mediaType,
      userId,
      senderName: req.user.name,
      createdAt: savedMessage ? savedMessage.createdAt : new Date().toISOString()
    };

    // 3. Broadcast to the specific room or to all users in General Chat
    const io = req.app.get("io");
    if (roomId) {
      io.to(roomId).emit("new_message", payload);
    } else {
      io.emit("new_message", payload);
    }

    return res.status(201).json({
      message: "Media shared successfully.",
      data: payload
    });
  } catch (error) {
    console.error("Media Upload Error:", error);
    return res.status(500).json({ message: "Failed to upload media to S3." });
  }
};

// GET /api/chat/messages
export const getMessages = async (req, res) => {
  try {
    const rawMessages = await Message.findAll({
      where: { GroupId: null },
      include: [{ model: User, attributes: ["id", "name"] }],
      order: [["createdAt", "ASC"]]
    });

    const messages = rawMessages.map((msg) => ({
      id: msg.id,
      message: msg.message,
      mediaUrl: msg.mediaUrl,
      mediaType: msg.mediaType,
      userId: msg.UserId,
      senderName: msg.User ? msg.User.name : "Unknown",
      createdAt: msg.createdAt
    }));

    res.status(200).json({ success: true, messages });
  } catch (error) {
    console.error("Get Messages Error:", error);
    res.status(500).json({ message: "Failed to fetch messages." });
  }
};