const router = require("express").Router();
const c = require("../controllers/stockController");
const { authenticate } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
router.use(authenticate);
router.post("/move", asyncHandler(c.move));
router.get("/history", asyncHandler(c.history));
module.exports = router;
