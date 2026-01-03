import pool from "../config/connect_to_database.js";

export const getMessages = async (req, res) => {
  try {
    const userId = req.userId;
    const { receiverId } = req.query;

    console.log(
      " Récupération messages  :userId:",
      userId,
      "receiverId:",
      receiverId
    );

    let query, params;

    if (receiverId) {
      // Messages privés entre 2 utilisateurs
      query = `
        SELECT m.*, 
               s.username as sender_name,
               r.username as receiver_name
        FROM messages m
        JOIN users s ON m.sender_id = s.id
        LEFT JOIN users r ON m.receiver_id = r.id
        WHERE (m.sender_id = ? AND m.receiver_id = ?)
           OR (m.sender_id = ? AND m.receiver_id = ?)
        ORDER BY m.created_at ASC
        LIMIT 100
      `;
      params = [userId, receiverId, receiverId, userId];
    } else {
      // Messages de groupe
      query = `
        SELECT m.*, u.username as sender_name
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        WHERE m.receiver_id IS NULL
        ORDER BY m.created_at ASC
        LIMIT 100
      `;
      params = [];
    }

    const [messages] = await pool.query(query, params);
    console.log(` ${messages.length} messages récupérés`);
    res.json({ messages });
  } catch (error) {
    console.error(" Erreur récupération messages:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const saveMessage = async (senderId, receiverId, message) => {
  try {
    const query = `
      INSERT INTO messages (sender_id, receiver_id, message)
      VALUES (?, ?, ?)
    `;
    const [result] = await pool.query(query, [
      senderId,
      receiverId || null,
      message,
    ]);
    return result.insertId;
  } catch (error) {
    console.error("Erreur sauvegarde message:", error);
    throw error;
  }
};
