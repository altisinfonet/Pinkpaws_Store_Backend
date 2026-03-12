import { Request, Response } from "express";
import OrderMigrationService from "../../services/migration/order_migration.service"
import { __error, __success } from "../../_helpers/response.helper";

class OrderMigrationController {
    constructor() { }

    async migrationOrder(req: Request, res: Response) {
        try {
            let page = 1;
            let availableData = 1;
            let count = 1;

            while (availableData > 0) {
                const serviceRes: any = await OrderMigrationService.migrationGetOrderService(page);


                console.log(`::::::::::::::::   page: ${page}`);
                // console.log('serviceRes:::::::::::::::============> order', serviceRes?.data);
                // return __success("Order migrated", serviceRes?.data, res, false);

                availableData = serviceRes?.data.length;
                if (availableData) {
                    for (let data of serviceRes?.data) {
                        // let data = serviceRes?.data[1];
                        // console.log('main: ', data);

                        let isOrderAvailable: any = await OrderMigrationService.checkOrderAvailableOrNot(data?.id);

                        if (isOrderAvailable && isOrderAvailable?.data && isOrderAvailable?.data?.id) {
                            let orderStateData: any = await OrderMigrationService.getOrderStateId(data?.status);

                            let order_state_id = orderStateData?.data?.id;

                            for (let item of data?.line_items) {
                                let productId = null;
                                let productVariation = null;

                                if (item?.product_id != 0) {
                                    let productData: any = await OrderMigrationService.getProductData(item?.product_id);

                                    productId = productData?.data?.id;
                                }

                                if (item?.variation_id != 0) {
                                    let productVariationData: any = await OrderMigrationService.getProductVariationData(item?.variation_id);

                                    productVariation = productVariationData?.data?.id;
                                }

                                await OrderMigrationService.updateProductLookup({
                                    ...item,
                                    product_id: productId,
                                    order_id: isOrderAvailable?.data?.id,
                                    variation_id: productVariation,
                                })
                            }

                            await OrderMigrationService.updateOrderStatus({
                                ...data,
                                // total_sales: data?.total,
                                // net_total: data?.total,
                                order_id: isOrderAvailable?.data?.id,
                                order_status_id: order_state_id
                            })

                            console.log('order update | Order Id: ', isOrderAvailable?.data?.id, 'pink_id: ', data?.id)
                        } else {
                            let userData: any = await OrderMigrationService.getUserIdWithPinkId(data?.customer_id);

                            let customerId = userData?.data?.id;
                            if (customerId == undefined || customerId == null) {
                                customerId = 2763;
                                console.log('customerId not found! pink_id: ', data?.id, 'default customer Id: ', 2763);
                                // continue;
                            }
                            // let customerId = 0;
                            // if (userData?.data != null) {
                            // customerId = userData?.data?.id;
                            // }

                            let orderData: any = await OrderMigrationService.migrationCreateOrderService({ ...data, customerId });

                            // console.log("OrderData:: ", orderData);

                            if (orderData?.success === true) {
                                let orderId = orderData?.data?.id;
                                let item = data?.line_items;
                                let totalItem = item.length;

                                for (let item of data?.line_items) {
                                    let itemData: any = await OrderMigrationService.addOrderItem({ ...item, orderId });

                                    let productId = null;
                                    let productVariation = null;
                                    let order_item_id = itemData?.data?.order_item_id;
                                    // console.log('order-item:: ', order_item_id);

                                    if (item?.product_id != 0) {
                                        let productData: any = await OrderMigrationService.getProductData(item?.product_id);

                                        productId = productData?.data?.id;
                                    }

                                    if (item?.variation_id != 0) {
                                        let productVariationData: any = await OrderMigrationService.getProductVariationData(item?.variation_id);

                                        productVariation = productVariationData?.data?.id;
                                    }

                                    await OrderMigrationService.addProductLookup({
                                        ...item,
                                        product_id: productId,
                                        variation_id: productVariation,
                                        order_item_id,
                                        shipping_tax: data?.shipping_tax,
                                        date_created: data?.date_created,

                                    })
                                }

                                let orderStateData: any = await OrderMigrationService.getOrderStateId(data?.status);

                                let order_state_id = orderStateData?.data?.id;

                                await OrderMigrationService.addOrderStatus({
                                    ...data,
                                    total_sales: data?.total,
                                    net_total: data?.total,
                                    order_id: orderId,
                                    num_items_slod: totalItem,
                                    order_status_id: order_state_id
                                })

                                console.log('order created | Order Id: ', orderData?.data?.id, 'pink_id: ', data?.id);

                            } else {
                                __error("something went to wrong", res);
                            }
                        }

                        console.log(`No. ${count} `);
                        count++;
                    }
                    page++;
                } else {
                    return __success("Order migrated", serviceRes?.data, res, false);
                    // break;
                }
            }
        } catch (error) {
            console.log("error: ", error);
        }
    }

