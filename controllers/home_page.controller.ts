import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import { homeServiceRespose } from "../type/home.type";
import HomePageService from "../services/home_page.service";
import { home_banner_file_move, seller_banner_file_move } from "../_helpers/common.helper";
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { isValidImage } from "../config/nodemailer.config";
import prisma from "../util/prisma_client";

class HomePageController {
    constructor() { }

    //create home page
    async createHomePage(req: Request, res: Response) {
        try {
            const pageServiceRes: homeServiceRespose = await HomePageService.createHomePageService(req?.body);

            if (pageServiceRes?.success) {
                const pageId = pageServiceRes?.data?.id;

                if (req?.body?.diff_lease) {
                    await HomePageService.createHomeDiffLeaseService(req?.body?.diff_lease, pageId);
                }

                // if (req?.body?.popular_brand) {
                //     await HomePageService.createHomePopularBrandService(req?.body?.popular_brand, pageId);
                // }

                if (req?.body?.feature_section) {
                    await HomePageService.createHomeFeatureSectionService(req?.body?.feature_section, pageId);
                }

                if (req?.body?.meta) {
                    for (let meta of req?.body?.meta) {
                        await HomePageService.createHomePageMetaService(meta, pageId);
                    }
                }

                const updatedData = JSON.stringify(pageServiceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                });

                __success("Home Page Created", JSON.parse(updatedData), res, false);

            } else {
                __error("something went to wrong", res);
            }

        } catch (error: any) {
            __error(error, res);
        }
    }

    //update home page
    async updateHomePage(req: Request, res: Response) {
        try {
            const pageServiceRes: homeServiceRespose = await HomePageService.updateHomePageService(req?.body);

            if (pageServiceRes?.success) {
                if (req?.body?.diff_lease) {
                    await HomePageService.updateHomeDiffLeaseService(req?.body?.diff_lease)
                }


                // if (req?.body?.popular_brand) {
                //     await HomePageService.updateHomePopularBrandService(req?.body?.popular_brand);
                // }

                if (req?.body?.feature_section) {
                    await HomePageService.updateHomeFeatureSectionService(req?.body?.feature_section);
                }


                if (req?.body?.meta) {
                    for (let meta of req?.body?.meta) {
                        await HomePageService.updateHomePageMetaService(meta, req?.body?.page_id);
                    }
                }

                const updatedData = JSON.stringify(pageServiceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                });

                __success("Home Page updated", JSON.parse(updatedData), res, false);
                await prisma.adminLog.create({
                    data: {
                        note: `Home Page updated by admin.`,
                        field: "pages",
                        status: "updated"
                    }
                })
            } else {
                __error("something went to wrong", res);
            }

        } catch (error: any) {
            __error(error, res);
        }
    }

    // get home page data
    async getHomePage(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.getHomePageService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Page", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }


    // get home banner list
    async getHomeBannerList(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.getHomeBannerListService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home banner list", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }

    async getHomeBannserListById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: homeServiceRespose = await HomePageService.getHomeBannerListByIdService(id);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home banner details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMultipleHomeBanner(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.deleteMultipleHomeBannerService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Banner is Deleted Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createHomeBanner(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.createHomeBannerService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Banner Created Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateHomeBanner(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.updateHomeBannerService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Banner Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // create or update home banner data
    async updateHomeBannerImage(req: Request, res: Response) {
        try {
            if (!req.files || typeof req.files !== "object") {
                // return res.status(400).json({ error: "No image uploaded" });
                return __error(`No image uploaded`, res);
            }

            const filesObj = req.files as Record<string, Express.Multer.File[]>;

            for (const key in filesObj) {
                const files = filesObj[key];
                for (const file of files) {
                    const isValid = await isValidImage(file.path); // Validate the image file
                    console.log("isValid+++++++++>>>>>>>>", isValid);
                    if (!isValid) {
                        return __error(`Invalid image file: ${file.originalname}`, res);
                    }
                }
            }

            const serviceRes: homeServiceRespose = await HomePageService.updateHomeBannerImageService({ ...req?.body, ...req?.files });
            if (serviceRes?.success) {
                const fileRes = home_banner_file_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.HOME_BANNER_PATH}`, { ...req?.files });

                if ((await fileRes)?.success) {
                    // const deleteFileRes = await HomePageService.deleteHomeBannerImageService({ ...req?.body });
                    // if (deleteFileRes?.success) {
                    //     __success("Product Image Updated", serviceRes?.data, res, false);
                    // }
                    const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                        return typeof value === 'bigint' ? value = value.toString() : value
                    })
                    __success("Update Home Banner", JSON.parse(updatedData), res, false);
                }
            } else {
                __error(serviceRes.error, res);
            }
        } catch (error: any) {
            __error(error, res);
        }
    }

    // best seller banner
    async getSellerBannerList(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.getSellerBannerListService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Best Seller banner list", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }

    async getSellerBannserListById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: homeServiceRespose = await HomePageService.getSellerBannserListByIdService(id);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("best seller banner details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMultipleSellerBanner(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.deleteMultipleSellerBannerService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Best Seller Banner is Deleted Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createSellerBanner(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.createSellerBannerService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Best Seller Banner Created Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateSellerBanner(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.updateSellerBannerService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Banner Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // create or update seller banner data
    // async updateSellerBannerImage(req: Request, res: Response) {
    //     try {
    //         let finalPath = `${process.env.IMAGE_PATH}/${process.env.SELLER_BANNER_PATH}`;

    //         if (!fs.existsSync(finalPath)) {
    //             fs.mkdirSync(finalPath, { recursive: true });
    //         }

    //         // const getCurrentBannerImage = await HomePageService.getCurrentBannerImage(req?.body);

    //         // if ('data' in getCurrentBannerImage && getCurrentBannerImage?.success) {
    //         //     const currentLargeBannerPath = getCurrentBannerImage?.data?.large_image_device;
    //         //     const currentMediumBannerPath = getCurrentBannerImage?.data?.large_image_device;
    //         //     const currentSmallBannerPath = getCurrentBannerImage?.data?.large_image_device;
    //         //     const oldLargeImagePath = `${finalPath}/${currentLargeBannerPath}`;
    //         //     const oldMediumImagePath = `${finalPath}/${currentMediumBannerPath}`;
    //         //     const oldSmallImagePath = `${finalPath}/${currentSmallBannerPath}`;

    //         //     if (fs.existsSync(oldLargeImagePath)) {
    //         //         fs.unlinkSync(oldLargeImagePath);
    //         //     }

    //         //     if (fs.existsSync(oldMediumImagePath)) {
    //         //         fs.unlinkSync(oldMediumImagePath);
    //         //     }

    //         //     if (fs.existsSync(oldSmallImagePath)) {
    //         //         fs.unlinkSync(oldSmallImagePath);
    //         //     }
    //         // }

    //         if (req?.body?.large_image_device) {
    //             const image = `data:image/webp;base64,${req.body.large_image_device}`;
    //             const mimeType = 'image/webp';
    //             const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    //             const buffer = Buffer.from(base64Data, 'base64');
    //             let uniqueFileName = `${uuidv4()}.webp`;
    //             const imagePath = `${finalPath}/${uniqueFileName}`;
    //             fs.writeFileSync(imagePath, buffer);

    //             await HomePageService.updateSellerBannerImageService({ ...req?.body, large_image_device: uniqueFileName, finalPath });
    //         }

    //         if (req?.body?.medium_image_device) {
    //             const image = `data:image/webp;base64,${req.body.medium_image_device}`;
    //             const mimeType = 'image/webp';
    //             const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    //             const buffer = Buffer.from(base64Data, 'base64');
    //             let uniqueFileName = `${uuidv4()}.webp`;
    //             const imagePath = `${finalPath}/${uniqueFileName}`;
    //             fs.writeFileSync(imagePath, buffer);

    //             await HomePageService.updateSellerBannerImageService({ ...req?.body, medium_image_device: uniqueFileName, finalPath });
    //         }

    //         if (req?.body?.small_image_device) {
    //             const image = `data:image/webp;base64,${req.body.small_image_device}`;
    //             const mimeType = 'image/webp';
    //             const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    //             const buffer = Buffer.from(base64Data, 'base64');
    //             let uniqueFileName = `${uuidv4()}.webp`;
    //             const imagePath = `${finalPath}/${uniqueFileName}`;
    //             fs.writeFileSync(imagePath, buffer);

    //             await HomePageService.updateSellerBannerImageService({ ...req?.body, small_image_device: uniqueFileName, finalPath });
    //         }

    //         // const serviceRes: homeServiceRespose = await HomePageService.updateSellerBannerImageService({ ...req?.body, ...req?.files });
    //         // if (serviceRes?.success) {
    //         //     const fileRes = seller_banner_file_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.SELLER_BANNER_PATH}`, { ...req?.files });

    //         //     if ((await fileRes)?.success) {
    //         //         // const deleteFileRes = await HomePageService.deleteHomeBannerImageService({ ...req?.body });
    //         //         // if (deleteFileRes?.success) {
    //         //         //     __success("Product Image Updated", serviceRes?.data, res, false);
    //         //         // }
    //         //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //         //             return typeof value === 'bigint' ? value = value.toString() : value
    //         //         })
    //         return __success("Updated Seller Banner", "", res, false);
    //         // }
    //         // } else {
    //         //    return __error(serviceRes.error, res);
    //         // }
    //     } catch (error: any) {
    //         __error(error, res);
    //     }
    // }

    async updateSellerBannerImage(req: Request, res: Response) {
        try {
            if (!req.files || typeof req.files !== "object") {
                // return res.status(400).json({ error: "No image uploaded" });
                return __error(`No image uploaded`, res);
            }

            const filesObj = req.files as Record<string, Express.Multer.File[]>;

            for (const key in filesObj) {
                const files = filesObj[key];
                for (const file of files) {
                    const isValid = await isValidImage(file.path); // Validate the image file
                    console.log("isValid+++++++++>>>>>>>>", isValid);
                    if (!isValid) {
                        return __error(`Invalid image file: ${file.originalname}`, res);
                    }
                }
            }
            console.log('req?>>>>>>: ', req?.file, req?.files);
            const serviceRes: homeServiceRespose = await HomePageService.updateSellerBannerImageService({ ...req?.body, ...req?.files });
            if (serviceRes?.success) {
                const fileRes = seller_banner_file_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.SELLER_BANNER_PATH}`, { ...req?.files });

                if ((await fileRes)?.success) {
                    // const deleteFileRes = await HomePageService.deleteHomeBannerImageService({ ...req?.body });
                    // if (deleteFileRes?.success) {
                    //     __success("Product Image Updated", serviceRes?.data, res, false);
                    // }
                    const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                        return typeof value === 'bigint' ? value = value.toString() : value
                    })
                    __success("Updated Seller Banner", JSON.parse(updatedData), res, false);
                }
            } else {
                __error(serviceRes.error, res);
            }
        } catch (error: any) {
            __error(error, res);
        }
    }

    // ####################### Client side #################

    // client side home
    async homePage(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.homePageService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Page", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }

    async homePageBanner(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.homePageBannerService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Page Banner", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }

    async homePageBestSellerBanner(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.homePageBestsellerBannerService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Page Banner1", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }

    async homePageCategiryData(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomePageService.homePageCategoryService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Page Banner1", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }

    async homePageCatalogs(req: Request, res: Response) {
        try {
            const serviceRes: any = await HomePageService.homePageCatalogsService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Page catalogs", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }

}

export default new HomePageController;