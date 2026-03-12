import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import smsService from "../services/sms.service";


class smsController {
    constructor() { }

    async sendSmsOtp(req: Request, res: Response) {
        try {
            const send: any = await smsService.sendSmsOtpService(req?.body)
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
}

export default new smsController;
