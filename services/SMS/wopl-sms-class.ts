import axios, { AxiosResponse } from 'axios';
import { format } from 'util';
import prisma from '../../util/prisma_client';

interface SendSMSParams {
    numbers: string[];
    smsMessage: string;
}

class Woplsmsclass {
    private apiKey = "NDgzNTQ4NGY3NjM5NzQzNDY1NGE0MjMyNjQ0NjU5NGE=";
    // private sender = "PNKPWS";
    // private url = "https://api.textlocal.in/send";

    constructor(private session: any, private woplcommon: any) { }

    public getMessage(option = 1, ...prms: any[]): { smsMessage: string } | {} {
        const smsTemplates: { [key: number]: string } = {
            0: "%s is your OTP for New Account Registration on PinkPaws Website",
            1: "%s is your OTP to login to Pink Paws Account",
            6: "%s is your OTP for account deactivation.",
            9: "%s is your OTP.",
            2: "You have left with %s items in your cart at Pinkpaws. Please click on this link %s to view.",
            3: "You have left with %s items in your cart at Pinkpaws. Please click on this link %s to view.",
            4: "The Product %s is available now at Pinkpaws. Please click on this link %s to purchase the same.",
            5: "The Product %s is available now at Pinkpaws. Please click on this link %s to purchase the same.",
            7: "Hi %s, Thanks for purchasing from Pinkpaws Store! Your order #%d is confirmed. We will send you the tracking details when you order ships.",
            8: "Hello user your order confirmd."
        };
    
        return smsTemplates[option] ? { smsMessage: format(smsTemplates[option], ...prms) } : {};
    }    

    public async sendSMS(param: SendSMSParams): Promise<number> {
        // const data = {
        //     apikey: this.apiKey,
        //     numbers: [`91${param.numbers.join(',')}`],
        //     sender: encodeURIComponent(this.sender),
        //     message: encodeURIComponent(param.smsMessage)
        // };

        try {
            let getCredentialData = await prisma.adminSetting.findFirst({
                where: {
                    setting_id: "_SMS"
                },
                select: {
                    id: true,
                    setting_id: true,
                    metadata: true
                }
            });
            if (getCredentialData && getCredentialData?.id) {
                let credentialDetail = JSON.parse(getCredentialData?.metadata);

                let url = credentialDetail?.url;
                console.log("url-->>",url);
                
                let sender = credentialDetail?.sender;
                let apikey = credentialDetail?.apikey;

                const data = {
                    apikey: apikey,
                    numbers: [`91${param.numbers.join(',')}`],
                    sender: encodeURIComponent(sender),
                    message: encodeURIComponent(param.smsMessage)
                };

                const response: AxiosResponse<any> = await axios.post(`${url}/?apikey=${apikey}&numbers=91${param.numbers.join(',')}&sender=${encodeURIComponent(sender)}&message=${encodeURIComponent(param.smsMessage)}`, data, {
                    headers: { 'Content-Type': 'application/json' }
                });

                // const response: AxiosResponse<any> = await axios.post('https://api.textlocal.in/send/', data, {
                //    withCredentials: true
                // });
                // this.woplcommon.logIt(["sendSMS", 111, numbers, smsMessage, response.data]);
                console.log('sms_login: ', response?.data, data);

                return response.data.status === "success" ? 1 : 2;
            } else {
                return 2;
            }
        } catch (error) {
            console.error('Error sending SMS:', error);
            return 2;
        }
    }

    public async get_shorturl(url: string): Promise<string | null> {
        try {
            const response: AxiosResponse<any> = await axios.post('https://api.textlocal.in/create_shorturl/', {
                apikey: this.apiKey,
                url: url
            }, {
                headers: { 'Content-Type': 'application/json' }
            });
            return response.data.shorturl || null;
        } catch (error) {
            console.error('Error creating short URL:', error);
            return null;
        }
    }
}

export default Woplsmsclass;
