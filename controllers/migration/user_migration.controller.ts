import { Request, Response } from "express";
import UserMigrationService from "../../services/migration/user_migration.service"
import { __error, __success } from "../../_helpers/response.helper";
import CustomerMapModel from "../../models/customerMap.model";

class UserMigrationController {
    constructor() { }

    async migrationUser(req: Request, res: Response) {
        try {
            let page = 1;
            let availableData = 1;
            let count = 1;

            while (availableData > 0) {
                // console.log('ppppp: ', page);
                const serviceRes: any = await UserMigrationService.migrationGetUserService(page);

                // console.log('serviceRes:::::::::::::::============> user', serviceRes?.data);
                // return __success("Order migrated", serviceRes?.data, res, false);

                if (serviceRes?.success && serviceRes?.data) {
                    availableData = serviceRes?.data.length ? serviceRes?.data.length : 0;

                    if (availableData) {
                        for (let data of serviceRes?.data) {
                            let userData: any = await UserMigrationService.migrationCreateUserService(data);

                            console.log(`No. ${count}`);
                            count++;
                        }
                        page++;
                    } else {
                        return __success("User migrated", serviceRes?.data, res, false);
                        // break;
                    }
                } else {
                    console.log("Page no =", page, "Geting Error =", serviceRes?.error);
                    page++
                }
            }
        } catch (error) {
            console.log("error: ", error);
            return __error("something went to wrong", res);
        }
    }

