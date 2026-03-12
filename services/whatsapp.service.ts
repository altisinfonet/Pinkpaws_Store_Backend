import axios from 'axios';
import prisma from "../util/prisma_client";
import { service_error, service_success } from '../_helpers/response.helper';
import { getAdminSettingMeta, getAwbNumber, getShortUrl } from "../util/common";
import pincodeService from './DTDC/pincode.service';

class whatsappService {
    constructor() { }
    // async sendWpOrderMessage(orderId: number) {
    //     try {
    //         const imageURL = "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg"
    //         const Data = await prisma.order.findFirst({
    //             where: {
    //                 id: orderId
    //             },
    //             select: {
    //                 order_items: {
    //                     select: {
    //                         order_product_lookup: {
    //                             select: {
    //                                 p_gross_revenue: true,
    //                                 p_net_revenue: true,
    //                                 product: {
    //                                     select: {
    //                                         name: true
    //                                     }
    //                                 }
    //                             }
    //                         }
    //                     }
    //                 },
    //                 user: {
    //                     select: {
    //                         first_name: true,
    //                         last_name: true,
    //                         phone_no: true
    //                     }
    //                 },
    //                 order_status: {
    //                     select: {
    //                         net_total: true,
    //                         total_sales: true
    //                     }
    //                 }
    //             }
    //         });
    //         const WPconfiguaration = await prisma.adminSetting.findFirst({
    //             where: {
    //                 setting_id: "_WHATSAPP"
    //             },
    //             select: {
    //                 metadata: true,
    //             }
    //         })
    //         const metaData = WPconfiguaration?.metadata;

    //         const productData = Data?.order_items.map(item => item.order_product_lookup?.product?.name).join(', ');

    //         const userData = Data?.user;
    //         const total = Data?.order_status?.total_sales ? Data?.order_status?.total_sales : 0;
    //         const totalAmount = +(+(total)).toFixed(2)
    //         const campaign = await getAdminSettingMeta("_WPORDERCAMPAIGN")
    //         if (metaData) {
    //             const parsedMetadata = JSON.parse(metaData);
    //             const apiKey = parsedMetadata?.apiKey;
    //             const url = parsedMetadata?.url;
    //             const payload = {
    //                 apiKey: `${apiKey}`,
    //                 campaignName: `${campaign}`,
    //                 destination: `91${userData?.phone_no}`,
    //                 userName: `${userData?.first_name} ${userData?.last_name}`,
    //                 templateParams: [
    //                     `${userData?.first_name} ${userData?.last_name}`,
    //                     productData,
    //                     totalAmount
    //                 ],
    //                 media: {
    //                     url: imageURL,
    //                     filename: "Pinkpaws_store"
    //                 }
    //             };

    //             const response = await axios.post(url, payload);
    //             console.log("WhatsApp API response:", response.data);
    //             return service_success(response.data);
    //         }
    //     } catch (error) {
    //         console.error("Error sending WhatsApp message:", error);
    //         return service_error(error);
    //     }
    // };

