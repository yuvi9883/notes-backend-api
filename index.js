const express = require("express");
const rateLimit = require("express-rate-limit");

const app = express();
app.use(express.json());

let notes = [];
let nextId = 1;

/* ---------- Helper Functions ---------- */

function normalize(text) {
  return text.replace(/\s+/g, " ").trim();
}

function isInvalid(text) {
  return !text || normalize(text) === "";
}

/* ---------- Rate Limiter ---------- */

const createNoteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: "Max 5 notes allowed per minute." }
});

/* ---------- Create Note ---------- */
app.post("/notes", createNoteLimiter, (req, res) => {
  let { title, content } = req.body;

  if (isInvalid(title) || isInvalid(content)) {
    return res.status(400).json({
      error: "Title and content are required."
    });
  }

  title = normalize(title);
  content = normalize(content);

  const now = new Date();

  const note = {
    id: nextId++,
    title,
    content,
    created_at: now,
    updated_at: now
  };

  notes.push(note);
  res.status(201).json(note);
});

/* ---------- Get All Notes ---------- */
app.get("/notes", (req, res) => {
  const sorted = [...notes].sort(
    (a, b) => b.updated_at - a.updated_at
  );
  res.json(sorted);
});

/* ---------- Update Note ---------- */
app.put("/notes/:id", (req, res) => {
  const id = Number(req.params.id);
  const note = notes.find(n => n.id === id);

  if (!note) {
    return res.status(404).json({ error: "Note not found." });
  }

  let changed = false;

  if (req.body.title !== undefined) {
    if (isInvalid(req.body.title)) {
      return res.status(400).json({ error: "Title cannot be empty." });
    }
    const newTitle = normalize(req.body.title);
    if (newTitle !== note.title) {
      note.title = newTitle;
      changed = true;
    }
  }

  if (req.body.content !== undefined) {
    if (isInvalid(req.body.content)) {
      return res.status(400).json({ error: "Content cannot be empty." });
    }
    const newContent = normalize(req.body.content);
    if (newContent !== note.content) {
      note.content = newContent;
      changed = true;
    }
  }

  if (!changed) {
    return res.json({
      message: "No changes detected.",
      note
    });
  }

  note.updated_at = new Date();
  res.json(note);
});

/* ---------- Search Notes ---------- */
app.get("/notes/search", (req, res) => {
  let q = req.query.q;

  if (isInvalid(q)) {
    return res.status(400).json({
      error: "Search query cannot be empty."
    });
  }

  q = normalize(q).toLowerCase();

  const result = notes.filter(note => {
    const text = `${note.title} ${note.content}`.toLowerCase();
    return text.includes(q);
  });

  res.json(result);
});

/* ---------- Start Server ---------- */
app.listen(3000, () => {
  console.log("Notes API running on http://localhost:3000");
});
