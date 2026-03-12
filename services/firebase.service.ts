import { service_error, service_success } from "../_helpers/response.helper";
import admin from "../util/firebase"
import prisma from "../util/prisma_client";
import FCMAdmin from "../util/firebase";
import { saveBase64Image } from "../_helpers/common.helper";

import fs from 'fs-extra';
import crypto from 'crypto';
import path from 'path';
import orderService from "./order.service";
const firebaseJsonPath = path.join(process.cwd(), "util/firebaseAdminSDK.json");

class NotificationService {
    constructor() {
    }

    // async addFCMtokenService(userId: number, deviceToken: string) {
    //     try {
    //         const user = await prisma.user.findUnique({
    //             where: { id: userId },
    //             select: { fcm_token: true }
    //         });

    //         let updatedTokens: string[] = [];
    //         if (user?.fcm_token) {
    //             updatedTokens = typeof user.fcm_token === 'string' ? JSON.parse(user.fcm_token) : [];
    //         }

    //         if (!updatedTokens.includes(deviceToken)) {
    //             updatedTokens.push(deviceToken);
    //         } else {
    //             return service_success({ message: "Token already exists", tokens: updatedTokens });
    //         }
    //         const res = await prisma.user.update({
    //             where: { id: userId },
    //             data: { fcm_token: JSON.stringify(updatedTokens) }
    //         });

    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async addFCMtokenService(userId: number, deviceToken: []) {
        try {
            let insertedTokens = [];
            if (deviceToken && deviceToken.length > 0) {
                for (let i = 0; i < deviceToken.length; i++) {
                    let checkAvailableToken = await prisma.userFCMToken.count({
                        where: {
                            user_id: userId,
                            token: deviceToken[i]
                        }
                    });

                    if (checkAvailableToken == 0) {
                        let res = await prisma.userFCMToken.create({
                            data: {
                                user_id: userId,
                                token: deviceToken[i]
                            }
                        });

                        if (res?.id) {
                            insertedTokens.push(res.token);
                        }
                    }
                }

                return service_success({ inserted_tokens: insertedTokens });
            }
            // const user = await prisma.user.findUnique({
            //     where: { id: userId },
            //     select: { fcm_token: true }
            // });

            // console.log('userrrrrrrrrrr::: ', user);
            // // '[null]'
            // let updatedTokens: string[] = [];
            // // if (user?.fcm_token) {
            // updatedTokens = (typeof user?.fcm_token === 'string' && user?.fcm_token != '[null]') ? JSON.parse(user.fcm_token) : [];
            // // }

            // if (!updatedTokens.includes(deviceToken)) {
            //     updatedTokens.push(deviceToken);
            // }

            // const res = await prisma.user.update({
            //     where: { id: userId },
            //     data: { fcm_token: JSON.stringify(updatedTokens) }
            // });


        } catch (error) {
            return service_error(error);
        }
    }

    async fetchNotificationService(payload: { notification_type: "ALL_USER", page: number, rowPerPage: number }) {
        try {

            const prisma1 = prisma.$extends({
                result: {
                    pushNotification: {
                        image: {
                            needs: { image: true },
                            compute(src) {
                                if (src.image != null && src.image != '' && src.image != undefined) {
                                    if (src.image.startsWith('https://')) {
                                        return `${src.image}`;
                                    } else if (src.image.startsWith('http://')) {
                                        return `${src.image}`;
                                    } else {
                                        return `${process.env.BASE_PATH}/${process.env.NOTIFICATION_IMAGE_VIEW_PATH}/${src.image}`
                                    }
                                } else {
                                    return '';
                                }
                            },
                        },
                    }
                },
            });

            let query: any = {
                where: {
                    notification_type: payload?.notification_type
                },
                orderBy: {
                    id: 'desc'
                },
                select: {
                    id: true,
                    title: true,
                    body: true,
                    image: true,
                    url: true,
                    created_at: true,
                    updated_at: true
                }
            };

            if (payload?.page && payload?.rowPerPage) {
                query["skip"] = (payload?.page - 1) * payload?.rowPerPage;
                query["take"] = payload?.rowPerPage;
            }

            let getNotification = await prisma1.pushNotification.findMany(query);

            return service_success(getNotification);

        } catch (error) {
            return service_error(error);
        }
    }

