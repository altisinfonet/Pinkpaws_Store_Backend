
import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { couponType } from "../type/coupon.type";
import { CouponDto } from "../Dto/Coupon/create-coupon.dto";
import { PaginationDto } from "../Dto/GiftCard/pagination.dto";
import { endOfDay } from "date-fns";

class CouponService {
    constructor() { }

    async createCouponService(payload: Prisma.couponCreateManyInput) {
        try {
            const res = await prisma.coupon.create({
                data: {
                    code: payload?.code,
                    descriptions: payload?.descriptions
                }
            });
            await prisma.adminLog.create({
                data: {
                    note: `Coupon code created by admin. Address: #(${payload?.code})`,
                    field: "coupon",
                    status: "created"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async createGeneralCouponService(payload: { type: couponType, amount: string, cashback_to_wallet: boolean, ex_date: Date, ex_date_gmt: Date }) {
        try {
            payload.ex_date ? payload.ex_date = new Date(payload.ex_date) : new Date();
            payload.ex_date_gmt ? payload.ex_date_gmt = new Date(payload.ex_date_gmt) : new Date();

            const res = await prisma.general.create({
                data: {
                    type: payload?.type,
                    amount: payload?.amount,
                    cashback_to_wallet: payload?.cashback_to_wallet,
                    ex_date: payload?.ex_date,
                    ex_date_gmt: payload?.ex_date_gmt
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async createUserLimitService(payload: { per_coupon: number, per_user: number }) {
        try {
            const res = await prisma.usageLimit.create({
                data: {
                    per_coupon: payload?.per_coupon,
                    per_user: payload?.per_user
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async createUserRestictionService(payload: {
        usageRestictions: {
            min_spend: string,
            max_spend: string,
            individual: boolean,
            sale_items: boolean,
        }
    }) {
        try {
            console.log('payload for user restiction::', payload);

            const res = await prisma.usageRestrictions.create({
                data: {
                    min_spend: +(payload?.usageRestictions?.min_spend),
                    max_spend: +(payload?.usageRestictions?.max_spend),
                    individual: payload?.usageRestictions?.individual,
                    sale_items: payload?.usageRestictions?.sale_items,
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }

    }

    async createUsageRestrictionsDataItem(payload: {
        restrictionWithProducts: [],
        restrictionWithOutProducts: [],
        restrictionWithCategoies: [],
        restrictionWithOutCategoies: [],
        restrictionId: number
    }) {
        try {
            let res1: any = null;
            let res2: any = null;
            let res3: any = null;
            let res4: any = null;

            if (payload?.restrictionWithProducts?.length) {
                const withProducts = payload?.restrictionWithProducts.map((id) => {
                    return {
                        res_id: payload?.restrictionId,
                        product_id: id
                    }
                });

                res1 = await prisma.restrictionWithProducts.createMany({
                    data: withProducts
                });
            }

            if (payload?.restrictionWithOutProducts?.length) {
                const withOutProducts = payload?.restrictionWithOutProducts.map((id) => {
                    return {
                        res_id: payload?.restrictionId,
                        product_id: id
                    }
                });

                res2 = await prisma.restrictionWithOutProducts.createMany({
                    data: withOutProducts
                });
            }

            if (payload?.restrictionWithCategoies?.length) {
                const withCategoies = payload?.restrictionWithCategoies.map((id) => {
                    return {
                        res_id: payload?.restrictionId,
                        category_id: id
                    }
                });

                res3 = await prisma.restrictionWithCategoies.createMany({
                    data: withCategoies
                });
            }

            if (payload?.restrictionWithOutCategoies?.length) {
                const withOutProductsCategoies = payload?.restrictionWithOutCategoies.map((id) => {
                    return {
                        res_id: payload?.restrictionId,
                        category_id: id
                    }
                });

                res4 = await prisma.restrictionWithOutCategoies.createMany({
                    data: withOutProductsCategoies
                });
            }

            return service_success({ res1, res2, res3, res4 });
        } catch (error) {
            return service_error(error);
        }

    }

    async createCouponMetaData(payload: {
        couponId: number,
        generalId: number,
        usageResId: number,
        usageLimitId: number
    }) {
        try {
            let data: Prisma.couponMetaDataUncheckedCreateInput = {
                coupon_id: payload?.couponId,
                general_id: payload?.generalId,
            }

            if (payload?.usageLimitId) {
                data.usage_limit_id = payload?.usageLimitId
            }

            if (payload?.usageResId) {
                data.usage_res_id = payload?.usageResId
            }

            const res = await prisma.couponMetaData.create({
                data: data
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateCouponService(payload: { coupon_id: string, descriptions: string }) {
        try {
            const res = await prisma.coupon.update({
                where: {
                    id: +(payload?.coupon_id)
                },
                data: {
                    descriptions: payload?.descriptions
                }
            });
            const coupon = await prisma.coupon.findFirst({
                where: {
                    id: +(payload?.coupon_id)
                }
            });
            await prisma.adminLog.create({
                data: {
                    note: `Coupon code updated by admin. Address: #(${coupon?.code})`,
                    field: "coupon",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    async updateGeneralCouponService(payload: { type: couponType, amount: string, cashback_to_wallet: boolean, ex_date: Date, ex_date_gmt: Date, general_id: number }) {
        try {
            payload.ex_date ? payload.ex_date = new Date(payload.ex_date) : new Date();
            payload.ex_date_gmt ? payload.ex_date_gmt = new Date(payload.ex_date_gmt) : new Date();

            const res = await prisma.general.update({
                where: {
                    id: payload?.general_id
                },
                data: {
                    type: payload?.type,
                    amount: payload?.amount,
                    cashback_to_wallet: payload?.cashback_to_wallet,
                    ex_date: payload?.ex_date,
                    ex_date_gmt: payload?.ex_date_gmt
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateUsageLimitService(payload: { per_coupon: number, per_user: number, usageLimit_id: number }) {
        try {
            const res = await prisma.usageLimit.update({
                where: {
                    id: payload?.usageLimit_id
                },
                data: {
                    per_coupon: payload?.per_coupon,
                    per_user: payload?.per_user
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateUsageRestictionService(payload: {
        usageRestictions: {
            min_spend: string,
            max_spend: string,
            individual: boolean,
            sale_items: boolean,
            usageRestrictions_id: number
        }
    }) {
        try {
            const res = await prisma.usageRestrictions.update({
                where: {
                    id: payload?.usageRestictions?.usageRestrictions_id
                },
                data: {
                    min_spend: +(payload?.usageRestictions?.min_spend),
                    max_spend: +(payload?.usageRestictions?.max_spend),
                    individual: payload?.usageRestictions?.individual,
                    sale_items: payload?.usageRestictions?.sale_items,
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }

    }

    async updateUsageRestrictionsDataItem(payload: {
        restrictionWithProducts: [],
        restrictionWithOutProducts: [],
        restrictionWithCategoies: [],
        restrictionWithOutCategoies: [],
        restrictionId: number
    }) {
        try {
            payload.restrictionWithProducts = payload.restrictionWithProducts || [];
            payload.restrictionWithOutProducts = payload.restrictionWithOutProducts || [];
            payload.restrictionWithCategoies = payload.restrictionWithCategoies || [];
            payload.restrictionWithOutCategoies = payload.restrictionWithOutCategoies || [];

            const deleteRestrictionWithProducts = await prisma.restrictionWithProducts.deleteMany({
                where: {
                    res_id: payload?.restrictionId
                }
            });

            console.log('del: ', deleteRestrictionWithProducts);

            if (deleteRestrictionWithProducts) {
                const withProducts = payload?.restrictionWithProducts.map((id) => {
                    return {
                        res_id: payload?.restrictionId,
                        product_id: id
                    }
                });

                const res1 = await prisma.restrictionWithProducts.createMany({
                    data: withProducts
                });
            }


            const deleteRestrictionWithOutProducts = await prisma.restrictionWithOutProducts.deleteMany({
                where: {
                    res_id: payload?.restrictionId
                }
            });

            if (deleteRestrictionWithOutProducts) {
                const withOutProducts = payload?.restrictionWithOutProducts.map((id) => {
                    return {
                        res_id: payload?.restrictionId,
                        product_id: id
                    }
                });

                const res2 = await prisma.restrictionWithOutProducts.createMany({
                    data: withOutProducts
                });
            }


            const deleteRestrictionWithCategoies = await prisma.restrictionWithCategoies.deleteMany({
                where: {
                    res_id: payload?.restrictionId
                }
            });

            if (deleteRestrictionWithCategoies) {
                const withCategoies = payload?.restrictionWithCategoies.map((id) => {
                    return {
                        res_id: payload?.restrictionId,
                        category_id: id
                    }
                });

                const res3 = await prisma.restrictionWithCategoies.createMany({
                    data: withCategoies
                });
            }


            const deleteRestrictionWithOutCategoies = await prisma.restrictionWithOutCategoies.deleteMany({
                where: {
                    res_id: payload?.restrictionId
                }
            });

            if (deleteRestrictionWithOutCategoies) {
                const withOutCategoies = payload?.restrictionWithOutCategoies.map((id) => {
                    return {
                        res_id: payload?.restrictionId,
                        category_id: id
                    }
                });

                const res4 = await prisma.restrictionWithOutCategoies.createMany({
                    data: withOutCategoies
                });
            }
            return service_success("");
        } catch (error) {
            return service_error(error);
        }

    }

    async deleteCouponService(coupon_id: number[]) {
        try {
            if (coupon_id && coupon_id?.length) {
                for (let c = 0; c < coupon_id?.length; c++) {

                    const coupon = await prisma.coupon.findFirst({
                        where: {
                            id: +coupon_id[c]
                        }
                    });
                    await prisma.adminLog.create({
                        data: {
                            note: `Coupon code deleted by admin. Address: #(${coupon?.code})`,
                            field: "coupon",
                            status: "deleted"
                        }
                    })

                    const couponData = await prisma.coupon.findFirst({
                        where: {
                            id: +coupon_id[c]
                        },
                        select: {
                            couponMetaData: {
                                select: {
                                    id: true,
                                    coupon_id: true,
                                    general_id: true,
                                    usage_limit_id: true,
                                    usage_res_id: true
                                }
                            }
                        }
                    });

                    if (couponData && couponData?.couponMetaData) {
                        const deleteCoupon = await prisma.coupon.delete({
                            where: {
                                id: couponData?.couponMetaData?.coupon_id
                            }
                        });

                        const deleteGeneral = await prisma.general.delete({
                            where: {
                                id: couponData?.couponMetaData?.general_id
                            }
                        });

                        if (couponData?.couponMetaData?.usage_limit_id) {
                            const deleteUsageLimit = await prisma.usageLimit.delete({
                                where: {
                                    id: couponData?.couponMetaData?.usage_limit_id
                                }
                            });
                        }

                        if (couponData?.couponMetaData?.usage_res_id) {
                            const deleteGeneral = await prisma.usageRestrictions.delete({
                                where: {
                                    id: couponData?.couponMetaData?.usage_res_id
                                }
                            });
                        }

                    }

                }

            }
            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }

    async getCouponService(payload: { page?: number, rowsPerPage?: number, id?: number, search: string }) {
        console.log('->>> ', payload)
        try {
            let res;
            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    code: {
                        search: searchWord
                    },
                    descriptions: {
                        search: searchWord
                    }
                })
            }

            if (!payload?.id && payload?.page && payload?.rowsPerPage) {
                res = await prisma.coupon.findMany({
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        AND: conditions
                    },
                    include: {
                        couponMetaData: {
                            include: {
                                general: true,
                                usageLimit: true,
                                usageRestictions: true
                            }
                        },
                        userUsageCoupon: true
                    }
                });
            } else if (payload?.id) {
                res = await prisma.coupon.findFirst({
                    where: {
                        id: payload?.id
                    },
                    include: {
                        couponMetaData: {
                            include: {
                                general: true,
                                usageLimit: true,
                                usageRestictions: true
                            }
                        },
                        userUsageCoupon: true
                    }
                });
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getCouponByIdService(testimonail_id: number) {
        try {
            const res = await prisma.testimonial.findFirst({
                where: {
                    id: +(testimonail_id)
                },
                select: {
                    id: true,
                    description: true,
                    rating: true,
                    customer_id: true,
                    title: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    //client
    async getCouponsService(payload: { page: number, rowsPerPage: number }) {
        // try {
        //     const res = await prisma.testimonial.findMany({
        //         skip: (payload?.page - 1) * payload?.rowsPerPage,
        //         take: payload?.rowsPerPage,
        //         select: {
        //             id: true,
        //             description: true,
        //             rating: true,
        //             customer: {
        //                 select: {
        //                     first_name: true,
        //                     last_name: true
        //                 }
        //             },
        //             title: true,
        //         }
        //     });
        //     return service_success(res);
        // } catch (error) {
        //     return service_error(error);
        // }
    }

    async couponVerifyService(payload: { coupon_code: string, userId: number }) {
        try {
            const res = await prisma.cart.findMany({
                where: {
                    customer_id: payload?.userId
                },
                orderBy: {
                    id: "asc"
                },
                select: {
                    id: true,
                    quantity: true,
                    product: {
                        select: {
                            name: true,
                            price: true,
                            categories: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            }
                        },
                    },
                    variation: {
                        select: {
                            id: true,
                            weight: true
                        }
                    }
                }
            });

            let productPriceTotal = 0;
            let productIds: any = [];
            let catIds: any = [];
            let count: number = 0;

            res.map((item) => {
                let price = +(item?.product?.price) * +(item?.quantity);
                productPriceTotal += price

                productIds.push(item?.id);
                item?.product?.categories.map((cat) => {
                    catIds.push(cat.id);
                })

            });

            const restrictions = await prisma.couponMetaData.findMany({
                select: {
                    id: true,
                    usageRestictions: {
                        select: {
                            min_spend: true,
                            max_spend: true,
                            restictionWithProducts: true,
                            restictionWithOutProducts: true,
                            restictionWithCategoies: true,
                            restictionWithOutCategoies: true
                        }
                    }
                }
            });

            for (let restriction of restrictions) {
                let conditions: any = [];
                let query: any = {};
                // console.log("re:: ", restriction);

                if (restriction && restriction?.usageRestictions && restriction?.usageRestictions?.min_spend > 0) {
                    conditions.push({
                        usageRestictions: {
                            min_spend: {
                                lte: productPriceTotal
                            }
                        }
                    })
                }

                if (restriction && restriction?.usageRestictions && restriction?.usageRestictions?.max_spend > 0) {
                    conditions.push({
                        usageRestictions: {
                            max_spend: {
                                gte: productPriceTotal
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithProducts.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithProducts: {
                                some: {
                                    product_id: {
                                        in: productIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithOutProducts.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithOutProducts: {
                                some: {
                                    product_id: {
                                        notIn: productIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithCategoies.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithCategoies: {
                                some: {
                                    category_id: {
                                        in: catIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithOutCategoies.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithOutCategoies: {
                                some: {
                                    category_id: {
                                        notIn: catIds
                                    }
                                }
                            }
                        }
                    })
                }


                if (conditions?.length) {
                    query = {
                        where: {
                            id: restriction?.id,
                            coupon: {
                                code: payload?.coupon_code
                            },
                            AND: conditions
                        }
                    }
                } else {
                    query = {
                        where: {
                            id: restriction?.id,
                            coupon: {
                                code: payload?.coupon_code
                            }
                        }
                    }
                }

                const couponData: any = await prisma.couponMetaData.count(query);

                console.log("count: -> ", couponData);
                count += couponData;
                // if (couponData?.length) {
                //     couponList.push(couponData);
                // }
            }

            return service_success(count > 0 ? true : false);
        } catch (error) {
            return service_error(error);
        }
    }

    async createNewCouponService(dto: CouponDto) {
        try {
            const defaultValidTo = endOfDay(new Date("9999-12-31T00:00:00Z"));
            let expire_at = dto?.expire_at
                ? endOfDay(new Date(dto?.expire_at))
                : defaultValidTo;

            const couponExists = await prisma.newCoupon.findUnique({
                where: {
                    code: dto?.code
                }
            })

            if (couponExists) {
                return service_error("Coupon code already exists.");
            }

            const coupon = await prisma.newCoupon.create({
                data: {
                    code: dto?.code,
                    descriptions: dto?.desc,
                    type: dto?.type,
                    amount: dto?.amount,
                    min_order_value: dto?.min_order_value,
                    cashback_to_wallet: dto?.cashback_to_wallet,
                    for_first_order: dto?.for_first_order,
                    expire_at: expire_at
                }
            });

            if (dto.target && dto.target_ids?.length) {
                await prisma.couponRule.create({
                    data: {
                        coupon_id: coupon.id,
                        target_type: dto.target,
                        target_ids: dto.target_ids,
                    },
                });
            }

            await prisma.adminLog.create({
                data: {
                    note: `Coupon code created by admin. Code: (${dto?.code})`,
                    field: "coupon",
                    status: "created"
                }
            })
            return service_success(coupon);
        } catch (error) {
            return service_error(error);
        }
    }

    async getNewCouponsService(dto: PaginationDto) {
        try {
            let conditions: any[] = [];
            let searchWord = '';

            if (dto?.search) {
                let str = (dto?.search).trim();
                searchWord = str;
                conditions.push({
                    OR: [
                        { code: { contains: searchWord, mode: "insensitive" } },
                        { descriptions: { contains: searchWord, mode: "insensitive" } },
                    ]
                });
            }

            if (dto?.status) {
                conditions.push({
                    status_id: dto?.status
                });
            }

            let coupon: any;
            if (dto && dto?.page && dto?.rowsPerPage) {
                coupon = await prisma.newCoupon.findMany({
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
                        descriptions: true,
                        type: true,
                        amount: true,
                        min_order_value: true,
                        cashback_to_wallet: true,
                        for_first_order: true,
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
                coupon = await prisma.newCoupon.findMany({
                    select: {
                        id: true,
                        code: true,
                        descriptions: true,
                        type: true,
                        amount: true,
                        min_order_value: true,
                        cashback_to_wallet: true,
                        for_first_order: true,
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
            const totalCount = await prisma.newCoupon.count({
                where: {
                    AND: conditions,
                },
            });
            return service_success({ Total: totalCount, Coupon: coupon })

        } catch (error) {
            return service_error(error);
        }
    }

    async getNewCouponByIdService(coupon_id: bigint) {
        try {
            const coupon = await prisma.newCoupon.findFirst({
                where: {
                    id: coupon_id
                },
                select: {
                    id: true,
                    code: true,
                    descriptions: true,
                    type: true,
                    amount: true,
                    min_order_value: true,
                    cashback_to_wallet: true,
                    for_first_order: true,
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    couponRule: {
                        select: {
                            target_type: true,
                            target_ids: true,
                        }
                    },
                    created_at: true,
                    expire_at: true,
                }
            });
            if (!coupon) return service_success("Coupon code not found.");

            const enrichedRules = await Promise.all(
                coupon.couponRule.map(async (rule) => {
                    let items: { id: bigint; name: string }[] = [];

                    if (rule.target_type === "CATEGORY") {
                        const categories = await prisma.productCategory.findMany({
                            where: { id: { in: rule.target_ids as number[] } },
                            orderBy: { id: "desc" },
                            select: { id: true, name: true },
                        });
                        items = categories;
                    }

                    if (rule.target_type === "BRAND") {
                        const brands = await prisma.productAttributeTerm.findMany({
                            where: { id: { in: rule.target_ids as number[] } },
                            orderBy: { id: "desc" },
                            select: { id: true, name: true },
                        });
                        items = brands;
                    }

                    if (rule.target_type === "PRODUCT") {
                        const products = await prisma.product.findMany({
                            where: { id: { in: rule.target_ids as number[] } },
                            orderBy: { id: "desc" },
                            select: { id: true, name: true },
                        });
                        items = products;
                    }

                    return {
                        target_type: rule.target_type,
                        targets: items,
                    };
                })
            );

            return service_success({
                ...coupon,
                couponRule: enrichedRules,
            });
        } catch (error) {
            return service_error(error);
        }
    }

    async updateNewCouponService(coupon_id: bigint, dto: CouponDto) {
        try {
            const coupon = await prisma.newCoupon.findUnique({
                where: { id: coupon_id },
            });

            if (!coupon) return service_error("Coupon not found.");

            if (dto.code && dto.code !== coupon.code) {
                const codeExists = await prisma.newCoupon.findUnique({
                    where: { code: dto.code },
                });
                if (codeExists) return service_error("Coupon code already exists.");
            }

            const data: any = {
                code: dto.code,
                descriptions: dto.desc,
                type: dto.type,
                amount: dto.amount,
                min_order_value: dto.min_order_value,
                cashback_to_wallet: dto.cashback_to_wallet,
                for_first_order: dto.for_first_order,
                status_id: dto.status_id,
            };
            if (dto?.expire_at) {
                data.expire_at = endOfDay(new Date(dto.expire_at));
            }

            const updatedCoupon = await prisma.newCoupon.update({
                where: { id: coupon_id },
                data
            });

            if (dto.target && dto.target_ids?.length) {
                const existingRule = await prisma.couponRule.findFirst({
                    where: {
                        coupon_id: coupon_id,
                        target_type: dto.target,
                    },
                });

                if (existingRule) {
                    await prisma.couponRule.update({
                        where: { id: existingRule.id },
                        data: {
                            target_ids: dto.target_ids,
                        },
                    });
                } else {
                    await prisma.couponRule.create({
                        data: {
                            coupon_id: coupon_id,
                            target_type: dto.target,
                            target_ids: dto.target_ids,
                        },
                    });
                }
            }

            await prisma.adminLog.create({
                data: {
                    note: `Coupon code updated by admin. Code: (${dto.code})`,
                    field: "coupon",
                    status: "updated",
                },
            });

            return service_success(updatedCoupon);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteNewCouponService(coupon_id: bigint) {
        try {
            await prisma.couponRule.deleteMany({
                where: { coupon_id: coupon_id },
            });

            const deletedCoupon = await prisma.newCoupon.delete({
                where: { id: coupon_id },
            });

            await prisma.adminLog.create({
                data: {
                    note: `Coupon deleted by admin. Code: (${deletedCoupon.code})`,
                    field: "coupon",
                    status: "deleted",
                },
            });

            return service_success(deletedCoupon);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new CouponService;