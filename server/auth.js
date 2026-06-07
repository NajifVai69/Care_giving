// Minimal token auth. Tokens live in memory — fine for a demo/interview project.
// (For production you'd use JWT + hashed passwords; noted in the README.)
const crypto = require("crypto");

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

// token -> { role, caregiverId }
const sessions = new Map();

function issueToken(payload) {
  const token = crypto.randomUUID();
  sessions.set(token, payload);
  return token;
}

function getSession(req) {
  const header = req.headers.authorization || "";
  const token = header.replace(/^Bearer\s+/i, "");
  return sessions.get(token) || null;
}

// Express middleware: require any logged-in user with one of `roles`.
function requireRole(...roles) {
  return (req, res, next) => {
    const session = getSession(req);
    if (!session || !roles.includes(session.role)) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    req.session = session;
    next();
  };
}

module.exports = { ADMIN_PASSWORD, issueToken, getSession, requireRole };
