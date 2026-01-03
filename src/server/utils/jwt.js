import jwt from "jsonwebtoken";

export const generateToken = (userId, username = null) => {
  const payload = { id: userId };
  if (username) payload.username = username;

  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "24h" });
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }
};
