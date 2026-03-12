import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper.js";
import ProductService from "../services/product.service.js"
import { productResponseSchema } from "../type/product.type";
import { convertBigInts, product_category_file_delete, product_category_file_move, product_downloadable_file_move, product_image_move } from "../_helpers/common.helper";
import { fetchDiscountData } from "../services/wooDiscount.service";
import fileType from 'file-type';
import sharp from "sharp";
import { isValidImage } from "../config/nodemailer.config.js";
import * as fs from 'fs';
import * as xlsx from "xlsx";
import path from "path";
import ExcelJS from 'exceljs';
import prisma from "../util/prisma_client.js";
import { create } from 'xmlbuilder2';
import { convert } from 'html-to-text';

class ProductController {
    constructor() { }

    // ########### Products ###############
    async createProduct(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.createProductService({ ...req?.body });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Product Created Successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async getSlug(req: Request, res: Response) {
        try {
            const title: string = (req?.params?.title);
            const serviceRes: any = await ProductService.getSlug(title);
            __success("get slug", serviceRes, res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // async updateProductImage(req: Request, res: Response) {
    //     try {
    //         const serviceRes: productResponseSchema = await ProductService.updateProductImageService({ ...req?.body, ...req?.files });
    //         if (serviceRes?.success) {
    //             const fileRes = product_image_move(`${process.env.IMAGE_PATH}/${process.env.PRODUCT_IMAGE_TEMP_PATH}`, `${process.env.PRODUCT_IMAGE_PATH}`, { ...req?.files }, req?.body?.product_id);

    //             if (fileRes?.success) {
    //                 const deleteFileRes = await ProductService.deleteProductImageService({ ...req?.body });
    //                 if (deleteFileRes?.success) {
    //                     const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //                         return typeof value === 'bigint' ? value = value.toString() : value
    //                     })

    //                     __success("Product Image Updated", JSON.parse(updatedData), res, false);
    //                 }
    //             }
    //         } else {
    //             __error(serviceRes.error, res);
    //         }
    //     } catch (error: any) {
    //         __error(error?.message, res);
    //     }
    // }

    async updateProductImage(req: Request, res: Response) {
        try {
            if (req.files) {
                const filesObj = req.files as Record<string, Express.Multer.File[]>;
                for (const key in filesObj) {
                    const files = filesObj[key];
                    for (const file of files) {
                        const isValid = await isValidImage(file.path); // Validate the image file
                        if (!isValid) {
                            return __error(`Invalid image file: ${file.originalname}`, res);
                        }
                    }
                }
            }

            const serviceRes: productResponseSchema = await ProductService.updateProductImageService({
                ...req?.body,
                ...req?.files,
            });

            if (serviceRes?.success) {
                const fileRes = product_image_move(
                    `${process.env.IMAGE_PATH}/${process.env.PRODUCT_IMAGE_TEMP_PATH}`,
                    `${process.env.PRODUCT_IMAGE_PATH}`,
                    { ...req?.files },
                    req?.body?.product_id
                );

                if (fileRes?.success) {
                    const deleteFileRes = await ProductService.deleteProductImageService({ ...req?.body });

                    if (deleteFileRes?.success) {
                        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) =>
                            typeof value === "bigint" ? value.toString() : value
                        );

                        __success("Product Image Updated", JSON.parse(updatedData), res, false);
                    }
                }
            } else {
                __error(serviceRes.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async uploadDownloadableFile(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.uploadDownloadableFileService({ ...req?.body, ...req?.files });
            if (serviceRes?.success) {
                const fileRes = product_downloadable_file_move(`${process.env.PRODUCT_DOWNLOADABLE_TEMP_PATH}`, `${process.env.PRODUCT_DOWNLOADABLE_PATH}`, { ...req?.files }, req?.body?.product_id);

                if (fileRes?.success) {
                    const deleteFileRes = await ProductService.deleteUploadDownloadableFileService({ ...req?.body });
                    if (deleteFileRes?.success) {
                        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                            return typeof value === 'bigint' ? value = value.toString() : value
                        })

                        __success("Product Downloadable File Uploaded", JSON.parse(updatedData), res, false);
                    }
                }
            } else {
                __error(serviceRes.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async getProduct(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.getProductService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                __success("All Products", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: productResponseSchema = await ProductService.getProductByIdService(id);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                __success("Product details", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getRelatedData(req: Request, res: Response) {
        try {
            const productSlugs: string[] = req.body?.slugs;
            const serviceRes: productResponseSchema = await ProductService.getProductThroughCategoryService(productSlugs);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });
            __success("Related product details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getRelatedProduct(req: Request, res: Response) {
        try {
            // const productId: any = req.body?.id;
            const serviceRes: any = await ProductService.getRelatedProductService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });
            __success("Related product details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductBySlug(req: Request, res: Response) {
        try {
            // await fetchDiscountData();
            const productSlug: string = `${req?.params?.slug}`;

            if (productSlug) {
                const serviceRes: productResponseSchema = await ProductService.getProductBySlugService(productSlug);
                if (serviceRes?.error) {
                    return __error(serviceRes?.error, res);
                }
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Product details", JSON.parse(updatedData), res, false);
            } else {
                __error("we didn't get proper data!", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductVariationById(req: Request, res: Response) {
        try {
            const productId: number = +(req?.params?.id);
            const serviceRes: productResponseSchema = await ProductService.getProductVariationByIdService(productId);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Product Variation", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductStocknByBranch(req: Request, res: Response) {
        try {
            const itemCode = req?.body?.item_code
            if (itemCode === null || itemCode === "") {
                return __error("itemCode not found.", res);
            }
            const serviceRes: productResponseSchema = await ProductService.getProductStocknByBranchService(itemCode);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Stock:", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductStocknByBranch(req: Request, res: Response) {
        try {
            const { item_code, site_code, closing_stock_qty } = req.body
            const serviceRes: productResponseSchema = await ProductService.updateProductStocknByBranchService(req.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Stock updated:", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductStocknByBranch2(req: Request, res: Response) {
        try {
            const { item_code, site_code, closing_stock_qty } = req.body;

            let data: any[] = [];

            if (req.file) {
                const fileName = req.file.originalname;
                const extParts = fileName.split('.');
                if (extParts.length > 2) {
                    return __error(`Double extension not allowed: ${fileName}`, res);
                }

                const filePath = req.file.path;
                const fileExt = filePath.split('.').pop()?.toLowerCase();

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

                fs.unlinkSync(filePath);
            }

            const updatedProductStockData: any[] = [];

            for (const row of data) {
                const itemCode = row['CODE'];
                const siteCode = row['Site code'];
                const closingStockQty = row['Qnty'];

                const productStockData = {
                    item_code: itemCode,
                    site_code: siteCode,
                    closing_stock_qty: closingStockQty
                };

                const serviceRes: productResponseSchema = await ProductService.updateProductStocknByBranchService(productStockData);

                if (serviceRes?.error) {
                    return __error(serviceRes?.error, res);
                }

                updatedProductStockData.push(serviceRes?.data);
            }

            if (updatedProductStockData.length > 0) {
                const updatedData = JSON.stringify(updatedProductStockData, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value;
                });

                __success("Product Stock updated:", JSON.parse(updatedData), res, false);
            } else {
                __error("No data updated. Please check the input file.", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async updateProductStockStatus(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductStockStatusService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Stock status updated:", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async trackInventory(req: Request, res: Response) {
        try {
            // const serviceRes: any = await ProductService.trackInventoryService2();
            const serviceRes: any = await ProductService.trackInventoryService3();

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const productInventory = serviceRes.data;

            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Inventory');

            const branchColumns = Object.keys(productInventory[0])
                .filter(key => key !== 'name' && key !== 'mrp' && key !== 'status' && key !== 'price' && key !== 'sku' && key !== 'icode' && key !== 'hsn' && key !== 'totalStock' && key !== 'inStock' && key !== 'outOfStock' && key !== 'simpleProduct' && key !== 'variableProduct');

            worksheet.columns = [
                { header: "SKU", key: "sku", width: 25 },
                { header: "ICODE", key: "icode", width: 25 },
                { header: "Name", key: "name", width: 25 },
                { header: "MRP", key: "mrp", width: 25 },
                { header: "HSN", key: "hsn", width: 25 },
                { header: "Status", key: "status", width: 25 },
                { header: "Total Stock", key: "totalStock", width: 25 },
                { header: "In Stock", key: "inStock", width: 25 },
                { header: "Out of Stock", key: "outOfStock", width: 25 },
                { header: "Simple Product", key: "simpleProduct", width: 25 },
                { header: "Variable Product", key: "variableProduct", width: 25 },
                ...branchColumns.map(branch => ({
                    header: branch,
                    key: branch,
                    width: 15,
                })),
            ];

            productInventory.forEach((product) => {
                const rowData = {
                    sku: product.sku || '',
                    icode: product.icode || '',
                    name: product?.name,
                    mrp: product?.price,
                    hsn: product.hsn || "null",
                    status: product?.status,
                    totalStock: product.totalStock || 0,
                    inStock: product.inStock === 'Yes' ? 'Yes' : 'No',
                    outOfStock: product.outOfStock === 'Yes' ? 'Yes' : 'No',
                    simpleProduct: product.simpleProduct,
                    variableProduct: product.variableProduct,
                };
                branchColumns.forEach((branch) => {
                    rowData[branch] = product[branch] || 0;  // Default to 0 if no stock data
                });
                worksheet.addRow(rowData);
            });


            const outputDir = path.join(__dirname, '../../inventory');

            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir, { recursive: true });
            } else {
                const existingFiles = fs.readdirSync(outputDir);
                for (const file of existingFiles) {
                    const filePath = path.join(outputDir, file);
                    if (fs.lstatSync(filePath).isFile()) {
                        fs.unlinkSync(filePath); // Delete the file
                    }
                }
            }

            const timestamp = new Date().toISOString().replace(/[-:.]/g, "");
            const fileName = `inventory_${timestamp}.xlsx`;
            const filePath = path.join(outputDir, fileName);
            const downloadLink = `${process.env.BASE_PATH}/inventory/${fileName}`;

            console.log("File Path: ", filePath);
            console.log("Download Link: ", downloadLink);

            try {
                await workbook.xlsx.writeFile(filePath);
            } catch (err) {
                console.error("Error while writing Excel file:", err);
                return __error("Failed to generate the Excel file", res);
            }

            const safeResponse = { downloadLink };

            __success("File saved successfully", safeResponse, res, false);

        } catch (error: any) {
            __error(error?.message, res);
        }
    }
    async trackInventory2(req: Request, res: Response) {
        try {
            // const serviceRes: any = await ProductService.trackInventoryService2();
            const serviceRes: any = await ProductService.trackInventoryService4();

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const productInventory = serviceRes.data;

            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Inventory');

            const branchColumns = Object.keys(productInventory[0])
                .filter(key => key !== 'name' && key !== 'mrp' && key !== 'status' && key !== 'price' && key !== 'sku' && key !== 'icode' && key !== 'hsn' && key !== 'totalStock' && key !== 'inStock' && key !== 'outOfStock' && key !== 'simpleProduct' && key !== 'variableProduct');

            worksheet.columns = [
                { header: "SKU", key: "sku", width: 25 },
                { header: "ICODE", key: "icode", width: 25 },
                { header: "Name", key: "name", width: 25 },
                { header: "MRP", key: "mrp", width: 25 },
                { header: "HSN", key: "hsn", width: 25 },
                { header: "Status", key: "status", width: 25 },
                { header: "Total Stock", key: "totalStock", width: 25 },
                { header: "In Stock", key: "inStock", width: 25 },
                { header: "Out of Stock", key: "outOfStock", width: 25 },
                { header: "Simple Product", key: "simpleProduct", width: 25 },
                { header: "Variable Product", key: "variableProduct", width: 25 },
                ...branchColumns.map(branch => ({
                    header: branch,
                    key: branch,
                    width: 15,
                })),
            ];

            productInventory.forEach((product) => {
                const rowData = {
                    sku: product.sku || '',
                    icode: product.icode || '',
                    name: product?.name,
                    mrp: product?.price,
                    hsn: product.hsn || "null",
                    status: product?.status,
                    totalStock: product.totalStock || 0,
                    inStock: product.inStock === 'Yes' ? 'Yes' : 'No',
                    outOfStock: product.outOfStock === 'Yes' ? 'Yes' : 'No',
                    simpleProduct: product.simpleProduct,
                    variableProduct: product.variableProduct,
                };
                branchColumns.forEach((branch) => {
                    rowData[branch] = product[branch] || 0;  // Default to 0 if no stock data
                });
                worksheet.addRow(rowData);
            });


            const outputDir = path.join(__dirname, '../../inventory');

            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir, { recursive: true });
            } else {
                const existingFiles = fs.readdirSync(outputDir);
                for (const file of existingFiles) {
                    const filePath = path.join(outputDir, file);
                    if (fs.lstatSync(filePath).isFile()) {
                        fs.unlinkSync(filePath); // Delete the file
                    }
                }
            }

            const timestamp = new Date().toISOString().replace(/[-:.]/g, "");
            const fileName = `inventory_${timestamp}.xlsx`;
            const filePath = path.join(outputDir, fileName);
            const downloadLink = `${process.env.BASE_PATH}/inventory/${fileName}`;

            console.log("File Path: ", filePath);
            console.log("Download Link: ", downloadLink);

            try {
                await workbook.xlsx.writeFile(filePath);
            } catch (err) {
                console.error("Error while writing Excel file:", err);
                return __error("Failed to generate the Excel file", res);
            }

            const safeResponse = { downloadLink };

            __success("File saved successfully", safeResponse, res, false);

        } catch (error: any) {
            __error(error?.message, res);
        }
    }
    async updateProduct(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateHsnByID(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateHsnService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
    async updateProductStatusManually(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductStatusManuallyService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Update Status is Successful", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async updateProductStatus(req: Request, res: Response) {
        try {
            if (req?.body?.product_id && req?.body?.status_id) {
                const serviceRes: productResponseSchema = await ProductService.updateProductStatusService(req?.body);
                if (serviceRes?.error) {
                    return __error(serviceRes?.error, res);
                }
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Product Update Status is Successful", JSON.parse(updatedData), res, false);
            } else {
                __error("Please provide requited data", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductStock(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductStockService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Update Status is Successful", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteProduct(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.deleteProductService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Delete Successfully Managed", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMultipleProduct(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.deleteMultipleProductService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Delete Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async productBatch(req: Request, res: Response) {
        try {
            const createRes = [];
            const updateRes = [];
            const deleteRes = [];

            if (req?.body?.create && req?.body?.create.length) {
                const newProducts = req?.body?.create;
                for (let product of newProducts) {
                    let createResponse: any = await ProductService.createProductService({ ...product });

                    let updatedData = JSON.stringify(createResponse?.data, (_key, value) => {
                        return typeof value === 'bigint' ? value = value.toString() : value
                    })
                    createRes.push(JSON.parse(updatedData));
                }
            }

            if (req?.body?.update && req?.body?.update.length) {
                const updateProducts = req?.body?.update;
                for (let product of updateProducts) {
                    let updateResponse: any = await ProductService.updateProductService({ ...product });

                    let updatedData = JSON.stringify(updateResponse?.data, (_key, value) => {
                        return typeof value === 'bigint' ? value = value.toString() : value
                    })

                    updateRes.push(JSON.parse(updatedData));
                }
            }

            if (req?.body?.delete && req?.body?.delete.length) {
                const deleteProducts = req?.body?.delete;
                for (let product of deleteProducts) {
                    let deleteResponse: any = await ProductService.deleteProductService({ ...product });

                    let updatedData = JSON.stringify(deleteResponse?.data, (_key, value) => {
                        return typeof value === 'bigint' ? value = value.toString() : value
                    })

                    deleteRes.push(JSON.parse(updatedData));
                }
            }

            __success("Product Batched", { create: createRes, update: updateRes, delete: deleteRes }, res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateVariationRank(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateVariationRankService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product variation rank updated successfullly", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // ########### Product Catetory ############
    async createProductCategory(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.createProductCategoryService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Category Created Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductCategoryImage(req: Request, res: Response) {
        try {
            if (req.file?.path) {
                const isValid = await isValidImage(req.file.path);
                console.log("isValid+++++++++>>>>>>>>", isValid);

                if (!isValid) {
                    return __error(`Invalid image file: ${req.file.originalname}`, res);
                }
            }

            const serviceRes: productResponseSchema = await ProductService.updateProductCategoryImageService({ ...req?.body, ...req?.file });

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes?.success) {
                const fileRes: any = product_category_file_move(`${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}`, { ...req?.file });

                if (fileRes?.success) {
                    if (req?.body?.old_category_image) {
                        product_category_file_delete(`${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}`, { deleteImage: req?.body?.old_category_image });
                    }
                    __success("Product Category Image Updated", JSON.parse(updatedData), res, false);
                }
            } else {
                return __error(serviceRes.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductCatgory(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.getProductCategoryService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Product categories", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductCategoryById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: productResponseSchema = await ProductService.getProductCategoryByIdService(id, req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Category details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductCategory(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductCategoryService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Category Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductCategoryRank(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductCategoryRankService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Category rank update is successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteProductCategory(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.deleteProductCategoryService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Category Delete Successfully Managed", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMultipleProductCategory(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.deleteMultipleProductCategoryService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Category Delete Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // ########### Product Tag ############
    async createProductTag(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.createProductTagService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Tag Created Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductTag(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.getProductTagService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Product Tags", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductTagById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: productResponseSchema = await ProductService.getProductTagByIdService(id);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Tag details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductTag(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductTagService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Tag Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteProductTag(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.deleteProductTagService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Tag Delete Successfully Managed", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMultipleProductTag(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.deleteMultipleProductTagService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Tag has Deleted Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // ########### Product Attribute ############
    async createProductAttribute(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.createProductAttributeService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Attribute Created Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductAttribute(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.getProductAttributeService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Product Attributes", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductAttributeById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: productResponseSchema = await ProductService.getProductAttributeByIdService(id, req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Product Attribute details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductAttribute(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductAttributeService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Attribute Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteProductAttribute(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.deleteProductAttrHard(req?.body);
            __success("Product Attribute Delete Successfully Managed", serviceRes?.data, res, false);
        } catch (error) {
            console.log("error", error);
            __error("something went to wrong", res);
        }
    }

    async updateTermRank(req: Request, res: Response) {
        try {
            const serviceRes: any = await ProductService.updateTermRankService(req.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value.toString() : value;
            });

            __success("Product attribute term rank update successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }



    // ########### Product Attribute Term ############
    async createProductAttributeTerm(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.createProductAttributeTermService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Attribute Created Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateProductAttributeTerm(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.updateProductAttributeTermService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Product Attribute Term Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteProductAttributeTerm(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.deleteProductAttrTermHard(req?.body);
            if (serviceRes?.success) {
                __success("Product Attribute Term Delete Successfully Managed", serviceRes?.data, res, false);
            }
            else {
                return __error(serviceRes?.error, res)
            }
        } catch (error) {
            __error(error?.message, res);
        }
    }

    async updateProductAttributeTermImage(req: Request, res: Response) {
        try {
            if (req.file?.path) {
                const isValid = await isValidImage(req.file.path);

                if (!isValid) {
                    return __error(`Invalid image file: ${req.file.originalname}`, res);
                }
            }
            const serviceRes: productResponseSchema = await ProductService.updateProductAttributeTermImageService({ ...req?.body, ...req?.file });
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes?.success) {
                const fileRes = product_category_file_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.TERM_IMAGE_PATH}`, { ...req?.file });

                if (fileRes?.success) {
                    if (req?.body?.old_term_image) {
                        product_category_file_delete(`${process.env.IMAGE_PATH}/${process.env.TERM_IMAGE_PATH}`, { deleteImage: req?.body?.old_term_image });
                    }
                    __success("Product Term Image Updated", JSON.parse(updatedData), res, false);
                }
            } else {
                __error(serviceRes.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
    async getProductsByAttributeId(req: Request, res: Response) {
        try {
            const attribute_id = req.params.id
            const serviceRes: any = await ProductService.getProductsByAttributeIdService(attribute_id);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                return __success("All Products with attribute", JSON.parse(updatedData), res, false);

            } else {
                return __error(serviceRes?.error, res)
            }
        } catch (error) {
            __error(error?.message, res);
        }
    }

    // client side
    async getSearchedProductList(req: Request, res: Response) {
        try {
            const userId: any = res?.locals?.userData?.id;

            let elasticSearchserviceRes: productResponseSchema | null = null;
            try {
                elasticSearchserviceRes = await ProductService.getSearchedProductListService(
                    req?.body,
                    req?.query,
                    userId
                );
            } catch (err) {
                elasticSearchserviceRes = null;
            }

            let serviceRes: productResponseSchema;
            if (!elasticSearchserviceRes || !elasticSearchserviceRes.success) {
                serviceRes = await ProductService.getProductListService(
                    req?.body,
                    req?.query,
                    userId
                );
            } else {
                serviceRes = elasticSearchserviceRes;
            }

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) =>
                    typeof value === "bigint" ? value.toString() : value
                );
                const parsedData = JSON.parse(updatedData);
                if (
                    req?.query?.search &&
                    parsedData?.products &&
                    Array.isArray(parsedData.products) &&
                    parsedData.products.length > 0
                ) {
                    await ProductService.addPopularSearch({
                        searchKey: `${req?.query?.search}`,
                        sessionId: `${req?.session?.id}`,
                        userId,
                    });
                }

                return __success("All Products", parsedData, res, false);
            } else {
                return __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductsByCategory(req: Request, res: Response) {
        try {
            const slug: string = req?.params?.slug;
            const userId: bigint = res?.locals?.userData?.id;

            const serviceRes: productResponseSchema = await ProductService.getProductsByCategoryService(req?.body, slug, userId);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                __success("All Products with category slug", JSON.parse(updatedData), res, false);

            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductsByAttribute(req: Request, res: Response) {
        try {
            const slug: string = req?.params?.slug;
            const userId: bigint = res?.locals?.userData?.id;
            const serviceRes: productResponseSchema = await ProductService.getProductsByAttributeService(req?.body, slug, userId);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                return __success("All Products with attribute slug", JSON.parse(updatedData), res, false);

            } else {
                return __error(serviceRes?.error, res)
            }
        } catch (error: any) {
            return __error(error?.message, res);
        }
    }

    async searchProducts(req: Request, res: Response) {
        try {
            const category_id = Number(req.query.q);
            const page = Number(req.body.page || 1);
            const limit = Number(req.body.rowsPerPage || 40);

            const category_ids = Array.isArray(req.body.category_ids)
                ? req.body.category_ids.map(Number)
                : [];

            const attribute_ids = Array.isArray(req.body.attribute_ids)
                ? req.body.attribute_ids.map(Number)
                : [];

            const min_price = req.body.min_price ? Number(req.body.min_price) : undefined;
            const max_price = req.body.max_price ? Number(req.body.max_price) : undefined;

            const filter = req.body.filter || null;

            // ⬇ Pass all to service
            const serviceRes: any = await ProductService.searchProductsByCategoryService(
                category_id,
                page,
                limit,
                filter,
                category_ids,
                attribute_ids,
                min_price,
                max_price
            );

            // Convert BigInt to string
            const updatedData = JSON.stringify(serviceRes, (_key, value) => {
                return typeof value === 'bigint' ? value.toString() : value;
            });

            return __success("Get Products by category", JSON.parse(updatedData), res, false);

        } catch (error) {
            console.error("Search error:", error);
            __error(error?.message || "Search failed", res);
        }
    }

    async getPopularSearchList(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.displayPopularKeywords();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("popular list", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getRelevantSearchList(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.searchRelevantSearch2(req?.query);
            // const serviceRes: productResponseSchema = await ProductService.searchRelevantSearch(req?.query);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Relevant Search List", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductStock(req: Request, res: Response) {
        const date = new Date()
        try {
            const apiKey = req.headers['pinkpaws-secret-key'];

            if (apiKey !== process.env.PINKPAWS_SECRET_KEY) {
                return __error("Unauthorized: Access denied due to invalid secret key.", res, 401);
            }
            const serviceRes: any = await ProductService.getProductStockService(req?.body);
            if (serviceRes?.error) {
                return res.status(400).json({
                    status: 1,
                    timestamp: date,
                    message: serviceRes?.error?.message || "Error occurred",
                    data: null,
                    success: false,
                    code: 400
                });
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            return res.status(200).json({
                status: 0,
                timestamp: date,
                message: "Product Stock List:",
                data: JSON.parse(updatedData),
                success: true,
                code: 200
            });
        } catch (error: any) {
            return res.status(500).json({
                status: 1,
                timestamp: date,
                message: error?.message || "Internal Server Error",
                data: null,
                success: false,
                code: 500
            });
        }
    }

    async productManage(req: Request, res: Response) {

        console.log('req:::::::::::::::: ', req?.body)
        const date = new Date()
        try {
            const apiKey = req.headers['pinkpaws-secret-key'];

            if (apiKey !== process.env.PINKPAWS_SECRET_KEY || apiKey == undefined) {
                return __error("Unauthorized: Access denied due to invalid secret key.", res, 401);
            }

            const serviceRes: any = await ProductService.productManageServiceWithDuplicateSKU(req?.body);
            // const serviceRes: any = await ProductService.productManageService(req?.body);

            // const tempGenesysReqSave = await ProductService.addGenesysRequestService(req?.body);

            if (serviceRes?.error) {
                console.log('sss', serviceRes?.error)
                return res.status(400).json({
                    status: 1,
                    timestamp: date,
                    message: serviceRes?.error?.message,
                    data: null,
                    success: false,
                    code: 400
                });
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            return res.status(200).json({
                status: 0,
                timestamp: date,
                message: "Process is done successfully",
                data: JSON.parse(updatedData),
                success: true,
                code: 200
            });
        } catch (error: any) {
            return res.status(500).json({
                status: 1,
                timestamp: date,
                message: error?.message || "Internal Server Error",
                data: null,
                success: false,
                code: 500
            });
        }
    }

    async setProductStock(req: Request, res: Response) {
        const date = new Date()
        try {
            const apiKey = req.headers['pinkpaws-secret-key'];
            if (apiKey !== process.env.PINKPAWS_SECRET_KEY) {
                return __error("Unauthorized: Access denied due to invalid secret key.", res, 401);
            }
            const serviceRes: any = await ProductService.setProductStockService(req?.body);
            if (serviceRes?.error) {
                return res.status(400).json({
                    status: 1,
                    timestamp: date,
                    message: serviceRes?.error?.message,
                    data: null,
                    success: false,
                    code: 400
                });
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            return res.status(200).json({
                status: 0,
                timestamp: date,
                message: "Inventory item stock updated successfully:",
                data: JSON.parse(updatedData),
                success: true,
                code: 200
            });
        } catch (error: any) {
            return res.status(500).json({
                status: 1,
                timestamp: date,
                message: error?.message || "Internal Server Error",
                data: null,
                success: false,
                code: 500
            });
        }
    }

    async productArticles(req: Request, res: Response) {
        const date = new Date()
        try {
            const apiKey = req.headers['pinkpaws-secret-key'];
            if (apiKey !== process.env.PINKPAWS_SECRET_KEY) {
                return __error("Unauthorized: Access denied due to invalid secret key.", res, 401);
            }
            const serviceRes: any = await ProductService.setProductArticlesService(req?.body);
            if (serviceRes?.error) {
                return res.status(400).json({
                    status: 1,
                    timestamp: date,
                    message: serviceRes?.error?.message,
                    data: null,
                    success: false,
                    code: 400
                });
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            return res.status(200).json({
                status: 0,
                timestamp: date,
                message: req?.body?.event_name === "article.added" ? "Article is added successfully" : req?.body?.event_name === "article.updated" ? "Article is updated successfully" : "",
                data: JSON.parse(updatedData),
                success: true,
                code: 200
            });
        } catch (error: any) {
            return res.status(500).json({
                status: 1,
                timestamp: date,
                message: error?.message || "Internal Server Error",
                data: null,
                success: false,
                code: 500
            });
        }
    }

    async productInventoryGroup(req: Request, res: Response) {
        const date = new Date()
        try {
            const apiKey = req.headers['pinkpaws-secret-key'];
            if (apiKey !== process.env.PINKPAWS_SECRET_KEY) {
                return __error("Unauthorized: Access denied due to invalid secret key.", res, 401);
            }
            const serviceRes: any = await ProductService.setProductInventoryGroupService(req?.body);
            if (serviceRes?.error) {
                return res.status(400).json({
                    status: 1,
                    timestamp: date,
                    message: serviceRes?.error?.message,
                    data: null,
                    success: false,
                    code: 400
                });
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            return res.status(200).json({
                status: 0,
                timestamp: date,
                message: req?.body?.event_name === "inventorygroup.added" ? "Inventory Group is added successfully" : req?.body?.event_name === "inventorygroup.updated" ? "Inventory Group is updated successfully" : "",
                data: JSON.parse(updatedData),
                success: true,
                code: 200
            });
        } catch (error: any) {
            return res.status(500).json({
                status: 1,
                timestamp: date,
                message: error?.message || "Internal Server Error",
                data: null,
                success: false,
                code: 500
            });
        }
    }

    async getProductOfferList(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.getProductOfferListService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Product offer lists", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductType(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.getProductTypeService();
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                __success("All Product types", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductStockType(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.getProductStockTypeService();
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                __success("All Product Stock Status", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async getProductBrandList(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await ProductService.getProductBrandListService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Product brand terms lists", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createProductMetaData(req: Request, res: Response) {
        try {
            let totalDataPerPage = 10;
            let page = 1;
            let totalPage = 0;

            const totalProductItem: any = await ProductService.getAllProductCount();

            if (totalProductItem && totalProductItem?.success) {
                totalPage = +(Math.ceil(+totalProductItem?.data / totalDataPerPage));
                totalPage == 0 ? +totalProductItem?.data > 0 ? 1 : 0 : totalPage;

                while (page <= totalPage) {
                    console.log(`========== PAGE NO: ${page} ==========`);
                    const serviceRes: any = await ProductService.createProductMetaDataService({ page: +page, totalDataPerPage: +totalDataPerPage });

                    if (serviceRes?.success) {
                        console.log('Successfully Done!');
                    } else {
                        console.log('Unsuccessfull!');
                    }

                    page++;
                }

                // if (page === totalPage) {
                __success('Product Meta entry is done!', "", res);
                // } else {
                //     __error("Something went to be wrong!", res);
                // }

            } else {
                return __error("Something went to be wrong!", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductMetaBySlug(req: Request, res: Response) {
        try {
            let slug: string = (req?.params?.slug);

            const serviceRes: any = await ProductService.getProductMetaBySlugService(slug);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });

            __success("Product meta data", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // async getProductFeeds(req: Request, res: Response) {
    //     try {
    //         const products = await prisma.product.findMany({
    //             where: {
    //                 stock_quantity: { gt: 0 }
    //             },
    //             select: {
    //                 id: true,
    //                 name: true,
    //                 slug: true,
    //                 price: true,
    //                 sale_price: true,
    //                 description: true,
    //                 stock_status_id: true,
    //                 images: true,
    //                 attributes: {
    //                     select: {
    //                         name: true,
    //                         options: {
    //                             select: {
    //                                 name: true,
    //                             }
    //                         }
    //                     }
    //                 },
    //             }
    //         });

    //         const root = create({ version: '1.0' })
    //             .ele('products');

    //         for (const product of products) {
    //             let brand_name = "";
    //             if (product && product?.attributes) {
    //                 let attributes = await Promise.all(product!.attributes.map(async (a: any) => {
    //                     if (a.id === '1' || a.name === 'BRAND') {
    //                         const options = await prisma.productToProductTerm.findMany({
    //                             where: {
    //                                 product_id: product!.id,
    //                                 attribute_id: 1
    //                             },
    //                             select: {
    //                                 term: {
    //                                     select: {
    //                                         name: true
    //                                     }
    //                                 }
    //                             }
    //                         });

    //                         let customOptions: { name: string }[] = options.map((op: any) => ({
    //                             name: op.term.name
    //                         }));

    //                         a.options = customOptions;
    //                         return a;
    //                     }
    //                     return null;
    //                 }));
    //                 product.attributes = attributes.filter(Boolean);
    //                 brand_name = `'${product.attributes[0]?.options[0]?.name}'`;
    //             }
    //             const imageFilenames = product.images
    //                 .filter((img: any) => img.src && img.src.trim() !== '')
    //                 .map((img: any) => img.src);
    //             const firstImage = imageFilenames[0] !== "" ? `https://www.pinkpaws.co.in/rest/uploads/products/${product.id}/${imageFilenames[0]}` : "";


    //             const stock_status = product?.stock_status_id === BigInt(1) ? "in_stock" : "out_of_stock"
    //             const item = root.ele('product');
    //             item.ele('id').txt((product.id).toString());
    //             item.ele('title').txt(product.name);
    //             item.ele('slug').txt(product.slug);
    //             item.ele('description').txt(product.description || '');
    //             item.ele('availability').txt(stock_status);
    //             item.ele('brand').txt(brand_name != 'undefined' ? brand_name : "generic");
    //             item.ele('price').txt((product.price).toString());
    //             item.ele('sale_price').txt(product.sale_price || '');
    //             item.ele('image_link').txt(firstImage);
    //             item.ele('link').txt(`https://www.pinkpaws.co.in/product/${product.slug}`);
    //         };

    //         const xml = root.end({ prettyPrint: true });

    //         res.header('Content-Type', 'application/xml');
    //         res.send(xml);
    //     } catch (error: any) {
    //         console.error("Error generating XML feed:", error);
    //         __error(error?.message, res);
    //     }
    // }

    async getProductFeeds(req: Request, res: Response) {
        try {
            const serviceRes: any = await ProductService.getProductFeedsService();
            console.log("serviceRes", serviceRes);

            __success("Product feed data", JSON.parse(null), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getProductFeeds2(req: Request, res: Response) {
        try {
            function getFinalSalePrice(salePrice: any, discountAmt: any) {
                const s = Number(salePrice);
                const d = Number(discountAmt);

                const validSale = s > 0 ? s : null;
                const validDiscount = d > 0 ? d : null;

                if (validSale && validDiscount) {
                    return Math.min(validSale, validDiscount);
                }

                if (validSale) return validSale;
                if (validDiscount) return validDiscount;

                return null;
            }

            const products = await prisma.product.findMany({
                where: {
                    deleted_at: false,
                    status_id: 1,
                    itemCode: { not: null }
                },
                orderBy: { date_created: 'asc' },
                select: {
                    id: true,
                    itemCode: true,
                    name: true,
                    slug: true,
                    price: true,
                    sale_price: true,
                    discount_amount: true,
                    description: true,
                    short_description: true,
                    stock_status_id: true,
                    images: true,
                    productTerms: {
                        select: {
                            attribute_id: true,
                            term: {
                                select: {
                                    name: true,
                                }
                            }
                        }
                    }
                }
            });

            const variations = await prisma.productVariation.findMany({
                where: {
                    deleted_at: false,
                    product: { status_id: 1 },
                    itemCode: { not: null }
                },
                orderBy: { date_created: 'asc' },
                select: {
                    id: true,
                    itemCode: true,
                    price: true,
                    sale_price: true,
                    discount_amount: true,
                    stock_status_id: true,
                    product: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            images: true,
                            description: true,
                            short_description: true,
                            productTerms: {
                                select: {
                                    attribute_id: true,
                                    term: {
                                        select: {
                                            name: true,
                                        }
                                    }
                                }
                            }
                        }
                    },
                    productVariationTerms: {
                        select: {
                            term: { select: { name: true } }
                        }
                    }
                }
            });

            // ---------- XML ROOT ----------
            const root = create({
                version: '1.0',
                encoding: 'UTF-8'
            })
                .ele('rss', {
                    version: '2.0',
                    'xmlns:g': 'http://base.google.com/ns/1.0'
                })
                .ele('channel');

            root.ele('title').txt('Pink Paws Store');
            root.ele('link').txt('https://www.pinkpaws.co.in');
            root.ele('description').txt('Product feed for Pink Paws');

            // --------------------------------------------------------------
            //                     📦 ADD MAIN PRODUCTS
            // --------------------------------------------------------------
            for (const product of products) {
                let brand_name = "generic";

                // Get brand from attributes
                const brandAttr = product.productTerms.find(a => a.attribute_id === BigInt(1));
                if (brandAttr?.attribute_id) {
                    brand_name = brandAttr?.term.name;
                }

                // Product image
                const validImages = product.images.filter((img: any) => img.src && img.src.trim() !== '');
                const firstImage = validImages.length > 0
                    ? `https://www.pinkpaws.co.in/rest/uploads/products/${product.id}/${validImages[0].src}`
                    : "";

                // Clean description
                const cleanDescription = convert(product.short_description || "", {
                    wordwrap: false,
                    selectors: [
                        { selector: "a", options: { ignoreHref: true } },
                        { selector: "img", format: "skip" }
                    ]
                });

                const stock_status = product.stock_status_id === BigInt(1) ? "in stock" : "out of stock";

                const item = root.ele('item');
                item.ele('g:id').txt(product.itemCode);
                item.ele('g:title').txt(product.name);
                item.ele('g:description').dat(cleanDescription || '');
                item.ele('g:link').txt(`https://www.pinkpaws.co.in/product/${product.slug}`);
                item.ele('g:image_link').txt(firstImage);
                item.ele('g:availability').txt(stock_status);
                item.ele('g:price').txt(`${Number(product.price).toFixed(2)} INR`);
                const finalSale = getFinalSalePrice(product.sale_price, product.discount_amount);
                if (finalSale !== null) {
                    item.ele("g:sale_price").txt(`${finalSale.toFixed(2)} INR`);
                }
                item.ele('g:brand').txt(brand_name);
                item.ele('g:condition').txt('new');
            }

            // --------------------------------------------------------------
            //                       🔥 ADD VARIATIONS
            // --------------------------------------------------------------
            for (const v of variations) {
                const p = v.product;

                // Brand
                let brand_name = "generic";
                const brandAttr = p.productTerms.find(a => a.attribute_id === BigInt(1));
                if (brandAttr?.attribute_id) {
                    brand_name = brandAttr?.term.name;
                }

                const variationLabels = v.productVariationTerms.map(t => t.term.name);
                const variationName = variationLabels.length
                    ? `${p.name} - ${variationLabels.join(" ")}`
                    : p.name;

                const validImages = p.images.filter((img: any) => img.src && img.src.trim() !== '');
                const firstImage = validImages.length > 0
                    ? `https://www.pinkpaws.co.in/rest/uploads/products/${p.id}/${validImages[0].src}`
                    : "";

                // Clean description
                const cleanDescription = convert(p.short_description || "", {
                    wordwrap: false,
                    selectors: [
                        { selector: "a", options: { ignoreHref: true } },
                        { selector: "img", format: "skip" }
                    ]
                });

                const stock_status = v.stock_status_id === BigInt(1) ? "in stock" : "out of stock";
                // ----------- ADDING VARIATION XML -----------
                const item = root.ele("item");
                item.ele("g:id").txt(v.itemCode);
                item.ele("g:title").txt(variationName);
                item.ele("g:description").dat(cleanDescription || "");
                item.ele("g:link").txt(`https://www.pinkpaws.co.in/product/${p.slug}`);
                item.ele("g:image_link").txt(firstImage);
                item.ele("g:availability").txt(stock_status);

                item.ele("g:price").txt(`${Number(v.price).toFixed(2)} INR`);

                const finalSale = getFinalSalePrice(v.sale_price, v.discount_amount);
                if (finalSale !== null) {
                    item.ele("g:sale_price").txt(`${finalSale.toFixed(2)} INR`);
                }
                item.ele("g:brand").txt(brand_name);
                item.ele("g:condition").txt("new");
            }

            // --------------------------------------------------------------
            //                     OUTPUT XML
            // --------------------------------------------------------------
            const xml = root.end({ prettyPrint: true });

            res.header('Content-Type', 'application/xml');
            res.send(xml);

        } catch (error: any) {
            console.error("Error generating XML feed:", error);
            res.status(500).send("Internal Server Error");
        }
    }


    async resetProductRank(req: Request, res: Response) {
        try {
            const serviceRes: any = await ProductService.resetProductRankService();

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            // const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
            //     return typeof value === 'bigint' ? value = value.toString() : value
            // });

            return __success("Product Rank has reseted!", serviceRes?.data, res, false);
        } catch (error: any) {
            return __error(error?.message, res);
        }
    }

    async imageRank(req: Request, res: Response) {
        try {

            const { productId } = req.body;
            if (!productId) {
                return __error("Product ID is required", res);
            }

            const serverRes: any = await ProductService.imageRankUpdate(productId);

            if (serverRes.error) {
                return __error(serverRes.error, res)
            }

            return __success("Image Rank updated successfully!", serverRes?.data, res, false)

        } catch (error: any) {
            return __error(error?.message, res)
        }
    }

    async createSubcategoryBrand(req: Request, res: Response) {
        try {

            // const { category_id,brand_term_id,rank } = req.body;
            const { category_id, brands } = req.body;

            if (!category_id || !Array.isArray(brands) || brands.length === 0) {
                return __error('category_id and brands are required', res)
            }
            const serviceRes: any = await ProductService.createSubcategoryBrandService(category_id, brands);
            //const serviceRes: any = await ProductService.createSubcategoryBrandService(category_id, brand_term_id, rank);

            if (serviceRes.error) {
                return __error(serviceRes.error, res)
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("SubcategoryWise Brand created successfully!", JSON.parse(updatedData), res, false);
            // return __success("SubcategoryWise Brand created successfully!",serverRes?.data,res,false)

        } catch (error: any) {
            return __error(error?.message, res)
        }
    }

    async getBrandsWithProducts(req: Request, res: Response) {
        try {
            const categoryId = parseInt(req.params.categoryId);
            //console.log('categoryIds is----->>>>>>',categoryId)

            const serviceRes: any = await ProductService.getBrandsWithProductsByCategory(categoryId);

            if (serviceRes.error) {
                return __error(serviceRes.error, res)
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("SubcategoryWise Brand created successfully!", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            return __error(error?.message, res)
        }
    }
    async getBrandRanking(req: Request, res: Response) {
        try {
            const { category_id } = req.body;

            const serviceRes: any = await ProductService.BrandRankings(category_id);
            if (serviceRes.error) {
                return __error(serviceRes.error, res)
            }
            const updateData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success('SubcategoryWise brands data fetch successfully', JSON.parse(updateData), res, false)

        } catch (error: any) {
            return __error(error?.message, res)
        }
    }

    async uploadHsnCodes(req: Request, res: Response): Promise<void> {
        try {
            if (!req?.file) return __error("File is required", res);

            const filePath = req.file.path;
            const fileExt = filePath.split('.').pop()?.toLowerCase();

            let rows: any[] = [];

            // -------- READ CSV / XLSX ----------
            if (fileExt === "xlsx" || fileExt === "xls") {
                const workbook = xlsx.readFile(filePath);
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                rows = xlsx.utils.sheet_to_json(sheet);
            } else if (fileExt === "csv") {
                const file = fs.readFileSync(filePath).toString();
                const workbook = xlsx.read(file, { type: "string" });
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                rows = xlsx.utils.sheet_to_json(sheet);
            } else {
                fs.unlinkSync(filePath);
                return __error("Only CSV or Excel files supported.", res);
            }

            fs.unlinkSync(filePath);
            if (!rows.length) return __error("Uploaded file is empty.", res);

            // -------- CLEAN & PARSE DATA ----------
            const cleanData: any[] = [];

            for (const row of rows) {
                const code = row.CODE?.toString()?.trim();
                const hsnRaw = row.hsn_code?.toString()?.trim();
                const desc = row.hsn_description?.toString()?.trim();

                if (!code || !hsnRaw) continue;

                // Get GST number
                let gstPercentage = null;
                if (desc) {
                    const match = desc.match(/(\d+)%/);
                    if (match) gstPercentage = Number(match[1]);
                }

                // Check if HSN is numeric
                if (!/^\d+$/.test(hsnRaw)) {
                    console.log("Skipping NON NUMERIC HSN:", hsnRaw, "for CODE:", code);
                    continue;
                }

                cleanData.push({
                    itemCode: code,
                    hsn_no: Number(hsnRaw),
                    gst_percentage: gstPercentage ?? 0
                });
            }

            if (!cleanData.length)
                return __error("No valid rows found in CSV.", res);

            // -------- INSERT UNIQUE HSN INTO GST TABLE ----------
            const uniqueHSNs = new Map();

            cleanData.forEach(r => {
                if (!uniqueHSNs.has(r.hsn_no)) {
                    uniqueHSNs.set(r.hsn_no, r.gst_percentage);
                }
            });

            const uniqueArray = Array.from(uniqueHSNs, ([hsn_no, gst_percentage]) => ({
                hsn_no,
                gst_percentage
            }));

            await prisma.gST.createMany({
                data: uniqueArray,
                skipDuplicates: true
            });

            // Map HSN → GST ID
            const gstRecords = await prisma.gST.findMany({
                where: {
                    hsn_no: { in: uniqueArray.map(u => u.hsn_no) }
                }
            });

            const hsnMap = new Map();
            gstRecords.forEach(g => hsnMap.set(Number(g.hsn_no), g.id));

            // -------- UPDATE PRODUCTS / VARIATIONS ----------
            let updatedProductCount = 0;
            let updatedVariationCount = 0;

            for (const row of cleanData) {
                const hsnId = hsnMap.get(row.hsn_no);
                if (!hsnId) continue;

                // 1️⃣ FIRST CHECK PRODUCT TABLE
                const prodUpdate = await prisma.product.updateMany({
                    where: { itemCode: row.itemCode },
                    data: { hsn_id: hsnId }
                });

                if (prodUpdate.count > 0) {
                    updatedProductCount += prodUpdate.count;
                    continue; // No need to check variations
                }

                // 2️⃣ CHECK PRODUCT VARIATIONS
                const variation = await prisma.productVariation.findFirst({
                    where: { itemCode: row.itemCode },
                    select: { product_id: true }
                });

                if (variation?.product_id) {
                    const parentUpdate = await prisma.product.updateMany({
                        where: { id: variation.product_id },
                        data: { hsn_id: hsnId }
                    });

                    if (parentUpdate.count > 0) {
                        updatedVariationCount += parentUpdate.count;
                    }
                }
            }

            return __success(
                `HSN import completed. Updated ${updatedProductCount} products and ${updatedVariationCount} variations.`,
                (updatedProductCount + updatedVariationCount), res, false
            );

        } catch (error: any) {
            console.error(error);
            return __error(error.message || "Something went wrong.", res);
        }
    }


    async DeleteSubcategoryBrand(req: Request, res: Response) {
        try {
            const { id } = req.body;
            const serviceRes: any = await ProductService.deleteSubcategoryBrandService(id);

            if (serviceRes.error) {
                return __error(serviceRes.error, res)
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("SubcategoryWise Brand deleted successfully!", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            return __error(error?.message, res)
        }
    }

    async updateSubcategoryBrand(req: Request, res: Response) {
        try {
            const { id, category_id, brand_term_id, rank } = req.body;
            const serviceRes: any = await ProductService.updateSubcategoryBrandService(id, category_id, brand_term_id, rank);

            if (serviceRes.error) {
                return __error(serviceRes.error, res)
            }

            const updateData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === "bigint" ? value = value.toString() : value
            })

            return __success("SubcategoryWise Brand updated successfully!!", JSON.parse(updateData), res, false)

        } catch (error) {
            return __error(error?.message, res)
        }
    }
}

const init = new ProductController;

export default init;