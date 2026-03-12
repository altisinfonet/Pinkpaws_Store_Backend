import axios from 'axios';
import prisma from "../util/prisma_client";
import { service_error, service_success } from '../_helpers/response.helper';

class smsService {
    constructor() { }

    async sendSmsOtpService(payload: any) {
        try {
            const SMSconfiguaration = await prisma.adminSetting.findFirst({
                where: {
                    setting_id: "_SMS"
                },
                select: {
                    metadata: true,
                }
            })
            const metaData = SMSconfiguaration?.metadata;
            if (metaData) {
                const parsedMetadata = JSON.parse(metaData);
                const URL = parsedMetadata?.url;
                const sender = parsedMetadata?.sender;
                const api_id = parsedMetadata?.apikey;
                const api_password = parsedMetadata?.apiPassword;

                const smsPayload = {
                    api_id,
                    api_password,
                    sms_type: "OTP",
                    sms_encoding: "text",
                    sender,
                    number: payload?.phone_no,
                    message: `Dear Customer, Your OTP for Pink Paws is ${payload?.OTP}. Valid for 10 minutes. Do not share this OTP with anyone.`,
                    template_id: "188718"
                }

                const response: any = await axios.post(URL, smsPayload, {
                    headers: {
                        "Content-Type": "application/json"
                    }
                });
                return service_success(response?.data?.data);
            }
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new smsService;