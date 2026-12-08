require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");
const path = require("path");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));
app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use(express.static(path.join(process.cwd(), "public")));
app.get("/api/health", (req, res) => res.json({ status: "ok", service: "LUME API" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/stock", require("./routes/stockRoutes"));
app.use("/api/purchase-requests", require("./routes/purchaseRequestRoutes"));
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 3000;
if (require.main === module) app.listen(port, () => console.log(`LUME запущен: http://localhost:${port}`));
module.exports = app;
