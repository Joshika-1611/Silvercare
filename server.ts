import express from "express";
import { createServer as createViteServer } from "vite";
import session from "express-session";
import db from "./db.js";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(session({
  secret: "elderly-care-secret",
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false, sameSite: 'lax' } // Set to true/none in production with HTTPS
}));

// --- API ROUTES ---

// Auth
app.post("/api/auth/signup", (req, res) => {
  const { email, password, role, name, phone, caregiver_id } = req.body;
  try {
    const stmt = db.prepare("INSERT INTO users (email, password, role, name, phone, caregiver_id) VALUES (?, ?, ?, ?, ?, ?)");
    const result = stmt.run(email, password, role, name, phone || null, caregiver_id || null);
    res.json({ id: result.lastInsertRowid, email, role, name });
  } catch (err: any) {
    if (err.message.includes("UNIQUE constraint failed: users.email")) {
      res.status(400).json({ error: "This email address is already in use." });
    } else if (err.message.includes("FOREIGN KEY constraint failed")) {
      res.status(400).json({ error: "The Caregiver ID provided is invalid." });
    } else {
      res.status(400).json({ error: err.message });
    }
  }
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ? AND password = ?").get(email, password) as any;
  if (user) {
    (req.session as any).userId = user.id;
    (req.session as any).role = user.role;
    res.json({ id: user.id, email: user.email, role: user.role, name: user.name });
  } else {
    res.status(401).json({ error: "Invalid credentials" });
  }
});

app.get("/api/auth/me", (req, res) => {
  const userId = (req.session as any).userId;
  if (userId) {
    const user = db.prepare("SELECT id, email, role, name, phone, caregiver_id FROM users WHERE id = ?").get(userId) as any;
    res.json(user);
  } else {
    res.status(401).json({ error: "Not logged in" });
  }
});

app.post("/api/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

// Medicines
app.get("/api/medicines", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  
  const role = (req.session as any).role;
  const today = new Date().toISOString().split('T')[0];
  
  let medicines;
  if (role === 'caregiver') {
    medicines = db.prepare(`
      SELECT m.*, u.name as user_name, 
      CASE WHEN m.last_taken_date = ? THEN 1 ELSE 0 END as taken_today 
      FROM medicines m 
      JOIN users u ON m.user_id = u.id 
      WHERE u.caregiver_id = ?
    `).all(today, userId);
  } else {
    medicines = db.prepare(`
      SELECT *, CASE WHEN last_taken_date = ? THEN 1 ELSE 0 END as taken_today 
      FROM medicines 
      WHERE user_id = ?
    `).all(today, userId);
  }
  res.json(medicines);
});

app.post("/api/medicines", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { name, dosage, time, frequency, target_user_id } = req.body;
  const targetId = target_user_id || userId;
  const stmt = db.prepare("INSERT INTO medicines (user_id, name, dosage, time, frequency) VALUES (?, ?, ?, ?, ?)");
  const result = stmt.run(targetId, name, dosage, time, frequency);
  res.json({ id: result.lastInsertRowid });
});

app.patch("/api/medicines/:id/take", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { id } = req.params;
  const today = new Date().toISOString().split('T')[0];
  db.prepare("UPDATE medicines SET last_taken_date = ? WHERE id = ?").run(today, id);
  res.json({ success: true });
});

app.delete("/api/medicines/:id", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { id } = req.params;
  
  // Verify ownership or caregiver relationship
  const role = (req.session as any).role;
  if (role === 'caregiver') {
    db.prepare(`
      DELETE FROM medicines 
      WHERE id = ? AND user_id IN (SELECT id FROM users WHERE caregiver_id = ?)
    `).run(id, userId);
  } else {
    db.prepare("DELETE FROM medicines WHERE id = ? AND user_id = ?").run(id, userId);
  }
  res.json({ success: true });
});

