import axios from "axios";
import { service_error, service_success } from "../../_helpers/response.helper";
import { Prisma, PrismaClient } from '@prisma/client'
import prisma from "../../util/prisma_client";

class OrderMigrationService {
    constructor() { }

    async migrationGetOrderService(page: number) {
        try {
            // https://pinktest.altisinfonet.in/wp-json/wc/v3/orders?page=${page}
            const { data } = await axios.get(`https://pinkpaws.co.in/wp-json/wc/v3/orders?page=${page}&per_page=100`, {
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

    async checkOrderAvailableOrNot(pink_id: number) {
        try {
            const res = await prisma.order.findFirst({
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

    async migrationCreateOrderService(payload: any) {
        try {
            let data: any = {
                pink_id: payload?.id,
                id: payload?.id,
                order_key: payload?.order_key,
                migration: true
            }

            if (payload?.customerId != 0) {
                data.customer_id = payload?.customerId;
            }

            const res = await prisma.order.create({
                data
            })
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
            // let total = +(payload?.total);
            // let gross_revenue = total;
            // if (total < 500) {
            //     gross_revenue += 50;
            // }

            const res = await prisma.order_product_lookup.create({
                data: {
                    order_item_id: payload?.order_item_id,
                    product_id: payload?.product_id,
                    variation_id: payload?.variation_id,
                    p_qty: payload?.quantity,
                    // p_net_revenue: payload?.total,
                    p_net_revenue: `${payload?.price}`,
                    // p_gross_revenue: `${gross_revenue}`,
                    p_gross_revenue: (payload?.meta_data?.length > 0) ? payload?.meta_data[0]?.value?.initial_price ? `${payload?.meta_data[0]?.value?.initial_price}` : `${payload?.price}` : `${payload?.price}`,
                    coupon_amount: `0`,
                    tax_amount: `${payload?.total_tax}`,
                    shipping_amount: `0`,
                    // shipping_amount: `50`,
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

    async updateProductLookup(payload: any) {
        try {
            const getProductLookup = await prisma.order_item.findMany({
                where: {
                    order_id: payload?.order_id
                },
                select: {
                    order_item_id: true,
                    order_product_lookup: {
                        select: {
                            // id: true,
                            order_item_id: true,
                            product_id: true,
                            variation_id: true
                        }
                    }
                }
            });

            if (getProductLookup && getProductLookup?.length) {

                for (let lookup of getProductLookup) {

                    let condition: any = {
                        order_item_id: lookup?.order_item_id
                    }

                    if (payload?.product_id) {
                        condition.product_id = payload?.product_id;
                    } else if (payload?.variation_id) {
                        condition.variation_id = payload?.variation_id;
                    } else {
                        condition = null;
                    }

                    console.log('condi: ', condition);

                    if (condition != null) {
                        const res = await prisma.order_product_lookup.update({
                            where: condition,
                            data: {
                                // p_net_revenue: payload?.total,
                                p_net_revenue: `${payload?.price}`,
                                // p_gross_revenue: `${gross_revenue}`,
                                p_gross_revenue: (payload?.meta_data?.length > 0) ? payload?.meta_data[0]?.value?.initial_price ? `${payload?.meta_data[0]?.value?.initial_price}` : `${payload?.price}` : `${payload?.price}`,
                                // coupon_amount: `0`,
                                tax_amount: `${payload?.total_tax}`,
                                shipping_amount: `0`,
                                // shipping_amount: `50`,
                                // shipping_tax_amount: `${payload?.shipping_tax}`,
                                // date_created: payload?.date_created,
                                // item_meta_data: JSON.stringify(payload?.meta_data),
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
            payload.date_created ? payload.date_created = new Date(payload.date_created) : payload.date_created = new Date();
            payload.date_created_gmt ? payload.date_created_gmt = new Date(payload.date_created_gmt) : payload.date_created_gmt = new Date();
            payload.date_modified ? payload.date_modified = new Date(payload.date_modified) : payload.date_modified = new Date();
            payload.date_modified_gmt ? payload.date_modified_gmt = new Date(payload.date_modified_gmt) : payload.date_modified_gmt = new Date();
            payload?.date_paid ? payload.date_paid = new Date(payload.date_paid) : payload.date_paid = new Date();
            payload.date_completed ? payload.date_completed = new Date(payload.date_completed) : payload.date_completed = new Date();

            // console.log('type: ', typeof (payload?.order_id))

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
                    net_total: `${+(payload?.net_total) - +(payload?.shipping_total)}`,
                    // net_total: payload?.net_total,
                    date_paid: payload?.date_paid,
                    date_completed: payload?.date_completed,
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
                    // order_status_id: payload?.order_status_id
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

    async updateOrderStatus(payload: Prisma.Order_statusCreateManyInput) {
        try {
            payload.date_modified ? payload.date_modified = new Date(payload.date_modified) : payload.date_modified = new Date();
            payload.date_modified_gmt ? payload.date_modified_gmt = new Date(payload.date_modified_gmt) : payload.date_modified_gmt = new Date();
            payload?.date_paid ? payload.date_paid = new Date(payload.date_paid) : payload.date_paid = new Date();
            payload.date_completed ? payload.date_completed = new Date(payload.date_completed) : payload.date_completed = new Date();

            // console.log('type: ', typeof (payload?.order_id))

            const res = await prisma.order_status.update({
                where: {
                    order_id: payload?.order_id
                },
                data: {
                    date_modified: payload?.date_modified,
                    date_modified_gmt: payload?.date_modified_gmt,
                    date_paid: payload?.date_paid,
                    date_completed: payload?.date_completed,
                    customer_note: payload?.customer_note,
                    billing: JSON.stringify(payload?.billing),
                    shipping: JSON.stringify(payload?.shipping),
                    order_status_id: payload?.order_status_id
                    // order_status_id: payload?.order_status_id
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

    async getLocalOrderIdService() {
        try {
            const res = await prisma.order.findMany({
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

    async migrationGetOrderNotesService(pinkOrderId: number) {
        try {
            // https://pinktest.altisinfonet.in/wp-json/wc/v3/orders?page=${page}
            const { data } = await axios.get(`https://pinkpaws.co.in/wp-json/wc/v3/orders/${pinkOrderId}/notes`, {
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

    async migrationGetOrderRefundsService(pinkOrderId: number) {
        try {
            // https://pinktest.altisinfonet.in/wp-json/wc/v3/orders?page=${page}
            const { data } = await axios.get(`https://pinkpaws.co.in/wp-json/wc/v3/orders/${pinkOrderId}/refunds`, {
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

    async createMigrationOrderNoteService(payload: {
        orderId: number;
        customer_note: boolean;
        note: string;
        created_at: any;
    }) {
        try {
            let customer_note = payload?.customer_note
                ? payload?.customer_note
                : false;

            let res = null;
            if (customer_note) {
                let orderData = await prisma.order.findFirst({
                    where: {
                        id: payload?.orderId,
                    },
                    select: {
                        id: true,
                        customer_id: true,
                    },
                });

                let userId = orderData?.customer_id;

                res = await prisma.order_notes.create({
                    data: {
                        order_id: payload?.orderId,
                        user_id: userId,
                        note: `${payload?.note}`,
                        created_at: payload?.created_at
                            ? new Date(payload?.created_at)
                            : new Date(),
                    },
                });
            } else {
                res = await prisma.order_notes.create({
                    data: {
                        order_id: payload?.orderId,
                        note: `${payload?.note}`,
                        created_at: payload?.created_at
                            ? new Date(payload?.created_at)
                            : new Date(),
                    },
                });
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async createMigrationOrderRefundsService(payload: {
        pinkId: any;
        orderId: number;
        amount: string;
        reason: string;
        refundedPayment: any;
        refundedById: any;
        created_at: any;
    }) {
        try {
            let res = await prisma.order_refunds.create({
                data: {
                    pink_id: payload?.pinkId,
                    order_id: payload?.orderId,
                    amount: payload?.amount,
                    reason: `${payload?.reason}`,
                    refunded_payment: payload?.refundedPayment,
                    refunded_user_id: payload?.refundedById,
                    created_at: payload?.created_at
                        ? new Date(payload?.created_at)
                        : new Date(),
                },
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteOldOrderNotesIfExist(payload: {
        orderId: number;
    }) {
        try {

            let order_note_exist = await prisma.order_notes.findFirst({
                where: {
                    order_id: payload?.orderId
                }
            });

            console.log('==================>>>>>>>  ', payload?.orderId)

            if (order_note_exist && order_note_exist?.id) {
                await prisma.order_notes.deleteMany({
                    where: {
                        order_id: payload?.orderId
                    }
                });
            }

            return service_success('done');
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteOldOrderRefundsIfExist(payload: {
        orderId: number;
    }) {
        try {

            let order_refunds_exist = await prisma.order_refunds.findFirst({
                where: {
                    order_id: payload?.orderId
                }
            });

            console.log('==================>>>>>>>  ', payload?.orderId)

            if (order_refunds_exist && order_refunds_exist?.id) {
                await prisma.order_refunds.deleteMany({
                    where: {
                        order_id: payload?.orderId
                    }
                });
            }

            return service_success('done');
        } catch (error) {
            return service_error(error);
        }
    }

}

export default new OrderMigrationService;