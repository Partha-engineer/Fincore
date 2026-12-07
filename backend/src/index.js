const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const jwt = require("jsonwebtoken");
const swaggerUi = require("swagger-ui-express");

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "100kb" }));

const JWT_SECRET = process.env.JWT_SECRET || "beginner-demo-secret";
const state = {
  wallets: new Map([["demo", { id: "wallet-demo", customerId: "demo", balance: 1000, currency: "USD" }]]),
  beneficiaries: new Map(),
  transfers: new Map(),
  disputes: new Map(),
  intents: new Map(),
  ledger: [],
  audit: [],
  riskAlerts: [],
  reconciledEvents: new Map()
};

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
const error = (res, status, message) => res.status(status).json({ success: false, error: { message } });
const cents = value => Math.round(Number(value) * 100);
const audit = (action, customerId = "demo") => state.audit.push({ id: `audit-${state.audit.length + 1}`, action, customerId, at: new Date().toISOString() });

function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return error(res, 401, "Bearer token required");
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    error(res, 401, "Invalid or expired token");
  }
}

function requireRole(role) {
  return (req, res, next) => req.user?.role === role || req.user?.role === "admin"
    ? next()
    : error(res, 403, `Role ${role} required`);
}

app.get("/health", (req, res) => ok(res, { status: "healthy" }));
app.get("/ready", (req, res) => ok(res, { status: "ready", database: "demo-memory" }));

app.post("/api/auth/demo-login", (req, res) => {
  const role = ["customer", "operations", "finance", "admin"].includes(req.body.role) ? req.body.role : "customer";
  const token = jwt.sign({ sub: "demo", role }, JWT_SECRET, { expiresIn: "2h" });
  audit("demo-login", "demo");
  ok(res, { token, role });
});

app.use("/api", authenticate);

app.get("/api/wallets", (req, res) => ok(res, Array.from(state.wallets.values())));

app.post("/api/beneficiaries", (req, res) => {
  const name = String(req.body.name || "").trim();
  if (name.length < 2) return error(res, 400, "Beneficiary name must have at least 2 characters");
  const beneficiary = { id: `ben-${state.beneficiaries.size + 1}`, name };
  state.beneficiaries.set(beneficiary.id, beneficiary);
  audit("created-beneficiary", req.user.sub);
  ok(res, beneficiary, 201);
});

app.get("/api/beneficiaries", (req, res) => ok(res, Array.from(state.beneficiaries.values())));

app.post("/api/transfers", (req, res) => {
  const key = req.headers["idempotency-key"];
  if (!key) return error(res, 400, "Idempotency-Key header is required");
  if (state.transfers.has(key)) return ok(res, state.transfers.get(key));

  const amount = cents(req.body.amount);
  if (!Number.isInteger(amount) || amount <= 0) return error(res, 400, "Amount must be greater than zero");
  if (!state.beneficiaries.has(req.body.beneficiaryId)) return error(res, 404, "Beneficiary not found");

  const wallet = state.wallets.get("demo");
  if (cents(wallet.balance) < amount) return error(res, 422, "Insufficient simulated balance");

  wallet.balance = (cents(wallet.balance) - amount) / 100;
  const transfer = { id: `tx-${state.transfers.size + 1}`, beneficiaryId: req.body.beneficiaryId, amount: amount / 100, status: "completed" };
  state.transfers.set(key, transfer);
  state.ledger.push(
    { transferId: transfer.id, account: "customer-wallet", type: "debit", amount: amount / 100 },
    { transferId: transfer.id, account: "clearing", type: "credit", amount: amount / 100 }
  );
  audit("completed-transfer", req.user.sub);
  ok(res, transfer, 201);
});

app.get("/api/transfers", (req, res) => ok(res, Array.from(state.transfers.values())));

app.post("/api/payment-intents", (req, res) => {
  const amount = cents(req.body.amount);
  if (!Number.isInteger(amount) || amount <= 0) return error(res, 400, "Amount must be greater than zero");
  const intent = { id: `pi-${state.intents.size + 1}`, amount: amount / 100, status: "requires_confirmation" };
  state.intents.set(intent.id, intent);
  ok(res, intent, 201);
});

app.post("/api/refunds", (req, res) => {
  const transfer = Array.from(state.transfers.values()).find(item => item.id === req.body.transferId);
  if (!transfer) return error(res, 404, "Transfer not found");
  transfer.status = "refunded";
  const wallet = state.wallets.get("demo");
  wallet.balance = (cents(wallet.balance) + cents(transfer.amount)) / 100;
  audit("refund", req.user.sub);
  ok(res, { transferId: transfer.id, status: "refunded", amount: transfer.amount });
});

app.post("/api/disputes", (req, res) => {
  if (!String(req.body.reason || "").trim()) return error(res, 400, "Reason is required");
  const dispute = { id: `dispute-${state.disputes.size + 1}`, transferId: req.body.transferId, reason: req.body.reason, status: "open" };
  state.disputes.set(dispute.id, dispute);
  audit("raised-dispute", req.user.sub);
  ok(res, dispute, 201);
});

app.get("/api/statements", (req, res) => ok(res, {
  wallet: state.wallets.get("demo"),
  transfers: Array.from(state.transfers.values()),
  ledgerEntries: state.ledger
}));

app.get("/api/ledger", (req, res) => ok(res, state.ledger));

app.post("/api/risk/alerts", requireRole("operations"), (req, res) => {
  const alert = { id: `risk-${state.riskAlerts.length + 1}`, severity: req.body.severity || "medium", message: req.body.message || "Review transaction" };
  state.riskAlerts.push(alert);
  audit("risk-alert", req.user.sub);
  ok(res, alert, 201);
});

app.get("/api/risk/alerts", requireRole("operations"), (req, res) => ok(res, state.riskAlerts));

app.post("/api/reconciliation/events", requireRole("operations"), (req, res) => {
  const eventId = req.body.eventId;
  if (!eventId) return error(res, 400, "eventId is required");
  if (state.reconciledEvents.has(eventId)) return ok(res, state.reconciledEvents.get(eventId));
  const result = { eventId, status: req.body.status || "matched", reconciledAt: new Date().toISOString() };
  state.reconciledEvents.set(eventId, result);
  audit("reconciled-event", req.user.sub);
  ok(res, result);
});

app.get("/api/audit", requireRole("admin"), (req, res) => ok(res, state.audit));

const openApi = {
  openapi: "3.0.0",
  info: { title: "FinCore API", version: "1.0.0" },
  servers: [{ url: "http://localhost:4000" }],
  paths: {
    "/api/auth/demo-login": { post: { summary: "Get a demo token", responses: { 200: { description: "Token" } } } },
    "/api/wallets": { get: { summary: "List simulated wallets", responses: { 200: { description: "Wallets" } } } },
    "/api/transfers": { post: { summary: "Create an idempotent transfer", responses: { 201: { description: "Transfer" } } } }
  }
};
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApi));
app.get("/openapi.json", (req, res) => res.json(openApi));

if (require.main === module) app.listen(process.env.PORT || 4000, () => console.log("FinCore API listening"));
module.exports = { app, state };
