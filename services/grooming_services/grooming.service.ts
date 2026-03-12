import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../../_helpers/response.helper";
import prisma from "../../util/prisma_client";
import { generateRandomUsername, getRoleId, getStatusId } from "../../util/common";

class GroomingService {
    constructor() {
    }

    async checkGroomingUserService(payload: { phone_no: string, email_id: string, p_id?: number }) {
        try {
            let resData = null;
            let condition = {};

            if (payload?.phone_no != null && payload?.email_id == null) {
                condition = {
                    phone_no: payload?.phone_no
                }
            } else if (payload?.phone_no == null && payload?.email_id != null) {
                condition = {
                    email: payload?.email_id
                }
            } else if (payload?.p_id) {
                condition = {
                    id: payload?.p_id
                }
            }
            else {
                return service_success(resData);
            }

            const res = await prisma.user.findFirst({
                where: condition,
                select: {
                    id: true,
                    phone_no: true,
                    email: true
                }
            })

            if (res && res?.id) {
                resData = res;
            }
            return service_success(resData);
        } catch (error) {
            return service_error(error);
        }
    }

    async registerGroomingCustomerService(payload: { phone_no: string, email_id: string, first_name: string, last_name: string, id: number }) {
        try {
            let resposne = null;
            if (payload?.id) {
                const updateUser = await prisma.user.update({
                    where: {
                        id: payload?.id
                    },
                    data: {
                        first_name: payload?.first_name,
                        last_name: payload?.last_name,
                        email: payload?.email_id,
                        phone_no: payload?.phone_no,
                    }
                });

                console.log('payloadd', payload, updateUser);
                resposne = updateUser;
            } else {
                let username = generateRandomUsername({ f: payload?.first_name, l: payload?.last_name });
                const role_data = await getRoleId('customer');
                let roleId = role_data?.id;

                const status_data = await getStatusId('Published');
                let statusId = status_data?.id;

                const createUser = await prisma.user.create({
                    data: {
                        first_name: payload?.first_name,
                        last_name: payload?.last_name,
                        username: username,
                        role_id: roleId!,
                        email: payload?.email_id,
                        phone_no: payload?.phone_no,
                        pink_id: 0,
                        display_name: `${payload?.first_name} ${payload?.last_name}`,
                        status_id: statusId,
                    }
                });

                if (createUser && createUser?.id) {
                    const createWallet = await prisma.wallet.create({
                        data: {
                            user_id: createUser?.id,
                            total_amount: 0
                        }
                    })
                }

                resposne = createUser;
            }

            return service_success(resposne);
        } catch (error) {
            return service_error(error);
        }
    }

    async getGroomingCustomerDetailsService(payload: { phone_no: string, email_id: string }) {
        try {
            let resData = null;
            let condition = {};

            const prisma1 = prisma.$extends({
                result: {
                    user: {
                        phone_number: {
                            needs: { phone_no: true },
                            compute(data) {
                                return `${data?.phone_no}`
                            }
                        },
                        firstName: {
                            needs: { first_name: true },
                            compute(data) {
                                return `${data?.first_name}`
                            }
                        },
                        lastName: {
                            needs: { last_name: true },
                            compute(data) {
                                return `${data?.last_name}`
                            }
                        },
                    }
                }
            })

            if (payload?.phone_no != null && payload?.email_id == null) {
                condition = {
                    phone_no: payload?.phone_no
                }
            } else if (payload?.phone_no == null && payload?.email_id != null) {
                condition = {
                    email: payload?.email_id
                }
            } else {
                return service_success(resData);
            }

            const res = await prisma1.user.findFirst({
                where: condition,
                select: {
                    id: true,
                    phone_number: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                }
            })

            if (res && res?.id) {
                resData = res;
            }

            console.log("resData: ", resData);
            return service_success(resData);
        } catch (error) {
            return service_error(error);
        }
    }

    async addOrUpdateAddresseService(payload: { user_id: number, shipping_address: any, shipping_id: any }) {
        try {
            let res: any;
            if (payload?.shipping_id) {
                res = await prisma.userShippingAddress.update({
                    where: {
                        id: payload?.shipping_id
                    },
                    data: {
                        meta_data: JSON.stringify(payload?.shipping_address)
                    }
                });
                if (payload?.shipping_address?.default) {
                    let otherShippingAddresses = await prisma.userShippingAddress.findMany({
                        where: {
                            id: {
                                notIn: [payload?.shipping_id]
                            },
                            user_id: payload?.user_id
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
                }
            } else {
                res = await prisma.userShippingAddress.create({
                    data: {
                        user_id: payload?.user_id,
                        meta_data: JSON.stringify(payload?.shipping_address)
                    }
                });
            }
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
}

export default new GroomingService;