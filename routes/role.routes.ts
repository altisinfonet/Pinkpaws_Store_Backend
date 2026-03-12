import express from "express";
const router = express.Router();
import RoleController from "../controllers/role.controller";
const { createRole, getRole, getRoleById, deleteRoleById } = RoleController;

router.post("/create-role", createRole);
router.put("/get-role", getRole);
router.get("/get-role/:id", getRoleById);
router.delete("/delete-role/:id", deleteRoleById);

export default router;