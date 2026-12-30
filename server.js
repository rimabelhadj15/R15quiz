const express = require("express");
const http = require("http");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = Number(process.env.PORT) || 3000;
const QUIZ_DIR = path.join(__dirname, "quizzes");

fs.mkdirSync(QUIZ_DIR, { recursive: true });
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/api/network", (_req, res) => {
  const addresses = Object.values(os.networkInterfaces()).flat().filter((item) => item && item.family === "IPv4" && !item.internal).map((item) => item.address);
  const preferred = addresses.find((ip) => ip === "192.168.137.1") || addresses.find((ip) => /^192\.168\./.test(ip)) || addresses.find((ip) => /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip)) || addresses[0] || null;
  res.json({ address: preferred, addresses });
});
app.get("/play", (_req, res) => res.sendFile(path.join(__dirname, "public", "player.html")));
app.get("/api/quizzes", (_req, res) => {
  const quizzes = fs.readdirSync(QUIZ_DIR).filter((f) => f.endsWith(".json")).map((file) => {
    try {
      const quiz = JSON.parse(fs.readFileSync(path.join(QUIZ_DIR, file), "utf8"));
      return { id: file.replace(/\.json$/i, ""), title: quiz.title, questionCount: quiz.questions?.length || 0 };
    } catch { return null; }
  }).filter(Boolean);
  res.json(quizzes);
});
app.get("/api/quizzes/:id", (req, res) => {
  const id = String(req.params.id).replace(/[^a-z0-9_-]/gi, "");
  const file = path.join(QUIZ_DIR, id + ".json");
  if (!fs.existsSync(file)) return res.status(404).json({ error: "Quiz not found." });
  res.json(JSON.parse(fs.readFileSync(file, "utf8")));
});
app.post("/api/quizzes", (req, res) => {
  const quiz = req.body;
  if (!quiz || typeof quiz.title !== "string" || !quiz.title.trim() || !Array.isArray(quiz.questions) || !quiz.questions.length) {
    return res.status(400).json({ error: "Add a title and at least one question." });
  }
  for (const [i, q] of quiz.questions.entries()) {
    if (!q.text?.trim() || !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4 ||
        q.options.some((o) => !o.text?.trim()) || !q.options.some((o) => o.id === q.correctAnswer)) {
      return res.status(400).json({ error: `Question ${i + 1} needs 2–4 options and one correct answer.` });
    }
  }
  const id = (quiz.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36) || "quiz") + "-" + Date.now().toString(36);
  fs.writeFileSync(path.join(QUIZ_DIR, id + ".json"), JSON.stringify({
    title: quiz.title.trim(),
    description: String(quiz.description || "").slice(0, 180),
    questions: quiz.questions.map((q) => ({
      text: q.text.trim(),
      seconds: Math.max(5, Math.min(90, Number(q.seconds) || 20)),
      options: q.options.map((o) => ({ id: String(o.id), text: o.text.trim() })),
      correctAnswer: String(q.correctAnswer)
    }))
  }, null, 2));
  res.status(201).json({ id, title: quiz.title.trim() });
});

const rooms = new Map();
const makePin = () => {
  let pin;
  do { pin = String(Math.floor(100000 + Math.random() * 900000)); } while (rooms.has(pin));
  return pin;
};
const publicQuestion = (q, index, total) => ({
  index, total, text: q.text, seconds: q.seconds, options: q.options
});
const leaderboard = (room) => [...room.players.values()]
  .map((p) => ({ name: p.name, score: p.score, correct: p.correct }))
  .sort((a, b) => b.score - a.score || b.correct - a.correct);

function sendQuestion(pin) {
  const room = rooms.get(pin);
  if (!room) return;
  if (room.timer) clearTimeout(room.timer);
  room.phase = "question";
  room.answers.clear();
  room.startedAt = Date.now();
  const q = room.quiz.questions[room.questionIndex];
  io.to(room.hostId).emit("host:question", { ...publicQuestion(q, room.questionIndex, room.quiz.questions.length), players: room.players.size });
  io.to(pin).emit("player:question", publicQuestion(q, room.questionIndex, room.quiz.questions.length));
  io.to(room.hostId).emit("host:progress", { answered: 0, total: room.players.size, distribution: q.options.map((o) => ({ id: o.id, text: o.text, count: 0, percent: 0 })) });
  room.timer = setTimeout(() => finishQuestion(pin), q.seconds * 1000);
}

