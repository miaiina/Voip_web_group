import { verifyToken } from "../utils/jwt.js";

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "token manquant" });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(403).json({ error: "Token invalide ou expiré" });
  }

  //  Créer un objet user complet
  req.user = {
    id: decoded.id,
    username: decoded.username,
  };
  req.userId = decoded.id;

  next();
};
