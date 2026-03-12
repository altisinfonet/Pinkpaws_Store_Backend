import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import StatusService from "../services/status.service";
import { statusResponseSchema } from "../type/status.type";

class StatusController {
    constructor() { }

    async createStatus(req: Request, res: Response) {
        try {
            const serviceRes: statusResponseSchema = await StatusService.createStatusService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Status created successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async getStatus(req: Request, res: Response) {
        try {
            const serviceRes: statusResponseSchema = await StatusService.getStatusService(req?.body);
 
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("All Status", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getStatusById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: statusResponseSchema = await StatusService.getStatusByIdService(id);
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Status details", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }
}

export default new StatusController;