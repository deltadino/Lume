const router = require("express").Router();
const c = require("../controllers/stockController");
const { authenticate, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

router.use(authenticate);
router.post("/move", allowRoles("ADMIN"), asyncHandler(c.move));
router.get("/history", allowRoles("ADMIN", "EMPLOYEE"), asyncHandler(c.history));
router.patch("/movements/:id/cancel", allowRoles("ADMIN"), asyncHandler(c.cancel));
router.post("/movements/:id/cancellation-request", allowRoles("EMPLOYEE"), asyncHandler(c.requestCancellation));
router.get("/cancellation-requests", allowRoles("ADMIN", "EMPLOYEE"), asyncHandler(c.cancellationRequests));
router.patch("/cancellation-requests/:id/review", allowRoles("ADMIN"), asyncHandler(c.reviewCancellation));
module.exports = router;
