import { Request, Response } from "express";
import CouponMigrationService from "../../services/migration/coupon_migration.service";
import { __error, __success } from "../../_helpers/response.helper";

class CouponMigrationController {
    constructor() { }

    async migrationCoupon(req: Request, res: Response) {
        try {
            let page = 1;
            let availableData = 1;
            let count = 1;

            while (availableData > 0) {
                const serviceRes: any = await CouponMigrationService.migrationGetCouponService(page);


                // console.log('serviceRes:::::::::::::::============> coupon', serviceRes?.data);
                // return __success("Coupon migrated", serviceRes?.data, res, false);

                availableData = serviceRes?.data.length;
                if (availableData) {
                    for (let data of serviceRes?.data) {
                        // let data = serviceRes?.data[1];
                        // console.log('main: ', data);

                        let isCouponAvailable: any = await CouponMigrationService.checkCouponAvailableOrNot(data?.id);

                        if (isCouponAvailable && isCouponAvailable?.data && isCouponAvailable?.data?.id) {
                            // let couponData: any = await CouponMigrationService.migrationUpdateCouponService({ ...data, oldCouponId: isCouponAvailable?.data?.id });

                            // if (couponData?.success === true) {
                            //     console.log('old coupon updated, id: ', couponData?.data?.id, ' pinkId: ', data?.id);
                            // } else {
                            //     console.log('old coupon is not updated pinkId: ', data?.id);
                            //     // __error("something went to wrong", res);
                            // }

                            console.log('coupon is already exist!');

                        } else {
                            let couponData: any = await CouponMigrationService.migrationCreateCouponService({ ...data });

                            if (couponData?.success === true) {
                                console.log('new coupon created, id: ', couponData?.data?.id, ' pinkId: ', data?.id);
                            } else {
                                console.log('new coupon is not created pinkId: ', data?.id);
                                // __error("something went to wrong", res);
                            }
                        }

                        console.log(`No. ${count} `);
                        count++;
                    }
                    page++;
                } else {
                    return __success("Coupon migrated", serviceRes?.data, res, false);
                    // break;
                }
            }
        } catch (error) {
            console.log("error: ", error);
        }
    }
}

export default new CouponMigrationController;