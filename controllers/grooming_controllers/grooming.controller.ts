import { Request, Response } from "express";
import { __error, __success } from "../../_helpers/response.helper";
import GroomingService from "../../services/grooming_services/grooming.service";
import { serviceResponse } from "../../type/common.type";
import { fileMove, fileMoveDirectly } from "../../_helpers/common.helper";
import { teamOptionSaticResults } from "../../util/common";
const { checkGroomingUserService, registerGroomingCustomerService, getGroomingCustomerDetailsService, addOrUpdateAddresseService, getUserShippingAddressesService } = GroomingService;

class GroomingController {
    constructor() { }

    async checkGroomingUser(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await checkGroomingUserService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("customer check status", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async registerGroomingCustomer(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await registerGroomingCustomerService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("customer registration", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getGroomingCustomerDetails(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getGroomingCustomerDetailsService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Customer Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createOrUpdateAddress(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await addOrUpdateAddresseService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Customer address added successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateAddress(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await addOrUpdateAddresseService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Customer address updated successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getAddress(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getUserShippingAddressesService(req?.body?.user_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Customer address updated successfully!", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // async update(req: Request, res: Response) {
    //     try {
    //         const serviceRes: serviceResponse = await updateService(req?.body);

    //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })

    //         __success("Options updated successfully", JSON.parse(updatedData), res, false);
    //     } catch (error: any) {
    //         __error(error?.message, res);
    //     }
    // }

    // async updateImage(req: Request, res: Response) {
    //     try {
    //         const serviceRes: serviceResponse = await updateImageService({ ...req?.body, ...req?.files });

    //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })

    //         __success("Options updated successfully", JSON.parse(updatedData), res, false);

    //         // Move the file
    //         const file: any = req?.files;
    //         const s = `./uploads/temporary/${file?.site_image[0]['filename']}`;
    //         const d = `./uploads/site/${file?.site_image[0]['filename']}`;
    //         fileMoveDirectly(s, d, "site");
    //     } catch (error: any) {
    //         __error(error?.message, res);
    //     }
    // }

    // async read(req: Request, res: Response) {
    //     try {
    //         // const saticData: any = teamOptionSaticResults();
    //         // if (saticData && saticData?.success && saticData?.data) {
    //         //     return __success("Options read successfully", saticData?.data, res, false);
    //         // }

    //         const serviceRes: serviceResponse = await readService(req?.body);

    //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })

    //         if (serviceRes.error) {
    //             return __error(serviceRes.error, res);
    //         }
    //         __success("Options read successfully", JSON.parse(updatedData), res, false);
    //     } catch (error: any) {
    //         __error(error?.message, res);
    //     }
    // }

    // async getSupportEmailTheamOptions(req: Request, res: Response) {
    //     try {
    //         // const saticData: any = teamOptionSaticResults();
    //         // if (saticData && saticData?.success && saticData?.data) {
    //         //     return __success("Options read successfully", saticData?.data, res, false);
    //         // }

    //         const serviceRes: serviceResponse = await getSupportEmailTheamOptionsService(req?.body);

    //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })

    //         if (serviceRes.error) {
    //             return __error(serviceRes.error, res);
    //         }
    //         __success("Options read successfully", JSON.parse(updatedData), res, false);
    //     } catch (error: any) {
    //         __error(error?.message, res);
    //     }
    // }

    // async deleteMany(req: Request, res: Response) {
    //     try {
    //         if (req?.body?.ids) {
    //             const serviceRes: serviceResponse = await deleteManyService(req?.body?.ids || []);

    //             const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //                 return typeof value === 'bigint' ? value = value.toString() : value
    //             })

    //             if (serviceRes.error) {
    //                 return __error(serviceRes.error, res);
    //             }
    //             __success("delete recodes successfully", JSON.parse(updatedData), res, false);
    //         } else {
    //             __error("Ids is required!", res);
    //         }
    //     } catch (error: any) {
    //         __error(error?.message, res);
    //     }
    // }
}

export default new GroomingController;