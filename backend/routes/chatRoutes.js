import express from "express";
import multer from "multer";
import { authenticate } from "../middleware/authMiddleware.js";
import {
  sendMessage,
  getMessages,
  uploadMediaMessage
} from "../controllers/chatController.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 } // 25 MB limit
});

router.post("/messages", authenticate, sendMessage);
router.get("/messages", authenticate, getMessages);
router.post("/upload", authenticate, upload.single("media"), uploadMediaMessage);

export default router;