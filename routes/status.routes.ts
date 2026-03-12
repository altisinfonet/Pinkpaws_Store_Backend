import express from "express";
const router = express.Router();
import Status from "../controllers/status.controller";

router.post("/create-status", Status.createStatus);
router.put("/get-status", Status.getStatus);
router.get("/get-status/:id", Status.getStatusById);

export default router;