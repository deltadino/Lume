const request = require("supertest");
const app = require("../src/server");
describe("Auth validation", () => {
  test("unknown route returns 404", async () => {
    const res = await request(app).get("/api/not-real");
    expect(res.statusCode).toBe(404);
  });
  test("protected products route returns 401 without token", async () => {
    const res = await request(app).get("/api/products");
    expect(res.statusCode).toBe(401);
  });
});
