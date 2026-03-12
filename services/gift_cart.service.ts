import { service_error, service_success } from "../_helpers/response.helper";
import { sendEmail } from "../config/nodemailer.config";
import { CreateGiftCardDto } from "../Dto/GiftCard/create-giftcart.dto";
import { PaginationDto } from "../Dto/GiftCard/pagination.dto";
import { UpdateGiftCardDto } from "../Dto/GiftCard/update-giftcard.dto";
import prisma from "../util/prisma_client";
import sanitizeHtml from "sanitize-html";
import { Decimal } from "@prisma/client/runtime/library";
import whatsappService from "./whatsapp.service";
import { compileTemplate } from "../_helpers/common.helper";
import { endOfDay } from "date-fns";
import { toZonedTime } from "date-fns-tz";


class GiftCardService {

    // ============================================ Create Gift Card service start ===============================================
    async createGiftCard(dto: CreateGiftCardDto) {
        try {
            if (!dto?.code?.trim()) {
                return service_error("Enter a valid giftcard code.");
            }
            const cardExists = await prisma.giftCard.count({
                where: {
                    code: {
                        equals: dto.code.trim(),
                        mode: 'insensitive'
                    }
                }
            });
            if (
                dto?.amount === undefined ||
                dto.amount === null ||
                isNaN(Number(dto.amount)) ||
                Number(dto.amount) <= 0
            ) {
                return service_error("Enter a valid amount.");
            }

            if (cardExists) {
                return service_error("Gift card already exists.")
            }

            const defaultValidTo = endOfDay(new Date("9999-12-31T00:00:00Z"));
            let expire_at = dto?.expire_at
                ? endOfDay(new Date(dto?.expire_at))
                : defaultValidTo;

            const giftCard = await prisma.giftCard.create({
                data: {
                    code: dto?.code.trim(),
                    description: dto.desc,
                    amount: dto.amount,
                    balance: dto?.amount,
                    min_order_value: dto?.min_order_value,
                    redeemed: false,
                    status_id: 1,
                    expire_at: expire_at
                }
            })

            return service_success(giftCard);
        } catch (error) {
            return service_error(error);
        }
    }
    // ============================================ Create Gift Card service end ===============================================


    // ============================================ Get all  Gift Card service start ===============================================
    async GiftCards(dto: PaginationDto) {
        try {
            let conditions: any[] = [];
            let searchWord = '';

            if (dto?.search) {
                let str = (dto?.search).trim();
                searchWord = str;
                conditions.push({
                    OR: [
                        { code: { contains: searchWord, mode: "insensitive" } },
                        { description: { contains: searchWord, mode: "insensitive" } },
                    ]
                });
            }

            if (dto?.status) {
                conditions.push({
                    status_id: dto?.status
                });
            }
            let giftCard: any;
            if (dto && dto?.page && dto?.rowsPerPage) {
                giftCard = await prisma.giftCard.findMany({
                    skip: (dto?.page - 1) * dto?.rowsPerPage,
                    take: dto?.rowsPerPage,
                    where: {
                        AND: conditions
                    },
                    orderBy: {
                        id: 'desc'
                    },
                    select: {
                        id: true,
                        code: true,
                        description: true,
                        amount: true,
                        redeemed: true,
                        balance: true,
                        user_id: true,
                        user: {
                            select: {
                                first_name: true,
                                last_name: true,
                                phone_no: true,
                                email: true
                            }
                        },
                        assigned_to_someone: true,
                        assisgn_user: true,
                        min_order_value: true,
                        status: {
                            select: {
                                id: true,
                                title: true
                            }
                        },
                        created_at: true,
                        expire_at: true,
                    }
                })
            } else {
                giftCard = await prisma.giftCard.findMany({
                    select: {
                        id: true,
                        code: true,
                        description: true,
                        amount: true,
                        redeemed: true,
                        balance: true,
                        user_id: true,
                        user: {
                            select: {
                                first_name: true,
                                last_name: true,
                                phone_no: true,
                                email: true
                            }
                        },
                        assigned_to_someone: true,
                        assisgn_user: true,
                        min_order_value: true,
                        status: {
                            select: {
                                id: true,
                                title: true
                            }
                        },
                        created_at: true,
                        expire_at: true,
                    }
                })
            }
            const totalCount = await prisma.giftCard.count({
                where: {
                    AND: conditions,
                },
            });
            return service_success({ Total: totalCount, GiftCard: giftCard })
        } catch (error) {
            return service_error(error);
        }
    }

