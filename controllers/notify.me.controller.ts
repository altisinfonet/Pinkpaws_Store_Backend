import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import notifyMeService from "../services/notify.me.service";
import { serviceResponse } from "../type/common.type";
const { createNotifyMeService, deleteNotifyMeService, checkStockAndNotifyService, getNotifyService, sendNotifyMeNotificationService } = notifyMeService;

class NotifyMe {
    constructor() { }

    async createNotifyMe(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            // console.log("res?.locals---------", res?.locals);
            // console.log("userId---------", userId);

            const serviceRes: serviceResponse = await createNotifyMeService(req?.body, userId,);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Notify me is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteNotifyMe(req: Request, res: Response) {
        try {
            const store_address_id: number[] = req?.body?.store_address_id;
            const serviceRes: serviceResponse = await deleteNotifyMeService(store_address_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Notify me is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async checkStockNotify(req: Request, res: Response) {
        try {
            const productId = req.body.product_id;
            const notifyResponse: serviceResponse = await checkStockAndNotifyService(productId);

            if (notifyResponse.error) {
                return __error(notifyResponse.error, res);
            }

            __success("Stock notification processed successfully", notifyResponse.data, res, false);
        } catch (error: any) {
            __error(error.message, res);
        }
    }

    async getNotify(req: Request, res: Response) {
        try {
            const notifyResponse: serviceResponse = await getNotifyService(req?.body);

            const updatedData = JSON.stringify(notifyResponse?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            if (notifyResponse.error) {
                return __error(notifyResponse.error, res);
            }
            __success("All notify request:", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error.message, res);
        }
    }

    async sendNotifyMeNotification(req: Request, res: Response) {
        try {
            const notifyResponse: serviceResponse = await sendNotifyMeNotificationService();

            const updatedData = JSON.stringify(notifyResponse?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            if (notifyResponse.error) {
                return __error(notifyResponse.error, res);
            }
            __success("Send notification to notify users", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error.message, res);
        }
    }
}

export default new NotifyMe;