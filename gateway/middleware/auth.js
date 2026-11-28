const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "cloudretail_super_secret_jwt_key_2024_secure";

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or malformed Authorization header" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    // Append user headers for downstream FastAPI microservice
    req.headers["x-user-id"] = decoded.sub;
    req.headers["x-user-role"] = decoded.role;
    req.headers["x-user-name"] = decoded.name;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired JWT token", details: err.message });
  }
}

function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: "Forbidden: insufficient permissions",
        requiredRoles: allowedRoles,
        userRole: req.user ? req.user.role : "anonymous",
      });
    }
    next();
  };
}

module.exports = {
  verifyToken,
  requireRole,
};
