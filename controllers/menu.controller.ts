import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import MenuService from "../services/menu.service";
import { MenuResponseSchema } from "../type/menu.type";
import { getMenuStaticResults } from "../util/common";
import { responseSchema } from "../type/product.type";
import { file_delete, file_move } from "../_helpers/common.helper";

class MenuController {
    constructor() { }

    async customMenuCreate(req: Request, res: Response) {
        try {
            const serviceRes: MenuResponseSchema = await MenuService.createCustomMenuService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            __success("Status created successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    // Menu types added
    async createMenuTypes(req: Request, res: Response) {
        try {
            if (!req?.body?.name) {
                let m: string | undefined = "";
                m = !req?.body?.name ? "Name is required" : "";
                return __error(m, res, 1);
            }
            if (!req.body?.code) {
                let m: string | undefined = "";
                m = !req?.body?.code ? "Code is required" : "";
                return __error(m, res, 2);
            }
            const serviceRes: MenuResponseSchema = await MenuService.createMenuTypeService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            __success("Status created successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async menuItemSave(req: Request, res: Response) {
        try {
            const serviceRes: MenuResponseSchema = await MenuService.saveMenuItemService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            __success("Status created successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async menuTypeGetWithItems(req: Request, res: Response) {
        try {
            // const staticData: any = getMenuStaticResults();
            // if (staticData && staticData?.success && staticData?.data) {
            //     return __success("Get menus successfully", staticData?.data, res, false);
            // }

            const serviceRes: MenuResponseSchema = await MenuService.menuTypeGetWithItemsService(req?.body);

            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            const parseData = JSON.parse(updatedData);

            __success("Get menus successfully", parseData, res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async updateMenuTypesDisplayRank(req: Request, res: Response) {
        try {
            const menu_id = req.body?.id;
            const menu_type_id = req.body?.menu_type_id;
            const display_rank = req?.body?.display_rank
            const serviceRes: any = await MenuService.updateMenuTypesDisplayRankService(menu_id, menu_type_id, display_rank);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            __success("Menu types display rank updated successfully", JSON.parse(updatedData), res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }
    async getAllMenuType(req: Request, res: Response) {
        try {
            const serviceRes: MenuResponseSchema = await MenuService.getAllMenuTypesService();

            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            const parseData = JSON.parse(updatedData);

            __success("Get menu types successfully", parseData, res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }
    async getCustomMenuItem(req: Request, res: Response) {
        try {
            const menu_id = req.body.id;
            const serviceRes: MenuResponseSchema = await MenuService.getCustomMenuItemService(menu_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const parseData = JSON.parse(updatedData);

            __success("Custom item", parseData, res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async updateCustomMenu(req: Request, res: Response) {
        try {
            const menu_id = req.body.id;
            const serviceRes: MenuResponseSchema = await MenuService.updateCustomMenuService(menu_id, req.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const parseData = JSON.parse(updatedData);

            __success("Custom item updated successfully", parseData, res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async deleteMenuItem(req: Request, res: Response) {
        try {
            const serviceRes: MenuResponseSchema = await MenuService.deleteMenuItemService(req.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const parseData = JSON.parse(updatedData);

            __success("Delete item successfully", parseData, res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async removeMenuItem(req: Request, res: Response) {
        try {
            const menu_id = req.body.menu_id;
            const serviceRes: MenuResponseSchema = await MenuService.removeMenuItemService(menu_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const parseData = JSON.parse(updatedData);

            __success("Item removed successfully", parseData, res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async deleteMenuType(req: Request, res: Response) {
        try {
            const serviceRes: MenuResponseSchema = await MenuService.deleteMenuTypeService(req.body?.id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }

            const parseData = JSON.parse(updatedData);
            __success("Delete item successfully", parseData, res, false);
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async updateCustomMenuImage(req: Request, res: Response) {
        try {
            const serviceRes: responseSchema = await MenuService.updateCustomMenuImageService({ ...req?.body, ...req?.file });
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes?.success) {
                const fileRes = file_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.CUSTOM_MENU_IMAGE_PATH}`, { ...req?.file });

                if (fileRes?.success) {
                    if (req?.body?.old_custom_menu_image) {
                        file_delete(`${process.env.IMAGE_PATH}/${process.env.CUSTOM_MENU_IMAGE_PATH}`, { deleteImage: req?.body?.old_custom_menu_image });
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

    // async createStatus(req: Request, res: Response) {
    //     try {
    //         const serviceRes: statusResponseSchema = await StatusService.createStatusService(req?.body);

    //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })

    //         __success("Status created successfully", JSON.parse(updatedData), res, false);
    //     } catch (error) {
    //         __error("something went to wrong", res);
    //     }
    // }

    // async getStatus(req: Request, res: Response) {
    //     try {
    //         const serviceRes: statusResponseSchema = await StatusService.getStatusService(req?.body);

    //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })

    //         __success("All Status", JSON.parse(updatedData), res, false);
    //     } catch (error: any) {
    //         __error("something went to wrong", res);
    //     }
    // }

    // async getStatusById(req: Request, res: Response) {
    //     try {
    //         const id: number = +(req?.params?.id);
    //         const serviceRes: statusResponseSchema = await StatusService.getStatusByIdService(id);
    //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })

    //         __success("Status details", JSON.parse(updatedData), res, false);
    //     } catch (error) {
    //         __error("something went to wrong", res);
    //     }
    // }
}

export default new MenuController;