import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { getPredictiveTyping, getSmartReplies } from "../controllers/aiController.js";

const router = express.Router();

router.post("/predict", authenticate, getPredictiveTyping);
router.post("/smart-replies", authenticate, getSmartReplies);

export default router;