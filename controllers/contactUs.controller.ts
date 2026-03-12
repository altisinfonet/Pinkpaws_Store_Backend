import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import contactUsService from "../services/contactUs.service";
import { serviceResponse } from "../type/common.type";
const { createContactUsService, readContactUsService, deleteManyService } = contactUsService;

class ContactUsController {
    constructor() { }

    async createContactUs(req: Request, res: Response) {
        try {

            const {email}=req.body;


            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return __error("please provide a valid email", res);
            }

            const serviceRes: serviceResponse = await createContactUsService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Contact us created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async readContactUs(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await readContactUsService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Contact us read successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMany(req: Request, res: Response) {
        try {
            if (req?.body?.ids) {
                const serviceRes: serviceResponse = await deleteManyService(req?.body?.ids || []);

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
}

export default new ContactUsController;