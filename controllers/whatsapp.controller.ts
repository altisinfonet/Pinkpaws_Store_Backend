import { NextFunction, Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import whatsappService from "../services/whatsapp.service";


class whatsappController {
    constructor() { }

    async sendWpConfirmOrderController(req: Request, res: Response) {
        try {
            const orderId = req.body.order_id;
            const estimatedDelivery = req.body?.estimatedDelivery;

            const send: any = await whatsappService.sendWpOrderMessage(orderId, estimatedDelivery)
            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Order confirm message Sent Successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }

    async sendInvoice(req: Request, res: Response) {
        try {
            const orderId = req.params.id;
            const send: any = await whatsappService.sendInvoiceService(BigInt(orderId))
            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Order confirm message Sent Successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }


    async sendWpCancelOrderController(req: Request, res: Response) {
        try {
            const orderId = req.body.order_id;
            const send: any = await whatsappService.sendWpCancelOrderService(orderId)
            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Order cancel message Sent Successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }
    async sendWpOrderUpdateController(req: Request, res: Response) {
        try {
            const orderId = req?.body?.order_id;
            const awb = req?.body?.awb;

            const send: any = await whatsappService.sendWpOrderUpdateService(orderId, awb)
            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Order update message Sent Successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }

    async sendWpAbandonedCartController(req: Request, res: Response) {
        try {
            const send: any = await whatsappService.sendWpAbandonedCart()

            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Cart abandoned message Sent Successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }

    async sendOTPWpController(req: Request, res: Response) {
        try {
            const otp = req?.body?.OTP
            const phone_number = req?.body?.phone_number
            const fullName = req?.body?.name
            const send: any = await whatsappService.sendOTPWp(otp, phone_number, fullName)

            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("OTP Sent Successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }
    async sendNotifyWpController(req: Request, res: Response) {
        try {

            const send: any = await whatsappService.sendNotifyWp();

            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Notify user Successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }

    async sendGiftcardController(req: Request, res: Response) {
        try {
            const send: any = await whatsappService.sendGiftcardService(req?.body);

            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Giftcard send successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }

}

export default new whatsappController;
