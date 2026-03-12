import axios from "axios";
import { getAdminSettingMeta } from "../../util/common";
import prisma from "../../util/prisma_client";
import { service_error, service_success } from "../../_helpers/response.helper";

class cronService {
    constructor() { }

    async sendNotifyMeWp(product_id: bigint, phone_number: number, user_id?: bigint) {
        try {
            const productData = await prisma.product.findFirst({
                where: {
                    id: product_id
                },
                select: {
                    name: true,
                    slug: true,
                    permalink: true
                }
            });
            const WPconfiguaration = await prisma.adminSetting.findFirst({
                where: {
                    setting_id: "_WHATSAPP"
                },
                select: {
                    metadata: true,
                }
            })
            const metaData = WPconfiguaration?.metadata;

            const productName = productData?.name
            const productSlug = productData?.slug

            if (metaData) {
                const parsedMetadata = JSON.parse(metaData);
                const URL = parsedMetadata?.url;
                const authToken = parsedMetadata?.apiKey;
                const templateData = await getAdminSettingMeta("_NOTIFYME")
                const lang = "en";
                let userName = ""
                let payload: any = ''
                if (user_id) {
                    const userData = await prisma.user.findUnique({
                        where: {
                            id: user_id
                        },
                        select: {
                            id: true,
                            first_name: true,
                            last_name: true,
                            phone_no: true
                        }
                    });

                    userName = `${userData?.first_name} ${userData?.last_name}`
                    payload = {
                        countryCode: "+91",
                        phoneNumber: `${phone_number}`,
                        type: "Template",
                        template: {
                            name: templateData,
                            languageCode: lang,
                            bodyValues: [
                                `${productName}`],
                            buttonValues: {
                                "0": [`${productSlug}`]
                            }
                        }
                    };
                    console.log("payload++++>>", payload);

                }
                else {
                    userName = `User`
                    payload = {
                        countryCode: "+91",
                        phoneNumber: `${phone_number}`,
                        type: "Template",
                        template: {
                            name: templateData,
                            languageCode: lang,
                            bodyValues: [
                                `${userName}`,
                                `${productName}`
                            ],
                            buttonValues: {
                                "0": [`${productSlug}`]
                            }
                        }
                    };
                }
                const response = await axios.post(URL, payload, {
                    headers: {
                        "Authorization": `Basic ${authToken}`,
                        "Content-Type": "application/json"
                    }
                });
                if (response?.data?.result) {
                    console.log('Message sent successfully to', phone_number);
                }
                return service_success(response?.data);
            }
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new cronService;
