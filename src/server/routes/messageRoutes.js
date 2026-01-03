import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import { getMessages } from "../controllers/messageController.js";

const router = express.Router();

// Route pour récupérer les messages
router.get("/", authenticateToken, getMessages);

export default router;
