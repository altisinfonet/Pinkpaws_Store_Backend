import { Request, Response } from "express";
import { __error, __success } from "../../_helpers/response.helper";
import { serviceResponse } from "../../type/common.type";
import { CDRService, DDRService, CDIQService } from "../../services/wooDiscount.service";
import { pinrtPayloadError } from "../../util/common";

interface validPayloadType {
    valid: boolean;
    error: any[];
}

function payloadValidation(payload: any): validPayloadType {
    let valid: boolean = true;
    let error: any[] = [];
    // if (payload) {
    //     for (let key in payload) {
    //         if ((key == 'condition' || key == 'discountId' || key == 'discountFiltertypeId' || key == 'discountFinterMetaDataId') && !payload[key]) {
    //             valid = false;
    //             error.push({ key, msg: `${key} is required` })
    //         }
    //     }
    // }
    return {
        valid,
        error
    }
}

async function createDiscountRange(req: Request, res: Response): Promise<void> {
    try {
        const validPayload: validPayloadType = payloadValidation(req?.body?.dataSet || []);
        if (validPayload.valid) {
            const serviceRes: serviceResponse = await CDRService(req?.body?.dataSet || []);
            if (!serviceRes.success && serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Discount Range Created Successfully!", JSON.parse(updatedData), res);
        } else {
            pinrtPayloadError(validPayload.error);
            __error("Please Send Valid Payload", res);
        }

    } catch (error: any) {
        __error(error, res);
    }
}


async function deleteDiscountRange(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await DDRService(req.body?.id || null);
        if (!serviceRes.success && serviceRes.error) {
            return __error(serviceRes.error, res);
        }
        const updatedData: any = JSON.stringify(serviceRes?.data, (_key, value) => {
            return typeof value === 'bigint' ? value = +value.toString() : value
        })
        __success("Discount Deleted Successfully!", JSON.parse(updatedData), res);
    } catch (error: any) {
        __error(error, res);
    }
}


async function createDiscountItemQuantity(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await CDIQService(req?.body?.dataSet || []);

        if (!serviceRes?.success && serviceRes?.error) {
            return __error(serviceRes?.error, res);
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
            return typeof value === 'bigint' ? value = value.toString() : value
        })

        __success("Discount Item Quantity created Successfully!", JSON.parse(updatedData), res);
    } catch (error: any) {
        __error(error, res);
    }
}

export {
    deleteDiscountRange,
    createDiscountRange,
    createDiscountItemQuantity
}
