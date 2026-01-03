import { Router } from "express";
import { authenticateToken } from "../middleware/auth.js";
import {
  getCurrentUser,
  getOnlineUsers,
} from "../controllers/userController.js";

const router = Router();

router.get("/me", authenticateToken, getCurrentUser);
router.get("/online", authenticateToken, getOnlineUsers);

export default router;
