import express from "express";
const router = express.Router();
import ContactUSController from "../controllers/contactUs.controller";
const { createContactUs, readContactUs, deleteMany } = ContactUSController;

router.post("/create-contact-us", createContactUs);
router.put("/read-contact-us", readContactUs);
router.post("/delete-contact-us", deleteMany);

export default router;