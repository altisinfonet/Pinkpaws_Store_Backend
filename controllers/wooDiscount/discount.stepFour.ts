import { Request, Response } from "express";
import { __error, __success } from "../../_helpers/response.helper";
import { serviceResponse } from "../../type/common.type";
import { implementDiscountsService, CDRLService } from "../../services/wooDiscount.service";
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

async function implementDiscounts(req: Request, res: Response) {
    try {
        // const { discount_id } = req?.body
        const serviceRes: any = await implementDiscountsService();
        if (serviceRes?.error) {
            return __error(serviceRes?.error, res);
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
            return typeof value === 'bigint' ? value = value.toString() : value
        })

        return __success(`Discounts implemented successfully`, JSON.parse(updatedData), res, false);
    }
    catch (error: any) {
        return __error("Something went wrong", res);
    }

}

async function createDiscountRuleLimit(req: Request, res: Response): Promise<void> {
    try {
        const validPayload: validPayloadType = payloadValidation(req?.body);
        if (validPayload.valid) {
            const serviceRes: serviceResponse = await CDRLService(req?.body);
            if (!serviceRes.success && serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Discount Rule Limit Created Successfully!", serviceRes.data, res);
        } else {
            pinrtPayloadError(validPayload.error);
            __error("Please Send Valid Payload", res);
        }

    } catch (error: any) {
        __error(error, res);
    }
}

export { createDiscountRuleLimit, implementDiscounts };