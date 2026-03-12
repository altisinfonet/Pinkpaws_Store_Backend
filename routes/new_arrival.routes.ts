import express from "express";
const router = express.Router();
import ArrivalController from "../controllers/new_arrival.controller";
import { optionalVerifyToken } from "../middlewares/optional_auth";
const { createArrivalProduct, updateArrival, deleteArrival, getArrival, getArrivalById, getArrivals, createArrivalRank } = ArrivalController;

// router.post("/create-arrival-rank", createArrivalRank)
// router.post("/create-arrival-product", createArrivalProduct);
// router.post("/update-arrival", updateArrival);
// router.post("/delete-arrival", deleteArrival);
// router.put("/get-arrival", getArrival);
// router.get("/get-arrival/:id", getArrivalById);

router.post('/update-homepage-new-arrivals', ArrivalController.updateHomepageNewArrivals);
router.get('/get-new-arrivals', ArrivalController.getNewArrivals);

// client side
router.put("/new-arrivals", optionalVerifyToken, ArrivalController.getArrivals);

export default router;