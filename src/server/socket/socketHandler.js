import { verifyToken } from "../utils/jwt.js";
import { onlineUsers } from "../controllers/userController.js";
import { saveMessage } from "../controllers/messageController.js";
import pool from "../config/connect_to_database.js";

export const setupSocketHandlers = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Token manquant"));

    const decoded = verifyToken(token);
    if (!decoded) return next(new Error("Token invalide"));

    socket.userId = decoded.id;
    next();
  });

  io.on("connection", async (socket) => {
    console.log(`User ${socket.userId} connecté (${socket.id})`);

    try {
      // info utilisateur
      const [users] = await pool.query(
        "SELECT id, username FROM users WHERE id = ?",
        [socket.userId]
      );
      if (users.length === 0) return;

      const user = users[0];

      // Ajouter utilisateur en ligne
      onlineUsers.set(socket.userId, {
        id: user.id,
        username: user.username,
        socketId: socket.id,
      });

      // Envoyer la liste complète au nouveuau user
      socket.emit(
        "online_users",
        Array.from(onlineUsers.values()).map((u) => ({
          id: u.id,
          username: u.username,
        }))
      );

      // Informer les autres
      socket.broadcast.emit("user_online", {
        id: user.id,
        username: user.username,
      });

      console.log(`En ligne: ${onlineUsers.size}`);

      // message de groupe
      socket.on("send_global_message", async (data) => {
        try {
          const messageData = {
            userId: socket.userId,
            username: user.username,
            message: data.message,
            timestamp: new Date().toISOString(),
          };

          // receiverId NULL = groupe
          await saveMessage(socket.userId, null, data.message);

          // diffuser le mess à tout le monde
          io.emit("receive_message", messageData);
        } catch (error) {
          console.error("Erreur message global:", error);
        }
      });

      //message prive
      socket.on("send_private_message", async ({ to, message }) => {
        try {
          const target = onlineUsers.get(Number(to));

          const messageData = {
            userId: socket.userId,
            username: user.username,
            message,
            receiverId: Number(to),
            timestamp: new Date().toISOString(),
          };

          await saveMessage(socket.userId, Number(to), message);

          // Envoyer au destinataire
          if (target) {
            io.to(target.socketId).emit("receive_private_message", messageData);
          }

          socket.emit("receive_private_message", messageData);

          console.log(
            `Message privé de ${user.username} → User ${to}: ${message}`
          );
        } catch (error) {
          console.error("Erreur message privé:", error);
        }
      });

      // WEBRTC SIGNALING
      socket.on("call_user", ({ targetUserId, offer }) => {
        const target = onlineUsers.get(Number(targetUserId));
        if (!target) {
          socket.emit("call_error", { error: "Utilisateur hors ligne" });
          return;
        }

        io.to(target.socketId).emit("incoming_call", {
          from: socket.userId,
          fromUsername: user.username,
          offer,
        });
      });

      socket.on("answer_call", ({ targetUserId, answer }) => {
        const target = onlineUsers.get(Number(targetUserId));
        if (!target) return;

        io.to(target.socketId).emit("call_answered", {
          from: socket.userId,
          answer,
        });
      });

      socket.on("ice_candidate", ({ targetUserId, candidate }) => {
        const target = onlineUsers.get(Number(targetUserId));
        if (!target) return;

        io.to(target.socketId).emit("ice_candidate", {
          from: socket.userId,
          candidate,
        });
      });

      socket.on("end_call", ({ targetUserId }) => {
        const target = onlineUsers.get(Number(targetUserId));
        if (!target) return;

        io.to(target.socketId).emit("call_ended", {
          from: socket.userId,
        });
      });

      //deconnexion
      socket.on("disconnect", () => {
        console.log(` User ${socket.userId} déconnecté`);

        onlineUsers.delete(socket.userId);

        socket.broadcast.emit("user_offline", {
          id: socket.userId,
        });

        console.log(` En ligne: ${onlineUsers.size}`);
      });
    } catch (err) {
      console.error("Socket error:", err);
    }
  });
};
