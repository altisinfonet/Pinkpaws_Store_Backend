import express from "express";
const router = express.Router();
import LeavEmailForNewsLetter from "../controllers/leaveEmail.controller";
const { createLeaveEmail, readLeaveEmail, deleteManyLeaveEmail, sendEmailAbandonedCart } = LeavEmailForNewsLetter;

router.post("/create-leave-email", createLeaveEmail);
router.put("/read-leave-email", readLeaveEmail);
router.post("/delete-leave-email", deleteManyLeaveEmail);

router.post("/send-abandoned-cart-email", sendEmailAbandonedCart)

export default router;