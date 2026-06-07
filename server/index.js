const express = require("express");
const cors = require("cors");
const multer = require("multer");
const xlsx = require("xlsx");

const store = require("./store");
const { ADMIN_PASSWORD, issueToken, requireRole } = require("./auth");

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });
const PORT = process.env.PORT || 4000;

// ---------- Auth ----------

// Admin logs in with a shared password.
app.post("/api/auth/admin", (req, res) => {
  const { password } = req.body;
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Wrong password" });
  }
  res.json({ token: issueToken({ role: "admin" }), role: "admin" });
});

// Caregiver logs in with their phone + pin.
app.post("/api/auth/caregiver", (req, res) => {
  const { phone, pin } = req.body;
  const caregiver = store.findByPhonePin(phone, pin);
  if (!caregiver) {
    return res.status(401).json({ error: "Phone or pin is incorrect" });
  }
  res.json({
    token: issueToken({ role: "caregiver", caregiverId: caregiver.id }),
    role: "caregiver",
    caregiver,
  });
});

// ---------- Caregivers (public read + filter) ----------

// GET /api/caregivers?location=Gulshan&type=Nurse&gender=Female&available=1&q=ali
app.get("/api/caregivers", (req, res) => {
  res.json(store.listCaregivers(req.query));
});

// Distinct values for the filter dropdowns.
app.get("/api/filters", (_req, res) => {
  res.json(store.filterOptions());
});

// ---------- Caregivers (admin write) ----------

app.post("/api/caregivers", requireRole("admin"), (req, res) => {
  res.json(store.createCaregiver(req.body));
});

app.put("/api/caregivers/:id", requireRole("admin"), (req, res) => {
  const row = store.updateCaregiver(req.params.id, req.body);
  if (!row) return res.status(404).json({ error: "Not found" });
  res.json(row);
});

app.delete("/api/caregivers/:id", requireRole("admin"), (req, res) => {
  store.deleteCaregiver(req.params.id);
  res.json({ ok: true });
});

// ---------- Availability toggle (caregiver or admin) ----------

app.patch("/api/caregivers/:id/availability", requireRole("caregiver", "admin"), (req, res) => {
  const id = Number(req.params.id);
  // A caregiver may only change their own row.
  if (req.session.role === "caregiver" && req.session.caregiverId !== id) {
    return res.status(403).json({ error: "You can only update your own availability" });
  }
  const row = store.setAvailability(id, req.body.available);
  if (!row) return res.status(404).json({ error: "Not found" });
  res.json(row);
});

// ---------- Excel upload (admin) ----------

// Accepts .xlsx/.xls/.csv. Column headers (case-insensitive):
// name, age, gender, type, location, phone, pin, available
app.post("/api/upload", requireRole("admin"), upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: "" });

  const pick = (row, key) => {
    const found = Object.keys(row).find((k) => k.trim().toLowerCase() === key);
    return found ? row[found] : "";
  };

  const parsed = rows.map((row) => {
    const availRaw = String(pick(row, "available")).trim().toLowerCase();
    return {
      name: String(pick(row, "name")).trim(),
      age: pick(row, "age"),
      gender: pick(row, "gender"),
      type: pick(row, "type"),
      location: pick(row, "location"),
      phone: pick(row, "phone"),
      pin: pick(row, "pin"),
      available: ["0", "no", "false", "busy"].includes(availRaw) ? 0 : 1,
    };
  });

  const replace = String(req.query.replace) === "true";
  const imported = replace ? store.replaceAllCaregivers(parsed) : store.bulkInsert(parsed);
  res.json({ imported });
});

// ---------- Requests ----------

app.post("/api/requests", (req, res) => {
  if (!req.body.client_name) return res.status(400).json({ error: "Name is required" });
  const row = store.createRequest(req.body);
  res.json({ id: row.id, ok: true });
});

app.get("/api/requests", requireRole("admin"), (_req, res) => {
  res.json(store.listRequests());
});

// Assign a caregiver or mark done.
// Body: { status?, assigned_caregiver_id?, assigned_caregiver_name? }
app.patch("/api/requests/:id", requireRole("admin"), (req, res) => {
  const row = store.updateRequest(req.params.id, req.body);
  if (!row) return res.status(404).json({ error: "Not found" });
  res.json(row);
});

app.get("/api/assignments", requireRole("admin"), (_req, res) => {
  res.json(store.listAssignments());
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
