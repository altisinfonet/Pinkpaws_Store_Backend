import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { getShortUrl } from "../util/common";
import { sendEmail } from "../config/nodemailer.config";

class LeaveEmailService {
    constructor() {
    }

    async createLeaveEmailService(payload: Prisma.NewsletterEmailCreateInput) {
        try {
            const res = await prisma.newsletterEmail.create({
                data: {
                    email: payload?.email,
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async readLeaveEmailService(
        payload: {
            page: number,
            rowsPerPage: number,
            start_date: string,
            end_date: string,
            search: any
        }
    ) {
        try {
            if (!payload?.page || !payload?.rowsPerPage) {
                if (payload.start_date == null || payload.start_date == '') {
                    return service_error('page & rowsPerPage field is required!');
                }
            }

            let subscriberQuery = null;
            let registerUserQuery = null;
            let searchWord = '';

            if (payload?.search) {
                const str = (payload?.search).trim();
                const newStr = str.split(" ");
                searchWord = newStr.join(' & ');

                subscriberQuery = {
                    where: {
                        role_id: { in: [1] },
                        email: { search: searchWord }
                    },
                    orderBy: { created_at: "desc" },
                    select: { id: true, email: true, created_at: true }
                };

                registerUserQuery = {
                    where: {
                        role_id: { in: [1] },
                        email: { search: searchWord },
                        account_deleted: false
                    },
                    orderBy: { date_created: "desc" },
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true,
                        email: true,
                        phone_no: true,
                        date_created: true
                    }
                };
            } else if (payload.start_date == null || payload.start_date == '') {
                subscriberQuery = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    orderBy: { created_at: "desc" },
                    select: { id: true, email: true, created_at: true }
                };

                registerUserQuery = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        role_id: { in: [1] },
                        email: { notIn: [""] },
                        account_deleted: false
                    },
                    orderBy: { date_created: "desc" },
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true,
                        email: true,
                        phone_no: true,
                        date_created: true
                    }
                };
            } else {
                let endDate = payload.end_date ? new Date(payload.end_date) : null;

                if (endDate) {
                    const today = new Date();
                    const isSameDate =
                        endDate.getFullYear() === today.getFullYear() &&
                        endDate.getMonth() === today.getMonth() &&
                        endDate.getDate() === today.getDate();

                    if (isSameDate) {
                        endDate = new Date(endDate.getTime() + (5.5 * 60 * 60 * 1000)); // Adjust to IST
                    }
                }

                subscriberQuery = {
                    where: {
                        role_id: { in: [1] },
                        created_at: {
                            gte: new Date(payload.start_date),
                            ...(endDate && { lte: endDate })
                        }
                    },
                    orderBy: { created_at: "desc" },
                    select: { id: true, email: true, created_at: true }
                };

                registerUserQuery = {
                    where: {
                        role_id: { in: [1] },
                        date_created: {
                            gte: new Date(payload.start_date),
                            ...(endDate && { lte: endDate })
                        },
                        email: { notIn: [""] },
                        account_deleted: false
                    },
                    orderBy: { date_created: "desc" },
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true,
                        email: true,
                        phone_no: true,
                        date_created: true
                    }
                };
            }

            const [subscriberData, registered_users] = await Promise.all([
                prisma.newsletterEmail.findMany(subscriberQuery),
                prisma.user.findMany(registerUserQuery),
            ]);

            let uniqueSubscribers: object[] = [];
            if (subscriberData && subscriberData.length) {
                uniqueSubscribers = Array.from(
                    new Map(subscriberData.map(item => [item.email, item])).values()
                );
            }

            const [totalSubscribers, totalRegisteredUsers] = await Promise.all([
                prisma.newsletterEmail.count({
                    where: subscriberQuery.where || {},
                }),
                prisma.user.count({
                    where: registerUserQuery.where || {},
                }),
            ]);

            return service_success({
                totalSubscribers,
                totalRegisteredUsers,
                subscribers: uniqueSubscribers,
                registered_users,

            });

        } catch (error) {
            return service_error(error);
        }
    }

    async deleteManyLeaveEmailService(ids: any) {
        try {
            const res = await prisma.newsletterEmail.deleteMany({
                where: {
                    id: {
                        in: ids
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async sendEmailAbandonedCartService() {
        try {
            const HoursAgo = new Date(Date.now() - 1 * 60 * 60 * 1000); // 1 hour ago
            const url = "https://pinkstore.altisinfonet.in"

            const abandonedCarts = await prisma.abandonedCart.findMany({
                where: {
                    updated_at: {
                        lte: HoursAgo
                    },
                    notification_count: {
                        lt: 5
                    }
                },
                select: {
                    id: true,
                    user: {
                        select: {
                            id: true,
                            first_name: true,
                            last_name: true,
                            email: true
                        }
                    },
                    quantity: true,
                    updated_at: true,
                    notification_count: true,
                }
            });

            const results = [];
            for (const cart of abandonedCarts) {
                const mail_preference = await prisma.userSettingCategory.findFirst({
                    where: {
                        key: "_email_abandoned_cart"
                    },
                    select: {
                        id: true,
                    }
                })
                const hasMailPreference = await prisma.userSetting.findFirst({
                    where: {
                        user_id: cart.user.id,
                        user_setting_category_id: mail_preference?.id
                    },
                    select: {
                        user_setting_category_id: true,
                    }
                })
                const hasMailPreferenceBoolean = !!hasMailPreference;
                if (hasMailPreferenceBoolean) {
                    const sendUser = cart.user
                    const name = `${sendUser.first_name} ${sendUser.last_name}`
                    const email = sendUser?.email ? sendUser?.email : ''
                    //send Mail
                    const emailSubject = "You left something in your cart! 🛒";
                    const emailContent = `
                        <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px; background-color: #f7f7f7;">
                            <div style="max-width: 600px; background: white; padding: 20px; border-radius: 10px; box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.1);">
                                <h2 style="color: #ff6f61;">Hey ${name},</h2>
                                <p>Looks like you left something in your cart! Don't miss out on your items before they're gone.</p>
                                <p><strong>Come back and complete your purchase now!</strong></p>
                                <a href="${url}" style="display: inline-block; padding: 12px 25px; background-color: #ff6f61; color: white; text-decoration: none; font-size: 18px; border-radius: 5px;">Return to Cart</a>
                                <p style="color: #777; font-size: 12px; margin-top: 20px;">If you didn't add items to your cart, you can ignore this email.</p>
                            </div>
                        </div>
                    `;

                    // Send the email
                    if (email != null) {
                        const sent = await sendEmail(email, emailSubject, emailContent);
                        if (sent) {
                            await prisma.abandonedCart.update({
                                where: { id: cart.id },
                                data: {
                                    notification_count: cart.notification_count + 1,
                                    updated_at: cart.updated_at
                                }
                            });
                        }
                    }
                    results.push(sendUser)
                }
            }
            return service_success(results);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new LeaveEmailService;