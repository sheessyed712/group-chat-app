import express from "express";
import { sendMessage, getMessages } from "../controllers/chatController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/messages", authenticate, sendMessage);
router.get("/messages", authenticate, getMessages);

export default router;