// Appointments
app.get("/api/appointments", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const role = (req.session as any).role;
  let appointments;
  if (role === 'caregiver') {
    appointments = db.prepare("SELECT a.*, u.name as user_name FROM appointments a JOIN users u ON a.user_id = u.id WHERE u.caregiver_id = ?").all(userId);
  } else {
    appointments = db.prepare("SELECT * FROM appointments WHERE user_id = ?").all(userId);
  }
  res.json(appointments);
});

app.post("/api/appointments", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { title, date, time, location, target_user_id } = req.body;
  const targetId = target_user_id || userId;
  const stmt = db.prepare("INSERT INTO appointments (user_id, title, date, time, location) VALUES (?, ?, ?, ?, ?)");
  const result = stmt.run(targetId, title, date, time, location);
  res.json({ id: result.lastInsertRowid });
});

app.delete("/api/appointments/:id", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { id } = req.params;
  
  const role = (req.session as any).role;
  if (role === 'caregiver') {
    db.prepare(`
      DELETE FROM appointments 
      WHERE id = ? AND user_id IN (SELECT id FROM users WHERE caregiver_id = ?)
    `).run(id, userId);
  } else {
    db.prepare("DELETE FROM appointments WHERE id = ? AND user_id = ?").run(id, userId);
  }
  res.json({ success: true });
});

// SOS
app.post("/api/sos", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { location } = req.body;
  const stmt = db.prepare("INSERT INTO sos_alerts (user_id, location) VALUES (?, ?)");
  const result = stmt.run(userId, location || "Unknown");
  res.json({ id: result.lastInsertRowid });
});

app.get("/api/sos", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const alerts = db.prepare(`
    SELECT s.*, u.name as user_name, u.phone as user_phone 
    FROM sos_alerts s 
    JOIN users u ON s.user_id = u.id 
    WHERE u.caregiver_id = ? AND s.resolved = 0
  `).all(userId);
  res.json(alerts);
});

// Mood
app.post("/api/mood", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { mood } = req.body;
  db.prepare("INSERT INTO mood_logs (user_id, mood) VALUES (?, ?)").run(userId, mood);
  res.json({ success: true });
});

app.get("/api/mood", (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const role = (req.session as any).role;
  let logs;
  if (role === 'caregiver') {
    logs = db.prepare("SELECT m.*, u.name as user_name FROM mood_logs m JOIN users u ON m.user_id = u.id WHERE u.caregiver_id = ? ORDER BY timestamp DESC").all(userId);
  } else {
    logs = db.prepare("SELECT * FROM mood_logs WHERE user_id = ? ORDER BY timestamp DESC").all(userId);
  }
  res.json(logs);
});

// AI Assistant
app.post("/api/ai/command", async (req, res) => {
  const { text } = req.body;
  const userId = (req.session as any).userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: text,
      config: { 
        systemInstruction: `You are a helpful assistant for an elderly care app. 
        The user is providing a voice command. 
        You need to parse the command and return a JSON object with an 'action' and 'data'.
        Actions: 'ADD_MEDICINE', 'ADD_APPOINTMENT', 'CHECK_MEDICINES', 'SOS', 'UNKNOWN'.
        Data should contain relevant fields like 'name', 'time', 'dosage', 'title', 'date'.
        Current date: ${new Date().toISOString()}.
        Example: "Remind me to take Aspirin at 8pm" -> { "action": "ADD_MEDICINE", "data": { "name": "Aspirin", "time": "20:00", "dosage": "1 pill", "frequency": "Daily" } }
        Example: "What medicines should I take?" -> { "action": "CHECK_MEDICINES", "data": {} }`,
        responseMimeType: "application/json" 
      }
    });

    const responseText = response.text;
    const parsed = JSON.parse(responseText || "{}");
    res.json(parsed);
  } catch (err) {
    console.error("AI Error:", err);
    res.status(500).json({ error: "AI processing failed" });
  }
});

// --- VITE MIDDLEWARE ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