    async addNotificationDataService(payload: any) {
        try {
            let image = '';
            if (payload?.image_url == "" && payload?.image_base != "") {
                let base64String = payload?.image_base;
                const matches = base64String.match(/^data:(image\/\w+);base64,/);

                if (!matches) {
                    return service_error('Invalid Base64 image string.');
                    // throw new Error('Invalid Base64 image string.');
                }

                let outputDir = `${process.env.NOTIFICATION_IMAGE_VIEW_PATH}/`;

                if (!fs.existsSync(outputDir)) {
                    fs.mkdirSync(outputDir, { recursive: true });
                }

                const mimeType = matches[1];
                const extension = mimeType.split('/')[1];

                const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');

                const binaryData = Buffer.from(base64Data, 'base64');

                const uniqueName = crypto.randomUUID();
                const fileName = `${uniqueName}.${extension}`;
                const filePath = path.join(outputDir, fileName);

                const fullPath = `${filePath}`;

                // Write the binary data to a file
                fs.writeFile(fullPath, binaryData, (err: any) => {
                    if (err) {
                        console.error('Error saving the image:', err);
                        return service_error("Error saving the image");
                    } else {
                        console.log('Image saved successfully:', fullPath);
                        // let filename = fullPath.split('/').pop();
                        // return service_success({
                        //     filename
                        // });
                    }
                });

                // const fileRes: any = saveBase64Image(payload?.image_base, `${process.env.NOTIFICATION_IMAGE_VIEW_PATH}/`)

                // if (fileRes?.success) {
                // console.log('filesssssssssssssssssssssss ressssssssss==========> ', fileRes)
                // let fileName = fileRes?.data?.filename;
                image = `${process.env.BASE_PATH}/${process.env.NOTIFICATION_IMAGE_VIEW_PATH}/${fileName}`
                // } else {
                // image = payload?.image_url;
                // }
                // } else {
                // image = payload?.image_url ? payload?.image_url : "";
            } else {
                image = payload?.image_url ? payload?.image_url : "";
            }

            let create = await prisma.pushNotification.create({
                data: {
                    title: payload?.title,
                    body: payload?.body,
                    url: payload?.url,
                    // image: payload?.image_url ? payload?.image_url : payload?.filename ? payload?.filename : "",
                    image: image,
                    notification_type: "ALL_USER"
                }
            });

            return service_success(create);

        } catch (error) {
            return service_error(error);
        }
    }

    async fetchAllDeviceTokensService() {
        try {
            let deviceTokens: string[] = [];

            let deviceTokenData = await prisma.userFCMToken.findMany({
                select: {
                    token: true,
                }
            });


            if (deviceTokenData && deviceTokenData?.length > 0) {
                deviceTokenData.forEach((device) => {
                    deviceTokens.push(device.token);
                })
            };

            return service_success([...new Set(deviceTokens)]);
        } catch (error) {
            return service_error(error);
        }
    }

