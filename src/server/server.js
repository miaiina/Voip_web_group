import "./config/env.js";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import { setupSocketHandlers } from "./socket/socketHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT ?? 3000;
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(express.static(join(__dirname, "../client")));

// Routes HTTP
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

app.get("/", (req, res) => {
  res.sendFile(join(__dirname, "../client/login.html"));
});

setupSocketHandlers(io);

httpServer.listen(PORT, () => {
  console.log(`
    SERVEUR VOIP DÉMARRÉ             
    HTTP    : http://localhost:${PORT}   
    Socket  : ws://localhost:${PORT}     
  `);
});
