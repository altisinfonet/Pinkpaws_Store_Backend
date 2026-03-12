import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import couponService from "../services/coupon.service";
import { serviceResponse } from "../type/common.type";
import { CouponDto } from "../Dto/Coupon/create-coupon.dto";
import { PaginationDto } from "../Dto/GiftCard/pagination.dto";
const { createCouponService, createGeneralCouponService, createCouponMetaData, createUserLimitService, updateUsageLimitService, createUsageRestrictionsDataItem, createUserRestictionService, updateGeneralCouponService, deleteCouponService, getCouponService, getCouponByIdService, getCouponsService, updateUsageRestictionService, updateUsageRestrictionsDataItem, couponVerifyService, updateCouponService } = couponService;

class CouponController {
    constructor() { }

    async createCoupon(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createCouponService(req?.body);
            if (serviceRes?.success) {
                let usageLimitData: any = null;
                let usageRestrictionsData: any = null;

                const generalData: serviceResponse = await createGeneralCouponService(req?.body?.general);

                if (req?.body?.usageLimit) {
                    usageLimitData = await createUserLimitService(req?.body?.usageLimit);
                }

                if (req?.body?.usageRestrictions) {
                    usageRestrictionsData = await createUserRestictionService({
                        usageRestictions: req?.body?.usageRestrictions,
                    });

                    const usageRestrictionId = usageRestrictionsData?.data?.id;

                    const usageRestrictionsDataItem: serviceResponse = await createUsageRestrictionsDataItem({
                        restrictionWithProducts: req?.body?.restrictionWithProducts,
                        restrictionWithOutProducts: req?.body?.restrictionWithOutProducts,
                        restrictionWithCategoies: req?.body?.restrictionWithCategoies,
                        restrictionWithOutCategoies: req?.body?.restrictionWithOutCategoies,
                        restrictionId: usageRestrictionId
                    });
                }

                let data: any = {
                    couponId: serviceRes?.data?.id,
                    generalId: generalData?.data?.id,
                    // usageResId: usageRestrictionsData?.data?.id,
                    // usageLimitId: usageLimitData?.data?.id
                }

                if (usageLimitData && usageLimitData?.data && usageLimitData?.data?.id) {
                    data.usageLimitId = usageLimitData?.data?.id
                }

                if (usageRestrictionsData && usageRestrictionsData?.data && usageRestrictionsData?.data?.id) {
                    data.usageResId = usageRestrictionsData?.data?.id
                }

                const couponMetaData = await createCouponMetaData(data);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            __success("Coupon is created successfully", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateCoupon(req: Request, res: Response) {
        try {
            if (req?.body?.descriptions && req?.body?.coupon_id) {
                const couponData: serviceResponse = await updateCouponService(req?.body);
            }

            if (req?.body?.general) {
                const generalData: serviceResponse = await updateGeneralCouponService(req?.body?.general);
            }

            if (req?.body?.usageLimit) {
                const usageLimitData: serviceResponse = await updateUsageLimitService(req?.body?.usageLimit);
            }

            if (req?.body?.usageRestrictions) {
                const usageRestrictionsData: serviceResponse = await updateUsageRestictionService({
                    usageRestictions: req?.body?.usageRestrictions,
                });

                const usageRestrictionId = req?.body?.usageRestrictions?.usageRestrictions_id;

                const usageRestrictionsDataItem: serviceResponse = await updateUsageRestrictionsDataItem({
                    restrictionWithProducts: req?.body?.restrictionWithProducts,
                    restrictionWithOutProducts: req?.body?.restrictionWithOutProducts,
                    restrictionWithCategoies: req?.body?.restrictionWithCategoies,
                    restrictionWithOutCategoies: req?.body?.restrictionWithOutCategoies,
                    restrictionId: usageRestrictionId
                });
            }

            __success("Coupon is updated successfully", null, res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteCoupon(req: Request, res: Response) {
        try {
            const coupon_id = req?.body?.coupon_id;
            const serviceRes: serviceResponse = await deleteCouponService(coupon_id);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Coupon is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getCoupon(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getCouponService(req.body);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Testimonials", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getCouponById(req: Request, res: Response) {
        try {
            const testimonail_id: number = +(req?.params?.id);
            // const testimonail_id: number = +(req?.body?.testimonail_id);
            const serviceRes: serviceResponse = await getCouponByIdService(testimonail_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Testimonial Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    // client
    async getCoupons(req: Request, res: Response) {
        // try {
        //     const serviceRes: serviceResponse = await getCouponsService(req.body);

        //     const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        //         return typeof value === 'bigint' ? value = value.toString() : value
        //     })
        //     __success("All Testimonials", JSON.parse(updatedData), res, false);
        // } catch (error: any) {
        //     __error("something went to wrong", res);
        // }
    }

    async couponVerify(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const serviceRes: serviceResponse = await couponVerifyService({ coupon_code: req?.body?.coupon_code, userId });

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Coupon Verified", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async createNewCoupon(req: Request, res: Response) {
        try {
            const dto = req?.body as CouponDto;
            const serviceRes: serviceResponse = await couponService.createNewCouponService(dto);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Coupon created successfully.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message || "something went to wrong", res);
        }
    }

    async getNewCoupons(req: Request, res: Response) {
        try {
            const dto = req?.body as PaginationDto;
            const serviceRes: serviceResponse = await couponService.getNewCouponsService(dto);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("All Coupons.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message || "something went to wrong", res);
        }
    }

    async getNewCouponById(req: Request, res: Response) {
        try {
            const coupon_id = req?.params?.id
            const serviceRes: serviceResponse = await couponService.getNewCouponByIdService(BigInt(coupon_id));
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Coupon.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message || "something went to wrong", res);
        }
    }


    async updateNewCoupon(req: Request, res: Response) {
        try {
            const dto = req?.body as CouponDto;
            const coupon_id = req?.params?.id
            const serviceRes: serviceResponse = await couponService.updateNewCouponService(BigInt(coupon_id), dto);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Coupon created successfully.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message || "something went to wrong", res);
        }
    }

    async deleteNewCoupon(req: Request, res: Response) {
        try {
            const coupon_id = req?.params?.id
            const serviceRes: serviceResponse = await couponService.deleteNewCouponService(BigInt(coupon_id));
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Coupon deleted successfully.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message || "something went to wrong", res);
        }
    }


}

export default new CouponController;