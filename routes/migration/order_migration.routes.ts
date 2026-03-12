import express from "express";
const router = express.Router();
import OrderMigration from "../../controllers/migration/order_migration.controller";

router.get("/order-migration", OrderMigration.migrationOrder);
router.get("/order-note-migration", OrderMigration.migrationOrderNotes);
router.get("/order-refund-migration", OrderMigration.migrationOrderRefund);

export default router;