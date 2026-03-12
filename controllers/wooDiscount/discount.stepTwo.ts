import { Request, Response } from "express";
import { __error, __success } from "../../_helpers/response.helper";
import { serviceResponse } from "../../type/common.type";
import { CBDFService, CBGDFService, DDFService, GDFTService } from "../../services/wooDiscount.service";
import { pinrtPayloadError } from "../../util/common";
import * as fs from "fs";
import * as xlsx from "xlsx";
import prisma from "../../util/prisma_client";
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

async function createDiscountFilter(req: Request, res: Response): Promise<void> {
    try {
        const prisma1 = prisma.$extends({
            result: {
                productImage: {
                    src: {
                        needs: { src: true, product_id: true },
                        compute(src) {
                            return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                        },
                    },
                },
                product: {
                    label: {
                        needs: { itemCode: true, name: true },
                        compute(pro) {

                            let label = `#${pro.itemCode} ${pro.name}`;
                            return label;
                        },
                    },
                },
                productVariation: {
                    label: {
                        needs: { itemCode: true },
                        compute(pro) {

                            let label = `#${pro.itemCode}`;
                            return label;
                        },
                    },
                }
            },
        })

        let itemCodes: string[] = [];
        const { discountId, condition } = req?.body;
        if (req?.file) {
            const fileName = req.file.originalname;
            const extParts = fileName.split('.');
            if (extParts.length > 2) {
                return __error(`Double extension not allowed: ${fileName}`, res);
            }
            const filePath = req.file.path;
            const fileExt = filePath.split('.').pop()?.toLowerCase();
            let data: any[] = [];

            if (fileExt === "xlsx" || fileExt === "xls") {
                const workbook = xlsx.readFile(filePath);
                const sheetName = workbook.SheetNames[0];
                const sheet = workbook.Sheets[sheetName];
                data = xlsx.utils.sheet_to_json(sheet);
            } else if (fileExt === "csv") {
                const csvBuffer = fs.readFileSync(filePath);
                const csvString = csvBuffer.toString();
                const workbook = xlsx.read(csvString, { type: "string" });
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                data = xlsx.utils.sheet_to_json(sheet);
            } else {
                return __error("Unsupported file type. Please upload an .xlsx or .csv file.", res);
            }
            itemCodes = data.map((row: any) => row.itemCode?.toString()).filter(Boolean);
            if (itemCodes.length === 0) {
                fs.unlinkSync(filePath);
                return __error("No itemCodes found in the uploaded file.", res);
            }
            console.log("itemCodes", itemCodes);

            fs.unlinkSync(filePath);

            const discountProductsFiltertype = await prisma.discountFiltertype.findFirst({
                where: { lable: "products" }
            });

            const discountVariationFiltertype = await prisma.discountFiltertype.findFirst({
                where: { lable: "variations" }
            });

            const products = await prisma1.product.findMany({
                where: { itemCode: { in: itemCodes } },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    itemCode: true,
                    images: { select: { src: true } }
                }
            });

            const productIds = products.map(p => p.id.toString());
            const foundItemCodes = new Set(products.map(p => p.itemCode));

            const preProductFilter = products.map(p => ({
                id: p.id.toString(),
                name: p.name,
                slug: p.slug,
                image: p.images[0]?.src || "",
                label: `#${p.itemCode} ${p.name}`
            }));

            const remainingItemCodes = itemCodes.filter(ic => !foundItemCodes.has(ic));

            const productVariations = await prisma1.productVariation.findMany({
                where: { itemCode: { in: remainingItemCodes } },
                select: {
                    id: true,
                    itemCode: true,
                    product: {
                        select: {
                            name: true,
                            slug: true,
                            images: { select: { src: true } }
                        }
                    }
                }
            });

            const variationIds = productVariations.map(v => v.id.toString());

            const preVariationFilter = productVariations.map(v => ({
                id: v.id.toString(),
                name: v.product.name,
                slug: v.product.slug,
                image: v.product.images[0]?.src || "",
                label: `#${v.itemCode} ${v.product.name}`
            }));

            const dataSet: any[] = [];

            if (productIds.length > 0 && discountProductsFiltertype) {
                dataSet.push({
                    discountFiltertypeId: discountProductsFiltertype.id,
                    condition,
                    discountId: discountId.toString(),
                    metadata: JSON.stringify(productIds),
                    preFilter: preProductFilter
                });
            }

            if (variationIds.length > 0 && discountVariationFiltertype) {
                dataSet.push({
                    discountFiltertypeId: discountVariationFiltertype.id,
                    condition,
                    discountId: discountId.toString(),
                    metadata: JSON.stringify(variationIds),
                    preFilter: preVariationFilter
                });
            }

            const validPayload: validPayloadType = payloadValidation(dataSet || []);
            if (validPayload.valid) {
                const serviceRes: serviceResponse = await CBDFService(dataSet || []);
                if (!serviceRes.success && serviceRes.error) {
                    return __error(serviceRes.error, res);
                }
                __success("Discount Filter Created Successfully!", serviceRes.data, res);
            } else {
                pinrtPayloadError(validPayload.error);
                __error("Please Send Valid Payload", res);
            }
        }
        else {
            const validPayload: validPayloadType = payloadValidation(req?.body?.dataSet || []);
            if (validPayload.valid) {
                const serviceRes: serviceResponse = await CBGDFService(req?.body?.dataSet || []);
                if (!serviceRes.success && serviceRes.error) {
                    return __error(serviceRes.error, res);
                }
                __success("Discount Filter Created Successfully!", serviceRes.data, res);
            } else {
                pinrtPayloadError(validPayload.error);
                __error("Please Send Valid Payload", res);
            }
        }

    } catch (error: any) {
        __error(error, res);
    }
}

async function getDiscountFilterType(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await GDFTService();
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

async function deleteDiscountFilter(req: Request, res: Response): Promise<void> {
    try {
        const serviceRes: serviceResponse = await DDFService(req.body?.id || null);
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

export {
    getDiscountFilterType,
    createDiscountFilter,
    deleteDiscountFilter
} 