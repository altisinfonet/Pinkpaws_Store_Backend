import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import fs from 'fs';
import path from 'path';

class TheamOptionsService {
    constructor() {
    }

    async createService(payload: Prisma.TheamOptionsCreateInput) {
        try {
            const res = await prisma.theamOptions.create({
                data: payload
            });
            await prisma.adminLog.create({
                data: {
                    note: `Theam options created by admin.`,
                    field: "theamOptions",
                    status: "created"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateService(payload: Prisma.TheamOptionsCreateInput) {
        try {
            const res = await prisma.theamOptions.update({
                where: {
                    id: payload.id
                },
                data: payload
            });
            await prisma.adminLog.create({
                data: {
                    note: `Theam options updated by admin.`,
                    field: "theamOptions",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // async updateImageService(payload: any) {
    //     try {
    //         if (payload?.site_image?.length) {
    //             let fileName = payload?.site_image[0]['filename'];
    //             let splitFileName = fileName.split('.');
    //             let fileNameWithoutExtension = splitFileName[0];

    //             const res = await prisma.theamOptions.update({
    //                 where: {
    //                     id: +payload.id
    //                 },
    //                 data: {
    //                     site_logo: payload?.site_image[0]['filename']
    //                 }
    //             });
    //             return service_success(res);
    //         } else {
    //             return service_error("site_image is blank");
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }


    async updateImageService(payload: any) {
        try {
            if (payload?.site_image?.length) {
                let fileName = payload?.site_image[0]['filename'];
                let splitFileName = fileName.split('.');
                let fileNameWithoutExtension = splitFileName[0];

                const existingData = await prisma.theamOptions.findUnique({
                    where: { id: +payload.id },
                    select: { site_logo: true }
                });

                if (existingData?.site_logo) {
                    const oldFilePath = path.join(__dirname, `../../uploads/site/${existingData.site_logo}`);
                    if (fs.existsSync(oldFilePath)) {
                        fs.unlinkSync(oldFilePath);
                    }
                }

                const res = await prisma.theamOptions.update({
                    where: { id: +payload.id },
                    data: { site_logo: fileName }
                });
                await prisma.adminLog.create({
                    data: {
                        note: `Theam options image updated by admin.`,
                        field: "theamOptions",
                        status: "updated"
                    }
                })
                return service_success(res);
            } else {
                return service_error("site_image is blank");
            }
        } catch (error) {
            return service_error(error);
        }
    }


    async readService(payload: { page: number, rowsPerPage: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    theamOptions: {
                        site_logo: {
                            needs: { site_logo: true },
                            compute(data) {
                                if (data.site_logo) {
                                    return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                                } else {
                                    return ``;
                                }
                            },
                        },
                    }
                },
            });
            const res = await prisma1.theamOptions.findFirst({});
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getSupportEmailTheamOptionsService(payload: { page: number, rowsPerPage: number }) {
        try {
            const res = await prisma.theamOptions.findFirst({
                select: {
                    support_email: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteManyService(ids: any) {
        try {
            await prisma.adminLog.create({
                data: {
                    note: `Theam options deleted by admin.`,
                    field: "theamOptions",
                    status: "deleted"
                }
            })
            const res = await prisma.theamOptions.deleteMany({
                where: {
                    id: {
                        in: ids
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new TheamOptionsService;