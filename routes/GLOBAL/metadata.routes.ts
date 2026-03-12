import express from "express";
const router = express.Router();
import MetaDataController from "../../controllers/GLOBAL/metaData.controller";
const { createGlobalMeta, updateGlobalMeta, getGlobalMetaBySlug } = MetaDataController;

router.post("/create-meta", createGlobalMeta);
router.post("/update-meta", updateGlobalMeta);
router.put("/get-slug-by-meta", getGlobalMetaBySlug);

export default router;