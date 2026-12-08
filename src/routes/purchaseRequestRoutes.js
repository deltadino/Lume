const router = require("express").Router();
const c = require("../controllers/purchaseRequestController");
const { authenticate, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

router.use(authenticate);
router.get("/", allowRoles("ADMIN", "EMPLOYEE"), asyncHandler(c.list));
router.post("/", allowRoles("ADMIN", "EMPLOYEE"), asyncHandler(c.create));
router.patch("/:id/review", allowRoles("ADMIN"), asyncHandler(c.review));
module.exports = router;
