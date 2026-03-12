import express from "express";
const router = express.Router();
import UserMigration from "../../controllers/migration/user_migration.controller";

router.get("/user-migration", UserMigration.migrationUser);
router.get("/user-wallet-migration", UserMigration.migrationUserWallet);
router.get("/user-link-to-grooming-migration", UserMigration.userLinkToGroomingMigration);

export default router;