function finishQuestion(pin) {
  const room = rooms.get(pin);
  if (!room || room.phase !== "question") return;
  if (room.timer) clearTimeout(room.timer);
  room.timer = null;
  room.phase = "results";
  const q = room.quiz.questions[room.questionIndex];
  const distribution = q.options.map((o) => {
    const count = [...room.answers.values()].filter((a) => a.optionId === o.id).length;
    return { id: o.id, text: o.text, count, percent: room.players.size ? Math.round(count / room.players.size * 100) : 0 };
  });
  for (const [socketId, answer] of room.answers) {
    const player = room.players.get(socketId);
    if (player && answer.optionId === q.correctAnswer) {
      player.correct += 1;
      const elapsed = answer.at - room.startedAt;
      player.score += 1000 + Math.max(0, Math.round((q.seconds * 1000 - elapsed) / (q.seconds * 2)));
    }
  }
  const result = {
    correctAnswer: q.correctAnswer,
    distribution,
    answered: room.answers.size,
    total: room.players.size,
    leaderboard: leaderboard(room)
  };
  io.to(room.hostId).emit("host:results", result);
  io.to(pin).emit("player:results", result);
}

io.on("connection", (socket) => {
  socket.on("host:create-room", ({ quizId }, reply = () => {}) => {
    const id = String(quizId || "").replace(/[^a-z0-9_-]/gi, "");
    const file = path.join(QUIZ_DIR, id + ".json");
    if (!fs.existsSync(file)) return reply({ error: "That quiz could not be found." });
    const quiz = JSON.parse(fs.readFileSync(file, "utf8"));
    const pin = makePin();
    rooms.set(pin, { pin, hostId: socket.id, quiz, players: new Map(), answers: new Map(), questionIndex: -1, phase: "lobby", timer: null });
    socket.join(pin);
    reply({ pin, title: quiz.title });
    io.to(socket.id).emit("host:lobby", { pin, title: quiz.title });
  });

  socket.on("player:join", ({ pin, name }, reply = () => {}) => {
    const room = rooms.get(String(pin || "").trim());
    const cleanName = String(name || "").trim().slice(0, 20);
    if (!room) return reply({ error: "Room not found. Check the PIN with your host." });
    if (!cleanName) return reply({ error: "Enter your name first." });
    if ([...room.players.values()].some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) return reply({ error: "That nickname is already taken in this room." });
    if (room.phase !== "lobby" && room.phase !== "question") return reply({ error: "This game has already finished." });
    if (room.phase === "question") return reply({ error: "This question has already started. Ask the host before joining." });
    room.players.set(socket.id, { name: cleanName, score: 0, correct: 0 });
    socket.join(room.pin);
    reply({ success: true, pin: room.pin, name: cleanName });
    io.to(room.hostId).emit("host:players", [...room.players.values()].map((p) => p.name));
  });

  socket.on("host:start", ({ pin }) => {
    const room = rooms.get(String(pin));
    if (!room || room.hostId !== socket.id || room.phase !== "lobby" || !room.players.size) return;
    room.questionIndex = 0;
    sendQuestion(room.pin);
  });

  socket.on("player:answer", ({ pin, optionId }, reply = () => {}) => {
    const room = rooms.get(String(pin));
    if (!room || room.phase !== "question" || !room.players.has(socket.id)) return reply({ error: "This question is no longer open." });
    if (room.answers.has(socket.id)) return reply({ error: "Your answer is already locked." });
    const q = room.quiz.questions[room.questionIndex];
    if (!q.options.some((o) => o.id === optionId)) return reply({ error: "That answer is not valid." });
    room.answers.set(socket.id, { optionId, at: Date.now() });
    reply({ success: true });
    const distribution = q.options.map((o) => {
      const count = [...room.answers.values()].filter((a) => a.optionId === o.id).length;
      return { id: o.id, text: o.text, count, percent: room.players.size ? Math.round(count / room.players.size * 100) : 0 };
    });
    io.to(room.hostId).emit("host:progress", { answered: room.answers.size, total: room.players.size, distribution });
    if (room.answers.size >= room.players.size) finishQuestion(room.pin);
  });

  socket.on("host:next", ({ pin }) => {
    const room = rooms.get(String(pin));
    if (!room || room.hostId !== socket.id || room.phase !== "results") return;
    if (room.questionIndex + 1 >= room.quiz.questions.length) {
      room.phase = "finished";
      const final = leaderboard(room);
      io.to(room.hostId).emit("host:finished", { leaderboard: final });
      io.to(room.pin).emit("player:finished", { leaderboard: final });
      return;
    }
    room.questionIndex += 1;
    sendQuestion(room.pin);
  });

  socket.on("disconnect", () => {
    for (const [pin, room] of rooms) {
      if (room.hostId === socket.id) {
        if (room.timer) clearTimeout(room.timer);
        rooms.delete(pin);
      } else if (room.players.delete(socket.id)) {
        room.answers.delete(socket.id);
        io.to(room.hostId).emit("host:players", [...room.players.values()].map((p) => p.name));
      }
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("\nR15quiz is running!");
  console.log(`Open on this device: http://127.0.0.1:${PORT}`);
  console.log("Players connect to the PC hotspot, then open the hotspot address on port " + PORT + ".\n");
});
