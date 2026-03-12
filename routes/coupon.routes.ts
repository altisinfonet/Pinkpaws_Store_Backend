import express from "express";
const router = express.Router();
import CouponController from "../controllers/coupon.controller";
import { verifyToken } from "../middlewares/auth";
import { verifyAdminToken } from "../middlewares/admin_auth";
const { createCoupon, updateCoupon, deleteCoupon, couponVerify, getCoupon, getCouponById, getCoupons } = CouponController;

router.post("/create-coupon", createCoupon);
router.post("/update-coupon", updateCoupon);
router.post("/delete-coupon", deleteCoupon);
router.put("/get-coupon", getCoupon);
// router.get("/get-coupon/:id", getCouponById);



router.route("/coupon")
    .post(verifyAdminToken, CouponController.createNewCoupon)
    .put(verifyAdminToken, CouponController.getNewCoupons);

router.route("/coupon/:id")
    .get(verifyAdminToken, CouponController.getNewCouponById)
    .patch(verifyAdminToken, CouponController.updateNewCoupon)
    .delete(verifyAdminToken, CouponController.deleteNewCoupon);




// client side
router.post("/coupon-verity", verifyToken, couponVerify);
// router.get("/get-coupons", getCoupons);

export default router;