import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import leaveEmailService from "../services/leaveEmial.service";
import { serviceResponse } from "../type/common.type";
const { createLeaveEmailService, readLeaveEmailService, deleteManyLeaveEmailService, sendEmailAbandonedCartService } = leaveEmailService;

class LeaveEnailController {
    constructor() { }

    async createLeaveEmail(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createLeaveEmailService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Contact us created successfully", null, res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async readLeaveEmail(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await readLeaveEmailService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            return __success("Newslatter Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteManyLeaveEmail(req: Request, res: Response) {
        try {
            if (req?.body?.ids) {
                const serviceRes: serviceResponse = await deleteManyLeaveEmailService(req?.body?.ids || []);

                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                if (serviceRes.error) {
                    return __error(serviceRes.error, res);
                }
                __success("delete recodes successfully", JSON.parse(updatedData), res, false);
            } else {
                __error("Ids is required!", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async sendEmailAbandonedCart(req: Request, res: Response) {
        try {
            const send: any = await sendEmailAbandonedCartService()

            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Cart abandoned mail sent successfully.", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }

}

export default new LeaveEnailController;