import express from "express";
const router = express.Router();
import GoogleMapController from "../../controllers/GLOBAL/gooleMap.controller";
const { getLocations } = GoogleMapController;

router.put("/get-locations-google-map", getLocations);

export default router;