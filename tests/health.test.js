const request = require("supertest");
const app = require("../src/server");
describe("Health endpoint", () => {
  test("returns API status", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});
