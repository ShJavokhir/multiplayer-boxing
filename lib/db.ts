import Database from "better-sqlite3";
import path from "path";

let _db: Database.Database | null = null;

function getDb(): Database.Database {
  if (_db) return _db;

  const dbPath: string = path.join(process.cwd(), "rooms.db");
  _db = new Database(dbPath);

  _db.pragma("journal_mode = WAL");

  _db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      livekit_room TEXT NOT NULL,
      player1_name TEXT NOT NULL,
      player2_name TEXT,
      player1_ready INTEGER NOT NULL DEFAULT 0,
      player2_ready INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'waiting',
      winner TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Migration for existing DBs that lack ready columns
  try { _db.exec(`ALTER TABLE rooms ADD COLUMN player1_ready INTEGER NOT NULL DEFAULT 0`); } catch {}
  try { _db.exec(`ALTER TABLE rooms ADD COLUMN player2_ready INTEGER NOT NULL DEFAULT 0`); } catch {}

  _db.exec(`
    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_code TEXT NOT NULL,
      player1_name TEXT NOT NULL,
      player2_name TEXT NOT NULL,
      winner TEXT,
      duration_seconds INTEGER,
      played_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  return _db;
}

// Type definitions
export interface Room {
  id: number;
  code: string;
  livekit_room: string;
  player1_name: string;
  player2_name: string | null;
  player1_ready: number;
  player2_ready: number;
  status: string;
  winner: string | null;
  created_at: string;
}

export interface Match {
  id: number;
  room_code: string;
  player1_name: string;
  player2_name: string;
  winner: string | null;
  duration_seconds: number | null;
  played_at: string;
}

// Helper functions
export function createRoom(code: string, player1Name: string): Room {
  const db = getDb();
  const livekitRoom: string = `shadowstrike-${code}`;
  db.prepare(`INSERT INTO rooms (code, livekit_room, player1_name) VALUES (?, ?, ?)`).run(code, livekitRoom, player1Name);
  return db.prepare(`SELECT * FROM rooms WHERE code = ?`).get(code) as Room;
}

export function getRoom(code: string): Room | undefined {
  return getDb().prepare(`SELECT * FROM rooms WHERE code = ?`).get(code) as Room | undefined;
}

export function joinRoom(code: string, player2Name: string): Room {
  const db = getDb();
  db.prepare(`UPDATE rooms SET player2_name = ?, status = 'ready' WHERE code = ?`).run(player2Name, code);
  return db.prepare(`SELECT * FROM rooms WHERE code = ?`).get(code) as Room;
}

export function markPlayerReady(code: string, playerName: string): Room | undefined {
  const db = getDb();
  const room = db.prepare(`SELECT * FROM rooms WHERE code = ?`).get(code) as Room | undefined;
  if (!room) return undefined;

  if (room.player1_name === playerName) {
    db.prepare(`UPDATE rooms SET player1_ready = 1 WHERE code = ?`).run(code);
  } else if (room.player2_name === playerName) {
    db.prepare(`UPDATE rooms SET player2_ready = 1 WHERE code = ?`).run(code);
  }

  return db.prepare(`SELECT * FROM rooms WHERE code = ?`).get(code) as Room;
}

export function updateRoomStatus(code: string, status: string): void {
  getDb().prepare(`UPDATE rooms SET status = ? WHERE code = ?`).run(status, code);
}

export function setWinner(code: string, winner: string): void {
  getDb().prepare(`UPDATE rooms SET winner = ?, status = 'finished' WHERE code = ?`).run(winner, code);
}

export function deleteOldRooms(): void {
  getDb().prepare(`DELETE FROM rooms WHERE created_at < datetime('now', '-2 hours')`).run();
}
