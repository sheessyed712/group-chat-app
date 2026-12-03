import Message from "../models/Message.js";
import {
  generatePredictiveSuggestions,
  generateSmartReplies
} from "../services/geminiService.js";

// Helper: Fetch the user's last 5 sent messages to personalize tone/emojis
const getUserRecentStyleSamples = async (userId) => {
  const recent = await Message.findAll({
    where: { UserId: userId },
    attributes: ["message"],
    order: [["createdAt", "DESC"]],
    limit: 5
  });
  return recent.map((m) => m.message).filter(Boolean);
};

// POST /api/ai/predict
export const getPredictiveTyping = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length < 2) {
      return res.status(200).json({ suggestions: [] });
    }

    const userStyleSamples = await getUserRecentStyleSamples(req.user.userId);
    const suggestions = await generatePredictiveSuggestions(text, userStyleSamples);

    return res.status(200).json({ suggestions: suggestions.slice(0, 3) });
  } catch (error) {
    console.error("Predictive Typing Error:", error.message);
    // Fail gracefully with empty array so typing UX is never interrupted
    return res.status(200).json({ suggestions: [] });
  }
};

// POST /api/ai/smart-replies
export const getSmartReplies = async (req, res) => {
  try {
    const { incomingMessage } = req.body;
    if (!incomingMessage || !incomingMessage.trim()) {
      return res.status(200).json({ replies: [] });
    }

    const userStyleSamples = await getUserRecentStyleSamples(req.user.userId);
    const replies = await generateSmartReplies(incomingMessage, userStyleSamples);

    return res.status(200).json({ replies: replies.slice(0, 3) });
  } catch (error) {
    console.error("Smart Replies Error:", error.message);
    return res.status(200).json({ replies: [] });
  }
};