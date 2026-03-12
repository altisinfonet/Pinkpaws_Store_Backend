import express from "express";
const router = express.Router();
import locationAndCityController from "../controllers/locationAndCity.controller";
import { verifyAdminToken } from "../middlewares/admin_auth";

router.route("/location-and-city")
    .post(verifyAdminToken, locationAndCityController.createLocationAndCity)
    .put(locationAndCityController.getLocationAndCity);

router.route("/location-and-city/:id")
    .get(locationAndCityController.getLocationAndCityById)
    .patch(verifyAdminToken, locationAndCityController.updateLocationAndCity)
    .delete(verifyAdminToken, locationAndCityController.deleteLocationAndCity);

export default router;