import { Request, Response } from "express";
import { __error, __success } from "../../_helpers/response.helper";
import PinCodeService from "../../services/DTDC/pincode.service";
import { serviceResponse } from "../../type/common.type";
const { aiDTDCPinCodeApiCallService, getDTDCTrackShipment, getDTDCMsg } = PinCodeService;
import http from 'http';
import { aiPlural } from "../../util/common";
import { orderResponseSchema } from "../../type/order.type";
import * as fs from "fs";
import * as xlsx from "xlsx";
import prisma from "../../util/prisma_client";
import { isValidImage } from "../../config/nodemailer.config";
class PinCodeController {
    constructor() { }

    // async aiDTDCPinCodeApiCall(req: Request, res: Response) {
    //     try {
    //         let cod = 0;
    //         let estimatedTime = 0;
    //         let service = 0;
    //         let estimatedTimeText = '';
    //         let zipcode = req?.body?.zipcode;

    //         let check_non_delivery_zip = await prisma.nonDeliveryPincode.findFirst({
    //             where: {
    //                 pincode: zipcode
    //             },
    //             select: {
    //                 store_location: {
    //                     select: {
    //                         title: true
    //                     }
    //                 }
    //             }
    //         })

    //         if (!check_non_delivery_zip) {
    //             const all_zip = await prisma.storeLocation.findMany({
    //                 select: {
    //                     title: true,
    //                     zip_code: true
    //                 }
    //             })

    //             console.log("all_zip---->>>>>>", all_zip);

    //             const pincodeUrl = 'http://smarttrack.ctbsplus.dtdc.com/ratecalapi/PincodeApiCall';
    //             const parsedUrl = new URL(pincodeUrl);

    //             const body = {
    //                 orgPincode: '700064',
    //                 desPincode: zipcode
    //             };
    //             const jsonData = JSON.stringify(body);
    //             const options = {
    //                 hostname: parsedUrl.hostname,
    //                 port: parsedUrl.port,
    //                 path: parsedUrl.pathname,
    //                 method: 'POST',
    //                 headers: {
    //                     'Content-Type': 'application/json',
    //                     'Content-Length': Buffer.byteLength(jsonData)
    //                 }
    //             };

    //             const req1 = http.request(options, (res1) => {
    //                 let responseData: any = '';

    //                 res1.on('data', (chunk) => {
    //                     responseData += chunk;
    //                 });

    //                 res1.on('end', () => {
    //                     responseData = JSON.parse(responseData);
    //                     if (responseData) {
    //                         const ZIPCODE_RESP = responseData.ZIPCODE_RESP[0];
    //                         if (ZIPCODE_RESP.MESSAGE === 'SUCCESS') {
    //                             service = 1;
    //                             const SERV_LIST = responseData.SERV_LIST[0];
    //                             if (SERV_LIST.COD_Serviceable === 'YES') {
    //                                 cod = 1;
    //                             }

    //                             estimatedTime = 0;
    //                             const SERV_LIST_DTLS: any = responseData.SERV_LIST_DTLS;
    //                             SERV_LIST_DTLS.forEach((servVal: any) => {
    //                                 const tat = servVal.TAT;
    //                                 if (tat > estimatedTime) {
    //                                     estimatedTime = tat;
    //                                 }
    //                             });
    //                             estimatedTimeText = `Estimated Delivery Time: ${estimatedTime} business day${aiPlural(+estimatedTime)}`;
    //                             const del = service;

    //                             let ans = '';
    //                             let st1 = "";
    //                             let st2 = "";
    //                             if (del === 1) {
    //                                 if (cod === 1) {
    //                                     ans = 'Congratulations! We are giving full Service <strong class="text-primary">(Delivery, COD</strong> and <strong class="text-primary">Return Pickup).</strong>';
    //                                 } else {
    //                                     ans = `We are accepting only online payment method at this location. COD <strong class="text-primary"> (Cash on delivery) </strong> is not available.`;
    //                                 }
    //                             } else {
    //                                 ans = 'Sorry, delivery not available.';
    //                             }
    //                             const serviceReturnAr = {
    //                                 estimatedTimeText: estimatedTimeText,
    //                                 ans: ans,
    //                                 cod: cod,
    //                                 service: service,
    //                                 dispatch: ``
    //                             };
    //                             __success("DTDC tracking:", serviceReturnAr, res, false);
    //                         } else {
    //                             return __error("Pincode is not valid!", res);
    //                         }
    //                     }
    //                 });
    //             });

