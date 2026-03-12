import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import storeLocationService from "../services/store_address.service";
import { serviceResponse } from "../type/common.type";
const { createStoreLocationService, updateStoreLocationService, deleteStoreLocationService, getStoreLocationByIdService, getStoreLocationsService } = storeLocationService;

class StoreAddress {
    constructor() { }

    async createStoreLocation(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createStoreLocationService(req?.body);
            
            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Store Address is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateStoreLocation(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await updateStoreLocationService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Store Address is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteStoreLocation(req: Request, res: Response) {
        try {
            const store_address_id: number[] = req?.body?.store_address_id;
            const serviceRes: serviceResponse = await deleteStoreLocationService(store_address_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Store Address is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getStoreLocation(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getStoreLocationsService(req.body);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Store Address", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getStoreLocationById(req: Request, res: Response) {
        try {
            const testimonail_id: number = +(req?.params?.id);
            // const testimonail_id: number = +(req?.body?.testimonail_id);
            const serviceRes: serviceResponse = await getStoreLocationByIdService(testimonail_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Store Address Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }
}

export default new StoreAddress;