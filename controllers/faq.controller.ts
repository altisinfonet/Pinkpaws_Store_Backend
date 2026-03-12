import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import FAQService from "../services/faq.service";
import { serviceResponse } from "../type/common.type";
const { createFAQModuleService, createFAQService,updateFAQModuleService, updateFAQModuleRankService, updateFAQService,updateFAQRankService, deleteFAQModuleService, deleteFAQService, getFAQModuleService, getFAQByModuleService, getFAQModuleByIdService, getFAQByIdService, getFAQsService } = FAQService;

class FAQController {
    constructor() { }

    
    async createFAQModule(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createFAQModuleService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("FAQ Module is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createFAQ(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createFAQService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("FAQ is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateFAQModule(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await updateFAQModuleService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("FAQ is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateFAQModuleRank(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await updateFAQModuleRankService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("FAQ is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateFAQ(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await updateFAQService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("FAQ is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
    async updateFAQRank(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await updateFAQRankService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("FAQ is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    
    async deleteFAQModule(req: Request, res: Response) {
        try {
            const module_id = req?.body?.module_id;
            const serviceRes: serviceResponse = await deleteFAQModuleService({module_id});

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("FAQ Module is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteFAQ(req: Request, res: Response) {
        try {
            const faq_id = req?.body?.faq_id;
            const serviceRes: serviceResponse = await deleteFAQService({faq_id});

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("FAQ is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
    async getFAQModule(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getFAQModuleService(req.body);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All FAQs", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getFAQByModule(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getFAQByModuleService(req.body);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All FAQs", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getFAQModuleById(req: Request, res: Response) {
        try {
            const module_id: number = +(req?.params?.id);
            const serviceRes: serviceResponse = await getFAQModuleByIdService(module_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("FAQ Module Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getFAQById(req: Request, res: Response) {
        try {
            const faq_id: number = +(req?.params?.id);
            const serviceRes: serviceResponse = await getFAQByIdService(faq_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("FAQ Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }


    // client side
    async getFAQs(req: Request, res: Response) {
        try {
            const module_id: bigint =req?.body?.module_id;
            const serviceRes: serviceResponse = await getFAQsService({module_id});

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All FAQs", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }
}

export default new FAQController;