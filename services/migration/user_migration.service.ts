import axios from "axios";
import { service_error, service_success } from "../../_helpers/response.helper";
import { Prisma, PrismaClient } from '@prisma/client'
import prisma from "../../util/prisma_client";
import { getRoleId, getStatusId } from "../../util/common";
import CustomerMapModel from "../../models/customerMap.model";
import { Schema, model, Document, Types } from 'mongoose';

class UserMigrationService {
    constructor() { }

    async migrationGetUserService(page: number) {
        try {
            // https://pinktest.altisinfonet.in/wp-json/wc/v3/orders?page=${page}
            const { data } = await axios.get(`https://pinkpaws.co.in/wp-json/wc/v3/customers?page=${page}&per_page=100`, {
                auth: {
                    // username: 'ck_7718e3a262f5b9ebaa486bd9cb3f35578a47bf82',
                    // password: 'cs_0cff865ee81b8618f2bf13bf0cf94c03cfe99eda'
                    username: process.env.CUSTOMER_KEY!,
                    password: process.env.CUSTOMER_SECRET!
                }
            });

            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }

    async getExistingUserService(page: number) {
        try {
            let rowsPerPage = 100;
            const res = await prisma.user.findMany({
                skip: (page - 1) * rowsPerPage,
                take: rowsPerPage,
                select: {
                    id: true,
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async linkExistingUserToGroomingService(userId: number) {
        try {

            let isExist = await CustomerMapModel.find({ p_id: userId }).countDocuments();

            if (!isExist) {
                await CustomerMapModel.insertOne({
                    p_id: userId,
                    store_id: new Types.ObjectId('654b1daa0b6e7798197228cb')
                });
            }

            return service_success('');
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserIdWithPinkId(pink_id: number) {
        try {
            const res = await prisma.user.findFirst({
                where: {
                    pink_id: pink_id
                },
                select: {
                    id: true,
                    pink_id: true
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async migrationCreateUserService(payload: any) {
        try {

            let res = null;
            let avatar_url = "";

            let roleData = await getRoleId('customer');
            let roleId = roleData?.id;

            let publishedStatusData = await getStatusId('Published');
            let publishedStatusId = publishedStatusData?.id;

            if (payload?.role) {
                if (payload?.role === "admin") {
                    roleData = await getRoleId('admin');
                    roleId = roleData?.id;
                } else if (payload?.role === "guest") {
                    roleData = await getRoleId('guest');
                    roleId = roleData?.id;
                }
            }

            if (payload?.avatar_url && typeof payload.avatar_url === 'string' && payload.avatar_url.includes('/')) {
                let filename = payload.avatar_url?.split('/')?.pop()?.split('?')[0];

                if (filename) {
                    avatar_url = filename;
                }
            }

            let date_created = payload?.date_created ? new Date(payload?.date_created) : new Date();
            let date_created_gmt = payload?.date_created_gmt ? new Date(payload?.date_created_gmt) : new Date();
            let date_modified = payload?.date_modified ? new Date(payload?.date_modified) : new Date();
            let date_modified_gmt = payload?.date_modified_gmt ? new Date(payload?.date_modified_gmt) : new Date();

            let checkUser = await prisma.user.count({
                where: {
                    pink_id: payload?.id
                }
            });

            if (checkUser) {
                let getUserId = await prisma.user.findFirst({
                    where: {
                        pink_id: payload?.id
                    },
                    select: {
                        id: true
                    }
                });

                if (getUserId && getUserId?.id) {
                    res = await prisma.user.update({
                        where: {
                            id: getUserId.id
                        },
                        data: {
                            pink_id: payload?.id,
                            first_name: payload?.first_name,
                            last_name: payload?.last_name,
                            email: payload?.email,
                            role_id: roleId!,
                            username: payload?.username,
                            avatar_url: avatar_url,
                            date_created: date_created.toISOString(),
                            date_created_gmt: date_created_gmt.toISOString(),
                            date_modified: date_modified.toISOString(),
                            date_modified_gmt: date_modified_gmt.toISOString(),
                            status_id: publishedStatusId
                        }
                    });

                    // user billing address
                    if (payload?.billing) {
                        await prisma.userBillingAddress.create({
                            data: {
                                user_id: getUserId.id,
                                meta_data: JSON.stringify(payload?.billing)
                            }
                        })
                    }

                    // user shipping address
                    if (payload?.shipping) {
                        await prisma.userShippingAddress.create({
                            data: {
                                user_id: getUserId.id,
                                meta_data: JSON.stringify(payload?.shipping)
                            }
                        })
                    }

                    console.log('User update | User Id: ', getUserId?.id);
                }
            } else {
                res = await prisma.user.create({
                    data: {
                        pink_id: payload?.id,
                        id: payload?.id,
                        first_name: payload?.first_name,
                        last_name: payload?.last_name,
                        email: payload?.email,
                        role_id: roleId!,
                        avatar_url: avatar_url,
                        username: payload?.username,
                        date_created: date_created.toISOString(),
                        date_created_gmt: date_created_gmt.toISOString(),
                        date_modified: date_modified.toISOString(),
                        date_modified_gmt: date_modified_gmt.toISOString(),
                        status_id: publishedStatusId
                    }
                });

                if (res && res?.id) {

                    // user billing address
                    if (payload?.billing) {
                        await prisma.userBillingAddress.create({
                            data: {
                                user_id: res.id,
                                meta_data: JSON.stringify(payload?.billing)
                            }
                        })
                    }

                    // user shipping address
                    if (payload?.shipping) {
                        await prisma.userShippingAddress.create({
                            data: {
                                user_id: res.id,
                                meta_data: JSON.stringify(payload?.shipping)
                            }
                        })
                    }

                    // create wallet 
                    await prisma.wallet.create({
                        data: {
                            user_id: res.id,
                            total_amount: 0
                        }
                    });

                    // default notification settings
                    let userSettingCategoryIds = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24];

                    for (let i = 0; i < userSettingCategoryIds.length; i++) {
                        await prisma.userSetting.create({
                            data: {
                                user_id: res.id,
                                user_setting_category_id: userSettingCategoryIds[i]
                            }
                        })

                    }
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async addOrderItem(payload: any) {
        try {
            const res = await prisma.order_item.create({
                data: {
                    pink_id: payload?.id,
                    order_item_name: payload?.name,
                    order_item_type: "line_item",
                    order_id: payload?.orderId
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductData(pink_id: any) {
        try {
            const res = await prisma.product.findFirst({
                where: {
                    pink_id
                },
                select: {
                    id: true,
                    pink_id: true,
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductVariationData(pink_id: any) {
        try {
            const res = await prisma.productVariation.findFirst({
                where: {
                    pink_id
                },
                select: {
                    id: true,
                    pink_id: true,
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async addProductLookup(payload: any) {
        try {
            payload.date_created ? payload.date_created = new Date(payload.date_created) : new Date();
            let total = +(payload?.total);
            let gross_revenue = total;
            if (total < 500) {
                gross_revenue += 50;
            }

            const res = await prisma.order_product_lookup.create({
                data: {
                    order_item_id: payload?.order_item_id,
                    product_id: payload?.product_id,
                    variation_id: payload?.variation_id,
                    p_qty: payload?.quantity,
                    p_net_revenue: payload?.total,
                    p_gross_revenue: `${gross_revenue}`,
                    coupon_amount: `0`,
                    tax_amount: `${payload?.total_tax}`,
                    shipping_amount: `50`,
                    shipping_tax_amount: `${payload?.shipping_tax}`,
                    date_created: payload?.date_created,
                    item_meta_data: JSON.stringify(payload?.meta_data),
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getOrderStateId(orderStateTitle: string) {
        try {
            const res = await prisma.orderState.findFirst({
                where: {
                    title: orderStateTitle
                },
                select: {
                    id: true
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async addOrderStatus(payload: Prisma.Order_statusCreateManyInput) {
        try {
            payload.date_created ? payload.date_created = new Date(payload.date_created) : new Date();
            payload.date_created_gmt ? payload.date_created_gmt = new Date(payload.date_created_gmt) : new Date();
            payload.date_modified ? payload.date_modified = new Date(payload.date_modified) : new Date();
            payload.date_modified_gmt ? payload.date_modified_gmt = new Date(payload.date_modified_gmt) : new Date();
            payload.date_paid ? payload.date_paid = new Date(payload.date_paid) : new Date();
            payload.date_completed ? payload.date_completed = new Date(payload.date_completed) : new Date();

            console.log('type: ', typeof (payload?.order_id))

            const res = await prisma.order_status.create({
                data: {
                    order_id: payload?.order_id,
                    // order: {
                    //     connect: {
                    //         id: payload?.order_id
                    //     }
                    // },
                    parent_id: payload?.parent_id,
                    date_created: payload?.date_created,
                    date_created_gmt: payload?.date_created_gmt,
                    date_modified: payload?.date_modified,
                    date_modified_gmt: payload?.date_modified_gmt,
                    total_sales: `${payload?.total_sales}`,
                    num_items_slod: +(payload?.num_items_slod),
                    tax_total: payload?.total_tax,
                    shipping_total: payload?.shipping_total,
                    net_total: payload?.net_total,
                    date_paid: payload?.date_paid,
                    payment_method: payload?.payment_method,
                    payment_method_title: payload?.payment_method_title,
                    transaction_id: `${payload?.transaction_id}`,
                    customer_ip_address: payload?.customer_ip_address,
                    customer_user_agent: payload?.customer_user_agent,
                    created_via: payload?.created_via,
                    customer_note: payload?.customer_note,
                    cart_hash: payload?.cart_hash,
                    billing: JSON.stringify(payload?.billing),
                    shipping: JSON.stringify(payload?.shipping),
                    currency: payload?.currency,
                    currency_symbol: payload?.currency_symbol,
                    needs_payment: payload?.needs_payment,
                    needs_processing: payload?.needs_processing,
                    prices_include_tax: payload?.prices_include_tax,
                    shipping_tax: payload?.shipping_tax,
                    cart_tax: payload?.cart_tax,
                    total_tax: payload?.total_tax,
                    discount_total: payload?.discount_total,
                    // discount_tax: payload?.discount_tax,
                    order_status_id: payload?.order_status_id
                    // order_status: {
                    //     connect: {
                    //         id: payload?.order_status_id
                    //     }
                    // }
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async migrationUserWalletService(payload: any) {
        try {
            // {
            //     id: 1,
            //     user_id: 1,
            //     amount: 2000,
            //     currency: 'Rs',
            //     transaction_type: 'ADMIN_WALLET_GIFT',
            //     payment_method: '',
            //     transaction_id: 'T12345',
            //     note: 'ADMIN_WALLET_GIFT',
            //     date: '2023-10-11 07:00:07'
            // },


            let res = null;

            let checkPinkIdExistOrNot = await prisma.walletTransaction.findFirst({
                where: {
                    pink_id: payload?.id
                }
            });

            if (checkPinkIdExistOrNot && checkPinkIdExistOrNot?.id) {
                return service_error("This Transaction is already exist! PinkId: ", payload?.id);
            }

            let checkUser = await prisma.user.findFirst({
                where: {
                    pink_id: payload?.id
                },
                select: {
                    id: true,
                    pink_id: true,
                    wallet: {
                        select: {
                            id: true,
                            total_amount: true
                        }
                    }
                }
            });

            if (checkUser && checkUser?.id && checkUser?.wallet) {
                let courrentBalance = checkUser?.wallet[0]?.total_amount ? +(checkUser.wallet[0].total_amount) : 0;

                let amount = +(payload?.amount);
                let currency = `${payload?.currency}`;
                let payment_method = `${payload?.payment_method}`;
                let transaction_id = `${payload?.transaction_id}`;
                let remarks = `${payload?.note}`;
                let created_at = payload?.date != '' ? new Date(payload?.date) : new Date();
                // let transaction_type = amount > 0 ? "CREDIT" : "DEBIT";

                let current_amount = amount > 0 ? +(courrentBalance + amount) : +(courrentBalance - amount);

                let transRes = await prisma.walletTransaction.create({
                    data: {
                        pink_id: payload?.id,
                        transaction_type: amount > 0 ? "CREDIT" : "DEBIT",
                        amount: amount,
                        current_amount: current_amount > 0 ? current_amount : 0,
                        currency: currency,
                        payment_method: payment_method,
                        transaction_id: transaction_id,
                        remarks: remarks,
                        created_at: created_at,
                        user_id: checkUser?.id
                    }
                });

                if (transRes && transRes?.id) {
                    res = await prisma.wallet.updateMany({
                        where: {
                            user_id: checkUser?.id
                        },
                        data: {
                            total_amount: current_amount > 0 ? current_amount : 0
                        }
                    });
                }

            } else {
                return service_error("User not found!");
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new UserMigrationService;