    async sendWpOrderMessage(orderId: number, estimatedDelivery?: String) {
        try {
            const Data = await prisma.order.findFirst({
                where: {
                    id: orderId
                },
                select: {
                    order_items: {
                        select: {
                            order_product_lookup: {
                                select: {
                                    p_gross_revenue: true,
                                    p_net_revenue: true,
                                    product: {
                                        select: {
                                            name: true
                                        }
                                    }
                                }
                            }
                        }
                    },
                    user: {
                        select: {
                            first_name: true,
                            last_name: true,
                            phone_no: true
                        }
                    },
                    order_status: {
                        select: {
                            net_total: true,
                            total_sales: true,
                            billing: true,
                        }
                    }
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

            const productData = Data?.order_items.map(item => item.order_product_lookup?.product?.name).join(', ');

            const userData = Data?.user;
            const user_billing = JSON.parse(Data?.order_status?.billing)

            const userName = `${userData?.first_name} ${userData?.last_name}`
            const user_name = `${user_billing.first_name} ${user_billing.last_name}`
            const name = userName !== '' || null ? user_name : userName

            const total = Data?.order_status?.total_sales ? Data?.order_status?.total_sales : 0;
            const totalAmount = +((+(total)).toFixed(2))
            if (metaData) {
                const parsedMetadata = JSON.parse(metaData);
                const url = parsedMetadata?.url;
                const authToken = parsedMetadata?.apiKey;
                const templateData = await getAdminSettingMeta("_ORDERPLACED")
                const lang = "en";
                const template = templateData;
                const payload = {
                    countryCode: "+91",
                    phoneNumber: `${userData?.phone_no}`,
                    type: "Template",
                    template: {
                        name: template,
                        languageCode: lang,
                        headerValues: [
                            "https://drive.google.com/file/d/1j3UVJYgYNwPXyhtUh6syLkAgaoafXK5N/view?usp=sharing",
                        ],
                        bodyValues: [
                            `${name}`,
                            `${orderId}`,
                            `${productData}`,
                            `${totalAmount}`,
                            `${estimatedDelivery}`
                        ],
                    }
                };
                const response = await axios.post(url, payload, {
                    headers: {
                        "Authorization": `Basic ${authToken}`,
                        "Content-Type": "application/json"
                    }
                });
                if (response?.data?.result) {
                    console.log('Message sent successfully to', userData?.phone_no);
                }
                return service_success(response?.data);
            }
        } catch (error) {
            console.error("Error sending WhatsApp message:", error);
            return service_error(error);
        }
    };

    async sendInvoiceService(orderId: bigint) {
        try {
            const WPconfiguaration = await prisma.adminSetting.findFirst({
                where: {
                    setting_id: "_WHATSAPP"
                },
                select: {
                    metadata: true,
                }
            })
            const metaData = WPconfiguaration?.metadata;

            const Data = await prisma.order.findFirst({
                where: {
                    id: orderId
                },
                select: {
                    order_items: {
                        select: {
                            order_product_lookup: {
                                select: {
                                    p_gross_revenue: true,
                                    p_net_revenue: true,
                                    product: {
                                        select: {
                                            name: true
                                        }
                                    }
                                }
                            }
                        }
                    },
                    user: {
                        select: {
                            first_name: true,
                            last_name: true,
                            phone_no: true
                        }
                    },
                    order_status: {
                        select: {
                            net_total: true,
                            total_sales: true,
                            billing: true,
                        }
                    }
                }
            });
            const user_billing = JSON.parse(Data?.order_status?.billing)
            const userName = `${Data?.user?.first_name} ${Data?.user?.last_name}`
            const user_name = `${user_billing.first_name} ${user_billing.last_name}`
            const name = userName !== '' || null ? user_name : userName
            if (metaData) {
                const parsedMetadata = JSON.parse(metaData);
                const url = parsedMetadata?.url;
                const authToken = parsedMetadata?.apiKey;
                const templateData = await getAdminSettingMeta("_ORDERINVOICE")
                const lang = "en";
                const template = templateData;
                const pdf = `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/order/${orderId}/${orderId}_invoice.pdf`
                const payload = {
                    countryCode: "+91",
                    phoneNumber: `${Data?.user?.phone_no}`,
                    type: "Template",
                    template: {
                        name: template,
                        languageCode: lang,
                        headerValues: [
                            pdf,
                        ],
                        bodyValues: [
                            `${name}`,
                            `#${orderId}`,
                        ],
                    }
                };

                const response = await axios.post(url, payload, {
                    headers: {
                        "Authorization": `Basic ${authToken}`,
                        "Content-Type": "application/json"
                    }
                });
                if (response?.data?.result) {
                    console.log('Message sent successfully to', Data?.user?.phone_no);
                }
                return service_success(response?.data);
            }
        } catch (error) {
            return service_error(error);
        }
    }


    async sendWpCancelOrderService(orderId: number) {
        try {
            const Data = await prisma.order.findFirst({
                where: {
                    id: orderId
                },
                select: {
                    order_items: {
                        select: {
                            order_product_lookup: {
                                select: {
                                    p_gross_revenue: true,
                                    p_net_revenue: true,
                                    product: {
                                        select: {
                                            name: true
                                        }
                                    }
                                }
                            }
                        }
                    },
                    user: {
                        select: {
                            first_name: true,
                            last_name: true,
                            phone_no: true
                        }
                    },
                    order_status: {
                        select: {
                            net_total: true,
                            total_sales: true,
                            billing: true,
                        }
                    }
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

            const productData = Data?.order_items.map(item => item.order_product_lookup?.product?.name).join(', ');

            const userData = Data?.user;
            const user_billing = JSON.parse(Data?.order_status?.billing)

            const userName = `${userData?.first_name} ${userData?.last_name}`
            const user_name = `${user_billing.first_name} ${user_billing.last_name}`
            const name = userName !== '' || null ? user_name : userName

            const total = Data?.order_status?.total_sales ? +((+Data?.order_status?.total_sales).toFixed(2)) : 0;
            const totalAmount = +(+(total)).toFixed(2)

            if (metaData) {
                const parsedMetadata = JSON.parse(metaData);
                const url = parsedMetadata?.url;
                const authToken = parsedMetadata?.apiKey;
                const templateData = await getAdminSettingMeta("_ORDERCANCEL")
                const lang = "en";
                const template = templateData;
                const payload = {
                    countryCode: "+91",
                    phoneNumber: `${userData?.phone_no}`,
                    type: "Template",
                    template: {
                        name: template,
                        languageCode: lang,
                        bodyValues: [
                            `${name}`,
                            `${orderId}`,
                            `${productData}`,
                            `${totalAmount}`,
                            "https://www.pinkpaws.co.in/contact-us"
                        ],
                    }
                };

                const response = await axios.post(url, payload, {
                    headers: {
                        "Authorization": `Basic ${authToken}`,
                        "Content-Type": "application/json"
                    }
                });
                if (response?.data?.result) {
                    console.log('Message sent successfully to', userData?.phone_no);
                }
                return service_success(response?.data);
            }
        } catch (error) {
            console.error("Error sending WhatsApp message:", error);
            return service_error(error);
        }
    };

    async sendGiftcardService(payload: {
        card_id: number;
        phone_numbers: string[];
    }) {
        try {
            const { card_id, phone_numbers } = payload;
            const giftCard = await prisma.giftCard.findUnique({
                where: { id: Number(card_id) },
                select: {
                    code: true,
                    amount: true,
                    expire_at: true,
                },
            });

            if (!giftCard) {
                return service_error("Gift card not found");
            }

            const shortURL = "pinkpaws.co.in"
            const WPconfiguaration = await prisma.adminSetting.findFirst({
                where: { setting_id: "_WHATSAPP" },
                select: { metadata: true },
            });

            const metaData = WPconfiguaration?.metadata;
            if (!metaData) {
                return service_error("WhatsApp configuration not found");
            }

            const parsedMetadata = JSON.parse(metaData);
            const url = parsedMetadata?.url;
            const authToken = parsedMetadata?.apiKey;

            const bodyValues = [
                giftCard.amount.toString(),
                giftCard.code,
                giftCard.expire_at
                    ? new Date(giftCard.expire_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                    })
                    : "N/A",
                shortURL,
            ];

            const lang = "en";

            const sendPromises = phone_numbers.map(async (phone) => {
                const payload = {
                    countryCode: "+91",
                    phoneNumber: phone,
                    type: "Template",
                    template: {
                        name: "pinkpaws_giftcard",
                        languageCode: lang,
                        bodyValues,
                    },
                };

                try {
                    const response = await axios.post(url, payload, {
                        headers: {
                            Authorization: `Basic ${authToken}`,
                            "Content-Type": "application/json",
                        },
                    });

                    if (response?.data?.result) {
                        console.log(`Message sent successfully to ${phone}`);
                    } else {
                        console.warn(`Failed to send message to ${phone}`);
                    }

                    return response?.data;
                } catch (err) {
                    console.error(`Error sending message to ${phone}:`, err.message);
                    return null;
                }
            });

            const results = await Promise.all(sendPromises);

            return service_success(results);
        } catch (error) {
            console.error("Error sending WhatsApp gift cards:", error);
            return service_error(error);
        }
    }

    async sendWpOrderUpdateService(orderId: number, awb_number: string) {
        try {
            const options: any = {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
            };
            if (awb_number) {
                const Data = await prisma.order.findFirst({
                    where: {
                        id: orderId
                    },
                    select: {
                        order_items: {
                            select: {
                                order_product_lookup: {
                                    select: {
                                        p_gross_revenue: true,
                                        p_net_revenue: true,
                                        product: {
                                            select: {
                                                name: true
                                            }
                                        }
                                    }
                                }
                            }
                        },
                        user: {
                            select: {
                                first_name: true,
                                last_name: true,
                                phone_no: true,
                            }
                        },
                        order_status: {
                            select: {
                                net_total: true,
                                total_sales: true,
                                billing: true,
                                date_created: true
                            }
                        }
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
                const productData = Data?.order_items.map(item => item.order_product_lookup?.product?.name).join(', ');
                const orderAmount = Data?.order_status?.total_sales ? +((+Data?.order_status?.total_sales).toFixed(2)) : 0;
                const userData = Data?.user;
                const user_billing = JSON.parse(Data?.order_status.billing)

                const userName = `${userData?.first_name} ${userData?.last_name}`
                const user_name = `${user_billing.first_name} ${user_billing.last_name}`
                const name = userName !== '' && userName !== null ? userName : user_name

                let orderDateDay = Data?.order_status?.date_created?.toLocaleDateString("en-US", options);
                // console.log("orderDateDay++++>>>>>", orderDateDay);


                const metaData = WPconfiguaration?.metadata;
                const templateData = await getAdminSettingMeta("_ORDERUPDATE")
                const lang = "en";
                const template = templateData;
                const shortTrackUrl = `https://www.dtdc.in/trace.asp`

                if (metaData) {
                    const parsedMetadata = JSON.parse(metaData);
                    const authToken = parsedMetadata?.apiKey;
                    const url = parsedMetadata?.url;

                    const payload = {
                        countryCode: "+91",
                        phoneNumber: `${userData?.phone_no}`,
                        type: "Template",
                        template: {
                            name: template,
                            languageCode: lang,
                            bodyValues: [
                                `${name}`,
                                `${orderId}`,
                                `${productData}`,
                                `Rs. ${orderAmount}`,
                                `${orderDateDay}`,
                                `${awb_number}`,
                                `${shortTrackUrl}`
                            ],
                        }
                    };
                    const response = await axios.post(url, payload, {
                        headers: {
                            "Authorization": `Basic ${authToken}`,
                            "Content-Type": "application/json"
                        }
                    });
                    if (response?.data?.result) {
                        console.log('Message sent successfully to', userData?.phone_no);
                    }
                    return service_success(response?.data);
                }
            }
        } catch (error) {
            return service_error(error);
        }
    }

    // async sendWpAbandonedCart() {
    //     try {
    //         const HoursAgo = new Date(Date.now() - 1 * 60 * 60 * 1000);  // 1 hours ago            
    //         const siteUrl = "https://pinkstore.altisinfonet.in/order" // process.env.WEB_BASE_PATH
    //         const url = await getShortUrl(siteUrl)

    //         const userData = await prisma.abandonedCart.findFirst({
    //             where: {
    //                 updated_at: {
    //                     lte: HoursAgo
    //                 }
    //             },
    //             select: {
    //                 user: {
    //                     select: {
    //                         id: true,
    //                         first_name: true,
    //                         last_name: true,
    //                         phone_no: true
    //                     }
    //                 },
    //                 quantity: true,
    //             }
    //         });
    //         console.log("userData-------------->>>>>>>>>>>>>", userData);


    //         // const userIds = userData.map(cart => cart.customer_id);
    //         // const users = await prisma.user.findMany({
    //         //     where: {
    //         //         id: { in: userIds }
    //         //     },
    //         //     select: {
    //         //         id: true,
    //         //         first_name: true,
    //         //         last_name: true,
    //         //         phone_no: true
    //         //     }
    //         // });

    //         // const responseData = userData.map(cart => {
    //         //     const user = users.find(u => u.id === cart.customer_id);
    //         //     return {
    //         //         customer_id: cart.customer_id,
    //         //         totalProductCount: cart._sum.quantity,
    //         //         first_name: user?.first_name,
    //         //         last_name: user?.last_name,
    //         //         phone_no: user?.phone_no
    //         //     };
    //         // });

    //         for (const user of userData) {
    //             const campaign = await getAdminSettingMeta("_ABANDONEDCART");
    //             const payload = {
    //                 apiKey: `${process.env.WHATSAPP_API_KEY}`,
    //                 campaignName: `${campaign}`,
    //                 destination: `91${user.phone_no}`,
    //                 userName: `${user.first_name} ${user.last_name}`,
    //                 templateParams: [
    //                     `${user.first_name} ${user.last_name}`,
    //                     `${user.totalProductCount}`,
    //                     `${url}`
    //                 ]
    //             };

    //             console.log("WhatsApp Payload:", payload);
    //             try {
    //                 const response = await axios.post('https://backend.api-wa.co/campaign/mds-digital/api/v2', payload);
    //                 if (response.status === 200) {
    //                     console.log('Message sent successfully to', user.phone_no);
    //                 }
    //             } catch (error) {
    //                 console.error('Error sending WhatsApp message to', user.phone_no, error);
    //             }
    //         }

    //         return service_success(userData);
    //     } catch (error) {
    //         console.error("Error sending WhatsApp message:", error);
    //         return service_error(error);
    //     }
    // }
    // async sendWpAbandonedCart() {
    //     try {
    //         const HoursAgo = new Date(Date.now() - 1 * 60 * 60 * 1000); // 1 hour ago
    //         const siteUrl = "https://pinkstore.altisinfonet.in/order"; // Base URL for orders
    //         const url = await getShortUrl(siteUrl);

    //         const abandonedCarts = await prisma.abandonedCart.findMany({
    //             where: {
    //                 updated_at: {
    //                     lte: HoursAgo
    //                 },
    //                 notification_count: {
    //                     lt: 5
    //                 }
    //             },
    //             select: {
    //                 id: true,
    //                 user: {
    //                     select: {
    //                         id: true,
    //                         first_name: true,
    //                         last_name: true,
    //                         phone_no: true
    //                     }
    //                 },
    //                 quantity: true,
    //                 updated_at: true,
    //                 notification_count: true,
    //             }
    //         });
    //         const WPconfiguaration = await prisma.adminSetting.findFirst({
    //             where: {
    //                 setting_id: "_WHATSAPP"
    //             },
    //             select: {
    //                 metadata: true,
    //             }
    //         })
    //         const metaData = WPconfiguaration?.metadata;
    //         if (metaData) {
    //             const parsedMetadata = JSON.parse(metaData);
    //             const apiKey = parsedMetadata?.apiKey;
    //             const apiurl = parsedMetadata?.url;

    //             const results = [];

    //             for (const cart of abandonedCarts) {
    //                 const wp_preference = await prisma.userSettingCategory.findFirst({
    //                     where: {
    //                         key: "_whatsapp_abandoned_cart"
    //                     },
    //                     select: {
    //                         id: true,
    //                     }
    //                 })
    //                 const hasWpPreference = await prisma.userSetting.findFirst({
    //                     where: {
    //                         user_id: cart.user.id,
    //                         user_setting_category_id: wp_preference?.id
    //                     },
    //                     select: {
    //                         user_setting_category_id: true,
    //                     }
    //                 })
    //                 const hasWpPreferenceBoolean = !!hasWpPreference;
    //                 // console.log("cart.user.id-->>", cart.user.id);
    //                 // console.log("preference-->>", preference?.user_setting_category_id);
    //                 // const hasPreference = preference.some(pref => Number(pref.user_setting_category_id) === 21);
    //                 if (hasWpPreferenceBoolean) {
    //                     const sendUser = await prisma.abandonedCart.findFirst({
    //                         where: { customer_id: cart.user.id },
    //                         select: {
    //                             id: true,
    //                             user: {
    //                                 select: {
    //                                     id: true,
    //                                     first_name: true,
    //                                     last_name: true,
    //                                     phone_no: true,
    //                                 },
    //                             },
    //                             quantity: true
    //                         }
    //                     });

    //                     const user = cart.user;
    //                     const campaign = await getAdminSettingMeta("_ABANDONEDCART");
    //                     const payload = {
    //                         apiKey: `${apiKey}`,
    //                         campaignName: `${campaign}`,
    //                         destination: `91${user.phone_no}`,
    //                         userName: `${user.first_name} ${user.last_name}`,
    //                         templateParams: [
    //                             `${user.first_name} ${user.last_name}`,
    //                             `${cart.quantity}`,
    //                             `${url}`
    //                         ]
    //                     };

    //                     try {
    //                         const response = await axios.post(apiurl, payload);
    //                         if (response.status === 200) {
    //                             await prisma.abandonedCart.update({
    //                                 where: { id: cart.id },
    //                                 data: {
    //                                     notification_count: cart.notification_count + 1,
    //                                     updated_at: cart.updated_at
    //                                 }
    //                             });
    //                             console.log('Message sent successfully to', user.phone_no);
    //                         }
    //                     } catch (error) {
    //                         console.error('Error sending WhatsApp message to', user.phone_no, error);
    //                     }

    //                     results.push(sendUser);
    //                 }
    //             }
    //             return service_success(results);
    //         }
    //     } catch (error) {
    //         console.error("Error sending WhatsApp messages:", error);
    //         return service_error(error);
    //     }
    // }


    // async sendOTPWp1(fullName: string, otp: number, phone_number: number) {
    //     try {
    //         const WPconfiguaration = await prisma.adminSetting.findFirst({
    //             where: {
    //                 setting_id: "_WHATSAPP"
    //             },
    //             select: {
    //                 metadata: true,
    //             }
    //         })
    //         const metaData = WPconfiguaration?.metadata;
    //         if (metaData) {
    //             const parsedMetadata = JSON.parse(metaData);
    //             const apiKey = parsedMetadata?.apiKey;
    //             const apiurl = parsedMetadata?.url;
    //             const campaign = await getAdminSettingMeta("_OTPWHATSAPP")
    //             const payload = {
    //                 apiKey: apiKey,
    //                 campaignName: `${campaign}`,
    //                 destination: `91${phone_number}`,
    //                 userName: `${fullName}`,
    //                 templateParams: [
    //                     `${otp}`,
    //                 ],
    //                 buttons: [
    //                     {
    //                         type: "button",
    //                         sub_type: "url",
    //                         index: 0,
    //                         parameters: [
    //                             {
    //                                 type: "text",
    //                                 text: `${otp}`
    //                             }
    //                         ]
    //                     }
    //                 ]
    //             };
    //             const response = await axios.post(apiurl, payload);
    //             if (response.status === 200) {
    //                 console.log('Message sent successfully to', phone_number);
    //             }
    //             return service_success(response?.data);
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async sendOTPWp(otp: number, phone_number: number, fullName?: string,) {
        try {
            const WPconfiguaration = await prisma.adminSetting.findFirst({
                where: {
                    setting_id: "_WHATSAPP"
                },
                select: {
                    metadata: true,
                }
            })
            const metaData = WPconfiguaration?.metadata;
            if (metaData) {
                const parsedMetadata = JSON.parse(metaData);
                const URL = parsedMetadata?.url;
                const authToken = parsedMetadata?.apiKey;
                const templateData = await getAdminSettingMeta("_OTPWHATSAPP")
                const lang = "en";
                const template = templateData;
                const payload = {
                    countryCode: "+91",
                    phoneNumber: `${phone_number}`,
                    type: "Template",
                    template: {
                        name: template,
                        languageCode: lang,
                        bodyValues: [`${otp}`],
                        buttonValues: {
                            "0": [`${otp}`]
                        }
                    }
                };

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

    // async sendNotifyWp(user_id: bigint, product_id: bigint, phone_number: number) {
    //     try {
    //         const productData = await prisma.product.findFirst({
    //             where: {
    //                 id: product_id
    //             },
    //             select: {
    //                 name: true,
    //                 slug: true,
    //                 permalink: true
    //             }
    //         });
    //         const WPconfiguaration = await prisma.adminSetting.findFirst({
    //             where: {
    //                 setting_id: "_WHATSAPP"
    //             },
    //             select: {
    //                 metadata: true,
    //             }
    //         })
    //         const metaData = WPconfiguaration?.metadata;

    //         const productUrl = productData?.permalink ? productData?.permalink : ''
    //         const shortProductUrl = await getShortUrl(productUrl);
    //         // console.log("shortProductUrl---------------->>>>>>>", shortProductUrl);
    //         const productName = productData?.name
    //         const campaign = await getAdminSettingMeta("_NOTIFYME");

    //         if (metaData) {
    //             const parsedMetadata = JSON.parse(metaData);
    //             const apiKey = parsedMetadata?.apiKey;
    //             const apiurl = parsedMetadata?.url;
    //             let userName = ""
    //             if (user_id !== BigInt(0)) {
    //                 const userData = await prisma.user.findFirst({
    //                     where: {
    //                         id: user_id
    //                     },
    //                     select: {
    //                         id: true,
    //                         first_name: true,
    //                         last_name: true,
    //                         phone_no: true
    //                     }
    //                 });
    //                 // console.log("preference-->>", hasPreference);
    //                 userName = `${userData?.first_name} ${userData?.last_name}`
    //                 const payload = {
    //                     apiKey: `${apiKey}`,
    //                     campaignName: `${campaign}`,
    //                     destination: `91${phone_number}`,
    //                     userName: `${userName}`,
    //                     templateParams: [
    //                         `${userName}`,
    //                         `${productName}`,
    //                         // `${shortProductUrl}`
    //                     ]
    //                 };
    //                 const response = await axios.post(apiurl, payload);
    //                 return service_success(response.data);
    //             }
    //             else {
    //                 let userName = "User"
    //                 const payload = {
    //                     apiKey: `${apiKey}`,
    //                     campaignName: `${campaign}`,
    //                     destination: `91${phone_number}`,
    //                     userName: `${userName}`,
    //                     templateParams: [
    //                         `${userName}`,
    //                         `${productName}`,
    //                         // `${shortProductUrl}`
    //                     ]
    //                 };
    //                 const response = await axios.post(apiurl, payload);
    //                 return service_success(response.data);
    //                 // return service_error("User do not want notification!!!")
    //             }
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async sendNotifyWp() {
        try {
            const notifyData = await prisma.notifyMe.findMany({
                where: {
                    notification_count: {
                        lt: 1
                    }
                },
                select: {
                    id: true,
                    product_id: true,
                    user_id: true,
                    phone_no: true,
                    updated_at: true,
                    notification_count: true
                }
            })
            // console.log("notifyData+++++", notifyData);
            for (const item of notifyData) {
                const product_id = item.product_id
                const phone_number = item.phone_no
                const user_id = item.user_id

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
                        const wp_preference = await prisma.userSettingCategory.findFirst({
                            where: {
                                key: "_whatsapp_restock_reminders"
                            },
                            select: {
                                id: true,
                            }
                        })
                        const hasWpPreference = await prisma.userSetting.findFirst({
                            where: {
                                user_id: user_id,
                                user_setting_category_id: wp_preference?.id
                            },
                            select: {
                                user_setting_category_id: true,
                            }
                        })
                        const hasWpPreferenceBoolean = !!hasWpPreference;
                        if (hasWpPreferenceBoolean) {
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
                                        // `${userName}`,
                                        `${productName}`],
                                    buttonValues: {
                                        "0": [`${productSlug}`]
                                    }
                                }
                            };
                            // console.log("payload++++>>", payload);
                        }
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
                                    // `${userName}`,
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
                    // if (response?.data?.result) {
                    //     await prisma.notifyMe.update({
                    //         where: { id: item.id },
                    //         data: {
                    //             notification_count: item.notification_count + 1,
                    //             updated_at: item.updated_at
                    //         }
                    //     });
                    //     console.log('Message sent successfully to', phone_number);
                    // }
                    // console.log("response?.data++++", response?.data);

                    return service_success(response?.data);
                }
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async sendWpAbandonedCart() {
        try {
            const DaysAgo = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago
            const shortURL = "https://www.pinkpaws.co.in/"

            const abandonedCarts = await prisma.abandonedCart.findMany({
                where: {
                    updated_at: {
                        lte: DaysAgo
                    },
                    notification_count: {
                        lt: 1
                    },
                    user: {
                        role_id: {
                            notIn: [3]
                        }
                    }
                },
                select: {
                    id: true,
                    user: {
                        select: {
                            id: true,
                            first_name: true,
                            last_name: true,
                            phone_no: true
                        }
                    },
                    quantity: true,
                    updated_at: true,
                    notification_count: true,
                }
            });

            console.log("abandonedCarts", abandonedCarts);


            const WPconfiguaration = await prisma.adminSetting.findFirst({
                where: {
                    setting_id: "_WHATSAPP"
                },
                select: {
                    metadata: true,
                }
            })
            const metaData = WPconfiguaration?.metadata;
            if (metaData) {
                const parsedMetadata = JSON.parse(metaData);
                const authToken = parsedMetadata?.apiKey;
                const apiurl = parsedMetadata?.url;

                const results = [];

                for (const cart of abandonedCarts) {
                    const wp_preference = await prisma.userSettingCategory.findFirst({
                        where: {
                            key: "_whatsapp_abandoned_cart"
                        },
                        select: {
                            id: true,
                        }
                    })
                    const hasWpPreference = await prisma.userSetting.findFirst({
                        where: {
                            user_id: cart.user.id,
                            user_setting_category_id: wp_preference?.id
                        },
                        select: {
                            user_setting_category_id: true,
                        }
                    })
                    const hasWpPreferenceBoolean = !!hasWpPreference;

                    if (hasWpPreferenceBoolean) {
                        const sendUser = await prisma.abandonedCart.findFirst({
                            where: { customer_id: cart.user.id },
                            select: {
                                id: true,
                                user: {
                                    select: {
                                        id: true,
                                        first_name: true,
                                        last_name: true,
                                        phone_no: true,
                                    },
                                },
                                quantity: true
                            }
                        });
                        // console.log("sendUser++++++", sendUser);


                        const user = cart.user;
                        const template = await getAdminSettingMeta("_ABANDONEDCART");
                        const lang = 'en'
                        const payload = {
                            countryCode: "+91",
                            phoneNumber: `${user.phone_no}`,
                            type: "Template",
                            template: {
                                name: template,
                                languageCode: lang,
                                bodyValues: [
                                    `${shortURL}`
                                ],
                            }
                        };

                        try {
                            const response = await axios.post(apiurl, payload, {
                                headers: {
                                    "Authorization": `Basic ${authToken}`,
                                    "Content-Type": "application/json"
                                }
                            });
                            console.log("response+++>>>>>", response);

                            if (response.status) {
                                await prisma.abandonedCart.update({
                                    where: { id: cart.id },
                                    data: {
                                        notification_count: cart.notification_count + 1,
                                        updated_at: cart.updated_at
                                    }
                                });
                                console.log('Message sent successfully to', user.phone_no);
                            }
                        } catch (error) {
                            console.error('Error sending WhatsApp message to', user.phone_no, error);
                        }

                        results.push(sendUser);
                    }
                }
                return service_success(results);
            }
        } catch (error) {
            console.error("Error sending WhatsApp messages:", error);
            return service_error(error);
        }
    }


}

export default new whatsappService;
