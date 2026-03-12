import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";

class StoreAddressService {
    constructor() {
    }

    async createStoreLocationService(payload: any) {
        try {
            const res = await prisma.storeAddress.create({
                data: {
                    address_line_one: payload?.address_line_one,
                    address_line_two: payload?.address_line_two,
                    city: payload?.city,
                    country: payload?.country,
                    post_code: payload?.post_code,
                    state: payload?.state
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Store address created by admin. Address: #(${payload?.address_line_one})`,
                    field: "storeAddress",
                    status: "created"
                }
            })
            return service_success(res);

        } catch (error) {
            return service_error(error);
        }
    }

    async updateStoreLocationService(payload: any) {
        try {
            const res = await prisma.storeAddress.update({
                where: {
                    id: payload.id
                },
                data: payload
            })
            await prisma.adminLog.create({
                data: {
                    note: `Store address updated by admin. Address: #(${payload?.address_line_one})`,
                    field: "storeAddress",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteStoreLocationService(store_location_id: number[]) {
        try {
            if (store_location_id && store_location_id?.length) {
                for (let s = 0; s < store_location_id.length; s++) {
                    const get = await prisma.storeAddress.findFirst({
                        where: {
                            id: store_location_id[s]
                        }
                    })
                    await prisma.adminLog.create({
                        data: {
                            note: `Store address deleted by admin. Address: #(${get?.address_line_one})`,
                            field: "storeAddress",
                            status: "deleted"
                        }
                    })
                    const res = await prisma.storeAddress.deleteMany({
                        where: {
                            id: store_location_id[s]
                        }
                    });
                }
            }
            return service_success("Delete StoreLocator Recode Successfully Completed!");
        } catch (error) {
            return service_error(error);
        }
    }

    async getStoreLocationsService(payload: { page: number, rowsPerPage: number, search: any }) {
        try {
            console.log('pay: ', payload)
            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    address_line_one: {
                        search: searchWord
                    },
                    address_line_two: {
                        search: searchWord
                    },
                    city: {
                        search: searchWord
                    },
                    country: {
                        search: searchWord
                    },
                    state: {
                        search: searchWord
                    },
                    post_code: {
                        search: searchWord
                    }
                })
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
                        id: true,
                        address_line_one: true,
                        address_line_two: true,
                        city: true,
                        country: true,
                        state: true,
                        post_code: true
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        address_line_one: true,
                        address_line_two: true,
                        city: true,
                        country: true,
                        state: true,
                        post_code: true
                    }
                }
            }

            const res = await prisma.storeAddress.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    async getStoreLocationByIdService(store_location_id: number) {
        try {
            const res = await prisma.storeAddress.findFirst({});
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new StoreAddressService;