import express from "express";
const router = express.Router();
import CouponMigration from "../../controllers/migration/coupon_migration.controller";

router.get("/coupon-migration", CouponMigration.migrationCoupon);

export default router;