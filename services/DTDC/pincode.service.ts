import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../../_helpers/response.helper";
import prisma from "../../util/prisma_client";
import axios from "axios";
import { aiPlural, getAwbNumber } from "../../util/common";
import http from 'http';

class BestSellingService {
    constructor() {
    }

    async aiDTDCPinCodeApiCallService(zipcode: any) {
        try {
            let cod = 0;
            let estimatedTime = 0;
            let service = 0;
            let estimatedTimeText = '';

            const pincodeUrl = 'http://smarttrack.ctbsplus.dtdc.com/ratecalapi/PincodeApiCall';
            // Parse the URL
            const parsedUrl = new URL(pincodeUrl);

            const body = {
                orgPincode: '700064',
                desPincode: zipcode
            };

            // Convert data object to JSON string
            const jsonData = JSON.stringify(body);

            // Define request options
            const options = {
                hostname: parsedUrl.hostname,
                port: parsedUrl.port,
                path: parsedUrl.pathname,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(jsonData)
                }
            };

            // Create the request
            const req = http.request(options, (res) => {
                let responseData: any = '';

                // A chunk of data has been received
                res.on('data', (chunk) => {
                    responseData += chunk;
                });

                // The whole response has been received
                res.on('end', () => {
                    responseData = JSON.parse(responseData);
                    if (responseData) {
                        const ZIPCODE_RESP = responseData.ZIPCODE_RESP[0];
                        if (ZIPCODE_RESP.MESSAGE === 'SUCCESS') {
                            service = 1;
                            const SERV_LIST = responseData.SERV_LIST[0];
                            if (SERV_LIST.COD_Serviceable === 'YES') {
                                cod = 1;
                            }

                            estimatedTime = 0;
                            const SERV_LIST_DTLS: any = responseData.SERV_LIST_DTLS;
                            SERV_LIST_DTLS.forEach((servVal: any) => {
                                const tat = servVal.TAT;
                                if (tat > estimatedTime) {
                                    estimatedTime = tat;
                                }
                            });

                            estimatedTimeText = `Estimated Delivery Time: <strong>${estimatedTime} business day${aiPlural(+estimatedTime)}</strong>`;

                            const del = service;

                            let ans = '';
                            if (del === 1) {
                                if (cod === 1) {
                                    ans = 'Congratulations! We are providing full service (Delivery, COD, and Return Pickup).';
                                } else {
                                    ans = "We are accepting only online payment method at this location. COD (Cash on delivery) is not available.";
                                }

                                ans += '<br>' + estimatedTimeText;
                            } else {
                                ans = 'Sorry, delivery not available.';
                            }

                            // Return the result inside the callback
                            const serviceReturnAr = {
                                estimatedTimeText: estimatedTimeText,
                                ans: ans
                            };

                            console.log("Return the result inside the callback", serviceReturnAr)
                            return service_success(serviceReturnAr);
                        }
                    } else {
                        return service_error("Pincode is not valid!");
                    }
                });
            });

            // Handle errors
            req.on('error', (error) => {
                console.error('Error:', error);
                // Return error if request fails
                return service_error(error);
            });

            // Write data to request body
            req.write(jsonData);
            req.end();
        } catch (error) {
            return service_error(error);
        }
    }
    async DTDCPinCodeApiCallService(zipcode: string) {
        try {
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
                let cod = 0;
                let estimatedTime = 0;
                let service = 0;
                let estimatedTimeText = '';
                const pincodeUrl = 'http://smarttrack.ctbsplus.dtdc.com/ratecalapi/PincodeApiCall';
                async function checkDelivery(orgPincode: string) {
                    if (!orgPincode) {
                        return;
                    }
                    const body = { orgPincode, desPincode: zipcode };
                    const response = await axios.post(pincodeUrl, body, {
                        headers: { 'Content-Type': 'application/json' }
                    });
                    const parsedData = response.data;

                    let result = null;
                    if (parsedData?.ZIPCODE_RESP?.[0]?.MESSAGE === 'SUCCESS') {
                        service = 1;
                        const SERV_LIST = parsedData.SERV_LIST?.[0];
                        if (SERV_LIST.COD_Serviceable === 'YES') {
                            cod = 1;
                        }

                        parsedData.SERV_LIST_DTLS?.forEach((servVal: any) => {
                            const tat = servVal?.TAT;
                            if (tat > estimatedTime) estimatedTime = tat;
                        });

                        let ans = '';
                        const del = service;
                        if (del === 1) {
                            if (cod === 1) {
                                ans = 'Congratulations! We are giving full Service <strong class="text-primary">(Delivery, COD</strong> and <strong class="text-primary">Return Pickup).</strong>';
                            } else {
                                ans = `We are accepting only online payment method at this location. COD <strong class="text-primary"> (Cash on delivery) </strong> is not available.`;
                            }
                        } else {
                            ans = 'Sorry, delivery not available.';
                        }
                        result = {
                            estimatedTime,
                            estimatedTimeText: `Estimated Delivery Time: ${estimatedTime} business day${estimatedTime > 1 ? 's' : ''}`,
                            ans: ans,
                            orgPincode,
                            cod: cod,
                            service: service,
                            dispatch: ``
                        };
                    }
                    return result;
                }
                const deliveryPromises = all_zip.map(async (orgZip) => {
                    const result = await checkDelivery(orgZip.zip_code);
                    return result;
                });

                const serviceResults = await Promise.all(deliveryPromises);
                const validResults = serviceResults.filter((res) => res !== null);
                console.log("validResults---->>>>", validResults);

                if (validResults.length > 0) {
                    const bestService = validResults.reduce((best, current) =>
                        current.estimatedTime < best.estimatedTime ? current : best
                    );

                    const bestZipTitle = all_zip.find(zip => zip.zip_code === bestService.orgPincode)?.title || 'Unknown Location';

                    const dispatch = `From ${bestZipTitle}`;
                    return service_success({
                        estimatedTime,
                        estimatedTimeText: `Estimated Delivery Time: ${estimatedTime} business day${estimatedTime > 1 ? 's' : ''}`,
                        ans: bestService.ans,
                        orgPincode: bestService?.orgPincode,
                        cod: bestService.cod,
                        service: bestService.service,
                        dispatch: dispatch
                    });
                }
                else {
                    return service_error("Sorry, delivery not available.");
                }
            }
            else {
                let branch = check_bike_delivery_zip.store_location?.title;
                let message = check_bike_delivery_zip.message;

                return service_success({
                    estimatedTimeText: message,
                    ans: "Congratulations! We are giving full Service <strong class=\"text-primary\">(Delivery, COD</strong> and <strong class=\"text-primary\">Return Pickup).</strong>",
                    cod: 1,
                    service: 1,
                    dispatch: `From ${branch}`
                });
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getDTDCTrackShipment(str: any, awb?: any) {
        const bodyPart = {
            trkType: 'cnno',
            strcnno: awb ? awb : getAwbNumber(str),
            addtnlDtl: 'Y'
        };

        const headerPart = {
            'X-Access-token': process.env.DTDC_Token,
            'Content-Type': 'application/json',
        };

        try {
            const response = await axios.post(process.env.DTDC_trackingUrl!, bodyPart, {
                headers: headerPart,

                validateStatus: function (status) {
                    return status >= 200 && status < 500; // Resolve only if the status code is less than 500
                }
            });

            const responseFinal = response.status === 200 ? response.data : { statusCode: 0 };
            return responseFinal;
        } catch (error) {
            console.error(error);
            return { statusCode: 0 };
        }
    }

    async getDTDCMsg(id: any) {
        try {
            const orderNote = await prisma.order_notes.findMany({
                where: {
                    order_id: id
                }
            });
            console.log("orderNote:=:=:=:=:=:=:=:=:=>", orderNote);

            if (orderNote.length) {
                let awb: any;
                for (let on = 0; on < orderNote.length; on++) {
                    let awbRes: any = getAwbNumber(orderNote[on].note);
                    console.log("orderNote[on].not:=:=:=:=:=:=:=:=:=>", orderNote[on].note);
                    console.log("awbRes:=:=:=:=:=:=:=:=:=>", awbRes);

                    if (awbRes) {
                        awb = awbRes;
                    }
                }
                return service_success(awb);
            } else {
                return service_success(false);
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getDTDC(id: any) {
        try {
            const res = await prisma.order_awb_numbers.findMany({
                where: {
                    order_id: id,
                },
                select: {
                    awb_number: true,
                    pieces_referance_number: true
                }
            })
            // const awb = res.map(a => ({
            //     awb_numbers: a.awb_number,
            //         pieces_awb_number: a.pieces_referance_number
            // }))

            const awb = res.map(a => a.awb_number)
            const pieces_awb = res.map(a => a.pieces_referance_number)

            const responseService: any = await this.DTDCTrackShipment(awb);
            console.log("responseService+++++", responseService);

            return service_success({ awb_numbers: awb, pieces_referance_number: pieces_awb, dtdc_tracking: responseService });
        } catch (error) {
            return service_error(error);
        }
    }

    async DTDCTrackShipment(awb?: any) {
        const bodyPart = {
            trkType: 'cnno',
            strcnno: awb,
            addtnlDtl: 'Y'
        };

        const headerPart = {
            'X-Access-token': `${process.env.DTDC_Token}`,
            'Content-Type': 'application/json',
        };

        try {
            const response = await axios.post(process.env.DTDC_trackingUrl!, bodyPart, {
                headers: headerPart,

                validateStatus: function (status) {
                    return status >= 200 && status < 500; // Resolve only if the status code is less than 500
                }
            });

            const responseFinal = response.status === 200 ? response.data : { statusCode: 0 };

            return service_success(responseFinal);
        } catch (error) {
            console.error(error);
            return { statusCode: 0 };
        }
    }

    // async nonDeliveryPincodeService(pincodes: string[], store_id: bigint) {
    //     try {
    //         const existingPincodes = await prisma.nonDeliveryPincode.findMany({
    //             where: { pincode: { in: pincodes } },
    //             select: { pincode: true }
    //         });

    //         const existingPincodeSet = new Set(existingPincodes.map(p => p.pincode));

    //         const newPincodes = pincodes
    //             .filter(pincode => !existingPincodeSet.has(pincode))
    //             .map(pincode => ({ pincode }));

    //         if (newPincodes.length === 0) {
    //             return service_success("No new pincodes to add.");
    //         }

    //         const res = await prisma.nonDeliveryPincode.createMany({
    //             data: {
    //                 pincode:newPincodes,
    //                 store_location_id:store_id
    //             },
    //             skipDuplicates: true,
    //         });

    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async deliveryPincodeService(pincodes: string[], message: string, store_id: bigint) {
        try {
            const existingPincodes = await prisma.bikerDeliveryPincode.findMany({
                where: { pincode: { in: pincodes } },
                select: { pincode: true }
            });

            const existingPincodeSet = new Set(existingPincodes.map(p => p.pincode));

            const newPincodes = pincodes
                .filter(pincode => !existingPincodeSet.has(pincode))
                .map(pincode => ({ pincode, message, store_location_id: store_id ? store_id : null }));

            if (newPincodes.length === 0) {
                return service_success("No new pincodes to add.");
            }

            const res = await prisma.bikerDeliveryPincode.createMany({
                data: newPincodes,
                skipDuplicates: true,
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    async getAllPincodesService() {
        try {
            const res = await prisma.bikerDeliveryPincode.findMany({
                orderBy: {
                    created_at: 'desc'
                },
                select: {
                    id: true,
                    pincode: true,
                    message: true,
                    store_location: {
                        select: {
                            id: true,
                            title: true,
                        }
                    },
                    created_at: true,
                    updated_at: true
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updatePincodeService(id: bigint, pincodes: string[], message: string, store_id: bigint) {
        try {
            const formattedPincode = pincodes.join(",");
            const res = await prisma.bikerDeliveryPincode.update({
                where: {
                    id: id
                },
                data: {
                    pincode: formattedPincode,
                    message: message,
                    store_location_id: store_id
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deletePincodesService(ids: bigint[]) {
        try {
            const res = await prisma.bikerDeliveryPincode.deleteMany({
                where: {
                    id: { in: ids },
                },
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

}

export default new BestSellingService;