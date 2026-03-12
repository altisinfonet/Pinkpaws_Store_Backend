import express from "express";
const router = express.Router();
import StoreLocationService from "../controllers/store.address.controller";
const { createStoreLocation, updateStoreLocation, deleteStoreLocation, getStoreLocation, getStoreLocationById } = StoreLocationService;

router.post("/create-store-address", createStoreLocation);
router.post("/update-store-address", updateStoreLocation);
router.post("/delete-store-address", deleteStoreLocation);
router.put("/get-store-address", getStoreLocation);
router.get("/get-store-address/first", getStoreLocationById);

export default router;