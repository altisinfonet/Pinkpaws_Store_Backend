import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import RoleService from "../services/role.service";
const { createRoleService, getRoleByIdService, getRoleService, deleteRoleByIdService } = RoleService;
import { roleResponseSchema } from "../type/role.type";

class RoleController {
    constructor() { }

    async createRole(req: Request, res: Response) {
        try {
            const serviceRes: roleResponseSchema = await createRoleService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Role created successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async getRole(req: Request, res: Response) {
        try {
            const serviceRes: roleResponseSchema = await getRoleService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("All Role", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getRoleById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: roleResponseSchema = await getRoleByIdService(id);
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Role details", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async deleteRoleById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: roleResponseSchema = await deleteRoleByIdService(id);
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Role deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }
}

export default new RoleController;