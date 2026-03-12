import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { randomBytes, createHmac } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { hashData } from "../util/common";

class AdminSettingService {
    constructor() {
    }

    async createAdminSettingService(payload: any) {
        try {
            const res = await prisma.adminSetting.create({
                data: {
                    setting_id: payload?.setting_id,
                    metadata: payload?.metadata
                }
            })
            return service_success(res);

        } catch (error) {
            return service_error(error);
        }
    }

    async updateAdminSettingService(payload: any) {
        try {
            const data = await prisma.adminSetting.findFirst({
                where: {
                    setting_id: payload?.setting_id,
                }
            })
            let res;
            if (!data) {
                res = await prisma.adminSetting.create({
                    data: {
                        setting_id: payload?.setting_id,
                        metadata: payload?.metadata
                    }
                })
            } else {
                res = await prisma.adminSetting.update({
                    where: {
                        setting_id: payload?.setting_id,
                    },
                    data: {
                        metadata: payload?.metadata
                    }
                })
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteAdminSettingService(store_location_id: number[]) {
        try {
            if (store_location_id && store_location_id?.length) {
                for (let s = 0; s < store_location_id.length; s++) {
                    const res = await prisma.adminSetting.deleteMany({
                        where: {
                            id: store_location_id[s]
                        }
                    });
                }
            }
            return service_success("Delete Admin Settings Recode Successfully Completed!");
        } catch (error) {
            return service_error(error);
        }
    }


    async getAdminSettingBySettingIdService(setting_id: string) {
        try {
            const res = await prisma.adminSetting.findFirst({
                where: {
                    setting_id
                },
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getAppVersionService() {
        try {
            const res = await prisma.appVersion.findFirst();
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async appVersionService(payload: any) {
        try {
            let res;
            if (payload?.id) {
                res = await prisma.appVersion.update({
                    where: {
                        id: payload?.id
                    },
                    data: {
                        android: payload?.android,
                        ios: payload?.ios
                    }
                })
            } else {
                res = await prisma.appVersion.create({
                    data: {
                        android: payload?.android,
                        ios: payload?.ios
                    }
                })
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // function generateApiKey(): { apiKey: string; apiSecret: string } {
    //     const apiKey: string = uuidv4(); // Generate a unique API key (UUID)
    //     const apiSecret: string = randomBytes(32).toString('hex'); // Generate a 256-bit (32 bytes) secret key

    //     return { apiKey, apiSecret };
    // }

    generateApiKey = async () => {
        try {
            const apiKey: string = uuidv4(); // Generate a unique API key (UUID)
            const apiSecret: string = randomBytes(32).toString('hex'); // Generate a 256-bit (32 bytes) secret key

            const clientApiSecret = hashData(apiKey, apiSecret);

            await prisma.adminSetting.update({
                where: {
                    setting_id: "_APICLIENT"
                },
                data: {
                    metadata: JSON.stringify({ apiKey, apiSecret, clientApiSecret })
                }
            });

            return service_success({ apiKey, apiSecret: clientApiSecret });
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new AdminSettingService;