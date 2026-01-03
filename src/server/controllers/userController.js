import pool from "../config/connect_to_database.js";

export const getCurrentUser = async (req, res) => {
  try {
    const userId = req.userId;

    const [users] = await pool.query(
      "SELECT id, username, email, phone, verified, created_date FROM users WHERE id = ?",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    res.json({ user: users[0] });
  } catch (error) {
    console.error("Erreur getCurrentUser:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const onlineUsers = new Map();

export const getOnlineUsers = async (req, res) => {
  try {
    // Convertir la Map en array
    const users = Array.from(onlineUsers.values()).map((user) => ({
      id: user.id,
      username: user.username,
    }));

    res.json({ users });
  } catch (error) {
    console.error("Erreur getOnlineUsers:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
