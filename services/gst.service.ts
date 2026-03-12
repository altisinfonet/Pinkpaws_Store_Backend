import { Prisma, PrismaClient } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";

class GSTService {
    constructor() { }

    async createGstService(payload: Prisma.GSTCreateInput) {
        try {
            if (payload && payload?.hsn_no != null && payload?.gst_percentage != null) {

                const checkHsnNo = await prisma.gST.count({
                    where: {
                        hsn_no: Number(payload?.hsn_no)
                    }
                });

                if (checkHsnNo) {
                    return service_error("HSN number is already exist!");
                }

                const res = await prisma.gST.create({
                    data: {
                        hsn_no: Number(payload?.hsn_no),
                        gst_percentage: Number(payload?.gst_percentage)
                    }
                });
                return service_success(res);
            } else {
                return service_error("please send required data!")
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async hsnSearchService(payload: { search: number }) {
        try {
            // const searchTerm = (payload?.search ?? "").toString().trim();
            //     if (!searchTerm) {
            //     return service_error("Search term cannot be empty.");
            // }   
            let hsnRes = await prisma.gST.findMany({
                select: {
                    id: true,
                    hsn_no: true
                }
            });
            // const filteredResults = hsnRes.filter(item => item.hsn_no.toString());
            const transformedResults = hsnRes.map(item => ({
                id: item.id,
                label: item.hsn_no
            }));

            return service_success(transformedResults);
        } catch (error: any) {
            return service_error(error);
        }
    }

    async getGstService(payload: { page: number; rowsPerPage: number; search: string }) {
        try {
            const searchValue = payload?.search?.trim();
            let whereCondition: any = {};
            if (searchValue && !isNaN(Number(searchValue))) {
                const numericSearch = Number(searchValue);

                whereCondition = {
                    OR: [
                        { hsn_no: numericSearch },
                        { gst_percentage: numericSearch }
                    ]
                };
            }
            let res = null;

            if (payload?.page && payload?.rowsPerPage) {
                res = await prisma.gST.findMany({
                    skip: (payload.page - 1) * payload.rowsPerPage,
                    take: payload.rowsPerPage,
                    where: whereCondition,
                    select: {
                        id: true,
                        hsn_no: true,
                        gst_percentage: true,
                        _count: {
                            select: {
                                Product: true
                            }
                        }
                    }
                });
            } else {
                res = await prisma.gST.findMany({
                    where: whereCondition,
                    select: {
                        hsn_no: true,
                        gst_percentage: true,
                        _count: {
                            select: {
                                Product: true
                            }
                        }
                    }
                });
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // async getGstService(payload: { page: number, rowsPerPage: number, search: string }) {
    //     try {
    //         let res = null;

    //         if (payload?.page && payload?.rowsPerPage) {
    //             res = await prisma.gST.findMany({
    //                 skip: (payload?.page - 1) * payload?.rowsPerPage,
    //                 take: payload?.rowsPerPage,
    //                 select: {
    //                     id: true,
    //                     hsn_no: true,
    //                     gst_percentage: true,
    //                     _count: {
    //                         select: {
    //                             Product: true,
    //                         }
    //                     }
    //                 }
    //             });
    //         } else {
    //             res = await prisma.gST.findMany({
    //                 select: {
    //                     hsn_no: true,
    //                     gst_percentage: true,
    //                     _count: {
    //                         select: {
    //                             Product: true,
    //                         }
    //                     }
    //                 }
    //             });
    //         }
    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getGstByIdService(id: number) {
        try {
            const res = await prisma.gST.findFirst({
                where: {
                    id: Number(id)
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteGstByIdService(id: number[]) {
        try {
            if (id && id?.length) {
                for (let t = 0; t < id.length; t++) {
                    const res = await prisma.gST.deleteMany({
                        where: {
                            id: id[t]
                        }
                    });
                }
            }
            return service_success("res");

        } catch (error) {
            return service_error(error);
        }
    }

    async updateGstService(payload: { id: number, hsn: bigint, gst: number }) {
        try {
            if (payload?.id) {
                const res = await prisma.gST.update({
                    where: {
                        id: payload?.id
                    },
                    data: payload

                })
                console.log("Updated Data:", res);
                return service_success(res);
            }
        } catch (error) {
            return service_error(error);
        }

    }

    async getGstDetailsService(payload: { hsn: number, is_under_wb: boolean }) {
        try {
            if (payload?.hsn != null && payload?.is_under_wb != null) {
                const res = await prisma.gST.findFirst({
                    where: {
                        hsn_no: payload?.hsn
                    }
                });

                if (res && res?.hsn_no) {
                    console.log(payload);
                    if (payload?.is_under_wb == true) {

                        let gst = res?.gst_percentage / 2;
                        let data = {
                            cgst: gst,
                            sgst: gst
                        }
                        return service_success({ igst: false, details: data });
                    } else if (payload?.is_under_wb == false) {
                        let data = {
                            igst: res?.gst_percentage
                        }
                        return service_success({ igst: true, details: data });
                    }
                } else {
                    return service_error("Data not found!");
                }
            } else {
                return service_error("please send required data!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

}

export default new GSTService;