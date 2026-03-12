import { Request, Response } from "express";
import { __error, __success } from "../../_helpers/response.helper";
import { serviceResponse } from "../../type/common.type";
import { CDService, DDService, GDFTService, GDRLBIService, GDRLService, GDTService, USDService } from "../../services/wooDiscount.service";
import { pinrtPayloadError } from "../../util/common";

interface validPayloadType {
    valid: boolean;
    error: any[];
}

function payloadValidation(payload: any): validPayloadType {
    let valid: boolean = true;
    let error: any[] = [];
    if (payload) {
        for (let key in payload) {
            if ((key == 'title' || key == 'discountTypeId') && !payload[key]) {
                valid = false;
                error.push({ key, msg: `${key} is required` })
            }
        }
    }
    return {
        valid,
        error
    }
}

async function createDiscount(req: Request, res: Response): Promise<void> {
    try {
        const validPayload: validPayloadType = payloadValidation(req?.body);
        if (validPayload.valid) {
            const serviceRes: serviceResponse = await CDService(req?.body);
            if (!serviceRes.success && serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData: any = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Discount Created Successfully!", JSON.parse(updatedData), res);
        } else {
            pinrtPayloadError(validPayload.error);
            __error("Please Send Valid Payload", res);
        }

    } catch (error: any) {
        __error(error, res);
    }
}

async function getDiscount(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await GDRLService(req.body);
        if (!serviceRes.success && serviceRes.error) {
            return __error(serviceRes.error, res);
        }
        const updatedData: any = JSON.stringify(serviceRes?.data, (_key, value) => {
            return typeof value === 'bigint' ? value = value.toString() : value
        })
        __success("Get Discount Successfully!", JSON.parse(updatedData), res);
    } catch (error: any) {
        __error(error, res);
    }
}

async function getDiscountById(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await GDRLBIService(req?.body?.id || null);
        if (!serviceRes.success && serviceRes.error) {
            return __error(serviceRes.error, res);
        }
        const updatedData: any = JSON.stringify(serviceRes?.data, (_key, value) => {
            return typeof value === 'bigint' ? value = value.toString() : value
        })
        __success("Get Discount Successfully!", JSON.parse(updatedData), res);
    } catch (error: any) {
        __error(error, res);
    }
}

async function getDiscountType(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await GDTService();
        if (!serviceRes.success && serviceRes.error) {
            return __error(serviceRes.error, res);
        }
        const updatedData: any = JSON.stringify(serviceRes?.data, (_key, value) => {
            return typeof value === 'bigint' ? value = +value.toString() : value
        })
        __success("Discount Type Successfully!", JSON.parse(updatedData), res);
    } catch (error: any) {
        __error(error, res);
    }
}

async function deleteDiscount(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await DDService(req.body?.id);
        if (!serviceRes.success && serviceRes.error) {
            return __error(serviceRes.error, res);
        }
        __success("Discount Deleted Successfully!", serviceRes?.data, res);
    } catch (error: any) {
        __error(error, res);
    }
}

async function updateStatusDiscount(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await USDService(req.body);
        if (!serviceRes.success && serviceRes.error) {
            return __error(serviceRes.error, res);
        }
        __success("Discount Deleted Successfully!", serviceRes?.data, res);
    } catch (error: any) {
        __error(error, res);
    }
}

export {
    createDiscount,
    getDiscount,
    getDiscountType,
    getDiscountById,
    deleteDiscount,
    updateStatusDiscount
}