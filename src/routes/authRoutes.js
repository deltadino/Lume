const router = require("express").Router();
const c = require("../controllers/authController");
const { authenticate, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
router.post("/login", asyncHandler(c.login));
router.post("/guest", asyncHandler(c.guest));
router.post("/register", authenticate, allowRoles("ADMIN"), asyncHandler(c.register));
router.get("/me", authenticate, (req, res) => res.json(req.user));
module.exports = router;
