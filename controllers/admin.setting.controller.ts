import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import storeLocationService from "../services/admin_setting.service";
import { serviceResponse } from "../type/common.type";
const { createAdminSettingService, updateAdminSettingService, deleteAdminSettingService, getAdminSettingBySettingIdService, getAppVersionService, appVersionService, generateApiKey } = storeLocationService;
import jwt from "jsonwebtoken";
import { StringValue } from "../type/jwt.type";
import prisma from "../util/prisma_client";

class AdminSetting {
    constructor() { }

    async createAdminSetting(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createAdminSettingService(req?.body);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Admin Setting is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateAdminSetting(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await updateAdminSettingService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Admin Setting is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteAdminSetting(req: Request, res: Response) {
        try {
            const store_address_id: number[] = req?.body?.store_address_id;
            const serviceRes: serviceResponse = await deleteAdminSettingService(store_address_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Admin Setting is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getAdminSettingById(req: Request, res: Response) {
        try {
            const setting_id: string = (req?.params?.setting_id);
            // const testimonail_id: number = +(req?.body?.testimonail_id);
            const serviceRes: serviceResponse = await getAdminSettingBySettingIdService(setting_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Get Admin Setting Data", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }
    async getAppVersion(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getAppVersionService();

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("App verison", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async appVersion(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await appVersionService(req?.body);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("App verison added successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async revokApiKeys(req: Request, res: Response) {
        try {
            const data: serviceResponse = await generateApiKey();
            if (data?.success) {
                __success("API key revoked Successfully!", data?.data, res, false);
            }
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    // async adminHeartbeat(req: Request, res: Response) {
    //     try {
    //         const token = req.cookies?.token;

    //         if (!token) {
    //             return res.json({ online: false });
    //         }
    //         const accessToken = req.cookies.token.split(" ")[0];
    //         const decoded = jwt.verify(
    //             accessToken,
    //             process.env.JWT_SECRET
    //         ) as { id: string, role: string };
    //         if (decoded.role === "admin" && decoded.id == "1") {
    //             return res.json({ online: true });
    //         }
    //         return res.json({ online: false });
    //     } catch (err) {
    //         return res.json({ online: false });
    //     }
    // }

    async adminHeartbeat(req: Request, res: Response) {
        try {
            const token = req.cookies?.token;

            if (!token) {
                return res.json({ online: false });
            }

            const [accessToken, refreshToken] = token.split(" ");

            if (!accessToken || !refreshToken) {
                return res.json({ online: false });
            }
            // Decode access token
            const decoded = jwt.verify(
                accessToken,
                process.env.JWT_SECRET!
            ) as {
                id: string;
                role: string;
                email: string,
                phone_no: string,
                username: string,
                exp: number
            };

            if (!(decoded.role === "admin" && decoded.id === "1")) {
                return res.json({ online: false });
            }

            // -------------------------
            // CHECK ACCESS TOKEN EXPIRY
            // -------------------------
            const now = Math.floor(Date.now() / 1000);
            const timeLeft = decoded.exp - now; // seconds

            // If access token will expire in less than 5 minutes → refresh it
            if (timeLeft < 5 * 60) {
                const newAccessToken = jwt.sign(
                    {
                        id: decoded.id,
                        role: decoded.role,
                        email: decoded.email,
                        phone_no: decoded.phone_no,
                        username: decoded.username,
                    },
                    process.env.JWT_SECRET!,   // Secret is fine
                    {
                        expiresIn: `${process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN}` as StringValue

                    }
                );

                // Keep same refresh token
                const updatedFinalToken = `${newAccessToken} ${refreshToken}`;

                const userId = decoded.id;
                const oldToken = req?.cookies?.token;
                const expire_date = new Date();
                expire_date.setMonth(expire_date.getMonth() + 1);
                // check if token exists
                const existingToken = await prisma.userToken.findFirst({
                    where: {
                        user_id: BigInt(userId),
                        token: oldToken,
                    },
                });

                // update or create user token
                if (existingToken) {
                    await prisma.userToken.update({
                        where: { id: existingToken.id },
                        data: {
                            token: updatedFinalToken,
                            ex_date: expire_date,
                        },
                    });
                } else {
                    await prisma.userToken.create({
                        data: {
                            user_id: BigInt(userId),
                            token: updatedFinalToken,
                            ex_date: expire_date,
                        },
                    });
                }

                // Replace cookie with updated combination
                res.cookie("token", updatedFinalToken, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production",
                    sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                    path: "/",
                    domain: process.env.COOKIE_DOMAIN,
                });

                return res.json({
                    online: true,
                    refreshToken: updatedFinalToken,
                });
            }

            // Token fine → no refresh needed
            return res.json({ online: true });

        } catch (err) {
            return res.json({ online: false });
        }
    }


}

export default new AdminSetting;