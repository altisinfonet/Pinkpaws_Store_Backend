import express from "express";
const router = express.Router();
import FAQController from "../controllers/faq.controller";
const { createFAQModule, createFAQ, updateFAQModule, updateFAQModuleRank, updateFAQ, updateFAQRank, deleteFAQModule, deleteFAQ, getFAQModule, getFAQByModule, getFAQModuleById, getFAQById, getFAQs } = FAQController;


router.post("/create-faq-module", createFAQModule);
router.post("/update-faq-module", updateFAQModule);
router.post("/update-faq-module-rank", updateFAQModuleRank);
router.post("/delete-faq-module", deleteFAQModule);
router.put("/get-faq-module", getFAQModule);
router.get("/get-faq-module/:id", getFAQModuleById);

router.post("/create-faq", createFAQ);
router.post("/update-faq", updateFAQ);
router.post("/update-faq-rank", updateFAQRank);
router.post("/delete-faq", deleteFAQ);
router.put("/get-faq-by-module", getFAQByModule);
router.get("/get-faq/:id", getFAQById);



// client side
router.put("/faqs", getFAQs);

export default router;