import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import TheamOptionsService from "../services/theamOptions.service";
import { serviceResponse } from "../type/common.type";
import { fileMove, fileMoveDirectly } from "../_helpers/common.helper";
import { teamOptionSaticResults } from "../util/common";
import { isValidImage } from "../config/nodemailer.config";
const { createService, readService, deleteManyService, updateService, updateImageService, getSupportEmailTheamOptionsService } = TheamOptionsService;

class TheamOptionsController {
    constructor() { }

    async create(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Options created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { office_emial, support_email } = req.body;

            // Email validation regex
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            // Validate office email
            if (office_emial && !emailRegex.test(office_emial)) {
                return __error("Please Enter a valid email.", res);
            }

            // Validate support email
            if (support_email && !emailRegex.test(support_email)) {
                return __error("Please Enter a valid email.", res);
            }
            const serviceRes: serviceResponse = await updateService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Options updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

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

    async updateImage(req: Request, res: Response) {
        try {
            if (!req.files || typeof req.files !== "object") {
                return __error(`No image uploaded`, res);
            }

            const filesObj = req.files as Record<string, Express.Multer.File[]>;
            for (const key in filesObj) {
                const files = filesObj[key];
                for (const file of files) {
                    const isValid = await isValidImage(file.path);
                    console.log("isValid+++++++++>>>>>>>>", isValid);
                    if (!isValid) {
                        return __error(`Invalid image file: ${file.originalname}`, res);
                    }
                }
            }


            const serviceRes: serviceResponse = await updateImageService({ ...req?.body, ...req?.files });

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value.toString() : value;
            });

            __success("Options updated successfully", JSON.parse(updatedData), res, false);

            // Move the new file
            const file: any = req?.files;
            const sourcePath = `./uploads/temporary/${file?.site_image[0]['filename']}`;
            const destinationPath = `./uploads/site/${file?.site_image[0]['filename']}`;
            fileMoveDirectly(sourcePath, destinationPath, "site");

        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async read(req: Request, res: Response) {
        try {
            // const saticData: any = teamOptionSaticResults();
            // if (saticData && saticData?.success && saticData?.data) {
            //     return __success("Options read successfully", saticData?.data, res, false);
            // }

            const serviceRes: serviceResponse = await readService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Options read successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getSupportEmailTheamOptions(req: Request, res: Response) {
        try {
            // const saticData: any = teamOptionSaticResults();
            // if (saticData && saticData?.success && saticData?.data) {
            //     return __success("Options read successfully", saticData?.data, res, false);
            // }

            const serviceRes: serviceResponse = await getSupportEmailTheamOptionsService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Options read successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMany(req: Request, res: Response) {
        try {
            if (req?.body?.ids) {
                const serviceRes: serviceResponse = await deleteManyService(req?.body?.ids || []);

                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                if (serviceRes.error) {
                    return __error(serviceRes.error, res);
                }
                __success("delete recodes successfully", JSON.parse(updatedData), res, false);
            } else {
                __error("Ids is required!", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
}

export default new TheamOptionsController;