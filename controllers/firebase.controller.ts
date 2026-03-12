import { NextFunction, Request, Response } from "express";
import { __error, __success, service_error } from "../_helpers/response.helper";
import jwt from "jsonwebtoken";
import cookie from "cookie";
import NotificationService from "../services/firebase.service";
import prisma from "../util/prisma_client";
import { generateRandomUsername } from "../util/common";
import FCMAdmin from "../util/firebase";
import { product_category_file_move } from "../_helpers/common.helper";
import { isValidImage } from "../config/nodemailer.config";
import { signToken, StringValue } from "../type/jwt.type";
const {
    addFCMtokenService,
    sendFirebaseNotification,
    getUserService,
    fetchAllDeviceTokensService,
    fetchNotificationService,
    fetchUserDetailsForResentViewService,
    orderConfirmationNotificationService,
    addNotificationDataService,
    getNotificationPreferenceService,
    uploadJSONservice,
    updateUserPreferencesService
} = NotificationService;

class firebasaeController {
    constructor() { }

    async newUser(req: Request, res: Response, next: NextFunction) {
        try {
            let guestUsername = generateRandomUsername({ f: 'guest', l: '' })
            const createGuestUser = await prisma.user.create({
                data: {
                    username: guestUsername,
                    role_id: 3,
                    pink_id: 0,
                    first_name: 'first',
                    last_name: 'last',
                    email: `${guestUsername}.guest.temp`,
                }
            });

            if (createGuestUser && createGuestUser?.id) {
                const createWallet = await prisma.wallet.create({
                    data: {
                        user_id: createGuestUser?.id,
                        total_amount: 0
                    }
                })
            }
            console.log('createGuestUser: ', createGuestUser);
            res.locals.userData = createGuestUser;
            // console.log("res.locals.userData---------------------", res.locals.userData);

            // const accessToken = jwt.sign(
            // {
            //     id: createGuestUser?.id.toString(),
            //     email: createGuestUser?.email,
            //     phone_no: createGuestUser?.phone_no,
            //     username: createGuestUser?.username,
            //     role: 'customer'

            // },
            //     process.env.JWT_SECRET!,
            //     {
            //         expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME || '1h',
            //     }
            // );


            const accessToken = signToken(
                {
                    id: createGuestUser?.id.toString(),
                    email: createGuestUser?.email,
                    phone_no: createGuestUser?.phone_no,
                    username: createGuestUser?.username,
                    role: 'customer'

                },
                `${process.env.ACCESS_TOKEN_EXPIRATION_TIME}` as StringValue
            );

            const refreshToken = jwt.sign(
                {
                    id: createGuestUser?.id.toString(),
                    email: createGuestUser?.email,
                    phone_no: createGuestUser?.phone_no,
                    username: createGuestUser?.username,
                    role: 'customer'
                },
                process.env.REFRESH_JWT_SECRET!
            );

            const finalToken = `${accessToken} ${refreshToken}`;

            var currentDate = new Date();

            let currentMonth = currentDate.getMonth();
            let currentYear = currentDate.getFullYear();

            let newMonth = currentMonth + 1;
            let newYear = currentYear;

            if (newMonth > 11) {
                newMonth = 0;
                newYear++;
            }

            let expire_date = new Date(currentDate);
            expire_date.setFullYear(newYear, newMonth);

            let userTokenCount = await prisma.userToken.count({
                where: {
                    user_id: createGuestUser?.id,
                    token: req?.cookies?.token
                }
            })

            if (userTokenCount) {
                let updateUserToken = await prisma.userToken.updateMany({
                    where: {
                        user_id: createGuestUser?.id,
                        token: req?.cookies?.token
                    },
                    data: {
                        token: finalToken,
                        ex_date: expire_date
                    }
                })
            } else {
                let addUserToken = await prisma.userToken.create({
                    data: {
                        user_id: createGuestUser?.id,
                        token: finalToken,
                        ex_date: expire_date
                    }
                })
            }

            const infiniteDate = new Date(9999, 0, 1);

            res.set(
                "Set-Cookie",
                cookie.serialize("token", finalToken, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
                    // secure: true,
                    sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                    expires: infiniteDate,
                    path: "/",
                    domain: process.env.COOKIE_DOMAIN
                })
            );

            return __success("A new user created.", "", res, false);

        } catch (error: any) {
            console.log(error);
            res.clearCookie("token");
            return __error("something went to wrong", res);
        }
    }

    async addFCMToken(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            console.log("UserId----------", userId);

            const { device_token } = req.body;
            if (device_token && device_token?.length > 0) {
                const serviceRes: any = await addFCMtokenService(userId, device_token)

                if (serviceRes?.error) {
                    return __error(serviceRes?.error, res);
                }

                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                return __success("FCM token stored successfully.", JSON.parse(updatedData), res, false);
            } else {
                return __error("Please provide necessary informations.", res);
            }


        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    // async sendNotificationToAllUsers(req: Request, res: Response) {
    //     try {
    //         if (req.file?.path) {
    //             const isValid = await isValidImage(req.file.path);
    //             console.log("isValid+++++++++>>>>>>>>", isValid);

    //             if (!isValid) {
    //                 return __error(`Invalid image file: ${req.file.originalname}`, res);
    //             }
    //         }
    //         const { title, body, image_url, image_file, image_base, url } = req.body;

    //         console.log('req:body:::::::::::: ', req.body);

    //         let fetchAllDeviceTokens: any = await fetchAllDeviceTokensService();
    //         if (!fetchAllDeviceTokens) {
    //             return service_error("No device token found")
    //         }
    //         if (title != "" && body != "") {
    //             // let image = '';
    //             let addNotificationData: any = await addNotificationDataService({ ...req.body, ...req.file });
    //             if (addNotificationData?.success) {
    //                 // if (image_url == "" && image_file != "") {
    //                 //     const fileRes: any = product_category_file_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.NOTIFICATION_IMAGE_PATH}`, { ...req?.file });
    //                 //     if (fileRes?.success) {
    //                 //         image = `${process.env.BASE_PATH}/${process.env.NOTIFICATION_IMAGE_VIEW_PATH}/${req?.body?.filename}`
    //                 //     } else {
    //                 //         image = image_url;
    //                 //     }
    //                 // } else {
    //                 //     image = image_url ? image_url : "";
    //                 // }

    //                 // const updatedData = JSON.stringify(addNotificationData?.data, (_key, value) => {
    //                 //     return typeof value === 'bigint' ? value = value.toString() : value
    //                 // });

    //                 // return __success("Notification sent successfully.", JSON.parse(updatedData), res, false);
    //                 // const now = new Date();
    //                 // now.setMinutes(now.getMinutes() + 2);  // Add 2 minutes to the current time
    //                 // let times = now.toISOString();  // Return the updated time in ISO format

    //                 const message = {
    //                     notification: {
    //                         title,
    //                         body,
    //                         image: addNotificationData?.data?.image ? addNotificationData?.data?.image : "",
    //                         // default_sound: true
    //                         // title: "Greetings!",
    //                         // body: "This is a bulk notification.",
    //                     },
    //                     data: { url: url || '' },
    //                     // android: {
    //                     // collapse_key: "string",
    //                     // "priority": enum(AndroidMessagePriority),
    //                     // "ttl": string,
    //                     // "restricted_package_name": string,
    //                     // "data": {
    //                     //     string: string,
    //                     //     ...
    //                     // },
    //                     // notification: {
    //                     // title,
    //                     // body,
    //                     // icon: `${process.env.BASE_PATH}/${process.env.NOTIFICATION_IMAGE_VIEW_PATH}/icon/fav-icon-noti.png`,
    //                     // color: "#ff5733",
    //                     // event_time: `${times}`
    //                     // click_action: "https://www.altisinfonet.com"
    //                     // },
    //                     // "fcm_options": {
    //                     //     object(AndroidFcmOptions)
    //                     // },
    //                     // "direct_boot_ok": boolean
    //                     // },
    //                     tokens: fetchAllDeviceTokens?.success ? fetchAllDeviceTokens?.data : [], // Replace with device tokens
    //                     // tokens: ["<TOKEN_1>", "<TOKEN_2>", "<TOKEN_3>"], // Replace with device tokens
    //                 };

    //                 console.log('messsssssssssssss body: ', message);

    //                 const updatedData = JSON.stringify(addNotificationData?.data, (_key, value) => {
    //                     return typeof value === 'bigint' ? value = value.toString() : value
    //                 });

    //                 await FCMAdmin
    //                     .messaging()
    //                     .sendEachForMulticast(message)
    //                     .then(async (response) => {
    //                         console.log("response+++++++++++++>>>>>", response);

    //                         console.log(`${response.successCount} messages were sent successfully`);
    //                         return __success(`${response.successCount} messages were sent successfully`, JSON.parse(updatedData), res, false);
    //                     })
    //                     .catch((error) => {
    //                         console.error("Error sending messages:", error);
    //                         return __error("Messages were not sent successfully.", res);
    //                     });
    //             } else {
    //                 return __error(addNotificationData?.error, res);
    //             }
    //         } else {
    //             return __error("Please provide necessary informations.", res);
    //         }

    //     } catch (error: any) {
    //         console.log(error, "skjbfhsefghwruiweruiweriuwer")
    //         return __error("Something went wrong", res);
    //         // return __error("Something went wrongggggggg", error);
    //     }
    // }







    async sendNotificationToAllUsers(req: Request, res: Response) {
        try {
            if (req.file?.path) {
                const isValid = await isValidImage(req.file.path);
                if (!isValid) {
                    return __error(`Invalid image file: ${req.file.originalname}`, res);
                }
            }

            const { title, body, image_url, image_file, image_base, url } = req.body;
            console.log('req:body:::::::::::: ', req.body);

            const fetchAllDeviceTokens: any = await fetchAllDeviceTokensService();
            if (!fetchAllDeviceTokens || !fetchAllDeviceTokens?.data?.length) {
                return service_error("No device tokens found");
            }

            if (!title || !body) {
                return __error("Please provide necessary informations.", res);
            }

            const addNotificationData: any = await addNotificationDataService({ ...req.body, ...req.file });
            if (!addNotificationData?.success) {
                return __error(addNotificationData?.error, res);
            }

            const image = addNotificationData?.data?.image || "";

            const allTokens = fetchAllDeviceTokens?.data;
            const chunkSize = 500;
            const results: any[] = [];

            console.log(`Total tokens: ${allTokens.length}`);

            for (let i = 0; i < allTokens.length; i += chunkSize) {
                const chunk = allTokens.slice(i, i + chunkSize);

                const message = {
                    notification: { title, body, image },
                    data: { url: url || '' },
                    tokens: chunk,
                };

                try {
                    const response = await FCMAdmin.messaging().sendEachForMulticast(message);
                    console.log(`Batch ${Math.floor(i / chunkSize) + 1} sent successfully: ${response.successCount} successes`);

                    results.push(response);
                    // Optional delay to avoid throttling
                    await new Promise((resolve) => setTimeout(resolve, 200));
                } catch (error) {
                    console.error(`Error in batch ${Math.floor(i / chunkSize) + 1}:`, error);
                }
            }

            const totalSuccess = results.reduce((sum, r) => sum + (r.successCount || 0), 0);
            const updatedData = JSON.stringify(addNotificationData?.data, (_k, v) =>
                typeof v === 'bigint' ? v.toString() : v
            );

            return __success(
                `${totalSuccess} messages were sent successfully in ${results.length} batches.`,
                JSON.parse(updatedData),
                res,
                false
            );

        } catch (error: any) {
            console.error("Notification error:", error);
            return __error("Something went wrong", res);
        }
    }














    async notificationList(req: Request, res: Response) {
        try {
            const request = req.body;

            if (request?.notification_type !== "" && request?.notification_type === "ALL_USER") {
                let fetchNotifications: any = await fetchNotificationService(req?.body);

                if (fetchNotifications?.error) {
                    return __error(fetchNotifications?.error, res);
                }

                const updatedData = JSON.stringify(fetchNotifications?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                return __success(`list of notifications`, JSON.parse(updatedData), res, false);
            } else {
                return __error("Please provide necessary informations.", res);
            }

        } catch (error: any) {
            return __error("Something went wrong", res);
        }
    }

    async resentViewNotification(req: Request, res: Response) {
        try {
            let fetchUserDetailsForResentView: any = await fetchUserDetailsForResentViewService();

            if (fetchUserDetailsForResentView?.error) {
                return __error(fetchUserDetailsForResentView?.error, res);
            }

            const updatedData = JSON.stringify(fetchUserDetailsForResentView?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            return __success(`notification sent successfully`, JSON.parse(updatedData), res, false);

        } catch (error: any) {
            return __error("Something went wrong", res);
        }
    }

    async orderConfirmationNotification(req: Request, res: Response) {
        try {
            const order_id = req.body.order_id
            let sendNotification: any = await orderConfirmationNotificationService(order_id);

            if (sendNotification?.error) {
                return __error(sendNotification?.error, res);
            }

            const updatedData = JSON.stringify(sendNotification?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            return __success(`Order notification sent successfully`, JSON.parse(updatedData), res, false);
        }
        catch (error: any) {
            return __error("Something went wrong", res);
        }
    }

    async notification(req: Request, res: Response) {
        try {
            const { title, body, deviceTokens, url } = req.body;

            // const Res: any = await getUserService();
            // const res2 = JSON.parse(Res.recentlyViewedProductsFCMtoken);
            // console.log("res2+++++++++", res2);

            // if (res2 && Array.isArray(res2)) {
            //     const deviceTokens: string[] = res2
            //     console.log("++++++++++++++++++++++", deviceTokens);
            //     if (!Array.isArray(deviceTokens) || deviceTokens.length === 0) {
            //         return __error("Device tokens must be a non-empty array.", res);
            //     }

            const serviceRes: any = await sendFirebaseNotification(deviceTokens, title, body, url);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value.toString() : value;
            });

            __success("Notification sent successfully.", JSON.parse(updatedData), res, false);
            // }
        } catch (error: any) {
            __error("Something went wrong", res);
        }
    }
    async getUser(req: Request, res: Response) {
        try {
            // const { title, body, deviceTokens } = req.body;
            // if (!Array.isArray(deviceTokens) || deviceTokens.length === 0) {
            //     return __error("Device tokens must be a non-empty array.", res);
            // }

            const serviceRes: any = await getUserService();

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value.toString() : value;
            });

            __success("User who recently viewed products are.", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error("Something went wrong", res);
        }
    }

    async fetchNotificationPreferences(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            console.log("UserId----------", userId);

            // const { title, body, deviceTokens } = req.body;
            // if (!Array.isArray(deviceTokens) || deviceTokens.length === 0) {
            //     return __error("Device tokens must be a non-empty array.", res);
            // }

            const serviceRes: any = await getNotificationPreferenceService(userId);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value.toString() : value;
            });

            return __success("Notification Preference List.", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            return __error("Something went wrong", res);
        }
    }

    async uploadJSON(req: Request, res: Response) {
        try {
            if (!req.file) {
                return __error("No file uploaded.", res);
            }
            console.log("Uploaded file details:", req.file);
            const uploadResponse: any = await uploadJSONservice({ ...req.file });

            if (uploadResponse?.error) {
                return __error(uploadResponse?.error, res);
            }
            return __success("JSON file uploaded successfully.", uploadResponse?.data, res, false);
        } catch (error) {
            return __error("Something went wrong", res);
        }
    }

    async updateNotificationPreferences(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            console.log("UserId----------", userId);

            const { id, checked } = req.body;
            if (id && typeof checked === 'boolean') {
                const serviceRes: any = await updateUserPreferencesService(userId, req?.body)

                if (serviceRes?.error) {
                    return __error(serviceRes?.error, res);
                }

                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                return __success("Notification Preference is updated successfully.", JSON.parse(updatedData), res, false);
            } else {
                return __error("Please provide necessary informations.", res);
            }


        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

}

export default new firebasaeController;