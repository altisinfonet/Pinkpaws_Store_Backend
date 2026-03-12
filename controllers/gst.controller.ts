import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import GSTService from "../services/gst.service";
const { createGstService, getGstService, getGstByIdService, deleteGstByIdService,updateGstService,hsnSearchService, getGstDetailsService } = GSTService;
import { serviceResponse } from "../type/common.type";

class GSTController {
    constructor() { }

    async createGst(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createGstService(req?.body);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("GST created successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async getGst(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getGstService(req?.body);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("All GST", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getGstById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: serviceResponse = await getGstByIdService(id);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("GST details", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async deleteGstById(req: Request, res: Response) {
        try {
            const id = req?.body?.id;
            const serviceRes: serviceResponse = await deleteGstByIdService(id);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("GST deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async updateGst(req: Request, res: Response) {
        try {
            const serviceRes: any = await updateGstService(req?.body);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("GST updated successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async hsnSearch(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;
            const serviceRes: serviceResponse = await hsnSearchService({ ...req?.body, search: searchKey });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Hsn Searched Results", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }       
    }

    async getGstDetails(req: Request, res: Response) {
        try {
            const serviceRes: any = await getGstDetailsService(req?.body);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("GST Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }
}

export default new GSTController;