import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import razorpayService from "../services/razorpay-webhook.service";
const { razorpayWebhookService } = razorpayService;


class RazorpayController {
    constructor() { }

    async razorpayWebhook(req: Request, res: Response) {
        const rawBody = req.body;

        if (!Buffer.isBuffer(rawBody)) {
            console.error("Webhook body is not a Buffer!");
            return res.status(400).send("Invalid raw body");
        }

        try {
            const signature = req.headers['x-razorpay-signature'] as string;
            const serviceRes: any = await razorpayWebhookService(signature, rawBody);

            return __success("process successful", serviceRes?.data, res, false);
        } catch (error) {
            return __error(error?.message, res);
        }
    }
}

export default new RazorpayController;