    async migrationUserWallet(req: Request, res: Response) {
        try {
            let walletData = [
                {
                    id: 1,
                    user_id: 1,
                    amount: 2000,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: 'T12345',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2023-10-11 07:00:07'
                },
                {
                    id: 2,
                    user_id: 264,
                    amount: 2000,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: 'T99887',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2023-10-11 07:00:48'
                },
                {
                    id: 3,
                    user_id: 264,
                    amount: -1566.4,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '79172',
                    note: 'PURCHASE_ITEM (ORDER ID = 79172)',
                    date: '2023-10-11 07:06:50'
                },
                {
                    id: 4,
                    user_id: 264,
                    amount: 1566.4,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '79172',
                    note: 'CANCEL ITEM ( ORDER ID = 79172 )',
                    date: '2023-10-11 07:08:51'
                },
                {
                    id: 5,
                    user_id: 446,
                    amount: 22.25,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '01',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2023-10-12 06:00:32'
                },
                {
                    id: 7,
                    user_id: 446,
                    amount: 5,
                    currency: 'Rs',
                    transaction_type: 'USER_WALLET_RECHARGE',
                    payment_method: 'ONLINE',
                    transaction_id: 'pay_Mnz3q7iY6Kme56',
                    note: 'USER_WALLET_RECHARGE',
                    date: '2023-10-14 06:11:09'
                },
                {
                    id: 8,
                    user_id: 357,
                    amount: 250,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '02',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2023-10-14 07:21:47'
                },
                {
                    id: 9,
                    user_id: 357,
                    amount: 250,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '03',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2023-10-14 10:34:32'
                },
                {
                    id: 11,
                    user_id: 446,
                    amount: -27.25,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '134342',
                    note: 'PURCHASE_ITEM (ORDER ID = 134342)',
                    date: '2023-11-16 06:42:40'
                },
                {
                    id: 12,
                    user_id: 446,
                    amount: 118.8,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '134342',
                    note: 'CANCEL ITEM ( ORDER ID = 134342 )',
                    date: '2023-11-16 10:40:27'
                },
                {
                    id: 13,
                    user_id: 446,
                    amount: -118.8,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '134384',
                    note: 'PURCHASE_ITEM (ORDER ID = 134384)',
                    date: '2023-11-16 10:51:07'
                },
                {
                    id: 14,
                    user_id: 446,
                    amount: 118.8,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '134384',
                    note: 'CANCEL ITEM ( ORDER ID = 134384 )',
                    date: '2023-12-06 07:49:35'
                },
                {
                    id: 15,
                    user_id: 446,
                    amount: -118.8,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '166015',
                    note: 'PURCHASE_ITEM (ORDER ID = 166015)',
                    date: '2023-12-06 08:02:51'
                },
                {
                    id: 16,
                    user_id: 857,
                    amount: 312.4,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '177216',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2023-12-12 10:28:11'
                },
                {
                    id: 18,
                    user_id: 878,
                    amount: 22,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '181873',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2023-12-15 07:08:42'
                },
                {
                    id: 19,
                    user_id: 876,
                    amount: 281.6,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '181852',
                    note: 'CANCEL ITEM ( ORDER ID = 181852 )',
                    date: '2023-12-16 14:14:54'
                },
                {
                    id: 20,
                    user_id: 876,
                    amount: -281.6,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '186543',
                    note: 'PURCHASE_ITEM (ORDER ID = 186543)',
                    date: '2023-12-16 14:23:19'
                },
                {
                    id: 21,
                    user_id: 971,
                    amount: 112.5,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '210626',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-01-08 12:52:20'
                },
                {
                    id: 22,
                    user_id: 971,
                    amount: -112.5,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '241579',
                    note: 'PURCHASE_ITEM (ORDER ID = 241579)',
                    date: '2024-01-09 07:42:58'
                },
                {
                    id: 23,
                    user_id: 1188,
                    amount: 25.5,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '263772',
                    note: 'CANCEL ITEM ( ORDER ID = 263772 )',
                    date: '2024-01-20 05:49:48'
                },
                {
                    id: 24,
                    user_id: 1216,
                    amount: 50,
                    currency: 'Rs',
                    transaction_type: 'TEMP',
                    payment_method: 'ONLINE',
                    transaction_id: '',
                    note: 'USER_WALLET_RECHARGE',
                    date: '2024-01-22 12:31:21'
                },
                {
                    id: 25,
                    user_id: 1218,
                    amount: 22,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '270583',
                    note: 'CANCEL ITEM ( ORDER ID = 270583 )',
                    date: '2024-01-24 05:46:09'
                },
                {
                    id: 26,
                    user_id: 697,
                    amount: 1619.2,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '294024',
                    note: 'CANCEL ITEM ( ORDER ID = 294024 )',
                    date: '2024-02-01 07:27:50'
                },
                {
                    id: 27,
                    user_id: 1399,
                    amount: 22,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '309256',
                    note: 'CANCEL ITEM ( ORDER ID = 309256 )',
                    date: '2024-02-07 07:26:36'
                },
                {
                    id: 28,
                    user_id: 697,
                    amount: -1619.2,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '324296',
                    note: 'PURCHASE_ITEM (ORDER ID = 324296)',
                    date: '2024-02-17 04:54:39'
                },
                {
                    id: 29,
                    user_id: 933,
                    amount: 3608,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '335243',
                    note: 'CANCEL ITEM ( ORDER ID = 335243 )',
                    date: '2024-02-25 10:07:50'
                },
                {
                    id: 30,
                    user_id: 1469,
                    amount: 1441,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '316734',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-02-27 06:22:44'
                },
                {
                    id: 31,
                    user_id: 960,
                    amount: 566,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '355752',
                    note: 'CANCEL ITEM ( ORDER ID = 355752 )',
                    date: '2024-03-06 11:05:37'
                },
                {
                    id: 32,
                    user_id: 1663,
                    amount: 335,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '380871',
                    note: 'CANCEL ITEM ( ORDER ID = 380871 )',
                    date: '2024-03-19 07:56:44'
                },
                {
                    id: 33,
                    user_id: 1663,
                    amount: -335,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '394246',
                    note: 'PURCHASE_ITEM (ORDER ID = 394246)',
                    date: '2024-03-19 08:06:03'
                },
                {
                    id: 34,
                    user_id: 960,
                    amount: -566,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '397659',
                    note: 'PURCHASE_ITEM (ORDER ID = 397659)',
                    date: '2024-03-24 15:43:31'
                },
                {
                    id: 35,
                    user_id: 1706,
                    amount: 240,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '398005',
                    note: 'CANCEL ITEM ( ORDER ID = 398005 )',
                    date: '2024-04-04 11:34:05'
                },
                {
                    id: 36,
                    user_id: 1704,
                    amount: 401.5,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '397998',
                    note: 'CANCEL ITEM ( ORDER ID = 397998 )',
                    date: '2024-04-04 11:35:20'
                },
                {
                    id: 37,
                    user_id: 264,
                    amount: 72,
                    currency: 'Rs',
                    transaction_type: 'CANCEL_ITEM',
                    payment_method: '',
                    transaction_id: '401124',
                    note: 'CANCEL ITEM ( ORDER ID = 401124 )',
                    date: '2024-04-12 07:20:51'
                },
                {
                    id: 38,
                    user_id: 676,
                    amount: 607,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '64695',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-04-22 08:16:26'
                },
                {
                    id: 39,
                    user_id: 1,
                    amount: 200,
                    currency: 'Rs',
                    transaction_type: 'TEMP',
                    payment_method: 'ONLINE',
                    transaction_id: '',
                    note: 'USER_WALLET_RECHARGE',
                    date: '2024-04-29 10:58:52'
                },
                {
                    id: 40,
                    user_id: 676,
                    amount: -607,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '447773',
                    note: 'PURCHASE_ITEM (ORDER ID = 447773)',
                    date: '2024-05-09 18:55:48'
                },
                {
                    id: 41,
                    user_id: 857,
                    amount: -312.4,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '532672',
                    note: 'PURCHASE_ITEM (ORDER ID = 532672)',
                    date: '2024-06-25 10:16:23'
                },
                {
                    id: 42,
                    user_id: 857,
                    amount: 1058.25,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '534361',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-07-13 09:29:20'
                },
                {
                    id: 43,
                    user_id: 1917,
                    amount: 677.6,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '495581',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-07-22 14:22:47'
                },
                {
                    id: 44,
                    user_id: 2194,
                    amount: 380,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '589174',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-08-01 07:24:04'
                },
                {
                    id: 45,
                    user_id: 2198,
                    amount: 1864,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '591573',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-08-06 05:39:34'
                },
                {
                    id: 46,
                    user_id: 2198,
                    amount: -1864,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '629861',
                    note: 'PURCHASE_ITEM (ORDER ID = 629861)',
                    date: '2024-08-14 01:43:35'
                },
                {
                    id: 47,
                    user_id: 974,
                    amount: 39.15,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '720397',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-09-26 10:54:36'
                },
                {
                    id: 48,
                    user_id: 2217,
                    amount: 76,
                    currency: 'Rs',
                    transaction_type: 'ADMIN_WALLET_GIFT',
                    payment_method: '',
                    transaction_id: '1576341A',
                    note: 'ADMIN_WALLET_GIFT',
                    date: '2024-12-31 13:04:32'
                },
                {
                    id: 49,
                    user_id: 2217,
                    amount: -76,
                    currency: 'Rs',
                    transaction_type: 'PURCHASE_ITEM',
                    payment_method: '',
                    transaction_id: '1867466',
                    note: 'PURCHASE_ITEM (ORDER ID = 1867466)',
                    date: '2025-01-15 16:09:09'
                }
            ];

            for (let data of walletData) {
                let userData: any = await UserMigrationService.migrationUserWalletService(data);

                console.log('resss: ', userData);
                if (userData && userData?.success) {
                    console.log('transaction is added LocalId: ', userData?.data?.id, ' pinkId: ', data?.id);
                } else if (userData?.error) {
                    console.log(userData?.error, data?.id);
                }
            }

            return __success("User Wallet migrated", "", res, false);

        } catch (error) {
            console.log("error: ", error);
            return __error("something went to wrong", res);
        }
    }

    async userLinkToGroomingMigration(req: Request, res: Response) {
        try {
            let page = 1;
            let availableData = 1;
            let count = 1;

            let customerMap = await CustomerMapModel.find();
            console.log('customerMap: ', customerMap);

            while (availableData > 0) {
                // console.log('ppppp: ', page);
                const serviceRes: any = await UserMigrationService.getExistingUserService(page);

                // console.log('serviceRes:::::::::::::::============> user', serviceRes?.data);
                // return __success("Order migrated", serviceRes?.data, res, false);

                if (serviceRes?.success && serviceRes?.data) {
                    availableData = serviceRes?.data.length ? serviceRes?.data.length : 0;

                    if (availableData) {
                        for (let data of serviceRes?.data) {
                            if (data?.id) {
                                await UserMigrationService.linkExistingUserToGroomingService(+(data.id.toString()));
                            }
                            count++;
                        }
                        page++;
                    } else {
                        return __success("User migrated", serviceRes?.data, res, false);
                        // break;
                    }
                } else {
                    console.log("Page no =", page, "Geting Error =", serviceRes?.error);
                    page++
                }
            }
        } catch (error) {
            console.log("error: ", error);
            return __error("something went to wrong", res);
        }
    }
}

export default new UserMigrationController;