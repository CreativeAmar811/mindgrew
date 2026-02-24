import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("mindguard.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    username TEXT,
    password TEXT,
    age INTEGER,
    profession TEXT,
    gender TEXT,
    health_issues TEXT,
    face_data TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    mood_score INTEGER,
    stress_level INTEGER,
    analysis_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    type TEXT, -- 'sleep', 'hydration', 'screen_time', 'activity'
    value REAL,
    date DATE DEFAULT (DATE('now')),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS streaks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    count INTEGER DEFAULT 0,
    last_updated DATE,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS questionnaires (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    type TEXT,
    responses_json TEXT,
    score INTEGER,
    analysis TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

const app = express();
app.use(express.json({ limit: '10mb' }));

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret";

// Auth Middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: "Forbidden" });
    req.user = user;
    next();
  });
};

// API Routes
app.post("/api/auth/signup", async (req, res) => {
  const { email, username, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const info = db.prepare("INSERT INTO users (email, username, password) VALUES (?, ?, ?)").run(email, username, hashedPassword);
    const token = jwt.sign({ id: info.lastInsertRowid, email }, JWT_SECRET);
    res.json({ token, user: { id: info.lastInsertRowid, email, username } });
  } catch (e) {
    res.status(400).json({ error: "User already exists or invalid data" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
  if (user && await bcrypt.compare(password, user.password)) {
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email, username: user.username } });
  } else {
    res.status(401).json({ error: "Invalid credentials" });
  }
});

app.get("/api/user/profile", authenticateToken, (req: any, res) => {
  const user = db.prepare("SELECT id, email, username, age, profession, gender, health_issues FROM users WHERE id = ?").get(req.user.id);
  res.json(user);
});

app.put("/api/user/profile", authenticateToken, (req: any, res) => {
  const { age, profession, gender, health_issues } = req.body;
  db.prepare("UPDATE users SET age = ?, profession = ?, gender = ?, health_issues = ? WHERE id = ?")
    .run(age, profession, gender, health_issues, req.user.id);
  res.json({ success: true });
});

app.post("/api/assessments", authenticateToken, (req: any, res) => {
  const { mood_score, stress_level, analysis_json } = req.body;
  db.prepare("INSERT INTO assessments (user_id, mood_score, stress_level, analysis_json) VALUES (?, ?, ?, ?)")
    .run(req.user.id, mood_score, stress_level, JSON.stringify(analysis_json));
  res.json({ success: true });
});

app.get("/api/assessments/history", authenticateToken, (req: any, res) => {
  const history = db.prepare("SELECT * FROM assessments WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
  res.json(history);
});

app.post("/api/habits", authenticateToken, (req: any, res) => {
  const { type, value } = req.body;
  db.prepare("INSERT INTO habits (user_id, type, value) VALUES (?, ?, ?)")
    .run(req.user.id, type, value);
  
  // Update streaks (simplified logic)
  const today = new Date().toISOString().split('T')[0];
  const streak = db.prepare("SELECT * FROM streaks WHERE user_id = ?").get(req.user.id) as any;
  if (!streak) {
    db.prepare("INSERT INTO streaks (user_id, count, last_updated) VALUES (?, 1, ?)").run(req.user.id, today);
  } else if (streak.last_updated !== today) {
    db.prepare("UPDATE streaks SET count = count + 1, last_updated = ? WHERE user_id = ?").run(today, req.user.id);
  }
  
  res.json({ success: true });
});

app.get("/api/analytics", authenticateToken, (req: any, res) => {
  const assessments = db.prepare("SELECT mood_score, stress_level, created_at FROM assessments WHERE user_id = ?").all(req.user.id);
  const habits = db.prepare("SELECT type, value, date FROM habits WHERE user_id = ?").all(req.user.id);
  const streak = db.prepare("SELECT count FROM streaks WHERE user_id = ?").get(req.user.id);
  res.json({ assessments, habits, streak: streak ? (streak as any).count : 0 });
});

app.get("/api/notes", authenticateToken, (req: any, res) => {
  const notes = db.prepare("SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
  res.json(notes);
});

app.post("/api/notes", authenticateToken, (req: any, res) => {
  const { content } = req.body;
  db.prepare("INSERT INTO notes (user_id, content) VALUES (?, ?)")
    .run(req.user.id, content);
  res.json({ success: true });
});

app.post("/api/questionnaires", authenticateToken, (req: any, res) => {
  const { type, responses_json, score, analysis } = req.body;
  db.prepare("INSERT INTO questionnaires (user_id, type, responses_json, score, analysis) VALUES (?, ?, ?, ?, ?)")
    .run(req.user.id, type, JSON.stringify(responses_json), score, analysis);
  res.json({ success: true });
});

app.get("/api/questionnaires/history", authenticateToken, (req: any, res) => {
  const history = db.prepare("SELECT * FROM questionnaires WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
  res.json(history);
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