    async fetchUserDetailsForResentViewService() {
        try {
            let deviceTokens: {}[] = [];

            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                            },
                        },
                    }
                },
            })

            let deviceTokenData = await prisma1.userWishList.findMany({
                orderBy: {
                    created_at: "desc"
                },
                where: {
                    list_type: "RESENTLYVIEWPRODUCT"
                },
                distinct: ["user_id"],
                select: {
                    id: true,
                    user_id: true,
                    user: {
                        select: {
                            id: true,
                            email: true,
                            phone_no: true,
                            user_fcm_tokens: {
                                select: {
                                    token: true
                                }
                            }
                        }
                    },
                    product: {
                        select: {
                            id: true,
                            name: true,
                            short_description: true,
                            images: {
                                select: {
                                    id: true,
                                    src: true
                                }
                            }
                        }
                    }
                }
            });

            if (deviceTokenData && deviceTokenData?.length > 0) {
                deviceTokenData.forEach(async (data) => {
                    if (data?.user && data?.user?.user_fcm_tokens && data?.user.user_fcm_tokens?.length > 0) {

                        let tokens: string[] = [];
                        data.user.user_fcm_tokens.forEach((token) => {
                            tokens.push(token.token);
                        });

                        let uniqueTokens = [...new Set(tokens)];

                        let productTitle = data?.product?.name ? data?.product?.name : "title";
                        let productBody = data?.product?.short_description ? data?.product?.short_description : "description";
                        let productImage = data?.product?.images && data?.product?.images?.length > 0 ? data?.product?.images[0]?.src : "";

                        const message = {
                            notification: {
                                title: "Fetch It Before It’s Gone!",
                                body: productTitle,
                                image: productImage,
                                // default_sound: true
                                // title: "Greetings!",
                                // body: "This is a bulk notification.",
                            },
                            // tokens: tokens, // Replace with device tokens
                            tokens: uniqueTokens, // Replace with device tokens
                            // tokens: ["<TOKEN_1>", "<TOKEN_2>", "<TOKEN_3>"], // Replace with device tokens
                        };

                        await FCMAdmin
                            .messaging()
                            .sendEachForMulticast(message)
                            .then((response) => {
                                console.log(`${response.successCount} messages were sent successfully`);
                                // deviceTokens.push({
                                //     "success_count": response.successCount,
                                //     "tokens": tokens,
                                // });
                            })
                            .catch((error) => {
                                console.error("Error sending messages:", error);
                            });
                    }
                })
            }

            return service_success(deviceTokens);
        } catch (error) {
            return service_error(error);
        }
    }

    async orderConfirmationNotificationService(orderId: number) {
        try {

            const options: Intl.DateTimeFormatOptions = {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
            };

            const fcm_token = await prisma.order.findMany({
                where: {
                    id: orderId
                },
                select: {
                    user: {
                        select: {
                            user_fcm_tokens: {
                                select: {
                                    token: true,
                                }
                            }
                        }
                    }
                }
            })
            // console.log("fcm_token--->>>", fcm_token[0].user.user_fcm_tokens[0].token);

            const orderData = await prisma.order.findUnique({
                where: {
                    id: orderId
                },
                select: {
                    order_status: {
                        select: {
                            shipping: true,
                        }
                    }
                }
            })
            const shippingZip = JSON.parse(orderData?.order_status?.shipping ? orderData?.order_status?.shipping : "")

            let zipcode = shippingZip && shippingZip?.postcode
                ? shippingZip?.postcode
                : "";
            let deliveryDate = await orderService.DeliveryDate({ zipcode });
            let estimatedDeliveryDate = deliveryDate ? deliveryDate?.toLocaleDateString("en-US", options) : "";

            if (!fcm_token || fcm_token.length === 0 || fcm_token[0].user.user_fcm_tokens.length === 0) {
                return service_error("Not a mobile user!!");
            }
            else {
                const fcm_tokens = fcm_token.flatMap(fcm =>
                    fcm.user.user_fcm_tokens.map(tokenObj => tokenObj.token)
                );
                // console.log("fcm_tokens--->>>", fcm_tokens);
                const title = "Order Placed Successfully.";
                const body = `Order ID: #${orderId}, Estimated Delivery Date: ${estimatedDeliveryDate}.`
                const message = {
                    notification: {
                        title,
                        body,
                    },
                    tokens: fcm_tokens,
                };
                const response = await admin.messaging().sendEachForMulticast(message);
                console.log("response+++>>>>>", response.responses[0].error);

                const results = response.responses.map((res: any, index: any) => ({
                    token: fcm_tokens[index],
                    success: res.success,
                    error: res.error?.message,
                }));
                return service_success(results);
            }
        } catch (error) {
            console.log("Not a mobile user");
            return service_error(error);
        }
    }

    async sendFirebaseNotification(deviceTokens: string[], title: string, body: string, url: string) {
        try {
            console.log("deviceTokens+++++++++", deviceTokens);

            const message = {
                notification: {
                    title,
                    body,
                },
                data: { url: url || '' },
                tokens: deviceTokens,
            };

            const response = await admin.messaging().sendEachForMulticast(message);
            const results = response.responses.map((res: any, index: any) => ({
                token: deviceTokens[index],
                success: res.success,
                error: res.error?.message,
            }));

            return service_success(results);
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserService() {
        try {
            // const res = await prisma.userWishList.findMany({
            //     where: {
            //         list_type: 'RESENTLYVIEWPRODUCT',
            //     },
            //     select: {
            //         user_id: true,
            //         product_id: true,
            //         user: {
            //             select: {
            //                 id: true,
            //                 fcm_token: true,
            //             },
            //         },
            //     },
            // });

            // const userProducts: { [key: string]: { user: { id: string; fcm_token: string | null }; product_ids: number[] } } = {};
            // const recentlyViewedProductsFCMtoken: string[] = [];

            // res.forEach(item => {
            //     const userIdString = item.user_id.toString();
            //     if (!userProducts[userIdString]) {
            //         userProducts[userIdString] = {
            //             user: {
            //                 id: item.user.id.toString(),
            //                 fcm_token: item.user.fcm_token,
            //             },
            //             product_ids: [],
            //         };
            //     }
            //     userProducts[userIdString].product_ids.push(Number(item.product_id));

            //     if (item.user.fcm_token && !recentlyViewedProductsFCMtoken.includes(item.user.fcm_token)) {
            //         recentlyViewedProductsFCMtoken.push(item.user.fcm_token);
            //     }
            // });

            // const finalResult = Object.values(userProducts).map(userData => ({
            //     product_id: userData.product_ids.join(', '),
            //     user: userData.user,
            // }));

            // return service_success({
            //     data: finalResult,
            //     recentlyViewedProductsFCMtoken,
            // });

            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }

    async getNotificationPreferenceService(userId: any) {
        try {
            const res = await prisma.userSettingCategory.findMany({
                where: {
                    parent: null
                },
                select: {
                    id: true,
                    name: true,
                    key: true,
                    sub_categories: {
                        select: {
                            id: true,
                            name: true,
                            key: true,
                            checked: true,
                        }
                    }
                },
            });

            if (res && res?.length > 0) {
                await Promise.all(res?.map(async (items) => {
                    if (items?.sub_categories && items?.sub_categories?.length > 0) {
                        let sub_categories = await Promise.all(items.sub_categories.map(async (subItems) => {
                            let isAvailable = await prisma.userSetting.count({
                                where: {
                                    user_id: userId,
                                    user_setting_category_id: subItems?.id
                                }
                            });

                            if (isAvailable) {
                                subItems.checked = true;
                            }

                            // if (subItems?.id) {
                            // insertedTokens.push(subItems.key);
                            // }

                            // console.log("subItemss::: ", subItems)
                            return subItems;
                        }));

                        items.sub_categories = sub_categories;
                        return items;
                    }
                }));
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async uploadJSONservice(payload: any) {
        try {
            if (!payload || !payload.path) {
                return service_error("No file provided.");
            }
            if (!fs.existsSync(payload.path)) {
                return service_error("Uploaded file not found at temporary path.");
            }
            const uploadDirectory = path.dirname(firebaseJsonPath);
            const tempPath = `${firebaseJsonPath}.tmp`;

            if (!fs.existsSync(uploadDirectory)) {
                fs.mkdirSync(uploadDirectory, { recursive: true });
            }
            await fs.move(payload.path, tempPath, { overwrite: true });
            if (fs.existsSync(firebaseJsonPath)) {
                await fs.unlink(firebaseJsonPath);
            }
            await fs.rename(tempPath, firebaseJsonPath);

            if (!fs.existsSync(firebaseJsonPath)) {
                return service_error("File move failed.");
            }
            return service_success(null);
        }
        catch (error) {
            return service_error("Failed to update Firebase JSON file.");
        }
    }

    async updateUserPreferencesService(userId: number, payload: { id: any, checked: boolean }) {
        try {
            let checkAvailablePrefence = await prisma.userSettingCategory.count({
                where: {
                    id: payload?.id,
                    parent: {
                        notIn: null
                    }
                }
            });

            if (checkAvailablePrefence > 0) {
                if (payload?.checked == false) {
                    let checkOldPreferences = await prisma.userSetting.count({
                        where: {
                            user_id: userId,
                            user_setting_category_id: payload?.id
                        }
                    });

                    if (checkOldPreferences) {
                        await prisma.userSetting.deleteMany({
                            where: {
                                user_id: userId,
                                user_setting_category_id: payload?.id
                            }
                        });
                    }
                } else {
                    let checkOldPreferences = await prisma.userSetting.count({
                        where: {
                            user_id: userId,
                            user_setting_category_id: payload?.id
                        }
                    });

                    if (!checkOldPreferences) {
                        let res = await prisma.userSetting.create({
                            data: {
                                user_id: userId,
                                user_setting_category_id: payload?.id
                            }
                        });
                    }
                }
            }

            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }


    // async updateUserPreferencesService(userId: number, preference_ids: []) {
    //     try {

    //         // let insertedTokens = [];
    //         if (preference_ids && preference_ids.length > 0) {

    //             let checkOldPreferences = await prisma.userSetting.count({
    //                 where: {
    //                     user_id: userId
    //                 }
    //             });

    //             if (checkOldPreferences) {
    //                 await prisma.userSetting.deleteMany({
    //                     where: {
    //                         user_id: userId
    //                     }
    //                 });
    //             }

    //             for (let i = 0; i < preference_ids.length; i++) {
    //                 let checkAvailablePrefence = await prisma.userSettingCategory.count({
    //                     where: {
    //                         id: preference_ids[i],
    //                         parent: {
    //                             notIn: null
    //                         }
    //                     }
    //                 });

    //                 if (checkAvailablePrefence > 0) {
    //                     let res = await prisma.userSetting.create({
    //                         data: {
    //                             user_id: userId,
    //                             user_setting_category_id: preference_ids[i]
    //                         }
    //                     });

    //                     // if (res?.id) {
    //                     //     insertedTokens.push(res.token);
    //                     // }
    //                 }
    //             }

    //             // return service_success({ inserted_tokens: insertedTokens });
    //             return service_success("");
    //         }
    //         // const user = await prisma.user.findUnique({
    //         //     where: { id: userId },
    //         //     select: { fcm_token: true }
    //         // });

    //         // console.log('userrrrrrrrrrr::: ', user);
    //         // // '[null]'
    //         // let updatedTokens: string[] = [];
    //         // // if (user?.fcm_token) {
    //         // updatedTokens = (typeof user?.fcm_token === 'string' && user?.fcm_token != '[null]') ? JSON.parse(user.fcm_token) : [];
    //         // // }

    //         // if (!updatedTokens.includes(deviceToken)) {
    //         //     updatedTokens.push(deviceToken);
    //         // }

    //         // const res = await prisma.user.update({
    //         //     where: { id: userId },
    //         //     data: { fcm_token: JSON.stringify(updatedTokens) }
    //         // });


    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

}

export default new NotificationService;