    //             req1.write(jsonData);
    //             req1.end();
    //         } else {
    //             let branch = check_non_delivery_zip.store_location?.title
    //             const serviceReturnAr = {
    //                 estimatedTimeText: "Estimated Delivery Time: 4 hours",
    //                 ans: "Congratulations! We are giving full Service <strong class=\"text-primary\">(Delivery, COD</strong> and <strong class=\"text-primary\">Return Pickup).</strong>",
    //                 cod: 1,
    //                 service: 1,
    //                 dispatch: `From ${branch}`
    //             };
    //             return __success("DTDC tracking:", serviceReturnAr, res, false);
    //         }

    //     } catch (error: any) {
    //         __error(error, res);
    //     }
    // }

    async aiDTDCPinCodeApiCall(req: Request, res: Response) {
        try {
            let zipcode = req?.body?.zipcode;

            let check_bike_delivery_zip = await prisma.bikerDeliveryPincode.findFirst({
                where: { pincode: zipcode },
                select: {
                    message: true,
                    store_location:
                        { select: { title: true } }
                }
            });

            if (!check_bike_delivery_zip) {
                const all_zip = await prisma.storeLocation.findMany({
                    select: { title: true, zip_code: true }
                });

                const pincodeUrl = 'http://smarttrack.ctbsplus.dtdc.com/ratecalapi/PincodeApiCall';
                const parsedUrl = new URL(pincodeUrl);

                async function checkDelivery(orgPincode: string): Promise<any | null> {
                    return new Promise((resolve) => {
                        if (!orgPincode) return resolve(null);

                        const body = JSON.stringify({ orgPincode, desPincode: zipcode });

                        const options = {
                            hostname: parsedUrl.hostname,
                            port: parsedUrl.port,
                            path: parsedUrl.pathname,
                            method: 'POST',
                            timeout: 3000, // ✅ timeout added (3 sec)
                            headers: {
                                'Content-Type': 'application/json',
                                'Content-Length': Buffer.byteLength(body)
                            }
                        };

                        const req1 = http.request(options, (res1) => {
                            let responseData = '';

                            res1.on('data', chunk => responseData += chunk);

                            res1.on('end', () => {
                                try {
                                    const parsedData = JSON.parse(responseData);

                                    if (parsedData?.ZIPCODE_RESP?.[0]?.MESSAGE !== 'SUCCESS') {
                                        return resolve(null);
                                    }

                                    let estimatedTime = 0;
                                    let cod = 0;
                                    let service = 1;

                                    if (parsedData?.SERV_LIST?.[0]?.COD_Serviceable === 'YES') {
                                        cod = 1;
                                    }

                                    parsedData?.SERV_LIST_DTLS?.forEach((servVal: any) => {
                                        const tat = Number(servVal?.TAT || 0);
                                        if (tat > estimatedTime) estimatedTime = tat;
                                    });

                                    resolve({
                                        estimatedTime,
                                        estimatedTimeText: `Estimated Delivery Time: ${estimatedTime} business day${estimatedTime > 1 ? 's' : ''}`,
                                        orgPincode,
                                        cod,
                                        service,
                                        ans: service
                                            ? cod
                                                ? 'Congratulations! We are giving full Service <strong class="text-primary">(Delivery, COD</strong> and <strong class="text-primary">Return Pickup).</strong>'
                                                : 'We are accepting only online payment method at this location. COD <strong class="text-primary">(Cash on delivery)</strong> is not available.'
                                            : 'Sorry, delivery not available.',
                                        dispatch: ''
                                    });

                                } catch (err) {
                                    console.error("DTDC parse error:", err.message);
                                    resolve(null);
                                }
                            });
                        });

                        req1.on('timeout', () => {
                            req1.destroy();
                            resolve(null);
                        });

                        req1.on('error', (err) => {
                            console.error("DTDC request error:", err.message);
                            resolve(null);
                        });

                        req1.write(body);
                        req1.end();
                    });
                }

                // Call API for each ZIP code in parallel and wait for results
                const serviceResults = await Promise.all(
                    all_zip.map(zip => zip.zip_code ? checkDelivery(zip.zip_code) : Promise.resolve(null))
                );

                // Filter out null values and find the best ZIP code with the lowest estimatedTime
                const validResults = serviceResults.filter((res): res is NonNullable<typeof res> => res !== null);

                if (validResults.length === 0) {
                    return __error("Sorry, delivery not available", res);
                }

                // Find the result with the lowest estimated delivery time
                let bestService = validResults.reduce((best, current) =>
                    current.estimatedTime < best.estimatedTime ? current : best
                );

                // Find the corresponding title from all_zip
                const bestZipTitle = all_zip.find(zip => zip.zip_code === bestService.orgPincode)?.title || 'Unknown Location';

                // Update the dispatch message
                bestService.dispatch = `From ${bestZipTitle}`;

                // Return the best service result
                return __success("DTDC tracking:", bestService, res, false);
            }
            else {
                let branch = check_bike_delivery_zip.store_location?.title;
                let message = check_bike_delivery_zip.message;

                return __success("DTDC tracking:", {
                    estimatedTimeText: message,
                    ans: "Congratulations! We are giving full Service <strong class=\"text-primary\">(Delivery, COD</strong> and <strong class=\"text-primary\">Return Pickup).</strong>",
                    cod: 1,
                    service: 1,
                    dispatch: `From ${branch}`
                }, res, false);
            }
        } catch (error: any) {
            __error(error, res);
            return null;
        }
    }

