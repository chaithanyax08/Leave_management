import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { after, before, test } from "node:test";

process.env.NODE_ENV = "test";
const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
process.env.FIREBASE_PROJECT_ID = "leave-management-test";
process.env.FIREBASE_CLIENT_EMAIL = "firebase-test@leave-management-test.iam.gserviceaccount.com";
process.env.FIREBASE_PRIVATE_KEY = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
process.env.JWT_SECRET = "unit-test-secret-that-is-long-enough-32";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.ADMIN_SETUP_TOKEN = "unit-test-admin-setup-token-secret-123456";

const { app } = await import("./app.js");
const { requireRole } = await import("./middleware/auth.js");
let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("health endpoint responds without a database connection", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("malformed JSON receives a client error", async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{invalid",
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, "The request body must be valid JSON.");
});

test("unapproved browser origins are denied", async () => {
  const response = await fetch(`${baseUrl}/api/health`, { headers: { origin: "https://unapproved.example" } });
  assert.equal(response.status, 403);
  assert.match((await response.json()).message, /origin is not allowed/i);
});

test("registration validates input before writing to the database", async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "not-an-email" }),
  });
  assert.equal(response.status, 400);
  assert.ok((await response.json()).message);
});

test("first-admin setup rejects an invalid setup token before accessing the database", async () => {
  const response = await fetch(`${baseUrl}/api/auth/admin/setup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      setupToken: "incorrect-token",
      name: "Test Administrator",
      email: "admin@example.com",
      password: "a-secure-test-password",
    }),
  });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "The setup token is incorrect.");
});

test("protected employee and administrator endpoints reject missing tokens", async () => {
  const employeeResponse = await fetch(`${baseUrl}/api/leaves`);
  const adminResponse = await fetch(`${baseUrl}/api/admin/overview`);
  assert.equal(employeeResponse.status, 401);
  assert.equal(adminResponse.status, 401);
});

test("employee role is denied access to administrator operations", () => {
  let statusCode;
  let responseBody;
  let continued = false;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  requireRole("admin")({ user: { role: "employee" } }, response, () => { continued = true; });
  assert.equal(statusCode, 403);
  assert.equal(continued, false);
  assert.ok(responseBody.message);
});