    async migrationOrderNotes(req: Request, res: Response) {
        try {
            // while (availableData > 0) {

            let getLocalOrderIds: any = await OrderMigrationService.getLocalOrderIdService();

            if (getLocalOrderIds?.error) {
                return __error(getLocalOrderIds?.error, res);
            }

            if (getLocalOrderIds && getLocalOrderIds?.data) {
                for (let localOrder of getLocalOrderIds?.data) {
                    let orderId = localOrder?.id;
                    let pinkOrderId = localOrder?.pink_id;

                    if (orderId && pinkOrderId) {
                        const serviceRes: any = await OrderMigrationService.migrationGetOrderNotesService(pinkOrderId);

                        if (serviceRes && serviceRes?.data && serviceRes?.data?.length > 0) {

                            let orderNote = serviceRes?.data;
                            let totalNotes = orderNote.length;

                            let deleteOldOrderNotesIfExist: any = await OrderMigrationService.deleteOldOrderNotesIfExist({ orderId });

                            if (deleteOldOrderNotesIfExist && deleteOldOrderNotesIfExist?.success)
                                for (let i = (totalNotes - 1); i >= 0; i--) {
                                    let res: any = await OrderMigrationService.createMigrationOrderNoteService({
                                        orderId,
                                        customer_note: orderNote[i]?.customer_note ? orderNote[i]?.customer_note : false,
                                        note: orderNote[i]?.note ? orderNote[i]?.note : "",
                                        created_at: orderNote[i]?.date_created ? new Date(orderNote[i]?.date_created) : new Date()
                                    });

                                    if (res && res?.data) {
                                        console.log(`PinkId: ${pinkOrderId} | OrderNote of OrderId: ${orderId} is successfully added`);
                                    } else {
                                        console.log(`PinkId: ${pinkOrderId} | OrderNote of OrderId: ${orderId} is failed`)
                                    }
                                }
                        }
                    }
                }
            }
            return __success("Order Notes migrated", "", res, false);
        } catch (error) {
            console.log("error: ", error);
            return __error('error occured!', res);
        }
    }

