const request = require("supertest");
const { app } = require("../src/index");

async function login(role = "customer") {
  const response = await request(app).post("/api/auth/demo-login").send({ role });
  return response.body.data.token;
}

test("health check works", async () => {
  const response = await request(app).get("/health");
  expect(response.status).toBe(200);
  expect(response.body.data.status).toBe("healthy");
});

test("demo login and wallet load work", async () => {
  const token = await login();
  const wallet = await request(app).get("/api/wallets").set("Authorization", `Bearer ${token}`);
  expect(wallet.status).toBe(200);
  expect(wallet.body.data[0].balance).toBe(1000);
});

test("invalid beneficiary is rejected", async () => {
  const token = await login();
  const response = await request(app).post("/api/beneficiaries").set("Authorization", `Bearer ${token}`).send({ name: "" });
  expect(response.status).toBe(400);
});

test("transfer is idempotent", async () => {
  const token = await login();
  await request(app).post("/api/beneficiaries").set("Authorization", `Bearer ${token}`).send({ name: "Sam" });
  const first = await request(app).post("/api/transfers")
    .set("Authorization", `Bearer ${token}`)
    .set("Idempotency-Key", "test-key")
    .send({ beneficiaryId: "ben-1", amount: 25 });
  const second = await request(app).post("/api/transfers")
    .set("Authorization", `Bearer ${token}`)
    .set("Idempotency-Key", "test-key")
    .send({ beneficiaryId: "ben-1", amount: 25 });
  expect(first.status).toBe(201);
  expect(second.status).toBe(200);
  expect(first.body.data.id).toBe(second.body.data.id);
});

test("operations role protects risk alerts", async () => {
  const customerToken = await login("customer");
  const response = await request(app).post("/api/risk/alerts")
    .set("Authorization", `Bearer ${customerToken}`)
    .send({ severity: "high", message: "Review" });
  expect(response.status).toBe(403);
});