    // ============================================ Get All Gift Card service end ===============================================

    async GiftCard(card_id: bigint) {
        try {
            const giftCard = await prisma.giftCard.findUnique({
                where: {
                    id: card_id
                },
                select: {
                    id: true,
                    code: true,
                    description: true,
                    amount: true,
                    balance: true,
                    min_order_value: true,
                    redeemed: true,
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    created_at: true,
                    expire_at: true,
                }
            })
            const giftcardTransactions = await prisma.giftcardTransaction.findMany({
                where: {
                    card: giftCard?.code,
                },
                select: {
                    order_id: true,
                    amount: true,
                    remarks: true,
                    user: {
                        select: {
                            first_name: true,
                            last_name: true,
                            phone_no: true,
                        }
                    }
                }
            })

            return service_success({ giftCard, Transactions: giftcardTransactions })
        } catch (error) {
            return service_error(error);
        }
    }


    // ============================================ Update Gift Card service start ===============================================
    // async updateGiftCard(card_id: bigint, dto: UpdateGiftCardDto) {
    //     try {
    //         if (dto?.code) {
    //             const cardExists = await prisma.giftCard.count({
    //                 where: {
    //                     code: dto.code,
    //                     NOT: { id: card_id }
    //                 }
    //             });

    //             if (cardExists) {
    //                 return service_error("Gift card code already exists.");
    //             }
    //         }

    //         const updateData: any = {};
    //         if (dto?.code !== undefined) updateData.code = dto.code;
    //         if (dto?.desc !== undefined) updateData.description = dto.desc;
    //         if (dto?.amount !== undefined) updateData.amount = dto.amount;
    //         if (dto?.balance !== undefined) updateData.balance = dto.balance;
    //         if (dto?.min_order_value !== undefined) updateData.min_order_value = dto.min_order_value;
    //         if (dto?.redeemed !== undefined) updateData.redeemed = dto.redeemed;
    //         if (dto?.status !== undefined) updateData.status_id = dto.status;
    //         if (dto?.expire_at !== undefined) updateData.expire_at = dto.expire_at;

    //         const giftCard = await prisma.giftCard.update({
    //             where: { id: card_id },
    //             data: updateData
    //         });

    //         return service_success(giftCard);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }
    async updateGiftCard(card_id: bigint, dto: UpdateGiftCardDto) {
        try {
            const updateData: any = {};
            if (dto?.code !== undefined) {
                const normalizedCode = dto.code.trim();
                if (!normalizedCode) {
                    return service_error("Gift card code cannot be empty.");
                }

                const cardExists = await prisma.giftCard.count({
                    where: {
                        code: {
                            equals: normalizedCode,
                            mode: 'insensitive'
                        },
                        NOT: { id: card_id }
                    }
                });

                if (cardExists) {
                    return service_error("Giftcard already exists.");
                }

                updateData.code = normalizedCode;
            }

            if (dto?.amount !== undefined) {
                const amount = Number(dto.amount);
                if (isNaN(amount) || amount <= 0) {
                    return service_error("Enter a valid amount greater than 0.");
                }
                updateData.amount = amount;
            }

            if (dto?.min_order_value !== undefined) {
                const mov = Number(dto.min_order_value);
                if (isNaN(mov) || mov < 0) {
                    return service_error("Enter a valid minimum order value (≥ 0).");
                }
                updateData.min_order_value = mov;
            }

            const defaultValidTo = endOfDay(new Date("9999-12-31T00:00:00Z"));
            let expire_at = dto?.expire_at
                ? endOfDay(new Date(dto?.expire_at))
                : defaultValidTo;

            if (dto?.desc !== undefined) updateData.description = dto.desc;
            if (dto?.balance !== undefined) updateData.balance = dto.balance;
            if (dto?.redeemed !== undefined) updateData.redeemed = dto.redeemed;
            if (dto?.status !== undefined) updateData.status_id = dto.status;
            if (dto?.expire_at !== undefined) updateData.expire_at = expire_at;

            const giftCard = await prisma.giftCard.update({
                where: { id: card_id },
                data: updateData
            });

            return service_success(giftCard);
        } catch (error) {
            return service_error(error);
        }
    }
    // ============================================ Update Gift Card service end ===============================================



