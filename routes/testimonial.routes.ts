import express from "express";
const router = express.Router();
import TestimonialController from "../controllers/testimonial.controller";
import { upload } from "../config/multer.config";
const uploadFields = [
    { name: "image_url" },
];
const { createTestimonial, updateTestimonial, deleteTestimonial, getTestimonial, getTestimonialById, getTestimonials, updateTestimonialImage } = TestimonialController;

router.post("/create-testimonial", createTestimonial);
router.post("/update-testimonial-image", upload.fields(uploadFields),updateTestimonialImage); 
router.post("/update-testimonial", updateTestimonial);
router.post("/delete-testimonial", deleteTestimonial);
router.put("/get-testimonial", getTestimonial);
router.get("/get-testimonial/:id", getTestimonialById);

// client side
router.get("/testimonials", getTestimonials);

export default router;