// Excel-backed data store. All data lives in data.xlsx (two sheets).
// The xlsx package is pure-JS so this runs anywhere with no native deps.
const fs = require("fs");
const path = require("path");
const xlsx = require("xlsx");

const FILE = path.join(__dirname, "data.xlsx");

// ---- read / write Excel ----

function loadExcel() {
  if (!fs.existsSync(FILE)) {
    return { caregivers: [], requests: [], nextCaregiverId: 1, nextRequestId: 1 };
  }
  const wb = xlsx.readFile(FILE);

  const cgSheet = wb.Sheets["Caregivers"];
  const reqSheet = wb.Sheets["Requests"];
  const metaSheet = wb.Sheets["Meta"];

  const caregivers = cgSheet ? xlsx.utils.sheet_to_json(cgSheet, { defval: null }) : [];
  const requests = reqSheet ? xlsx.utils.sheet_to_json(reqSheet, { defval: null }) : [];
  const metaRows = metaSheet ? xlsx.utils.sheet_to_json(metaSheet, { defval: 1 }) : [];

  const meta = metaRows[0] || {};
  return {
    caregivers,
    requests,
    nextCaregiverId: meta.nextCaregiverId || (caregivers.length ? Math.max(...caregivers.map(c => c.id)) + 1 : 1),
    nextRequestId: meta.nextRequestId || (requests.length ? Math.max(...requests.map(r => r.id)) + 1 : 1),
  };
}

function saveExcel() {
  const wb = xlsx.utils.book_new();

  xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(data.caregivers.length ? data.caregivers : [{}]), "Caregivers");
  xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(data.requests.length ? data.requests : [{}]), "Requests");
  xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet([{ nextCaregiverId: data.nextCaregiverId, nextRequestId: data.nextRequestId }]), "Meta");

  xlsx.writeFile(wb, FILE);
}

let data = loadExcel();

// ---- caregivers ----

function listCaregivers({ location, type, gender, available, q } = {}) {
  let rows = data.caregivers;
  if (location) rows = rows.filter((c) => c.location === location);
  if (type)     rows = rows.filter((c) => c.type === type);
  if (gender)   rows = rows.filter((c) => c.gender === gender);
  if (available !== undefined && available !== "")
    rows = rows.filter((c) => c.available === Number(available));
  if (q) rows = rows.filter((c) => c.name && c.name.toLowerCase().includes(String(q).toLowerCase()));
  return [...rows].sort((a, b) => b.available - a.available || (a.name || "").localeCompare(b.name || ""));
}

function getCaregiver(id) {
  return data.caregivers.find((c) => c.id === Number(id)) || null;
}

function normalize(c) {
  return {
    name: c.name,
    age: c.age ? Number(c.age) : null,
    gender: c.gender || null,
    type: c.type || null,
    location: c.location || null,
    phone: c.phone ? String(c.phone) : null,
    pin: c.pin ? String(c.pin) : "1234",
    available: c.available ? 1 : 0,
  };
}

function createCaregiver(c) {
  const row = { id: data.nextCaregiverId++, ...normalize(c) };
  data.caregivers.push(row);
  saveExcel();
  return row;
}

function updateCaregiver(id, c) {
  const row = getCaregiver(id);
  if (!row) return null;
  Object.assign(row, normalize(c));
  saveExcel();
  return row;
}

function deleteCaregiver(id) {
  data.caregivers = data.caregivers.filter((c) => c.id !== Number(id));
  saveExcel();
}

function setAvailability(id, available) {
  const row = getCaregiver(id);
  if (!row) return null;
  row.available = available ? 1 : 0;
  saveExcel();
  return row;
}

function findByPhonePin(phone, pin) {
  return data.caregivers.find((c) => c.phone === String(phone) && c.pin === String(pin)) || null;
}

function bulkInsert(rows) {
  let imported = 0;
  for (const c of rows) {
    if (!c.name) continue;
    data.caregivers.push({ id: data.nextCaregiverId++, ...normalize(c) });
    imported++;
  }
  saveExcel();
  return imported;
}

function replaceAllCaregivers(rows) {
  data.caregivers = [];
  data.nextCaregiverId = 1;
  return bulkInsert(rows);
}

function filterOptions() {
  const uniq = (key) =>
    [...new Set(data.caregivers.map((c) => c[key]).filter(Boolean))].sort();
  return { locations: uniq("location"), types: uniq("type"), genders: uniq("gender") };
}

// ---- requests ----

function createRequest(r) {
  const row = {
    id: data.nextRequestId++,
    status: "pending",                   // pending | assigned | done
    client_name: r.client_name,
    client_phone: r.client_phone || null,
    location: r.location || null,
    type: r.type || null,
    notes: r.notes || null,
    assigned_caregiver_id: null,
    assigned_caregiver_name: null,
    created_at: new Date().toISOString(),
  };
  data.requests.push(row);
  saveExcel();
  return row;
}

function updateRequest(id, fields) {
  const row = data.requests.find((r) => r.id === Number(id));
  if (!row) return null;
  if (fields.status !== undefined)                   row.status = fields.status;
  if (fields.assigned_caregiver_id !== undefined)    row.assigned_caregiver_id = fields.assigned_caregiver_id;
  if (fields.assigned_caregiver_name !== undefined)  row.assigned_caregiver_name = fields.assigned_caregiver_name;
  saveExcel();
  return row;
}

function listRequests() {
  return [...data.requests].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

// Returns assigned/active rows grouped by caregiver for the Assignments panel.
function listAssignments() {
  const active = data.requests.filter((r) => r.status === "assigned");
  const map = {};
  for (const r of active) {
    const key = r.assigned_caregiver_id || "unassigned";
    if (!map[key]) {
      map[key] = {
        caregiver_id: r.assigned_caregiver_id,
        caregiver_name: r.assigned_caregiver_name || "Unknown",
        clients: [],
      };
    }
    map[key].clients.push({
      request_id: r.id,
      client_name: r.client_name,
      client_phone: r.client_phone,
      location: r.location,
      type: r.type,
    });
  }
  return Object.values(map);
}

module.exports = {
  listCaregivers,
  getCaregiver,
  createCaregiver,
  updateCaregiver,
  deleteCaregiver,
  setAvailability,
  findByPhonePin,
  bulkInsert,
  replaceAllCaregivers,
  filterOptions,
  createRequest,
  updateRequest,
  listRequests,
  listAssignments,
};
