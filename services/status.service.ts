import { PrismaClient } from "@prisma/client";
import { createStatusSchema } from "../type/status.type";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";

class StatusService {
    constructor() { }

    async createStatusService(payload: createStatusSchema) {
        try {
            const res = await prisma.status.create({
                data: {
                    title: payload?.title
                }
            });
            await prisma.adminLog.create({
                data: {
                    note: `Status created by Admin.`,
                    field: "status",
                    status: "created"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getStatusService(payload: { page: number, rowsPerPage: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    status: {
                        title: {
                            needs: { title: true },
                            compute(item) {
                                if (item?.title != 'Pending Review') {
                                    return item?.title;
                                }
                            },
                        },
                    }
                },
            })
            const res = await prisma1.status.findMany({
                // skip: (payload?.page - 1) * payload?.rowsPerPage,
                // take: payload?.rowsPerPage,
                select: {
                    id: true,
                    title: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getStatusByIdService(id: number) {
        try {
            const res = await prisma.status.findFirst({
                where: {
                    id: Number(id)
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getStatusByTitleService(title: string) {
        try {
            const res = await prisma.status.findFirst({
                where: {
                    title
                },
                select: {
                    id: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getActiveStatusService(title: string) {
        try {
            const res = await prisma.activityStatus.findFirst({
                where: {
                    title
                },
                select: {
                    id: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new StatusService;