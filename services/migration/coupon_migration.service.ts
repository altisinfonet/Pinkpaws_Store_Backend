import { service_error, service_success } from "../../_helpers/response.helper";
import axios from "axios";
import prisma from "../../util/prisma_client";

class CouponMigrationService {
    constructor() { }

    // {
    //     "id": 22672,
    //     "code": "vft33nvp",
    //     "amount": "5.00",
    //     "status": "publish",
    //     "date_created": "2023-02-02T01:46:10",
    //     "date_created_gmt": "2023-02-01T20:16:10",
    //     "date_modified": "2023-07-12T13:47:16",
    //     "date_modified_gmt": "2023-07-12T08:17:16",
    //     "discount_type": "percent",
    //     "description": "New user coupon discount",
    //     "date_expires": "2023-07-13T00:00:00",
    //     "date_expires_gmt": "2023-07-12T18:30:00",
    //     "usage_count": 0,
    //     "individual_use": true,
    //     "product_ids": [
    //         768
    //     ],
    //     "excluded_product_ids": [],
    //     "usage_limit": null,
    //     "usage_limit_per_user": 1,
    //     "limit_usage_to_x_items": null,
    //     "free_shipping": false,
    //     "product_categories": [],
    //     "excluded_product_categories": [],
    //     "exclude_sale_items": false,
    //     "minimum_amount": "0.00",
    //     "maximum_amount": "0.00",
    //     "email_restrictions": [],
    //     "used_by": [],
    // }

