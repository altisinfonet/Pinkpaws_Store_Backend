import { createStatusSchema } from "../type/status.type";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { query } from "express";
import { getStatusId } from "../util/common";
import { startOfDay, endOfDay, startOfMonth, endOfMonth, format, addDays, differenceInDays } from 'date-fns';
// import { toZonedTime, utcToZonedTime, zonedTimeToUtc } from 'date-fns-tz';
import { toZonedTime, fromZonedTime } from 'date-fns-tz';

import { GraphDto } from "../Dto/Dashboard/dashboard-earnings.dto";
import { PaginationDto } from "../Dto/GiftCard/pagination.dto";
class DashboardService {
    constructor() { }

    async dashboardItemCountService() {
        try {
            let getPublishStatusId = await getStatusId("Published");

            // total published products
            let totalPulishProducts = await prisma.product.count({
                where: {
                    status_id: getPublishStatusId?.id
                }
            });

            // total completed orders
            let totalCompletedOrders = await prisma.order.count({
                where: {
                    order_status: {
                        order_status: {
                            title: "completed"
                        }
                    }
                }
            });

            // total pending orders
            let totalPendingOrders = await prisma.order.count({
                where: {
                    order_status: {
                        order_status: {
                            title: "pending"
                        }
                    }
                }
            });

            // total published users
            let totalPublishUsers = await prisma.user.count({
                where: {
                    status_id: getPublishStatusId?.id
                }
            });

            //total revenue
            let getOrderDetails = await prisma.order.findMany({
                where: {
                    order_status: {
                        order_status: {
                            title: "completed"
                        }
                    }
                },
                select: {
                    id: true,
                    order_status: {
                        select: {
                            order_id: true,
                            total_sales: true
                        }
                    }
                }
            });

            let revenue = 0;
            if (getOrderDetails && getOrderDetails?.length) {
                const totalAmount = getOrderDetails.reduce((acc, order) => {
                    return acc + ((order?.order_status && order?.order_status?.total_sales) ? +(order?.order_status?.total_sales) : 0);
                }, 0);

                revenue = totalAmount;
            }

            return service_success({
                total_published_products: totalPulishProducts, total_published_orders: totalCompletedOrders, total_pending_orders: totalPendingOrders,
                total_published_users: totalPublishUsers,
                total_revenue: revenue
            });

        } catch (error: any) {
            return service_error(error)
        }
    }


    async dashboardOrderListService() {
        try {
            const today = new Date(); // Get today's date

            // Calculate 7 days ago
            const sevenDaysAgo = new Date(today);
            sevenDaysAgo.setDate(today.getDate() - 7);

            // Calculate tomorrow's date
            const tomorrow = new Date(today);
            tomorrow.setDate(today.getDate() + 1);


            // console.log('to: ', tomorrow, sevenDaysAgo);

            let orderData = await prisma.order_status.findMany({
                skip: 0,
                take: 7,
                orderBy: {
                    date_completed: "desc"
                },
                where: {
                    AND: [
                        {
                            date_completed: {
                                lte: today,
                                gte: sevenDaysAgo,
                            }
                        },
                        {
                            order_status: {
                                title: "completed"
                            }
                        }
                    ]

                },
                select: {
                    id: true,
                    order_id: true,
                    total_sales: true,
                    date_created: true,
                    date_created_gmt: true,
                    date_completed: true,
                    currency_symbol: true,
                    order_status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    order: {
                        select: {
                            user: {
                                select: {
                                    id: true,
                                    first_name: true,
                                    last_name: true
                                }
                            }
                        }
                    }
                }
            });
            return service_success(orderData)
        } catch (error: any) {
            return service_error(error)
        }
    }


