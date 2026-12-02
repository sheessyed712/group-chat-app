import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import {
  createGroup,
  getMyGroups,
  getGroupMessages
} from "../controllers/groupController.js";

const router = express.Router();

router.post("/", authenticate, createGroup);
router.get("/", authenticate, getMyGroups);
router.get("/:groupId/messages", authenticate, getGroupMessages);

export default router;