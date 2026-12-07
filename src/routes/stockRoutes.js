const router = require("express").Router();
const c = require("../controllers/stockController");
const { authenticate, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

router.use(authenticate);
router.post("/move", allowRoles("ADMIN"), asyncHandler(c.move));
router.get("/history", allowRoles("ADMIN"), asyncHandler(c.history));
module.exports = router;