    // ============================================ Delete Gift Card service start ===============================================
    async DelGiftCard(card_id: bigint) {
        try {
            const redeemedGiftCard = await prisma.giftCardRedemption.count({
                where: {
                    giftCardId: card_id
                }
            })
            if (redeemedGiftCard > 0) {
                return service_error("Redeemed gift card cannot be deleted.")
            }
            await prisma.giftCardAssignment.deleteMany({
                where: {
                    giftCardId: card_id
                }
            })
            const giftCard = await prisma.giftCard.delete({
                where: {
                    id: card_id
                }
            })
            return service_success(giftCard)
        } catch (error) {
            return service_error(error);
        }
    }
    // ============================================ Delete Gift Card service end ===============================================


    // ============================================ Redeem  Gift Card service start ===============================================
    // async redeemGiftCard(user_id: bigint, code: string) {
    //     try {
    //         const giftCard = await prisma.giftCard.findUnique({
    //             where: {
    //                 code
    //             }
    //         })
    //         console.log("giftCard", giftCard);

    //         if (!giftCard || giftCard?.status_id === BigInt(2)) {
    //             return service_error("Gift card not found");
    //         }

    //         // if (giftCard.redeemed) {
    //         //     return service_error("Gift card already redeemed");
    //         // }

    //         if (giftCard.expire_at && new Date() > new Date(giftCard.expire_at)) {
    //             return service_error("Gift card has expired");
    //         }

    //         const haveWallet = await prisma.giftCardWallet.findUnique({
    //             where: {
    //                 user_id
    //             }
    //         })
    //         let wallet: any;
    //         if (haveWallet) {
    //             wallet = await prisma.giftCardWallet.update({
    //                 where: {
    //                     user_id: user_id,
    //                 },
    //                 data: {
    //                     amount: haveWallet?.amount.plus(giftCard?.amount)
    //                 }
    //             })
    //         } else {
    //             wallet = await prisma.giftCardWallet.create({
    //                 data: {
    //                     user_id,
    //                     amount: giftCard?.amount
    //                 }
    //             })
    //         }
    //         const update = await prisma.giftCard.update({
    //             where: {
    //                 code
    //             },
    //             data: {
    //                 redeemed: true,
    //                 user_id: user_id
    //             }
    //         })
    //         console.log("updatejhhff", update);
    //         return service_success(wallet)
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async redeemGiftCard(user_id: bigint, code: string) {
        try {
            const giftCard = await prisma.giftCard.findFirst({
                where: {
                    code: {
                        equals: code.trim(),
                        mode: 'insensitive',
                    },
                },
            });

            if (!giftCard || giftCard.status_id === BigInt(2)) {
                return service_error("Gift card not found");
            }
            const timeZone = process.env.TIMEZONE;
            const nowIST = toZonedTime(new Date(), timeZone);

            if (giftCard.expire_at && nowIST > new Date(giftCard.expire_at)) {
                return service_error("Gift card has expired");
            }

            const alreadyRedeemed = await prisma.giftCardRedemption.findUnique({
                where: {
                    giftCardId_userId: {
                        giftCardId: giftCard.id,
                        userId: user_id
                    }
                }
            });

            if (alreadyRedeemed) {
                return service_error("You have already redeemed this gift card");
            }

            const haveWallet = await prisma.giftCardWallet.findUnique({ where: { user_id } });
            let wallet;
            if (haveWallet) {
                wallet = await prisma.giftCardWallet.update({
                    where: { user_id },
                    data: { amount: haveWallet.amount.plus(giftCard.amount) }
                });
                const redeem = await prisma.giftCard.update({
                    where: { id: giftCard.id, },
                    data: {
                        redeemed: true,
                    }
                });
                await prisma.giftcardTransaction.create({
                    data: {
                        amount: giftCard.amount,
                        card: giftCard?.code,
                        user_id: user_id,
                        current_amount: haveWallet.amount.plus(giftCard.amount),
                        remarks: `Redeemed`,
                        giftCardId: giftCard?.id
                    },
                });
            } else {
                wallet = await prisma.giftCardWallet.create({
                    data: { user_id, amount: giftCard.amount }
                });
                const redeem = await prisma.giftCard.update({
                    where: { id: giftCard.id, },
                    data: {
                        redeemed: true,
                    }
                });
                await prisma.giftcardTransaction.create({
                    data: {
                        amount: giftCard.amount,
                        card: giftCard?.code,
                        user_id: user_id,
                        current_amount: giftCard.amount,
                        remarks: `Redeemed`,
                        giftCardId: giftCard?.id
                    },
                });
            }

            await prisma.giftCardRedemption.create({
                data: {
                    giftCardId: giftCard.id,
                    userId: user_id,
                    redeemedAt: new Date(),
                }
            });
            return service_success(wallet);

        } catch (error) {
            return service_error(error);
        }
    }
    // ============================================ Redeem  Gift Card service end ===============================================


