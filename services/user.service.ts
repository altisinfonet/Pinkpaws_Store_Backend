import { Prisma, PrismaClient } from "@prisma/client";
import { DataMigrationCreateInput, reviewStatus } from "../type/user.type";
import { __error, service_error, service_success } from "../_helpers/response.helper";
import axios from "axios";
import { v4 as uuidv4 } from 'uuid';
import { randomBytes, createHmac } from 'crypto';
import bcrypt from "bcryptjs";
import prisma from "../util/prisma_client";
import { decryptData, product_file_delete } from "../_helpers/common.helper";
import { sendEmailToCustomer } from "./mail.service";
import { generateRandomUsername, getRoleId } from "../util/common";
import fs from 'fs';
import path from 'path';
import { Schema, model, Document, Types } from 'mongoose';
import CustomerMapModel from "../models/customerMap.model";
import pincodeService from "./DTDC/pincode.service";
import { subDays } from "date-fns";
import cartService from "./cart.service";
class UserService {
    constructor() {
        // this.createUserService = this.createUserService.bind(this);
    }

    async getWpJsonUsers(page: any) {
        try {
            const { data } = await axios.get(`https://pinktest.altisinfonet.in/wp-json/wc/v3/customers?page=${page}`, {
                auth: {
                    username: 'ck_7718e3a262f5b9ebaa486bd9cb3f35578a47bf82',
                    password: 'cs_0cff865ee81b8618f2bf13bf0cf94c03cfe99eda'
                }
            });
            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }

    async userRoleGetService(role_label: string) {
        try {
            const roleData = await prisma.role.findFirst({
                where: {
                    label: role_label
                },
                select: {
                    id: true
                }
            });
            return service_success([{
                connect: {
                    id: roleData?.id
                }
            }]);
        } catch (error) {
            return service_error(error);
        }
    }

    // async checkUserService(payload: Prisma.UserCreateInput) {
    //     try {
    //         if (payload.email) {
    //             const email_check = await prisma.user.findFirst({
    //                 where: {
    //                     email: payload.email
    //                 },
    //                 select: {
    //                     id: true,
    //                     account_deleted: true,
    //                 }
    //             });

    //             if (email_check?.id && !email_check.account_deleted) {
    //                 return service_error(`Email is already exists.`);
    //             }
    //             else {
    //                 return service_success(true)
    //             }
    //         }

    //         if (payload.phone_no) {
    //             const phone_check = await prisma.user.findFirst({
    //                 where: {
    //                     phone_no: payload.phone_no
    //                 },
    //                 select: {
    //                     id: true,
    //                     account_deleted: true,
    //                 }
    //             });

    //             if (phone_check?.id && !phone_check.account_deleted) {
    //                 return service_error(`Phone number is already exists.`);
    //             }
    //             else {
    //                 return service_success(true)
    //             }
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async checkUserService(payload: Prisma.UserCreateInput) {
        try {
            let emailExists = false;
            let phoneExists = false;

            if (payload.email) {
                const emailUsers = await prisma.user.findMany({
                    where: { email: payload.email },
                    select: { id: true, account_deleted: true },
                });

                if (emailUsers.length > 0 && emailUsers.some(user => !user.account_deleted)) {
                    emailExists = true;
                }
            }

            if (payload.phone_no) {
                const phoneUsers = await prisma.user.findMany({
                    where: { phone_no: payload.phone_no },
                    select: { id: true, account_deleted: true },
                });

                if (phoneUsers.length > 0 && phoneUsers.some(user => !user.account_deleted)) {
                    phoneExists = true;
                }
            }

            if (emailExists && phoneExists) {
                return service_error(`Email and Phone number already exist.`);
            } else if (emailExists) {
                return service_error(`Email already exists.`);
            } else if (phoneExists) {
                return service_error(`Phone number already exists.`);
            } else {
                return service_success({ emailExists: false, phoneExists: false });
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async createUserService(payload: any) {
        try {
            const { from_grooming, ...dbPayload } = payload;
            dbPayload.date_created = dbPayload.date_created || new Date();
            dbPayload.date_created_gmt = dbPayload.date_created_gmt || new Date();
            dbPayload.pink_id = 0;

            if (dbPayload?.password) {
                dbPayload.password = await bcrypt.hash(dbPayload.password, 10);
            }

            const res = await prisma.user.create({
                data: dbPayload
            });

            if (res?.id) {
                await prisma.wallet.create({
                    data: {
                        user_id: res.id,
                        total_amount: 0
                    }
                });

                if (!from_grooming) {
                    await CustomerMapModel.insertOne({
                        p_id: +(res.id.toString()),
                        store_id: new Types.ObjectId('654b1daa0b6e7798197228cb')
                    });
                }
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateUserService(payload: Prisma.UserCreateInput) {
        try {
            if (payload.id) {
                const user_id = payload.id;
                delete payload.id;
                payload.pink_id = 1234;
                payload?.password ? payload.password = await bcrypt.hash(payload.password, 10) : null;
                if (payload?.phone_no) {
                    const resUpdate1 = await prisma.user.findFirst({
                        where: {
                            id: {
                                not: user_id
                            },
                            phone_no: payload?.phone_no
                        }
                    });
                    if (resUpdate1 && resUpdate1.id && resUpdate1.phone_no === payload.phone_no) {
                        return service_error({ msg: "user phone number already exit.", code: 111 });
                    }
                }
                if (payload?.email) {
                    const resUpdate2 = await prisma.user.findFirst({
                        where: {
                            id: {
                                not: user_id
                            },
                            email: payload?.email
                        }
                    });
                    if (resUpdate2 && resUpdate2.id && resUpdate2.email === payload.email) {
                        return service_error({ msg: "user email id already exit.", code: 222 });
                    }
                }
                const resUpdate = await prisma.user.update({
                    where: {
                        id: user_id
                    },
                    data: payload
                });
                return service_success(resUpdate);
            } else {
                return service_error("user id is required for update.");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async deactivateUserService(payload: { userId: number }) {
        try {
            const resUpdate = await prisma.user.update({
                where: {
                    id: payload.userId
                },
                data: {
                    account_deleted: true
                }
            })
            return service_success(resUpdate);
        } catch (error) {
            return service_error(error);
        }
    }

    async deactivateUserByNumber(payload: { phone_number: string }) {
        try {
            const now = new Date();
            const res = await prisma.user.findFirst({
                where: {
                    phone_no: payload.phone_number,
                    account_deleted: false
                }
            })

            if (!res) {
                return service_error({ msg: "User not found!", code: 404 });
            }
            if (res.account_deleted) {
                return service_error({ msg: "Account is already deleted.", code: 400 });
            }
            const resUpdate = await prisma.user.update({
                where: {
                    id: res?.id
                },
                data: {
                    account_deleted: true,
                    date_modified: now
                }
            })
            return service_success(resUpdate);

        } catch (error) {
            return service_error(error);
        }
    }

    async getUserService(payload: { page: number, rowsPerPage: number, search: any, role?: any }, userID: number | bigint) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    user: {
                        display_name: {
                            needs: { first_name: true, last_name: true },
                            compute(data) {
                                return `${data.first_name} ${data.last_name}`
                            },
                        },
                    },
                    role: {
                        value: {
                            needs: { id: true },
                            compute(data) {
                                return data.id;
                            },
                        },
                        name: {
                            needs: { label: true },
                            compute(data) {
                                return data.label
                            }
                        }
                    }
                },
            })

            console.log('s: ', payload)
            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.role) {
                conditions.push({
                    role: {
                        label: payload.role
                    }
                });
            }
            if (payload?.search) {
                var str = (payload?.search).trim();
                searchWord = str;
                // searchWord = newStr.join(' | ');

                const isNumber = !isNaN(Number(searchWord));
                conditions.push({
                    OR: [
                        ...(isNumber
                            ? [
                                {
                                    id: {
                                        equals: Number(searchWord),
                                    },
                                },
                            ]
                            : []),
                        { username: { contains: searchWord, mode: "insensitive" } },
                        { email: { contains: searchWord, mode: "insensitive" } },
                        { phone_no: { contains: searchWord, mode: "insensitive" } },
                        { first_name: { contains: searchWord, mode: "insensitive" } },
                        { last_name: { contains: searchWord, mode: "insensitive" } },
                        {
                            AND: [
                                { first_name: { contains: searchWord.split(" ")[0], mode: "insensitive" } },
                                { last_name: { contains: searchWord.split(" ")[1] ?? "", mode: "insensitive" } }
                            ]
                        }
                    ]
                });
            }


            let query: any = null;
            if (payload?.page && payload?.rowsPerPage) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        AND: conditions
                    },
                    select: {
                        // billing: true,
                        // shipping: true,
                        id: true,
                        username: true,
                        email: true,
                        phone_no: true,
                        display_name: true,
                        first_name: true,
                        last_name: true,
                        billing: true,
                        shipping: true,
                        role: {
                            select: {
                                id: true,
                                label: true,
                                value: true,
                                name: true
                            }
                        },
                        date_created: true
                    },
                    orderBy: {
                        date_created: 'desc'
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    select: {
                        // billing: true,
                        // shipping: true,
                        id: true,
                        username: true,
                        email: true,
                        phone_no: true,
                        display_name: true,
                        first_name: true,
                        last_name: true,
                        billing: true,
                        shipping: true,
                        role: {
                            select: {
                                id: true,
                                label: true,
                                value: true,
                                name: true
                            }
                        }
                    },
                    orderBy: {
                        date_created: 'desc'
                    }
                }
            }
            const res = await prisma1.user.findMany(query);
            let r: any[] = [];
            if (res && res?.length) {
                r = res.map((item: any, i: number) => {
                    // console.log("item+++++>>>>>>>>", item);
                    // if (item.first_name === '' && item.last_name === '' && item.display_name === '') {
                    //     if (item?.billing && item?.billing?.length) {
                    //         const firstBilling = item.billing[0];
                    //         const billing = JSON.parse(firstBilling.meta_data);

                    //         const first_name = `${billing.first_name}`
                    //         const last_name = `${billing.first_name}`
                    //         const display_name = `${first_name} ${last_name}`

                    //         item.first_name = first_name;
                    //         item.last_name = last_name;
                    //         item.display_name = display_name;
                    //     }
                    //     console.log("name+++++>>>>>>>>", item.first_name, item.last_name, item.display_name);
                    // }
                    if ((item?.order && item?.order?.length) || (item?.testimonials && item?.testimonials?.length) || (item?.CartItemHolding && item?.CartItemHolding?.length)) {
                        item['delete_permission'] = false;
                    } else {
                        item['delete_permission'] = true;
                    }
                    if (item?.id == userID) {
                        item['delete_permission'] = false;
                    }
                    return item;
                });
            }
            const total = await prisma1.user.count({
                where: {
                    AND: conditions
                }
            });
            return service_success({ user: r, total });
        } catch (error) {
            return service_error(error);
        }
    }

    async getDeletedUsersService(searchTerm: string) {
        try {
            const isPhoneNumberSearch = /^[0-9]{10}$/.test(searchTerm);

            const whereCondition: any = {
                account_deleted: true,
                AND: [
                    {
                        OR: [
                            ...(isPhoneNumberSearch
                                ? [
                                    {
                                        phone_no: {
                                            contains: searchTerm,
                                            mode: 'insensitive',
                                        },
                                    },
                                ]
                                : [
                                    {
                                        first_name: {
                                            contains: searchTerm,
                                            mode: 'insensitive',
                                        },
                                    },
                                    {
                                        last_name: {
                                            contains: searchTerm,
                                            mode: 'insensitive',
                                        },
                                    },
                                    {
                                        email: {
                                            contains: searchTerm,
                                            mode: 'insensitive',
                                        },
                                    },
                                    {
                                        username: {
                                            contains: searchTerm,
                                            mode: 'insensitive',
                                        },
                                    },
                                ]),
                        ],
                    },
                ],
            };
            const resData = await prisma.user.findMany({
                where: whereCondition,
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    username: true,
                    email: true,
                    phone_no: true,
                    date_modified: true,
                    date_modified_gmt: true
                },
            });

            return service_success(resData);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteInactiveUsersService(batchSize) {
        try {
            const expiryDate = subDays(new Date(), 7);
            const usersToDelete = await prisma.user.findMany({
                where: {
                    role_id: 3,
                    date_created: { lt: expiryDate },
                    order: { none: {} },
                },
                select: { id: true },
                orderBy: { id: 'asc' },
                take: batchSize,
            });

            if (usersToDelete.length === 0) {
                return service_error('No inactive guest users found for deletion.');
            }

            const userIds = usersToDelete.map(u => u.id);

            await prisma.$transaction([
                prisma.userFCMToken.deleteMany({ where: { user_id: { in: userIds } } }),
                prisma.userWishList.deleteMany({ where: { user_id: { in: userIds } } }),
                prisma.cart.deleteMany({ where: { customer_id: { in: userIds } } }),
                prisma.abandonedCart.deleteMany({ where: { customer_id: { in: userIds } } }),
                prisma.userBillingAddress.deleteMany({ where: { user_id: { in: userIds } } }),
                prisma.userShippingAddress.deleteMany({ where: { user_id: { in: userIds } } }),
                prisma.user.deleteMany({ where: { id: { in: userIds } } }),
            ]);

            return service_success({ deletedUserIds: userIds });
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserForDropDown(payload: { page: number, rowsPerPage: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    user: {
                        name: {
                            needs: { first_name: true, last_name: true },
                            compute(data) {
                                return `${data.first_name} ${data.last_name}`
                            },
                        },
                        value: {
                            needs: { id: true },
                            compute(data) {
                                return data.id
                            },
                        },
                    }
                },
            })

            const res = await prisma1.user.findMany({
                where: {
                    role_id: { in: [1, 2] },
                },
                skip: (payload?.page - 1) * payload?.rowsPerPage,
                take: payload?.rowsPerPage,
                select: {
                    value: true,
                    name: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    async getTemplatesService() {
        try {
            let getCredentialData = await prisma.adminSetting.findFirst({
                where: {
                    setting_id: "_SMS"
                },
                select: {
                    id: true,
                    setting_id: true,
                    metadata: true
                }
            });
            if (getCredentialData && getCredentialData?.id) {
                let credentialDetail = JSON.parse(getCredentialData?.metadata);
                let apikey = credentialDetail?.apikey;
                const response = await axios.get('https://api.textlocal.in/get_templates/', {
                    params: {
                        apiKey: apikey,
                    },
                });
                console.log(response.data);
                return service_success(response.data);
            }
        } catch (error) {
            console.error('Error:', error);
            return service_error(error);
        }
    };

    async isEmptyMeta(metaData: any) {
        if (!metaData || typeof metaData !== 'object') return true;
        const values = Object.values(metaData);
        const emptyCount = values.filter(val => typeof val === 'string' && val.trim() === '').length;
        console.log(emptyCount >= Math.floor(values.length / 2));
        return emptyCount >= Math.floor(values.length / 2); // Customize threshold if needed
    }


    // async updateAddressService(batch = 0) {
    //     try {
    //         const limit = 100;
    //         const offset = batch * limit;

    //         const customers = await prisma.user.findMany({
    //             where: {
    //                 role: {
    //                     label: 'customer'
    //                 }
    //             },
    //             skip: offset,
    //             take: limit,
    //             include: {
    //                 billing: true,
    //                 shipping: true
    //             }
    //         });

    //         const updates = [];
    //         for (const user of customers) {
    //             const billing = await prisma.userBillingAddress.findMany({
    //                 where: { user_id: user.id },
    //                 take: 1
    //             });
    //             const shipping = await prisma.userShippingAddress.findMany({
    //                 where: { user_id: user.id },
    //                 take: 1
    //             });

    //             let shippingMeta: any = null;
    //             let billingMeta: any = null;

    //             try {
    //                 shippingMeta = shipping[0] ? JSON.parse(shipping[0].meta_data) : null;
    //             } catch (e) {
    //                 console.warn(`Invalid shipping meta for user ID ${user.id}`);
    //             }

    //             try {
    //                 billingMeta = billing[0] ? JSON.parse(billing[0].meta_data) : null;
    //             } catch (e) {
    //                 console.warn(`Invalid billing meta for user ID ${user.id}`);
    //             }

    //             const hasBilling = billing.length > 0 && !(await this.isEmptyMeta(billingMeta));
    //             const hasShipping = shipping.length > 0 && !(await this.isEmptyMeta(shippingMeta));

    //             if (hasShipping && !hasBilling) {
    //                 await prisma.userBillingAddress.create({
    //                     data: {
    //                         user_id: user.id,
    //                         meta_data: shipping[0].meta_data
    //                     }
    //                 });
    //                 console.log(`Created billing address for user ID ${user.id}`);
    //             }
    //             else if (hasBilling && !hasShipping) {
    //                 await prisma.userShippingAddress.create({
    //                     data: {
    //                         user_id: user.id,
    //                         meta_data: billing[0].meta_data
    //                     }
    //                 });
    //                 console.log(`Created shipping address for user ID ${user.id}`);
    //             }
    //             else if (hasBilling && hasShipping && await this.isEmptyMeta(shippingMeta)) {
    //                 await prisma.userShippingAddress.update({
    //                     where: { id: shipping[0].id },
    //                     data: { meta_data: billing[0].meta_data }
    //                 });
    //                 console.log(`Updated empty shipping address from billing for user ID ${user.id}`);
    //             }
    //             else if (hasBilling && hasShipping && await this.isEmptyMeta(billingMeta)) {
    //                 await prisma.userBillingAddress.update({
    //                     where: { id: billing[0].id },
    //                     data: { meta_data: shipping[0].meta_data }
    //                 });
    //                 console.log(`Updated empty billing address from shipping for user ID ${user.id}`);
    //             }
    //         }

    //         await prisma.$transaction(updates);

    //         return service_success({ message: `${updates.length} addresses updated successfully.` });
    //     } catch (error) {
    //         console.error('Error:', error);
    //         return service_error(error);
    //     }
    // }

    async updateAddressService(batch = 0) {
        try {
            const limit = 100;
            const offset = batch * limit;

            const customers = await prisma.user.findMany({
                where: {
                    role: {
                        label: 'customer'
                    }
                },
                include: {
                    billing: true,
                    shipping: true
                }
            });

            for (const user of customers) {
                const billing = await prisma.userBillingAddress.findMany({
                    where: { user_id: user.id },
                    take: 1
                });
                const shipping = await prisma.userShippingAddress.findMany({
                    where: { user_id: user.id },
                    take: 1
                });

                const hasBilling = billing.length > 0 && billing[0]?.meta_data;
                const hasShipping = shipping.length > 0 && shipping[0]?.meta_data;

                if (hasShipping && !hasBilling) {
                    if (billing.length === 0) {
                        const bill = await prisma.userBillingAddress.create({
                            data: {
                                user_id: user.id,
                                meta_data: shipping[0].meta_data
                            }
                        });
                        console.log("bill+++++>>>>", bill);
                    } else {
                        // Billing exists but meta_data is empty
                        await prisma.userBillingAddress.update({
                            where: { id: billing[0].id },
                            data: { meta_data: shipping[0].meta_data }
                        });
                        console.log(`Updated empty billing address from shipping for user ID ${user.id}`);
                    }
                }

                else if (hasBilling && !hasShipping) {
                    if (shipping.length === 0) {
                        await prisma.userShippingAddress.create({
                            data: {
                                user_id: user.id,
                                meta_data: billing[0].meta_data
                            }
                        });
                        console.log(`Created shipping address from billing for user ID ${user.id}`);
                    } else {
                        await prisma.userShippingAddress.update({
                            where: { id: shipping[0].id },
                            data: { meta_data: billing[0].meta_data }
                        });
                        console.log(`Updated empty shipping address from billing for user ID ${user.id}`);
                    }
                }
            }

            return service_success({ message: `Address update completed successfully.` });
        } catch (error) {
            console.error('Error:', error);
            return service_error(error);
        }
    }


    // async updateAddressService(batch = 0) {
    //     try {
    //         const limit = 100;
    //         const offset = batch * limit;

    //         const customers = await prisma.user.findMany({
    //             where: {
    //                 role: {
    //                     label: 'customer'
    //                 }
    //             },
    //             skip: offset,
    //             take: limit,
    //             include: {
    //                 billing: true,
    //                 shipping: true
    //             }
    //         });

    //         const updates = [];
    //         for (const user of customers) {
    //             const billing = await prisma.userBillingAddress.findMany({
    //                 where: { user_id: user.id },
    //                 take: 1
    //             });
    //             const shipping = await prisma.userShippingAddress.findMany({
    //                 where: { user_id: user.id },
    //                 take: 1
    //             });

    //             let shippingMeta: any = null;
    //             let billingMeta: any = null;

    //             try {
    //                 shippingMeta = shipping[0] ? JSON.parse(shipping[0].meta_data) : null;
    //             } catch (e) {
    //                 console.warn(`Invalid shipping meta for user ID ${user.id}`);
    //             }

    //             try {
    //                 billingMeta = billing[0] ? JSON.parse(billing[0].meta_data) : null;
    //             } catch (e) {
    //                 console.warn(`Invalid billing meta for user ID ${user.id}`);
    //             }

    //             const hasBilling = billing.length > 0 && !(await this.isEmptyMeta(billingMeta));
    //             const hasShipping = shipping.length > 0 && !(await this.isEmptyMeta(shippingMeta));

    //             if (hasShipping && !hasBilling) {
    //                 if (billing.length === 0) {
    //                     await prisma.userBillingAddress.create({
    //                         data: {
    //                             user_id: user.id,
    //                             meta_data: shipping[0].meta_data
    //                         }
    //                     });
    //                     console.log(`Created billing address from shipping for user ID ${user.id}`);
    //                 } else {
    //                     // Billing exists but empty, so update
    //                     await prisma.userBillingAddress.update({
    //                         where: { id: billing[0].id },
    //                         data: { meta_data: shipping[0].meta_data }
    //                     });
    //                     console.log(`Updated empty billing address from shipping for user ID ${user.id}`);
    //                 }
    //             }
    //             else if (hasBilling && !hasShipping) {
    //                 await prisma.userShippingAddress.update({
    //                     where: { id: shipping[0]?.id ?? 0 },
    //                     data: { meta_data: billing[0].meta_data }
    //                 });
    //                 console.log(`Updated empty shipping address from billing for user ID ${user.id}`);
    //             }
    //             else if (hasBilling && hasShipping && await this.isEmptyMeta(shippingMeta)) {
    //                 await prisma.userShippingAddress.update({
    //                     where: { id: shipping[0].id },
    //                     data: { meta_data: billing[0].meta_data }
    //                 });
    //                 console.log(`Updated empty shipping address from billing for user ID ${user.id}`);
    //             }
    //             else if (hasBilling && hasShipping && await this.isEmptyMeta(billingMeta)) {
    //                 await prisma.userBillingAddress.update({
    //                     where: { id: billing[0].id },
    //                     data: { meta_data: shipping[0].meta_data }
    //                 });
    //                 console.log(`Updated empty billing address from shipping for user ID ${user.id}`);
    //             }
    //         }

    //         await prisma.$transaction(updates);

    //         return service_success({ message: `${updates.length} addresses updated successfully.` });
    //     } catch (error) {
    //         console.error('Error:', error);
    //         return service_error(error);
    //     }
    // }




    async getUserByIdService(id: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    role: {
                        value: {
                            needs: { id: true },
                            compute(data) {
                                return data.id;
                            },
                        },
                        name: {
                            needs: { label: true },
                            compute(data) {
                                return data.label
                            }
                        }
                    }
                },
            })
            const res = await prisma1.user.findFirst({
                where: {
                    id: Number(id)
                },
                select: {
                    id: true,
                    username: true,
                    role: {
                        select: {
                            value: true,
                            name: true,
                            id: true,
                            label: true
                        }
                    },
                    first_name: true,
                    last_name: true,
                    email: true,
                    phone_no: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // async deleteMultipleUserService(payload: {user_ids: []}) {
    //     try {
    //         let totalUserDeleted = 0;

    //         if (payload?.user_ids && payload?.user_ids?.length) {
    //             for (let user_id of payload?.user_ids) {
    //                 let checkUserOrder = await prisma.user.findFirst({
    //                     where: {
    //                         id: user_id
    //                     },
    //                     select: {
    //                         order: {
    //                             select: {
    //                                 id: true
    //                             }
    //                         }
    //                     }
    //                 });

    //                 if (!checkUserOrder?.order?.length) {

    //                     await prisma.cart.deleteMany({
    //                         where: {
    //                             customer_id: user_id
    //                         }
    //                     });

    //                     await prisma.abandonedCart.deleteMany({
    //                         where: {
    //                             customer_id: user_id,
    //                         },
    //                     });

    //                     await prisma.testimonial.deleteMany({
    //                         where: {
    //                             customer_id: user_id
    //                         }
    //                     });

    //                     await prisma.userWishList.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.userReview.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.cartItemHolding.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.walletTransaction.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.wallet.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.blog.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.userToken.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.notifyMe.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.userSetting.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.userShippingAddress.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     await prisma.userBillingAddress.deleteMany({
    //                         where: {
    //                             user_id: user_id
    //                         }
    //                     });

    //                     let usrDelete = await prisma.user.delete({
    //                         where: {
    //                             id: user_id
    //                         }
    //                     });

    //                     if (usrDelete?.id) {
    //                         totalUserDeleted++;
    //                     }
    //                 }
    //                 else {
    //                     return service_error("Cannot be deleted. User(s) have placed an order.");
    //                 }
    //             }
    //         }
    //         return service_success({ total_deleted_item: totalUserDeleted });
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }


    async deleteMultipleUserService(payload: { user_ids: number[] }) {
        try {
            let totalUserDeleted = 0;
            let deletedUsers: number[] = [];
            let nonDeletedUsers: number[] = [];

            if (payload?.user_ids && payload?.user_ids.length) {
                const usersWithOrders = await prisma.user.findMany({
                    where: {
                        id: { in: payload.user_ids }
                    },
                    select: {
                        id: true,
                        order: {
                            select: { id: true }
                        }
                    }
                });
                const usersToDelete = usersWithOrders.filter(user => !user.order.length);
                const usersWithOrdersIds = usersWithOrders.filter(user => user.order.length).map(user => user.id);
                if (!usersToDelete.length) {
                    return service_error("Cannot be deleted. User(s) have placed an order.");
                }

                const usersToDeleteIds = usersToDelete.map(user => user.id);

                await Promise.all(usersToDeleteIds.map(async (user_id) => {
                    const get = await prisma.user.findUnique({ where: { id: user_id } });

                    await prisma.cart.deleteMany({ where: { customer_id: user_id } });
                    await prisma.abandonedCart.deleteMany({ where: { customer_id: user_id } });
                    await prisma.testimonial.deleteMany({ where: { customer_id: user_id } });
                    await prisma.userWishList.deleteMany({ where: { user_id: user_id } });
                    await prisma.userReview.deleteMany({ where: { user_id: user_id } });
                    await prisma.cartItemHolding.deleteMany({ where: { user_id: user_id } });
                    await prisma.walletTransaction.deleteMany({ where: { user_id: user_id } });
                    await prisma.wallet.deleteMany({ where: { user_id: user_id } });
                    await prisma.blog.deleteMany({ where: { user_id: user_id } });
                    await prisma.userToken.deleteMany({ where: { user_id: user_id } });
                    await prisma.notifyMe.deleteMany({ where: { user_id: user_id } });
                    await prisma.userSetting.deleteMany({ where: { user_id: user_id } });
                    await prisma.userShippingAddress.deleteMany({ where: { user_id: user_id } });
                    await prisma.userBillingAddress.deleteMany({ where: { user_id: user_id } });
                    await prisma.userFCMToken.deleteMany({ where: { user_id: user_id } })

                    let usrDelete = await prisma.user.delete({ where: { id: user_id } });
                    if (usrDelete?.id) {
                        totalUserDeleted++;
                        deletedUsers.push(Number(user_id));
                        if (get) {
                            await prisma.adminLog.create({
                                data: {
                                    note: `User deleted by Admin. id: #(${get?.id}), phone: (${get?.phone_no ?? 'N/A'})`,
                                    field: "user",
                                    status: "deleted"
                                }
                            });
                        }
                    }
                }));

                return service_success({
                    total_deleted: totalUserDeleted,
                    deleted_users: deletedUsers,
                    non_deleted_users: usersWithOrdersIds,
                    message: usersWithOrdersIds.length
                        ? "Some users were not deleted because they have placed orders."
                        : "User(s) deleted successfully."
                });
            }

            return service_error("No valid user IDs provided.");
        } catch (error) {
            return service_error(error);
        }
    }


    async addUserShippingAddresseService(payload: { user_id: number, shipping_address: any, user_data: any }) {
        try {
            console.log('->>>add:', payload?.user_data)
            if (payload?.user_data && payload?.user_data?.role && payload?.user_data?.role?.label == 'guest') {
                if (payload?.shipping_address && payload?.shipping_address?.phone != '' && payload?.shipping_address?.email != '') {
                    let checkExistingUserEmail = await prisma.user.count({
                        where: {
                            email: payload?.shipping_address?.email
                        }
                    });

                    let checkExistingUserPhone = await prisma.user.count({
                        where: {
                            phone_no: payload?.shipping_address?.phone
                        }
                    });

                    if (checkExistingUserPhone || checkExistingUserEmail) {
                        let data = {};
                        if (checkExistingUserEmail) {
                            data = { ...data, email: "Email is already exist. Try with another one." };
                        }

                        if (checkExistingUserPhone) {
                            data = { ...data, phone: "Phone no is already exist. Try with another one." }
                        }

                        return service_error(data);
                    } else {
                        const res = await prisma.userShippingAddress.create({
                            data: {
                                user_id: payload?.user_id,
                                meta_data: JSON.stringify(payload?.shipping_address)
                            }
                        })
                        return service_success(res);
                    }
                } else {
                    return service_error("please provide mandatory fields!");
                }
            } else {
                const res = await prisma.userShippingAddress.create({
                    data: {
                        user_id: payload?.user_id,
                        meta_data: JSON.stringify(payload?.shipping_address)
                    }
                });

                if (res && res?.id && payload?.shipping_address?.default) {
                    let otherShippingAddresses = await prisma.userShippingAddress.findMany({
                        where: {
                            id: {
                                notIn: [res?.id]
                            },
                            user_id: res?.user_id
                        }
                    });

                    if (otherShippingAddresses && otherShippingAddresses?.length) {
                        for (let addresses of otherShippingAddresses) {
                            let metaData = JSON.parse(addresses?.meta_data);

                            await prisma.userShippingAddress.updateMany({
                                where: {
                                    id: addresses?.id
                                },
                                data: {
                                    meta_data: JSON.stringify({ ...metaData, default: false })
                                }
                            })
                        }
                    }
                    console.log('otherShippingAddresses', otherShippingAddresses?.length)
                }
                return service_success(res);
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateUserShippingAddresseService(payload: { shipping_id: number, shipping_address: any }) {
        try {
            const res = await prisma.userShippingAddress.update({
                where: {
                    id: payload?.shipping_id
                },
                data: {
                    meta_data: JSON.stringify(payload?.shipping_address)
                }
            })

            if (res && res?.id && payload?.shipping_address?.default) {
                let otherShippingAddresses = await prisma.userShippingAddress.findMany({
                    where: {
                        id: {
                            notIn: [payload?.shipping_id]
                        },
                        user_id: res?.user_id
                    }
                })

                if (otherShippingAddresses && otherShippingAddresses?.length) {
                    for (let addresses of otherShippingAddresses) {
                        let metaData = JSON.parse(addresses?.meta_data);

                        await prisma.userShippingAddress.updateMany({
                            where: {
                                id: addresses?.id
                            },
                            data: {
                                meta_data: JSON.stringify({ ...metaData, default: false })
                            }
                        })
                    }
                }
                console.log('otherShippingAddresses', otherShippingAddresses?.length)
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteUserShippingAddresseService(payload: { shipping_id: number }) {
        try {
            const res = await prisma.userShippingAddress.delete({
                where: {
                    id: payload?.shipping_id
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserShippingAddressesService(userId: number) {
        try {
            const res = await prisma.user.findMany({
                where: {
                    id: userId
                },
                select: {
                    id: true,
                    shipping: {
                        select: {
                            id: true,
                            meta_data: true
                        }
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async addUserBillingAddresseService(payload: { user_id: number, billing_address: any }) {
        try {
            const billing = await prisma.userBillingAddress.findFirst({
                where: {
                    user_id: payload.user_id
                }
            })
            if (billing) {
                return service_error("User already have billing address.");
            }
            const res = await prisma.userBillingAddress.create({
                data: {
                    user_id: payload?.user_id,
                    meta_data: JSON.stringify(payload?.billing_address)
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateUserBillingAddresseService(payload: { billing_id: number, billing_address: any }) {
        try {
            const res = await prisma.userBillingAddress.update({
                where: {
                    id: payload?.billing_id
                },
                data: {
                    meta_data: JSON.stringify(payload?.billing_address)
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteUserBillingAddresseService(payload: { billing_id: number }) {
        try {
            const res = await prisma.userBillingAddress.delete({
                where: {
                    id: payload?.billing_id
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserBillingAddressesService(userId: number) {
        try {
            const res = await prisma.user.findMany({
                where: {
                    id: userId
                },
                select: {
                    id: true,
                    billing: {
                        select: {
                            id: true,
                            meta_data: true
                        }
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async checkUserCredentialService(credential: string) {
        try {
            const res = await prisma.user.findFirst({
                where: {
                    account_deleted: false,
                    OR: [
                        {
                            email: credential
                        },
                        {
                            phone_no: credential
                        }
                    ]
                },
                select: {
                    id: true,
                    password: true,
                    email: true,
                    phone_no: true,
                    username: true,
                    role: {
                        select: {
                            id: true,
                            label: true
                        }
                    },
                    first_name: true,
                    last_name: true
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async checkGuestUserDetailsService(guest_id: number) {
        try {
            const res = await prisma.user.count({
                where: {
                    id: guest_id
                }
            });

            return service_success({ count: res });
        } catch (error) {
            return service_error(error);
        }
    }

    async checkGuestCart(guest_id: number) {
        try {
            const res = await prisma.cart.count({
                where: {
                    customer_id: guest_id
                }
            });

            return service_success({ count: res });
        } catch (error) {
            return service_error(error);
        }
    }


    async deleteGuestRelatedUserData(guest_id: number) {
        try {

            let cart = await prisma.cart.deleteMany({
                where: {
                    customer_id: guest_id
                }
            });

            let userBilling = await prisma.userBillingAddress.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            let userShipping = await prisma.userShippingAddress.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            let userWallet = await prisma.wallet.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            let userNotifyMe = await prisma.notifyMe.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            let userWishList = await prisma.userWishList.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            let blog = await prisma.blog.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            let cartItemHolding = await prisma.cartItemHolding.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            let userReview = await prisma.userReview.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            let userUsageCoupon = await prisma.userUsageCoupon.deleteMany({
                where: {
                    user_id: guest_id
                }
            });

            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteGuestUserDataService(guest_id: number) {
        try {
            if (guest_id != undefined && guest_id != null) {
                await prisma.user.deleteMany({
                    where: {
                        id: guest_id
                    }
                });
            }

            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }

    // async transferGuestCartItemToLogedinUser(logged_user_id: any, guest_user_id: any) {
    //     try {
    //         if (guest_user_id != undefined && guest_user_id != null && guest_user_id != '') {
    //             const res = await prisma.cart.findMany({
    //                 where: {
    //                     customer_id: guest_user_id
    //                 },
    //                 select: {
    //                     quantity: true,
    //                     customer_id: true,
    //                     product_id: true,
    //                     variation_id: true,
    //                     bundle_id: true,
    //                 }
    //             });


    //             if (res && res?.length) {
    //                 for (let transfer of res) {
    //                     let checkLoggedUserProduct = await prisma.cart.count({
    //                         where: {
    //                             customer_id: logged_user_id,
    //                             product_id: transfer?.product_id
    //                         }
    //                     })

    //                     if (checkLoggedUserProduct) {
    //                         let loggedInUserData = await prisma.cart.findFirst({
    //                             where: {
    //                                 customer_id: logged_user_id,
    //                                 product_id: transfer?.product_id
    //                             },
    //                             select: {
    //                                 bundle_id: true,
    //                                 variation_id: true,
    //                                 quantity: true
    //                             }
    //                         })

    //                         let guestUserData = await prisma.cart.findFirst({
    //                             where: {
    //                                 customer_id: guest_user_id,
    //                                 product_id: transfer?.product_id
    //                             },
    //                             select: {
    //                                 bundle_id: true,
    //                                 variation_id: true,
    //                                 quantity: true
    //                             }
    //                         })

    //                         let loggedInProductQuantity = loggedInUserData?.quantity ? +loggedInUserData?.quantity : 0;

    //                         let guestProductQuantity = guestUserData?.quantity ? +guestUserData?.quantity : 0;

    //                         // quantity check
    //                         let productData = await prisma.product.findFirst({
    //                             where: {
    //                                 id: transfer?.product_id
    //                             },
    //                             select: {
    //                                 id: true,
    //                                 stock_quantity: true,
    //                                 manage_stock: true,
    //                                 type: true,
    //                                 variations: {
    //                                     select: {
    //                                         id: true,
    //                                         manage_stock: true,
    //                                         stock_quantity: true
    //                                     }
    //                                 }
    //                             }
    //                         })

    //                         if (guestUserData?.variation_id) {
    //                             let totalProductQuantity = loggedInProductQuantity + guestProductQuantity;

    //                             if (productData && productData?.variations && productData?.variations?.length) {
    //                                 for (let variation of productData?.variations) {
    //                                     if (+(variation?.id.toString()) == +(guestUserData?.variation_id.toString())) {
    //                                         let variationStockQuantity = variation?.stock_quantity ? +variation?.stock_quantity : 0;

    //                                         let checkLoggedUserVariationProduct = await prisma.cart.count({
    //                                             where: {
    //                                                 AND: [
    //                                                     {
    //                                                         customer_id: logged_user_id
    //                                                     },
    //                                                     {
    //                                                         product_id: transfer?.product_id
    //                                                     },
    //                                                     {
    //                                                         variation_id: +(variation?.id.toString())
    //                                                     }
    //                                                 ]
    //                                             }
    //                                         });

    //                                         if (checkLoggedUserVariationProduct) {
    //                                             if (variation?.manage_stock) {
    //                                                 if (variationStockQuantity >= totalProductQuantity) {
    //                                                     await prisma.cart.updateMany({
    //                                                         where: {
    //                                                             AND: [
    //                                                                 {
    //                                                                     customer_id: logged_user_id
    //                                                                 },
    //                                                                 {
    //                                                                     product_id: transfer?.product_id
    //                                                                 },
    //                                                                 {
    //                                                                     variation_id: +(variation?.id.toString())
    //                                                                 }
    //                                                             ]
    //                                                         },
    //                                                         data: {
    //                                                             quantity: totalProductQuantity
    //                                                         }
    //                                                     })
    //                                                 } else if (variationStockQuantity < totalProductQuantity && variationStockQuantity != 0) {
    //                                                     await prisma.cart.updateMany({
    //                                                         where: {
    //                                                             AND: [
    //                                                                 {
    //                                                                     customer_id: logged_user_id
    //                                                                 },
    //                                                                 {
    //                                                                     product_id: transfer?.product_id
    //                                                                 },
    //                                                                 {
    //                                                                     variation_id: +(variation?.id.toString())
    //                                                                 }
    //                                                             ]
    //                                                         },
    //                                                         data: {
    //                                                             quantity: variationStockQuantity
    //                                                         }
    //                                                     })
    //                                                 } else if (variationStockQuantity == 0) {
    //                                                     await prisma.cart.deleteMany({
    //                                                         where: {
    //                                                             AND: [
    //                                                                 {
    //                                                                     customer_id: logged_user_id
    //                                                                 },
    //                                                                 {
    //                                                                     product_id: transfer?.product_id
    //                                                                 },
    //                                                                 {
    //                                                                     variation_id: +(variation?.id.toString())
    //                                                                 }
    //                                                             ]
    //                                                         }
    //                                                     })
    //                                                 } else { }
    //                                             } else {
    //                                                 await prisma.cart.updateMany({
    //                                                     where: {
    //                                                         AND: [
    //                                                             {
    //                                                                 customer_id: logged_user_id
    //                                                             },
    //                                                             {
    //                                                                 product_id: transfer?.product_id
    //                                                             },
    //                                                             {
    //                                                                 variation_id: +(variation?.id.toString())
    //                                                             }
    //                                                         ]
    //                                                     },
    //                                                     data: {
    //                                                         quantity: totalProductQuantity
    //                                                     }
    //                                                 })
    //                                             }

    //                                             // delete guest user data
    //                                             await prisma.cart.deleteMany({
    //                                                 where: {
    //                                                     AND: [
    //                                                         {
    //                                                             customer_id: guest_user_id
    //                                                         },
    //                                                         {
    //                                                             product_id: transfer?.product_id
    //                                                         }
    //                                                     ]
    //                                                 }
    //                                             })
    //                                         } else {
    //                                             await prisma.cart.updateMany({
    //                                                 where: {
    //                                                     AND: [
    //                                                         {
    //                                                             customer_id: guest_user_id
    //                                                         },
    //                                                         {
    //                                                             product_id: transfer?.product_id
    //                                                         },
    //                                                         {
    //                                                             variation_id: +(variation?.id.toString())
    //                                                         }
    //                                                     ]
    //                                                 },
    //                                                 data: {
    //                                                     customer_id: logged_user_id
    //                                                 }
    //                                             })
    //                                         }

    //                                     }
    //                                 }
    //                             }

    //                             await prisma.cart.deleteMany({
    //                                 where: {
    //                                     AND: [
    //                                         {
    //                                             customer_id: guest_user_id
    //                                         },
    //                                         {
    //                                             product_id: transfer?.product_id
    //                                         },
    //                                         {
    //                                             variation_id: +(guestUserData?.variation_id.toString())
    //                                         }
    //                                     ]
    //                                 }
    //                             });

    //                         }
    //                         else if (guestUserData?.bundle_id) {

    //                         }
    //                         else {
    //                             let totalProductQuantity = loggedInProductQuantity + guestProductQuantity;
    //                             let stockQuantity = productData?.stock_quantity ? +productData?.stock_quantity : 0;
    //                             if (productData?.manage_stock) {
    //                                 if (stockQuantity >= totalProductQuantity) {
    //                                     await prisma.cart.updateMany({
    //                                         where: {
    //                                             AND: [
    //                                                 {
    //                                                     customer_id: logged_user_id
    //                                                 },
    //                                                 {
    //                                                     product_id: transfer?.product_id
    //                                                 }
    //                                             ]
    //                                         },
    //                                         data: {
    //                                             quantity: totalProductQuantity
    //                                         }
    //                                     })
    //                                 } else if (stockQuantity < totalProductQuantity && stockQuantity != 0) {
    //                                     await prisma.cart.updateMany({
    //                                         where: {
    //                                             AND: [
    //                                                 {
    //                                                     customer_id: logged_user_id
    //                                                 },
    //                                                 {
    //                                                     product_id: transfer?.product_id
    //                                                 }
    //                                             ]
    //                                         },
    //                                         data: {
    //                                             quantity: stockQuantity
    //                                         }
    //                                     })
    //                                 } else if (stockQuantity == 0) {
    //                                     await prisma.cart.deleteMany({
    //                                         where: {
    //                                             AND: [
    //                                                 {
    //                                                     customer_id: logged_user_id
    //                                                 },
    //                                                 {
    //                                                     product_id: transfer?.product_id
    //                                                 }
    //                                             ]
    //                                         }
    //                                     })
    //                                 } else { }
    //                             } else {
    //                                 await prisma.cart.updateMany({
    //                                     where: {
    //                                         AND: [
    //                                             {
    //                                                 customer_id: logged_user_id
    //                                             },
    //                                             {
    //                                                 product_id: transfer?.product_id
    //                                             }
    //                                         ]
    //                                     },
    //                                     data: {
    //                                         quantity: totalProductQuantity
    //                                     }
    //                                 })
    //                             }

    //                             await prisma.cart.deleteMany({
    //                                 where: {
    //                                     AND: [
    //                                         {
    //                                             customer_id: guest_user_id
    //                                         },
    //                                         {
    //                                             product_id: transfer?.product_id
    //                                         }
    //                                     ]
    //                                 }
    //                             });
    //                         }

    //                         // await prisma.cart.updateMany({
    //                         //     where: {
    //                         //         AND: [
    //                         //             {
    //                         //                 customer_id: logged_user_id
    //                         //             },
    //                         //             {
    //                         //                 product_id: transfer?.product_id
    //                         //             }
    //                         //         ]
    //                         //     },
    //                         //     data: {
    //                         //         quantity: loggedInProductQuantity + guestProductQuantity
    //                         //     }
    //                         // })



    //                     } else {
    //                         await prisma.cart.updateMany({
    //                             where: {
    //                                 AND: [
    //                                     {
    //                                         customer_id: guest_user_id
    //                                     },
    //                                     {
    //                                         product_id: transfer?.product_id
    //                                     }
    //                                 ]
    //                             },
    //                             data: {
    //                                 customer_id: logged_user_id
    //                             }
    //                         })
    //                     }
    //                 }
    //             }


    //             return service_success("");
    //         } else {
    //             return service_success("")
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async transferGuestCartItemToLogedinUser(logged_user_id: any, guest_user_id: any) {
        try {
            if (!guest_user_id) return;

            // 1. FETCH CARTS
            const guestCart = await prisma.cart.findMany({
                where: { customer_id: guest_user_id },
                select: { id: true, quantity: true, product_id: true, variation_id: true, bundle_id: true }
            });

            const loggedCart = await prisma.cart.findMany({
                where: { customer_id: logged_user_id },
                select: { id: true, quantity: true, product_id: true, variation_id: true, bundle_id: true }
            });

            // 2. LOOP THROUGH GUEST CART
            for (const guestItem of guestCart) {
                // FIND MATCHING ITEM IN LOGGED CART
                let bundle_size = 1
                if (guestItem.bundle_id !== null) {
                    const bundleData = await prisma.productBundle.findUnique({
                        where: {
                            id: guestItem.bundle_id
                        }
                    })
                    bundle_size = bundleData?.bundle_size
                }

                const match = loggedCart.find(loggedItem =>
                    loggedItem.product_id === guestItem.product_id &&
                    (
                        // SIMPLE PRODUCT (NO variation or bundle)
                        (!guestItem.variation_id && !guestItem.bundle_id &&
                            !loggedItem.variation_id && !loggedItem.bundle_id)
                        ||

                        // VARIATION PRODUCT
                        (guestItem.variation_id &&
                            guestItem.variation_id === loggedItem.variation_id &&
                            !guestItem.bundle_id && !loggedItem.bundle_id)
                        ||

                        // BUNDLE PRODUCT
                        (guestItem.bundle_id &&
                            guestItem.bundle_id === loggedItem.bundle_id)
                    )
                );

                if (match) {
                    // -----------------------------------
                    // 3. UPDATE LOGGED-IN USER CART ITEM
                    // -----------------------------------
                    await cartService.updateCartService2({
                        cart_id: Number(match.id),
                        quantity: guestItem.quantity, // ADD guest quantity
                        increase: true,
                        userId: logged_user_id,
                        bundle_id: match.bundle_id ?? undefined
                    });

                } else {
                    // -----------------------------------
                    // 4. CREATE NEW CART ITEM
                    // -----------------------------------
                    await cartService.createCartService2({
                        customer_id: logged_user_id,
                        product_id: guestItem.product_id,
                        variation_id: guestItem.variation_id,
                        bundle_id: guestItem.bundle_id,
                        quantity: guestItem.bundle_id !== null
                            ? Math.round(guestItem.quantity / bundle_size)
                            : guestItem.quantity
                    });
                }
            }

            // Delete guest cart after transfer (optional)
            await prisma.cart.deleteMany({ where: { customer_id: guest_user_id } });
            await prisma.abandonedCart.deleteMany({ where: { customer_id: guest_user_id } });
            await prisma.cartItemHolding.deleteMany({ where: { user_id: guest_user_id } });
            return service_success(true);
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserDetailsService(userId: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    user: {
                        avatar_url: {
                            needs: { id: true, avatar_url: true },
                            compute(src) {
                                // if (src.avatar_url != null && src.avatar_url != '' && src.avatar_url != undefined) {
                                //     return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}/${src.avatar_url}`
                                // }
                                // return null;

                                if (src.avatar_url != null && src.avatar_url != '' && src.avatar_url != undefined) {
                                    const localPath = path.join(`${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}`, src.avatar_url);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}/${src.avatar_url}`
                                } else {
                                    return ``;
                                }
                            }
                        },
                    }
                },
            });
            const res = await prisma1.user.findFirst({
                where: {
                    id: userId,
                    account_deleted: false
                },
                select: {
                    id: true,
                    username: true,
                    first_name: true,
                    last_name: true,
                    email: true,
                    phone_no: true,
                    avatar_url: true,
                    display_name: true,
                    role: {
                        select: {
                            label: true
                        }
                    }
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateAdminProfile(userId: number, updatedata: any) {
        try {
            // const prisma1 = prisma.$extends({
            //     result: {
            //         user: {
            //             avatar_url: {
            //                 needs: { id: true, avatar_url: true },
            //                 compute(src) {
            //                     // if (src.avatar_url != null && src.avatar_url != '' && src.avatar_url != undefined) {
            //                     //     return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}/${src.avatar_url}`
            //                     // }
            //                     // return null;

            //                     if (src.avatar_url != null && src.avatar_url != '' && src.avatar_url != undefined) {
            //                         const localPath = path.join(`${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}`, src.avatar_url);
            //                         if (!fs.existsSync(localPath)) {
            //                             return ``;
            //                         }
            //                         return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}/${src.avatar_url}`
            //                     } else {
            //                         return ``;
            //                     }
            //                 }
            //             },
            //         }
            //     },
            // });

            await prisma.user.update({
                where: { id: userId },
                data: {
                    ...(updatedata.first_name && { first_name: updatedata.first_name }),
                    ...(updatedata.last_name && { last_name: updatedata.last_name }),
                    ...(updatedata.phone_no && { phone_no: updatedata.phone_no }),
                    ...(updatedata.display_name && { display_name: updatedata.display_name }),
                    ...(updatedata.email && { email: updatedata.email }),
                    ...(updatedata.username && { username: updatedata.username })
                }
            });


            const res = await prisma.user.findFirst({
                where: {
                    id: userId,
                    account_deleted: false
                },
                select: {
                    id: true,
                    username: true,
                    first_name: true,
                    last_name: true,
                    email: true,
                    phone_no: true,
                    avatar_url: true,
                    display_name: true,
                    role: {
                        select: {
                            label: true
                        }
                    }
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserByCredentialService(phone?: string, email?: string, id?: string) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    user: {
                        avatar_url: {
                            needs: { id: true, avatar_url: true },
                            compute(src) {
                                if (src.avatar_url != null && src.avatar_url != '' && src.avatar_url != undefined) {
                                    const localPath = path.join(`${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}`, src.avatar_url);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}/${src.avatar_url}`
                                } else {
                                    return ``;
                                }
                            }
                        },
                    }
                },
            });

            // if (phone !== null || phone !== undefined) {
            //     const userByPhone = await prisma1.user.findFirst({
            //         where: {
            //             phone_no: phone,
            //             account_deleted: false
            //         }
            //     })
            //     return service_success(userByPhone);
            // }
            // else if (email !== null || email !== undefined) {
            //     const userByEmail = await prisma1.user.findFirst({
            //         where: {
            //             email: email,
            //             account_deleted: false
            //         }
            //     })
            //     return service_success(userByEmail);
            // } else if (id !== null || id !== undefined) {
            //     const userById = await prisma1.user.findFirst({
            //         where: {
            //             id: BigInt(id),
            //             account_deleted: false
            //         }
            //     })
            //     return service_success(userById);
            // }
            const whereClause: any = { account_deleted: false };

            if (phone) whereClause.phone_no = phone;
            else if (email) whereClause.email = email;
            else if (id) whereClause.id = BigInt(id);
            else return service_success(null);

            const user = await prisma1.user.findFirst({
                where: whereClause,
                include: {
                    role: {
                        select: {
                            label: true
                        }
                    },
                },
            });

            // console.log("user++++++>>++<<", user);

            return service_success(user);
        } catch (error) {
            return service_error(error);
        }
    }
    async setResetTokenService(email_id: string) {
        try {
            // const check_email = await prisma.user.findFirst({
            //     where: {
            //         email: email_id,
            //         role: {
            //             id: 2,
            //             label: 'admin'
            //         }
            //     }
            // })
            // if (!check_email) {
            //     return service_error("This is not a valid admin email address.")
            // }
            const token = randomBytes(16).toString('base64')
                .replace(/\+/g, '-')
                .replace(/\//g, '_')
                .replace(/=+$/, '');
            // console.log("token---", token);
            const createdAt = new Date();
            const expiredAt = new Date(createdAt.getTime() + 5 * 60 * 1000);
            const setToken = await prisma.resetPassword.create({
                data: {
                    email: email_id,
                    token: token,
                    created_at: createdAt,
                    expired_at: expiredAt
                }
            })
            const url = `${process.env.WEB_BASE_PATH}/admin/reset?reset_password_token=${token}`
            // console.log("url--------->>>>>>>>", url);

            const subject = "Reset password instructions";
            const body = `
            <p>Hey,</p>
            <p>You requested a link to reset your password for Pinkpaws. Use the link below to login and set a new password.</p>
            <p><a href="${url}" style="color:rgb(14, 109, 252); text-decoration: none; font-weight: bold;">Change my password for Pinkpaws</a></p>
            <p>This link will expire in 5 minutes. For you security, do not share this link.</p>
            <p>If you didn't request this, please ignore this email.</p>
            <p>Your password won't change until you access the link above and create a new one.</p>
            <p>— Pinkpaws Team</p>
        `; await sendEmailToCustomer(email_id, subject, body);
            return service_success(null);
        } catch (error) {
            return service_error(error);
        }
    }

    async resetPasswordService(token: any, new_password: string) {
        try {
            const tokenRecord = await prisma.resetPassword.findFirst({
                where: {
                    token: token
                },
                select: {
                    id: true,
                    email: true,
                    token_used: true,
                    expired_at: true
                }
            });

            if (tokenRecord) {
                if (new Date() > tokenRecord?.expired_at) {
                    return service_error("Token has expired.");
                }
                if (tokenRecord?.token_used) {
                    return service_error("Token already used.");
                }
                const hashedPassword = await bcrypt.hash(new_password, 10)
                // console.log("hashedPassword---------->>>>>>>>>>>", hashedPassword);
                const valid_admin_email = await prisma.user.findFirst({
                    where: {
                        email: tokenRecord.email,
                        role: {
                            id: 2,
                            label: 'admin'
                        }
                    },
                    select: {
                        id: true
                    }
                })

                if (!valid_admin_email) {
                    return service_error("Given email address is not a valid admin email address")
                }

                await prisma.user.update({
                    where: {
                        id: valid_admin_email?.id
                    },
                    data: {
                        password: hashedPassword
                    },
                });
                await prisma.resetPassword.update({
                    where: {
                        id: tokenRecord.id
                    },
                    data: { token_used: true },
                });
            }
            await prisma.adminLog.create({
                data: {
                    note: `Admin password updated.`,
                    field: "Admin",
                    status: "updated"
                }
            })
            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }

    async getStatusService(status: string) {
        try {
            console.log(status, "status========");

            const data = await prisma.status.findFirst({
                where: {
                    title: status.toString().trim()
                }
            })
            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }

    async getRolesService(role: String) {
        try {
            console.log(role, "role=========");

            const data = await prisma.role.findFirst({
                where: {
                    label: role.toString().trim()
                }
            })
            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserDetailsForPasswordService(userId: number) {
        try {
            const res = await prisma.user.findFirst({
                where: {
                    id: userId
                },
                select: {
                    id: true,
                    username: true,
                    password: true
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updatePassword(hashedPassword: string, userId: number) {
        try {
            const res = await prisma.user.update({
                where: {
                    id: userId
                },
                data: {
                    password: hashedPassword
                }
            });

            if (res?.id) {
                let userTokenDelete = await prisma.userToken.deleteMany({
                    where: {
                        user_id: userId,
                    }
                })
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    // async getUserOrderListService(payload: { page: number, rowsPerPage: number }, userId: number) {
    //     try {
    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 productImage: {
    //                     src: {
    //                         needs: {
    //                             src: true,
    //                             product_id: true
    //                         },
    //                         compute(src) {
    //                             if (src.src != null && src.src != '' && src.src != undefined) {
    //                                 return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
    //                             }
    //                         },
    //                     },
    //                 }
    //             },
    //         });

    //         const orders: any = await prisma1.order.findMany({
    //             orderBy: {
    //                 id: "desc"
    //             },
    //             skip: (payload?.page - 1) * payload?.rowsPerPage,
    //             take: payload?.rowsPerPage,
    //             where: {
    //                 customer_id: userId
    //             },
    //             select: {
    //                 id: true,
    //                 order_items: {
    //                     select: {
    //                         pink_id: false,
    //                         order_product_lookup: {
    //                             include: {
    //                                 // product: true,
    //                                 // variation: true
    //                                 product: {
    //                                     select: {
    //                                         id: true,
    //                                         name: true,
    //                                         slug: true,
    //                                         sale_price: true,
    //                                         regular_price: true,
    //                                         returnable: true,
    //                                         status_id: true,
    //                                         discount_amount: true,
    //                                         price: true,
    //                                         stock_quantity: true,
    //                                         images: {
    //                                             select: {
    //                                                 name: true,
    //                                                 src: true
    //                                             }
    //                                         },
    //                                         rating_count: true,
    //                                         average_rating: true,
    //                                     }
    //                                 },
    //                                 variation: {
    //                                     select: {
    //                                         sale_price: true,
    //                                         regular_price: true,
    //                                         discount_amount: true,
    //                                         price: true,
    //                                         stock_quantity: true,
    //                                         product_id: true
    //                                     }
    //                                 }
    //                             }
    //                         }
    //                     }
    //                 },
    //                 order_status: {
    //                     select: {
    //                         order_status: {
    //                             select: {
    //                                 id: true,
    //                                 title: true
    //                             }
    //                         },
    //                         billing: true,
    //                         shipping: true,
    //                         net_total: true,
    //                         date_created: true,
    //                         customer_return: true,
    //                         customer_return_date: true
    //                     }
    //                 },
    //                 order_notes: true,
    //                 user: {
    //                     select: {
    //                         id: true,
    //                         username: true,
    //                         first_name: true,
    //                         last_name: true,
    //                         display_name: true,
    //                         email: true,
    //                         phone_no: true,
    //                         avatar_url: true,
    //                         deleted_at: true,
    //                         status: {
    //                             select: {
    //                                 id: true,
    //                                 title: true
    //                             }
    //                         }
    //                     }
    //                 },
    //             }
    //         });


    //         if (orders && orders.length) {
    //             for (let order of orders) {
    //                 let isReturnable = true;
    //                 let rating = 0;
    //                 let total_ratings = 0;

    //                 if (order?.order_status && order?.order_status?.order_status && order?.order_status?.order_status?.title === 'completed') {

    //                     if (order && order?.order_items && order?.order_items?.length) {
    //                         for (let item of order?.order_items) {

    //                             if (item && item?.order_product_lookup && item?.order_product_lookup?.product) {
    //                                 if (item?.order_product_lookup?.product?.returnable == false) {
    //                                     isReturnable = false;
    //                                 }
    //                             }
    //                         }
    //                         order.is_returnable = isReturnable
    //                     }
    //                 }

    //                 if (order && order?.order_items && order?.order_items?.length) {
    //                     for (let item of order?.order_items) {
    //                         rating = 0;

    //                         console.log('userReview: ================ Item >', item?.order_product_lookup?.product?.id)

    //                         if (item && item?.order_product_lookup && item?.order_product_lookup?.product) {

    //                             console.log('userReview: ================>', item?.order_product_lookup?.product?.id)
    //                             // ######## review ##########
    //                             let getProductRatingData = await prisma.userReview.findMany({
    //                                 where: {
    //                                     product_id: item?.order_product_lookup?.product?.id,
    //                                     review_status: "ACTIVATED"
    //                                 },
    //                                 select: {
    //                                     item_rating: true
    //                                 }
    //                             });

    //                             if (getProductRatingData.length) {
    //                                 let ratingCul = 0;
    //                                 for (let rating of getProductRatingData) {
    //                                     total_ratings++;
    //                                     ratingCul += +rating?.item_rating;
    //                                 }

    //                                 rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);
    //                             }

    //                             console.log('rating_count ======> ', total_ratings, +(rating).toFixed(1))
    //                             item.order_product_lookup.product.rating_count = +total_ratings;
    //                             item.order_product_lookup.product.average_rating = +(rating).toFixed(1);
    //                         }
    //                     }
    //                 }
    //             }
    //         }

    //         const totalItem = await prisma.order.count({
    //             where: {
    //                 customer_id: userId
    //             }
    //         });

    //         let totalDataPerPage = +(payload?.rowsPerPage);
    //         let totalPage = +(Math.ceil(totalItem / totalDataPerPage));
    //         totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;

    //         return service_success({ orders: orders, totalItem, totalPage });
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getUserOrderListService(
        payload: { page: number; rowsPerPage: number; filter?: string },
        userId: number
    ) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: {
                                src: true,
                                product_id: true,
                            },
                            compute(src) {
                                if (!src?.src) return null;
                                const localPath = path.join(
                                    `${process.env.PRODUCT_IMAGE_PATH}`,
                                    src.product_id.toString(),
                                    src.src
                                );
                                if (!fs.existsSync(localPath)) {
                                    return null;
                                }
                                return `${process.env.BASE_PATH}/${localPath}`;

                                // if (src.src != null && src.src != '' && src.src != undefined) {
                                //     return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                                // }
                            },
                        },
                    },
                },
            });

            const allowedStatuses = [
                "completed",
                "processing",
                "pending",
                "cancelled",
                "refunded",
                "cancelled without refund"
            ];

            let whereCondition: any = {
                customer_id: userId,
                order_status: {
                    order_status: {
                        title: {
                            in: allowedStatuses,
                        },
                    },
                },
            };

            // let whereCondition: any = { customer_id: userId };

            if (payload?.filter) {
                const filterValue = payload.filter.toLowerCase();

                // If user entered a status not in allowedStatuses, return empty
                if (!allowedStatuses.includes(filterValue)) {
                    return service_success({ orders: [], totalItem: 0, totalPage: 0 });
                }

                whereCondition.order_status.order_status.title = {
                    contains: filterValue,
                    mode: "insensitive",
                };
            }

            const orders: any = await prisma1.order.findMany({
                orderBy: {
                    id: "desc",
                },
                skip: (payload?.page - 1) * payload?.rowsPerPage,
                take: payload?.rowsPerPage,
                where: {
                    ...whereCondition,
                    isDeleted: false
                },
                select: {
                    id: true,
                    order_items: {
                        select: {
                            pink_id: false,
                            order_product_lookup: {
                                include: {
                                    product: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true,
                                            sale_price: true,
                                            regular_price: true,
                                            returnable: true,
                                            status_id: true,
                                            discount_amount: true,
                                            price: true,
                                            stock_quantity: true,
                                            images: {
                                                select: {
                                                    name: true,
                                                    src: true,
                                                },
                                            },
                                            rating_count: true,
                                            average_rating: true,
                                        },
                                    },
                                    bundle: true,
                                    variation: {
                                        select: {
                                            sale_price: true,
                                            regular_price: true,
                                            discount_amount: true,
                                            price: true,
                                            stock_quantity: true,
                                            product_id: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                    Order_awb_numbers: {
                        select: {
                            num_pieces: true,
                            awb_number: true,
                            pieces_referance_number: true,
                            pieces_declared_value: true
                        }
                    },
                    order_status: {
                        select: {
                            order_status: {
                                select: {
                                    id: true,
                                    title: true,
                                },
                            },
                            billing: true,
                            shipping: true,
                            net_total: true,
                            total_sales: true,
                            date_created: true,
                            customer_return: true,
                            customer_return_date: true,
                        },
                    },
                    order_notes: true,
                    user: {
                        select: {
                            id: true,
                            username: true,
                            first_name: true,
                            last_name: true,
                            display_name: true,
                            email: true,
                            phone_no: true,
                            avatar_url: true,
                            deleted_at: true,
                            status: {
                                select: {
                                    id: true,
                                    title: true,
                                },
                            },
                        },
                    },
                },
            });

            if (orders && orders.length) {
                for (let order of orders) {
                    let isReturnable = true;
                    let rating = 0;
                    let total_ratings = 0;

                    if (
                        order?.order_status &&
                        order?.order_status?.order_status &&
                        order?.order_status?.order_status?.title === "completed"
                    ) {
                        if (order?.order_items?.length) {
                            for (let item of order.order_items) {
                                if (item?.order_product_lookup?.product?.returnable === false) {
                                    isReturnable = false;
                                }
                            }
                            order.is_returnable = isReturnable;
                        }
                    }

                    if (order.Order_awb_numbers?.length) {
                        order.Order_awb_numbers = await Promise.all(
                            order.Order_awb_numbers.map(async (awbItem: any) => {
                                const tracking = await pincodeService.DTDCTrackShipment(awbItem.awb_number);
                                return {
                                    ...awbItem,
                                    dtdc_tracking: tracking,
                                };
                            })
                        );
                    }

                    if (order?.order_items?.length) {
                        for (let item of order.order_items) {
                            rating = 0;

                            if (item?.order_product_lookup?.product) {
                                let getProductRatingData = await prisma.userReview.findMany({
                                    where: {
                                        product_id: item.order_product_lookup.product.id,
                                        review_status: "ACTIVATED",
                                    },
                                    select: {
                                        item_rating: true,
                                    },
                                });

                                if (getProductRatingData.length) {
                                    let ratingCul = 0;
                                    for (let rating of getProductRatingData) {
                                        total_ratings++;
                                        ratingCul += +rating.item_rating;
                                    }

                                    rating +=
                                        +(ratingCul / getProductRatingData.length) < 0
                                            ? 0
                                            : ratingCul / getProductRatingData.length;
                                }

                                item.order_product_lookup.product.rating_count = +total_ratings;
                                item.order_product_lookup.product.average_rating = +(
                                    rating
                                ).toFixed(1);
                            }
                        }
                    }
                }
            }

            const totalItem = await prisma.order.count({
                where: whereCondition,
            });

            let totalDataPerPage = +(payload?.rowsPerPage);
            let totalPage = +(Math.ceil(totalItem / totalDataPerPage));
            totalPage == 0 ? (totalItem > 0 ? 1 : 0) : totalPage;

            return service_success({ orders: orders, totalItem, totalPage });
        } catch (error) {
            return service_error(error);
        }
    }

    async createWishListService(payload: {
        user_id: number,
        product_id: number,
        list_type: string
    }) {
        try {
            let res = null;
            if (payload?.user_id && payload?.product_id && payload?.list_type) {
                if (payload?.list_type === "WISHLIST" || payload?.list_type === "SAVEFORLATER" || payload?.list_type === "RESENTLYVIEWPRODUCT") {
                    let checkProduct = 0;
                    let listType = "";

                    if (payload?.list_type === "WISHLIST") {
                        listType = "WISHLIST"
                    } else if (payload?.list_type === "SAVEFORLATER") {
                        listType = "SAVEFORLATER"
                    } else if (payload?.list_type === "RESENTLYVIEWPRODUCT") {
                        listType = "RESENTLYVIEWPRODUCT"
                    }

                    console.log('list_type: ', payload?.list_type, checkProduct)

                    if (listType === "WISHLIST" || listType === "SAVEFORLATER" || listType === "RESENTLYVIEWPRODUCT") {
                        checkProduct = await prisma.userWishList.count({
                            where: {
                                AND: [
                                    {
                                        user_id: payload?.user_id
                                    },
                                    {
                                        product_id: payload?.product_id
                                    },
                                    {
                                        list_type: listType
                                    }
                                ]
                            }
                        });

                        if (checkProduct) {
                            if (payload?.list_type === "WISHLIST") {
                                return service_error("Product is already exist in your wish list.");
                            }

                            if (payload?.list_type === "SAVEFORLATER") {
                                return service_error("Product is already exist.");
                            }

                            if (payload?.list_type === "RESENTLYVIEWPRODUCT") {
                                // return service_error("Product is already exist in your wish list.");
                            }
                        } else {
                            res = await prisma.userWishList.create({
                                data: {
                                    user_id: payload?.user_id,
                                    product_id: payload?.product_id,
                                    list_type: payload?.list_type

                                }
                            });
                        }
                    }

                    return service_success(res);
                } else {
                    return service_error('please provide correct list type!');
                }
            } else {
                return service_error('please provide necessary data');
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteWishListService(wish_list_id: number) {
        try {
            const res = await prisma.userWishList.delete({
                where: {
                    id: wish_list_id
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getWishListService(payload: { page: number, rowsPerPage: number, user_id: number, list_type: string }) {
        try {
            if (payload?.user_id && payload?.list_type && payload?.page && payload?.rowsPerPage) {
                if (payload?.list_type === "WISHLIST" || payload?.list_type === "SAVEFORLATER" || payload?.list_type === "RESENTLYVIEWPRODUCT") {
                    const prisma1 = prisma.$extends({
                        result: {
                            productImage: {
                                src: {
                                    needs: { src: true, product_id: true },
                                    compute(src) {
                                        // if (src.src != null && src.src != '' && src.src != undefined) {
                                        //     return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                        // }

                                        if (!src?.src) return null;

                                        const localPath = path.join(
                                            `${process.env.PRODUCT_IMAGE_PATH}`,
                                            src.product_id.toString(),
                                            src.src
                                        );

                                        if (!fs.existsSync(localPath)) {
                                            return null;
                                        }
                                        return `${process.env.BASE_PATH}/${localPath}`;
                                    },
                                },
                            },
                            product: {
                                sale_price: {
                                    needs: { sale_price: true, discount_amount: true },
                                    compute(item) {
                                        let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                        if (sale_price < Number(item.discount_amount)) {
                                            sale_price = Number(item.discount_amount);
                                        }
                                        return sale_price <= 0 ? '' : `${sale_price}`;
                                    }
                                },
                                price: {
                                    needs: { price: true },
                                    compute(product) {
                                        return +(product?.price);
                                    }
                                },
                                average_rating: {
                                    needs: { average_rating: true },
                                    compute(product) {
                                        return product?.average_rating ? +(product?.average_rating) : 0
                                    }
                                },
                            },
                            productVariation: {
                                sale_price: {
                                    needs: { sale_price: true, discount_amount: true },
                                    compute(item) {
                                        let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                        if (sale_price < Number(item.discount_amount)) {
                                            sale_price = Number(item.discount_amount);
                                        }
                                        return sale_price <= 0 ? '' : `${sale_price}`;
                                    }
                                }
                            }
                        },
                    })

                    const res = await prisma1.userWishList.findMany({
                        skip: (payload?.page - 1) * payload?.rowsPerPage,
                        take: payload?.rowsPerPage,
                        orderBy: {
                            created_at: "desc"
                        },
                        where: {
                            AND: [
                                {
                                    user_id: payload?.user_id
                                },
                                {
                                    list_type: payload?.list_type
                                },
                                {
                                    product: {
                                        status_id: 1
                                    }
                                }
                            ]
                            // user_id: payload?.user_id,
                            // list_type: payload?.list_type
                        },
                        select: {
                            id: true,
                            list_type: true,
                            product: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    stock_quantity: true,
                                    sale_price: true,
                                    price: true,
                                    regular_price: true,
                                    type: {
                                        select: {
                                            id: true,
                                            title: true
                                        }
                                    },
                                    images: {
                                        orderBy: {
                                            main_image: "desc"
                                        },
                                        select: {
                                            name: true,
                                            src: true
                                        }
                                    },
                                    bundle_enable: true,
                                    bundle: {
                                        orderBy: {
                                            bundle_size: "desc"
                                        },
                                        select: {
                                            id: true,
                                            bundle_size: true,
                                            discount_type: true,
                                            amount: true,
                                            Product: {
                                                select: {
                                                    id: true,
                                                    price: true,
                                                    regular_price: true,
                                                    sale_price: true,
                                                    discount_amount: true
                                                }
                                            }
                                        }
                                    },
                                    variations: {
                                        select: {
                                            id: true,
                                            price: true,
                                            sale_price: true,
                                            stock_quantity: true
                                        }
                                    }
                                }
                            }
                        }
                    });

                    const total_count = await prisma1.userWishList.count({
                        where: {
                            AND: [
                                {
                                    user_id: payload?.user_id
                                },
                                {
                                    list_type: payload?.list_type
                                }
                            ]
                            // user_id: payload?.user_id,
                            // list_type: payload?.list_type
                        }
                    });

                    if (res && res?.length) {
                        for (let wishList of res) {
                            if (wishList?.product && wishList?.product?.variations && wishList?.product?.variations?.length) {
                                if (wishList?.product?.type?.title == "Simple Product") {
                                    wishList.product.variations = []
                                }
                                if (wishList?.product?.bundle_enable === false) {
                                    wishList.product.bundle = [];
                                }
                                else {
                                    // convert string price to float price
                                    const modPrice = wishList?.product?.variations.map(item => ({
                                        ...item,
                                        price: parseFloat(item.price ? item.price : "0"),
                                        sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
                                    }));

                                    modPrice.sort((a: any, b: any) => {
                                        let aa: number;
                                        let bb: number;
                                        if (a?.sale_price) {
                                            aa = a?.sale_price
                                        } else {
                                            aa = a?.price
                                        };

                                        if (b?.sale_price) {
                                            bb = b?.sale_price
                                        } else {
                                            bb = b?.price
                                        };
                                        return aa - bb;
                                    })

                                    if (modPrice && modPrice?.length) {
                                        const productsWithNonZeroPrice = modPrice.filter(modPrice => modPrice.price !== 0);
                                        wishList.product.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
                                        wishList.product.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";

                                    }
                                    // console.log('modPrice: ', modPrice)
                                }
                            }
                        }
                    }

                    return service_success({ products: res, old_page_no: payload?.page, total_count });
                } else {
                    return service_error('please provide correct list type!');
                }
            } else {
                return service_error('please provide necessary data');
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getWishListIdsService(payload: { user_id: number, list_type: string }) {
        try {
            // const productIds = [];
            const wishListIds = [];

            if (payload?.user_id && payload?.list_type) {
                if (payload?.list_type === "WISHLIST" || payload?.list_type === "SAVEFORLATER" || payload?.list_type === "RESENTLYVIEWPRODUCT") {

                    const res = await prisma.userWishList.findMany({
                        where: {
                            AND: [
                                {
                                    user_id: payload?.user_id
                                },
                                {
                                    list_type: payload?.list_type
                                }
                            ]
                        },
                        select: {
                            id: true,
                            list_type: true,
                            product: {
                                select: {
                                    id: true,

                                }
                            }
                        }
                    });


                    if (res && res?.length) {
                        for (let wishList of res) {
                            if (wishList?.product && wishList?.id && wishList?.product?.id) {
                                wishListIds.push({
                                    'wishListId': wishList.id,
                                    'productId': wishList.product.id
                                });
                                // wishListIds.push(wishList.id);
                                // productIds.push(wishList.product.id);
                            }
                        }
                    }

                    return service_success({ wishlist_ids: wishListIds });
                } else {
                    return service_error('please provide correct list type!');
                }
            } else {
                return service_error('please provide necessary data');
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async createUserReviewService(payload: {
        item_rating: number,
        description: string,
        user_id: number,
        product_id: number,
        anonymous: boolean
        // review_status: reviewStatus
    }) {
        try {
            if (payload?.user_id && payload?.product_id) {
                // if (payload?.review_status && !["PENDING", "ACTIVATED", "DEACTIVATED"].includes(payload?.review_status)) {
                //     return service_error("Please send data properly!");
                // }
                if (!payload?.item_rating || !payload?.description) {
                    return service_error("Rating and description are mandatory fields.");
                }
                const res = await prisma.userReview.create({
                    data: {
                        item_rating: payload?.item_rating ? payload?.item_rating : 0,
                        description: payload?.description,
                        user_id: payload?.user_id,
                        product_id: payload?.product_id,
                        anonymous: payload?.anonymous,
                        review_status: "PENDING"
                    }
                })

                if (res?.id) {
                    let supportData = await prisma.theamOptions.findFirst({
                        select: {
                            id: true,
                            support_email: true
                        }
                    });
                    console.log('supportData is ---------------------------->', supportData)
                    let productData = await prisma.product.findFirst({
                        where: {
                            id: payload?.product_id
                        },
                        select: {
                            name: true
                        }
                    });

                    let userData = await prisma.user.findFirst({
                        where: {
                            id: payload?.user_id
                        },
                        select: {
                            first_name: true,
                            last_name: true
                        }
                    })

                    let to: any = supportData?.support_email;
                    let subject = "New Review";
                    sendEmailToCustomer(
                        to,
                        subject,
                        `
                        <div>
                            <h4>Review Details</h4>
                            <b>Product Name: </b>${productData?.name}<br />
                            <b>User Name: </b> ${userData?.first_name} ${userData?.last_name}<br />
                            <b>Review Link: </b><a href="${process.env.WEB_BASE_PATH}/admin/reviews?search=id:${res?.id}">click here</a><br /><br />
                        </div>
                        <div>
                        `
                    )
                }
                console.log('res is-------------------------------->', res)
                return service_success(res);
            } else {
                return service_error("Please send data properly!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getAppReviewService(user_id: number) {
        try {
            const order_status = await prisma.orderState.findFirst({
                where: {
                    title: "completed"
                },
                select: {
                    id: true
                }
            })
            const haveOrder = await prisma.order.findFirst({
                where: {
                    customer_id: user_id
                },
            })
            let lastOrder;
            if (haveOrder) {
                lastOrder = await prisma.order.findFirst({
                    where: {
                        customer_id: user_id
                    },
                    orderBy: {
                        id: "desc"
                    },
                    select: {
                        order_status: {
                            select: {
                                order_status_id: true
                            }
                        }
                    }
                })
            }

            // console.log("+++++++++++++++++");
            console.log(haveOrder);
            console.log(order_status.id);
            // console.log(lastOrder.order_status.order_status_id);

            const appReview = await prisma.appReview.findFirst({
                where: { user_id },
                orderBy: {
                    created_at: "desc"
                },
                select: {
                    review_given: true,
                    isClosed: true
                }
            });
            const review_given = appReview?.review_given || false;

            if (haveOrder && lastOrder.order_status.order_status_id === order_status.id && review_given === false) {
                return service_success({
                    user_id,
                    eligible: true,
                    review_given: review_given,
                    isClosed: appReview?.isClosed ?? false
                });
            }
            else if (haveOrder && lastOrder.order_status.order_status_id === order_status.id && appReview.review_given) {
                return service_success({
                    user_id,
                    eligible: false,
                    review_given: review_given,
                    isClosed: appReview?.isClosed ?? false
                });
            } else {
                return service_success({
                    user_id,
                    eligible: false,
                    review_given: review_given,
                    isClosed: appReview?.isClosed ?? false
                });
            }

        } catch (error) {
            return service_error(error);
        }
    }

    async createAppReviewService(user_id: bigint, review_given: boolean, isClosed: boolean) {
        try {
            const update = await prisma.appReview.create({
                data: {
                    user_id: user_id,
                    review_given: review_given,
                    eligible: true,
                    isClosed: isClosed
                }
            })
            return service_success(update);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateUserReviewService(payload: {
        item_rating: number,
        description: string,
        user_review_id: number,
        review_status: reviewStatus
    }) {
        try {
            if (payload?.user_review_id) {
                if (payload?.review_status && !["PENDING", "ACTIVATED", "DEACTIVATED"].includes(payload?.review_status)) {
                    return service_error("Please send data properly!");
                }
                const res = await prisma.userReview.updateMany({
                    where: {
                        id: payload?.user_review_id
                    },
                    data: {
                        item_rating: payload?.item_rating,
                        description: payload?.description,
                        review_status: payload?.review_status
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please send data properly!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateReviewService(payload: {
        review_id: number,
        review_status: reviewStatus
    }) {
        try {
            if (payload?.review_id) {
                if (payload?.review_status && !["PENDING", "ACTIVATED", "DEACTIVATED"].includes(payload?.review_status)) {
                    return service_error("Please send data properly!");
                }
                const res = await prisma.userReview.updateMany({
                    where: {
                        id: payload?.review_id
                    },
                    data: {
                        review_status: payload?.review_status,
                    }
                })
                const get = await prisma.userReview.findFirst({
                    where: {
                        id: payload?.review_id
                    },
                    select: {
                        user_id: true
                    }
                })
                await prisma.adminLog.create({
                    data: {
                        note: `User #(${get?.user_id}) Review Status updated by Admin.`,
                        field: "userReview",
                        status: "updated"
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please send data properly!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteUserReviewService(user_review_id: number) {
        try {
            let totalReviewDeleted = 0;

            if (user_review_id) {
                let imageCheck = await prisma.userReviewImage.findMany({
                    where: {
                        user_review_id: user_review_id
                    },
                    select: {
                        src: true
                    }
                });

                if (imageCheck?.length) {
                    const deleteReviewImage = await prisma.userReviewImage.deleteMany({
                        where: {
                            user_review_id: user_review_id
                        }
                    });

                    if (deleteReviewImage?.count) {
                        const res = await prisma.userReview.delete({
                            where: {
                                id: user_review_id
                            }
                        });

                        if (res?.id) {
                            totalReviewDeleted++;
                        }
                    }

                    for (let image of imageCheck) {
                        product_file_delete(`${process.env.IMAGE_PATH}`, { deleteImage: image?.src });
                    }
                } else {
                    const res = await prisma.userReview.delete({
                        where: {
                            id: user_review_id
                        }
                    });

                    if (res?.id) {
                        totalReviewDeleted++;
                    }
                }

                return service_success({ total_deleted_item: totalReviewDeleted });
            } else {
                return service_error("Please send user review id!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteMultipleReviewsService(payload: { product_review_ids: [] }) {
        try {
            let totalReviewDeleted = 0;

            if (payload?.product_review_ids && payload?.product_review_ids?.length) {
                for (let review_id of payload?.product_review_ids) {

                    let imageCheck = await prisma.userReviewImage.findMany({
                        where: {
                            user_review_id: review_id
                        },
                        select: {
                            src: true
                        }
                    });

                    if (imageCheck?.length) {
                        const deleteReviewImage = await prisma.userReviewImage.deleteMany({
                            where: {
                                user_review_id: review_id
                            }
                        });

                        if (deleteReviewImage?.count) {
                            const res = await prisma.userReview.delete({
                                where: {
                                    id: review_id
                                }
                            });

                            if (res?.id) {
                                totalReviewDeleted++;
                            }
                        }

                        for (let image of imageCheck) {
                            product_file_delete(`${process.env.IMAGE_PATH}`, { deleteImage: image?.src });
                        }
                    } else {
                        const res = await prisma.userReview.delete({
                            where: {
                                id: review_id
                            }
                        });

                        if (res?.id) {
                            totalReviewDeleted++;
                        }
                    }

                }
            }
            return service_success({ total_deleted_item: totalReviewDeleted });
        } catch (error) {
            return service_error(error);
        }
    }


    async updateMultipleReviewsStatusService(payload: { product_review_ids: [], review_status: any }) {
        try {
            if (payload?.product_review_ids && payload?.product_review_ids?.length && payload?.review_status && ["PENDING", "ACTIVATED", "DEACTIVATED"].includes(payload?.review_status)) {
                const res = await prisma.userReview.updateMany({
                    where: {
                        id: {
                            in: [...payload?.product_review_ids]
                        }
                    },
                    data: {
                        review_status: payload?.review_status
                    }
                })

                return service_success(res);
            } else {
                return service_error("Please send data properly!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getAdminLogsService(payload: { page: number, rowsPerPage: number, search: string }) {
        try {
            let conditions = [];
            let searchWord = '';
            if (payload?.search) {
                var str = (payload?.search).trim();
                searchWord = str;
                conditions.push({
                    OR: [
                        { note: { contains: searchWord, mode: "insensitive" } },
                        { field: { contains: searchWord, mode: "insensitive" } },
                        { status: { contains: searchWord, mode: "insensitive" } },
                    ]
                });
            }
            const whereCondition = conditions.length > 0 ? { AND: conditions } : {};
            let query: any = null;
            if (payload?.page && payload?.rowsPerPage) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: whereCondition,
                    select: {
                        id: true,
                        note: true,
                        status: true,
                        field: true,
                        created_at: true,
                    },
                    orderBy: {
                        created_at: 'desc'
                    }
                }
            } else {
                query = {
                    where: whereCondition,
                    select: {
                        id: true,
                        note: true,
                        status: true,
                        field: true,
                        created_at: true,
                    },
                    orderBy: {
                        created_at: 'desc'
                    }
                }
            }
            const [logs, totalLogs] = await Promise.all([
                prisma.adminLog.findMany(query),
                prisma.adminLog.count({ where: whereCondition }),
            ]);

            // const res = await prisma.adminLog.findMany(query);
            return service_success({ logs, totalLogs });
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserByCredentialsService(email?: string, phone_no?: string, id?: string) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    user: {
                        avatar_url: {
                            needs: { id: true, avatar_url: true },
                            compute(src) {
                                if (src.avatar_url != null && src.avatar_url != '' && src.avatar_url != undefined) {
                                    const localPath = path.join(`${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}`, src.avatar_url);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}/${src.avatar_url}`
                                } else {
                                    return ``;
                                }
                            }
                        },
                    }
                },
            });
            if (!email && !phone_no && !id) {
                return service_error("Please provide email, phone_number, or id")
            }
            const whereCondition: any = {
                account_deleted: false
            };
            if (email) whereCondition.email = email;
            if (phone_no) whereCondition.phone_no = phone_no;
            if (id) whereCondition.id = BigInt(id);

            const user = await prisma1.user.findFirst({
                where: whereCondition,
                select: {
                    id: true,
                    phone_no: true,
                    email: true,
                    first_name: true,
                    last_name: true,
                    username: true,
                    role: true,
                    avatar_url: true,
                    account_deleted: true
                }
            });

            if (!user) {
                return { error: "User not found", data: null };
            }
            const userRole = {
                id: user.role?.id,
                label: user.role?.label
            }
            const finalUser = {
                id: user.id.toString(),
                phone_number: user.phone_no ?? null,
                email: user.email ?? null,
                firstname: user.first_name,
                lastname: user.last_name,
                username: user.username,
                role: userRole,
                avatar_url: user.avatar_url ?? null,
            };

            return { error: null, data: finalUser };

        } catch (error) {
            return service_error(error);
        }
    }

    async getUsersCredentialsService(phone_no?: string, id?: string) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    user: {
                        avatar_url: {
                            needs: { id: true, avatar_url: true },
                            compute(src) {
                                if (src.avatar_url) {
                                    const localPath = path.join(
                                        `${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}`,
                                        src.avatar_url
                                    );

                                    if (!fs.existsSync(localPath)) {
                                        return "";
                                    }
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${src.id}/${src.avatar_url}`;
                                }
                                return "";
                            }
                        }
                    }
                }
            });

            // --- Validate input ---
            if (!phone_no && !id) {
                return service_error("Please provide phone_number, or id");
            }

            // --- Build where condition ---
            const whereCondition: any = {
                account_deleted: false
            };

            if (phone_no) whereCondition.phone_no = phone_no;
            if (id) whereCondition.id = BigInt(id);

            // --- Fetch user ---
            const user = await prisma1.user.findFirst({
                where: whereCondition,
                select: {
                    id: true,
                    phone_no: true,
                    email: true,
                    first_name: true,
                    last_name: true,
                    username: true,
                    avatar_url: true,
                    role_id: true,
                    account_deleted: true
                }
            });
            if (user == null) {
                return service_error("User not found")
            }

            // --- Fetch first token ---
            const tokenEntry = await prisma.userToken.findFirst({
                where: { user_id: user.id },
                orderBy: { id: "asc" },  // pick first token
                select: {
                    id: true,
                    token: true
                }
            });

            // --- Fetch role label ---
            const role = await prisma.role.findFirst({
                where: { id: user.role_id },
                select: { id: true, label: true }
            });

            // --- Build final result ---
            const finalUser = {
                id: user.id.toString(),
                email: user.email ?? null,
                phone_no: user.phone_no ?? null,
                username: user.username,
                user_token_id: tokenEntry ? tokenEntry.id.toString() : null,
                user_token: tokenEntry ? tokenEntry.token : null,
                role_id: role ? role.id.toString() : null,
                role_label: role ? role.label : null
            };

            // return service_success(finalUser)
            return { error: null, data: finalUser };
        } catch (error) {
            console.error(error);
            return service_error(error);
        }
    }

    async userTokenService(reqPayload: any) {
        try {
            const payload = reqPayload.payload ?? reqPayload;
            // Step 1: Delete all existing tokens of this user
            if (payload?.finalToken) {
                await prisma.userToken.deleteMany({
                    where: {
                        user_id: payload?.user_id,
                    }
                });
            }
            // Step 2: Create new token
            await prisma.userToken.create({
                data: {
                    user_id: payload?.user_id,
                    token: payload?.finalToken,
                    ex_date: payload?.expire_date
                }
            });

            return service_success(true);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateReviewPermissionService(payload: {
        review_permission_code: number
    }) {
        try {
            if (payload?.review_permission_code && [1, 2].includes(payload?.review_permission_code)) {
                const permissionCheck = await prisma.userReviewPermisssion.findFirst({
                    select: {
                        id: true,
                        code: true
                    }
                });

                let res = null;
                if (permissionCheck) {
                    res = await prisma.userReviewPermisssion.update({
                        where: {
                            id: permissionCheck?.id
                        },
                        data: {
                            code: payload?.review_permission_code
                        }
                    })
                } else {
                    res = await prisma.userReviewPermisssion.create({
                        data: {
                            code: payload?.review_permission_code
                        }
                    })
                }
                await prisma.adminLog.create({
                    data: {
                        note: `User review permission updated by Admin.`,
                        field: "userReviewPermisssion",
                        status: "updated"
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please send data properly!");
            }
        } catch (error) {
            return service_error(error);
        }
    }


    async getReviewPermissionService() {
        try {
            const res = await prisma.userReviewPermisssion.findFirst({
                select: {
                    id: true,
                    code: true
                }
            })

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductReviewsService(payload: { product_id: number, page: number, rowsPerPage: number }, userId: number) {
        try {

            let sendReview = false;
            let getSettingPermission = await prisma.userReviewPermisssion.findFirst({
                select: {
                    id: true,
                    code: true
                }
            });

            if (getSettingPermission?.code === 1) {
                let checkUser = await prisma.order_status.count({
                    where: {
                        AND: {
                            order: {
                                customer_id: userId
                            },
                            order_status: {
                                title: "completed"
                            }
                        }
                    }
                })

                console.log('user-> ', checkUser)

                if (checkUser) {
                    let getCustomerOrderDetails = await prisma.user.findMany({
                        where: {
                            id: userId
                        },
                        select: {
                            order: {
                                select: {
                                    id: true,
                                    order_items: {
                                        select: {
                                            order_product_lookup: {
                                                select: {
                                                    product_id: true
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    });

                    let productIds = [];
                    if (getCustomerOrderDetails && getCustomerOrderDetails?.length > 0) {
                        // console.log('getCustomerOrderDetails: ', getCustomerOrderDetails);
                        for (let orderDetails of getCustomerOrderDetails) {
                            if (orderDetails && orderDetails?.order?.length > 0) {
                                for (let orderItemDetails of orderDetails?.order) {
                                    if (orderItemDetails && orderItemDetails?.order_items?.length > 0) {
                                        for (let orderItem of orderItemDetails?.order_items) {
                                            if (orderItem && orderItem?.order_product_lookup && orderItem?.order_product_lookup?.product_id) {
                                                productIds.push(+(orderItem.order_product_lookup.product_id).toString());
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (productIds?.length > 0) {
                        let uniqueProductIds = [...new Set(productIds)];
                        if (payload?.product_id) {
                            sendReview = uniqueProductIds.includes(+payload?.product_id);
                        }
                    }

                    // sendReview = true;
                    // return service_success([]);
                    // return service_error("Sorry, you aren't allowed to view any reviews.");
                }
            } else if (getSettingPermission?.code === 2) {
                sendReview = true
            }

            if (payload?.product_id) {
                const prisma1 = prisma.$extends({
                    result: {
                        userReviewImage: {
                            src: {
                                needs: { src: true },
                                compute(src) {
                                    // if (src.src != null && src.src != '' && src.src != undefined) {
                                    //     return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`
                                    // }

                                    if (src.src != null && src.src != '' && src.src != undefined) {
                                        const localPath = path.join(`${process.env.IMAGE_PATH}`, src.src);
                                        if (!fs.existsSync(localPath)) {
                                            return ``;
                                        }
                                        return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`
                                    } else {
                                        return ``;
                                    }
                                },
                            },
                        }
                    },
                });

                let query: any = null;

                if (payload?.rowsPerPage && payload?.page) {
                    query = {
                        skip: (payload?.page - 1) * payload?.rowsPerPage,
                        take: payload?.rowsPerPage,
                        where: {
                            product_id: payload?.product_id,
                            review_status: "ACTIVATED"
                        },
                        select: {
                            id: true,
                            description: true,
                            item_rating: true,
                            anonymous: true,
                            userReviewImage: {
                                select: {
                                    id: true,
                                    name: true,
                                    src: true
                                }
                            },
                            user: {
                                select: {
                                    id: true,
                                    first_name: true,
                                    last_name: true
                                }
                            }
                        }
                    }
                } else {
                    query = {
                        where: {
                            product_id: payload?.product_id,
                            review_status: "ACTIVATED"
                        },
                        select: {
                            id: true,
                            description: true,
                            item_rating: true,
                            anonymous: true,
                            userReviewImage: {
                                select: {
                                    id: true,
                                    name: true,
                                    src: true
                                }
                            },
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

                const res = await prisma1.userReview.findMany(query);
                return service_success({ reviews: res, sendReview: sendReview });
            } else {
                return service_error("please send data carefully!")
            }
        } catch (error) {
            return service_error(error);
        }
    }


    async getSearchHistoryService(payload: { user_id: number, page: number, rowsPerPage: number }) {
        try {
            if (payload?.user_id) {

                let query: any = null;

                if (payload?.rowsPerPage && payload?.page) {
                    query = {
                        skip: (payload?.page - 1) * payload?.rowsPerPage,
                        take: payload?.rowsPerPage,
                        where: {
                            userid: payload?.user_id
                        },
                        select: {
                            id: true,
                            searchterm: true,
                            searchcount: true,
                            reg_date: true,
                            ses_id: true,
                            userid: true
                        },
                        orderBy: {
                            reg_date: "desc"
                        }
                    }
                } else {
                    query = {
                        where: {
                            userid: payload?.user_id
                        },
                        select: {
                            id: true,
                            searchterm: true,
                            searchcount: true,
                            reg_date: true,
                            ses_id: true,
                            userid: true
                        },
                        orderBy: {
                            reg_date: "desc"
                        }
                    }
                }

                const res = await prisma.popularSearch.findMany(query);

                const formattedRes = res.map(entry => ({
                    ...entry,
                    // reg_date: new Date(entry.reg_date).toLocaleString()
                }));

                // const formattedRes = res.map(entry => {
                //     const dateIST = new Date(entry.reg_date); // Convert UTC to JS Date
                //     dateIST.setMinutes(dateIST.getMinutes() + 330); // Convert UTC to IST (UTC+5:30)

                //     return {
                //         ...entry,
                //         reg_date: dateIST.toISOString() // Convert back to ISO format
                //     };
                // });


                let uniqueHistoryData = formattedRes.reduce((acc: any, current: any) => {
                    if (!acc.some((obj: any) => obj.searchterm === current.searchterm)) {
                        acc.push(current);
                    }
                    return acc;
                }, []);

                return service_success(uniqueHistoryData);
            } else {
                return service_error("please send data carefully!")
            }
        } catch (error) {
            return service_error(error);
        }
    }


    async getUserReviewService(payload: { page: number, rowsPerPage: number, review_status: string }, userId: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    userReviewImage: {
                        src: {
                            needs: { src: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`
                                }
                            },
                        },
                    },
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                            },
                        },
                    }
                },
            });

            let query: any = null;
            let conditions: any = [];

            if (payload?.review_status && ["PENDING", "ACTIVATED", "DEACTIVATED"].includes(payload?.review_status)) {
                conditions.push({
                    review_status: payload?.review_status
                });
            }

            if (payload?.review_status && !["PENDING", "ACTIVATED", "DEACTIVATED"].includes(payload?.review_status)) {
                return service_error("please send data carefully!");
            }

            if (payload?.rowsPerPage && payload?.page) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        AND: conditions,
                        user_id: userId
                    },
                    select: {
                        id: true,
                        description: true,
                        item_rating: true,
                        review_status: true,
                        anonymous: true,
                        product: {
                            include: {
                                // categories: true,
                                // tags: true,
                                images: true,
                                // attributes: true,
                            }
                        },
                        userReviewImage: {
                            select: {
                                id: true,
                                name: true,
                                src: true,
                            }
                        }
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions,
                        user_id: userId
                    },
                    select: {
                        id: true,
                        description: true,
                        item_rating: true,
                        review_status: true,
                        anonymous: true,
                        product: {
                            include: {
                                // categories: true,
                                // tags: true,
                                images: true,
                                // attributes: true,
                            }
                        },
                        userReviewImage: {
                            select: {
                                id: true,
                                name: true,
                                src: true,
                            }
                        }
                    }
                }
            }

            const res = await prisma1.userReview.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // async getAllUserReviewService(payload: { page: number, rowsPerPage: number, review_status: string, search: string }) {
    //     try {
    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 userReviewImage: {
    //                     src: {
    //                         needs: { src: true },
    //                         compute(src) {
    //                             if (src.src != null && src.src != '' && src.src != undefined) {
    //                                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`;
    //                             }
    //                         },
    //                     },
    //                 },
    //             },
    //         });

    //         let query: any = null;
    //         let searchWord = '';
    //         let totalReviewIds: any = [];

    //         if (payload?.search) {
    //             const str = (payload?.search).trim();
    //             const newStr = str.split(' ');
    //             searchWord = newStr.join(' | ');

    //             // console.log('initial---------------------->',searchWord)

    //             const regexPattern = /id:\d+/;
    //             const isMatch = regexPattern.test(str);

    //             // console.log('isMatched ---------------------->',isMatch)

    //             if (isMatch) {
    //                 const components = str.split(':');
    //                 const reviewId = +components[components.length - 1];

    //                 query = {
    //                     where: {
    //                         id: reviewId,
    //                     },
    //                     orderBy: { id: 'desc' },
    //                     select: {
    //                         id: true,
    //                         user: {
    //                             select: {
    //                                 first_name: true,
    //                                 last_name: true,
    //                             },
    //                         },
    //                         description: true,
    //                         item_rating: true,
    //                         review_status: true,
    //                         anonymous: true,
    //                     },
    //                 };
    //             } else {
    //                 searchWord = str.replace(/:/g, '');

    //                 const newStr = searchWord.split(' ');
    //                 searchWord = newStr.join(' | ');

    //                 const reviewData1 = await prisma1.userReview.findMany({
    //                     where: {
    //                         AND: {
    //                             user: {
    //                                 first_name: { search: searchWord },
    //                                 last_name: { search: searchWord },
    //                             },
    //                         },
    //                     },
    //                     select: { id: true },
    //                 });

    //                 totalReviewIds.push(...reviewData1.map((review) => review?.id));

    //                 if (['pending', 'activated', 'deactivated'].includes(payload?.search.toLowerCase())) {
    //                     const status: any = payload.search.toUpperCase();

    //                     const reviewData2 = await prisma1.userReview.findMany({
    //                         where: { review_status: { equals: status } },
    //                         select: { id: true },
    //                     });

    //                     totalReviewIds.push(...reviewData2.map((review) => review?.id));
    //                 }

    //                 query = {
    //                     orderBy: { id: 'desc' },
    //                     skip: (payload?.page - 1) * payload?.rowsPerPage,
    //                     take: payload?.rowsPerPage,
    //                     where: { id: { in: totalReviewIds } },
    //                     select: {
    //                         id: true,
    //                         user: {
    //                             select: {
    //                                 first_name: true,
    //                                 last_name: true,
    //                             },
    //                         },
    //                         description: true,
    //                         item_rating: true,
    //                         review_status: true,
    //                         anonymous: true,
    //                     },
    //                 };
    //             }
    //         } else {
    //             query = {
    //                 orderBy: { id: 'desc' },
    //                 skip: (payload?.page - 1) * payload?.rowsPerPage,
    //                 take: payload?.rowsPerPage,
    //                 select: {
    //                     id: true,
    //                     user: {
    //                         select: {
    //                             first_name: true,
    //                             last_name: true,
    //                         },
    //                     },
    //                     description: true,
    //                     item_rating: true,
    //                     review_status: true,
    //                     anonymous: true,
    //                 },
    //             };
    //         }

    //         const res = await prisma1.userReview.findMany(query);
    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getAllUserReviewService(payload: { page: number, rowsPerPage: number, filter: string, search: string }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    userReviewImage: {
                        src: {
                            needs: { src: true },
                            compute(src) {
                                if (src.src) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`;
                                }
                            },
                        },
                    },
                },
            });

            let query: any = null;
            const searchTerm = payload.search?.trim();
            const isNumber = !isNaN(Number(searchTerm));
            const hasSpace = searchTerm.includes(' ');
            const idMatch = searchTerm.match(/^id:(\d+)$/i);

            if (idMatch) {
                const reviewId = Number(idMatch[1]);
                query = {
                    orderBy: { id: 'desc' },
                    skip: (payload.page - 1) * payload.rowsPerPage,
                    take: payload.rowsPerPage,
                    where: {
                        AND: [
                            { id: reviewId },
                            ...(payload.filter && payload.filter.toLowerCase() !== 'all'
                                ? [{ review_status: payload.filter.toUpperCase() }]
                                : [])
                        ]
                    },
                    select: {
                        id: true,
                        user: {
                            select: {
                                first_name: true,
                                last_name: true,
                            },
                        },
                        description: true,
                        item_rating: true,
                        review_status: true,
                        anonymous: true,
                        product: {
                            select: {
                                name: true
                            }
                        }
                    },
                };
            } else if (searchTerm) {
                if (isNumber) {
                    query = {
                        orderBy: { id: 'desc' },
                        skip: (payload.page - 1) * payload.rowsPerPage,
                        take: payload.rowsPerPage,
                        where: {
                            AND: [
                                { item_rating: Number(searchTerm) },
                                ...(payload.filter && payload.filter.toLowerCase() !== 'all'
                                    ? [{ review_status: payload.filter.toUpperCase() }]
                                    : [])
                            ]
                        },
                        select: {
                            id: true,
                            user: {
                                select: {
                                    first_name: true,
                                    last_name: true,
                                },
                            },
                            description: true,
                            item_rating: true,
                            review_status: true,
                            anonymous: true,
                            product: {
                                select: {
                                    name: true
                                }
                            }
                        },
                    };
                } else {
                    const nameCondition = hasSpace
                        ? {
                            AND: [
                                { user: { first_name: { contains: searchTerm.split(' ')[0], mode: 'insensitive' } } },
                                { user: { last_name: { contains: searchTerm.split(' ')[1], mode: 'insensitive' } } }
                            ]
                        }
                        : {
                            OR: [
                                { user: { first_name: { contains: searchTerm, mode: 'insensitive' } } },
                                { user: { last_name: { contains: searchTerm, mode: 'insensitive' } } }
                            ]
                        };

                    query = {
                        orderBy: { id: 'desc' },
                        skip: (payload.page - 1) * payload.rowsPerPage,
                        take: payload.rowsPerPage,
                        where: {
                            AND: [
                                nameCondition,
                                ...(payload.filter && payload.filter.toLowerCase() !== 'all'
                                    ? [{ review_status: payload.filter.toUpperCase() }]
                                    : [])
                            ]
                        },
                        select: {
                            id: true,
                            user: {
                                select: {
                                    first_name: true,
                                    last_name: true,
                                },
                            },
                            description: true,
                            item_rating: true,
                            review_status: true,
                            anonymous: true,
                            product: {
                                select: {
                                    name: true
                                }
                            }
                        },
                    };
                }
            } else {
                query = {
                    orderBy: { id: 'desc' },
                    skip: (payload.page - 1) * payload.rowsPerPage,
                    take: payload.rowsPerPage,
                    where: {
                        ...(payload.filter && payload.filter.toLowerCase() !== 'all'
                            ? { review_status: payload.filter.toUpperCase() }
                            : {})
                    },
                    select: {
                        id: true,
                        user: {
                            select: {
                                first_name: true,
                                last_name: true,
                            },
                        },
                        description: true,
                        item_rating: true,
                        review_status: true,
                        anonymous: true,
                        product: {
                            select: {
                                name: true
                            }
                        }
                    },
                };
            }


            const res = await prisma1.userReview.findMany(query);
            //console.log('res is -------->>>>>>>>',res)
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getUserReviewByIdService(user_review_id: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    userReviewImage: {
                        src: {
                            needs: { src: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`
                                }
                            },
                        },
                    }
                },
            });

            const res = await prisma1.userReview.findFirst({
                where: {
                    id: +(user_review_id)
                },
                select: {
                    id: true,
                    description: true,
                    item_rating: true,
                    review_status: true,
                    anonymous: true,
                    userReviewImage: {
                        select: {
                            id: true,
                            name: true,
                            src: true,
                        }
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateUserReviewImageService(payload: any) {
        // console.log('pay:: ', payload);
        try {
            let res = null;

            if (payload?.review_images?.length) {
                let gallery = [];

                for (let image of payload?.review_images) {
                    let fileName = image?.filename;
                    let splitFileName = fileName.split('.');
                    let fileNameWithoutExtension = splitFileName[0];

                    let data = {
                        name: fileNameWithoutExtension,
                        src: `${process.env.USER_REVIEW_IMAGE_PATH}/${image?.filename}`,
                        user_review_id: +(payload?.user_review_id)
                    };
                    gallery.push(data);
                }

                res = await prisma.userReviewImage.createMany({
                    data: gallery
                })
            }

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async deleteUserReviewImageService(payload: { user_review_id: number, old_user_review_images: any }) {
        // console.log('pay:: ', payload);

        try {
            let res = null;

            if (payload?.old_user_review_images && payload?.old_user_review_images?.length) {
                for (let image of payload?.old_user_review_images) {
                    // console.log('ooo___> ', `${process.env.PRODUCT_IMAGE_PATH}/${imageName}`);
                    product_file_delete(`${process.env.IMAGE_PATH}/${process.env.USER_REVIEW_IMAGE_PATH}`, { deleteImage: image?.name });

                    res = await prisma.userReviewImage.delete({
                        where: {
                            id: +(image?.id),
                        },
                    })
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }
    async createOTPService(payload: Prisma.OTPCreateInput) {
        try {
            if (payload?.email != "") {
                await prisma.oTP.deleteMany({
                    where: {
                        email: payload?.email
                    }
                })
            }

            if (payload?.phone != "") {
                await prisma.oTP.deleteMany({
                    where: {
                        phone: payload?.phone
                    }
                })
            }

            // await prisma.oTP.deleteMany({
            //     where: {
            //         OR: [
            //             {
            //                 email: payload?.email
            //             },
            //             {
            //                 phone: payload?.phone
            //             }
            //         ]
            //     }
            // });
            const res = await prisma.oTP.create({
                data: payload
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async verifyOTP(payload: any) {
        try {

            const res = await prisma.oTP.findFirst({
                where: {
                    AND: [
                        {
                            OR: [
                                {
                                    email: payload?.credential
                                },
                                {
                                    phone: payload?.credential
                                }
                            ]
                        },
                        {
                            OTP: payload.OTP,
                        },
                        { limit: { gt: 0 } },
                    ]
                },
                select: {
                    id: true,
                    limit: true,
                    ex_date: true,
                    updated_at: true,
                    restrictedTime: true,
                }
            });


            const res2 = await prisma.oTP.findFirst({
                where: {
                    AND: [
                        {
                            OR: [
                                {
                                    email: payload?.credential
                                },
                                {
                                    phone: payload?.credential
                                }
                            ]
                        }
                    ]
                },
                select: {
                    id: true,
                    limit: true,
                    ex_date: true,
                    updated_at: true,
                    restrictedTime: true,
                }
            });


            const otpId = res2?.id
            const updatedAt = res2?.updated_at ? res2?.updated_at : 0
            console.log("updatedAt----->>>>>>>>", updatedAt);
            console.log("otpId----->>>>>>>>", otpId);


            // if (!updatedAt) {
            //     throw new Error("updatedAt is not defined");
            //   }
            if (!res) {
                await prisma.oTP.updateMany({
                    where: { id: otpId, limit: { gt: 0 } },
                    data: { limit: { decrement: 1 } },
                });

                const endLimit = await prisma.oTP.findFirst({
                    where: {
                        id: otpId
                    },
                    select: {
                        limit: true
                    }
                })
                if (endLimit?.limit === 0) {
                    const updatedAtDate = new Date(updatedAt); // Ensure it's a Date object
                    const restrictedTime = new Date(updatedAtDate.getTime() + 30 * 60 * 1000); await prisma.oTP.update({
                        where: {
                            id: otpId
                        },
                        data: {
                            restrictedTime: restrictedTime
                        }
                    })
                    return service_error("You tried to many attempts. Try again later.");
                } else {
                    return service_error("This is not a valid OTP");
                }
            } else {
                await prisma.oTP.deleteMany({
                    where: {
                        AND: [
                            {
                                OR: [
                                    {
                                        email: payload?.credential
                                    },
                                    {
                                        phone: payload?.credential
                                    }
                                ]
                            },
                            {
                                OTP: payload.OTP
                            }
                        ]
                    }
                });
            }

            var currentDate = new Date();
            var updatedDate = new Date(`${res?.ex_date}`);

            var differenceInMilliseconds = updatedDate.getTime() - currentDate.getTime();
            var differenceInMinutes = differenceInMilliseconds / 60000;

            if ((differenceInMinutes) < 0) {
                return service_error("OTP EXPIRED");
            } else {
                return service_success(res);
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async verifyPhoneOTP(payload: any) {
        try {

            const res = await prisma.oTP.findFirst({
                where: {
                    AND: [
                        {
                            OR: [
                                {
                                    phone: payload?.phone_number
                                }
                            ]
                        },
                        {
                            OTP: payload.OTP,
                        },
                        { limit: { gt: 0 } },
                    ]
                },
                select: {
                    id: true,
                    limit: true,
                    ex_date: true,
                    updated_at: true,
                    restrictedTime: true,
                }
            });


            const res2 = await prisma.oTP.findFirst({
                where: {
                    AND: [
                        {
                            OR: [
                                {
                                    phone: payload?.phone_number
                                }
                            ]
                        }
                    ]
                },
                select: {
                    id: true,
                    limit: true,
                    ex_date: true,
                    updated_at: true,
                    restrictedTime: true,
                }
            });


            const otpId = res2?.id
            const updatedAt = res2?.updated_at ? res2?.updated_at : 0
            console.log("updatedAt----->>>>>>>>", updatedAt);
            console.log("otpId----->>>>>>>>", otpId);


            // if (!updatedAt) {
            //     throw new Error("updatedAt is not defined");
            //   }
            if (!res) {
                await prisma.oTP.updateMany({
                    where: { id: otpId, limit: { gt: 0 } },
                    data: { limit: { decrement: 1 } },
                });

                const endLimit = await prisma.oTP.findFirst({
                    where: {
                        id: otpId
                    },
                    select: {
                        limit: true
                    }
                })
                if (endLimit?.limit === 0) {
                    const updatedAtDate = new Date(updatedAt); // Ensure it's a Date object
                    const restrictedTime = new Date(updatedAtDate.getTime() + 30 * 60 * 1000); await prisma.oTP.update({
                        where: {
                            id: otpId
                        },
                        data: {
                            restrictedTime: restrictedTime
                        }
                    })
                    return service_error("You tried to many attempts. Try again later.");
                } else {
                    return service_error("This is not a valid OTP");
                }
            } else {
                await prisma.oTP.deleteMany({
                    where: {
                        AND: [
                            {
                                OR: [
                                    {
                                        phone: payload?.phone_number
                                    }
                                ]
                            },
                            {
                                OTP: payload.OTP
                            }
                        ]
                    }
                });
            }

            var currentDate = new Date();
            var updatedDate = new Date(`${res?.ex_date}`);

            var differenceInMilliseconds = updatedDate.getTime() - currentDate.getTime();
            var differenceInMinutes = differenceInMilliseconds / 60000;

            if ((differenceInMinutes) < 0) {
                return service_error("OTP EXPIRED");
            } else {
                return service_success(res);
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async userFind(payload: any) {
        try {
            const decryptedData = decryptData(payload?.data);
            if (decryptedData?.credentials != "") {
                // if (payload?.credentials != "") {
                const res = await prisma.user.findFirst({
                    where: {
                        account_deleted: false,
                        OR: [
                            {
                                email: decryptedData?.credential
                            },
                            {
                                phone_no: decryptedData?.credential
                            }
                        ]
                    },
                    select: {
                        id: true
                    }
                });
                return service_success(res);

            } else {
                return service_error("please provide necessary data!");
            }
        } catch (error) {
            return service_error(error);
        }
    }


    // async userFind(payload: any) {
    //     try {
    //         if (payload?.credential) {
    //             const res = await prisma.user.findFirst({
    //                 where: {
    //                     OR: [
    //                         {
    //                             email: payload?.credential
    //                         },
    //                         {
    //                             phone_no: payload?.credential
    //                         }
    //                     ]
    //                 },
    //                 select: {
    //                     id: true
    //                 }
    //             });

    //             if (res?.id) {
    //                 return service_success({ id: res?.id, credential: payload?.credential });
    //             } else {
    //                 return service_error('user find is failed!');
    //             }
    //         } else {
    //             return service_error('please give us currect credential')
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }


    // Migration work
    async userDataMigrationService(payload: Prisma.UserCreateInput) {
        try {
            const search = await prisma.user.findFirst({
                where: {
                    pink_id: payload?.id
                },
                select: {
                    id: true,
                    pink_id: true
                }
            });
            if (search && search?.pink_id) {
                if (payload.billing) {
                    payload.billing = {
                        create: {
                            meta_data: JSON.stringify(payload.billing)
                        }

                    }
                }

                if (payload.shipping) {
                    payload.shipping = {
                        // connectOrCreate: {
                        //     where: {
                        //         user_id: search.id
                        //     },
                        create: {
                            meta_data: JSON.stringify(payload.shipping)
                        }
                        // }
                    }
                }
                const resUpdate = await prisma.user.update({
                    where: {
                        id: search.id
                    },
                    data: {
                        email: payload.email,
                        first_name: payload.first_name,
                        last_name: payload.last_name,
                        role: payload.role,
                        username: payload.username,
                        billing: payload.billing,
                        shipping: payload.shipping
                    }
                });
                return service_success(resUpdate);
            } else {
                console.log("user created: [" + payload.id, payload.email + "]");
                payload.date_created ? payload.date_created = new Date(payload.date_created) : new Date();
                payload.date_created_gmt ? payload.date_created_gmt = new Date(payload.date_created_gmt) : new Date();

                const res = await prisma.user.create({
                    data: {
                        pink_id: payload.id ? payload.id : 0,
                        date_created: payload.date_created,
                        date_created_gmt: payload.date_created_gmt,
                        email: payload.email,
                        first_name: payload.first_name,
                        last_name: payload.last_name,
                        role: payload.role,
                        username: payload.username
                    }
                });

                if (payload.billing) {
                    payload.billing = {
                        // connectOrCreate: {
                        //     where: {
                        //         user_id: res.id
                        //     },
                        create: {
                            meta_data: JSON.stringify(payload.billing)
                        }
                        // }
                    }
                }

                if (payload.shipping) {
                    payload.shipping = {
                        // connectOrCreate: {
                        //     where: {
                        //         user_id: res.id
                        //     },
                        create: {
                            meta_data: JSON.stringify(payload.shipping)
                        }
                        // }
                    }
                }

                const resUpdate = await prisma.user.update({
                    where: {
                        id: res.id
                    },
                    data: {
                        billing: payload.billing,
                        shipping: payload.shipping
                    }
                });

                return service_success(resUpdate);
            }
        } catch (error) {
            return service_error(error);
        }

    }

    async changeAccountDetailsService(payload: { firstName: string, lastName: string, mobileNo: string, email: string, displayName: string, userId: number, userRole: number, username: string }) {
        try {
            let checkUserDetails = await prisma.user.findFirst({
                where: {
                    id: payload?.userId,
                    account_deleted: false,
                    OR: [
                        {
                            email: payload?.email
                        },
                        {
                            phone_no: payload?.mobileNo
                        }
                    ]
                }
            });

            console.log('checkUserDetails: ', checkUserDetails)
            let res = null;
            if (checkUserDetails) {
                if (payload?.userRole == 3) {
                    if (payload?.firstName != 'first' && payload?.lastName != "last" && payload?.email != `${payload?.username}.guest.temp`) {
                        let updateUsername = generateRandomUsername({ f: payload?.firstName, l: payload?.lastName });
                        let roleId = await getRoleId('customer');

                        let data: any = {
                            first_name: payload?.firstName,
                            last_name: payload?.lastName,
                            username: updateUsername,
                            display_name: payload?.displayName,
                            email: payload?.email,
                            phone_no: payload?.mobileNo,
                        };

                        if (roleId?.success) {
                            data.role_id = roleId?.id
                        }

                        res = await prisma.user.update({
                            where: {
                                id: payload?.userId
                            },
                            data: data
                        });
                    } else {
                        return service_error('please change all default data');
                    }
                } else {
                    res = await prisma.user.update({
                        where: {
                            id: payload?.userId
                        },
                        data: {
                            first_name: payload?.firstName,
                            last_name: payload?.lastName,
                            display_name: payload?.displayName,
                            email: payload?.email,
                            phone_no: payload?.mobileNo
                        }
                    });
                }

                res = await prisma.user.findFirst({
                    where: {
                        id: payload?.userId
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
                })

            } else {
                return service_error("Your email or phone number is already exist. please provide different email or phone number.")
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getCurrentProfilePicture(userId: any) {
        try {
            const res = await prisma.user.findUnique({
                where: {
                    id: userId
                },
                select: {
                    avatar_url: true,
                }
            })
            const result = res?.avatar_url
            return service_success(result);

        } catch (error) {
            return service_error(error)
        }
    }

    async updateProfilePictureService({ userId, filename }: { userId: number; filename: string | null }) {
        try {
            let res = null;
            res = await prisma.user.update({
                where: { id: userId },
                data: {
                    avatar_url: filename,
                },
            })
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }


    async createWalletTransactionService(payload: { amount: number, date: string, payment_id: string, razorpay_order_id: string }, userId: number, paymentStatus: string) {
        try {
            if (payload?.amount && payload?.date && payload?.payment_id && payload?.razorpay_order_id && userId) {
                const res = await prisma.walletTransaction.create({
                    data: {
                        order_id: payload?.razorpay_order_id,
                        payment_id: payload?.payment_id,
                        amount: payload?.amount,
                        user_id: userId,
                        created_at: payload?.date,
                        transaction_type: "CREDIT",
                        remarks: "Credited"
                    }
                });

                if (res?.id) {
                    const walletCheck = await prisma.wallet.count({
                        where: {
                            user_id: userId
                        }
                    });

                    if (walletCheck) {
                        const getWalletData = await prisma.wallet.findFirst({
                            where: {
                                user_id: userId
                            },
                            select: {
                                id: true,
                                total_amount: true
                            }
                        });
                        const WalletTotalAmount = getWalletData?.total_amount ? getWalletData?.total_amount : 0
                        let totalAmount = WalletTotalAmount + res?.amount;

                        const updateAmount = await prisma.wallet.updateMany({
                            where: {
                                user_id: userId
                            },
                            data: {
                                total_amount: totalAmount
                            }
                        });

                        const updateCurrentAmount = await prisma.walletTransaction.update({
                            where: {
                                id: res?.id
                            },
                            data: {
                                current_amount: totalAmount
                            }
                        });

                    } else {
                        const addAmount = await prisma.wallet.create({
                            data: {
                                user_id: userId,
                                total_amount: res?.amount
                            }
                        });
                    }
                }
                return service_success({
                    paymentStatus,
                    order_number: payload?.razorpay_order_id,
                    date: payload?.date,
                    amount: payload?.amount,
                    payment_id: payload?.payment_id
                });
            } else {
                return service_error("Give data carefully!")
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getTotalWalletAmountService(userId: bigint) {
        try {
            const res = await prisma.wallet.findFirst({
                where: {
                    user_id: userId
                },
                select: {
                    id: true,
                    total_amount: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // async walletTransactionDetailService(payload: { start_date: string, end_date: string }, userId: number) {
    //     try {

    //         if (payload?.start_date && payload?.end_date) {
    //             let startDate: any = new Date(payload?.start_date);
    //             let endDate: any = new Date(payload?.end_date);

    //             if ((startDate instanceof Date && !isNaN(startDate.getTime()) && (endDate instanceof Date && !isNaN(endDate.getTime())))) {
    //                 const res = await prisma.walletTransaction.findMany({
    //                     where: {
    //                         user_id: userId,
    //                         created_at: {
    //                             gte: startDate, // Start date
    //                             lte: endDate    // End date
    //                         }
    //                     },
    //                     orderBy: {
    //                         created_at: "asc"
    //                     },

    //                     select: {
    //                         id: true,
    //                         current_amount: true,
    //                         transaction_type: true,
    //                         amount: true
    //                     }
    //                 });
    //                 console.log('res::::::::::>>>>>>>>', res);
    //                 let transactionDetails: any = {};
    //                 if (res?.length) {
    //                     transactionDetails.opening_balance = res[0]?.current_amount
    //                     transactionDetails.opening_transaction_type = res[0]?.transaction_type,
    //                         transactionDetails.closing_balance = res[res.length - 1]?.current_amount,
    //                         transactionDetails.closing_transaction_type = res[res.length - 1]?.transaction_type,
    //                         transactionDetails.start_date = payload?.start_date,
    //                         transactionDetails.end_date = payload?.end_date

    //                     console.log('transactionDetails ===============>>>>>>>>', transactionDetails);

    //                 }
    //                 else {
    //                     let getPreviousData = await prisma.walletTransaction.findMany({
    //                         take: 2,
    //                         where: {
    //                             user_id: userId,
    //                             created_at: {
    //                                 lte: endDate
    //                             }
    //                         }
    //                     });
    //                     console.log("getPreviousData::::::::::::::::::::::", getPreviousData);


    //                     if (getPreviousData?.length) {
    //                         transactionDetails.opening_balance = getPreviousData[getPreviousData.length - 1]?.current_amount
    //                         transactionDetails.opening_transaction_type = getPreviousData[getPreviousData.length - 1]?.transaction_type,
    //                             transactionDetails.closing_balance = getPreviousData[getPreviousData.length - 1]?.current_amount,
    //                             transactionDetails.closing_transaction_type = getPreviousData[getPreviousData.length - 1]?.transaction_type,
    //                             transactionDetails.start_date = payload?.start_date,
    //                             transactionDetails.end_date = payload?.end_date
    //                     } else {
    //                         return service_error("No data available!");
    //                     }
    //                 }

    //                 return service_success(transactionDetails);
    //             } else {
    //                 return service_error("please enter valid data!");
    //             }
    //         } else {
    //             return service_error("please send data carefully!");
    //         }

    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async walletTransactionDetailService(payload: { start_date: string, end_date: string }, userId: number) {
        try {
            if (payload?.start_date && payload?.end_date) {
                let startDate: any = new Date(payload?.start_date);
                let endDate: any = new Date(payload?.end_date);

                endDate?.setHours(23, 59, 59, 999);

                if ((startDate instanceof Date && !isNaN(startDate.getTime()) && (endDate instanceof Date && !isNaN(endDate.getTime())))) {
                    const res = await prisma.walletTransaction.findMany({
                        where: {
                            user_id: userId,
                            created_at: {
                                gte: startDate,
                                lte: endDate
                            }
                        },
                        orderBy: {
                            // created_at: "asc"
                            id: "asc"
                        },
                        select: {
                            id: true,
                            current_amount: true,
                            transaction_type: true,
                            amount: true,
                            payment_id: true,
                            created_at: true,
                            remarks: true,
                        }
                    });
                    res.forEach(transaction => {
                        let utcDate = new Date(transaction.created_at);
                        let istDate = new Date(utcDate.getTime() + (5 * 60 + 30) * 60 * 1000);
                        transaction.created_at = istDate
                    });

                    // console.log('res::::::::::>>>>>>>>', res);
                    return service_success(res);
                } else {
                    return service_error("Please enter valid data!");
                }
            } else {
                return service_error("Please send data carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    // async walletTransactionDetailService(payload: { start_date: string, end_date: string }, userId: number) {
    //     try {
    //         if (payload?.start_date && payload?.end_date) {
    //             let startDate: any = new Date(payload?.start_date);
    //             let endDate: any = new Date(payload?.end_date);

    //             endDate?.setHours(23, 59, 59, 999);

    //             if ((startDate instanceof Date && !isNaN(startDate.getTime()) && (endDate instanceof Date && !isNaN(endDate.getTime())))) {
    //                 const res = await prisma.walletTransaction.findMany({
    //                     where: {
    //                         user_id: userId,
    //                         created_at: {
    //                             gte: startDate,
    //                             lte: endDate
    //                         }
    //                     },
    //                     orderBy: {
    //                         created_at: "asc"
    //                     },
    //                     select: {
    //                         id: true,
    //                         current_amount: true,
    //                         transaction_type: true,
    //                         amount: true
    //                     }
    //                 });

    //                 console.log('res::::::::::>>>>>>>>', res);

    //                 let transactionDetails: any = {};
    //                 if (res?.length) {
    //                     transactionDetails.opening_balance = res[0]?.current_amount;
    //                     transactionDetails.opening_transaction_type = res[0]?.transaction_type;
    //                     transactionDetails.closing_balance = res[res.length - 1]?.current_amount;
    //                     transactionDetails.closing_transaction_type = res[res.length - 1]?.transaction_type;
    //                     transactionDetails.start_date = payload?.start_date;
    //                     transactionDetails.end_date = payload?.end_date;

    //                     console.log('transactionDetails ===============>>>>>>>>', transactionDetails);
    //                     return service_success(transactionDetails);
    //                 } else {
    //                     let getPreviousData = await prisma.walletTransaction.findMany({
    //                         take: 2,
    //                         where: {
    //                             user_id: userId,
    //                             created_at: {
    //                                 lte: startDate
    //                             }
    //                         },
    //                         orderBy: {
    //                             created_at: "desc"
    //                         }
    //                     });

    //                     console.log("getPreviousData::::::::::::::::::::::", getPreviousData);

    //                     if (getPreviousData?.length) {
    //                         transactionDetails.opening_balance = getPreviousData[0]?.current_amount;
    //                         transactionDetails.opening_transaction_type = getPreviousData[0]?.transaction_type;
    //                         transactionDetails.closing_balance = getPreviousData[0]?.current_amount;
    //                         transactionDetails.closing_transaction_type = getPreviousData[0]?.transaction_type;
    //                         transactionDetails.start_date = payload?.start_date;
    //                         transactionDetails.end_date = payload?.end_date;
    //                         return service_success(transactionDetails);
    //                     } else {
    //                         return service_error("No data available!");
    //                     }
    //                 }
    //             } else {
    //                 return service_error("Please enter valid data!");
    //             }
    //         } else {
    //             return service_error("Please send data carefully!");
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async giftWalletAmountService(userId: any, amount: number, transaction_id: string, transaction_type: string) {
        try {
            const now = new Date()
            let res: any = "";
            const walletCheck = await prisma.wallet.count({
                where: {
                    user_id: userId
                }
            });

            if (walletCheck) {
                const getWalletData = await prisma.wallet.findFirst({
                    where: {
                        user_id: userId
                    },
                    select: {
                        id: true,
                        total_amount: true
                    }
                });
                const WalletTotalAmount = getWalletData?.total_amount ? getWalletData?.total_amount : 0
                console.log("WalletTotalAmount++++++", WalletTotalAmount);

                let totalAmount = 0;
                if (transaction_type === "CREDIT") {
                    totalAmount = WalletTotalAmount + amount;
                    res = await prisma.walletTransaction.create({
                        data: {
                            amount: amount,
                            user_id: userId,
                            created_at: now,
                            transaction_type: "CREDIT",
                            remarks: "Admin Wallet Gift"
                        }
                    });
                }
                else if (transaction_type === "DEBIT") {
                    totalAmount = (+WalletTotalAmount) - (+amount);
                    if (totalAmount < 0) {
                        return service_error("User do not have that wallet amount to debit.")
                    }
                    res = await prisma.walletTransaction.create({
                        data: {
                            amount: amount,
                            user_id: userId,
                            created_at: now,
                            transaction_type: "DEBIT",
                            remarks: "Admin wallet charge"
                        }
                    });
                }
                const gift_amount = await prisma.giftAmount.create({
                    data: {
                        user_id: userId,
                        amount: amount,
                        tansaction_id: transaction_id ? transaction_id : null
                    }
                })
                const updateAmount = await prisma.wallet.updateMany({
                    where: {
                        user_id: userId
                    },
                    data: {
                        total_amount: totalAmount
                    }
                });

                const updateCurrentAmount = await prisma.walletTransaction.update({
                    where: {
                        id: res?.id
                    },
                    data: {
                        current_amount: totalAmount
                    }
                });

            } else {
                const addAmount = await prisma.wallet.create({
                    data: {
                        user_id: userId,
                        total_amount: res?.amount
                    }
                });
            }
            const currentAmount = await prisma.wallet.findFirst({
                where: {
                    user_id: userId
                },
                select: {
                    total_amount: true
                }
            })
            return service_success({
                date: now,
                user: userId,
                amount: amount,
                currntAmount: currentAmount?.total_amount
            });
        } catch (error) {
            return service_error(error);
        }
    }
    // async allWalletTransactionDetailService(payload: { start_date: string, end_date: string, search?: string }) {
    //     try {
    //         if (payload?.start_date && payload?.end_date) {
    //             let startDate: any = new Date(payload?.start_date);
    //             let endDate: any = new Date(payload?.end_date);

    //             endDate?.setHours(23, 59, 59, 999);

    //             if ((startDate instanceof Date && !isNaN(startDate.getTime()) && (endDate instanceof Date && !isNaN(endDate.getTime())))) {
    //                 const whereCondition: any = {
    //                     created_at: {
    //                         gte: startDate,
    //                         lte: endDate,
    //                     },
    //                 };

    //                 if (payload?.search) {
    //                     const searchTerms = payload?.search.split(" ").filter(Boolean);
    //                     whereCondition.user = {
    //                         AND: searchTerms.map(term => ({
    //                             OR: [
    //                                 { first_name: { contains: term, mode: "insensitive" } },
    //                                 { last_name: { contains: term, mode: "insensitive" } },
    //                             ],
    //                         })),
    //                     };
    //                 }
    //                 const totalRecords = await prisma.walletTransaction.count({
    //                     where: whereCondition,
    //                 });
    //                 const res = await prisma.walletTransaction.findMany({
    //                     where: whereCondition,
    //                     orderBy: {
    //                         created_at: "desc"
    //                     },
    //                     select: {
    //                         id: true,
    //                         user: {
    //                             select: {
    //                                 id: true,
    //                                 email: true,
    //                                 phone_no: true,
    //                                 first_name: true,
    //                                 last_name: true
    //                             }
    //                         },
    //                         current_amount: true,
    //                         transaction_type: true,
    //                         order_id: true,
    //                         order_wallet: {
    //                             select: {
    //                                 order_id: true,
    //                             }
    //                         },
    //                         amount: true,
    //                         payment_id: true,
    //                         created_at: true,
    //                         remarks: true,
    //                     }
    //                 });
    //                 res.forEach(transaction => {
    //                     let utcDate = new Date(transaction.created_at);
    //                     let istDate = new Date(utcDate.getTime() + (5 * 60 + 30) * 60 * 1000);
    //                     transaction.created_at = istDate
    //                 });
    //                 // console.log('res::::::::::>>>>>>>>', response);
    //                 return service_success(res);
    //             } else {
    //                 return service_error("Please enter valid data!");
    //             }
    //         } else {
    //             return service_error("Please send data carefully!");
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async allWalletTransactionDetailService(payload: {
        start_date?: string,
        end_date?: string,
        search?: string,
        page?: number,
        row_per_page?: number
    }) {
        try {
            let startDate: Date;
            let endDate: Date;

            if (payload?.start_date && payload?.end_date) {
                startDate = new Date(payload.start_date);
                endDate = new Date(payload.end_date);
            } else {
                startDate = new Date("2020-01-01T00:00:00Z");
                endDate = new Date();
            }

            endDate.setHours(23, 59, 59, 999);
            const threeMonthsAgo = new Date();
            threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

            if (payload?.start_date && startDate < threeMonthsAgo) {
                return service_error("If you want data older than 3 months, click here to download the file");
            }

            if (!(startDate instanceof Date && !isNaN(startDate.getTime()) && (endDate instanceof Date && !isNaN(endDate.getTime())))) {
                return service_error("Please enter valid data!");
            }

            let whereCondition: any = {
                created_at: {
                    gte: startDate,
                    lte: endDate,
                },
            };

            if (payload?.search) {
                const searchTerms = payload.search.split(" ").filter(Boolean);
                whereCondition.OR = [
                    {
                        payment_id: { contains: payload.search, mode: "insensitive" }
                    },
                    {
                        user: {
                            AND: searchTerms.map(term => {
                                const filters: any[] = [
                                    { first_name: { contains: term, mode: "insensitive" } },
                                    { last_name: { contains: term, mode: "insensitive" } },
                                    { phone_no: { contains: term, mode: "insensitive" } }
                                ];

                                if (!isNaN(Number(term))) {
                                    filters.push({ id: Number(term) });
                                }

                                return { OR: filters };
                            }),
                        }
                    }
                ];
            }

            const totalRecords = await prisma.walletTransaction.count({ where: whereCondition });

            const res = await prisma.walletTransaction.findMany({
                where: whereCondition,
                orderBy: { created_at: "desc" },
                select: {
                    id: true,
                    user: {
                        select: {
                            id: true,
                            email: true,
                            phone_no: true,
                            first_name: true,
                            last_name: true
                        }
                    },
                    current_amount: true,
                    transaction_type: true,
                    order_id: true,
                    order_wallet: { select: { order_id: true } },
                    amount: true,
                    payment_id: true,
                    created_at: true,
                    remarks: true,
                    platform_order_id: true,
                },
                skip: payload?.page && payload?.row_per_page ? (payload.page - 1) * payload.row_per_page : undefined,
                take: payload?.page && payload?.row_per_page ? payload.row_per_page : undefined,
            });

            const result = await Promise.all(
                res.map(async (transaction) => {
                    let orderId = transaction.platform_order_id;
                    let ordered_from = "";
                    let isPinkStoreOrder = null;

                    if (orderId && /^[0-9]+$/.test(orderId)) {
                        const numericOrderId = BigInt(orderId);
                        const isStoreOrder = await prisma.order.count({
                            where: { id: numericOrderId }
                        });
                        isPinkStoreOrder = isStoreOrder > 0;
                        ordered_from = "Store Order";
                    } else if (orderId === null) {
                        ordered_from = "";
                    } else {
                        isPinkStoreOrder = false;
                        ordered_from = "Grooming Order";
                    }

                    const utcDate = new Date(transaction.created_at);
                    const istDate = new Date(utcDate.getTime() + (5.5 * 60 * 60 * 1000));

                    return {
                        ...transaction,
                        created_at: istDate,
                        ordered_from,
                    };
                })
            );

            return service_success({ total_count: totalRecords, details: result });

        } catch (error) {
            return service_error(error);
        }
    }

    async archiveOldWalletTransactions() {
        try {
            const threeMonthsAgo = new Date();
            console.log("new date is ----------->>>>>>>>", threeMonthsAgo)
            threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 1)
            console.log("threeMonthAgo is --------------->>>>>>", threeMonthsAgo)

            const oldTransactions = await prisma.walletTransaction.findMany({
                where: {
                    created_at: {
                        lte: threeMonthsAgo,
                    },
                },
            });
            console.log("oldtransactions is ------------>>>>>>>>", oldTransactions)
            if (oldTransactions.length === 0) {
                return service_success("No old transactions to archive.");
            }
            // if (oldTransactions.length > 0) {
            //     await prisma.archivedWalletTransaction.createMany({
            //       data: oldTransactions.map((t) => ({
            //         pink_id: t.id,
            //         order_id: t.order_id,
            //         payment_id: t.payment_id,
            //         amount: t.amount,
            //         remarks: t.remarks,
            //         order_wallet_id: t.order_wallet_id,
            //         transaction_type: t.transaction_type,
            //         current_amount: t.current_amount,
            //         currency: t.currency,
            //         payment_method: t.payment_method,
            //         transaction_id: t.transaction_id,
            //         user_id: t.user_id,
            //         created_at: t.created_at,
            //       })),
            //       skipDuplicates: true,
            //     });
            // }

            const existingArchived = await prisma.archivedWalletTransaction.findMany({
                where: {
                    pink_id: {
                        in: oldTransactions.map(t => t.id)
                    }
                },
                select: {
                    pink_id: true
                }
            });
            const existingIds = new Set(existingArchived.map(e => Number(e.pink_id)));
            const newTransactionsToArchive = oldTransactions.filter(t => !existingIds.has(Number(t.id)));

            if (newTransactionsToArchive.length > 0) {
                await prisma.archivedWalletTransaction.createMany({
                    data: newTransactionsToArchive.map((t) => ({
                        pink_id: t.id,
                        order_id: t.order_id,
                        payment_id: t.payment_id,
                        amount: t.amount,
                        remarks: t.remarks,
                        order_wallet_id: t.order_wallet_id,
                        transaction_type: t.transaction_type,
                        current_amount: t.current_amount,
                        currency: t.currency,
                        payment_method: t.payment_method,
                        transaction_id: t.transaction_id,
                        user_id: t.user_id,
                        created_at: t.created_at,
                    })),
                    skipDuplicates: true,
                });
            }

            return service_success(newTransactionsToArchive)

        } catch (error) {
            return service_error(error)
        }
    }

    async getArchivedWalletDataService() {
        try {
            const archivedData = await prisma.archivedWalletTransaction.findMany({
                orderBy: {
                    created_at: 'desc'
                },
                select: {
                    pink_id: true,
                    id: true,
                    order_id: true,
                    payment_id: true,
                    amount: true,
                    remarks: true,
                    order_wallet_id: true,
                    transaction_type: true,
                    current_amount: true,
                    transaction_id: true,
                    user_id: true,
                    created_at: true
                }
            });
            console.log('archived wallet data is----->>>>>>>>>>', archivedData)
            return service_success(archivedData);
        } catch (error) {
            console.error("Error in archivedData wallet :", error);
            return service_error(error);
        }
    }

    async checkAdminCredentialService(credential: string) {
        try {
            const res = await prisma.user.findFirst({
                where: {
                    OR: [
                        {
                            email: credential
                        },
                        {
                            username: credential
                        }
                    ]
                },
                select: {
                    id: true,
                    password: true,
                    email: true,
                    phone_no: true,
                    username: true,
                    role: {
                        select: {
                            id: true,
                            label: true
                        }
                    }
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async userTokenCount(userId: any) {
        try {
            let userTokenCount = await prisma.userToken.count({
                where: {
                    user_id: userId
                }
            })

            return service_success(userTokenCount);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateUserToken(userId: any, oldToken: any, token: string, expire_date: any) {
        try {
            let updateUserToken = await prisma.userToken.updateMany({
                where: {
                    user_id: userId,
                    token: oldToken
                },
                data: {
                    token: token,
                    ex_date: expire_date
                }
            })

            return service_success(updateUserToken);
        } catch (error) {
            return service_error(error);
        }
    }

    async addUserToken(userId: any, token: string, expire_date: any) {
        try {
            let addUserToken = await prisma.userToken.create({
                data: {
                    user_id: userId,
                    token: token,
                    ex_date: expire_date
                }
            })

            return service_success(addUserToken);
        } catch (error) {
            return service_error(error);
        }
    }

    async sendRequestService(phone_number: any, email_id: string) {
        try {
            const find_user = await prisma.user.findFirst({
                where: {
                    phone_no: phone_number
                }
            })
            // console.log("email_id----->>>>>>>>>", email_id);


            if (!find_user) {
                return service_error("User not found.");
            }

            const find_status = await prisma.status.findFirst({
                where: {
                    title: "Pending"
                },
                select: {
                    id: true
                }
            })
            const status_id = find_status?.id ? find_status?.id : 4
            const existingRequest = await prisma.userDataRequest.findFirst({
                where: {
                    user_id: find_user?.id,
                    // user_email: email_id,
                    status_id: find_status?.id
                }
            });

            if (existingRequest) {
                return service_error("Request already exists. Please wait for approval.");
            }
            else {
                const send_request = await prisma.userDataRequest.create({
                    data: {
                        user_id: find_user?.id,
                        user_email: email_id,
                        status_id: status_id
                    }
                })
                return service_success(send_request);
            }
        } catch (error) {
            return service_error(error);
        }
    }

    // async getRequestService() {
    //     try {
    //         const all_request = await prisma.userDataRequest.findMany({
    //             orderBy: {
    //                 created_at: "desc"
    //             },
    //             select: {
    //                 id: true,
    //                 user_id: true,
    //                 user_email: true,
    //                 status: {
    //                     select: {
    //                         id: true,
    //                         title: true
    //                     }
    //                 },
    //                 created_at: true,
    //             }
    //         })
    //         return service_success(all_request);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getRequestService(payload: any) {
        try {
            const searchTerm = payload.search ? payload.search.toLowerCase() : '';

            const all_request = await prisma.userDataRequest.findMany({
                where: {
                    OR: [
                        {
                            user_email: {
                                contains: searchTerm,
                                mode: 'insensitive'  // Case insensitive search
                            }
                        },
                        {
                            status: {
                                title: {
                                    contains: searchTerm,
                                    mode: 'insensitive'  // Case insensitive search
                                }
                            }
                        }
                    ]
                },
                orderBy: {
                    created_at: 'desc'
                },
                select: {
                    id: true,
                    user_id: true,
                    user_email: true,
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    created_at: true,
                }
            });

            return service_success(all_request);
        } catch (error) {
            return service_error(error);
        }
    }


    async updateRequestService(_id: number, status: string) {
        try {
            const find = await prisma.status.findFirst({
                where: {
                    title: status
                },
                select: {
                    id: true,
                }
            })
            const update = await prisma.userDataRequest.update({
                where: {
                    id: _id
                },
                data: {
                    status_id: find?.id
                }
            })
            if (status === "Approve") {
                const requestData = await prisma.userDataRequest.findUnique({
                    where: {
                        id: _id
                    },
                    select: {
                        id: true,
                        user_email: true,
                        user: {
                            select: {
                                id: true,
                                first_name: true,
                                last_name: true,
                                phone_no: true,
                                username: true,
                                email: true,
                                order: {
                                    select: {
                                        id: true,
                                        order_items: {
                                            select: {
                                                order_product_lookup: {
                                                    select: {
                                                        product: {
                                                            select: {
                                                                id: true,
                                                                name: true,
                                                                regular_price: true,
                                                                sale_price: true,
                                                            }
                                                        },
                                                        variation: {
                                                            select: {
                                                                id: true,
                                                                regular_price: true,
                                                                sale_price: true,
                                                                attributes: {
                                                                    select: {
                                                                        name: true,
                                                                    },
                                                                },
                                                                productVariationTerms: {
                                                                    select: {
                                                                        term: {
                                                                            select: {
                                                                                name: true,
                                                                            }
                                                                        }
                                                                    }
                                                                }
                                                            }
                                                        },
                                                        p_qty: true,
                                                        p_gross_revenue: true,
                                                        p_net_revenue: true,
                                                        promotional_discount_applicable_qty: true,
                                                        promotional_discount_amount: true
                                                    }
                                                }
                                            }
                                        },
                                        order_status: {
                                            select: {
                                                total_sales: true,
                                                net_total: true,
                                                num_items_slod: true,
                                                date_paid: true,
                                                payment_method: true,
                                                transaction_id: true,
                                                shipping_total: true,
                                                coupon: {
                                                    select: {
                                                        code: true,
                                                        couponMetaData: {
                                                            select: {
                                                                general: {
                                                                    select: {
                                                                        type: true,
                                                                        amount: true
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                },
                                                shipping: true,
                                            }
                                        }
                                    }
                                },
                                walletTransactions: {
                                    select: {
                                        order_id: true,
                                        payment_id: true,
                                        amount: true,
                                        transaction_type: true,
                                        current_amount: true,
                                        remarks: true,
                                        order_wallet: {
                                            select: {
                                                order_id: true,
                                                amount: true
                                            }
                                        }
                                    }
                                },
                                billing: {
                                    select: {
                                        meta_data: true,
                                    }
                                },
                                shipping: {
                                    select: {
                                        id: true,
                                        meta_data: true
                                    }
                                }
                            }
                        },
                    }
                })
                const billing = requestData?.user?.billing[0]?.meta_data ? JSON.parse(requestData?.user?.billing[0]?.meta_data) : []
                const shipping = requestData?.user.shipping.map(ship => JSON.parse(ship.meta_data));

                // console.log("billing + shipping", billing, shipping);


                const user_information = {
                    Name: `${requestData?.user?.first_name} ${requestData?.user?.last_name}`,
                    Username: requestData?.user.username,
                    Email: requestData?.user.email,
                    Phone_number: requestData?.user.phone_no,
                }
                const orderData = await prisma.order.findMany({
                    where: {
                        customer_id: requestData?.user?.id
                    },
                    select: {
                        id: true
                    }
                })
                function transformOrderData(apiResponse: any) {

                    if (!apiResponse?.user?.order || apiResponse.user.order.length === 0) {
                        return { success: false, message: "No order data found" };
                    }

                    const transformedOrders = apiResponse?.user?.order.map((order: any) => {
                        const orderStatus = order?.order_status;
                        const shippingData = JSON.parse(orderStatus?.shipping || "{}");

                        // Extract coupon details if available
                        let couponDetails = null;
                        if (orderStatus?.coupon) {
                            couponDetails = {
                                code: orderStatus?.coupon.code,
                                type: orderStatus?.coupon.couponMetaData.general.type,
                                amount: orderStatus?.coupon.couponMetaData.general.amount
                            };
                        }
                        return {
                            total_sales: orderStatus?.total_sales,
                            net_total: orderStatus?.net_total,
                            number_of_items: orderStatus?.num_items_slod,
                            payment_method: orderStatus?.payment_method,
                            transaction_id: orderStatus?.transaction_id || null,
                            shipping_total: orderStatus?.shipping_total,
                            order_date: orderStatus?.date_paid,
                            coupon: couponDetails || null,
                            shipping_address: {
                                name: `${shippingData?.first_name} ${shippingData?.last_name}`,
                                phone: shippingData?.phone,
                                email: shippingData?.email,
                                address_1: shippingData?.address_1,
                                postcode: shippingData?.postcode,
                                locality: shippingData?.locality,
                                landmark: shippingData?.landmark,
                                city: shippingData?.city,
                                state: shippingData?.state,
                                address_type: shippingData?.address_type
                            },
                            order_items: order?.order_items.map((item: any) => {
                                const productData = item?.order_product_lookup;
                                const product = productData?.product;
                                const variation = productData?.variation;
                                let regular_price = 0;
                                let sales_price = 0
                                if (variation !== null) {
                                    regular_price = variation?.regular_price
                                        ? (variation?.regular_price)
                                        : 0.00;
                                    sales_price = variation?.sale_price
                                        ? Number(parseFloat(variation?.sale_price))
                                        : regular_price;

                                } else {
                                    regular_price = product?.regular_price
                                        ? (product?.regular_price)
                                        : 0.00;
                                    sales_price = product?.sale_price
                                        ? Number(parseFloat(product?.sale_price))
                                        : regular_price;
                                }

                                return {
                                    name: product?.name,
                                    regular_price: regular_price,
                                    sale_price: sales_price,
                                    variation: variation
                                        ? {
                                            type: variation?.productVariationTerms?.[0]?.term?.name || null,
                                            attributes: variation?.attributes
                                                ?.map((attr: { name: string }) => attr.name)
                                                .join(", ") || null
                                        }
                                        : null,
                                    quantity: productData.p_qty,
                                    item_discount: ((+regular_price) - (+sales_price)).toFixed(2),
                                    promotional_discount: productData?.promotional_discount_amount || null
                                };
                            })
                        };
                    });

                    return { transformedOrders };
                }
                // console.log("requestData-->_<:>_<:>_<:>_<:>>>", requestData?.user?.walletTransactions);

                const wallet_transaction = requestData?.user?.walletTransactions ? requestData?.user?.walletTransactions : []
                function transformWalletTransactions(walletTransactions: any[]) {
                    if (!walletTransactions || walletTransactions.length === 0) {
                        return { transactions: [], current_balance: 0 };
                    }

                    const transactions = walletTransactions.map((txn) => {
                        const formattedTxn: any = {
                            transaction_type: txn.transaction_type,
                            amount: txn.amount,
                            remarks: txn.remarks,
                        };

                        if (txn.transaction_type === "DEBIT" && txn.order_wallet) {
                            formattedTxn.use_in_order = `#${txn.order_wallet.order_id}`;
                        } else {
                            formattedTxn.order_id = txn.order_id;
                            formattedTxn.payment_id = txn.payment_id;
                        }

                        return formattedTxn;
                    });
                    const current_balance = walletTransactions[walletTransactions.length - 1]?.current_amount || 0;
                    return { transactions, current_balance };
                }
                const wallet_transaction_details = transformWalletTransactions(wallet_transaction)

                const transformedData = transformOrderData(requestData);
                const data = { Account_Details: user_information, Orders: transformedData.transformedOrders, Wallet_Transaction_Details: wallet_transaction_details }
                const filePath = path.join(__dirname, 'data.txt');
                // const json = fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
                fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
                const fileBuffer = fs.readFileSync(filePath);

                console.log("fileBuffer----->>>>>", fileBuffer);

                const userEmail = requestData?.user_email ? requestData?.user_email : ''
                const subject = "Request Approved"
                const html_content = `<p>Hello ${requestData?.user?.first_name} ${requestData?.user?.last_name},</p>
                <p>Your data request has been approved. Please find your requested data attached in the text file.</p>
                <p>Best regards,</p>
                <p>Pinkpaws</p>`;
                await sendEmailToCustomer(userEmail, subject, html_content, fileBuffer);
                return service_success({ Account_Details: user_information, Orders: transformedData.transformedOrders, Billing_Address: billing, Shipping_Address: shipping, Wallet_Transaction_Details: wallet_transaction_details });

            }
            else if (status === "Reject") {
                const userData = await prisma.userDataRequest.findUnique({
                    where: {
                        id: _id
                    },
                    select: {
                        id: true,
                        user_email: true
                    }
                })
                const userEmail = userData?.user_email ? userData?.user_email : ''
                const subject = "Request Rejected";
                const html_content = `<p> We regret to inform you that your request has been declined by the admin. </p>
                <p>Best regards,</p>
                <p>Pinkpaws</p>`;
                await sendEmailToCustomer(userEmail, subject, html_content);
                return service_success('Request Rejected.');
            }
        } catch (error) {
            return service_error(error);
        }
    }


    async quickverifyService(payload: any) {
        try {
            const user = await prisma.user.findFirst({
                where: {
                    OR: [
                        {
                            phone_no: String(payload?.c)
                        },
                        {
                            email: String(payload?.c ? payload.c.toLowerCase() : "")
                        }
                    ]
                },
                select: {
                    id: true
                }
            });
            if (user?.id) {
                return service_success("already exit!");
            } else {
                return service_success("");
            }
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new UserService;