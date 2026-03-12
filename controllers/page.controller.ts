import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import PageService from "../services/page.service";
import PageHomeService from "../services/home_page.service";
import { PageServiceRespose } from "../type/page.type";
import { getFolderName } from "../services/folderNameGet.service"
//import logger from "../services/logger.service.ts";
import pageService from "../services/page.service";
import { responseSchema } from "../type/product.type";
import { file_delete, file_move } from "../_helpers/common.helper";

class PageController {
    constructor() {
        //
    }

    async getPagesList(req: Request, res: Response) {
        try {
            const serviceRes: PageServiceRespose = await PageService.getPageListService(req.body, req.body?.all, req.body?.options);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });

            __success("All Orders", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getPageBySlug(req: Request, res: Response) {
        try {
            const slug: string = (req?.params?.slug);
            const serviceRes: PageServiceRespose = await PageService.getPageBySlugService(slug);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });

            __success("Get Page By Slug", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async adminGetPageBySlug(req: Request, res: Response) {
        try {
            const slug: string = (req?.params?.slug);
            const serviceRes: PageServiceRespose = await PageService.adminGetPageBySlugService(slug);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });

            __success("Get Page By Slug", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deletePageBySlug(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: PageServiceRespose = await PageService.deletePageBySlugService(id);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });

            __success("delete Page By id", JSON.parse(updatedData), res, false);
            //logger.info(`Page Deleted Successfully`, { recode: updatedData, userId: String(res.locals.userData?.id) });
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updatePageMeta(req: Request, res: Response) {
        // createHomePageMetaService
        // page_meta_id
        try {
            const serviceRes: PageServiceRespose = req.body?.page_meta_id ?
                await PageHomeService.updateHomePageMetaService(req.body, req.body?.page_meta_id) :
                await PageHomeService.createHomePageMetaService(req.body, req.body?.page_meta_id);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });

            __success("Updated page metadata", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getTemplates(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: { value: string; name: string }[] = getFolderName();

            __success("get templates", serviceRes, res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getSlug(req: Request, res: Response) {
        try {
            const title: string = (req?.params?.title);
            const serviceRes: any = await pageService.getSlug(title);
            console.log("serviceRes", serviceRes)
            __success("get slug", serviceRes, res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getPageMetaBySlug(req: Request, res: Response) {
        try {
            let slug: string = (req?.params?.slug);
            if (slug == '' || slug == undefined || slug == null) {
                slug = 'home';
            }
            const serviceRes: PageServiceRespose = await PageService.getPageMetaBySlugService(slug);

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            });

            __success("Page meta data", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updatePageImage(req: Request, res: Response) {
        try {
            const serviceRes: responseSchema = await PageService.updatePageImageService({ ...req?.body, ...req?.file });
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes?.success) {
                const fileRes = file_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.PAGE_IMAGE_PATH}`, { ...req?.file });

                if (fileRes?.success) {
                    if (req?.body?.old_page_image) {
                        file_delete(`${process.env.IMAGE_PATH}/${process.env.PAGE_IMAGE_PATH}`, { deleteImage: req?.body?.old_page_image });
                    }
                    __success("Page Image Updated", JSON.parse(updatedData), res, false);
                }
            } else {
                __error(serviceRes.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
}

export default new PageController;