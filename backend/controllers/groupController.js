import Group from "../models/Group.js";
import User from "../models/User.js";
import Message from "../models/Message.js";

// POST /api/groups - Create a new group & add creator + optional member emails
export const createGroup = async (req, res) => {
  try {
    const { name, memberEmails = [] } = req.body;
    const creatorId = req.user.userId;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Group name is required." });
    }

    const group = await Group.create({
      name: name.trim(),
      createdBy: creatorId
    });

    // Always add creator
    const creator = await User.findByPk(creatorId);
    await group.addUser(creator);

    // Add valid invited members by email
    if (Array.isArray(memberEmails) && memberEmails.length > 0) {
      const normalizedEmails = memberEmails
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);

      const members = await User.findAll({
        where: { email: normalizedEmails }
      });

      if (members.length > 0) {
        await group.addUsers(members);
      }
    }

    // Notify connected clients to refresh their group list
    const io = req.app.get("io");
    io.emit("group_created", { id: group.id, name: group.name });

    return res.status(201).json({
      message: "Group created successfully.",
      group
    });
  } catch (error) {
    console.error("Create Group Error:", error);
    return res.status(500).json({ message: "Failed to create group." });
  }
};

// GET /api/groups - Get all groups the current user is a member of
export const getMyGroups = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.userId, {
      include: [
        {
          model: Group,
          attributes: ["id", "name", "createdBy"],
          through: { attributes: [] }
        }
      ]
    });

    return res.status(200).json({
      groups: user ? user.Groups : []
    });
  } catch (error) {
    console.error("Get Groups Error:", error);
    return res.status(500).json({ message: "Failed to fetch groups." });
  }
};

// GET /api/groups/:groupId/messages - Fetch message history for a specific group
export const getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;

    const rawMessages = await Message.findAll({
      where: { GroupId: groupId },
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
    groupId: msg.GroupId,
    createdAt: msg.createdAt
    }));

    return res.status(200).json({ messages });
  } catch (error) {
    console.error("Get Group Messages Error:", error);
    return res.status(500).json({ message: "Failed to fetch group messages." });
  }
};