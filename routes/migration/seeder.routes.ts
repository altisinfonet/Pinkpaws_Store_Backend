import express from "express";
const router = express.Router();
import Seeder from "../../controllers/migration/seeder.controller";

// database with initial data
router.get("/seed-migration", Seeder.seedInitialData);

export default router;