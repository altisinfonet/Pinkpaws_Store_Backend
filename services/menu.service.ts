import { Prisma, PrismaClient } from "@prisma/client";
import { createStatusSchema } from "../type/status.type";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import fs from "fs";
import path from "path";

class MenuService {
    constructor() { }

    async createCustomMenuService(payload: Prisma.CustomMenuCreateInput) {
        try {
            const res = await prisma.customMenu.create({
                data: payload
            });
            await prisma.adminLog.create({
                data: {
                    note: `Custom menu created by admin. Title: #(${payload.name})`,
                    field: "customMenu",
                    status: "created"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // Create Menu Types Service
    async createMenuTypeService(payload: Prisma.MenuTypeCreateInput) {
        try {
            const res = await prisma.menuType.create({
                data: payload
            });
            await prisma.adminLog.create({
                data: {
                    note: `Menu type created by admin. Title: #(${payload.name})`,
                    field: "menuType",
                    status: "created"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async saveMenuItemService(payload: Prisma.MenusCreateInput) {
        try {
            const res = await prisma.menus.create({
                data: payload
            });
            await prisma.adminLog.create({
                data: {
                    note: `Menu item created by admin. Title: #(${payload.id})`,
                    field: "menus",
                    status: "created"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async menuTypeGetWithItemsService(payload: { code: any[] }) {
        try {
            var resObj: any = <[x: number]>{};
            let results: any = null;

            const prisma1 = prisma.$extends({
                result: {
                    productCategory: {
                        name: {
                            needs: {
                                name: true,
                            },
                            compute(data) {
                                return data?.name.replace('&amp;', '&');
                            }
                        },
                        image: {
                            needs: { image: true },
                            compute(image) {
                                if (image.image != null && image.image != '' && image.image != undefined) {
                                    const localPath = path.join(`${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}`, image.image);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}/${image.image}`
                                } else {
                                    return ``;
                                }
                            },
                        },
                    },
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    const localPath = path.join(`${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}`, src.src);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                } else {
                                    return ``;
                                }
                            },
                        },
                    },
                    pages: {
                        image: {
                            needs: { image: true },
                            compute(data) {
                                if (data.image != null && data.image != '' && data.image != undefined) {
                                    const localPath = path.join(`${process.env.IMAGE_PATH}`, `${process.env.PAGE_IMAGE_PATH}`, data.image);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PAGE_IMAGE_PATH}/${data.image}`
                                } else {
                                    return ``;
                                }
                            }
                        }
                    },
                    customMenu: {
                        image: {
                            needs: { image: true },
                            compute(data) {
                                if (data.image != null && data.image != '' && data.image != undefined) {
                                    const localPath = path.join(`${process.env.IMAGE_PATH}`, `${process.env.CUSTOM_MENU_IMAGE_PATH}`, data.image);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }

                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.CUSTOM_MENU_IMAGE_PATH}/${data.image}`
                                } else {
                                    return ``;
                                }
                            }
                        }
                    },
                    productTermImage: {
                        image: {
                            needs: {
                                image: true,
                                term_id: true,
                            }, compute(data) {
                                // return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                if (data.image != null && data.image != '' && data.image != undefined) {
                                    const localPath = path.join(`uploads/attributes/terms`, data.image);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }

                                    return `${process.env.BASE_PATH}/uploads/attributes/terms/${data.image}`
                                } else {
                                    return ``;
                                }
                            }
                        }
                    }
                },
            })

            if (payload.code.length) {
                if (payload.code[0] === 1) {
                    for (let i = 0; i < payload.code.length; i++) {
                        const res: any = await prisma1.menuType.findUnique({
                            where: {
                                code: payload.code[i]
                            },
                            include: {
                                menus: {
                                    orderBy: {
                                        display_rank: "asc"
                                    }
                                }
                            }
                        });
                        if (res?.id) {
                            if (res?.menus && res.menus.length) {
                                for (let i = 0; i < res.menus.length; i++) {
                                    const model: any = [res.menus[i]['menu_item_type']];
                                    const prismaModel: any = prisma1[model];
                                    let select: any = {
                                        id: true,
                                        image: true
                                    }
                                    if (res.menus[i]['menu_item_type'] == "pages") {
                                        select['title'] = true;
                                        select['slug'] = true;
                                    } else {

                                        // await prisma.productCategory.findMany({
                                        //     where: {
                                        //         id: 3
                                        //     },
                                        //     select: {
                                        //         sub_categories: {
                                        //             orderBy: {
                                        //                 rank: "asc"
                                        //             }
                                        //         }
                                        //     }
                                        // });

                                        select['name'] = true;
                                        if (res.menus[i]['menu_item_type'] == "productCategory") {
                                            select['slug'] = true;
                                            select['products'] = {
                                                take: 4,
                                                select: {
                                                    name: true,
                                                    images: {
                                                        // take: 2,
                                                        // where: {
                                                        //     src: {
                                                        //         notIn: ['']
                                                        //     }
                                                        // },
                                                        select: {
                                                            src: true,
                                                        }
                                                    },
                                                }
                                            }
                                            select['sub_categories'] = {
                                                orderBy: {
                                                    rank: "asc"
                                                },
                                                select: {
                                                    id: true,
                                                    name: true,
                                                    slug: true,
                                                    image: true,
                                                    products: {
                                                        take: 4,
                                                        select: {
                                                            name: true,
                                                            images: {
                                                                // take: 2,
                                                                // where: {
                                                                //     src: {
                                                                //         notIn: ['']
                                                                //     }
                                                                // },
                                                                select: {
                                                                    src: true,
                                                                }
                                                            },
                                                        }
                                                    },
                                                    sub_categories: {
                                                        orderBy: {
                                                            rank: "asc"
                                                        },
                                                        select: {
                                                            id: true,
                                                            name: true,
                                                            slug: true,
                                                            image: true,
                                                            products: {
                                                                take: 4,
                                                                select: {
                                                                    name: true,
                                                                    images: {
                                                                        // take: 2,
                                                                        // where: {
                                                                        //     src: {
                                                                        //         notIn: ['']
                                                                        //     }
                                                                        // },
                                                                        select: {
                                                                            src: true,
                                                                        }
                                                                    },
                                                                }
                                                            },
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                        // select['sub_categories']['select']['sub_categories'] = true

                                    }

                                    // const attributed = await prisma.productCategory.findMany({
                                    //     where: {
                                    //         slug: resForMenuItem['slug']
                                    //     },
                                    //     select: {
                                    //         id: true,
                                    //         name: true,
                                    //         sub_categories: {
                                    //             select: {
                                    //                 id: true,
                                    //                 name: true,
                                    //                 slug: true,
                                    //                 sub_categories: true
                                    //             }
                                    //         }
                                    //     }
                                    // });
                                    // console.log('se: ', select)
                                    let resForMenuItem: any = await prismaModel.findFirst({
                                        where: {
                                            id: res.menus[i]['menu_item_id']
                                        },
                                        select: select
                                    });

                                    if (res.menus[i]['menu_item_type'] == 'productCategory') {
                                        if (resForMenuItem && resForMenuItem?.image === '' && resForMenuItem.products.length > 0) {
                                            const randomProductIndex = Math.floor(Math.random() * resForMenuItem.products.length);
                                            const randomProduct = resForMenuItem.products[randomProductIndex];

                                            if (randomProduct.images.length > 0) {
                                                const randomImageIndex = Math.floor(Math.random() * randomProduct.images.length);
                                                resForMenuItem.image = randomProduct.images[randomImageIndex]?.src;
                                            }

                                        }

                                        if (resForMenuItem && typeof resForMenuItem === 'object') {
                                            delete resForMenuItem.products;
                                        }

                                        if (resForMenuItem && resForMenuItem?.sub_categories?.length > 0) {
                                            resForMenuItem.sub_categories = await this.processCategories(resForMenuItem?.sub_categories);
                                        }
                                    }
                                    // proCat = await prisma1.productCategory.findMany({
                                    //     select: {
                                    //         id: true,
                                    //         name: true,
                                    //         slug: true,
                                    //         image: true,
                                    //         products: {
                                    //             take: 4,
                                    //             select: {
                                    //                 name: true,
                                    //                 images: {
                                    //                     take: 2,
                                    //                     where: {
                                    //                         src: {
                                    //                             notIn: ['']
                                    //                         }
                                    //                     },
                                    //                     select: {
                                    //                         src: true,
                                    //                     }
                                    //                 },
                                    //             }
                                    //         },
                                    //         sub_categories: {
                                    //             select: {
                                    //                 id: true,
                                    //                 name: true,
                                    //                 slug: true,
                                    //                 image: true,
                                    //                 products: {
                                    //                     take: 4,
                                    //                     select: {
                                    //                         name: true,
                                    //                         images: {
                                    //                             take: 2,
                                    //                             where: {
                                    //                                 src: {
                                    //                                     notIn: ['']
                                    //                                 }
                                    //                             },
                                    //                             select: {
                                    //                                 src: true,
                                    //                             }
                                    //                         },
                                    //                     }
                                    //                 },
                                    //             }

                                    //         }
                                    //     }
                                    // });

                                    // if (proCat && proCat?.length) {
                                    //     results = await this.processCategories(proCat);
                                    //     // results = await Promise.all(proCat.map(async (category: any, i: any) => {
                                    //     //     if (category.image == '') {
                                    //     //         let productLength = category.products.length;

                                    //     //         if (productLength) {
                                    //     //             const randomIndex = Math.floor(Math.random() * productLength);

                                    //     //             let product = category.products[randomIndex];

                                    //     //             let productImage = product.images.length;
                                    //     //             const randomProductImageIndex = Math.floor(Math.random() * productImage);
                                    //     //             if (productImage) {
                                    //     //                 category.image = `${product.images[randomProductImageIndex]?.src}`;
                                    //     //             }
                                    //     //         }
                                    //     //     }

                                    //     //     // Recursively process subcategories
                                    //     //     if (category.sub_categories?.length > 0) {
                                    //     //         category.sub_categories = await processCategories(category.sub_categories);
                                    //     //     }

                                    //     //     return category;
                                    //     // }));
                                    // }



                                    // console.log(resForMenuItem);
                                    if (res.menus[i]['menu_item_type'] == 'pages' && resForMenuItem['slug'] == 'home') {
                                        res.menus[i]['menu_item_id'] = resForMenuItem;
                                    } else if (res.menus[i]['menu_item_type'] == 'pages' && resForMenuItem['slug'] != 'home') {

                                        if (resForMenuItem['slug'] == 'best-selling') {
                                            if (resForMenuItem['image'] == '') {
                                                let bestSellingProducts = await prisma1.bestSellingProducts.findMany({
                                                    orderBy: {
                                                        rank: "asc"
                                                    },
                                                    where: {
                                                        product_details: {
                                                            status: {
                                                                title: "Published"
                                                            }
                                                        }
                                                    },
                                                    select: {
                                                        product_details: {
                                                            select: {
                                                                images: {
                                                                    orderBy: {
                                                                        main_image: "desc"
                                                                    },
                                                                    select: {
                                                                        product_id: true,
                                                                        src: true
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                });


                                                if (bestSellingProducts && bestSellingProducts.length > 0) {
                                                    const randomProductIndex = Math.floor(Math.random() * bestSellingProducts.length);
                                                    const randomProduct = bestSellingProducts[randomProductIndex];

                                                    if (randomProduct.product_details && randomProduct.product_details.images.length > 0) {
                                                        // const randomImageIndex = Math.floor(Math.random() * randomProduct.product_details.images.length);
                                                        // resForMenuItem.image = randomProduct.product_details.images[randomImageIndex]?.src;
                                                        resForMenuItem.image = randomProduct.product_details.images[0]?.src;
                                                    }
                                                }
                                            }
                                        }

                                        if (resForMenuItem['slug'] == 'new-arrivals') {
                                            if (resForMenuItem['image'] == '') {
                                                let newArrivalProducts = await prisma1.newArrivalProducts.findMany({
                                                    orderBy: {
                                                        rank: "asc"
                                                    },
                                                    where: {
                                                        product_details: {
                                                            status: {
                                                                title: "Published"
                                                            }
                                                        }
                                                    },
                                                    select: {
                                                        product_details: {
                                                            select: {
                                                                images: {
                                                                    orderBy: {
                                                                        main_image: "desc"
                                                                    },
                                                                    select: {
                                                                        product_id: true,
                                                                        src: true
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                });


                                                if (newArrivalProducts && newArrivalProducts.length > 0) {
                                                    const randomProductIndex = Math.floor(Math.random() * newArrivalProducts.length);
                                                    const randomProduct = newArrivalProducts[randomProductIndex];

                                                    if (randomProduct.product_details && randomProduct.product_details.images.length > 0) {
                                                        // const randomImageIndex = Math.floor(Math.random() * randomProduct.product_details.images.length);
                                                        // resForMenuItem.image = randomProduct.product_details.images[randomImageIndex]?.src;
                                                        resForMenuItem.image = randomProduct.product_details.images[0]?.src;
                                                    }
                                                }
                                            }
                                        }

                                        if (resForMenuItem['slug'] == 'offer') {
                                            if (resForMenuItem['image'] == '') {
                                                let newArrivalProducts = await prisma1.offer.findMany({
                                                    select: {
                                                        product_offer: {
                                                            select: {
                                                                images: {
                                                                    select: {
                                                                        src: true
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                });


                                                if (newArrivalProducts && newArrivalProducts.length > 0) {
                                                    const randomProductIndex = Math.floor(Math.random() * newArrivalProducts.length);
                                                    const randomProduct = newArrivalProducts[randomProductIndex];

                                                    if (randomProduct.product_offer && randomProduct.product_offer.images.length > 0) {
                                                        const randomImageIndex = Math.floor(Math.random() * randomProduct.product_offer.images.length);
                                                        resForMenuItem.image = randomProduct.product_offer.images[randomImageIndex]?.src;
                                                    }
                                                }
                                            }
                                        }

                                        const attribute = await prisma1.productAttribute.findFirst({
                                            where: {
                                                slug: resForMenuItem['slug'],
                                                status_id: 1,
                                            },
                                            select: {
                                                id: true,
                                                name: true,
                                                slug: true,
                                                options: {
                                                    // orderBy: {
                                                    //     term_rank: "asc"
                                                    // },
                                                    where: {
                                                        status_id: 1,
                                                    },
                                                    orderBy: {
                                                        rank: 'asc'
                                                    },
                                                    select: {
                                                        id: true,
                                                        name: true,
                                                        slug: true,
                                                        productTermImage: {
                                                            select: {
                                                                id: true,
                                                                image: true
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        });

                                        if (resForMenuItem['slug'] == 'brand') {

                                            // console.log('ddddddddddddddddddddd...', resForMenuItem);
                                            if (attribute && attribute?.id) {
                                                if (resForMenuItem['image'] == '') {
                                                    // console.log('attL:: ', attribute)
                                                    if (attribute?.options && attribute?.options?.length > 0) {
                                                        const randomAttributeIndex = Math.floor(Math.random() * attribute.options.length);
                                                        if (attribute.options[randomAttributeIndex].productTermImage && attribute.options[randomAttributeIndex].productTermImage?.image)
                                                            resForMenuItem.image = attribute.options[randomAttributeIndex].productTermImage?.image;
                                                    }
                                                }
                                            }
                                        }

                                        const attributeTerm = await prisma1.productAttributeTerm.findFirst({
                                            where: {
                                                slug: resForMenuItem['slug']
                                            },
                                            select: {
                                                id: true
                                            }
                                        })


                                        // console.log('dssssssss: ......> ', resForMenuItem['slug']);
                                        res.menus[i]['menu_item_id'] = resForMenuItem;
                                        res.menus[i]['menu_item_id']['attributes'] = attribute;
                                        if (attributeTerm?.id) {
                                            res.menus[i]['menu_item_id']['attributes_type'] = true;
                                        } else {
                                            res.menus[i]['menu_item_id']['attributes_type'] = false;
                                        }
                                    } else if (res.menus[i]['menu_item_type'] == 'productCategory') {
                                        res.menus[i]['menu_item_id'] = resForMenuItem;
                                    } else if (res.menus[i]['menu_item_type'] == 'customMenu') {
                                        let customData = await prisma1.customMenu.findFirst({
                                            where: {
                                                id: res.menus[i]['menu_item_id']
                                            },
                                            select: {
                                                id: true,
                                                name: true,
                                                // slug: true,
                                                image: true,
                                                link: true
                                            }
                                        });

                                        if (customData?.link) {
                                            const inputString: any = customData?.link;
                                            const regex = /custom:\/\/atr\/([^/]+)/;
                                            const match = inputString.match(regex);

                                            if (match) {
                                                const slug = match[1];
                                                const attributeTerm = await prisma1.productAttribute.findFirst({
                                                    where: {
                                                        slug: `${slug}`,
                                                        status_id: 1,
                                                    },
                                                    select: {
                                                        id: true,
                                                        name: true,
                                                        slug: true,
                                                        options: {
                                                            where: {
                                                                status_id: 1,
                                                            },
                                                            orderBy: {
                                                                rank: 'asc'
                                                            },
                                                            select: {
                                                                id: true,
                                                                name: true,
                                                                slug: true,
                                                                productTermImage: {
                                                                    select: {
                                                                        id: true,
                                                                        image: true
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                });

                                                if (attributeTerm && attributeTerm?.id) {
                                                    if (customData['image'] == '') {
                                                        if (attributeTerm?.options && attributeTerm?.options?.length > 0) {
                                                            const randomAttributeIndex = Math.floor(Math.random() * attributeTerm.options.length);
                                                            if (attributeTerm.options[randomAttributeIndex].productTermImage && attributeTerm.options[randomAttributeIndex].productTermImage?.image)
                                                                customData.image = attributeTerm.options[randomAttributeIndex].productTermImage?.image;
                                                        }
                                                    }
                                                }

                                                // res.menus[i]['menu_item_id'] = attributeTerm;
                                                res.menus[i]['menu_item_id'] = {
                                                    ...customData,
                                                    options: attributeTerm?.options
                                                }

                                                // console.log(slug); // Output: slug
                                            }
                                            else {
                                                res.menus[i]['menu_item_id'] = customData;
                                            }
                                        }
                                        // console.log("cuuuu:: ", customData)
                                    }
                                }
                            }
                            resObj[payload.code[i]] = res;
                        }
                    }
                } else {
                    for (let i = 0; i < payload.code.length; i++) {
                        const res = await prisma.menuType.findUnique({
                            where: {
                                code: payload.code[i]
                            },
                            include: {
                                menus: true
                            }
                        });
                        if (res?.id) {
                            if (res?.menus && res.menus.length) {
                                for (let i = 0; i < res.menus.length; i++) {

                                    const model: any = [res.menus[i]['menu_item_type']];
                                    const prismaModel: any = prisma[model];
                                    let select: any = {
                                        id: true,
                                        image: true,
                                        // slug: true
                                    }
                                    if (res.menus[i]['menu_item_type'] == "pages") {
                                        select['title'] = true;
                                    } else {
                                        select['name'] = true;
                                        select['slug'] = true;
                                    }
                                    const resForMenuItem = await prismaModel.findFirst({
                                        where: {
                                            id: res.menus[i]['menu_item_id']
                                        },
                                        select: select
                                    });
                                    res.menus[i]['menu_item_id'] = resForMenuItem;
                                }
                            }
                            res.menus.sort((a, b) => {
                                const rankA = Number(a.display_rank ?? Infinity);
                                const rankB = Number(b.display_rank ?? Infinity);
                                return rankA - rankB;
                            });

                            resObj[payload.code[i]] = res;
                        }
                    }
                }
            }
            return service_success(resObj);
        } catch (error) {
            return service_error(error);
        }
    }


    async processCategories(categories: any[]): Promise<any[]> {
        return Promise.all(categories.map(async (category) => {
            // If the category image is empty, pick a random image from its products
            if (category.image === '' && category.products.length > 0) {
                const randomProductIndex = Math.floor(Math.random() * category.products.length);
                const randomProduct = category.products[randomProductIndex];

                if (randomProduct.images.length > 0) {
                    const randomImageIndex = Math.floor(Math.random() * randomProduct.images.length);
                    category.image = randomProduct.images[randomImageIndex]?.src;
                }
            }

            if (category.sub_categories?.length > 0) {
                category.sub_categories = await this.processCategories(category.sub_categories);
            }

            delete category.products;

            return category;
        }));
    }

    async updateMenuTypesDisplayRankService(menu_id: number, menu_type_id: number, new_display_rank: number) {
        try {
            let menuList = await prisma.menus.findMany({
                where: {
                    menu_type_id: menu_type_id
                },
                orderBy: {
                    display_rank: "asc"
                },
                select: {
                    id: true,
                    display_rank: true
                }
            });

            const currentItemIndex = menuList.findIndex(item => item?.id === BigInt(menu_id));
            if (currentItemIndex === -1) {
                return service_error("Menu item not found.");
            }

            const [currentItem] = menuList.splice(currentItemIndex, 1);
            const insertIndex = Math.max(0, Math.min(new_display_rank - 1, menuList.length));
            menuList.splice(insertIndex, 0, currentItem);

            const updatedData = menuList.map((item, index) => ({
                id: item.id,
                display_rank: index + 1
            }));

            await prisma.$transaction(
                updatedData.map(item => prisma.menus.update({
                    where: { id: item.id },
                    data: { display_rank: item.display_rank }
                }))
            );
            // await prisma.adminLog.create({
            //     data: {
            //         note: `Custom menu updated by admin. Title: #(${payload.name})`,
            //         field: "customMenu",
            //         status: "updated"
            //     }
            // })
            return service_success(updatedData);
        } catch (error) {
            return service_error(error);
        }
    }


    async getAllMenuTypesService() {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    menuType: {
                        value: {
                            needs: { id: true, code: true },
                            compute(data) {
                                return `${data.id}#${data.code}`
                            },
                        },
                        note: {
                            compute() {
                                return `id#code`
                            }
                        }
                    }
                },
            })
            const res = await prisma1.menuType.findMany({
                select: {
                    value: true,
                    name: true,
                    note: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getCustomMenuItemService(menu_id: number) {
        try {
            const res = await prisma.customMenu.findFirst({
                where: {
                    id: BigInt(menu_id)
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateCustomMenuService(menu_id: string, payload: { link: string, name: string }) {
        try {
            const res = await prisma.customMenu.update({
                where: {
                    id: BigInt(menu_id)
                },
                data: {
                    link: payload?.link,
                    name: payload?.name
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Custom menu updated by admin. Title: #(${payload.name})`,
                    field: "customMenu",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteMenuItemService(payload: { menu_type_id: number, menu_item_id: number, menu_item_type: string }) {
        try {
            const res = await prisma.menus.deleteMany({
                where: {
                    menu_type_id: payload.menu_type_id,
                    menu_item_id: payload.menu_item_id,
                    menu_item_type: payload.menu_item_type
                }
            });
            // await prisma.customMenu.delete({
            //     where: {
            //         id: payload.menu_item_id
            //     }
            // });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async removeMenuItemService(menu_id: number) {
        try {
            const res = await prisma.menus.delete({
                where: {
                    id: menu_id,
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteMenuTypeService(id: any) {
        try {
            if (id) {
                const custom = await prisma.menus.findMany({
                    where: {
                        menu_item_type: "customMenu",
                        menu_type_id: +id
                    },
                    select: {
                        menu_item_id: true
                    }
                });

                if (custom && custom?.length) {
                    custom.map(async (v: any, i: number) => {
                        await prisma.customMenu.delete({
                            where: {
                                id: v?.menu_item_id
                            }
                        })
                    });
                }

                const checkRelationData = await prisma.menus.findMany({
                    where: {
                        menu_type_id: +id
                    }
                });

                if (checkRelationData.length) {
                    await prisma.menus.deleteMany({
                        where: {
                            menu_type_id: +id,
                        }
                    });
                }

                await prisma.menuType.delete({
                    where: {
                        id: +id,
                    }
                });
                return service_success(1);
            } else {
                return service_error("Id is required!");
            }

        } catch (error) {
            return service_error(error);
        }
    }

    async updateCustomMenuImageService(payload: any) {
        try {
            let res = null;

            if (payload?.custom_menu_image != "") {
                res = await prisma.customMenu.update({
                    where: {
                        id: payload?.custom_menu_id
                    },
                    data: {
                        image: `${payload?.filename}`,
                    }
                })
            }
            const get = await prisma.customMenu.findFirst({
                where: {
                    id: payload?.custom_menu_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Custom menu image updated by admin. Title: #(${get?.name})`,
                    field: "customMenu",
                    status: "updated"
                }
            })

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    // async getStatusService(payload: { page: number, rowsPerPage: number }) {
    //     try {
    //         const res = await prisma.status.findMany({
    //             skip: (payload?.page - 1) * payload?.rowsPerPage,
    //             take: payload?.rowsPerPage,
    //         });
    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    // async getStatusByIdService(id: number) {
    //     try {
    //         const res = await prisma.status.findFirst({
    //             where: {
    //                 id: Number(id)
    //             }
    //         });
    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }
}

export default new MenuService;