    async aiDTDCPinCodeApiCall2(req: Request, res: Response) {
        try {
            const zipcode = req?.body?.zipcode
            const serviceRes: orderResponseSchema = await PinCodeService.DTDCPinCodeApiCallService(zipcode);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Data fetched successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            console.log("Error", error);
            __error(error, res);
        }
    }

    async getOrderByIdDTDCTRACK(req: Request, res: Response) {
        try {
            const id: number = +req?.params?.id;
            const view: any = req.query?.view;
            const serviceRes: orderResponseSchema = await PinCodeService.getDTDCMsg(
                id
            );

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            if (serviceRes.success && serviceRes.data) {
                const resposeService: any = await PinCodeService.getDTDCTrackShipment(
                    null,
                    serviceRes.data
                );
                return __success("DTDC TRACKING", resposeService, res);
            } else {
                return __success("DTDC TRACKING", null, res);
            }
        } catch (error: any) {
            __error(error, res);
        }
    }


    async getOrderByIdDTDC(req: Request, res: Response) {
        try {
            const id: number = +req?.params?.id;
            const serviceRes: orderResponseSchema = await PinCodeService.getDTDC(id);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("AWB Numbers:", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            console.log("Error", error);
            __error(error, res);
        }
    }

    async getProductByIdDTDCTRACK(req: Request, res: Response) {
        try {
            const awb: string = req?.body?.awb;
            const serviceRes: any = await PinCodeService.DTDCTrackShipment(awb);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("DTDC TRACKING", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            console.log("Error", error);
            __error(error, res);
        }
    }

    async DTDCTracking(req: Request, res: Response) {
        try {
            if (req.body?.msg && req.body?.id) {
                return __error("Msg key & Id key Donot Send Togather", res);
            }
            let msg: string = req.body?.msg || null;
            const id: any = req.body?.id || null;
            if (req.body?.msg && !req.body?.id) {
                const resposeService: any = await getDTDCTrackShipment(msg);
                return __success("DTDC TRACKING", resposeService, res);
            }

            if (req.body?.id && !req.body?.msg) {
                const respMsg: any = await getDTDCMsg(req.body?.id);
                console.log("respMsg", respMsg);
                if (respMsg.success && respMsg?.data) {
                    const resposeService: any = await getDTDCTrackShipment(null, respMsg?.data);
                    return __success("DTDC TRACKING", { ...resposeService, id: req.body?.id }, res);
                } else {
                    return __success("DTDC TRACKING", null, res);
                }
            }

        } catch (error: any) {
            console.log("Error", error);
            __error(error, res);
        }
    }

    // async nonDeliveryPincode(req: Request, res: Response) {
    //     try {
    //         const pincode = req.body.pincode
    //         const send: any = await PinCodeService.nonDeliveryPincodeService(pincode)
    //         if (send?.error) {
    //             return __error(send?.error, res);
    //         }
    //         const updatedData = JSON.stringify(send?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })
    //         return __success("Pincode added successfully.", JSON.parse(updatedData), res, false);
    //     } catch (error: any) {
    //         console.log("Error", error);
    //         __error(error, res);
    //     }
    // }

    // async nonDeliveryPincodes(req: Request, res: Response) {
    //     try {
    //         if (!req.file) {
    //             return __error("No file uploaded", res);
    //         }

    //         const filePath = req.file.path;
    //         const workbook = xlsx.readFile(filePath);
    //         const sheetName = workbook.SheetNames[0];
    //         const sheet = workbook.Sheets[sheetName];
    //         const data = xlsx.utils.sheet_to_json(sheet);

    //         const pincodes = data.map((row: any) => row.Pincode.toString());
    //         console.log("pincodes------>>>>>>",pincodes);

    //         const result = await PinCodeService.nonDeliveryPincodeService(pincodes);

    //         fs.unlinkSync(filePath);

    //         return __success("Pincodes added successfully.", result, res, false);
    //     } catch (error: any) {
    //         console.log("Error:", error);
    //         return __error(error, res);
    //     }
    // }

    async deliveryPincodes(req: Request, res: Response) {
        try {
            let pincodes: string[] = [];
            const store_id = req.body.store_id
            const message = req?.body?.message

            if (req.file) {
                const fileName = req.file.originalname;
                const extParts = fileName.split('.');
                if (extParts.length > 2) {
                    return __error(`Double extension not allowed: ${fileName}`, res);
                }
                // const isValid = await isValidImage(req.file.path);
                // if (!isValid) {
                //     return __error(`Invalid image file: ${req.file.originalname}`, res);
                // }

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

                // const workbook = xlsx.readFile(filePath);
                // const sheetName = workbook.SheetNames[0];
                // const sheet = workbook.Sheets[sheetName];
                // const data = xlsx.utils.sheet_to_json(sheet);
                pincodes = data.map((row: any) => row.Pincode?.toString()).filter(Boolean);
                fs.unlinkSync(filePath);

            }
            else if (req.body.pincode) {
                if (typeof req.body.pincode === "string") {
                    pincodes = [req.body.pincode];
                } else if (Array.isArray(req.body.pincode)) {
                    pincodes = req.body.pincode.map((p: string | number) => p.toString()); // Convert all to strings
                } else {
                    return __error("Invalid pincode format", res);
                }
            }
            else {
                return __error("No file uploaded or pincode provided", res);
            }

            // console.log("pincodes------>>>>>>", pincodes);
            const result = await PinCodeService.deliveryPincodeService(pincodes, message, store_id);

            return __success("Pincodes added successfully.", result, res, false);
        } catch (error: any) {
            console.log("Error:", error);
            return __error(error, res);
        }
    }

    async getAllPincodes(req: Request, res: Response) {
        try {
            const send: any = await PinCodeService.getAllPincodesService()
            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("All pincodes:", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            console.log("Error:", error);
            return __error(error, res);
        }
    }

    async updatePincode(req: Request, res: Response) {
        try {
            const id = req?.body?.id
            const pincode = req?.body?.pincode
            const store_id = req.body?.store_id
            const message = req.body?.message
            const send: any = await PinCodeService.updatePincodeService(id, pincode, message, store_id)
            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Pincode updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            console.log("Error:", error);
            return __error(error, res);
        }
    }

    async deletePincodes(req: Request, res: Response) {
        try {
            const ids = req?.body?.ids
            const send: any = await PinCodeService.deletePincodesService(ids)
            if (send?.error) {
                return __error(send?.error, res);
            }
            const updatedData = JSON.stringify(send?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Pincode deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            console.log("Error:", error);
            return __error(error, res);
        }
    }

}

export default new PinCodeController;