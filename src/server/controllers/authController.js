import bcrypt from "bcrypt";
import pool from "../config/connect_to_database.js";
import { generateToken } from "../utils/jwt.js";

export const register = async (req, res) => {
  try {
    const { username, email, phone, password } = req.body;
    if (!username || !password || (!email && !phone)) {
      return res.status(400).json({
        error: "Username, password et email ou phone requis",
      });
    }

    const [dejaUser] = await pool.query(
      "SELECT * FROM users WHERE email = ? OR phone = ? OR username = ?",
      [email, phone, username]
    );

    if (dejaUser.length > 0) {
      return res.status(409).json({ error: "utilisateur déjà inscrit" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      "INSERT INTO users (username, email, phone, password) VALUES (?, ?, ?, ?)",
      [username, email || null, phone || null, hashedPassword]
    );

    const token = generateToken(result.insertId);

    res.status(201).json({
      message: "Utilisateur créé",
      token,
      user: {
        id: result.insertId,
        username,
        email,
        phone,
      },
    });
  } catch (error) {
    console.error("Erreur register:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res
        .status(400)
        .json({ error: "Identifiant et mot de passe requis" });
    }

    const [users] = await pool.query(
      "SELECT * FROM users WHERE email = ? OR phone = ? OR username = ?",
      [identifier, identifier, identifier]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: "Identifiants introuvable" });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ error: "Identifiants incorrects" });
    }
    const token = generateToken(user.id);

    res.json({
      message: "Connexion réussie",
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error("Erreur login:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