    async migrationGetCouponService(page: number) {
        try {
            // https://pinktest.altisinfonet.in/wp-json/wc/v3/orders?page=${page}
            const { data } = await axios.get(`https://pinkpaws.co.in/wp-json/wc/v3/coupons?page=${page}`, {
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

    async checkCouponAvailableOrNot(pink_id: number) {
        try {
            const res = await prisma.coupon.findFirst({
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

    async migrationCreateCouponService(payload: any) {
        try {
            let res = null;

            if (payload && payload?.id) {
                res = await prisma.coupon.create({
                    data: {
                        pink_id: payload?.id,
                        code: payload?.code,
                        descriptions: payload?.description,
                    }
                });

                if (res && res?.id) {
                    let couponGeneralRes = await prisma.general.create({
                        data: {
                            type: payload?.discount_type == "percent" ? "parsentage" : "fixed",
                            amount: payload?.amount ? payload?.amount : 0,
                            ex_date: payload?.date_expires != "" ? new Date(payload?.date_expires) : null,
                            ex_date_gmt: payload?.date_expires != "" ? new Date(payload?.date_expires) : null,
                        }
                    });

                    let couponUsageLimit = await prisma.usageLimit.create({
                        data: {
                            per_coupon: payload?.usage_limit ? payload?.usage_limit : 0,
                            per_user: payload?.usage_limit_per_user ? payload?.usage_limit_per_user : 0
                        }
                    });

                    let couponUsageRestrictions = await prisma.usageRestrictions.create({
                        data: {
                            min_spend: payload?.minimum_amount ? +payload?.minimum_amount : 0,
                            max_spend: payload?.maximum_amount ? +payload?.maximum_amount : 0,
                            individual: payload?.individual_use ? payload?.individual_use : false,
                            sale_items: payload?.exclude_sale_items ? payload?.exclude_sale_items : false
                        }
                    });

                    if (couponUsageRestrictions && couponUsageRestrictions?.id) {
                        if (payload?.product_ids && payload?.product_ids?.length) {
                            for (let id of payload?.product_ids) {
                                let checkProductPinkId = await prisma.product.findFirst({
                                    where: {
                                        pink_id: id
                                    }
                                });

                                if (checkProductPinkId && checkProductPinkId?.id) {
                                    await prisma.restrictionWithProducts.create({
                                        data: {
                                            product_id: checkProductPinkId?.id,
                                            res_id: couponUsageRestrictions?.id
                                        }
                                    })
                                }
                            }
                        }

                        if (payload?.excluded_product_ids && payload?.excluded_product_ids?.length) {
                            for (let id of payload?.excluded_product_ids) {
                                let checkProductPinkId = await prisma.product.findFirst({
                                    where: {
                                        pink_id: id
                                    }
                                });

                                if (checkProductPinkId && checkProductPinkId?.id) {
                                    await prisma.restrictionWithOutProducts.create({
                                        data: {
                                            product_id: checkProductPinkId?.id,
                                            res_id: couponUsageRestrictions?.id
                                        }
                                    })
                                }
                            }
                        }

                        if (payload?.product_categories && payload?.product_categories?.length) {
                            for (let id of payload?.product_categories) {
                                let checkProductCategoriesPinkId = await prisma.productCategory.findFirst({
                                    where: {
                                        pink_id: id
                                    }
                                });

                                if (checkProductCategoriesPinkId && checkProductCategoriesPinkId?.id) {
                                    await prisma.restrictionWithCategoies.create({
                                        data: {
                                            category_id: checkProductCategoriesPinkId?.id,
                                            res_id: couponUsageRestrictions?.id
                                        }
                                    })
                                }
                            }
                        }

                        if (payload?.excluded_product_categories && payload?.excluded_product_categories?.length) {
                            for (let id of payload?.excluded_product_categories) {
                                let checkProductCategoriesPinkId = await prisma.productCategory.findFirst({
                                    where: {
                                        pink_id: id
                                    }
                                });

                                if (checkProductCategoriesPinkId && checkProductCategoriesPinkId?.id) {
                                    await prisma.restrictionWithOutCategoies.create({
                                        data: {
                                            category_id: checkProductCategoriesPinkId?.id,
                                            res_id: couponUsageRestrictions?.id
                                        }
                                    })
                                }
                            }
                        }

                        if (payload?.email_restrictions && payload?.email_restrictions?.length) {
                            for (let email of payload?.email_restrictions) {
                                await prisma.restrictionWithEmails.create({
                                    data: {
                                        email: email,
                                        res_id: couponUsageRestrictions?.id
                                    }
                                })
                            }
                        }
                    }

                    if (payload?.used_by && payload?.used_by?.length) {
                        for (let id of payload?.used_by) {
                            let checkUserPinkId = await prisma.user.findFirst({
                                where: {
                                    pink_id: id
                                }
                            });

                            if (checkUserPinkId && checkUserPinkId?.id) {
                                await prisma.userUsageCoupon.create({
                                    data: {
                                        user_id: checkUserPinkId?.id,
                                        coupon_id: res?.id
                                    }
                                })
                            }
                        }
                    }

                    await prisma.couponMetaData.create({
                        data: {
                            coupon_id: res?.id,
                            general_id: couponGeneralRes.id,
                            usage_limit_id: (couponUsageLimit && couponUsageLimit?.id) ? couponUsageLimit?.id : null,
                            usage_res_id: (couponUsageRestrictions && couponUsageRestrictions?.id) ? couponUsageRestrictions?.id : null,
                        }
                    });

                }
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async migrationUpdateCouponService(payload: any) {
        try {
            let res = null;

            if (payload && payload?.id) {
                if (payload && payload?.oldCouponId) {
                    let couponGeneralRes = await prisma.general.create({
                        data: {
                            type: payload?.discount_type == "percent" ? "parsentage" : "fixed",
                            amount: payload?.amount ? payload?.amount : 0,
                            ex_date: payload?.date_expires != "" ? new Date(payload?.date_expires) : null,
                            ex_date_gmt: payload?.date_expires != "" ? new Date(payload?.date_expires) : null,
                        }
                    });

                    let couponUsageLimit = await prisma.usageLimit.create({
                        data: {
                            per_coupon: payload?.usage_limit ? payload?.usage_limit : 0,
                            per_user: payload?.usage_limit_per_user ? payload?.usage_limit_per_user : 0
                        }
                    });

                    let couponUsageRestrictions = await prisma.usageRestrictions.create({
                        data: {
                            min_spend: payload?.minimum_amount ? +payload?.minimum_amount : 0,
                            max_spend: payload?.maximum_amount ? +payload?.maximum_amount : 0,
                            individual: payload?.individual_use ? payload?.individual_use : false,
                            sale_items: payload?.exclude_sale_items ? payload?.exclude_sale_items : false
                        }
                    });

                    if (couponUsageRestrictions && couponUsageRestrictions?.id) {
                        if (payload?.product_ids && payload?.product_ids?.length) {
                            for (let id of payload?.product_ids) {
                                let checkProductPinkId = await prisma.product.findFirst({
                                    where: {
                                        pink_id: id
                                    }
                                });

                                if (checkProductPinkId && checkProductPinkId?.id) {
                                    await prisma.restrictionWithProducts.create({
                                        data: {
                                            product_id: checkProductPinkId?.id,
                                            res_id: couponUsageRestrictions?.id
                                        }
                                    })
                                }
                            }
                        }

                        if (payload?.excluded_product_ids && payload?.excluded_product_ids?.length) {
                            for (let id of payload?.excluded_product_ids) {
                                let checkProductPinkId = await prisma.product.findFirst({
                                    where: {
                                        pink_id: id
                                    }
                                });

                                if (checkProductPinkId && checkProductPinkId?.id) {
                                    await prisma.restrictionWithOutProducts.create({
                                        data: {
                                            product_id: checkProductPinkId?.id,
                                            res_id: couponUsageRestrictions?.id
                                        }
                                    })
                                }
                            }
                        }

                        if (payload?.product_categories && payload?.product_categories?.length) {
                            for (let id of payload?.product_categories) {
                                let checkProductCategoriesPinkId = await prisma.productCategory.findFirst({
                                    where: {
                                        pink_id: id
                                    }
                                });

                                if (checkProductCategoriesPinkId && checkProductCategoriesPinkId?.id) {
                                    await prisma.restrictionWithCategoies.create({
                                        data: {
                                            category_id: checkProductCategoriesPinkId?.id,
                                            res_id: couponUsageRestrictions?.id
                                        }
                                    })
                                }
                            }
                        }

                        if (payload?.excluded_product_categories && payload?.excluded_product_categories?.length) {
                            for (let id of payload?.excluded_product_categories) {
                                let checkProductCategoriesPinkId = await prisma.productCategory.findFirst({
                                    where: {
                                        pink_id: id
                                    }
                                });

                                if (checkProductCategoriesPinkId && checkProductCategoriesPinkId?.id) {
                                    await prisma.restrictionWithOutCategoies.create({
                                        data: {
                                            category_id: checkProductCategoriesPinkId?.id,
                                            res_id: couponUsageRestrictions?.id
                                        }
                                    })
                                }
                            }
                        }

                        if (payload?.email_restrictions && payload?.email_restrictions?.length) {
                            for (let email of payload?.email_restrictions) {
                                await prisma.restrictionWithEmails.create({
                                    data: {
                                        email: email,
                                        res_id: couponUsageRestrictions?.id
                                    }
                                })
                            }
                        }
                    }

                    if (payload?.used_by && payload?.used_by?.length) {
                        for (let id of payload?.used_by) {
                            let checkUserPinkId = await prisma.user.findFirst({
                                where: {
                                    pink_id: id
                                }
                            });

                            if (checkUserPinkId && checkUserPinkId?.id) {
                                await prisma.userUsageCoupon.create({
                                    data: {
                                        user_id: checkUserPinkId?.id,
                                        coupon_id: payload?.oldCouponId
                                    }
                                })
                            }
                        }
                    }

                    await prisma.couponMetaData.create({
                        data: {
                            coupon_id: payload?.oldCouponId,
                            general_id: couponGeneralRes.id,
                            usage_limit_id: (couponUsageLimit && couponUsageLimit?.id) ? couponUsageLimit?.id : null,
                            usage_res_id: (couponUsageRestrictions && couponUsageRestrictions?.id) ? couponUsageRestrictions?.id : null,
                        }
                    });

                }
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new CouponMigrationService;