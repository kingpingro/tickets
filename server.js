
const express = require("express");
const { createClient } = require("@libsql/client");

const app = express();
app.use(express.json());

// Connect to Turso
const db = createClient({
  url: process.env.TURSO_URL,
  authToken: process.env.TURSO_TOKEN,
});

// Create tickets table
async function setupDatabase() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// Test server
app.get("/", (req, res) => {
  res.send("Ticket server is running!");
});

// Get all tickets
app.get("/tickets", async (req, res) => {
  try {
    const result = await db.execute("SELECT * FROM tickets");
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Database error" });
  }
});

// Add a ticket
app.post("/tickets", async (req, res) => {
  try {
    const { title } = req.body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Ticket title required" });
    }

    const result = await db.execute({
      sql: "INSERT INTO tickets (title) VALUES (?)",
      args: [title.trim()],
    });

    res.json({
      message: "Ticket created",
      id: Number(result.lastInsertRowid),
    });
  } catch (error) {
    res.status(500).json({ error: "Could not create ticket" });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

setupDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database setup failed:", error);
    process.exit(1);
  });