    // ============================================ Send  Gift Card to email service start ===============================================
    async sendGiftCard(card_id: bigint, assignmentData: any, assignmentType: string) {
        try {
            const options: any = {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
            };
            const year = new Date().getFullYear();

            // Get theme options
            const prisma1 = prisma.$extends({
                result: {
                    theamOptions: {
                        site_logo: {
                            needs: { site_logo: true },
                            compute(data) {
                                if (data.site_logo) {
                                    return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                                } else {
                                    return ``;
                                }
                            },
                        },
                    }
                },
            });
            const theamOptions = await prisma1.theamOptions.findFirst({
                select: {
                    site_logo: true,
                    support_email: true,
                }
            });

            // Get gift card details
            const giftCard = await prisma.giftCard.findUnique({
                where: {
                    id: card_id
                }
            });

            if (!giftCard) {
                return service_error("Gift card not found");
            }

            let successCount = 0;
            let assignedUsers: string[] = [];
            let existingAssignments: string[] = [];

            // Handle different assignment types
            if (assignmentType === 'email') {
                const emails = assignmentData.emails || [];

                if (!Array.isArray(emails) || emails.length === 0) {
                    return service_error("Please provide valid emails array");
                }

                // Check for existing assignments
                const existingEmailAssignments = await prisma.giftCardAssignment.findMany({
                    where: {
                        giftCardId: card_id,
                        assignmentType: 'email',
                        assignedTo: {
                            in: emails.map(email => email.trim().toLowerCase())
                        }
                    }
                });

                if (existingEmailAssignments.length > 0) {
                    const existingEmails = existingEmailAssignments.map(assignment => assignment.assignedTo);
                    return service_error(`Gift card already assigned to these email(s): ${existingEmails.join(', ')}`);
                }

                // Send email to each recipient
                for (const email of emails) {
                    try {
                        // Validate email is not empty
                        if (!email || email.trim() === '') {
                            console.error('Empty email address found, skipping...');
                            continue;
                        }

                        const trimmedEmail = email.trim().toLowerCase();

                        // Find user by email
                        const user = await prisma.user.findFirst({
                            where: {
                                email: {
                                    equals: trimmedEmail,
                                    mode: 'insensitive'
                                }
                            }
                        });

                        const subject = 'Gift Card';
                        const context = {
                            LogoUrl: theamOptions?.site_logo,
                            CustomerName: user ? `${user?.first_name} ${user?.last_name}` : "Customer",
                            GiftCode: giftCard?.code,
                            RedeemLink: `${process?.env?.WEB_BASE_PATH}/my-gift-card/`,
                            Balance: giftCard?.balance,
                            ExpiryDate: giftCard?.expire_at.toLocaleDateString("en-US", options),
                            PersonalMessage: giftCard?.description
                                ? sanitizeHtml(giftCard.description, { allowedTags: ['b', 'i', 'em', 'strong', 'p', 'br'] })
                                : "",
                            GiftImageUrl: `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/images/gift_card.jpg`,
                            SupportEmail: theamOptions?.support_email,
                            Year: year
                        }

                        const html = await compileTemplate("giftCardTemplate.hbs", context);
                        await sendEmail(trimmedEmail, subject, html, undefined, undefined, undefined, undefined, context);

                        // Create assignment record
                        await prisma.giftCardAssignment.create({
                            data: {
                                giftCardId: card_id,
                                assignedTo: trimmedEmail,
                                assignmentType: 'email',
                                userId: user?.id || null
                            }
                        });

                        successCount++;
                        assignedUsers.push(trimmedEmail);
                    } catch (emailError) {
                        console.error(`Failed to send email to ${email}:`, emailError);
                    }
                }

                // Update gift card with assignment info
                if (successCount > 0) {
                    await prisma.giftCard.update({
                        where: {
                            id: card_id
                        },
                        data: {
                            assigned_to_someone: true,
                            assisgn_user: assignedUsers.join(', ')
                        }
                    });
                }

                return service_success({
                    message: `Gift card sent to ${successCount} email(s)`,
                    successCount,
                    assignedUsers
                });

            } else if (assignmentType === 'phone') {
                const payload = {
                    card_id: Number(card_id),
                    phone_numbers: assignmentData.phone_numbers,
                };

                console.log("payload+++++", payload);

                const send = await whatsappService.sendGiftcardService(payload);
                console.log("send+++++", send);
                return service_success({
                    message: `Gift card sent to phone numbers`
                });
            } else if (assignmentType === 'user_id') {
                const userIds = assignmentData.user_ids.map((id: string) => Number(id));

                const users = await prisma.user.findMany({
                    where: { id: { in: userIds } },
                    select: { phone_no: true },
                });

                const phoneNumbers = users
                    .map(u => u.phone_no)
                    .filter((p): p is string => Boolean(p));

                if (phoneNumbers.length === 0) {
                    return service_error('No valid phone numbers found for provided user IDs');
                }

                const payload = {
                    card_id: Number(card_id),
                    phone_numbers: phoneNumbers,
                };

                await whatsappService.sendGiftcardService(payload);
                return service_success({
                    message: `Gift card sent to uers`
                });
            } else {
                return service_error("Invalid assignment type. Supported types: email, phone, user_id");
            }

        } catch (error) {
            return service_error(error);
        }
    }
    // ============================================ Send  Gift Card to email service end ===============================================



