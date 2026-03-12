import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";

class StoreLocationService {
    constructor() {
    }

    async createStoreLocationService(payload: Prisma.StoreLocationCreateManyInput) {
        try {
            if (payload?.title && payload?.slug && payload?.address_1 && payload?.city && payload?.state && payload?.zip_code && payload?.country && payload?.latitude && payload?.longitude && payload?.phone_no && payload?.email) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.storeLocation.count({
                        where: {
                            slug: tempSlug
                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);
                const site_code = Number(payload?.site_code);
                const gst_number = payload?.GSTIN;

                const res = await prisma.storeLocation.create({
                    data: {
                        title: payload?.title,
                        slug: tempSlug,
                        address_1: payload?.address_1,
                        address_2: payload?.address_2,
                        city: payload?.city,
                        state: payload?.state,
                        zip_code: payload?.zip_code,
                        country: payload?.country,
                        site_code: site_code,
                        GSTIN: gst_number,
                        latitude: payload?.latitude,
                        longitude: payload?.longitude,
                        phone_no: payload?.phone_no,
                        email: payload?.email
                    }
                })
                await prisma.adminLog.create({
                    data: {
                        note: `Store location created by admin. Title: #(${payload?.title})`,
                        field: "storeLocation",
                        status: "created"
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateStoreLocationService(payload: Prisma.StoreLocationCreateManyInput) {
        try {
            const site_code = Number(payload?.site_code);
            const gst_number = payload?.GSTIN;

            const res = await prisma.storeLocation.update({
                where: {
                    id: payload?.id
                },
                data: {
                    title: payload?.title,
                    slug: payload?.slug,
                    address_1: payload?.address_1,
                    address_2: payload?.address_2,
                    city: payload?.city,
                    state: payload?.state,
                    zip_code: payload?.zip_code,
                    country: payload?.country,
                    site_code: site_code,
                    GSTIN: gst_number,
                    latitude: payload?.latitude,
                    longitude: payload?.longitude,
                    phone_no: payload?.phone_no,
                    email: payload?.email
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Store location updated by admin. Title: #(${payload?.title})`,
                    field: "storeLocation",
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
                    const get = await prisma.storeLocation.findFirst({
                        where: {
                            id: store_location_id[s]
                        }
                    })
                    await prisma.adminLog.create({
                        data: {
                            note: `Store location deleted by admin. Title: #(${get?.title})`,
                            field: "storeLocation",
                            status: "deleted"
                        }
                    })
                    const res = await prisma.storeLocation.deleteMany({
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
                    title: {
                        search: searchWord
                    },
                    slug: {
                        search: searchWord
                    },
                    address_1: {
                        search: searchWord
                    },
                    address_2: {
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
                    orderBy: {
                        site_code: 'asc'
                    },
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        site_code: true,
                        GSTIN: true,
                        latitude: true,
                        longitude: true,
                        address_1: true,
                        address_2: true
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    orderBy: {
                        site_code: 'asc'
                    },
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        site_code: true,
                        GSTIN: true,
                        latitude: true,
                        longitude: true,
                        address_1: true,
                        address_2: true
                    }
                }
            }

            const res = await prisma.storeLocation.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    async getStoreLocationByIdService(store_location_id: number) {
        try {
            const res = await prisma.storeLocation.findFirst({
                where: {
                    id: +(store_location_id)
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // client side
    async getStoreLocationService(payload: { store_search: number, search_radius: number, latitude: number, longitude: number, max_results: number }) {
        try {

            // store_search: false
            // lat: 22.57435
            // lng: 88.36287
            // max_results: 25
            // search_radius: 50
            let res = null;

            let search = payload?.store_search ? payload?.store_search : false;

            if (search) {
                // Convert distance from kilometers to degrees (approximation)
                const distanceDegrees = (payload?.search_radius / 111); // Approximation: 1 degree is approximately 111 km

                // console.log('dis: ', distanceDegrees)

                res = await prisma.storeLocation.findMany({
                    take: payload?.max_results,
                    where: {
                        AND: [
                            {
                                latitude: {
                                    gte: payload?.latitude - distanceDegrees,
                                    lte: payload?.latitude + distanceDegrees,
                                }
                            },
                            {
                                longitude: {
                                    gte: payload?.longitude - distanceDegrees,
                                    lte: payload?.longitude + distanceDegrees,
                                }
                            }
                        ]
                    }
                });
            } else {
                res = await prisma.storeLocation.findMany({
                    // skip: (payload?.page - 1) * payload?.rowsPerPage,
                    // take: payload?.rowsPerPage,
                });
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new StoreLocationService;