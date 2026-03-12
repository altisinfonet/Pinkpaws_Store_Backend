import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { contactUsAdminSendEmail, contactUsPosterSendEmail } from "./emailSettingService";

class ContactUsService {
    constructor() {
    }

    async createContactUsService(payload: Prisma.ContactUSCreateInput) {
        try {
            const res = await prisma.contactUS.create({
                data: {
                    name: payload?.name,
                    email: payload?.email,
                    subject: payload?.subject,
                    message: payload?.message,
                }
            });


            if (res != null && res?.id) {
                let to = res?.email;

                let data = {
                    name: res?.name,
                    email: res?.email,
                    subject: res?.subject,
                    message: res?.message
                }

                if (to != null && to != '' && to != undefined) {
                    contactUsAdminSendEmail(data);
                    contactUsPosterSendEmail(to, data)
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async readContactUsService(payload: { page: number, rowsPerPage: number }) {
        try {
            const res = await prisma.contactUS.findMany({
                skip: (payload?.page - 1) * payload?.rowsPerPage,
                take: payload?.rowsPerPage,
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteManyService(ids: any) {
        try {
            const res = await prisma.contactUS.deleteMany({
                where: {
                    id: {
                        in: ids
                    }
                }
            });
            // await prisma.adminLog.create({
            //     data: {
            //         note: `Store address created by admin. Address: #(${payload?.address_line_one})`,
            //         field: "storeAddress",
            //         status: "created"
            //     }
            // })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new ContactUsService;