    // ============================================ Get  Gift Card Balance service start ===============================================
    async getGiftCardBalance(user_id: bigint) {
        try {
            const wallet = await prisma.giftCardWallet.findUnique({
                where: { user_id },
                select: { amount: true }
            });

            return service_success({
                amount: wallet?.amount ?? 0
            });
        } catch (error) {
            return service_error(error);
        }
    }
    // ============================================ Get  Gift Card Balance service end ===============================================


    async giftCardWalletTransactionDetailsService(
        payload: {
            start_date?: string,
            end_date?: string,
            page?: number,
            row_per_page?: number
        },
        userId: number
    ) {
        try {
            let whereCondition: any = { user_id: BigInt(userId) };
            let dateFilterApplied = false;

            if (payload?.start_date && payload?.end_date) {
                const startDate = new Date(payload.start_date);
                const endDate = new Date(payload.end_date);
                endDate.setHours(23, 59, 59, 999);

                if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
                    whereCondition.created_at = {
                        gte: startDate,
                        lte: endDate,
                    };
                    dateFilterApplied = true;
                } else {
                    return service_error("Please enter valid date range!");
                }
            }

            const totalRecords = await prisma.giftcardTransaction.count({
                where: whereCondition,
            });

            let transactions = await prisma.giftcardTransaction.findMany({
                where: whereCondition,
                orderBy: { id: "desc" },
                select: {
                    id: true,
                    amount: true,
                    card: true,
                    current_amount: true,
                    remarks: true,
                    order_id: true,
                    created_at: true,
                },
                skip:
                    payload.page && payload.row_per_page
                        ? (payload.page - 1) * payload.row_per_page
                        : undefined,
                take:
                    payload.page && payload.row_per_page
                        ? payload.row_per_page
                        : (dateFilterApplied ? undefined : 10),
            });

            if (dateFilterApplied && transactions.length === 0) {
                transactions = await prisma.giftcardTransaction.findMany({
                    where: { user_id: BigInt(userId) },
                    orderBy: { id: "desc" },
                    select: {
                        id: true,
                        amount: true,
                        card: true,
                        current_amount: true,
                        remarks: true,
                        order_id: true,
                        created_at: true,
                    },
                    take: 10,
                });
            }

            const IST_OFFSET = (5 * 60 + 30) * 60 * 1000;
            transactions.forEach(transaction => {
                transaction.created_at = new Date(transaction.created_at.getTime() + IST_OFFSET);
            });

            return service_success({
                total_count: totalRecords,
                details: transactions,
            });

        } catch (error) {
            return service_error(error);
        }
    }


    // async giftCardWalletAllTransactionDetailsService(payload: {
    //     start_date: string,
    //     end_date: string,
    //     search?: string,
    //     page?: number,
    //     row_per_page?: number
    // }) {
    //     try {
    //         if (payload?.start_date && payload?.end_date) {
    //             const startDate = new Date(payload.start_date);
    //             const endDate = new Date(payload.end_date);
    //             endDate.setHours(23, 59, 59, 999);

    //             const threeMonthsAgo = new Date();
    //             threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    //             if (startDate < threeMonthsAgo) {
    //                 return service_error(
    //                     "If you want data older than 3 months, click here to download the file"
    //                 );
    //             }

    //             if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
    //                 let whereCondition: any = {
    //                     created_at: {
    //                         gte: startDate,
    //                         lte: endDate,
    //                     },
    //                 };

    //                 if (payload?.search) {
    //                     const searchTerms = payload.search.split(" ").filter(Boolean);
    //                     whereCondition.OR = [
    //                         { card: { contains: payload.search, mode: "insensitive" } },
    //                         {
    //                             user: {
    //                                 AND: searchTerms.map(term => {
    //                                     const filters: any[] = [
    //                                         { first_name: { contains: term, mode: "insensitive" } },
    //                                         { last_name: { contains: term, mode: "insensitive" } },
    //                                         { phone_no: { contains: term, mode: "insensitive" } },
    //                                         { email: { contains: term, mode: "insensitive" } },
    //                                     ];
    //                                     if (!isNaN(Number(term))) filters.push({ id: Number(term) });
    //                                     return { OR: filters };
    //                                 }),
    //                             },
    //                         },
    //                     ];
    //                 }

    //                 const totalRecords = await prisma.giftcardTransaction.count({
    //                     where: whereCondition,
    //                 });

    //                 const transactions = await prisma.giftcardTransaction.findMany({
    //                     where: whereCondition,
    //                     orderBy: { created_at: "desc" },
    //                     select: {
    //                         id: true,
    //                         card: true,
    //                         amount: true,
    //                         current_amount: true,
    //                         remarks: true,
    //                         order_id: true,
    //                         created_at: true,
    //                         user: {
    //                             select: {
    //                                 id: true,
    //                                 first_name: true,
    //                                 last_name: true,
    //                                 phone_no: true,
    //                                 email: true,
    //                             },
    //                         },
    //                     },
    //                     skip:
    //                         payload.page && payload.row_per_page
    //                             ? (payload.page - 1) * payload.row_per_page
    //                             : undefined,
    //                     take:
    //                         payload.page && payload.row_per_page
    //                             ? payload.row_per_page
    //                             : undefined,
    //                 });

    //                 const IST_OFFSET = 5.5 * 60 * 60 * 1000;
    //                 const result = await Promise.all(
    //                     transactions.map(async (txn) => {
    //                         const istDate = new Date(txn.created_at.getTime() + IST_OFFSET);
    //                         let ordered_from = "";

    //                         if (txn.order_id) {
    //                             const isStoreOrder = await prisma.order.count({
    //                                 where: { id: txn.order_id },
    //                             });
    //                             ordered_from = isStoreOrder ? "Store Order" : "Grooming Order";
    //                         }

    //                         return {
    //                             ...txn,
    //                             created_at: istDate,
    //                             ordered_from,
    //                         };
    //                     })
    //                 );

    //                 return service_success({
    //                     total_count: totalRecords,
    //                     details: result,
    //                 });
    //             } else {
    //                 return service_error("Please enter valid date range!");
    //             }
    //         } else {
    //             return service_error("Please send data carefully!");
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async giftCardWalletAllTransactionDetailsService(payload: {
        start_date?: string,
        end_date?: string,
        search?: string,
        page?: number,
        row_per_page?: number
    }) {
        try {
            let whereCondition: any = {};
            let dateFilterApplied = false;

            if (payload?.start_date && payload?.end_date) {
                const startDate = new Date(payload.start_date);
                const endDate = new Date(payload.end_date);
                endDate.setHours(23, 59, 59, 999);

                const threeMonthsAgo = new Date();
                threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

                if (startDate < threeMonthsAgo) {
                    return service_error("If you want data older than 3 months, click here to download the file");
                }

                if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
                    return service_error("Please enter valid date range!");
                }

                whereCondition.created_at = { gte: startDate, lte: endDate };
                dateFilterApplied = true;
            }

            if (payload?.search) {
                const searchTerms = payload.search.split(" ").filter(Boolean);
                whereCondition.OR = [
                    { card: { contains: payload.search, mode: "insensitive" } },
                    {
                        user: {
                            AND: searchTerms.map(term => {
                                const filters: any[] = [
                                    { first_name: { contains: term, mode: "insensitive" } },
                                    { last_name: { contains: term, mode: "insensitive" } },
                                    { phone_no: { contains: term, mode: "insensitive" } },
                                    { email: { contains: term, mode: "insensitive" } },
                                ];
                                if (!isNaN(Number(term))) filters.push({ id: Number(term) });
                                return { OR: filters };
                            }),
                        },
                    },
                ];
            }

            const totalRecords = await prisma.giftcardTransaction.count({
                where: whereCondition,
            });

            let transactions = await prisma.giftcardTransaction.findMany({
                where: whereCondition,
                orderBy: { created_at: "desc" },
                select: {
                    id: true,
                    card: true,
                    amount: true,
                    current_amount: true,
                    remarks: true,
                    order_id: true,
                    created_at: true,
                    user: {
                        select: {
                            id: true,
                            first_name: true,
                            last_name: true,
                            phone_no: true,
                            email: true,
                        },
                    },
                },
                skip:
                    payload.page && payload.row_per_page
                        ? (payload.page - 1) * payload.row_per_page
                        : undefined,
                take:
                    payload.page && payload.row_per_page
                        ? payload.row_per_page
                        : (dateFilterApplied ? undefined : 10),
            });

            if (dateFilterApplied && transactions.length === 0) {
                transactions = await prisma.giftcardTransaction.findMany({
                    orderBy: { created_at: "desc" },
                    select: {
                        id: true,
                        card: true,
                        amount: true,
                        current_amount: true,
                        remarks: true,
                        order_id: true,
                        created_at: true,
                        user: {
                            select: {
                                id: true,
                                first_name: true,
                                last_name: true,
                                phone_no: true,
                                email: true,
                            },
                        },
                    },
                    take: 10,
                });
            }

            const IST_OFFSET = 5.5 * 60 * 60 * 1000;

            const result = await Promise.all(
                transactions.map(async (txn) => {
                    const istDate = new Date(txn.created_at.getTime() + IST_OFFSET);
                    let ordered_from = "";

                    if (txn.order_id) {
                        const isStoreOrder = await prisma.order.count({
                            where: { id: txn.order_id },
                        });
                        ordered_from = isStoreOrder ? "Store Order" : "Grooming Order";
                    }

                    return {
                        ...txn,
                        created_at: istDate,
                        ordered_from,
                    };
                })
            );

            return service_success({
                total_count: totalRecords,
                details: result,
            });

        } catch (error) {
            return service_error(error);
        }
    }

    async expireGiftCard() {
        try {
            const timeZone = process.env.TIMEZONE;
            const nowIST = toZonedTime(new Date(), timeZone);

            const expiredGiftCards = await prisma.giftCard.findMany({
                where: {
                    expire_at: { lt: nowIST },
                    redeemed: true,
                },
            });

            if (!expiredGiftCards.length) {
                return service_success("No expired gift cards found.");
            }

            for (const card of expiredGiftCards) {
                const userId = card.user_id!;
                const wallet = await prisma.giftCardWallet.findUnique({ where: { user_id: userId } });

                const remainingBalance: Decimal = wallet?.amount ?? new Decimal(0);
                if (remainingBalance.toNumber() <= 0) continue;

                await prisma.giftcardTransaction.create({
                    data: {
                        amount: remainingBalance,
                        current_amount: 0,
                        remarks: "Expired",
                        user_id: userId,
                        giftCardId: card.id,
                        card: card.code,
                    },
                });

                if (wallet) {
                    await prisma.giftCardWallet.update({
                        where: { user_id: userId },
                        data: { amount: 0 },
                    });
                }
            }

            return service_success(`${expiredGiftCards.length} gift card(s) expired and wallet balances cleared.`);
        } catch (error) {
            return service_error(error);
        }
    }

}

export default new GiftCardService;