    async migrationOrderRefund(req: Request, res: Response) {
        try {
            let getLocalOrderIds: any = await OrderMigrationService.getLocalOrderIdService();

            if (getLocalOrderIds?.error) {
                return __error(getLocalOrderIds?.error, res);
            }

            if (getLocalOrderIds && getLocalOrderIds?.data) {

                for (let localOrder of getLocalOrderIds?.data) {
                    let orderId = localOrder?.id;
                    let pinkOrderId = localOrder?.pink_id;

                    if (orderId && pinkOrderId) {
                        const serviceRes: any = await OrderMigrationService.migrationGetOrderRefundsService(pinkOrderId);

                        if (serviceRes && serviceRes?.data && serviceRes?.data?.length > 0) {

                            let orderRefund = serviceRes?.data;
                            let totalRefunds = orderRefund.length;

                            let deleteOldOrderRefundsIfExist: any = await OrderMigrationService.deleteOldOrderRefundsIfExist({ orderId });

                            if (deleteOldOrderRefundsIfExist && deleteOldOrderRefundsIfExist?.success)
                                for (let i = (totalRefunds - 1); i >= 0; i--) {
                                    let userData: any = await OrderMigrationService.getUserIdWithPinkId(orderRefund[i]?.refunded_by);

                                    let refundedById = userData?.data?.id;
                                    // let refundedById = 62;
                                    if (refundedById == undefined || refundedById == null) {
                                        continue;
                                    }

                                    let res: any = await OrderMigrationService.createMigrationOrderRefundsService({
                                        pinkId: orderRefund[i]?.id,
                                        orderId,
                                        amount: orderRefund[i]?.amount ? orderRefund[i]?.amount : 0,
                                        reason: orderRefund[i]?.reason ? orderRefund[i]?.reason : "",
                                        refundedPayment: orderRefund[i]?.refunded_payment,
                                        refundedById: refundedById,
                                        created_at: orderRefund[i]?.date_created ? new Date(orderRefund[i]?.date_created) : new Date()
                                    });

                                    if (res && res?.data) {
                                        console.log(`PinkId: ${pinkOrderId} | Order Refund of OrderId: ${orderId} is successfully added`);
                                    } else {
                                        console.log(`PinkId: ${pinkOrderId} | Order Refund of OrderId: ${orderId} is failed`)
                                    }
                                }
                        } else {
                            console.log(`OrderId: ${orderId} | Order isn't Refunded.`)
                        }
                    }
                }
            }

            return __success("Order Refunds migrated", "", res, false);
            // const updatedData = JSON.stringify(getLocalOrderIds?.data, (_key, value) => {
            //     return typeof value === 'bigint' ? value = value.toString() : value
            // });

            // console.log('serviceRes:::::::::::::::============> order', serviceRes?.data);

            // availableData = serviceRes?.data.length;
            // if (availableData) {
            //     for (let data of serviceRes?.data) {
            //         // let data = serviceRes?.data[1];
            //         // console.log('main: ', data);
            //         let userData: any = await OrderMigrationService.getUserIdWithPinkId(data?.customer_id);

            //         let customerId = userData?.data?.id;
            //         if (customerId == undefined || customerId == null) {
            //             continue;
            //         }
            //         // let customerId = 0;
            //         // if (userData?.data != null) {
            //         // customerId = userData?.data?.id;
            //         // }

            //         let orderData: any = await OrderMigrationService.migrationCreateOrderService({ ...data, customerId });

            //         // console.log("OrderData:: ", orderData);

            //         if (orderData?.success === true) {
            //             let orderId = orderData?.data?.id;
            //             let item = data?.line_items;
            //             let totalItem = item.length;

            //             for (let item of data?.line_items) {
            //                 let itemData: any = await OrderMigrationService.addOrderItem({ ...item, orderId });

            //                 let productId = null;
            //                 let productVariation = null;
            //                 let order_item_id = itemData?.data?.order_item_id;
            //                 // console.log('order-item:: ', order_item_id);

            //                 if (item?.product_id != 0) {
            //                     let productData: any = await OrderMigrationService.getProductData(item?.product_id);

            //                     productId = productData?.data?.id;
            //                 }

            //                 if (item?.variation_id != 0) {
            //                     let productVariationData: any = await OrderMigrationService.getProductVariationData(item?.variation_id);

            //                     productVariation = productVariationData?.data?.id;
            //                 }

            //                 await OrderMigrationService.addProductLookup({
            //                     ...item,
            //                     product_id: productId,
            //                     variation_id: productVariation,
            //                     order_item_id,
            //                     shipping_tax: data?.shipping_tax,
            //                     date_created: data?.date_created,

            //                 })
            //             }

            //             let orderStateData: any = await OrderMigrationService.getOrderStateId(data?.status);

            //             let order_state_id = orderStateData?.data?.id;

            //             await OrderMigrationService.addOrderStatus({
            //                 ...data,
            //                 total_sales: data?.total,
            //                 net_total: data?.total,
            //                 order_id: orderId,
            //                 num_items_slod: totalItem,
            //                 order_status_id: order_state_id
            //             })
            //         } else {
            //             __error("something went to wrong", res);
            //         }
            //         console.log(`No. ${count} `);
            //         count++;
            //     }
            //     page++;
            // } else {
            //     __success("Order migrated", serviceRes?.data, res, false);
            //     // break;
            // }
            // }
        } catch (error) {
            console.log("error: ", error);
            return __error('error occured!', res);
        }
    }
}

export default new OrderMigrationController;