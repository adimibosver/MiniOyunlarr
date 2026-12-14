const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "mini-oyunlar-demo-anahtari";
const DATA_DIR = path.join(__dirname, "data");
const GAMES_DIR = path.join(__dirname, "public", "games");
const DB_FILE = path.join(DATA_DIR, "games.json");
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(GAMES_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "[]");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/games", express.static(GAMES_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, GAMES_DIR),
  filename: (_req, _file, cb) => cb(null, crypto.randomUUID() + ".html")
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() !== ".html") {
      return cb(new Error("Yalnızca .html oyun dosyaları yüklenebilir."));
    }
    cb(null, true);
  }
});

function readGames() { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
function writeGames(games) { fs.writeFileSync(DB_FILE, JSON.stringify(games, null, 2)); }

app.get("/api/games", (_req, res) => {
  res.json(readGames().sort((a,b) => b.createdAt - a.createdAt));
});

app.post("/api/games", upload.single("game"), (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(401).json({ error: "Yayınlamak için yönetici anahtarı gerekli." });
  }
  if (!req.file) return res.status(400).json({ error: "Bir HTML oyun dosyası seçmelisin." });
  const title = String(req.body.title || "").trim().slice(0, 60);
  const description = String(req.body.description || "").trim().slice(0, 240);
  if (!title) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: "Oyuna bir isim vermelisin." });
  }
  const game = {
    id: path.basename(req.file.filename, ".html"),
    title, description: description || "MiniOyunlar topluluğundan yeni bir oyun.",
    url: "/games/" + req.file.filename,
    createdAt: Date.now(),
    plays: 0
  };
  const games = readGames();
  games.push(game);
  writeGames(games);
  res.status(201).json(game);
});

app.post("/api/games/:id/play", (req, res) => {
  const games = readGames();
  const game = games.find(g => g.id === req.params.id);
  if (!game) return res.status(404).json({ error: "Oyun bulunamadı." });
  game.plays = (game.plays || 0) + 1;
  writeGames(games);
  res.json({ plays: game.plays });
});

app.get("/health", (_req, res) => res.send("MiniOyunlar çalışıyor."));
app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || "Bir hata oluştu." });
});
app.listen(PORT, () => console.log(`MiniOyunlar hazır: http://localhost:${PORT}`));