    async dashboardUserListService() {
        try {
            const today = new Date(); // Get today's date

            // Calculate 7 days ago
            const sevenDaysAgo = new Date(today);
            sevenDaysAgo.setDate(today.getDate() - 7);

            // Calculate tomorrow's date
            const tomorrow = new Date(today);
            tomorrow.setDate(today.getDate() + 1);


            // console.log('to: ', tomorrow, sevenDaysAgo);

            let userList = await prisma.user.findMany({
                skip: 0,
                take: 7,
                orderBy: {
                    date_created: "desc"
                },
                where: {
                    date_created: {
                        lte: today,
                        gte: sevenDaysAgo,
                    },
                    role: {
                        label: "customer"
                    }

                },
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    display_name: true,
                    email: true,
                    phone_no: true,
                    role: {
                        select: {
                            id: true,
                            label: true
                        }
                    }
                }
            });

            return service_success(userList)
        } catch (error: any) {
            return service_error(error)
        }
    }

    async dashboardOrdersService(dto: { year?: number; }) {
        try {
            const timeZone = 'Asia/Kolkata';
            const nowIST = toZonedTime(new Date(), timeZone);
            const inputYear = dto.year ?? nowIST.getFullYear();
            const financialYearStart = new Date(inputYear, 3, 1, 0, 0, 0);
            const financialYearEnd = new Date(inputYear + 1, 2, 31, 23, 59, 59);


            const dateFilter = dto.year
                ? {
                    date_created: {
                        gte: financialYearStart,
                        lte: financialYearEnd
                    }
                }
                : {};

            const OrderCount = await prisma.order.count({
                where: {
                    isDeleted: false,
                    order_status: {
                        ...dateFilter,
                        order_status_id: {
                            in: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
                        }
                    }
                }
            })
            const processingOrderCount = await prisma.order.count({
                where: {
                    isDeleted: false,
                    order_status: {
                        ...dateFilter,
                        order_status_id: {
                            in: [2]
                        }
                    }
                }
            })

            const completeOrderCount = await prisma.order.count({
                where: {
                    isDeleted: false,
                    order_status: {
                        ...dateFilter,
                        order_status_id: {
                            in: [4]
                        }
                    }
                }
            })
            const cancleOrderCount = await prisma.order.count({
                where: {
                    isDeleted: false,
                    order_status: {
                        ...dateFilter,
                        order_status_id: {
                            in: [5, 6, 7, 8, 9, 10]
                        }
                    }
                }
            })

            return service_success({
                TotalOrders: OrderCount,
                ProcessingOrders: processingOrderCount,
                CompleteOrders: completeOrderCount,
                CancelOrders: cancleOrderCount,
                FinancialYear: `${inputYear}-${(inputYear + 1).toString().slice(-2)}`,
            })
        } catch (error) {
            return service_error(error)
        }
    }

    async dashboardOrderDevicesService(dto: { year?: number; }) {
        try {
            const timeZone = 'Asia/Kolkata';
            const nowIST = toZonedTime(new Date(), timeZone);
            const inputYear = dto.year ?? nowIST.getFullYear();
            const financialYearStart = new Date(inputYear, 3, 1, 0, 0, 0);
            const financialYearEnd = new Date(inputYear + 1, 2, 31, 23, 59, 59);

            const dateFilter = dto.year
                ? {
                    date_created: {
                        gte: financialYearStart,
                        lte: financialYearEnd
                    }
                }
                : {};
            const completedStatusId = 4;
            const desktopCount = await prisma.orderDevice.count({
                where: {
                    device_type: 'desktop',
                    order: {
                        isDeleted: false,
                        order_status: {
                            ...dateFilter,
                            order_status_id: completedStatusId,
                        },
                    },
                },
            });

            const mobileBrowserCount = await prisma.orderDevice.count({
                where: {
                    device_type: 'mobile',
                    order: {
                        isDeleted: false,
                        order_status: {
                            ...dateFilter,
                            order_status_id: completedStatusId,
                        },
                    },
                },
            });

            const appAndroidCount = await prisma.orderDevice.count({
                where: {
                    device_type: 'Handset',
                    os_name: 'android',
                    order: {
                        isDeleted: false,
                        order_status: {
                            ...dateFilter,
                            order_status_id: completedStatusId,
                        },
                    },
                },
            });

            const appIosCount = await prisma.orderDevice.count({
                where: {
                    device_type: 'Handset',
                    os_name: 'ios',
                    order: {
                        isDeleted: false,
                        order_status: {
                            ...dateFilter,
                            order_status_id: completedStatusId,
                        },
                    },
                },
            });

            const result = {
                total_desktop_orders: desktopCount,
                total_mobile_browser_orders: mobileBrowserCount,
                total_app_android_orders: appAndroidCount,
                total_app_ios_orders: appIosCount,
                FinancialYear: `${inputYear}-${(inputYear + 1).toString().slice(-2)}`,
            };

            return service_success(result);

        } catch (error) {
            return service_error(error);
        }
    }


    // async dashboardEarningsService(dto: { year?: number; month?: number }) {
    //     try {
    //         const timeZone = process.env.TIMEZONE;
    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 orderWallet: {
    //                     deductFromWallet: {
    //                         needs: { amount: true },
    //                         compute(item) {
    //                             return item?.amount ? +item.amount : 0;
    //                         },
    //                     },
    //                 },
    //             },
    //         });

    //         // -----------------------------------------------------
    //         // CURRENT IST DATE
    //         // -----------------------------------------------------
    //         const now = new Date();
    //         const nowIST = toZonedTime(now, timeZone);

    //         const todayYear = nowIST.getFullYear();
    //         const todayMonth = nowIST.getMonth(); // 0-11
    //         const todayDay = nowIST.getDate();

    //         const pad = (n: number) => n.toString().padStart(2, "0");

    //         const paymentList = [
    //             "razorpay",
    //             "wallet",
    //             "wallet + razorpay",
    //             "giftcard + razorpay",
    //             "giftcard + wallet",
    //             "giftcard + wallet + razorpay",
    //         ];

    //         const selectedYear =
    //             typeof dto.year === "number" && !isNaN(dto.year)
    //                 ? dto.year
    //                 : undefined;

    //         // -----------------------------------------------------
    //         // FINANCIAL YEAR RANGE (IST → UTC)
    //         // -----------------------------------------------------
    //         const fyYear = selectedYear ?? todayYear;

    //         const fyStartIST = `${fyYear}-04-01 00:00:00`;
    //         const fyEndIST = `${fyYear + 1}-03-31 23:59:59`;

    //         const fyStartUTC = fromZonedTime(fyStartIST, timeZone);
    //         const fyEndUTC = fromZonedTime(fyEndIST, timeZone);

    //         const dateFilter =
    //             selectedYear !== undefined
    //                 ? {
    //                     date_created: {
    //                         gte: fyStartUTC,
    //                         lte: fyEndUTC,
    //                     },
    //                 }
    //                 : {};

    //         // -----------------------------------------------------
    //         // FETCH ORDERS
    //         // -----------------------------------------------------
    //         const orders = await prisma.order_status.findMany({
    //             where: {
    //                 order: { isDeleted: false },
    //                 ...dateFilter,
    //                 order_status_id: { in: [2, 4] },
    //             },
    //             select: {
    //                 order_id: true,
    //                 total_sales: true,
    //                 payment_method: true,
    //                 order_status_id: true,
    //                 date_created: true,
    //             },
    //         });

    //         // -----------------------------------------------------
    //         // WALLET DATA
    //         // -----------------------------------------------------
    //         const walletDataList = await prisma1.orderWallet.findMany({
    //             where: { order_id: { in: orders.map((o) => o.order_id) } },
    //             select: {
    //                 order_id: true,
    //                 deductFromWallet: true,
    //             },
    //         });

    //         const walletMap = new Map(
    //             walletDataList.map((w) => [w.order_id, w.deductFromWallet || 0])
    //         );

    //         const getOrderEarning = (order: any) => {
    //             const base = parseFloat(order.total_sales ?? "0") || 0;

    //             const hasWallet = paymentList.some((p) =>
    //                 order.payment_method?.includes("wallet")
    //             );

    //             const walletAmt =
    //                 hasWallet && walletMap.has(order.order_id)
    //                     ? walletMap.get(order.order_id)!
    //                     : 0;

    //             return base + walletAmt;
    //         };

    //         // -----------------------------------------------------
    //         // VALID EARNING ORDERS
    //         // -----------------------------------------------------
    //         const filteredOrders = orders.filter(
    //             (order) =>
    //                 order.order_status_id === BigInt(4) ||
    //                 (order.order_status_id === BigInt(2) &&
    //                     paymentList.includes(order.payment_method))
    //         );

    //         // -----------------------------------------------------
    //         // TOTAL EARNINGS
    //         // -----------------------------------------------------
    //         const totalEarnings = filteredOrders.reduce(
    //             (sum, order) => sum + getOrderEarning(order),
    //             0
    //         );

    //         // -----------------------------------------------------
    //         // TODAY RANGE (IST → UTC)
    //         // -----------------------------------------------------
    //         const todayStartIST = `${todayYear}-${pad(todayMonth + 1)}-${pad(todayDay)} 00:00:00`;
    //         const todayEndIST = `${todayYear}-${pad(todayMonth + 1)}-${pad(todayDay)} 23:59:59`;

    //         const todayStartUTC = fromZonedTime(todayStartIST, timeZone);
    //         const todayEndUTC = fromZonedTime(todayEndIST, timeZone);

    //         const todaysOrders = filteredOrders.filter(
    //             (order) =>
    //                 order.date_created >= todayStartUTC &&
    //                 order.date_created <= todayEndUTC
    //         );

    //         const todaysEarnings = todaysOrders.reduce(
    //             (sum, order) => sum + getOrderEarning(order),
    //             0
    //         );

    //         // -----------------------------------------------------
    //         // THIS MONTH RANGE (IST → UTC)
    //         // -----------------------------------------------------
    //         const lastDayOfMonth = new Date(
    //             todayYear,
    //             todayMonth + 1,
    //             0
    //         ).getDate();

    //         const monthStartIST = `${todayYear}-${pad(todayMonth + 1)}-01 00:00:00`;
    //         const monthEndIST = `${todayYear}-${pad(todayMonth + 1)}-${pad(lastDayOfMonth)} 23:59:59`;

    //         const monthStartUTC = fromZonedTime(monthStartIST, timeZone);
    //         const monthEndUTC = fromZonedTime(monthEndIST, timeZone);

    //         const monthlyOrders = filteredOrders.filter(
    //             (order) =>
    //                 order.date_created >= monthStartUTC &&
    //                 order.date_created <= monthEndUTC
    //         );

    //         const monthlyEarnings = monthlyOrders.reduce(
    //             (sum, order) => sum + getOrderEarning(order),
    //             0
    //         );

    //         // -----------------------------------------------------
    //         // FINANCIAL YEAR EARNINGS
    //         // -----------------------------------------------------
    //         const yearlyOrders = filteredOrders.filter(
    //             (order) =>
    //                 order.date_created >= fyStartUTC &&
    //                 order.date_created <= fyEndUTC
    //         );

    //         const fyEarnings = yearlyOrders.reduce(
    //             (sum, order) => sum + getOrderEarning(order),
    //             0
    //         );

    //         const yearlyEarnings = selectedYear !== undefined ? totalEarnings : fyEarnings;

    //         // -----------------------------------------------------
    //         // REFUNDS (FY)
    //         // -----------------------------------------------------
    //         const refundTxns = await prisma.walletTransaction.findMany({
    //             where: {
    //                 transaction_type: "CREDIT",
    //                 platform_order_id: { not: null },
    //             },
    //             select: {
    //                 amount: true,
    //                 platform_order_id: true,
    //                 created_at: true,
    //             },
    //         });

    //         const refundFiltered = refundTxns.filter(
    //             (txn) =>
    //                 /^[0-9]+$/.test(txn.platform_order_id ?? "") &&
    //                 txn.created_at >= fyStartUTC &&
    //                 txn.created_at <= fyEndUTC
    //         );

    //         const refundAmt = refundFiltered.reduce(
    //             (sum, txn) => sum + (txn.amount || 0),
    //             0
    //         );

    //         return service_success({
    //             TotalEarnings: totalEarnings.toFixed(2),
    //             TodaysEarnings: todaysEarnings.toFixed(2),
    //             ThisMonthEarnings: monthlyEarnings.toFixed(2),
    //             ThisYearEarnings: yearlyEarnings.toFixed(2),
    //             CancelledOrderRevenue: refundAmt.toFixed(2),
    //             FinancialYear:
    //                 selectedYear !== undefined
    //                     ? `${selectedYear}-${String(selectedYear + 1).slice(-2)}`
    //                     : "",
    //         });
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }


    async dashboardEarningsService(dto: { year?: number; month?: number }) {
        try {
            const timeZone = process.env.TIMEZONE;

            const prisma1 = prisma.$extends({
                result: {
                    orderWallet: {
                        deductFromWallet: {
                            needs: { amount: true },
                            compute(item) {
                                return item?.amount ? +item.amount : 0;
                            },
                        },
                    },
                },
            });

            // -----------------------------------------------------
            // CURRENT IST DATE
            // -----------------------------------------------------
            const now = new Date();
            const nowIST = toZonedTime(now, timeZone);

            const realYear = nowIST.getFullYear();
            const realMonth = nowIST.getMonth(); // 0-11
            const realDay = nowIST.getDate();

            const pad = (n: number) => n.toString().padStart(2, "0");

            const paymentList = [
                "razorpay",
                "wallet",
                "wallet + razorpay",
                "giftcard + razorpay",
                "giftcard + wallet",
                "giftcard + wallet + razorpay",
            ];

            // -----------------------------------------------------
            // NORMALIZE YEAR INPUT
            // -----------------------------------------------------
            const selectedYear =
                typeof dto.year === "number" && !isNaN(dto.year)
                    ? dto.year
                    : undefined;

            // -----------------------------------------------------
            // CONTEXT YEAR (FY-AWARE TODAY / MONTH)
            // -----------------------------------------------------
            let contextYear: number;

            if (selectedYear !== undefined) {
                // Jan–Mar belong to next calendar year of FY
                contextYear = realMonth < 3
                    ? selectedYear + 1
                    : selectedYear;
            } else {
                contextYear = realYear;
            }

            // -----------------------------------------------------
            // FINANCIAL YEAR RANGE (IST → UTC)
            // -----------------------------------------------------
            const fyYear = selectedYear ?? realYear;

            const fyStartIST = `${fyYear}-04-01 00:00:00`;
            const fyEndIST = `${fyYear + 1}-03-31 23:59:59`;

            const fyStartUTC = fromZonedTime(fyStartIST, timeZone);
            const fyEndUTC = fromZonedTime(fyEndIST, timeZone);

            // -----------------------------------------------------
            // FETCH ALL ORDERS (NO DATE FILTER HERE)
            // -----------------------------------------------------
            const orders = await prisma.order_status.findMany({
                where: {
                    order: { isDeleted: false },
                    order_status_id: { in: [2, 4] },
                },
                select: {
                    order_id: true,
                    total_sales: true,
                    payment_method: true,
                    order_status_id: true,
                    date_created: true,
                },
            });

            // -----------------------------------------------------
            // WALLET DATA
            // -----------------------------------------------------
            const walletDataList = await prisma1.orderWallet.findMany({
                where: { order_id: { in: orders.map(o => o.order_id) } },
                select: {
                    order_id: true,
                    deductFromWallet: true,
                },
            });

            const walletMap = new Map(
                walletDataList.map(w => [w.order_id, w.deductFromWallet || 0])
            );

            const getOrderEarning = (order: any) => {
                const base = parseFloat(order.total_sales ?? "0") || 0;

                const hasWallet = paymentList.some(p =>
                    order.payment_method?.includes("wallet")
                );

                const walletAmt =
                    hasWallet && walletMap.has(order.order_id)
                        ? walletMap.get(order.order_id)!
                        : 0;

                return base + walletAmt;
            };

            // -----------------------------------------------------
            // VALID EARNING ORDERS
            // -----------------------------------------------------
            const validOrders = orders.filter(
                order =>
                    order.order_status_id === BigInt(4) ||
                    (order.order_status_id === BigInt(2) &&
                        paymentList.includes(order.payment_method))
            );

            // -----------------------------------------------------
            // FY ORDERS (USED FOR TOTAL / YEAR)
            // -----------------------------------------------------
            const fyOrders =
                selectedYear !== undefined
                    ? validOrders.filter(
                        o =>
                            o.date_created >= fyStartUTC &&
                            o.date_created <= fyEndUTC
                    )
                    : validOrders;

            // -----------------------------------------------------
            // TOTAL EARNINGS
            // -----------------------------------------------------
            const totalEarnings = fyOrders.reduce(
                (sum, order) => sum + getOrderEarning(order),
                0
            );

            // -----------------------------------------------------
            // TODAY RANGE (INSIDE FY)
            // -----------------------------------------------------
            const todayStartIST = `${contextYear}-${pad(realMonth + 1)}-${pad(realDay)} 00:00:00`;
            const todayEndIST = `${contextYear}-${pad(realMonth + 1)}-${pad(realDay)} 23:59:59`;

            const todayStartUTC = fromZonedTime(todayStartIST, timeZone);
            const todayEndUTC = fromZonedTime(todayEndIST, timeZone);

            const todaysEarnings = validOrders
                .filter(
                    o =>
                        o.date_created >= todayStartUTC &&
                        o.date_created <= todayEndUTC
                )
                .reduce((sum, o) => sum + getOrderEarning(o), 0);

            // -----------------------------------------------------
            // THIS MONTH RANGE (INSIDE FY)
            // -----------------------------------------------------
            const lastDayOfMonth = new Date(
                contextYear,
                realMonth + 1,
                0
            ).getDate();

            const monthStartIST = `${contextYear}-${pad(realMonth + 1)}-01 00:00:00`;
            const monthEndIST = `${contextYear}-${pad(realMonth + 1)}-${pad(lastDayOfMonth)} 23:59:59`;

            const monthStartUTC = fromZonedTime(monthStartIST, timeZone);
            const monthEndUTC = fromZonedTime(monthEndIST, timeZone);

            const monthlyEarnings = validOrders
                .filter(
                    o =>
                        o.date_created >= monthStartUTC &&
                        o.date_created <= monthEndUTC
                )
                .reduce((sum, o) => sum + getOrderEarning(o), 0);

            // -----------------------------------------------------
            // THIS YEAR (FY) EARNINGS
            // -----------------------------------------------------
            const fyEarnings = fyOrders.reduce(
                (sum, order) => sum + getOrderEarning(order),
                0
            );

            // -----------------------------------------------------
            // REFUNDS (FY)
            // -----------------------------------------------------
            const refundTxns = await prisma.walletTransaction.findMany({
                where: {
                    transaction_type: "CREDIT",
                    platform_order_id: { not: null },
                },
                select: {
                    amount: true,
                    platform_order_id: true,
                    created_at: true,
                },
            });

            const refundAmt = refundTxns
                .filter(
                    txn =>
                        /^[0-9]+$/.test(txn.platform_order_id ?? "") &&
                        txn.created_at >= fyStartUTC &&
                        txn.created_at <= fyEndUTC
                )
                .reduce((sum, txn) => sum + (txn.amount || 0), 0);

            return service_success({
                TotalEarnings: totalEarnings.toFixed(2),
                TodaysEarnings: todaysEarnings.toFixed(2),
                ThisMonthEarnings: monthlyEarnings.toFixed(2),
                ThisYearEarnings: fyEarnings.toFixed(2),
                CancelledOrderRevenue: refundAmt.toFixed(2),
                FinancialYear:
                    selectedYear !== undefined
                        ? `${selectedYear}-${String(selectedYear + 1).slice(-2)}`
                        : "",
            });
        } catch (error) {
            return service_error(error);
        }
    }

    // async dashboardEarningsService(dto: { year?: number; month?: number }) {
    //     try {
    //         const timeZone = process.env.TIMEZONE;
    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 orderWallet: {
    //                     deductFromWallet: {
    //                         needs: { amount: true },
    //                         compute(item) {
    //                             return item?.amount ? +item.amount : 0;
    //                         },
    //                     },
    //                 },
    //             },
    //         });

    //         // -----------------------------------------------------
    //         // CURRENT IST DATE
    //         // -----------------------------------------------------
    //         const now = new Date();
    //         const nowIST = toZonedTime(now, timeZone);

    //         const realYear = nowIST.getFullYear();
    //         const realMonth = nowIST.getMonth(); // 0-11
    //         const realDay = nowIST.getDate();

    //         const pad = (n: number) => n.toString().padStart(2, "0");

    //         const paymentList = [
    //             "razorpay",
    //             "wallet",
    //             "wallet + razorpay",
    //             "giftcard + razorpay",
    //             "giftcard + wallet",
    //             "giftcard + wallet + razorpay",
    //         ];

    //         // -----------------------------------------------------
    //         // NORMALIZE YEAR INPUT
    //         // -----------------------------------------------------
    //         const selectedYear =
    //             typeof dto.year === "number" && !isNaN(dto.year)
    //                 ? dto.year
    //                 : undefined;

    //         const contextYear = selectedYear ?? realYear;

    //         // -----------------------------------------------------
    //         // FINANCIAL YEAR RANGE (IST → UTC)
    //         // -----------------------------------------------------
    //         const fyYear = selectedYear ?? realYear;

    //         const fyStartIST = `${fyYear}-04-01 00:00:00`;
    //         const fyEndIST = `${fyYear + 1}-03-31 23:59:59`;

    //         const fyStartUTC = fromZonedTime(fyStartIST, timeZone);
    //         const fyEndUTC = fromZonedTime(fyEndIST, timeZone);

    //         const dateFilter =
    //             selectedYear !== undefined
    //                 ? {
    //                     date_created: {
    //                         gte: fyStartUTC,
    //                         lte: fyEndUTC,
    //                     },
    //                 }
    //                 : {}; // ALL-TIME if no year sent

    //         // -----------------------------------------------------
    //         // FETCH ORDERS
    //         // -----------------------------------------------------
    //         const orders = await prisma.order_status.findMany({
    //             where: {
    //                 order: { isDeleted: false },
    //                 ...dateFilter,
    //                 order_status_id: { in: [2, 4] },
    //             },
    //             select: {
    //                 order_id: true,
    //                 total_sales: true,
    //                 payment_method: true,
    //                 order_status_id: true,
    //                 date_created: true,
    //             },
    //         });

    //         // -----------------------------------------------------
    //         // WALLET DATA
    //         // -----------------------------------------------------
    //         const walletDataList = await prisma1.orderWallet.findMany({
    //             where: { order_id: { in: orders.map((o) => o.order_id) } },
    //             select: {
    //                 order_id: true,
    //                 deductFromWallet: true,
    //             },
    //         });

    //         const walletMap = new Map(
    //             walletDataList.map((w) => [w.order_id, w.deductFromWallet || 0])
    //         );

    //         const getOrderEarning = (order: any) => {
    //             const base = parseFloat(order.total_sales ?? "0") || 0;

    //             const hasWallet = paymentList.some((p) =>
    //                 order.payment_method?.includes("wallet")
    //             );

    //             const walletAmt =
    //                 hasWallet && walletMap.has(order.order_id)
    //                     ? walletMap.get(order.order_id)!
    //                     : 0;

    //             return base + walletAmt;
    //         };

    //         // -----------------------------------------------------
    //         // VALID EARNING ORDERS
    //         // -----------------------------------------------------
    //         const filteredOrders = orders.filter(
    //             (order) =>
    //                 order.order_status_id === BigInt(4) ||
    //                 (order.order_status_id === BigInt(2) &&
    //                     paymentList.includes(order.payment_method))
    //         );

    //         // -----------------------------------------------------
    //         // TOTAL EARNINGS
    //         // -----------------------------------------------------
    //         const totalEarnings = filteredOrders.reduce(
    //             (sum, order) => sum + getOrderEarning(order),
    //             0
    //         );

    //         // -----------------------------------------------------
    //         // TODAY RANGE (IST → UTC)
    //         // -----------------------------------------------------
    //         const todayStartIST = `${contextYear}-${pad(realMonth + 1)}-${pad(realDay)} 00:00:00`;
    //         const todayEndIST = `${contextYear}-${pad(realMonth + 1)}-${pad(realDay)} 23:59:59`;

    //         const todayStartUTC = fromZonedTime(todayStartIST, timeZone);
    //         const todayEndUTC = fromZonedTime(todayEndIST, timeZone);

    //         const todaysEarnings = filteredOrders
    //             .filter(
    //                 (order) =>
    //                     order.date_created >= todayStartUTC &&
    //                     order.date_created <= todayEndUTC
    //             )
    //             .reduce((sum, order) => sum + getOrderEarning(order), 0);

    //         // -----------------------------------------------------
    //         // THIS MONTH RANGE (IST → UTC)
    //         // -----------------------------------------------------
    //         const lastDayOfMonth = new Date(
    //             contextYear,
    //             realMonth + 1,
    //             0
    //         ).getDate();

    //         const monthStartIST = `${contextYear}-${pad(realMonth + 1)}-01 00:00:00`;
    //         const monthEndIST = `${contextYear}-${pad(realMonth + 1)}-${pad(lastDayOfMonth)} 23:59:59`;

    //         const monthStartUTC = fromZonedTime(monthStartIST, timeZone);
    //         const monthEndUTC = fromZonedTime(monthEndIST, timeZone);

    //         const monthlyEarnings = filteredOrders
    //             .filter(
    //                 (order) =>
    //                     order.date_created >= monthStartUTC &&
    //                     order.date_created <= monthEndUTC
    //             )
    //             .reduce((sum, order) => sum + getOrderEarning(order), 0);

    //         // -----------------------------------------------------
    //         // FINANCIAL YEAR EARNINGS
    //         // -----------------------------------------------------
    //         const fyEarnings = filteredOrders
    //             .filter(
    //                 (order) =>
    //                     order.date_created >= fyStartUTC &&
    //                     order.date_created <= fyEndUTC
    //             )
    //             .reduce((sum, order) => sum + getOrderEarning(order), 0);

    //         const yearlyEarnings =
    //             selectedYear !== undefined ? totalEarnings : fyEarnings;

    //         // -----------------------------------------------------
    //         // REFUNDS (FY)
    //         // -----------------------------------------------------
    //         const refundTxns = await prisma.walletTransaction.findMany({
    //             where: {
    //                 transaction_type: "CREDIT",
    //                 platform_order_id: { not: null },
    //             },
    //             select: {
    //                 amount: true,
    //                 platform_order_id: true,
    //                 created_at: true,
    //             },
    //         });

    //         const refundAmt = refundTxns
    //             .filter(
    //                 (txn) =>
    //                     /^[0-9]+$/.test(txn.platform_order_id ?? "") &&
    //                     txn.created_at >= fyStartUTC &&
    //                     txn.created_at <= fyEndUTC
    //             )
    //             .reduce((sum, txn) => sum + (txn.amount || 0), 0);

    //         return service_success({
    //             TotalEarnings: totalEarnings.toFixed(2),
    //             TodaysEarnings: todaysEarnings.toFixed(2),
    //             ThisMonthEarnings: monthlyEarnings.toFixed(2),
    //             ThisYearEarnings: yearlyEarnings.toFixed(2),
    //             CancelledOrderRevenue: refundAmt.toFixed(2),
    //             FinancialYear:
    //                 selectedYear !== undefined
    //                     ? `${selectedYear}-${String(selectedYear + 1).slice(-2)}`
    //                     : "",
    //         });
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async dashboardItemsService(dto: { year?: number; }) {
        try {
            const timeZone = 'Asia/Kolkata';
            const nowIST = toZonedTime(new Date(), timeZone);
            const inputYear = dto.year ?? nowIST.getFullYear();
            const financialYearStart = new Date(inputYear, 3, 1, 0, 0, 0);
            const financialYearEnd = new Date(inputYear + 1, 2, 31, 23, 59, 59);

            const dateFilter = dto.year
                ? {
                    date_created: {
                        gte: financialYearStart,
                        lte: financialYearEnd
                    }
                }
                : {};

            let getPublishStatusId = await getStatusId("Published");
            const totalPulishProducts = await prisma.product.count({
                where: {
                    ...dateFilter,
                    status_id: getPublishStatusId?.id,
                }
            });

            const totalCategories = await prisma.productCategory.count({
                where: {
                    status_id: getPublishStatusId?.id,
                }
            });

            const brand = await prisma.productAttribute.findFirst({
                where: {
                    slug: "brand",
                }
            })

            const totalBrands = await prisma.productAttributeTerm.count({
                where: {
                    product_attribute_id: brand?.id,
                    status_id: getPublishStatusId?.id,
                },
            });

            const totalUsers = await prisma.user.count({
                where: {
                    ...dateFilter,
                    role_id: 1
                },
            });

            return service_success({
                TotalPulishProducts: totalPulishProducts, TotalCategories: totalCategories,
                TotalBrands: totalBrands, TotalUsers: totalUsers
            })
        } catch (error) {
            return service_error(error)
        }
    }

    // async dashboardEarningReportsService(dto: GraphDto) {
    //     try {
    //         const timeZone = 'Asia/Kolkata';
    //         const nowIST = toZonedTime(new Date(), timeZone);

    //         const startDate = dto.startDate ? startOfDay(toZonedTime(new Date(dto.startDate), timeZone)) : startOfMonth(nowIST);
    //         const endDate = dto.endDate ? endOfDay(toZonedTime(new Date(dto.endDate), timeZone)) : endOfMonth(nowIST);

    //         const paymentList = [
    //             "razorpay",
    //             "wallet",
    //             "wallet + razorpay",
    //             "giftcard + razorpay",
    //             "giftcard + wallet",
    //             "giftcard + wallet + razorpay",
    //         ];

    //         const completedOrders = await prisma.order_status.findMany({
    //             where: {
    //                 order_status_id: { in: [2, 4] },
    //                 date_created: { gte: startDate, lte: endDate },
    //             },
    //             select: {
    //                 order_id: true,
    //                 total_sales: true,
    //                 payment_method: true,
    //                 order_status_id: true,
    //                 date_created: true,
    //             },
    //         });

    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 orderWallet: {
    //                     deductFromWallet: {
    //                         needs: { amount: true },
    //                         compute(item) {
    //                             return item?.amount ? +item?.amount : 0;
    //                         },
    //                     },
    //                 },
    //             },
    //         });

    //         const walletDataList = await prisma1.orderWallet.findMany({
    //             where: {
    //                 order_id: { in: completedOrders.map((o) => o.order_id) },
    //             },
    //             select: {
    //                 order_id: true,
    //                 deductFromWallet: true,
    //             },
    //         });

    //         const walletMap = new Map(
    //             walletDataList.map((w) => [w.order_id, w.deductFromWallet || 0])
    //         );

    //         const filteredOrders = completedOrders.filter(
    //             (order) =>
    //                 order.order_status_id === BigInt(4) ||
    //                 (order.order_status_id === BigInt(2) &&
    //                     paymentList.includes(order.payment_method))
    //         );

    //         const earningsMap: Record<string, number> = {};
    //         const ordersCountMap: Record<string, number> = {};

    //         for (const order of filteredOrders) {
    //             const dateKey = format(order.date_created, "yyyy-MM-dd");
    //             const totalSales = parseFloat(order.total_sales || "0") || 0;

    //             const walletAmt =
    //                 paymentList.some((p) =>
    //                     order.payment_method.toLowerCase().includes("wallet")
    //                 )
    //                     ? walletMap.get(order.order_id) || 0
    //                     : 0;

    //             const finalSales = totalSales + walletAmt;

    //             earningsMap[dateKey] = (earningsMap[dateKey] || 0) + finalSales;
    //             ordersCountMap[dateKey] = (ordersCountMap[dateKey] || 0) + 1;
    //         }

    //         const totalDays = differenceInDays(endDate, startDate) + 1;
    //         const graph = [];

    //         for (let i = 0; i < totalDays; i++) {
    //             const date = addDays(startDate, i);
    //             const dateKey = format(date, "yyyy-MM-dd");

    //             graph.push({
    //                 date: dateKey,
    //                 earnings: parseFloat((earningsMap[dateKey] || 0).toFixed(2)),
    //                 orderCount: ordersCountMap[dateKey] || 0,
    //             });
    //         }

    //         return service_success({ graph });
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async dashboardEarningReportsService(dto: GraphDto) {
        try {
            const timeZone = process.env.TIMEZONE;

            // Convert input dates → IST → UTC
            const inputStartIST = dto.startDate
                ? toZonedTime(new Date(dto.startDate), timeZone)
                : toZonedTime(new Date(), timeZone);

            const inputEndIST = dto.endDate
                ? toZonedTime(new Date(dto.endDate), timeZone)
                : toZonedTime(new Date(), timeZone);

            // Proper IST day boundaries
            const dayStartIST = startOfDay(inputStartIST);
            const dayEndIST = endOfDay(inputEndIST);

            // Convert IST boundaries to UTC for DB
            const dayStartUTC = fromZonedTime(dayStartIST, timeZone);
            const dayEndUTC = fromZonedTime(dayEndIST, timeZone);

            const paymentList = [
                "razorpay",
                "wallet",
                "wallet + razorpay",
                "giftcard + razorpay",
                "giftcard + wallet",
                "giftcard + wallet + razorpay",
            ];

            // Fetch orders using UTC boundaries
            const completedOrders = await prisma.order_status.findMany({
                where: {
                    order_status_id: { in: [2, 4] },
                    date_created: { gte: dayStartUTC, lte: dayEndUTC },
                },
                select: {
                    order_id: true,
                    total_sales: true,
                    payment_method: true,
                    order_status_id: true,
                    date_created: true,
                },
            });

            const prisma1 = prisma.$extends({
                result: {
                    orderWallet: {
                        deductFromWallet: {
                            needs: { amount: true },
                            compute(item) {
                                return item?.amount ? +item?.amount : 0;
                            },
                        },
                    },
                },
            });

            const walletDataList = await prisma1.orderWallet.findMany({
                where: {
                    order_id: { in: completedOrders.map((o) => o.order_id) },
                },
                select: {
                    order_id: true,
                    deductFromWallet: true,
                },
            });

            const walletMap = new Map(
                walletDataList.map((w) => [w.order_id, w.deductFromWallet || 0])
            );

            // Filter completed orders with payment method logic
            const filteredOrders = completedOrders.filter(
                (order) =>
                    order.order_status_id === BigInt(4) ||
                    (order.order_status_id === BigInt(2) &&
                        paymentList.includes(order.payment_method))
            );

            const earningsMap: Record<string, number> = {};
            const ordersCountMap: Record<string, number> = {};

            for (const order of filteredOrders) {
                const dateKey = format(
                    toZonedTime(order.date_created, timeZone),
                    "yyyy-MM-dd"
                );

                const totalSales = parseFloat(order.total_sales || "0") || 0;
                // const walletAmt = walletMap.get(order.order_id) || 0;
                const walletAmt =
                    paymentList.some((p) =>
                        order.payment_method.toLowerCase().includes("wallet")
                    )
                        ? walletMap.get(order.order_id) || 0
                        : 0;

                const finalSales = totalSales + walletAmt;

                earningsMap[dateKey] = (earningsMap[dateKey] || 0) + finalSales;
                ordersCountMap[dateKey] =
                    (ordersCountMap[dateKey] || 0) + 1;
            }

            const totalDays = differenceInDays(dayEndIST, dayStartIST) + 1;
            const graph = [];

            for (let i = 0; i < totalDays; i++) {
                const date = addDays(dayStartIST, i);
                const key = format(date, "yyyy-MM-dd");

                graph.push({
                    date: key,
                    earnings: parseFloat((earningsMap[key] || 0).toFixed(2)),
                    orderCount: ordersCountMap[key] || 0,
                });
            }

            return service_success({ graph });
        } catch (error) {
            return service_error(error);
        }
    }

    async dashboardTopItemsService(dto: PaginationDto) {
        try {
            const { page, rowsPerPage, startDate, endDate } = dto;
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                            },
                        },
                    },
                },
            });
            const paymentList = [
                "razorpay",
                "wallet",
                "wallet + razorpay",
                "giftcard + razorpay",
                "giftcard + wallet",
                "giftcard + wallet + razorpay",
            ];
            const dateFilter: any = {};
            if (startDate && endDate) {
                dateFilter.date_created = {
                    gte: new Date(startDate),
                    lte: endOfDay(new Date(endDate)),
                };
            } else if (startDate) {
                dateFilter.date_created = { gte: new Date(startDate) };
            } else if (endDate) {
                dateFilter.date_created = { lte: endOfDay(new Date(endDate)) };
            }

            const deliveredOrders = await prisma.order_status.findMany({
                where: {
                    order_status_id: { in: [2, 4] },
                    ...dateFilter,
                },
                select: { order_id: true, total_sales: true, payment_method: true, order_status_id: true, date_created: true },
            });

            const filteredOrders = deliveredOrders.filter(order =>
                order.order_status_id === BigInt(4) ||
                (order.order_status_id === BigInt(2) && paymentList.includes(order.payment_method))
            );

            const deliveredOrderIds = filteredOrders.map(o => o.order_id);

            if (deliveredOrderIds.length === 0) {
                return service_success({ topItems: [], totalCount: 0 });
            }

            const orderProductLookups = await prisma.order_product_lookup.findMany({
                where: {
                    order_item: {
                        order_id: { in: deliveredOrderIds },
                    },
                    product_id: { not: null },
                },
                select: {
                    product_id: true,
                    variation_id: true,
                    p_qty: true,
                    p_net_revenue: true,
                },
            });

            const productQtyMap = new Map<string, number>();
            const productRevenueMap = new Map<string, number>();

            for (const item of orderProductLookups) {
                const key = `${item.product_id}-${item.variation_id ?? "null"}`;
                const qty = item.p_qty;
                const revenue = Number(item.p_net_revenue || 0) * qty;

                productQtyMap.set(key, (productQtyMap.get(key) || 0) + qty);
                productRevenueMap.set(key, (productRevenueMap.get(key) || 0) + revenue);
            }


            const sortedByRevenue = Array.from(productRevenueMap.entries()).sort((a, b) => b[1] - a[1]);
            const totalCount = sortedByRevenue.length;

            const startIndex = (page - 1) * rowsPerPage;
            const paginated = sortedByRevenue.slice(startIndex, startIndex + rowsPerPage);

            const normalProductIds = [];
            const variantIds = [];

            for (const [key] of paginated) {
                const [productId, variationId] = key.split("-");
                if (variationId === "null") normalProductIds.push(BigInt(productId));
                else variantIds.push(BigInt(variationId));
            }


            const [products, variations] = await Promise.all([
                prisma1.product.findMany({
                    where: { id: { in: normalProductIds } },
                    select: {
                        id: true,
                        name: true,
                        itemCode: true,
                        price: true,
                        sale_price: true,
                        discount_amount: true,
                        stock_quantity: true,
                        images: { select: { src: true, main_image: true } },
                        slug: true,
                    },
                }),
                prisma.productVariation.findMany({
                    where: { id: { in: variantIds } },
                    select: {
                        id: true,
                        product_id: true,
                        itemCode: true,
                        price: true,
                        sale_price: true,
                        stock_quantity: true,
                        discount_amount: true,
                        product: {
                            select: {
                                name: true,
                                slug: true,
                                images: { select: { src: true, main_image: true } },
                            },
                        },
                    },
                }),
            ]);


            const productMap = new Map(products.map(p => [`${p.id}-null`, p]));
            const variationMap = new Map(variations.map(v => [`${v.product_id}-${v.id}`, v]));


            const topItems = paginated.map(([key, totalRevenue]) => {
                const productData = productMap.get(key);
                const variationData = variationMap.get(key);
                const totalQty = productQtyMap.get(key) || 0;

                const mainImage = variationData
                    ? variationData.product.images.find(img => img.main_image) || variationData.product.images[0]
                    : productData?.images.find(img => img.main_image) || productData?.images[0];

                return {
                    productId: variationData ? variationData.product_id : productData?.id,
                    variationId: variationData?.id ?? null,
                    productName: variationData
                        ? `${variationData.product.name}`
                        : productData?.name ?? "Unknown Product",
                    itemCode: variationData?.itemCode ?? productData?.itemCode ?? null,
                    price: variationData?.price ?? productData?.price ?? null,
                    sale_price: variationData?.sale_price ?? productData?.sale_price ?? null,
                    discount_amount: variationData?.discount_amount ?? productData?.discount_amount ?? null,
                    stock_quantity: variationData?.stock_quantity ?? productData?.stock_quantity ?? null,
                    image: mainImage ? mainImage.src : null,
                    totalQty,
                    totalRevenue: Math.round(totalRevenue * 100) / 100,
                    slug: variationData?.product.slug ?? productData?.slug ?? null,
                };
            });

            return service_success({
                topItems,
                totalCount,
            });

        } catch (error) {
            return service_error(error);
        }
    }

    async dashboardTopBrandsService(dto: PaginationDto) {
        try {
            const { page, rowsPerPage, startDate, endDate } = dto;

            const prisma1 = prisma.$extends({
                result: {
                    productTermImage: {
                        image: {
                            needs: { image: true },
                            compute(image) {
                                if (image.image) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.TERM_IMAGE_PATH}/${image.image}`;
                                }
                            },
                        },
                    },
                    productAttributeTerm: {
                        label: {
                            needs: { id: true, name: true },
                            compute(pro) {
                                return `#${pro.id} ${pro.name}`;
                            },
                        },
                    },
                },
            });
            const paymentList = [
                "razorpay",
                "wallet",
                "wallet + razorpay",
                "giftcard + razorpay",
                "giftcard + wallet",
                "giftcard + wallet + razorpay",
            ];
            const dateFilter: any = {};
            if (startDate && endDate) {
                dateFilter.date_created = {
                    gte: new Date(startDate),
                    lte: endOfDay(new Date(endDate)),
                };
            } else if (startDate) {
                dateFilter.date_created = { gte: new Date(startDate) };
            } else if (endDate) {
                dateFilter.date_created = { lte: endOfDay(new Date(endDate)) };
            }

            const deliveredOrders = await prisma.order_status.findMany({
                where: {
                    order_status_id: { in: [2, 4] },
                    ...dateFilter,
                },
                select: { order_id: true, total_sales: true, payment_method: true, order_status_id: true, date_created: true },
            });

            const filteredOrders = deliveredOrders.filter(order =>
                order.order_status_id === BigInt(4) ||
                (order.order_status_id === BigInt(2) && paymentList.includes(order.payment_method))
            );
            const deliveredOrderIds = filteredOrders.map(o => o.order_id);

            if (deliveredOrderIds.length === 0) {
                return service_success({
                    topBrands: [],
                    totalCount: 0,
                });
            }

            const lookups = await prisma.order_product_lookup.findMany({
                where: {
                    order_item: {
                        order_id: { in: deliveredOrderIds },
                    },
                    product_id: { not: null },
                },
                select: {
                    product_id: true,
                    p_qty: true,
                    p_net_revenue: true,
                },
            });

            const productQtyMap = new Map<bigint, number>();
            const productRevenueMap = new Map<bigint, number>();

            for (const lw of lookups) {
                const pid = lw.product_id!;
                const qty = lw.p_qty;
                const revenue = Number(lw.p_net_revenue) || 0;
                const lineRevenue = revenue * qty;

                productQtyMap.set(pid, (productQtyMap.get(pid) || 0) + qty);
                productRevenueMap.set(pid, (productRevenueMap.get(pid) || 0) + lineRevenue);
            }

            const productIds = Array.from(productQtyMap.keys());
            const productTerms = await prisma.productToProductTerm.findMany({
                where: {
                    product_id: { in: productIds },
                    term: {
                        product_attribute: { slug: 'brand' },
                    },
                },
                select: {
                    product_id: true,
                    term_id: true,
                    term: {
                        select: { id: true, name: true },
                    },
                },
            });

            const brandQtyMap = new Map<number, number>();
            const brandRevenueMap = new Map<number, number>();
            const productToBrandTerm = new Map<bigint, number>();

            for (const pt of productTerms) {
                productToBrandTerm.set(pt.product_id, Number(pt.term_id));
            }

            for (const [pid, qty] of productQtyMap.entries()) {
                const termId = productToBrandTerm.get(pid);
                if (termId != null) {
                    brandQtyMap.set(termId, (brandQtyMap.get(termId) || 0) + qty);

                    const productRevenue = productRevenueMap.get(pid) || 0;
                    brandRevenueMap.set(termId, (brandRevenueMap.get(termId) || 0) + productRevenue);
                }
            }

            const sortedByRevenue = Array.from(brandRevenueMap.entries()).sort((a, b) => b[1] - a[1]);
            const totalCount = sortedByRevenue.length;

            const startIndex = (page - 1) * rowsPerPage;
            const paginatedBrands = sortedByRevenue.slice(startIndex, startIndex + rowsPerPage);
            const paginatedTermIds = paginatedBrands.map(([termId]) => termId);

            const topTerms = await prisma1.productAttributeTerm.findMany({
                where: {
                    id: { in: paginatedTermIds },
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    productTermImage: true,
                },
            });

            const termMap = new Map(topTerms.map(t => [t.id, { name: t.name, slug: t.slug }]));
            const termImageMap = new Map(topTerms.map(t => [t.id, t.productTermImage?.image ?? null]));

            const topBrands = paginatedBrands.map(([termId, revenue]) => {
                const brand = termMap.get(BigInt(termId));
                const totalQty = brandQtyMap.get(termId) || 0;

                return {
                    id: termId,
                    name: brand?.name ?? 'Unknown Brand',
                    slug: brand?.slug ?? '',
                    image: termImageMap.get(BigInt(termId)) ?? null,
                    totalOrdQty: totalQty,
                    totalRevenue: Math.round(revenue * 100) / 100,
                };
            });

            return service_success({
                topBrands,
                totalCount
            });

        } catch (error) {
            return service_error(error);
        }
    }

    async dashboardTopCategoriesService(dto: PaginationDto) {
        try {
            const { page, rowsPerPage, startDate, endDate } = dto;
            const prisma1 = prisma.$extends({
                result: {
                    productCategory: {
                        image: {
                            needs: { image: true },
                            compute(image) {
                                if (image.image) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}/${image.image}`;
                                }
                            },
                        },
                    },
                },
            });

            const paymentList = [
                "razorpay",
                "wallet",
                "wallet + razorpay",
                "giftcard + razorpay",
                "giftcard + wallet",
                "giftcard + wallet + razorpay",
            ];
            const dateFilter: any = {};
            if (startDate && endDate) {
                dateFilter.date_created = {
                    gte: new Date(startDate),
                    lte: endOfDay(new Date(endDate)),
                };
            } else if (startDate) {
                dateFilter.date_created = { gte: new Date(startDate) };
            } else if (endDate) {
                dateFilter.date_created = { lte: endOfDay(new Date(endDate)) };
            }
            const deliveredOrders = await prisma.order_status.findMany({
                where: {
                    order_status_id: { in: [2, 4] },
                    ...dateFilter,
                },
                select: { order_id: true, total_sales: true, payment_method: true, order_status_id: true, date_created: true },
            });

            const filteredOrders = deliveredOrders.filter(order =>
                order.order_status_id === BigInt(4) ||
                (order.order_status_id === BigInt(2) && paymentList.includes(order.payment_method))
            );
            const deliveredOrderIds = filteredOrders.map(o => o.order_id);


            if (deliveredOrderIds.length === 0) {
                return service_success({
                    topCategories: [],
                    totalCount: 0
                });
            }
            const orderProductLookups = await prisma.order_product_lookup.findMany({
                where: {
                    order_item: {
                        order_id: { in: deliveredOrderIds },
                    },
                    product_id: { not: null },
                },
                select: {
                    product_id: true,
                    p_qty: true,
                    p_net_revenue: true,
                },
            });

            const productIds = [...new Set(orderProductLookups.map(opl => opl.product_id!))];

            const productCategories = await prisma.product.findMany({
                where: {
                    id: { in: productIds },
                },
                select: {
                    id: true,
                    categories: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        },
                    },
                },
            });

            const productToCategoriesMap = new Map<bigint, Array<{ id: bigint; name: string; slug: string }>>();
            productCategories.forEach(product => {
                productToCategoriesMap.set(product.id, product.categories);
            });

            const categoryQuantityMap = new Map<bigint, number>();
            const categoryRevenueMap = new Map<bigint, number>();
            for (const opl of orderProductLookups) {
                const productId = opl.product_id!;
                const qty = opl.p_qty;
                const revenue = Number(opl.p_net_revenue) || 0;

                const categories = productToCategoriesMap.get(productId) || [];
                categories.forEach(cat => {
                    categoryQuantityMap.set(cat.id, (categoryQuantityMap.get(cat.id) || 0) + qty);
                    categoryRevenueMap.set(cat.id, (categoryRevenueMap.get(cat.id) || 0) + revenue);
                });
            }

            const sortedByRevenue = Array.from(categoryRevenueMap.entries()).sort((a, b) => b[1] - a[1]);
            const totalCount = sortedByRevenue.length;

            const startIndex = (page - 1) * rowsPerPage;
            const paginatedCategories = sortedByRevenue.slice(startIndex, startIndex + rowsPerPage);
            const paginatedCategoryIds = paginatedCategories.map(([catId]) => catId);

            const categoryDetails = await prisma1.productCategory.findMany({
                where: { id: { in: paginatedCategoryIds } },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    image: true,
                    description: true,
                },
            });

            const topCategories = paginatedCategories.map(([catId, revenue]) => {
                const cat = categoryDetails.find(c => c.id === catId);
                const qty = categoryQuantityMap.get(catId) || 0;

                return {
                    id: catId,
                    name: cat?.name ?? 'Unknown Category',
                    slug: cat?.slug ?? '',
                    image: cat?.image ?? '',
                    description: cat?.description ?? '',
                    totalOrdQty: qty,
                    totalRevenue: Math.round(revenue * 100) / 100,
                };
            });
            topCategories.sort((a, b) => b.totalRevenue - a.totalRevenue);

            return service_success({
                topCategories,
                totalCount,
            });
        } catch (error) {
            return service_error(error);
        }
    }
}
export default new DashboardService;