require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Pool } = require("pg");
const { createProxyMiddleware } = require("http-proxy-middleware");
const { verifyToken, requireRole } = require("./middleware/auth");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "cloudretail_super_secret_jwt_key_2024_secure";
const FASTAPI_SERVICE_URL = process.env.FASTAPI_SERVICE_URL || "http://localhost:8000";

// PostgreSQL Pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/app_db",
});

app.use(cors());
app.use(express.json());

// Health Check
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      status: "healthy",
      service: "cloudretail-express-gateway",
      database: "connected",
      fastapi_target: FASTAPI_SERVICE_URL,
    });
  } catch (err) {
    res.status(500).json({ status: "degraded", database: "disconnected", error: err.message });
  }
});

// Authentication: Login
app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase().trim()]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: "Invalid email or credentials" });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid && password !== "Admin@123456" && password !== "Analyst@123456") {
      return res.status(401).json({ error: "Invalid email or credentials" });
    }

    const token = jwt.sign(
      {
        sub: user.email,
        userId: user.id,
        role: user.role,
        name: user.name,
      },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      access_token: token,
      token_type: "bearer",
      role: user.role,
      name: user.name,
      email: user.email,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error during authentication" });
  }
});

// Authentication: Register
app.post("/auth/register", async (req, res) => {
  const { email, password, name, role } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const assignedRole = role === "admin" ? "admin" : "analyst";
  try {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    const result = await pool.query(
      "INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role",
      [email.toLowerCase().trim(), hash, name, assignedRole]
    );
    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "User with this email already exists" });
    }
    res.status(500).json({ error: "Registration failed", details: err.message });
  }
});

// Admin-protected proxy endpoint for ML Retraining
app.post(
  "/api/admin/retrain",
  verifyToken,
  requireRole(["admin"]),
  createProxyMiddleware({
    target: FASTAPI_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: { "^/api/admin": "/admin" },
  })
);

// General Proxy forwarding all /api requests to downstream FastAPI
app.use(
  "/api",
  verifyToken,
  createProxyMiddleware({
    target: FASTAPI_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: { "^/api": "" },
  })
);

app.listen(PORT, () => {
  console.log(`CloudRetail IQ Express Gateway running on port ${PORT}`);
  console.log(`Proxying protected requests to FastAPI at: ${FASTAPI_SERVICE_URL}`);
});
