import { Prisma, PrismaClient } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";

class RoleService {
    constructor() { }

    async createRoleService(payload: Prisma.RoleCreateInput) {
        try {
            const res = await prisma.role.create({
                data: payload
            });
            await prisma.adminLog.create({
                data: {
                    note: ` User role created by Admin.`,
                    field: "role",
                    status: "created"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getRoleService(payload: { page: number, rowsPerPage: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    role: {
                        value: {
                            needs: { id: true },
                            compute(data) {
                                return data.id;
                            },
                        },
                        name: {
                            needs: { label: true },
                            compute(data) {
                                return data.label
                            }
                        }
                    }
                },
            });
            const res = await prisma1.role.findMany({
                select: {
                    value: true,
                    name: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getRoleByIdService(id: number) {
        try {
            const res = await prisma.role.findFirst({
                where: {
                    id: Number(id)
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteRoleByIdService(id: number) {
        try {
            const res = await prisma.role.delete({
                where: {
                    id
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

}

export default new RoleService;