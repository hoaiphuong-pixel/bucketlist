const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

const DATA_DIR = path.join(__dirname, "data");
const DATA_PATH = path.join(DATA_DIR, "items.json");

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_PATH)) fs.writeFileSync(DATA_PATH, JSON.stringify({ items: [] }, null, 2));
}

function readItems() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return { items: [] };
    return { items: parsed.items };
  } catch {
    return { items: [] };
  }
}

function writeItems(items) {
  ensureDataFile();
  fs.writeFileSync(DATA_PATH, JSON.stringify({ items }, null, 2));
}

app.get("/api/items", (req, res) => {
  res.json(readItems());
});

app.put("/api/items", (req, res) => {
  const items = req.body?.items;
  if (!Array.isArray(items)) return res.status(400).json({ error: "Body must be { items: [...] }" });

  // minimal validation/sanitization
  const cleaned = items
    .map((i) => ({
      id: Number(i?.id) || 0,
      label: String(i?.label ?? "").slice(0, 80),
      icon: String(i?.icon ?? "⭐").slice(0, 4),
      m: Boolean(i?.m),
      p: Boolean(i?.p)
    }))
    .filter((i) => i.id > 0 && i.label.trim().length > 0);

  writeItems(cleaned);
  res.json({ ok: true });
});

app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Bucketlist server running on http://localhost:${PORT}`);
});

