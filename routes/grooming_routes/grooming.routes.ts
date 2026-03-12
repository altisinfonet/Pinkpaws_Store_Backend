import express from "express";
const router = express.Router();
import GroomingController from "../../controllers/grooming_controllers/grooming.controller";

const { checkGroomingUser, registerGroomingCustomer, getGroomingCustomerDetails, createOrUpdateAddress, getAddress } = GroomingController;


router.post("/check-grooming-user", checkGroomingUser);
router.post("/customer-grooming-register", registerGroomingCustomer);
router.put("/get-grooming-customer-details", getGroomingCustomerDetails);
router.post("/customer-grooming-add-or-update-address", createOrUpdateAddress);
router.put("/customer-grooming-get-address", getAddress);



export default router;