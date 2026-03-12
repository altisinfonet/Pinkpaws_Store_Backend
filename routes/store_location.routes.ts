import express from "express";
const router = express.Router();
import StoreLocationService from "../controllers/store_location.controller";
const { createStoreLocation, updateStoreLocation, deleteStoreLocation, getStoreLocation, getStoreLocationById, getStoreLocations } = StoreLocationService;

router.post("/create-store-location", createStoreLocation);
router.post("/update-store-location", updateStoreLocation);
router.post("/delete-store-location", deleteStoreLocation);
router.put("/get-store-location", getStoreLocation);
router.get("/get-store-location/:id", getStoreLocationById);

// client side
router.put("/store-locations", getStoreLocations);

export default router;