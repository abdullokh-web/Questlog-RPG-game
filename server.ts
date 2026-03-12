import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize SQLite Database
  const db = new Database("game.db");
  db.pragma("journal_mode = WAL");

  // Create tables if they don't exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS player_stats (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      level INTEGER DEFAULT 1,
      experience INTEGER DEFAULT 0,
      gold INTEGER DEFAULT 0,
      health INTEGER DEFAULT 100,
      max_health INTEGER DEFAULT 100,
      mana INTEGER DEFAULT 50,
      max_mana INTEGER DEFAULT 50,
      prestige INTEGER DEFAULT 0,
      attack INTEGER DEFAULT 10,
      defense INTEGER DEFAULT 5,
      equipped_weapon TEXT DEFAULT NULL,
      equipped_armor TEXT DEFAULT NULL,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT NOT NULL,
      item_type TEXT NOT NULL, -- 'weapon', 'armor', 'consumable'
      quantity INTEGER DEFAULT 1,
      bonus_value INTEGER DEFAULT 0 -- attack for weapons, defense for armor
    );
  `);

  // Migration: Add defense, equipped_weapon, equipped_armor if they don't exist
  const tableInfo = db.prepare("PRAGMA table_info(player_stats)").all() as any[];
  const columns = tableInfo.map(c => c.name);
  if (!columns.includes("defense")) {
    db.exec("ALTER TABLE player_stats ADD COLUMN defense INTEGER DEFAULT 5");
  }
  if (!columns.includes("equipped_weapon")) {
    db.exec("ALTER TABLE player_stats ADD COLUMN equipped_weapon TEXT DEFAULT NULL");
  }
  if (!columns.includes("equipped_armor")) {
    db.exec("ALTER TABLE player_stats ADD COLUMN equipped_armor TEXT DEFAULT NULL");
  }
  if (!columns.includes("mana")) {
    db.exec("ALTER TABLE player_stats ADD COLUMN mana INTEGER DEFAULT 50");
  }
  if (!columns.includes("max_mana")) {
    db.exec("ALTER TABLE player_stats ADD COLUMN max_mana INTEGER DEFAULT 50");
  }
  if (!columns.includes("prestige")) {
    db.exec("ALTER TABLE player_stats ADD COLUMN prestige INTEGER DEFAULT 0");
  }

  // Migration for inventory
  const invInfo = db.prepare("PRAGMA table_info(inventory)").all() as any[];
  const invColumns = invInfo.map(c => c.name);
  if (!invColumns.includes("item_type")) {
    db.exec("ALTER TABLE inventory ADD COLUMN item_type TEXT DEFAULT 'consumable'");
  }
  if (!invColumns.includes("bonus_value")) {
    db.exec("ALTER TABLE inventory ADD COLUMN bonus_value INTEGER DEFAULT 0");
  }

  // Initialize player stats if empty
  db.exec(`
    INSERT OR IGNORE INTO player_stats (id, level, experience, gold, health, max_health, mana, max_mana, prestige, attack, defense)
    VALUES (1, 1, 0, 0, 100, 100, 50, 50, 0, 10, 5);
  `);

  app.use(express.json());

  // API Routes
  app.get("/api/stats", (req, res) => {
    const stats = db.prepare("SELECT * FROM player_stats WHERE id = 1").get();
    res.json(stats);
  });

  app.post("/api/stats", (req, res) => {
    const { level, experience, gold, health, max_health, mana, max_mana, prestige, attack, defense, equipped_weapon, equipped_armor } = req.body;
    const stmt = db.prepare(`
      UPDATE player_stats 
      SET level = ?, experience = ?, gold = ?, health = ?, max_health = ?, mana = ?, max_mana = ?, prestige = ?, attack = ?, defense = ?, 
          equipped_weapon = ?, equipped_armor = ?, last_updated = CURRENT_TIMESTAMP
      WHERE id = 1
    `);
    stmt.run(level, experience, gold, health, max_health, mana, max_mana, prestige, attack, defense, equipped_weapon, equipped_armor);
    res.json({ success: true });
  });

  app.get("/api/inventory", (req, res) => {
    const items = db.prepare("SELECT * FROM inventory").all();
    res.json(items);
  });

  app.post("/api/inventory", (req, res) => {
    const { item_name, item_type, quantity, bonus_value } = req.body;
    const existing = db.prepare("SELECT * FROM inventory WHERE item_name = ?").get(item_name);
    if (existing) {
      db.prepare("UPDATE inventory SET quantity = quantity + ? WHERE item_name = ?")
        .run(quantity, item_name);
    } else {
      db.prepare("INSERT INTO inventory (item_name, item_type, quantity, bonus_value) VALUES (?, ?, ?, ?)")
        .run(item_name, item_type, quantity, bonus_value);
    }
    res.json({ success: true });
  });

  app.post("/api/inventory/consume", (req, res) => {
    const { item_name } = req.body;
    const existing = db.prepare("SELECT * FROM inventory WHERE item_name = ?").get(item_name) as any;
    
    if (existing && existing.quantity > 0) {
      if (existing.quantity > 1) {
        db.prepare("UPDATE inventory SET quantity = quantity - 1 WHERE item_name = ?")
          .run(item_name);
      } else {
        db.prepare("DELETE FROM inventory WHERE item_name = ?")
          .run(item_name);
      }
      res.json({ success: true });
    } else {
      res.status(400).json({ error: "Item not found or quantity is 0" });
    }
  });

  app.post("/api/inventory/clear", (req, res) => {
    db.prepare("DELETE FROM inventory").run();
    res.json({ success: true });
  });

  // Vite middleware for development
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
