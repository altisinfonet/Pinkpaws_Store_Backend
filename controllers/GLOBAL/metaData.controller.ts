import { serviceResponse } from "../../type/common.type";
import { Request, Response } from "express";
import { __error, __success } from "../../_helpers/response.helper";
import MetaDataService from "../../services/GLOBAL/metaData.service";
const { createMetaService, updateMetaService, getMetaServiceWithSlug } = MetaDataService;


class MetaData {
    constructor() { }


    async createGlobalMeta(req: Request, res: Response) {
        try {
            const body = req?.body;
            if (!body?.table_id) {
                return __error("Table id is required", res, null, 200);
            } else if (!body?.table_name) {
                return __error("table name is required", res, null, 200);
            } else if (!body?.key) {
                return __error("key is required", res, null, 200);
            } else if (!body?.value) {
                return __error("value is required", res, null, 200);
            } else {
                const serviceRes: serviceResponse = await createMetaService(body);

                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Get Admin Setting Data", JSON.parse(updatedData), res, false);
            }
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async updateGlobalMeta(req: Request, res: Response) {
        try {
            const body = req?.body;
            if (!body?.table_id) {
                return __error("Table id is required", res, null, 200);
            } else if (!body?.table_id) {
                return __error("table name is required", res, null, 200);
            } else if (!body?.key) {
                return __error("key is required", res, null, 200);
            } else if (!body?.value) {
                return __error("value is required", res, null, 200);
            } else if (!body?.meta_id) {
                return __error("meta_id is required", res, null, 200);
            } else {
                const serviceRes: serviceResponse = await updateMetaService(body);

                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Get Admin Setting Data", JSON.parse(updatedData), res, false);
            }
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getGlobalMetaBySlug(req: Request, res: Response) {
        try {
            const body = req?.body;
            if (!body?.table_name) {
                return __error("Table name is required", res, null, 200);
            } else if (!body?.table_slug) {
                return __error("table slug is required", res, null, 200);
            } else {
                const serviceRes: serviceResponse = await getMetaServiceWithSlug(body);

                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                });
                __success("Get Admin Setting Data", JSON.parse(updatedData), res, false);
            }
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }
}

export default new MetaData;