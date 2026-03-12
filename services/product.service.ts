import { service_error, service_faulty, service_success } from "../_helpers/response.helper";
import { createProductAttributeSchema, createProductAttributeTermSchema, createProductCategorySchema, createProductSchema, createProductTagSchema, productPaginationSchema } from "../type/product.type";
import { convertBigInts, getFilteredProductIds, isNumber, paginateArray, product_category_file_delete, product_downloadable_file_delete, product_file_delete, remove_product_image, saveLogToTextFile } from "../_helpers/common.helper";
import prisma from "../util/prisma_client";
import { getProductTypeId, getStatusId, getStockStatusId } from "../util/common";
import { sendEmail } from "../config/nodemailer.config";
import { sendNotifyMeSMS } from "./SMS/service";
import whatsappService from "../services/whatsapp.service"
import fs from "fs";
import path from "path";
import ExcelJS from 'exceljs';
import { Prisma } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import orderService from "./order.service";
import { endOfDay, startOfDay } from "date-fns";
import { create } from 'xmlbuilder2';
import { convert } from 'html-to-text';
import { esClient } from "../config/elasticsearch.config";
import { indexAllProducts, indexCategoryBrandRanking } from "./elasticsearch/elasticsearch.service";

const logDir = path.join(__dirname, 'logs');

class ProductService {
    constructor() {
    }

    // ################# Product Service #################
    async getProductIdByPinkId(pinkId: number) {
        try {

            const res = await prisma.product.findFirst({
                where: {
                    pink_id: pinkId
                },
                select: {
                    id: true,
                }
            });


            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductCategorIdByPinkId(pink_id: number) {
        try {
            const res = await prisma.productCategory.findFirst({
                where: {
                    pink_id
                },
                select: {
                    id: true,
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductCategoryById(slug: string, categoryIds: any) {
        try {
            const res = await prisma.product.update({
                where: {
                    slug
                },
                data: {
                    categories: {
                        set: categoryIds
                        // connect: categoryIds
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductTagIdByPinkId(pink_id: number) {
        try {
            const res = await prisma.productTags.findFirst({
                where: {
                    pink_id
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


    async updateProductTagById(slug: string, tagIds: any) {
        try {
            const res = await prisma.product.update({
                where: {
                    slug
                },
                data: {
                    tags: {
                        set: tagIds
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductAttributeIdByPinkId(pink_id: number) {
        try {
            const res = await prisma.productAttribute.findFirst({
                where: {
                    pink_id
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

    async updateProductAttributeById(slug: string, attributeIds: any) {
        try {
            const res = await prisma.product.update({
                where: {
                    slug
                },
                data: {
                    attributes: {
                        set: attributeIds
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async addPopularSearch(payload: { searchKey: string, sessionId: string, userId: any }) {
        try {

            let searchCheck = await prisma.popularSearch.findFirst({
                where: {
                    searchterm: payload?.searchKey,
                    ses_id: payload?.sessionId,
                    userid: payload?.userId
                },
                select: {
                    id: true,
                    searchcount: true
                }
            });

            let totalSearch = searchCheck?.searchcount ? searchCheck?.searchcount : 1
            if (searchCheck?.id) {
                totalSearch += 1;
                const res1 = await prisma.popularSearch.update({
                    where: {
                        id: searchCheck.id
                    },
                    data: {
                        searchterm: payload?.searchKey,
                        searchcount: totalSearch,
                        ses_id: payload?.sessionId,
                        userid: (payload?.userId !== undefined && payload?.userId !== null && payload?.userId !== "") ? payload?.userId : 0,
                        reg_date: new Date()
                    }
                });
                console.log("res1::::::::::::", res1);
                return service_success(res1);
            } else {
                const res2 = await prisma.popularSearch.create({
                    data: {
                        searchterm: payload?.searchKey,
                        searchcount: totalSearch,
                        ses_id: payload?.sessionId,
                        userid: (payload?.userId !== undefined && payload?.userId !== null && payload?.userId !== "") ? payload?.userId : 0,
                        reg_date: new Date()
                    }
                });
                // console.log("res2::::::::::::", res2);
                return service_success(res2);
            }

        } catch (error) {
            return service_error(error);
        }
    }

    async createProductService(payload: createProductSchema) {
        // console.log('---> ', payload);
        try {
            // if (payload?.name && payload?.slug && payload?.regular_price && payload?.status_id) {

            // if (payload?.date_on_sale_from || payload?.date_on_sale_from_gmt || payload?.date_on_sale_to || payload?.date_on_sale_to_gmt) {
            //     let dateCheck = payload?.date_on_sale_from ? payload?.date_on_sale_from : payload?.date_on_sale_from_gmt ? payload?.date_on_sale_from_gmt : payload?.date_on_sale_to ? payload?.date_on_sale_to : payload?.date_on_sale_to_gmt;

            //     if (!(dateCheck instanceof Date && !isNaN(dateCheck.getTime()))) {
            //         return service_error("please enter valid data!");
            //     }
            // }



            // const newSlug = (payload?.slug).trim()
            //     .toLowerCase()
            //     .replace(/[\W_]+/g, '-')
            //     .replace(/^-+|-+$/g, '');
            const newSlug = "draft";

            let loop = 1;
            let count = 1;
            let tempSlug = newSlug;
            if (!payload?.name || payload?.name === "" || payload?.name === undefined || payload?.name === null) {
                return service_error("Product name should not be empty.")
            }

            if (payload?.name && payload?.slug) {
                tempSlug = payload?.slug;
            } else {
                do {
                    const slugCheck = await prisma.product.count({
                        where: {
                            slug: tempSlug
                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);
            }

            // product_image: [
            //     {
            //       fieldname: 'product_image',
            //       originalname: 'logo-nakshipar.png',
            //       encoding: '7bit',
            //       mimetype: 'image/png',
            //       destination: 'uploads/temporary/',
            //       filename: 'd1d712c5-f175-45ce-8069-6e823c0a4248-.png',
            //       path: 'uploads\\temporary\\d1d712c5-f175-45ce-8069-6e823c0a4248-.png',
            //       size: 27149
            //     }
            //   ],

            // let getStatus = await prisma.status.findFirst({
            //     where: {
            //         title: "Draft"
            //     },
            //     select: {
            //         id: true,
            //         title: true
            //     }
            // })

            const res = await prisma.product.create({
                data: {
                    // pink_id: 1234,
                    name: payload?.name,
                    slug: tempSlug,
                    description: payload?.description,
                    short_description: payload?.short_description,
                    price: payload?.regular_price ? +(payload?.regular_price) : 0,
                    regular_price: payload?.regular_price ? +(payload?.regular_price) : 0,
                    // status_id: payload?.status_id ? payload?.status_id : +(getStatus!.id.toString()),
                    // permalink: payload?.permalink,
                    sku: payload?.sku ? `${payload?.sku}` : null,
                    sale_price: payload?.sale_price,
                    date_on_sale_from: payload?.date_on_sale_from ? new Date(payload?.date_on_sale_from) : new Date(),
                    date_on_sale_from_gmt: payload?.date_on_sale_from_gmt ? new Date(payload?.date_on_sale_from_gmt) : new Date(),
                    date_on_sale_to: payload?.date_on_sale_to ? new Date(payload?.date_on_sale_to) : new Date(),
                    date_on_sale_to_gmt: payload?.date_on_sale_to_gmt ? new Date(payload?.date_on_sale_to_gmt) : new Date(),
                    // on_sale: payload?.on_sale,
                    virtual: payload?.virtual,
                    downloadable: payload?.downloadable,

                    manage_stock: payload?.manage_stock ? payload?.manage_stock : true,
                    stock_status_id: payload?.stock_status_id,
                    stock_quantity: payload?.stock_quantity,
                    sold_individually: payload?.sold_individually,

                    backorders_allowed: false,
                    backordered: false,
                    backorders: "NO",

                    reviews_allowed: payload?.reviews_allowed,
                    purchase_note: payload?.purchase_note,
                    menu_order: payload?.menu_order,
                    low_stock_threshold: +(payload?.low_stock_threshold),
                    returnable: payload?.returnable,
                    importer_name: payload?.importer_name,
                    country_of_origin: payload?.country_of_origin,
                    hsn_id: payload?.hsn_id,
                    weight: payload?.weight ? `${payload?.weight}` : "",
                    weight_unit: payload?.weight_unit ? `${payload?.weight_unit}` : "",
                    // dimensions: {
                    //     create: {
                    //         length: payload?.length ? payload?.length : "",
                    //         height: payload?.height ? payload?.height : "",
                    //         width: payload?.width ? payload?.width : "",
                    //         dimension_unit: payload?.dimension_unit ? payload?.dimension_unit : ""
                    //     }
                    // },
                    // featured: payload?.featured,
                    // price_html: payload?.price_html,
                    // download_limit: payload?.download_limit,
                    // download_expiry: payload?.download_expiry,
                    // external_url: payload?.external_url,
                    // button_text: payload?.button_text,
                    // tax_status: payload?.tax_status,
                    // tax_class: payload?.tax_class,
                    // purchasable: payload?.purchasable,
                    // total_sales: +(payload?.total_sales),
                    // backordered: payload?.backordered,

                    // weight: payload?.weight,
                    // shipping_required: payload?.shipping_required,
                    // shipping_taxable: payload?.shipping_taxable,

                    // average_rating: payload?.average_rating,
                    // rating_count: payload?.rating_count,

                    categories: {
                        connect: payload?.category_ids
                    },
                    // attributes: {
                    //     connect: payload?.attribute_ids
                    // },
                    tags: {
                        connect: payload?.tag_ids
                    }
                }
            });

            if (res?.id) {
                const productId = res.id;

                // manage dimensions
                if (payload && payload?.dimensions) {
                    let checkProductDimension = await prisma.productDimension.findFirst({
                        where: {
                            product_id: productId
                        }
                    });

                    if (checkProductDimension && checkProductDimension?.id) {
                        await prisma.productDimension.update({
                            where: {
                                product_id: productId
                            },
                            data: {
                                dimension_unit: payload?.dimensions?.dimension_unit ? payload?.dimensions?.dimension_unit : "",
                                height: payload?.dimensions?.height ? payload?.dimensions?.height : "",
                                length: payload?.dimensions?.length ? payload?.dimensions?.length : "",
                                width: payload?.dimensions?.width ? payload?.dimensions?.width : ""
                            }
                        });
                    } else {
                        await prisma.productDimension.create({
                            data: {
                                dimension_unit: payload?.dimensions?.dimension_unit ? payload?.dimensions?.dimension_unit : "",
                                height: payload?.dimensions?.height ? payload?.dimensions?.height : "",
                                length: payload?.dimensions?.length ? payload?.dimensions?.length : "",
                                width: payload?.dimensions?.width ? payload?.dimensions?.width : "",
                                product_id: productId
                            }
                        });
                    }
                }

                // create meta data 
                let isProductIdAvailable = await prisma.metaData.count({
                    where: {
                        table_id: productId,
                        table_name: 'product',
                        key: '_meta_info'
                    }
                });

                if (!isProductIdAvailable) {
                    let metaDetails = {
                        meta_title: payload?.meta_title,
                        meta_description: payload?.meta_description,
                        meta_key: payload?.meta_key
                    }

                    await prisma.metaData.create({
                        data: {
                            table_id: productId,
                            table_name: 'product',
                            key: '_meta_info',
                            value: JSON.stringify(metaDetails)
                        }
                    })
                }

                // //create tags
                // if (payload?.new_tags?.length) {
                //     for (let tag of payload?.new_tags) {
                //         const productTag = await prisma.productTags.create({
                //             data: {
                //                 name: tag.name,
                //                 slug: tag.slug
                //             }
                //         });

                //         const productTagId = productTag.id;

                //         await prisma.product.update({
                //             where: {
                //                 id: productId
                //             },
                //             data: {
                //                 tags: {
                //                     connect: {
                //                         id: productTagId
                //                     }
                //                 }
                //             }
                //         })
                //     }
                // }

                // //create attribute and connect with product
                // if (payload?.new_attributes?.length) {
                //     for (let attribute of payload?.new_attributes) {
                //         const attr = await prisma.productAttribute.create({
                //             data: {
                //                 name: attribute?.name,
                //                 slug: attribute?.slug,
                //                 // type: payload?.type,
                //                 // order_by: payload?.order_by,
                //                 // has_archives: payload?.has_archives
                //                 // position: payload?.position,
                //                 // variation: payload?.variation,
                //                 // visible: payload?.visible
                //             }
                //         });

                //         let productAttribureId = attr.id;

                //         await prisma.product.update({
                //             where: {
                //                 id: productId
                //             },
                //             data: {
                //                 attributes: {
                //                     connect: {
                //                         id: productAttribureId
                //                     }
                //                 }
                //             }
                //         });

                //         for (let team of attribute?.values) {
                //             const tem = await prisma.productAttributeTerm.create({
                //                 data: {
                //                     name: team.name,
                //                     slug: team.slug,
                //                     product_attribute_id: productAttribureId
                //                 }
                //             });

                //             let teamId = tem.id;

                //             await prisma.productToProductTerm.create({
                //                 data: {
                //                     product_id: productId,
                //                     attribute_id: productAttribureId,
                //                     term_id: teamId
                //                 }
                //             })
                //         }
                //     }
                // }

                // // create category and connect with product
                // if (payload?.new_categories?.length) {
                //     for (let category of payload?.new_categories) {
                //         const cat = await prisma.productCategory.create({
                //             data: {
                //                 name: category?.name,
                //                 slug: category?.slug,
                //                 parent: category?.parent_id,
                //                 status_id: 1
                //             }
                //         });

                //         let categoryId = cat.id;

                //         await prisma.product.update({
                //             where: {
                //                 id: productId
                //             },
                //             data: {
                //                 categories: {
                //                     connect: {
                //                         id: categoryId
                //                     }
                //                 }
                //             }
                //         })
                //     }
                // }

                // // connect with product
                // if (payload?.attribute_ids?.length) {
                //     for (let attribute of payload?.attribute_ids) {
                //         let attributeId = {
                //             id: attribute?.id
                //         };
                //         await prisma.product.update({
                //             where: {
                //                 id: productId
                //             },
                //             data: {
                //                 attributes: {
                //                     connect: attributeId
                //                 }
                //             }
                //         })
                //         for (let termId of attribute?.value_ids) {
                //             console.log('productToProductTerm: ', productId, attribute?.id, termId)
                //             await prisma.productToProductTerm.create({
                //                 data: {
                //                     product_id: productId,
                //                     attribute_id: attribute?.id,
                //                     term_id: termId
                //                 }
                //             })
                //         }
                //     }
                // }

                // if (payload?.product_variations?.length) {

                //     let loop = 1;
                //     let tempPink = Math.floor(Math.random() * 100000) + 1;

                //     do {
                //         const pinkIdCheck = await prisma.productVariation.count({
                //             where: {
                //                 pink_id: tempPink
                //             }
                //         });

                //         if (!pinkIdCheck) {
                //             loop = 0;
                //         } else {
                //             tempPink = Math.floor(Math.random() * 100000) + 1;
                //             count++;
                //         }
                //     } while (loop);


                //     for (let variabtion of payload?.product_variations) {
                //         let createVariation = await prisma.productVariation.create({
                //             data: {
                //                 pink_id: tempPink,
                //                 sku: variabtion?.sku,
                //                 downloadable: variabtion?.downloadable,
                //                 virtual: variabtion?.virtual ? variabtion?.virtual : false,
                //                 stock_status_id: variabtion?.stock_status_id,
                //                 manage_stock: variabtion?.manage_stock,
                //                 stock_quantity: variabtion?.stock_quantity,
                //                 backorders_allowed: variabtion?.backorder_allowed,
                //                 weight: variabtion?.weight,
                //                 description: variabtion?.description,
                //                 regular_price: variabtion?.regular_price,
                //                 price: variabtion?.regular_price,
                //                 sale_price: variabtion?.sale_price,
                //                 shipping_class_id: variabtion?.shipping_class_id,
                //                 length: +(variabtion?.length),
                //                 width: +(variabtion?.width),
                //                 height: +(variabtion?.heigth),
                //                 product_id: productId
                //             }
                //         });

                //         let variationId = createVariation?.id;

                //         if (createVariation?.id) {
                //             let createVariationTermRelation = await prisma.productVariationToProductTerm.create({
                //                 data: {
                //                     attribute_variation_id: variabtion?.attribute_id,
                //                     product_variation_id: variationId,
                //                     term_variation_id: variabtion?.attribute_value_id
                //                 }
                //             })
                //         }
                //     }

                // }

                // if (payload?.product_videos?.length) {
                //     for (let video of payload?.product_videos) {
                //         let createVideoData = await prisma.productVideo.create({
                //             data: {
                //                 video_type_id: video?.video_type_id,
                //                 url: video?.video_url,
                //                 product_id: productId
                //             }
                //         })
                //     }
                // }

                // // if(payload?.product_image?.length) {
                // //     await prisma.productImage.create({
                // //         data: {
                // //             name: payload?.product_image?[0]?['filename'],
                // //             src: payload?.product_image[0]['']
                // //         }
                // //     })
                // // }
                await prisma.adminLog.create({
                    data: {
                        note: `Product created by Admin. id: #(${productId})`,
                        field: "product",
                        status: "created"
                    }
                })

                return service_success({ product_id: productId });
            } else {
                return service_error("Server error!");
            }

            // } else {
            //     return service_error("please provide data properly!");
            // }
        } catch (error) {
            return service_error(error);
        }
    }


    async getSlug(title: string) {
        try {
            const newSlug = (title).trim()
                .toLowerCase()
                .replace(/[\W_]+/g, '-')
                .replace(/^-+|-+$/g, '');

            let loop = 1;
            let count = 1;
            let tempSlug = newSlug;

            do {
                const slugCheck = await prisma.product.count({
                    where: {
                        slug: tempSlug
                    }
                });

                if (!slugCheck) {
                    loop = 0;
                } else {
                    tempSlug = `${newSlug}-${count}`;
                    count++;
                }
            } while (loop);
            return service_success(tempSlug);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductImageService(payload: any) {
        // console.log('pay:: ', payload);
        try {
            const displayRank = Number(payload?.rank)
            let res = null;
            if (payload?.product_image?.length) {
                let fileName = payload?.product_image[0]['filename'];
                let splitFileName = fileName.split('.');
                let fileNameWithoutExtension = splitFileName[0];

                res = await prisma.productImage.create({
                    data: {
                        name: fileNameWithoutExtension,
                        // src: `${process.env.PRODUCT_IMAGE_PATH}/${payload?.product_image[0]['filename']}`,
                        src: `${payload?.product_image[0]['filename']}`,
                        main_image: true,
                        product_id: +(payload?.product_id),
                        display_rank: 1,
                    }
                });

                if (res && res?.id) {
                    const get = await prisma.productImage.findMany({
                        where: {
                            AND: [
                                {
                                    product_id: payload?.product_id
                                },
                                {
                                    id: {
                                        notIn: [res?.id]
                                    }
                                }
                            ]
                        },
                    })
                    for (const image of get) {
                        let updateMainImage = await prisma.productImage.update({
                            where: {
                                id: image.id
                            },
                            data: {
                                main_image: false,
                                display_rank: image.display_rank + 1,
                            }
                        })
                    }
                }
                return service_success("Product image updated successfully.")
            }
            let gallery = [];
            // const galleryImages = await prisma.productImage.findMany({
            //     where: {
            //         product_id: +payload.product_id,
            //         main_image: false
            //     },
            //     orderBy: {
            //         display_rank: 'asc'
            //     }
            // });
            // const rankCount = {};
            // let hasDuplicates = false;

            // for (const img of galleryImages) {
            //     if (rankCount[img.display_rank]) {
            //         hasDuplicates = true;
            //         break;
            //     }
            //     rankCount[img.display_rank] = true;
            // }
            // if (hasDuplicates) {
            //     let rank = 2;
            //     for (const img of galleryImages) {
            //         await prisma.productImage.update({
            //             where: { id: img.id },
            //             data: {
            //                 display_rank: rank++
            //             }
            //         });
            //     }
            // }
            if (payload?.product_gallery_image?.length && payload.type === 'add') {
                const gallery = [];

                for (let image of payload?.product_gallery_image) {
                    let fileName = image?.filename;
                    let splitFileName = fileName.split('.');
                    let fileNameWithoutExtension = splitFileName[0];

                    gallery.push({
                        name: fileNameWithoutExtension,
                        src: `${image?.filename}`,
                        product_id: +(payload?.product_id),
                    });
                }

                const highest = await prisma.productImage.findFirst({
                    where: { product_id: payload?.product_id },
                    orderBy: { display_rank: 'desc' },
                    select: { display_rank: true },
                });
                const highestRank = highest?.display_rank || 1;

                await prisma.productImage.updateMany({
                    where: {
                        product_id: payload.product_id,
                        display_rank: { gte: highestRank + 1 }
                    },
                    data: { display_rank: { increment: gallery.length } },
                });
                await prisma.productImage.createMany({
                    data: gallery.map((imageData, index) => ({
                        ...imageData,
                        display_rank: highestRank + 1 + index,
                    })),
                });

                return service_success("Image updated successfully.");
            }
            const existing = await prisma.productImage.findUnique({
                where: {
                    id: payload.image_id,
                },
            });
            if (payload.type === 'update') {
                const currentRank = existing.display_rank;

                const allImages = await prisma.productImage.findMany({
                    where: { product_id: payload.product_id },
                    orderBy: { id: 'asc' } // ensures consistent order for assigning ranks
                });

                const ranks = allImages.map(image => image.display_rank);
                const rankSet = new Set(ranks);

                const hasDuplicateRanks = ranks.length !== rankSet.size;
                const allRanksSame = rankSet.size === 1;

                if ((hasDuplicateRanks || allRanksSame) && allImages.length > 1) {
                    let counter = 1;

                    for (const image of allImages) {
                        await prisma.productImage.update({
                            where: { id: image.id },
                            data: { display_rank: counter++ }
                        });
                    }
                }

                if (displayRank === currentRank) {
                    return service_success(existing)
                }
                if (currentRank < displayRank) {
                    await prisma.productImage.updateMany({
                        where: {
                            product_id: payload.product_id,
                            display_rank: { gt: currentRank, lte: displayRank },
                        },
                        data: { display_rank: { decrement: 1 } },
                    });
                } else {
                    await prisma.productImage.updateMany({
                        where: {
                            product_id: payload.product_id,
                            display_rank: { gte: displayRank, lt: currentRank },
                        },
                        data: { display_rank: { increment: 1 } },
                    });
                }

                const updated = await prisma.productImage.update({
                    where: { id: payload.image_id },
                    data: { display_rank: displayRank },
                    select: {
                        display_rank: true,
                    }
                });
                return service_success("Image ranks updated successfully.");
            }
            if (payload.type === 'remove') {
                const currentRank = existing.display_rank;
                remove_product_image(`${process.env.PRODUCT_IMAGE_PATH}/${payload?.product_id}`, existing?.src);

                await prisma.productImage.delete({
                    where: {
                        id: payload.image_id,
                    },
                });

                await prisma.productImage.updateMany({
                    where: {
                        product_id: payload?.product_id,
                        display_rank: { gt: currentRank }
                    },
                    data: { display_rank: { decrement: 1 } },
                });
                return service_success("Image removed and ranks updated.");
            }
            const get = await prisma.product.findFirst({
                where: {
                    id: payload?.product_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Product image updated by Admin. id: #(${payload?.product_id}) itemCode: #(${get?.itemCode})`,
                    field: "product",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    // async updateProductImageService(payload: any) {
    //     try {
    //         console.log("Received payload:", payload);
    //         let res = null;

    //         if (!payload?.product_image || !payload?.product_image?.filename) {
    //             throw new Error("Invalid file: No filename available.");
    //         }

    //         let fileName = payload.product_image.filename;
    //         let splitFileName = fileName.split('.');
    //         let fileNameWithoutExtension = splitFileName[0];

    //         res = await prisma.productImage.create({
    //             data: {
    //                 name: fileNameWithoutExtension,
    //                 src: fileName,
    //                 main_image: true,
    //                 product_id: +(payload.product_id)
    //             }
    //         });

    //         if (res?.id) {
    //             await prisma.productImage.updateMany({
    //                 where: {
    //                     AND: [
    //                         { product_id: payload.product_id },
    //                         { id: { notIn: [res.id] } }
    //                     ]
    //                 },
    //                 data: { main_image: false }
    //             });
    //         }

    //         return service_success(res);
    //     } catch (error:any) {
    //         console.error("Error in updateProductImageService:", error.message);
    //         return service_error(error);
    //     }
    // }


    async deleteProductImageService(payload: { product_id: number, old_product_image: any, old_product_gallery_images: any }) {
        // console.log('pay:: ', payload);

        try {
            let res = null;
            // product_file_delete(`./uploads/products`, { old_product_image_name: payload?.old_product_image_name, old_product_gallery_image_names: payload?.old_product_gallery_image_names });

            if (payload?.old_product_image && payload?.old_product_image?.length) {
                product_file_delete(`${process.env.PRODUCT_IMAGE_PATH}`, { deleteImage: payload?.old_product_image[0]['name'] });

                res = await prisma.productImage.delete({
                    where: {
                        id: +(payload?.old_product_image[0]['id']),
                    },
                })
            }

            if (payload?.old_product_gallery_images && payload?.old_product_gallery_images?.length) {
                for (let image of payload?.old_product_gallery_images) {
                    // console.log('ooo___> ', `${process.env.PRODUCT_IMAGE_PATH}/${imageName}`);
                    product_file_delete(`${process.env.PRODUCT_IMAGE_PATH}`, { deleteImage: image?.name });

                    res = await prisma.productImage.delete({
                        where: {
                            id: +(image?.id),
                        },
                    })
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }


    async uploadDownloadableFileService(payload: any) {
        // console.log('pay:: ', payload);
        try {
            let res = null;

            if (payload?.downloadable_files?.length) {
                let files = [];

                for (let downloadable_file of payload?.downloadable_files) {
                    let fileName = downloadable_file?.filename;
                    let splitFileName = fileName.split('.');
                    let fileNameWithoutExtension = splitFileName[0];

                    let data = {
                        name: fileNameWithoutExtension,
                        // src: `${process.env.PRODUCT_IMAGE_PATH}/${image?.filename}`,
                        file: `${downloadable_file?.filename}`,
                        product_id: +(payload?.product_id)
                    };
                    files.push(data);
                }

                res = await prisma.productDownload.createMany({
                    data: files
                })
            }

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async deleteUploadDownloadableFileService(payload: { product_id: number, old_downloadable_files: any }) {
        // console.log('pay:: ', payload);

        try {
            let res = null;

            if (payload?.old_downloadable_files && payload?.old_downloadable_files?.length) {
                for (let downloadable_file of payload?.old_downloadable_files) {
                    // console.log('ooo___> ', `${process.env.PRODUCT_IMAGE_PATH}/${imageName}`);
                    product_downloadable_file_delete(`${process.env.PRODUCT_DOWNLOADABLE_PATH}`, { deleteDownloadableFile: downloadable_file?.name });

                    res = await prisma.productDownload.delete({
                        where: {
                            id: +(downloadable_file?.id),
                        },
                    })
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async getProductService(payload: productPaginationSchema) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                            },
                        },
                    }
                },
            })

            let conditions = [];
            // let condition = null;
            let searchWord = '';

            // if (payload?.search) {
            //     var str = (payload?.search).trim();
            //     var sanitizedStr = str.replace(/[&|\\$%@"`*+><!^()]/g, '');
            //     var newStr = sanitizedStr.replace(/\s+/g, ' ').split(" ");
            //     searchWord = newStr.join(' & ');

            //     console.log('ser:: ', searchWord)
            //     conditions.push({
            //         OR: [
            //             {
            //                 name: {
            //                     search: searchWord,
            //                     mode: "insensitive"
            //                 }
            //             },
            //             {
            //                 slug: {
            //                     search: searchWord,
            //                     mode: "insensitive"
            //                 }
            //             },
            //             // {
            //             //     sku: {
            //             //         search: searchWord,
            //             //         mode: "insensitive"
            //             //     }
            //             // },
            //             {
            //                 itemCode: {
            //                     search: searchWord,
            //                     mode: "insensitive"
            //                 }
            //             },
            //             {
            //                 variations: {
            //                     some: {
            //                         // sku: {
            //                         //     search: searchWord,
            //                         //     mode: "insensitive"
            //                         // },
            //                         itemCode: {
            //                             search: searchWord,
            //                             mode: "insensitive"
            //                         }
            //                     }
            //                 }
            //             }
            //         ]
            //     });
            // }

            if (payload?.search) {
                let str = payload.search.trim();
                let sanitizedStr = str.replace(/[&|\\$%@"`*+><!^()]/g, '');
                let newStr = sanitizedStr.replace(/\s+/g, ' ').split(" ");
                searchWord = newStr.join(' & ');

                const orConditions = [];
                // Name search
                orConditions.push({
                    name: {
                        search: searchWord,
                        mode: "insensitive"
                    }
                });

                // Slug search
                orConditions.push({
                    slug: {
                        search: searchWord,
                        mode: "insensitive"
                    }
                });

                // ItemCode search — only if length >= 5
                if (sanitizedStr.length >= 5) {
                    orConditions.push({
                        itemCode: {
                            search: searchWord,
                            mode: "insensitive"
                        }
                    });

                    orConditions.push({
                        variations: {
                            some: {
                                itemCode: {
                                    search: searchWord,
                                    mode: "insensitive"
                                }
                            }
                        }
                    });
                }

                conditions.push({ OR: orConditions });
            }

            if (payload?.stock_id) {
                conditions.push({
                    stock_status_id: payload?.stock_id
                });
            }

            if (payload?.type_id) {
                conditions.push({
                    type_id: payload?.type_id
                });
            }

            if (payload?.status_id) {
                if (payload?.status_id == 1) {
                    conditions.push({
                        status_id: payload?.status_id
                    });
                } else {
                    conditions.push({
                        status_id: {
                            notIn: [1],
                        },
                    });
                }
            }
            if (payload?.category_id) {
                conditions.push({
                    categories: {
                        some: {
                            id: payload?.category_id
                        }
                    }
                });
            }

            if (payload?.attribute_id) {
                conditions.push({
                    OR: [
                        {
                            variations: {
                                some: {
                                    productVariationTerms: {
                                        some: {
                                            term_variation_id: payload?.attribute_id
                                        }
                                    }
                                }
                            }
                        },
                        {
                            productTerms: {
                                some: {
                                    term_id: payload?.attribute_id
                                }
                            }
                        }
                    ]
                },
                );
            }

            const res = await prisma1.product.findMany({
                skip: (payload?.page - 1) * payload?.rowsPerPage,
                take: payload?.rowsPerPage,
                orderBy: {
                    date_created: "desc"
                },
                where: {
                    AND: conditions
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    price: true,
                    stock_quantity: true,
                    regular_price: true,
                    sale_price: true,
                    description: true,
                    short_description: true,
                    weight: true,
                    weight_unit: true,
                    dimensions: {
                        select: {
                            length: true,
                            width: true,
                            dimension_unit: true,
                            height: true,
                            id: true
                        }
                    },
                    batch_available: true,
                    rating_count: true,
                    average_rating: true,
                    price_html: true,
                    sku: true,
                    itemCode: true,
                    type_id: true,
                    date_created: true,
                    date_modified: true,
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    categories: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    attributes: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            options: {
                                select: {
                                    id: true,
                                    name: true,
                                    // slug: true,
                                    // count: true
                                }
                            }
                        }
                    },
                    tags: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    variations: {
                        // where: {
                        //     stock_quantity: {
                        //         gt: 0
                        //     }
                        // },
                        orderBy: {
                            display_rank: 'asc'
                        },
                        select: {
                            id: true,
                            weight: true,
                            weight_unit: true,
                            dimensions: {
                                select: {
                                    dimension_unit: true,
                                    height: true,
                                    id: true,
                                    length: true,
                                    width: true
                                }
                            },
                            stock_quantity: true,
                            stock_status_id: true,
                            description: true,
                            sku: true,
                            itemCode: true,
                            productVariationTerms: {
                                // where:{
                                //     attribute_variation_id:payload?.attribute_id
                                // },
                                select: {
                                    attribute: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true
                                        }
                                    },
                                    term: {
                                        select: {
                                            id: true,
                                            name: true
                                        }
                                    }
                                }
                            },
                            // attributes: {
                            //     select: {
                            //         id: true,
                            //         name: true,
                            //     }
                            // },
                            image: true
                        }
                    },
                    images: {
                        // where: {
                        //     main_image: true
                        // },
                        orderBy: {
                            main_image: "desc"
                        },
                        select: {
                            id: true,
                            src: true,
                            name: true,
                            main_image: true
                        }
                    }
                }
            });

            // let custom = { ...res };
            const result = await Promise.all(res.map(async (r: any, i: any) => {

                let attributes = await Promise.all(r.attributes.map(async (a: any, j: any) => {

                    let options = await prisma1.productToProductTerm.findMany({
                        where: {
                            product_id: r.id,
                            attribute_id: a.id
                        },
                        select: {
                            term: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            }
                        }
                    });

                    let customOptions: { id: bigint; name: string; }[] = [];

                    options.map((op: any) => {
                        customOptions.push({
                            id: op.term.id,
                            name: op.term.name
                        });
                    })

                    a.options = customOptions;
                    return a;
                }));

                r.attributes = attributes;

                if (r?.variations?.length) {
                    r['variation_stock_status'] = true
                    console.log("r['variation_stock_status']", r['variation_stock_status'])
                }

                return r;
            }));

            const totalProducts = await prisma.product.count({
                where: {
                    AND: conditions
                },
            })

            const totalPublishedProducts = await prisma.product.count({
                where: {
                    status_id: BigInt(1),
                    AND: conditions
                },
            })

            const totalDraftProducts = await prisma.product.count({
                where: {
                    status_id: {
                        notIn: [1],
                    },
                    AND: conditions
                },
            })
            const toalPage = Math.floor(totalProducts / (payload?.rowsPerPage || 10))
            return service_success({
                Total: totalProducts,
                TotalPublished: totalPublishedProducts,
                TotalDraft: totalDraftProducts,
                TotalPage: toalPage + 1,
                Products: result
            });

        } catch (error) {
            return service_error(error)
        }
    }

    async getProductByIdService(id: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                            },
                        },
                    },
                    metaData: {
                        value: {
                            needs: {
                                value: true
                            },
                            compute(data) {
                                if (data.value) {
                                    return JSON.parse(data.value);
                                }
                            }
                        },
                    }
                },
            })

            const res = await prisma1.product.findFirst({
                where: {
                    id: Number(id)
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    price: true,
                    sku: true,
                    itemCode: true,
                    sold_individually: true,
                    returnable: true,
                    importer_name: true,
                    country_of_origin: true,
                    manage_stock: true,
                    stock_quantity: true,
                    backordered: true,
                    backorders: true,
                    regular_price: true,
                    sale_price: true,
                    description: true,
                    short_description: true,
                    date_modified: true,
                    weight: true,
                    weight_unit: true,
                    dimensions: {
                        select: {
                            length: true,
                            dimension_unit: true,
                            width: true,
                            height: true,
                            id: true
                        }
                    },
                    batch_available: true,
                    rating_count: true,
                    average_rating: true,
                    price_html: true,
                    type_id: true,
                    download_limit: true,
                    download_expiry: true,
                    downloadable: true,
                    virtual: true,
                    hsn_id: true,
                    downloads: {
                        select: {
                            id: true,
                            name: true,
                        }
                    },
                    product_attribute_items: {
                        select: {
                            id: true,
                            visible: true,
                            variation: true,
                            attribute_id: true,
                            product_id: true,
                        }
                    },
                    bundle_enable: true,
                    bundle: {
                        orderBy: {
                            bundle_size: "desc"
                        },
                        select: {
                            id: true,
                            bundle_size: true,
                            discount_type: true,
                            amount: true,
                            Product: {
                                select: {
                                    id: true,
                                    price: true,
                                    regular_price: true,
                                    sale_price: true,
                                    discount_amount: true
                                }
                            }
                        }
                    }, status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    categories: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    attributes: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            options: {
                                select: {
                                    id: true,
                                    name: true,
                                    // slug: true,
                                    // count: true
                                }
                            }
                        }
                    },
                    tags: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    images: {
                        // orderBy: {
                        //     display_rank: 'asc'
                        // },
                        orderBy: [
                            { main_image: 'desc' },
                            { display_rank: 'asc' }
                        ],
                        select: {
                            id: true,
                            src: true,
                            name: true,
                            main_image: true,
                            display_rank: true,
                        }
                    },
                    product_videos: {
                        select: {
                            id: true,
                            url: true,
                            video_type_id: true,
                            video_type: true,
                            product_id: true
                        }
                    },
                    variations: {
                        orderBy: {
                            display_rank: 'asc'
                        },
                        include: {
                            dimensions: {
                                select: {
                                    length: true,
                                    width: true,
                                    height: true,
                                    id: true,
                                    dimension_unit: true
                                }
                            },
                            productVariationTerms: {
                                select: {
                                    attribute: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true
                                        }
                                    },
                                    term: {
                                        select: {
                                            id: true,
                                            name: true
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            });

            let meta_data = null;

            if (res && res?.id) {
                let attributes = await Promise.all(res!.attributes.map(async (a: any, j: any) => {

                    const filteredItems = res?.product_attribute_items.filter(item => item.attribute_id === a?.id);
                    // console.log("filteredItems ", filteredItems)

                    if (filteredItems && filteredItems?.length) {
                        a.visible = filteredItems[0].visible;
                        a.variation = filteredItems[0].variation;
                    }

                    let options = await prisma.productToProductTerm.findMany({
                        where: {
                            product_id: res!.id,
                            attribute_id: a.id
                        },
                        select: {
                            term: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            }
                        }
                    });

                    let customOptions: { id: bigint; name: string; }[] = [];

                    options.map((op: any) => {
                        customOptions.push({
                            id: op.term.id,
                            name: op.term.name
                        });
                    })

                    a.options = customOptions;
                    return a;
                }));


                res!.attributes = attributes;

                const productMetas = await prisma1.metaData.findFirst({
                    where: {
                        table_id: res?.id,
                        table_name: 'product',
                        key: '_meta_info',
                    },
                    select: {
                        value: true
                    }
                });

                if (productMetas && productMetas?.value) {
                    meta_data = productMetas?.value
                }
            }



            return service_success({ ...res, meta_data });
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductThroughCategoryService(slug: string[]) {
        try {
            const res = await prisma.productCategory.findMany({
                where: {
                    slug: {
                        in: slug
                    }
                },
                // select: {
                //     id: true,
                //     name: true,
                //     slug: true,
                //     date_created: true,
                //     date_created_gmt: true,
                //     price: true,
                //     regular_price: true,
                //     sale_price: true,
                //     description: true,
                //     short_description: true,
                //     weight: true,
                //     rating_count: true,
                //     average_rating: true,
                //     price_html: true
                // },
                select: {
                    products: {
                        select: {
                            id: true
                        }
                    }
                }
            });

            if (res && res.length) {
                let dataArray1: any[] = [];
                let mergedArray: any[] = [];
                res.forEach((item, i) => {
                    if (i == 0) {
                        dataArray1 = item?.products?.length ? item?.products : []
                    }
                    else {
                        mergedArray = dataArray1.concat(item?.products);
                    }
                });

                if (mergedArray.length) {
                    // Function to remove duplicate products based on their IDs
                    const uniqueProducts = mergedArray.reduce((accumulator, current) => {
                        if (current && current?.length) {
                            current.forEach((product: any) => {
                                if (!accumulator.some((item: any) => item.id === product.id)) {
                                    accumulator.push(product);
                                }
                            });
                        }
                        return accumulator;
                    }, []);

                    return service_success(uniqueProducts);
                } else {
                    return service_success([]);
                }


            } else {
                return service_success([]);
            }
        } catch (error) {
            return service_error(error);
        }
    }

    // async getRelatedProductService(payload: { id: any, page: any, rowsPerPage: any }) {
    //     try {
    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 productImage: {
    //                     src: {
    //                         needs: { src: true, product_id: true },
    //                         compute(src) {
    //                             return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
    //                         },
    //                     },
    //                 },
    //                 product: {
    //                     sale_price: {
    //                         needs: { sale_price: true, discount_amount: true },
    //                         compute(item) {
    //                             let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

    //                             if (sale_price < item.discount_amount) {
    //                                 sale_price = item.discount_amount;
    //                             }
    //                             return sale_price <= 0 ? '' : `${sale_price}`;
    //                         }
    //                     }
    //                 },
    //                 productVariation: {
    //                     sale_price: {
    //                         needs: { sale_price: true, discount_amount: true },
    //                         compute(item) {
    //                             let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

    //                             if (sale_price < item.discount_amount) {
    //                                 sale_price = item.discount_amount;
    //                             }
    //                             return sale_price <= 0 ? '' : `${sale_price}`;
    //                         }
    //                     }
    //                 }
    //             },
    //         })

    //         const query = {
    //             skip: (payload?.page - 1) * payload?.rowsPerPage,
    //             take: payload?.rowsPerPage,
    //             where: {
    //                 id: payload?.id,
    //             },
    //             select: {
    //                 attributes: {
    //                     select: {
    //                         name: true,
    //                         productTerms: {
    //                             select: {
    //                                 product: {
    //                                     select: {
    //                                         id: true,
    //                                         name: true,
    //                                         slug: true
    //                                     }
    //                                 },
    //                             },
    //                         },
    //                     },
    //                 },
    //                 categories: true,
    //             },
    //         };

    //         const res: any = await prisma1.product.findMany(query)
    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getRelatedProductService(payload: { id: number; page: number; rowsPerPage: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                // return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;

                                if (!src?.src) return null;

                                const localPath = path.join(
                                    `${process.env.PRODUCT_IMAGE_PATH}`,
                                    src.product_id.toString(),
                                    src.src
                                );

                                if (!fs.existsSync(localPath)) {
                                    return null;
                                }
                                return `${process.env.BASE_PATH}/${localPath}`;
                            },
                        },
                    },
                    product: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price =
                                    item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == ""
                                        ? 0
                                        : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? "" : `${sale_price}`;
                            },
                        },
                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price =
                                    item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == ""
                                        ? 0
                                        : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? "" : `${sale_price}`;
                            },
                        },
                    },
                },
            });

            const categoriesResult = await prisma.product.findUnique({
                where: { id: payload.id },
                select: {
                    categories: {
                        select: {
                            id: true,
                        },
                    },
                },
            });

            const categoriesId = categoriesResult?.categories.map((category) => category.id) || [];

            if (categoriesId.length === 0) {
                return service_success([]);
            }

            const res1 = await prisma1.product.findMany({
                where: {
                    AND: categoriesId.map((categoryId) => ({
                        categories: {
                            some: { id: categoryId },
                        },
                    })),
                    id: {
                        not: payload.id,
                    },
                    stock_quantity: { gt: 0 },
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    price: true,
                    regular_price: true,
                    sale_price: true,
                    stock_quantity: true,
                    discount_amount: true,
                    discount: {
                        select: {
                            id: true,
                            title: true,
                            enable: true,
                            DiscountRange: {
                                select: {
                                    type: true,
                                    value: true
                                }
                            },
                            DiscountRuleLimit: {
                                select: {
                                    valid_from: true,
                                    valid_to: true
                                }
                            }
                        }
                    },
                    rating_count: true,
                    type: {
                        select: {
                            id: true,
                            title: true,
                        },
                    },
                    status: {
                        select: {
                            id: true,
                            title: true,
                        },
                    },
                    images: {
                        select: {
                            name: true,
                            src: true,
                            main_image: true,
                        },
                    },
                    variations: {
                        select: {
                            id: true,
                            price: true,
                            sale_price: true,
                            stock_quantity: true,
                            discount_amount: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                        },
                    },
                },
                skip: (payload.page - 1) * payload.rowsPerPage,
                take: payload.rowsPerPage,
            });

            // const termResult: any = await prisma1.productToProductTerm.findMany({
            //     where: {
            //         product_id: payload.id,
            //         attribute_id: 1,
            //     },
            //     select: {
            //         term_id: true,
            //     },
            // });

            // const termIds = termResult.map((term: { term_id: string }) => term.term_id);
            // // console.log("term.term_id------------<><><>",termIds);


            // if (termIds.length === 0) {
            //     return service_success(res1);
            // }

            // const relatedProducts = await prisma1.productToProductTerm.findMany({
            //     where: {
            //         term_id: {
            //             in: termIds,
            //         },
            //         product: {
            //             id: {
            //                 not: payload.id,
            //             },
            //         },
            //     },
            //     select: {
            //         product_id: true,
            //     },
            //     skip: (payload.page - 1) * payload.rowsPerPage,
            //     take: 3,
            // });

            // const relatedProductIds = relatedProducts.map((relProd) => relProd.product_id);
            // // console.log(".relatedProductIds------------<><><>",relatedProductIds);
            // const res2 = await prisma1.product.findMany({
            //     where: {
            //         id: {
            //             in: relatedProductIds,
            //         },
            //         stock_quantity: { gt: 0 },
            //     },
            //     select: {
            //         id: true,
            //         name: true,
            //         slug: true,
            //         price: true,
            //         regular_price: true,
            //         sale_price: true,
            //         stock_quantity: true,
            //         discount_amount: true,
            //         rating_count: true,
            //         type: {
            //             select: {
            //                 id: true,
            //                 title: true,
            //             },
            //         },
            //         status: {
            //             select: {
            //                 id: true,
            //                 title: true,
            //             },
            //         },
            //         images: {
            //             select: {
            //                 name: true,
            //                 src: true,
            //                 main_image: true,
            //             },
            //         },
            //         variations: {
            //             select: {
            //                 id: true,
            //                 price: true,
            //                 sale_price: true,
            //                 stock_quantity: true,
            //                 discount_amount: true,
            //             },
            //         },
            //     },
            // });

            return service_success([...res1]);
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductBySlugService(slug: string) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    const localPath = path.join(`${process.env.PRODUCT_IMAGE_PATH}`, `${src.product_id}`, src.src);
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
                    product: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }

                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    metaData: {
                        value: {
                            needs: {
                                value: true
                            },
                            compute(data) {
                                if (data.value) {
                                    return JSON.parse(data.value);
                                }
                            }
                        },
                    }
                },
            })

            // const res = await prisma1.product.findFirst({
            //     where: {
            //         slug,
            //         status_id: 1,
            //         productTerms: {
            //             some: {
            //                 attribute: {
            //                     slug: "brand"
            //                 },
            //                 term: {
            //                     status_id: 1
            //                 }
            //             }
            //         }
            //     },
            //     select: {
            //         id: true,
            //         name: true,
            //         slug: true,
            //         price: true,
            //         sku: true,
            //         itemCode: true,
            //         stock_quantity: true,
            //         regular_price: true,
            //         sale_price: true,
            //         discount_amount: true,
            //         discount: {
            //             select: {
            //                 id: true,
            //                 title: true,
            //                 enable: true,
            //                 DiscountRange: {
            //                     select: {
            //                         type: true,
            //                         value: true
            //                     }
            //                 },
            //                 DiscountRuleLimit: {
            //                     select: {
            //                         valid_from: true,
            //                         valid_to: true
            //                     }
            //                 }
            //             }
            //         },
            //         description: true,
            //         short_description: true,
            //         weight: true,
            //         rating_count: true,
            //         average_rating: true,
            //         country_of_origin: true,
            //         importer_name: true,
            //         price_html: true,
            //         sold_individually: true,
            //         type: {
            //             select: {
            //                 id: true,
            //                 title: true
            //             }
            //         },
            //         bundle_enable: true,
            //         bundle: {
            //             orderBy: {
            //                 bundle_size: "desc"
            //             },
            //             select: {
            //                 id: true,
            //                 bundle_size: true,
            //                 discount_type: true,
            //                 amount: true,
            //                 Product: {
            //                     select: {
            //                         id: true,
            //                         price: true,
            //                         regular_price: true,
            //                         sale_price: true,
            //                         discount_amount: true
            //                     }
            //                 }
            //             }
            //         },
            //         variations: {
            //             orderBy: {
            //                 display_rank: 'asc'
            //             },
            //             select: {
            //                 id: true,
            //                 sku: true,
            //                 itemCode: true,
            //                 price: true,
            //                 regular_price: true,
            //                 sale_price: true,
            //                 discount_amount: true,
            //                 discount: {
            //                     select: {
            //                         id: true,
            //                         title: true,
            //                         enable: true,
            //                         DiscountRange: {
            //                             select: {
            //                                 type: true,
            //                                 value: true
            //                             }
            //                         },
            //                         DiscountRuleLimit: {
            //                             select: {
            //                                 valid_from: true,
            //                                 valid_to: true
            //                             }
            //                         }
            //                     }
            //                 },
            //                 price_html: true,
            //                 stock_quantity: true,
            //                 display_rank: true,
            //                 attributes: {
            //                     select: {
            //                         id: true,
            //                         name: true,
            //                         slug: true,
            //                         // options: {
            //                         //     select: {
            //                         //         id: true,
            //                         //         name: true
            //                         //     }
            //                         // }
            //                     }
            //                 }
            //             }
            //         },
            //         status: {
            //             select: {
            //                 id: true,
            //                 title: true
            //             }
            //         },
            //         categories: {
            //             select: {
            //                 id: true,
            //                 name: true,
            //                 slug: true,
            //                 // products: {
            //                 //     select: {
            //                 //         id: true,
            //                 //         name: true,
            //                 //         slug: true,
            //                 //         price: true,
            //                 //         short_description: true,
            //                 //         images: {
            //                 //             select: {
            //                 //                 id: true,
            //                 //                 name: true,
            //                 //                 src: true
            //                 //             }
            //                 //         },
            //                 //         rating_count: true,
            //                 //         stock_quantity: true
            //                 //     }
            //                 // }
            //             }
            //         },
            //         attributes: {
            //             select: {
            //                 id: true,
            //                 name: true,
            //                 slug: true,
            //                 options: {
            //                     select: {
            //                         id: true,
            //                         name: true,
            //                         slug: true,
            //                         // count: true
            //                     }
            //                 }
            //             }
            //         },
            //         // tags: {
            //         //     select: {
            //         //         id: true,
            //         //         name: true,
            //         //         slug: true
            //         //     }
            //         // },
            //         images: {
            //             // orderBy: {
            //             //     display_rank: "asc"
            //             // },
            //             orderBy: [
            //                 { main_image: 'desc' },   // main_image = true first
            //                 { display_rank: 'asc' }   // then by display_rank ascending
            //             ],
            //             select: {
            //                 id: true,
            //                 name: true,
            //                 src: true,
            //                 display_rank: true,
            //                 main_image: true
            //             }
            //         },
            //         userReview: {
            //             where: {
            //                 review_status: "ACTIVATED"
            //             },
            //             select: {
            //                 anonymous: true,
            //                 description: true,
            //                 item_rating: true,
            //                 review_status: true,
            //                 user: {
            //                     select: {
            //                         id: true,
            //                         first_name: true,
            //                         last_name: true
            //                     }
            //                 }
            //             }
            //         }
            //     }
            // });
            const res = await prisma1.product.findFirst({
                where: {
                    slug,
                    status_id: 1,
                    OR: [
                        {
                            productTerms: {
                                none: {
                                    attribute: {
                                        slug: "brand"
                                    }
                                }
                            }
                        },
                        {
                            productTerms: {
                                some: {
                                    attribute: {
                                        slug: "brand"
                                    },
                                    term: {
                                        status_id: 1
                                    }
                                }
                            }
                        }
                    ]
                    // productTerms: {
                    //     some: {
                    //         attribute: {
                    //             slug: "brand"
                    //         },
                    //         term: {
                    //             status_id: 1
                    //         }
                    //     }
                    // }
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    price: true,
                    sku: true,
                    itemCode: true,
                    stock_quantity: true,
                    regular_price: true,
                    sale_price: true,
                    discount_amount: true,
                    discount: {
                        select: {
                            id: true,
                            title: true,
                            enable: true,
                            DiscountRange: {
                                select: {
                                    type: true,
                                    value: true
                                }
                            },
                            DiscountRuleLimit: {
                                select: {
                                    valid_from: true,
                                    valid_to: true
                                }
                            }
                        }
                    },
                    description: true,
                    short_description: true,
                    weight: true,
                    rating_count: true,
                    average_rating: true,
                    country_of_origin: true,
                    importer_name: true,
                    price_html: true,
                    sold_individually: true,
                    type: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    bundle_enable: true,
                    bundle: {
                        orderBy: {
                            bundle_size: "desc"
                        },
                        select: {
                            id: true,
                            bundle_size: true,
                            discount_type: true,
                            amount: true,
                            Product: {
                                select: {
                                    id: true,
                                    price: true,
                                    regular_price: true,
                                    sale_price: true,
                                    discount_amount: true
                                }
                            }
                        }
                    },
                    variations: {
                        orderBy: {
                            display_rank: 'asc'
                        },
                        select: {
                            id: true,
                            sku: true,
                            itemCode: true,
                            price: true,
                            regular_price: true,
                            sale_price: true,
                            discount_amount: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                            price_html: true,
                            stock_quantity: true,
                            display_rank: true,
                            attributes: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    // options: {
                                    //     select: {
                                    //         id: true,
                                    //         name: true
                                    //     }
                                    // }
                                }
                            }
                        }
                    },
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    categories: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            // products: {
                            //     select: {
                            //         id: true,
                            //         name: true,
                            //         slug: true,
                            //         price: true,
                            //         short_description: true,
                            //         images: {
                            //             select: {
                            //                 id: true,
                            //                 name: true,
                            //                 src: true
                            //             }
                            //         },
                            //         rating_count: true,
                            //         stock_quantity: true
                            //     }
                            // }
                        }
                    },
                    attributes: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            options: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    // count: true
                                }
                            }
                        }
                    },
                    // tags: {
                    //     select: {
                    //         id: true,
                    //         name: true,
                    //         slug: true
                    //     }
                    // },
                    images: {
                        // orderBy: {
                        //     display_rank: "asc"
                        // },
                        orderBy: [
                            { main_image: 'desc' },   // main_image = true first
                            { display_rank: 'asc' }   // then by display_rank ascending
                        ],
                        select: {
                            id: true,
                            name: true,
                            src: true,
                            display_rank: true,
                            main_image: true
                        }
                    },
                    userReview: {
                        where: {
                            review_status: "ACTIVATED"
                        },
                        select: {
                            anonymous: true,
                            description: true,
                            item_rating: true,
                            review_status: true,
                            user: {
                                select: {
                                    id: true,
                                    first_name: true,
                                    last_name: true
                                }
                            }
                        }
                    }
                }
            });

            let buy_get_qtys = await orderService.fetchBuyGetQtysList();

            if (res && buy_get_qtys?.length) {
                const now = new Date();
                (res as any).buyXGetY = null;

                for (const offer of buy_get_qtys) {
                    const found = offer.inList.some((id: bigint | number | string) =>
                        id.toString() === res.id.toString()
                    );

                    if (found) {
                        const validFrom = offer?.valid_from ? startOfDay(new Date(offer.valid_from)) : startOfDay(new Date());
                        const validTo = offer?.valid_to ? endOfDay(new Date(offer.valid_to)) : endOfDay(new Date("9999-12-31T00:00:00Z"));
                        if (validFrom) validFrom.setHours(0, 0, 0, 0);

                        const isWithinDateRange =
                            (!validFrom || now >= validFrom) && (!validTo || now <= validTo);

                        if (isWithinDateRange) {
                            (res as any).buyXGetY = {
                                buy_q: offer.buy_qty,
                                get_q: offer.get_qty,
                                title: offer.title || "Buy X Get Y",
                                enable: offer.enable,
                                valid_from: validFrom,
                                valid_to: validTo,
                            };
                        }
                        break;
                    }
                }
            } else if (res) {
                (res as any).buyXGetY = null;
            }


            let variation_low_price = 0;


            if (res && res?.variations) {
                if (res?.type?.title == "Simple Product") {
                    res.variations = []
                }
                if (res?.bundle_enable === false) {
                    res.bundle = []
                }
                else {
                    // convert string price to float price
                    const modPrice = res?.variations.map(item => ({
                        ...item,
                        price: parseFloat(item.price ? item.price : "0"),
                        // sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
                        sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : `${item.discount_amount}` : "0")
                    }));

                    modPrice.sort((a: any, b: any) => {
                        let aa: number;
                        let bb: number;
                        if (a?.sale_price) {
                            aa = a?.sale_price
                        } else {
                            aa = a?.price
                        };

                        if (b?.sale_price) {
                            bb = b?.sale_price
                        } else {
                            bb = b?.price
                        };
                        return aa - bb;
                    })

                    if (modPrice && modPrice?.length) {
                        const productsWithNonZeroPrice = modPrice.filter(modPrice => modPrice.price !== 0);
                        if (productsWithNonZeroPrice && productsWithNonZeroPrice?.length) {
                            res.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
                            res.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";
                        }
                    }
                    // console.log('modPrice: ', modPrice)
                }
            }

            if (res && res.bundle && res.bundle.length) {
                for (const bundles of res.bundle) {
                    if (bundles?.discount_type && bundles?.amount) {
                        if (bundles?.discount_type === "parsentage") {
                            const discount = bundles?.amount
                            const price = bundles?.Product?.price
                            const discount_amount = (price - (price * discount) / 100).toFixed(2)
                            bundles.Product.sale_price = discount_amount
                            bundles.Product.discount_amount = new Decimal(discount_amount)
                        } else {
                            const discount = bundles?.amount
                            const price = bundles?.Product?.price
                            const discount_amount = ((price) - (discount)).toFixed(2)
                            bundles.Product.sale_price = discount_amount
                            bundles.Product.discount_amount = new Decimal(discount_amount)
                        }
                    }
                }
            }

            // modify attributes
            if (res && res?.attributes) {
                let attributes = await Promise.all(res!.attributes.map(async (a: any, j: any) => {

                    let options = await prisma.productToProductTerm.findMany({
                        where: {
                            product_id: res!.id,
                            attribute_id: a.id
                        },
                        select: {
                            term: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            }
                        }
                    });

                    let customOptions: { id: bigint; name: string; slug: string }[] = [];

                    options.map((op: any) => {
                        customOptions.push({
                            id: op.term.id,
                            name: op.term.name,
                            slug: op.term.slug
                        });
                    })

                    a.options = customOptions;
                    return a;
                }));

                res!.attributes = attributes;
            }


            // modify variation
            if (res && res?.variations) {
                let allVaraition = await Promise.all(res!.variations.map(async (v: any) => {
                    if (variation_low_price == 0 || variation_low_price > +(v?.price)) {
                        variation_low_price = +(v?.price);
                    }

                    let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

                        let options = await prisma.productVariationToProductTerm.findMany({
                            where: {
                                product_variation_id: v!.id,
                                attribute_variation_id: a.id
                            },
                            select: {
                                term: {
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true
                                    }
                                }
                            }
                        });

                        let customOptions: { id: bigint; name: string; slug: string }[] = [];

                        options.map((op: any) => {
                            customOptions.push({
                                id: op.term.id,
                                name: op.term.name,
                                slug: op.term.slug
                            });
                        })

                        // console.log('variationOption:: ', customOptions)
                        // a.options = customOptions;
                        if (customOptions && customOptions.length) {
                            // a.option = customOptions && customOptions[0] && customOptions[0]['name'];
                            a.option = customOptions[0]['name'];
                        } else {
                            a.option = ""
                        }
                        return a;
                    }));

                    v!.attributes = attributes;
                    // console.log(v);
                    return v;
                }));

                res!.variations = allVaraition;
            }

            if (res) {
                if (res?.variations && res?.variations?.length) {
                    res.price_html = `Price Starting From &#8377;${variation_low_price}`
                } else {
                    res!.price_html = null;
                }
            }
            // console.log("variation_low_price: ", variation_low_price)
            let meta_data = null;
            let specificRating = {
                one: 0,
                two: 0,
                three: 0,
                four: 0,
                five: 0
            };

            let total_ratings = 0;
            let total_reviews = 0;

            if (res && res?.id) {
                const productMetas = await prisma1.metaData.findFirst({
                    where: {
                        table_id: res?.id,
                        table_name: 'product',
                        key: '_meta_info',
                    },
                    select: {
                        value: true
                    }
                });

                if (productMetas && productMetas?.value) {
                    meta_data = productMetas?.value
                }


                // rating calculation
                let rating = 0;

                let getProductRatingData = await prisma.userReview.findMany({
                    where: {
                        product_id: res?.id,
                        review_status: "ACTIVATED"
                    },
                    select: {
                        item_rating: true,
                        description: true
                    }
                });

                if (getProductRatingData.length) {
                    let ratingCul = 0;

                    for (let rating of getProductRatingData) {
                        total_ratings++;
                        if (rating?.description != "") {
                            total_reviews++;
                        }

                        let currentRating = Math.floor(+rating?.item_rating);

                        if (currentRating == 1) {
                            specificRating.one = specificRating.one + 1
                        } else if (currentRating == 2) {
                            specificRating.two = specificRating.two + 1
                        } else if (currentRating == 3) {
                            specificRating.three = specificRating.three + 1
                        } else if (currentRating == 4) {
                            specificRating.four = specificRating.four + 1
                        } else if (currentRating == 5) {
                            specificRating.five = specificRating.five + 1
                        }

                        ratingCul += +rating?.item_rating;
                    }

                    rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

                    res.rating_count = +(rating).toFixed(1);
                }
            }

            return service_success({ ...res, meta_data, specificRating, total_ratings, total_reviews });
        } catch (error) {
            return service_error(error);
        }
    }


    async getProductVariationByIdService(id: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productVariationImage: {
                        src: {
                            needs: { src: true },
                            compute(src) {
                                return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`
                            },
                        },
                    }
                },
            })

            const res = await prisma1.productVariation.findMany({
                where: {
                    product_id: Number(id)
                },
                select: {
                    id: true,
                    price: true,
                    stock_quantity: true,
                    regular_price: true,
                    sale_price: true,
                    description: true,
                    weight: true,
                    weight_unit: true,
                    dimensions: {
                        select: {
                            dimension_unit: true,
                            length: true,
                            height: true,
                            width: true,
                            id: true
                        }
                    },
                    rating_count: true,
                    average_rating: true,
                    price_html: true,
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    attributes: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            // options: {
                            //     select: {
                            //         id: true,
                            //         name: true,
                            //         // slug: true,
                            //         // count: true
                            //     }
                            // }
                        }
                    },
                    image: {
                        select: {
                            id: true,
                            src: true,
                            name: true
                        }
                    }
                }
            });

            let allVaraition = await Promise.all(res.map(async (v: any) => {
                let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

                    let options = await prisma.productVariationToProductTerm.findMany({
                        where: {
                            product_variation_id: v!.id,
                            attribute_variation_id: a.id
                        },
                        select: {
                            term: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            }
                        }
                    });

                    let customOptions: { id: bigint; name: string; }[] = [];

                    options.map((op: any) => {
                        customOptions.push({
                            id: op.term.id,
                            name: op.term.name
                        });
                    })

                    // a.options = customOptions;
                    a.option = customOptions && customOptions[0] && customOptions[0]['name'];
                    return a;
                }));

                v!.attributes = attributes;
                // console.log(v);
                return v;
            }));

            // v!.attributes = attributes;
            // console.log('---> ', allVaraition);

            return service_success(allVaraition);
        } catch (error) {
            return service_error(error);
        }
    }

    // async getProductStocknByBranchService(item_code: string) {
    //     try {
    //         const product = await prisma.product.findFirst({
    //             where: {
    //                 itemCode: item_code
    //             }
    //         });
    //         if (!product) {
    //             return service_error("Product not found");
    //         }
    //         const productStocks = await prisma.productStocks.findMany({
    //             where: {
    //                 itemCode: item_code
    //             }
    //         });
    //         const site_code = await prisma.storeLocation.findMany({})
    //         const result = await Promise.all(
    //             productStocks.map(async (stock) => {
    //                 const branch = await prisma.storeLocation.findFirst({
    //                     where: {
    //                         site_code: stock.site_code
    //                     }
    //                 });

    //                 return {
    //                     id: stock.id,
    //                     product_name: product.name,
    //                     itemCode: stock.itemCode,
    //                     stock_qty: stock.closing_stock_qty,
    //                     branch_name: branch?.title,
    //                     site_code: stock.site_code,
    //                     lastmodifiedon: stock.lastmodifiedon,
    //                     min_expiry_date: stock.min_expiry_date,
    //                     max_expiry_date: stock.max_expiry_date
    //                 };
    //             })
    //         );
    //         return service_success(result);

    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getProductStocknByBranchService(item_code: string) {
        try {
            const product = await prisma.product.findFirst({
                where: {
                    itemCode: item_code
                }
            });
            const variation = await prisma.productVariation.findFirst({
                where: {
                    itemCode: item_code
                }
            });

            if (!product && !variation) {
                return service_error("Product not found");
            }

            const branches = await prisma.storeLocation.findMany();
            const result = await Promise.all(
                branches.map(async (branch) => {
                    if (branch.site_code === null) {
                        return {
                            id: null,
                            product_name: product?.name,
                            itemCode: item_code,
                            stock_qty: 0,
                            branch_name: branch.title,
                            site_code: null,
                            lastmodifiedon: null,
                            min_expiry_date: null,
                            max_expiry_date: null
                        };
                    }

                    const stock = await prisma.productStocks.findFirst({
                        where: {
                            item_code: item_code,
                            site_code: branch.site_code,
                        }
                    });
                    return {
                        id: stock?.id ?? null,
                        product_name: product?.name,
                        itemCode: item_code,
                        stock_qty: stock?.closing_stock_qty ?? 0,
                        branch_name: branch.title,
                        site_code: branch.site_code,
                        lastmodifiedon: stock?.lastmodifiedon ?? null,
                        min_expiry_date: stock?.min_expiry_date ?? null,
                        max_expiry_date: stock?.max_expiry_date ?? null
                    };
                })
            );

            return service_success(result);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductStocknByBranchService(payload: any) {
        try {
            const item_code: string = payload.item_code
            const site_code: number = payload.site_code
            const closing_stock_qty: number = payload.closing_stock_qty
            const existsProducts = await prisma.product.findFirst({
                where: {
                    itemCode: item_code
                },
            })
            const existsVariation = await prisma.productVariation.findFirst({
                where: {
                    itemCode: item_code
                },
            })
            if (existsProducts || existsVariation) {
                const stock = await prisma.productStocks.findFirst({
                    where: {
                        item_code: item_code,
                        site_code: site_code,
                    },
                })
                let result: any = ''
                if (stock !== null) {
                    result = await prisma.productStocks.update({
                        where: {
                            id: stock?.id
                        },
                        data: {
                            closing_stock_qty: closing_stock_qty,
                            lastmodifiedon: new Date(),
                        }
                    });
                }
                else {
                    result = await prisma.productStocks.create({
                        data: {
                            item_code: item_code,
                            site_code: site_code,
                            closing_stock_qty: closing_stock_qty,
                            lastmodifiedon: new Date(),
                            genesys_stock_update_paylaod: "Updated By Admin"
                        }
                    });
                }
            }
            const Stock = await prisma.productStocks.aggregate({
                where: {
                    item_code: item_code
                },
                _sum: {
                    closing_stock_qty: true
                }
            });
            const totalStock = Stock?._sum?.closing_stock_qty ?? 0
            let getStockStatusIdForProductOutOfStock = await prisma.productStockStatus.findFirst({
                where: {
                    title: 'Out of stock'
                }
            });
            let getStockStatusIdForProductInStock = await prisma.productStockStatus.findFirst({
                where: {
                    title: 'In stock'
                }
            });
            if (existsProducts) {
                const updateProductStock = await prisma.product.update({
                    where: {
                        itemCode: item_code
                    },
                    data: {
                        stock_status_id: totalStock > 0 ? getStockStatusIdForProductInStock?.id : getStockStatusIdForProductOutOfStock?.id,
                        stock_quantity: totalStock
                    }
                })
            }
            else if (existsVariation) {
                const updatevariationStock = await prisma.productVariation.update({
                    where: {
                        itemCode: item_code
                    },
                    data: {
                        stock_status_id: totalStock > 0 ? getStockStatusIdForProductInStock?.id : getStockStatusIdForProductOutOfStock?.id,
                        stock_quantity: totalStock
                    }
                })
            }
            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }

    // async updateProductStockStatusService() {
    //     try {
    //         const products = await prisma.product.findMany({
    //             select: {
    //                 id: true,
    //                 price: true,
    //                 discount_amount: true,
    //                 stock_quantity: true,
    //                 stock_status_id: true,
    //                 type_id: true,
    //                 variations: {
    //                     select: {
    //                         id: true,
    //                         price: true,
    //                         stock_quantity: true,
    //                         discount_amount: true,
    //                     }
    //                 }
    //             }
    //         });

    //         const getStockStatusIdForProductOutOfStock = await prisma.productStockStatus.findFirst({
    //             where: { title: 'Out of stock' }
    //         });

    //         const getStockStatusIdForProductInStock = await prisma.productStockStatus.findFirst({
    //             where: { title: 'In stock' }
    //         });

    //         let updatedCount = 0;

    //         for (const product of products) {
    //             const hasVariations = product.variations && product.variations.length > 0 && product?.type_id === BigInt(2);

    //             let newStockStatusId: bigint;
    //             if (hasVariations) {
    //                 const effectivePrices = product.variations
    //                     .map(v => {
    //                         const basePrice = v.price != null ? Number(v.price) : null;
    //                         const discount = v.discount_amount != null ? Number(v.discount_amount) : null;

    //                         if (discount && !isNaN(discount) && discount > 0) {
    //                             return discount;
    //                         }

    //                         return basePrice;
    //                     })
    //                     .filter((p): p is number => typeof p === "number" && !isNaN(p));

    //                 const min_price = effectivePrices.length ? Math.min(...effectivePrices) : null;
    //                 const max_price = effectivePrices.length ? Math.max(...effectivePrices) : null;

    //                 const totalStockQuantity = product.variations.reduce((sum, variation) => sum + (variation.stock_quantity || 0), 0);
    //                 await prisma.product.update({
    //                     where: { id: product.id },
    //                     data: {
    //                         total_stock_quantity: totalStockQuantity,
    //                         min_price: min_price,
    //                         max_price: max_price,
    //                     }
    //                 });
    //                 const hasStock = product.variations.some(v => v.stock_quantity > 0);
    //                 newStockStatusId = hasStock
    //                     ? getStockStatusIdForProductInStock.id
    //                     : getStockStatusIdForProductOutOfStock.id;
    //             }
    //             else {
    //                 const min_price = Math.min(Number(product?.price), Number(product?.discount_amount))
    //                 const max_price = Math.max(Number(product?.price), Number(product?.discount_amount))

    //                 await prisma.product.update({
    //                     where: { id: product.id },
    //                     data: {
    //                         total_stock_quantity: product.stock_quantity,
    //                         min_price: min_price,
    //                         max_price: max_price
    //                     }
    //                 });
    //                 const stockQty = product.stock_quantity || 0;
    //                 newStockStatusId = stockQty > 0
    //                     ? getStockStatusIdForProductInStock.id
    //                     : getStockStatusIdForProductOutOfStock.id;
    //             }

    //             if (product.stock_status_id !== newStockStatusId) {
    //                 await prisma.product.update({
    //                     where: { id: product.id },
    //                     data: { stock_status_id: newStockStatusId }
    //                 });
    //                 updatedCount++;
    //             }
    //         }

    //         return service_success({ message: `${updatedCount} products updated.` });
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }


    async updateProductStockStatusService(product_id?: bigint) {
        try {
            let products: any[] = [];
            if (product_id) {
                const product = await prisma.product.findUnique({
                    where: { id: product_id },
                    select: {
                        id: true,
                        price: true,
                        discount_amount: true,
                        stock_quantity: true,
                        stock_status_id: true,
                        type_id: true,
                        min_price: true,
                        max_price: true,
                        total_stock_quantity: true,
                        variations: {
                            select: {
                                id: true,
                                price: true,
                                stock_quantity: true,
                                discount_amount: true,
                            },
                        },
                    },
                });

                if (!product) {
                    return service_error("Product not found");
                }
                products = [product];
            } else {
                products = await prisma.product.findMany({
                    select: {
                        id: true,
                        price: true,
                        discount_amount: true,
                        stock_quantity: true,
                        stock_status_id: true,
                        type_id: true,
                        min_price: true,
                        max_price: true,
                        total_stock_quantity: true,

                        variations: {
                            select: {
                                id: true,
                                price: true,
                                stock_quantity: true,
                                discount_amount: true
                            }
                        }
                    }
                });
            }

            const outOfStock = await prisma.productStockStatus.findFirst({
                where: { title: "Out of stock" }
            });

            const inStock = await prisma.productStockStatus.findFirst({
                where: { title: "In stock" }
            });

            let priceUpdatedCount = 0;
            let statusUpdatedCount = 0;

            // Helper to normalize decimals
            const normalize = (val: any): number | null => {
                if (val === null || val === undefined) return null;
                const n = Number(val);
                return isNaN(n) ? null : Number(n.toFixed(2));
            };

            for (const product of products) {
                const hasVariations =
                    product.variations?.length > 0 &&
                    product.type_id === BigInt(2);

                let newMinPrice: number | null = null;
                let newMaxPrice: number | null = null;
                let newTotalQty = 0;

                // ============================================
                //  VARIATION PRODUCTS
                // ============================================
                if (hasVariations) {
                    const effectivePrices = product.variations
                        .map(v => {
                            const base = v.price != null ? normalize(v.price) : null;
                            const discount = v.discount_amount != null ? normalize(v.discount_amount) : null;

                            if (discount && discount > 0) return discount;
                            return base;
                        })
                        .filter((p): p is number => typeof p === "number" && !isNaN(p));

                    newMinPrice = effectivePrices.length ? Math.min(...effectivePrices) : null;
                    newMaxPrice = effectivePrices.length ? Math.max(...effectivePrices) : null;

                    newTotalQty = product.variations.reduce(
                        (s, v) => s + (v.stock_quantity || 0), 0
                    );
                }

                // ============================================
                //  SIMPLE PRODUCT
                // ============================================
                else {
                    const price = normalize(product.price);
                    const discount = normalize(product.discount_amount);

                    if (discount && discount > 0) {
                        // discount available → use it
                        newMinPrice = Math.min(price ?? discount, discount);
                        newMaxPrice = Math.max(discount, discount);
                    } else {
                        // NO discount → use regular price only
                        newMinPrice = price;
                        newMaxPrice = price;
                    }

                    newTotalQty = product.stock_quantity || 0;
                }

                // ============================================
                //  DETERMINE NEW STOCK STATUS
                // ============================================
                const hasStock = hasVariations
                    ? product.variations.some(v => (v.stock_quantity || 0) > 0)
                    : newTotalQty > 0;

                const newStockStatusId = hasStock ? inStock.id : outOfStock.id;

                // ============================================
                //  COMPARISON NORMALIZED (FIXES repeated updates)
                // ============================================
                const oldMin = normalize(product.min_price);
                const oldMax = normalize(product.max_price);

                const newMin = normalize(newMinPrice);
                const newMax = normalize(newMaxPrice);

                const shouldUpdatePrice =
                    newMin !== oldMin ||
                    newMax !== oldMax ||
                    newTotalQty !== product.total_stock_quantity;

                const shouldUpdateStatus =
                    product.stock_status_id !== newStockStatusId;

                // NOTHING CHANGED → SKIP WRITE
                if (!shouldUpdatePrice && !shouldUpdateStatus) continue;

                // ============================================
                //  APPLY UPDATE
                // ============================================
                await prisma.product.update({
                    where: { id: product.id },
                    data: {
                        ...(shouldUpdatePrice && {
                            min_price: newMin,
                            max_price: newMax,
                            total_stock_quantity: newTotalQty
                        }),
                        ...(shouldUpdateStatus && {
                            stock_status_id: newStockStatusId
                        })
                    }
                });

                if (shouldUpdatePrice) priceUpdatedCount++;
                if (shouldUpdateStatus) statusUpdatedCount++;
            }

            return service_success({
                priceUpdates: priceUpdatedCount,
                statusUpdates: statusUpdatedCount,
                totalUpdated: priceUpdatedCount + statusUpdatedCount
            });

        } catch (error) {
            return service_error(error);
        }
    }

    async trackInventoryService2() {
        try {
            const dataSize = 100;
            let allProducts = [];
            let skip = 0;
            let hasMoreData = true;
            while (hasMoreData) {
                const productInventory = await prisma.product.findMany({
                    // where: { status_id: 1 },
                    orderBy: {
                        sku: "asc"
                    },
                    where: {
                        itemCode: {
                            not: null
                        },
                        type_id: 1
                    },
                    skip: skip,
                    take: dataSize,
                    select: {
                        sku: true,
                        itemCode: true,
                        hsn: {
                            select: {
                                hsn_no: true
                            }
                        },
                        stock_quantity: true,
                        stock_status_id: true,
                        type_id: true,
                        variations: {
                            select: {
                                sku: true,
                                itemCode: true,
                                stock_quantity: true,
                                stock_status_id: true,
                                type_id: true,
                                product: {
                                    select: {
                                        hsn: {
                                            select: {
                                                hsn_no: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                });
                const variationInventory = await prisma.productVariation.findMany({
                    orderBy: {
                        sku: "asc"
                    },
                    where: {
                        itemCode: {
                            not: null
                        }
                    },
                    skip: skip,
                    take: dataSize,
                    select: {
                        sku: true,
                        itemCode: true,
                        stock_quantity: true,
                        stock_status_id: true,
                        type_id: true,
                        product: {
                            select: {
                                hsn: {
                                    select: {
                                        hsn_no: true
                                    }
                                }
                            }
                        }
                    }
                });

                if (productInventory.length === 0 && variationInventory.length === 0) {
                    hasMoreData = false;
                }

                const branches = await prisma.storeLocation.findMany();
                const branchStocksForProducts = await Promise.all(
                    productInventory.map(async (item) => {
                        if (!item.itemCode) return null;

                        const branchStockPromises = branches.map(async (branch) => {
                            const stock = await prisma.productStocks.findFirst({
                                where: {
                                    item_code: item.itemCode,
                                    site_code: branch.site_code,
                                }
                            });
                            return {
                                site_code: branch.site_code,
                                branch_name: branch.title,
                                closing_stock: stock?.closing_stock_qty ?? 0
                            };
                        });

                        const stocks = await Promise.all(branchStockPromises);

                        return {
                            itemCode: item.itemCode,
                            sku: item.sku,
                            hsn_no: item.hsn?.hsn_no || "null",
                            variations: item.variations,
                            type_id: item.type_id,
                            stocks
                        };
                    })
                );
                const branchStocksForVariations = await Promise.all(
                    variationInventory.map(async (item) => {
                        if (!item.itemCode) return null;

                        const branchStockPromises = branches.map(async (branch) => {
                            const stock = await prisma.productStocks.findFirst({
                                where: {
                                    item_code: item.itemCode,
                                    site_code: branch.site_code,
                                }
                            });
                            return {
                                site_code: branch.site_code,
                                branch_name: branch.title,
                                closing_stock: stock?.closing_stock_qty ?? 0
                            };
                        });

                        const stocks = await Promise.all(branchStockPromises);

                        return {
                            itemCode: item.itemCode,
                            sku: item.sku,
                            hsn_no: item.product?.hsn?.hsn_no || "null", // Variation hsn_no
                            type_id: item.type_id || 2,
                            stocks
                        };
                    })
                );

                allProducts = [...allProducts, ...branchStocksForProducts.filter(Boolean), ...branchStocksForVariations.filter(Boolean)]; skip += dataSize;
            }

            const excelData = allProducts.map((item) => {
                const totalStock = item.stocks.reduce((sum, stock) => sum + stock.closing_stock, 0);

                const rowData = {
                    sku: item.sku || '',
                    icode: item.itemCode || '',
                    hsn: item.hsn_no,
                    totalStock: totalStock,
                    inStock: item.stocks.some(stock => stock.closing_stock > 0) ? 'Yes' : 'No',
                    outOfStock: item.stocks.every(stock => stock.closing_stock === 0) ? 'Yes' : 'No',
                    simpleProduct: item.type_id == 1 ? 'Yes' : 'No',
                    variableProduct: item?.type_id == 2 ? 'Yes' : 'No',
                };

                item.stocks.forEach(stock => {
                    rowData[`${stock.branch_name} - ${stock.site_code}`] = stock.closing_stock;
                });
                // console.log("rowData---->>>", rowData);

                return rowData;
            });

            return service_success(convertBigInts(excelData));

        } catch (error) {
            return service_error(error);
        }
    }

    async trackInventoryService3() {
        try {
            const dataSize = 100;
            let allProducts = [];
            let skip = 0;
            let hasMoreData = true;
            const seenItemCodes = new Set();

            while (hasMoreData) {
                const productInventory = await prisma.product.findMany({
                    orderBy: {
                        sku: "asc"
                    },
                    where: {
                        itemCode: {
                            not: null
                        },
                        type_id: 1
                    },
                    skip: skip,
                    take: dataSize,
                    select: {
                        sku: true,
                        itemCode: true,
                        name: true,
                        price: true,
                        hsn: {
                            select: {
                                hsn_no: true
                            }
                        },
                        status_id: true,
                        stock_quantity: true,
                        stock_status_id: true,
                        type_id: true,
                        variations: {
                            select: {
                                sku: true,
                                itemCode: true,
                                stock_quantity: true,
                                stock_status_id: true,
                                type_id: true,
                                product: {
                                    select: {
                                        hsn: {
                                            select: {
                                                hsn_no: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                });
                const variationInventory = await prisma.productVariation.findMany({
                    orderBy: {
                        sku: "asc"
                    },
                    where: {
                        itemCode: {
                            not: null
                        }
                    },
                    skip: skip,
                    take: dataSize,
                    select: {
                        sku: true,
                        itemCode: true,
                        stock_quantity: true,
                        stock_status_id: true,
                        type_id: true,
                        price: true,
                        product: {
                            select: {
                                name: true,
                                status_id: true,
                                hsn: {
                                    select: {
                                        hsn_no: true
                                    }
                                }
                            }
                        }
                    }
                });

                if (productInventory.length === 0 && variationInventory.length === 0) {
                    hasMoreData = false;
                }

                const branches = await prisma.storeLocation.findMany();

                const branchStocksForProducts = await Promise.all(
                    productInventory.map(async (item) => {
                        if (!item.itemCode || seenItemCodes.has(item.itemCode)) return null; // Skip if already seen

                        seenItemCodes.add(item.itemCode); // Mark as seen

                        const branchStockPromises = branches.map(async (branch) => {
                            const stock = await prisma.productStocks.findFirst({
                                where: {
                                    item_code: item.itemCode,
                                    site_code: branch.site_code,
                                }
                            });
                            return {
                                site_code: branch.site_code,
                                branch_name: branch.title,
                                closing_stock: stock?.closing_stock_qty ?? 0
                            };
                        });

                        const stocks = await Promise.all(branchStockPromises);

                        return {
                            itemCode: item.itemCode,
                            sku: item.sku,
                            name: item?.name || "",
                            status: item?.status_id,
                            hsn_no: item.hsn?.hsn_no || "null",
                            price: item?.price,
                            stock_quantity: item?.stock_quantity,
                            variations: item.variations,
                            type_id: item.type_id,
                            stocks
                        };
                    })
                );

                const branchStocksForVariations = await Promise.all(
                    variationInventory.map(async (item) => {
                        if (!item.itemCode || seenItemCodes.has(item.itemCode)) return null; // Skip if already seen

                        seenItemCodes.add(item.itemCode); // Mark as seen

                        const branchStockPromises = branches.map(async (branch) => {
                            const stock = await prisma.productStocks.findFirst({
                                where: {
                                    item_code: item.itemCode,
                                    site_code: branch.site_code,
                                }
                            });
                            return {
                                site_code: branch.site_code,
                                branch_name: branch.title,
                                closing_stock: stock?.closing_stock_qty ?? 0
                            };
                        });

                        const stocks = await Promise.all(branchStockPromises);

                        return {
                            itemCode: item.itemCode,
                            sku: item.sku,
                            name: item.product?.name || "",
                            status: item.product?.status_id,
                            price: item?.price,
                            hsn_no: item.product?.hsn?.hsn_no || "null", // Variation hsn_no
                            stock_quantity: item?.stock_quantity,
                            type_id: item.type_id || 2,
                            stocks
                        };
                    })
                );

                // Add only unique items to the allProducts array
                allProducts = [
                    ...allProducts,
                    ...branchStocksForProducts.filter(Boolean),
                    ...branchStocksForVariations.filter(Boolean)
                ];

                skip += dataSize;
            }

            const excelData = allProducts.map((item) => {
                const totalStock = item.stocks.reduce((sum, stock) => sum + stock.closing_stock, 0);

                const rowData = {
                    sku: item.sku || '',
                    name: item?.name,
                    icode: item.itemCode || '',
                    price: item?.price,
                    hsn: item.hsn_no,
                    status: item?.status == 1 ? "Published" : "Draft",
                    totalStock: item?.stock_quantity,
                    inStock: item.stock_quantity > 0 ? 'Yes' : 'No',
                    outOfStock: item.stock_quantity === 0 ? 'Yes' : 'No',
                    simpleProduct: item.type_id == 1 ? 'Yes' : 'No',
                    variableProduct: item?.type_id == 2 ? 'Yes' : 'No',
                };

                item.stocks.forEach(stock => {
                    rowData[`${stock.branch_name} - ${stock.site_code}`] = stock.closing_stock;
                });

                return rowData;
            });

            return service_success(convertBigInts(excelData));

        }
        catch (error) {
            return service_error(error);
        }
    }

    async trackInventoryService4() {
        try {
            const dataSize = 100;
            let allProducts = [];
            let skip = 0;
            let hasMoreData = true;
            const seenItemCodes = new Set();

            while (hasMoreData) {
                const productInventory = await prisma.product.findMany({
                    orderBy: {
                        sku: "asc"
                    },
                    where: {
                        itemCode: {
                            not: null
                        },
                        name: "",
                        type_id: 1
                    },
                    skip: skip,
                    take: dataSize,
                    select: {
                        sku: true,
                        itemCode: true,
                        name: true,
                        price: true,
                        hsn: {
                            select: {
                                hsn_no: true
                            }
                        },
                        status_id: true,
                        stock_quantity: true,
                        stock_status_id: true,
                        type_id: true,
                        variations: {
                            select: {
                                sku: true,
                                itemCode: true,
                                stock_quantity: true,
                                stock_status_id: true,
                                type_id: true,
                                product: {
                                    select: {
                                        hsn: {
                                            select: {
                                                hsn_no: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                });
                const variationInventory = await prisma.productVariation.findMany({
                    orderBy: {
                        sku: "asc"
                    },
                    where: {
                        itemCode: {
                            not: null
                        },
                        product: {
                            name: ""
                        }
                    },
                    skip: skip,
                    take: dataSize,
                    select: {
                        sku: true,
                        itemCode: true,
                        stock_quantity: true,
                        stock_status_id: true,
                        type_id: true,
                        price: true,
                        product: {
                            select: {
                                name: true,
                                status_id: true,
                                hsn: {
                                    select: {
                                        hsn_no: true
                                    }
                                }
                            }
                        }
                    }
                });

                if (productInventory.length === 0 && variationInventory.length === 0) {
                    hasMoreData = false;
                }

                const branches = await prisma.storeLocation.findMany();

                const branchStocksForProducts = await Promise.all(
                    productInventory.map(async (item) => {
                        if (!item.itemCode || seenItemCodes.has(item.itemCode)) return null; // Skip if already seen

                        seenItemCodes.add(item.itemCode); // Mark as seen

                        const branchStockPromises = branches.map(async (branch) => {
                            const stock = await prisma.productStocks.findFirst({
                                where: {
                                    item_code: item.itemCode,
                                    site_code: branch.site_code,
                                }
                            });
                            return {
                                site_code: branch.site_code,
                                branch_name: branch.title,
                                closing_stock: stock?.closing_stock_qty ?? 0
                            };
                        });

                        const stocks = await Promise.all(branchStockPromises);

                        return {
                            itemCode: item.itemCode,
                            sku: item.sku,
                            name: item?.name || "",
                            status: item?.status_id,
                            hsn_no: item.hsn?.hsn_no || "null",
                            price: item?.price,
                            stock_quantity: item?.stock_quantity,
                            variations: item.variations,
                            type_id: item.type_id,
                            stocks
                        };
                    })
                );

                const branchStocksForVariations = await Promise.all(
                    variationInventory.map(async (item) => {
                        if (!item.itemCode || seenItemCodes.has(item.itemCode)) return null; // Skip if already seen

                        seenItemCodes.add(item.itemCode); // Mark as seen

                        const branchStockPromises = branches.map(async (branch) => {
                            const stock = await prisma.productStocks.findFirst({
                                where: {
                                    item_code: item.itemCode,
                                    site_code: branch.site_code,
                                }
                            });
                            return {
                                site_code: branch.site_code,
                                branch_name: branch.title,
                                closing_stock: stock?.closing_stock_qty ?? 0
                            };
                        });

                        const stocks = await Promise.all(branchStockPromises);

                        return {
                            itemCode: item.itemCode,
                            sku: item.sku,
                            name: item.product?.name || "",
                            status: item.product?.status_id,
                            price: item?.price,
                            hsn_no: item.product?.hsn?.hsn_no || "null", // Variation hsn_no
                            stock_quantity: item?.stock_quantity,
                            type_id: item.type_id || 2,
                            stocks
                        };
                    })
                );

                // Add only unique items to the allProducts array
                allProducts = [
                    ...allProducts,
                    ...branchStocksForProducts.filter(Boolean),
                    ...branchStocksForVariations.filter(Boolean)
                ];

                skip += dataSize;
            }

            const excelData = allProducts.map((item) => {
                const totalStock = item.stocks.reduce((sum, stock) => sum + stock.closing_stock, 0);

                const rowData = {
                    sku: item.sku || '',
                    name: item?.name,
                    icode: item.itemCode || '',
                    price: item?.price,
                    hsn: item.hsn_no,
                    status: item?.status == 1 ? "Published" : "Draft",
                    totalStock: item?.stock_quantity,
                    inStock: item.stock_quantity > 0 ? 'Yes' : 'No',
                    outOfStock: item.stock_quantity === 0 ? 'Yes' : 'No',
                    simpleProduct: item.type_id == 1 ? 'Yes' : 'No',
                    variableProduct: item?.type_id == 2 ? 'Yes' : 'No',
                };

                item.stocks.forEach(stock => {
                    rowData[`${stock.branch_name} - ${stock.site_code}`] = stock.closing_stock;
                });

                return rowData;
            });
            if (!excelData || excelData.length === 0) {
                return service_error("No data found.");
            }
            return service_success(convertBigInts(excelData));

        }
        catch (error) {
            return service_error(error);
        }
    }
    async updateProductService(payload: any) {
        // console.log('---> ', payload);
        // const slug = (payload?.slug).trim()
        //     .toLowerCase()
        //     .replace(/[\W_]+/g, '-')
        //     .replace(/^-+|-+$/g, '');



        // product_image: [
        //     {
        //       fieldname: 'product_image',
        //       originalname: 'logo-nakshipar.png',
        //       encoding: '7bit',
        //       mimetype: 'image/png',
        //       destination: 'uploads/temporary/',
        //       filename: 'd1d712c5-f175-45ce-8069-6e823c0a4248-.png',
        //       path: 'uploads\\temporary\\d1d712c5-f175-45ce-8069-6e823c0a4248-.png',
        //       size: 27149
        //     }
        //   ],

        try {
            const productId = payload?.product_id;
            const product = await prisma.product.findUnique({
                where: {
                    id: productId
                }
            })

            if (!product) {
                return service_error("Product not found.")
            }

            if (payload?.product_id) {
                let res: any = null;
                let draftStatusData = await getStatusId('Draft');
                let draftStatusId = draftStatusData?.id;

                let getProductTypeData = await getProductTypeId('Simple Product');
                let productTypeId = getProductTypeData?.id;

                if (!payload?.product_details?.name || payload?.product_details?.name === "" || payload?.product_details?.name === undefined || payload?.product_details?.name === null) {
                    return service_error("Product name should not be empty.")
                }
                let isValidVariationPrice = true;

                if (payload?.product_details?.itemCode) {
                    const existsProductItemCode = await prisma.product.findFirst({
                        where: {
                            itemCode: payload.product_details.itemCode,
                            NOT: {
                                id: payload?.product_id, // exclude current product
                            },
                        },
                    });
                    const existsVariationItemCode = await prisma.productVariation.findFirst({
                        where: {
                            itemCode: payload.product_details.itemCode,
                            NOT: {
                                product_id: payload?.product_id, // exclude current product
                            },
                        },
                    });

                    if (existsProductItemCode || existsVariationItemCode) {
                        return service_error("ItemCode already exists!");
                    }
                }
                // const currentProduct = await prisma.product.findUnique({
                //     where: { id: productId },
                //     select: { stock_quantity: true }
                // });

                // const newStockQuantity = payload?.product_details?.stock_quantity;
                // const hasStockQuantityChanged = currentProduct?.stock_quantity !== newStockQuantity;

                // await this.updateNotifyMe(hasStockQuantityChanged, productId, payload.product_details.name, null)

                // update product details
                if (payload?.product_details) {

                    let productPrice = false;
                    if (payload?.product_details?.type_id) {
                        let typeId = +payload?.product_details?.type_id;
                        let productTyId = Number(productTypeId);
                        if (productTyId == typeId) {
                            productPrice = true
                        }
                    }


                    const newSlug = (payload?.product_details?.slug).trim()
                        .toLowerCase()
                        .replace(/[\W_]+/g, '-')
                        .replace(/^-+|-+$/g, '');

                    let loop = 1;
                    let count = 1;
                    let tempSlug = newSlug;

                    do {
                        const slugCheck = await prisma.product.count({
                            where: {
                                id: {
                                    notIn: [productId]
                                },
                                slug: tempSlug
                            }
                        });

                        if (!slugCheck) {
                            loop = 0;
                        } else {
                            tempSlug = `${newSlug}-${count}`;
                            count++;
                        }
                    } while (loop);

                    res = await prisma.product.update({
                        where: {
                            id: productId
                        },
                        data: {
                            // pink_id: payload?.id,
                            name: payload?.product_details?.name,
                            slug: tempSlug,
                            description: payload?.product_details?.description,
                            short_description: payload?.product_details?.short_description,
                            price: +(payload?.product_details?.regular_price),
                            regular_price: +(payload?.product_details?.regular_price),
                            status_id: +(payload?.product_details?.regular_price) > 0 ? +(payload?.product_details?.status_id) : productPrice ? draftStatusId : +(payload?.product_details?.status_id),
                            permalink: payload?.product_details?.permalink,
                            sku: payload?.product_details?.sku ? payload?.product_details?.sku : null,
                            sale_price: payload?.product_details?.sale_price,
                            date_on_sale_from: payload?.product_details?.date_on_sale_from ? new Date(payload?.product_details?.date_on_sale_from) : new Date(),
                            date_on_sale_from_gmt: payload?.product_details?.date_on_sale_from_gmt ? new Date(payload?.product_details?.date_on_sale_from_gmt) : new Date(),
                            date_on_sale_to: payload?.product_details?.date_on_sale_to ? new Date(payload?.product_details?.date_on_sale_to) : new Date(),
                            date_on_sale_to_gmt: payload?.product_details?.date_on_sale_to_gmt ? new Date(payload?.product_details?.date_on_sale_to_gmt) : new Date(),
                            // on_sale: payload?.on_sale,
                            virtual: payload?.product_details?.virtual,
                            downloadable: payload?.product_details?.downloadable,
                            download_limit: payload?.product_details?.download_limit,
                            download_expiry: payload?.product_details?.download_expiry,

                            batch_available: payload.product_details?.batch_available,
                            manage_stock: payload?.product_details?.manage_stock,
                            stock_status_id: payload?.product_details?.stock_status_id,
                            // stock_quantity: payload?.product_details?.stock_quantity,
                            sold_individually: payload?.product_details?.sold_individually,

                            backorders_allowed: payload?.product_details?.backorders_allowed,
                            backordered: payload?.product_details?.backordered,
                            backorders: (((payload?.product_details?.backorder_allowed ? payload?.product_details?.backorder_allowed : false) === false) && ((payload?.product_details?.backordered ? payload?.product_details?.backordered : false) === false)) ? "NO" : "YES",

                            type_id: payload?.product_details?.type_id,
                            hsn_id: payload?.product_details?.hsn_id,
                            itemCode: payload?.product_details?.itemCode !== "" ? payload?.product_details?.itemCode : null,
                            // itemCode: payload?.product_details?.itemCode,
                            reviews_allowed: payload?.product_details?.reviews_allowed,
                            purchase_note: payload?.product_details?.purchase_note,
                            menu_order: payload?.product_details?.menu_order,
                            low_stock_threshold: +(payload?.product_details?.low_stock_threshold),
                            returnable: payload?.product_details?.returnable,
                            importer_name: payload?.product_details?.importer_name,
                            country_of_origin: payload?.product_details?.country_of_origin,
                            weight: `${payload?.product_details?.weight}`,
                            weight_unit: `${payload?.product_details?.weight_unit}`,
                            bundle_enable: payload?.product_details?.bundle_enable
                            // dimensions: {
                            //     connect: {
                            //         length: `${payload?.lenght}`,
                            //         width: `${payload?.width}`,
                            //         height: `${payload?.height}`,
                            //         dimension_unit: `${payload?.dimension_unit}`,
                            //         product_id: payload?.productId
                            //     }
                            // }


                            // featured: payload?.featured,
                            // price_html: payload?.price_html,
                            // on_sale: payload?.on_sale,
                            // purchasable: payload?.purchasable,
                            // total_sales: +(payload?.total_sales),
                            // download_limit: payload?.download_limit,
                            // download_expiry: payload?.download_expiry,
                            // external_url: payload?.external_url,
                            // button_text: payload?.button_text,
                            // tax_status: payload?.tax_status,
                            // tax_class: payload?.tax_class,

                            // backordered: payload?.backordered,

                            // weight: payload?.weight,
                            // shipping_required: payload?.shipping_required,
                            // shipping_taxable: payload?.shipping_taxable,
                            // average_rating: payload?.average_rating,
                            // rating_count: payload?.rating_count,

                            // categories: {
                            //     connect: payload?.category_ids
                            // },
                            // attributes: {
                            //     connect: payload?.attribute_ids
                            // },
                            // tags: {
                            //     connect: payload?.tag_ids
                            // }
                        }
                    });
                    await prisma.adminLog.create({
                        data: {
                            note: `Product updated by Admin. id: #(${payload?.product_id}), itemCode: #(${payload?.product_details?.itemCode})`,
                            field: "product",
                            status: "updated"
                        }
                    })
                    // manage dimensions
                    if (payload && payload?.product_details && payload?.product_details?.dimensions) {
                        let checkProductDimension = await prisma.productDimension.findFirst({
                            where: {
                                product_id: productId
                            }
                        });

                        if (checkProductDimension && checkProductDimension?.id) {
                            await prisma.productDimension.update({
                                where: {
                                    product_id: productId
                                },
                                data: {
                                    dimension_unit: payload?.product_details?.dimensions?.dimension_unit ? payload?.product_details?.dimensions?.dimension_unit : "",
                                    height: payload?.product_details?.dimensions?.height ? payload?.product_details?.dimensions?.height : "",
                                    length: payload?.product_details?.dimensions?.length ? payload?.product_details?.dimensions?.length : "",
                                    width: payload?.product_details?.dimensions?.width ? payload?.product_details?.dimensions?.width : ""
                                }
                            });
                        } else {
                            await prisma.productDimension.create({
                                data: {
                                    dimension_unit: payload?.product_details?.dimensions?.dimension_unit ? payload?.product_details?.dimensions?.dimension_unit : "",
                                    height: payload?.product_details?.dimensions?.height ? payload?.product_details?.dimensions?.height : "",
                                    length: payload?.product_details?.dimensions?.length ? payload?.product_details?.dimensions?.length : "",
                                    width: payload?.product_details?.dimensions?.width ? payload?.product_details?.dimensions?.width : "",
                                    product_id: productId
                                }
                            });
                        }
                    }
                }



                if (payload?.product_meta_data) {
                    let isProductAvailable = await prisma.metaData.count({
                        where: {
                            table_id: payload?.product_id,
                            table_name: 'product',
                            key: '_meta_info'
                        }
                    });

                    let metaDetails = {
                        meta_title: payload?.product_meta_data?.meta_title,
                        meta_description: payload?.product_meta_data?.meta_description,
                        meta_key: payload?.product_meta_data?.meta_key
                    }

                    if (isProductAvailable) {
                        await prisma.metaData.updateMany({
                            where: {
                                table_id: payload?.product_id,
                                table_name: 'product',
                                key: '_meta_info'
                            },
                            data: {
                                table_id: payload?.product_id,
                                table_name: 'product',
                                key: '_meta_info',
                                value: JSON.stringify(metaDetails)
                            }
                        })
                    } else {
                        await prisma.metaData.create({
                            data: {
                                table_id: payload?.product_id,
                                table_name: 'product',
                                key: '_meta_info',
                                value: JSON.stringify(metaDetails)
                            }
                        })
                    }
                }

                // connect with categories
                if (payload?.tag_ids) {
                    if (payload.tag_ids.length === 0) {
                        res = await prisma.product.update({
                            where: {
                                id: productId
                            },
                            data: {
                                tags: {
                                    set: []
                                }
                            }
                        })
                    } else {
                        let setTagIds = [];
                        for (let tag of payload?.tag_ids) {
                            if (tag.remove && tag.remove == true) {
                                // res = await prisma.product.update({
                                //     where: {
                                //         id: productId
                                //     },
                                //     data: {
                                //         tags: {
                                //             disconnect: [{ id: tag?.id }]
                                //         }
                                //     }
                                // });
                            } else {
                                setTagIds.push({ id: tag?.id });
                                // res = await prisma.product.update({
                                //     where: {
                                //         id: productId
                                //     },
                                //     data: {
                                //         tags: {
                                //             set: [{ id: tag?.id }]
                                //         }
                                //     }
                                // });
                            }

                            res = await prisma.product.update({
                                where: {
                                    id: productId
                                },
                                data: {
                                    tags: {
                                        set: setTagIds
                                    }
                                }
                            });
                        }
                    }

                }

                if (payload?.category_ids) {
                    res = await prisma.product.update({
                        where: {
                            id: productId
                        },
                        data: {
                            categories: {
                                set: payload?.category_ids
                            },
                            // tags: {
                            //     set: payload?.tag_ids
                            // }
                        }
                    });
                }

                //create tags
                if (payload?.new_tags && payload?.new_tags?.length) {
                    for (let tag of payload?.new_tags) {
                        if (tag?.name) {
                            const newSlug = tag?.slug ? tag?.slug : "default";

                            let loop = 1;
                            let count = 1;
                            let tempSlug = newSlug;

                            do {
                                const slugCheck = await prisma.productTags.count({
                                    where: {
                                        slug: tempSlug
                                    }
                                });

                                if (!slugCheck) {
                                    loop = 0;
                                } else {
                                    tempSlug = `${newSlug}-${count}`;
                                    count++;
                                }
                            } while (loop);


                            const productTag = await prisma.productTags.create({
                                data: {
                                    name: tag.name,
                                    slug: tempSlug
                                }
                            });

                            const productTagId = productTag.id;

                            await prisma.product.update({
                                where: {
                                    id: productId
                                },
                                data: {
                                    tags: {
                                        set: {
                                            id: productTagId
                                        }
                                    }
                                }
                            })
                        }
                    }
                }

                //create attribute and connect with product
                if (payload?.new_attributes && payload?.new_attributes?.length) {
                    for (let attribute of payload?.new_attributes) {
                        if (attribute?.name) {
                            const newSlug = attribute?.slug ? attribute?.slug : "default";

                            let loop = 1;
                            let count = 1;
                            let tempSlug = newSlug;

                            do {
                                const slugCheck = await prisma.productAttribute.count({
                                    where: {
                                        slug: tempSlug
                                    }
                                });

                                if (!slugCheck) {
                                    loop = 0;
                                } else {
                                    tempSlug = `${newSlug}-${count}`;
                                    count++;
                                }
                            } while (loop);

                            const attr = await prisma.productAttribute.create({
                                data: {
                                    name: attribute?.name,
                                    slug: tempSlug,
                                    // type: payload?.type,
                                    // order_by: payload?.order_by,
                                    // has_archives: payload?.has_archives
                                    // position: payload?.position,
                                    // variation: attribute?.variation,
                                    // visible: attribute?.visible
                                }
                            });

                            if (attr?.id) {
                                let productAttribureId = attr.id;

                                await prisma.productAttributeItem.create({
                                    data: {
                                        attribute_id: productAttribureId,
                                        product_id: productId,
                                        visible: attribute?.visible ? attribute?.visible : false,
                                        variation: attribute?.variation ? attribute?.variation : false
                                    }
                                })

                                await prisma.product.update({
                                    where: {
                                        id: productId
                                    },
                                    data: {
                                        attributes: {
                                            set: {
                                                id: productAttribureId
                                            }
                                        }
                                    }
                                });

                                if (attribute?.values && attribute?.values?.lenght) {
                                    for (let team of attribute?.values) {
                                        const newSlug = team?.slug ? team?.slug : "default";
                                        let loop = 1;
                                        let count = 1;
                                        let tempSlug = newSlug;

                                        do {
                                            const slugCheck = await prisma.productAttributeTerm.count({
                                                where: {
                                                    slug: tempSlug
                                                }
                                            });

                                            if (!slugCheck) {
                                                loop = 0;
                                            } else {
                                                tempSlug = `${newSlug}-${count}`;
                                                count++;
                                            }
                                        } while (loop);

                                        const tem = await prisma.productAttributeTerm.create({
                                            data: {
                                                name: team.name,
                                                slug: tempSlug,
                                                product_attribute_id: productAttribureId
                                            }
                                        });

                                        let teamId = tem.id;

                                        await prisma.productToProductTerm.create({
                                            data: {
                                                product_id: productId,
                                                attribute_id: productAttribureId,
                                                term_id: teamId
                                            }
                                        })
                                    }
                                }
                            }
                        }
                    }
                }

                // create category and connect with product
                if (payload?.new_categories && payload?.new_categories?.length) {
                    for (let category of payload?.new_categories) {
                        if (category?.name) {
                            const newSlug = category?.slug ? category?.slug : "default";
                            let loop = 1;
                            let count = 1;
                            let tempSlug = newSlug;

                            do {
                                const slugCheck = await prisma.productCategory.count({
                                    where: {
                                        slug: tempSlug
                                    }
                                });

                                if (!slugCheck) {
                                    loop = 0;
                                } else {
                                    tempSlug = `${newSlug}-${count}`;
                                    count++;
                                }
                            } while (loop);

                            const cat = await prisma.productCategory.create({
                                data: {
                                    name: category?.name,
                                    slug: tempSlug,
                                    parent: category?.parent_id,
                                    status_id: 1
                                }
                            });

                            let categoryId = cat.id;

                            await prisma.product.update({
                                where: {
                                    id: productId
                                },
                                data: {
                                    categories: {
                                        set: {
                                            id: categoryId
                                        }
                                    }
                                }
                            })
                        }
                    }
                }

                // connect with product
                if (payload?.attribute_ids && payload?.attribute_ids?.length) {
                    for (let attribute of payload?.attribute_ids) {
                        if (attribute?.id && attribute?.value_ids?.length) {

                            let attributeRemove = attribute?.remove ? attribute?.remove : false;

                            let termCheck = await prisma.productToProductTerm.count({
                                where: {
                                    product_id: productId,
                                    attribute_id: attribute?.id,
                                }
                            });

                            if (termCheck) {
                                let deleteTerm = await prisma.productToProductTerm.deleteMany({
                                    where: {
                                        product_id: productId,
                                        attribute_id: attribute?.id,
                                    }
                                })
                            }

                            let attributeItemDelete = await prisma.productAttributeItem.deleteMany({
                                where: {
                                    attribute_id: attribute?.id,
                                    product_id: productId,
                                }
                            })

                            let attributeId = {
                                id: attribute?.id
                            };


                            // connect or disconnect attribute
                            if (attributeRemove) {
                                await prisma.product.update({
                                    where: {
                                        id: productId
                                    },
                                    data: {
                                        attributes: {
                                            disconnect: attributeId
                                        }
                                    }
                                })
                            } else {
                                await prisma.product.update({
                                    where: {
                                        id: productId
                                    },
                                    data: {
                                        attributes: {
                                            connect: attributeId
                                        }
                                    }
                                })
                            }

                            if (!attributeRemove) {

                                let visible = attribute?.visible ? attribute?.visible : false;
                                let variation = attribute?.variation ? attribute?.variation : false;

                                await prisma.productAttributeItem.create({
                                    data: {
                                        attribute_id: attribute?.id,
                                        product_id: productId,
                                        visible: visible,
                                        variation: variation
                                    }
                                });


                                if (variation == false) {

                                    console.log('variation: ', variation);

                                    let proVarCount = await prisma.productVariation.count({
                                        where: {
                                            product_id: productId,
                                            attributes: {
                                                some: { id: attribute?.id }
                                            }
                                        }
                                    });

                                    console.log('count:: ', proVarCount, attribute?.id)

                                    if (proVarCount) {
                                        let proUpdate = await prisma.productVariation.findMany({
                                            where: {
                                                product_id: productId
                                            },
                                            select: {
                                                id: true,
                                                // attributes: true,
                                                // productVariationTerms: true
                                            }
                                        })

                                        for (let variation of proUpdate) {
                                            console.log('variation:: ', variation?.id, attribute?.id);
                                            let a = await prisma.productVariation.update({
                                                where: {
                                                    id: variation?.id
                                                },
                                                data: {
                                                    attributes: {
                                                        disconnect: {
                                                            id: attribute?.id
                                                        }
                                                    }
                                                    // productVariationTerms: {
                                                    //     deleteMany: {
                                                    //         attribute_variation_id: attribute?.id,
                                                    //         product_variation_id: variation?.id
                                                    //     }
                                                    // }
                                                }
                                            });

                                            let b = await prisma.productVariationToProductTerm.deleteMany({
                                                where: {
                                                    attribute_variation_id: attribute?.id,
                                                    product_variation_id: variation?.id
                                                }
                                            })

                                            // console.log('a b: ', a,b)
                                        }



                                    }

                                    // console.log('proUpdate: ', proUpdate)
                                }


                                for (let termId of attribute?.value_ids) {
                                    await prisma.productToProductTerm.create({
                                        data: {
                                            product_id: productId,
                                            attribute_id: attribute?.id,
                                            term_id: termId
                                        }
                                    })
                                }
                            }
                        }
                    }
                }

                // create bundle and connect with product
                if (payload?.product_bundle && payload?.product_bundle.length) {
                    const existingBundles = await prisma.productBundle.findMany({
                        where: { product_id: payload.product_id },
                        select: { id: true, bundle_size: true },
                    });

                    const incomingBundleSizes = payload.product_bundle.map(b => b.bundle_size);
                    const incomingBundleIds = payload.product_bundle.map(b => b.id).filter(Boolean);

                    const bundlesToDelete = existingBundles.filter(existing =>
                        !incomingBundleSizes.includes(existing.bundle_size)
                    );

                    for (const b of bundlesToDelete) {
                        await prisma.productBundle.delete({
                            where: { id: b.id },
                        });
                    }

                    for (let bundle of payload?.product_bundle) {
                        if (bundle.id) {
                            const update = await prisma.productBundle.update({
                                where: {
                                    id: bundle.id
                                },
                                data: {
                                    bundle_size: bundle?.bundle_size,
                                    discount_type: bundle?.discount_type ?? null,
                                    amount: bundle?.discount_amount ?? null,
                                    product_id: payload?.product_id
                                }
                            })
                        } else {
                            const findBundle = await prisma.productBundle.findFirst({
                                where: {
                                    product_id: payload?.product_id,
                                    bundle_size: bundle.bundle_size
                                }
                            })
                            if (findBundle) {
                                const update = await prisma.productBundle.update({
                                    where: {
                                        id: findBundle.id
                                    },
                                    data: {
                                        bundle_size: bundle?.bundle_size,
                                        discount_type: bundle?.discount_type ?? null,
                                        amount: bundle?.discount_amount ?? null,
                                        product_id: payload?.product_id
                                    }
                                })
                            } else {
                                const create = await prisma.productBundle.create({
                                    data: {
                                        bundle_size: bundle?.bundle_size,
                                        discount_type: bundle.discount_type,
                                        amount: bundle.discount_amount,
                                        product_id: payload?.product_id
                                    }
                                })
                            }
                        }
                    }
                }

                if (payload?.product_variations && payload?.product_variations?.length) {
                    for (let variation of payload?.product_variations) {

                        // const currentVariaiotn = await prisma.productVariation.findFirst({
                        //     where: { id: variation?.id },
                        //     select: { stock_quantity: true }
                        // });
                        // const newStockQuantity = variation?.stock_quantity;
                        // const hasStockQuantityChanged = currentVariaiotn?.stock_quantity !== newStockQuantity;

                        // await this.updateNotifyMe(hasStockQuantityChanged, productId, payload.product_details.name, variation?.id)

                        if (variation?.itemCode) {
                            const existsVariationItemCode = await prisma.productVariation.findFirst({
                                where: {
                                    itemCode: variation?.itemCode,
                                    NOT: {
                                        itemCode: variation?.itemCode,
                                    },
                                }
                            })
                            const existsProductItemCode = await prisma.product.findFirst({
                                where: {
                                    itemCode: variation?.itemCode,
                                    NOT: {
                                        id: payload?.product_id, // exclude current product
                                    },
                                },
                            });
                            // console.log("existsVariationItemCode+++>>>", existsVariationItemCode);
                            // console.log("existsProductItemCode+++>>>", existsProductItemCode);

                            if (existsVariationItemCode || existsProductItemCode) {
                                return service_error("ItemCode already exists!!")
                            }
                        }
                        if (variation?.variation_id) {
                            if (variation?.remove && variation?.remove == true) {
                                let termCount = await prisma.productVariationToProductTerm.count({
                                    where: {
                                        product_variation_id: variation?.variation_id,
                                    }
                                });

                                let checkProduct = await prisma.productVariation.count({
                                    where: {
                                        id: variation?.variation_id
                                    }
                                });

                                if (termCount) {
                                    let termDelete = await prisma.productVariationToProductTerm.deleteMany({
                                        where: {
                                            product_variation_id: variation?.variation_id
                                        }
                                    });


                                    if (termDelete?.count) {
                                        if (checkProduct) {
                                            await prisma.productVariation.delete({
                                                where: {
                                                    id: variation?.variation_id
                                                }
                                            });
                                        }
                                    }

                                } else {
                                    if (checkProduct) {
                                        await prisma.productVariation.delete({
                                            where: {
                                                id: variation?.variation_id
                                            }
                                        });
                                    }
                                }
                            } else {
                                if (+(variation?.regular_price) <= 0) {
                                    isValidVariationPrice = false;
                                }

                                let updateVariation = await prisma.productVariation.update({
                                    where: {
                                        id: variation?.variation_id,
                                        product_id: productId
                                    },
                                    data: {
                                        sku: (variation?.sku && variation?.sku != "") ? `${variation?.sku}` : null,
                                        enable: variation?.enable,
                                        downloadable: variation?.downloadable,
                                        virtual: variation?.virtual ? variation?.virtual : false,
                                        download_limit: variation?.download_limit,
                                        download_expiry: variation?.download_expiry,
                                        stock_status_id: variation?.stock_status_id,
                                        manage_stock: variation?.manage_stock,
                                        // stock_quantity: variation?.stock_quantity ? +(variation?.stock_quantity) : 0,
                                        batch_available: variation?.batch_available,
                                        itemCode: variation?.itemCode,

                                        backorders_allowed: variation?.backorders_allowed,
                                        backordered: variation?.backordered,
                                        backorders: (((variation?.backorder_allowed ? variation?.backorder_allowed : false) === false) && ((variation?.backordered ? variation?.backordered : false) === false)) ? "NO" : "YES",


                                        type_id: variation?.type_id,
                                        weight: `${variation?.weight}`,
                                        weight_unit: `${variation?.weight_unit}`,
                                        description: variation?.description,
                                        regular_price: variation?.regular_price,
                                        price: variation?.regular_price,
                                        sale_price: variation?.sale_price,
                                        shipping_class_id: variation?.shipping_class_id,
                                        // length: +(variation?.length),
                                        // width: +(variation?.width),
                                        // height: +(variation?.heigth),
                                        product_id: productId
                                    }
                                });
                                await prisma.adminLog.create({
                                    data: {
                                        note: `Product variation updated. id: #(${payload?.product_id}), itemCode: #(${variation?.itemCode})`,
                                        field: "productVariation",
                                        status: "updated"
                                    }
                                })
                                // manage dimensions
                                if (variation && variation?.dimensions) {
                                    let checkProductDimension = await prisma.productDimension.findFirst({
                                        where: {
                                            productVariationId: variation?.variation_id
                                        }
                                    });

                                    if (checkProductDimension && checkProductDimension?.id) {
                                        await prisma.productDimension.update({
                                            where: {
                                                productVariationId: variation?.variation_id
                                            },
                                            data: {
                                                dimension_unit: variation?.dimensions?.dimension_unit ? variation?.dimensions?.dimension_unit : "",
                                                height: variation?.dimensions?.height ? variation?.dimensions?.height : "",
                                                length: variation?.dimensions?.length ? variation?.dimensions?.length : "",
                                                width: variation?.dimensions?.width ? variation?.dimensions?.width : ""
                                            }
                                        });
                                    } else {
                                        await prisma.productDimension.create({
                                            data: {
                                                dimension_unit: variation?.dimensions?.dimension_unit ? variation?.dimensions?.dimension_unit : "",
                                                height: variation?.dimensions?.height ? variation?.dimensions?.height : "",
                                                length: variation?.dimensions?.length ? variation?.dimensions?.length : "",
                                                width: variation?.dimensions?.width ? variation?.dimensions?.width : "",
                                                // product_id: productId,
                                                productVariationId: variation?.variation_id
                                            }
                                        });
                                    }
                                }


                                if (variation?.attribute_ids && payload?.attribute_ids?.length && variation?.variation_id) {
                                    for (let attribute of variation?.attribute_ids) {
                                        if (attribute?.id && attribute?.value_ids?.length) {
                                            let variationCheck = await prisma.productAttributeItem.findFirst({
                                                where: {
                                                    product_id: productId,
                                                    attribute_id: attribute?.id
                                                },
                                                select: {
                                                    visible: true,
                                                    variation: true
                                                }
                                            });

                                            if (variationCheck?.variation) {
                                                await prisma.productVariation.update({
                                                    where: {
                                                        id: variation?.variation_id
                                                    },
                                                    data: {
                                                        attributes: {
                                                            connect: [{
                                                                id: attribute?.id
                                                            }]
                                                        }
                                                    }
                                                });


                                                let termCount = await prisma.productVariationToProductTerm.count({
                                                    where: {
                                                        attribute_variation_id: attribute?.id,
                                                        product_variation_id: variation?.variation_id,
                                                    }
                                                });

                                                if (termCount) {
                                                    let termDelete = await prisma.productVariationToProductTerm.deleteMany({
                                                        where: {
                                                            attribute_variation_id: attribute?.id,
                                                            product_variation_id: variation?.variation_id
                                                        }
                                                    });

                                                    if (termDelete?.count) {
                                                        for (let termId of attribute?.value_ids) {
                                                            await prisma.productVariationToProductTerm.create({
                                                                data: {
                                                                    attribute_variation_id: attribute?.id,
                                                                    product_variation_id: variation?.variation_id,
                                                                    term_variation_id: termId
                                                                }
                                                            })
                                                        }
                                                    }
                                                } else {
                                                    for (let termId of attribute?.value_ids) {
                                                        await prisma.productVariationToProductTerm.create({
                                                            data: {
                                                                attribute_variation_id: attribute?.id,
                                                                product_variation_id: variation?.variation_id,
                                                                term_variation_id: termId
                                                            }
                                                        })
                                                    }
                                                }
                                            }

                                        }
                                    }
                                }
                            }
                        } else {
                            let loop = 1;
                            let count = 1;
                            let tempPink = Math.floor(Math.random() * 100000) + 1;

                            do {
                                const pinkIdCheck = await prisma.productVariation.count({
                                    where: {
                                        pink_id: tempPink
                                    }
                                });

                                if (!pinkIdCheck) {
                                    loop = 0;
                                } else {
                                    tempPink = Math.floor(Math.random() * 100000) + 1;
                                    count++;
                                }
                            } while (loop);

                            if (+(variation?.regular_price) <= 0) {
                                isValidVariationPrice = false;
                            }

                            let createVariation = await prisma.productVariation.create({
                                data: {
                                    pink_id: tempPink,
                                    sku: (variation?.sku && variation?.sku != "") ? `${variation?.sku}` : null,
                                    enable: variation?.enable,
                                    downloadable: variation?.downloadable,
                                    virtual: variation?.virtual ? variation?.virtual : false,
                                    stock_status_id: variation?.stock_status_id,
                                    manage_stock: variation?.manage_stock,
                                    stock_quantity: variation?.stock_quantity ? +(variation?.stock_quantity) : 0,
                                    backorders_allowed: variation?.backorders_allowed,
                                    backordered: variation?.backordered,
                                    backorders: (((variation?.backorder_allowed ? variation?.backorder_allowed : false) === false) && ((variation?.backordered ? variation?.backordered : false) === false)) ? "NO" : "YES",
                                    batch_available: variation?.batch_available,
                                    itemCode: variation?.itemCode !== "" ? variation?.itemCode : null,
                                    type_id: variation?.type_id,
                                    weight: `${variation?.weight}`,
                                    weight_unit: `${variation?.weight_unit}`,
                                    description: variation?.description,
                                    regular_price: variation?.regular_price,
                                    price: variation?.regular_price,
                                    sale_price: variation?.sale_price,
                                    shipping_class_id: variation?.shipping_class_id,
                                    // length: +(variation?.length),
                                    // width: +(variation?.width),
                                    // height: +(variation?.heigth),
                                    product_id: productId
                                }
                            });

                            let variationId = createVariation?.id;

                            if (createVariation?.id) {

                                // manage dimensions
                                if (variation && variation?.dimensions) {
                                    let checkProductDimension = await prisma.productDimension.findFirst({
                                        where: {
                                            productVariationId: variationId
                                        }
                                    });

                                    if (checkProductDimension && checkProductDimension?.id) {
                                        await prisma.productDimension.update({
                                            where: {
                                                productVariationId: variationId
                                            },
                                            data: {
                                                dimension_unit: variation?.dimensions?.dimension_unit ? variation?.dimensions?.dimension_unit : "",
                                                height: variation?.dimensions?.height ? variation?.dimensions?.height : "",
                                                length: variation?.dimensions?.length ? variation?.dimensions?.length : "",
                                                width: variation?.dimensions?.width ? variation?.dimensions?.width : ""
                                            }
                                        });
                                    } else {
                                        await prisma.productDimension.create({
                                            data: {
                                                dimension_unit: variation?.dimensions?.dimension_unit ? variation?.dimensions?.dimension_unit : "",
                                                height: variation?.dimensions?.height ? variation?.dimensions?.height : "",
                                                length: variation?.dimensions?.length ? variation?.dimensions?.length : "",
                                                width: variation?.dimensions?.width ? variation?.dimensions?.width : "",
                                                // product_id: productId,
                                                productVariationId: variationId
                                            }
                                        });
                                    }
                                }


                                if (variation?.attribute_ids && variation?.attribute_ids?.length) {
                                    for (let attribute of variation?.attribute_ids) {
                                        if (attribute?.id && attribute?.value_ids?.length) {

                                            const a = await prisma.productVariation.update({
                                                where: {
                                                    id: variationId
                                                },
                                                data: {
                                                    attributes: {
                                                        connect: [{
                                                            id: attribute?.id
                                                        }]
                                                    }
                                                }
                                            })

                                            console.log('aa: ', a, variationId);


                                            for (let termId of attribute?.value_ids) {
                                                await prisma.productVariationToProductTerm.create({
                                                    data: {
                                                        attribute_variation_id: attribute?.id,
                                                        product_variation_id: variationId,
                                                        term_variation_id: termId
                                                    }
                                                })
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (!isValidVariationPrice) {
                        await prisma.product.update({
                            where: {
                                id: productId
                            },
                            data: {
                                status_id: draftStatusId
                            }
                        })
                    }

                }

                if (payload?.product_videos && payload?.product_videos?.length) {
                    for (let video of payload?.product_videos) {
                        if (video?.video_id) {
                            if (video?.remove && video?.remove == true) {
                                let deleteVideoData = await prisma.productVideo.delete({
                                    where: {
                                        id: video?.video_id,
                                        product_id: productId
                                    }
                                })
                            } else {
                                let updateVideoData = await prisma.productVideo.update({
                                    where: {
                                        id: video?.video_id,
                                        product_id: productId
                                    },
                                    data: {
                                        video_type_id: video?.video_type_id,
                                        url: video?.video_url
                                    }
                                })
                            }
                        } else {
                            let createVideoData = await prisma.productVideo.create({
                                data: {
                                    video_type_id: video?.video_type_id,
                                    url: video?.video_url,
                                    product_id: productId
                                }
                            })
                        }
                    }
                }

                // if(payload?.product_image?.length) {
                //     await prisma.productImage.create({
                //         data: {
                //             name: payload?.product_image?[0]?['filename'],
                //             src: payload?.product_image[0]['']
                //         }
                //     })
                // }

                setImmediate(async () => {
                    try {
                        if (product?.type_id !== payload?.product_details?.type_id) {
                            await this.updateProductStockService(productId);
                            await this.updateProductStockStatusService(productId);
                        }
                        await indexAllProducts();
                        await indexCategoryBrandRanking();
                        console.log("All products reindexed");
                    } catch (e) {
                        console.error("Reindex failed", e);
                    } finally {
                        this.AllProductsReindexRunning = false;
                    }
                });

                return service_success(res);
            } else {
                return service_error("please provide data properly!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    // async updateNotifyMe(hasStockQuantityChanged: boolean, product_id, product_name: string, variation_id?) {
    //     try {
    //         let notifyUser = await prisma.notifyMe.findMany({
    //             where: {
    //                 product_id: product_id,
    //                 variation_id: variation_id
    //             },
    //             select: {
    //                 id: true,
    //                 user_id: true,
    //                 product_id: true,
    //                 email_id: true,
    //                 phone_no: true
    //             }
    //         })
    //         console.log("notifyUser-->>>", notifyUser);

    //         if (hasStockQuantityChanged) {
    //             const adminSettings = await prisma.adminSetting.findFirst({
    //                 where: {
    //                     setting_id: "_NOTIFYMEPOSTER"
    //                 }
    //             })
    //             if (adminSettings) {
    //                 const settings = JSON.parse(adminSettings.metadata);

    //                 if (settings.send_notification) {
    //                     const emailSubject = settings.subject;
    //                     const emailContentTemplate = settings.content
    //                     const companyDetails = await prisma.theamOptions.findFirst()

    //                     const companyName = companyDetails?.site_name;
    //                     const companyEmail = companyDetails?.support_email;

    //                     for (const notifyData of notifyUser) {

    //                         const userEmail = notifyData.email_id ? notifyData.email_id : ""
    //                         const userData = await prisma.user.findFirst({
    //                             where: {
    //                                 phone_no: notifyData.phone_no,
    //                                 email: userEmail,
    //                                 account_deleted: false
    //                             },
    //                             select: {
    //                                 id: true,
    //                             }
    //                         })
    //                         if (userData) {
    //                             const email_preference = await prisma.userSettingCategory.findFirst({
    //                                 where: {
    //                                     key: "_email_restock_reminders"
    //                                 },
    //                                 select: {
    //                                     id: true,
    //                                 }
    //                             })
    //                             const hasEmailPreference = await prisma.userSetting.findFirst({
    //                                 where: {
    //                                     user_id: userData.id,
    //                                     user_setting_category_id: email_preference?.id
    //                                 },
    //                                 select: {
    //                                     user_setting_category_id: true,
    //                                 }
    //                             })
    //                             const hasEmailPreferenceBoolean = !!hasEmailPreference;
    //                             if (hasEmailPreferenceBoolean) {
    //                                 if (notifyData.email_id) {
    //                                     const emailContent = emailContentTemplate.replace('[product_name]', product_name || '').replace('[company_name]', companyName)
    //                                         .replace('[support_email]', companyEmail);
    //                                     const send_mail = await sendEmail(notifyData.email_id, emailSubject, emailContent);
    //                                     // if (send_mail) {
    //                                     //     await prisma.notifyMe.deleteMany({
    //                                     //         where: {
    //                                     //             id: notifyData.id
    //                                     //         }
    //                                     //     })
    //                                     // }
    //                                 }
    //                             }
    //                             const wp_preference = await prisma.userSettingCategory.findFirst({
    //                                 where: {
    //                                     key: "_whatsapp_restock_reminders"
    //                                 },
    //                                 select: {
    //                                     id: true,
    //                                 }
    //                             })
    //                             const haswpPreference = await prisma.userSetting.findFirst({
    //                                 where: {
    //                                     user_id: userData.id,
    //                                     user_setting_category_id: wp_preference?.id
    //                                 },
    //                                 select: {
    //                                     user_setting_category_id: true,
    //                                 }
    //                             })
    //                             const haswpPreferenceBoolean = !!haswpPreference;
    //                             const phone_no = notifyData.phone_no ? Number(notifyData.phone_no) : 0
    //                             if (haswpPreferenceBoolean) {
    //                                 // const send_wp = await whatsappService.sendNotifyWp(notifyData.product_id, phone_no, userData.id,);
    //                                 // if (send_wp) {
    //                                 //     await prisma.notifyMe.deleteMany({
    //                                 //         where: {
    //                                 //             id: notifyData.id
    //                                 //         }
    //                                 //     })
    //                                 // }
    //                             }
    //                             const sms_preference = await prisma.userSettingCategory.findFirst({
    //                                 where: {
    //                                     key: "_sms_restock_reminders"
    //                                 },
    //                                 select: {
    //                                     id: true,
    //                                 }
    //                             })
    //                             const hasSMSPreference = await prisma.userSetting.findFirst({
    //                                 where: {
    //                                     user_id: userData.id,
    //                                     user_setting_category_id: sms_preference?.id
    //                                 },
    //                                 select: {
    //                                     user_setting_category_id: true,
    //                                 }
    //                             })
    //                             const hasSMSPreferenceBoolean = !!hasSMSPreference;
    //                             // console.log("hasSMSPreferenceBoolean---->>>>>", hasSMSPreferenceBoolean);

    //                             if (hasSMSPreferenceBoolean) {
    //                                 if (process.env.OTP_SMS_SEND === "true") {
    //                                     const send_sms: any = await sendNotifyMeSMS(notifyData.product_id, phone_no);
    //                                     // console.log("sms send successfully.......");
    //                                     if (send_sms) {
    //                                         await prisma.notifyMe.deleteMany({
    //                                             where: {
    //                                                 id: notifyData.id
    //                                             }
    //                                         })
    //                                     }
    //                                 }
    //                             }
    //                         }
    //                         else {
    //                             const phone_no = notifyData?.phone_no ? Number(notifyData?.phone_no) : 0
    //                             if (notifyData.email_id) {
    //                                 const emailContent = emailContentTemplate.replace('[product_name]', product_name || '').replace('[company_name]', companyName)
    //                                     .replace('[support_email]', companyEmail);
    //                                 const send_mail = await sendEmail(notifyData.email_id, emailSubject, emailContent);
    //                                 // await sendNotifyWp(user.user_id, user.product_id, user.phone_no);
    //                                 // const send_wp = await whatsappService.sendNotifyWp(notifyData.product_id, phone_no);
    //                                 if (process.env.OTP_SMS_SEND === "true") {
    //                                     const send_sms = await sendNotifyMeSMS(notifyData.product_id, phone_no);
    //                                 }
    //                             }
    //                         }
    //                         await prisma.notifyMe.deleteMany({
    //                             where: {
    //                                 id: notifyData.id
    //                             }
    //                         })
    //                     }

    //                 }

    //             }
    //         }
    //         return 0;
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }


    async updateHsnService(payload: { id: number; hsn_id: bigint }) {
        try {
            if (payload?.id && payload?.hsn_id) {
                const { id, hsn_id } = payload;

                const updatedProduct = await prisma.product.update({
                    where: {
                        id: id
                    },
                    data: {
                        hsn_id: hsn_id
                    },
                    select: {
                        id: true,
                        hsn_id: true
                    }
                });
                return service_success(updatedProduct);
            } else {
                throw new Error('Invalid payload: product_id and hsn_id are required');
            }
        } catch (error) {
            return service_error(error);
        }
    }
    async updateProductStatusManuallyService() {
        try {
            let draftStatusData = await getStatusId('Draft');
            let draftStatusId = draftStatusData?.id;
            let pendingStatusData = await getStatusId('Pending');
            let pendingStatusId = pendingStatusData?.id;
            let productData = await prisma.product.updateMany({
                where: {
                    status_id: pendingStatusId
                },
                data: {
                    status_id: draftStatusId
                }
            })
            let updatedCount = productData.count;
            return service_success(`${updatedCount} products updated successfully.`);
        } catch (error) {
            return service_error(error);
        }
    }


    async updateProductStatusService(payload: { product_id: number, status_id: number }) {
        try {
            let draftStatusData = await getStatusId('Draft');
            let draftStatusId = draftStatusData?.id;

            let isValidProduct = true;
            let productData = await prisma.product.findFirst({
                where: {
                    id: payload?.product_id
                },
                select: {
                    id: true,
                    variations: true,
                    status_id: true,
                    price: true,
                    status: {
                        select: {
                            title: true
                        }
                    },
                    type: {
                        select: {
                            id: true,
                            title: true
                        }
                    }
                }
            })

            if (productData && productData?.type?.title == "Simple Product") {
                if (productData?.price <= 0) {
                    isValidProduct = false;
                    return service_error("Invalid product amount")
                }
            }

            if (productData && productData?.type?.title == "Variable Product") {
                if (productData && productData?.variations && productData?.variations?.length) {
                    for (let variation of productData?.variations) {
                        if (+(variation?.price) <= 0) {
                            isValidProduct = false;
                            return service_error("Invalid product variation amount")
                        }
                    }
                }
            }

            const res = await prisma.product.update({
                where: {
                    id: payload?.product_id
                },
                data: {
                    status_id: isValidProduct ? payload?.status_id : draftStatusId
                }
            })

            const verRes = await prisma.productVariation.updateMany({
                where: {
                    product_id: payload?.product_id
                },
                data: {
                    status_id: isValidProduct ? payload?.status_id : draftStatusId
                }
            })

            const get = await prisma.product.findFirst({
                where: {
                    id: payload?.product_id
                },
                select: {
                    itemCode: true,
                    sku: true,
                    status: {
                        select: {
                            title: true
                        }
                    },
                }
            })
            setImmediate(async () => {
                try {
                    await indexAllProducts();
                    await indexCategoryBrandRanking();
                    console.log("All products reindexed");
                } catch (e) {
                    console.error("Reindex failed", e);
                } finally {
                    this.AllProductsReindexRunning = false;
                }
            });
            await prisma.adminLog.create({
                data: {
                    note: `Product status updated from ${productData?.status?.title} to ${get?.status?.title} by admin. id: #(${payload?.product_id}), itemCode: #(${get?.itemCode}), sku: #(${get?.sku})`,
                    field: "product",
                    status: "updated"
                }
            })
            return service_success({ updated_status_id: res?.status_id });
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductStockService(product_id?: bigint) {
        try {
            const products = await prisma.product.findMany({
                where: {
                    itemCode: { not: null },
                    ...(product_id && { id: product_id }),
                },
                select: {
                    id: true,
                    itemCode: true,
                    stock_quantity: true,
                }
            })

            let productCount = 0;
            let variationCount = 0;
            const updatedItemCodes: string[] = [];
            for (const product of products) {
                const stockAgg = await prisma.productStocks.aggregate({
                    where: {
                        item_code: product?.itemCode
                    },
                    _sum: {
                        closing_stock_qty: true
                    }
                })
                const totalStock = stockAgg._sum?.closing_stock_qty ?? 0;
                if (product.stock_quantity === totalStock) continue;
                await prisma.product.update({
                    where: {
                        itemCode: product?.itemCode
                    },
                    data: {
                        stock_quantity: totalStock
                    }
                })
                productCount++;
                updatedItemCodes.push(product.itemCode);
            }
            const variations = await prisma.productVariation.findMany({
                where: {
                    itemCode: { not: null },
                    ...(product_id && { product_id }),
                },
                select: {
                    id: true,
                    itemCode: true,
                    stock_quantity: true,
                },
            });

            for (const variation of variations) {
                const stockAgg = await prisma.productStocks.aggregate({
                    where: {
                        item_code: variation?.itemCode
                    },
                    _sum: {
                        closing_stock_qty: true
                    },
                });

                const totalStock = stockAgg._sum?.closing_stock_qty ?? 0;

                if (variation.stock_quantity === totalStock) continue;
                await prisma.productVariation.update({
                    where: {
                        itemCode: variation?.itemCode
                    },
                    data: {
                        stock_quantity: totalStock
                    }
                })
                variationCount++;
                updatedItemCodes.push(variation.itemCode);
            }
            return service_success({
                message: "Stock updated successfully",
                updatedItemCodes,
                productCount,
                variationCount,
            });
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteProductService(payload: { product_id: bigint, is_soft_delete: boolean, is_hard_delete: boolean }) {
        try {
            let res = null;
            const get = await prisma.product.findFirst({
                where: {
                    id: payload?.product_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Product deleted by Admin. id: #(${payload?.product_id}), name:${get?.name} itemCode: #(${get?.itemCode})`,
                    field: "product",
                    status: "deleted"
                }
            })
            if (payload?.is_hard_delete !== true) {
                res = await prisma.product.update({
                    where: {
                        id: payload?.product_id
                    },
                    data: {
                        deleted_at: payload?.is_soft_delete
                    }
                })
            } else {
                // image delete
                let getAllProductImages = await prisma.productImage.findMany({
                    where: {
                        product_id: payload?.product_id
                    },
                    select: {
                        name: true
                    }
                });

                // console.log('getA: ', getAllProductImages);
                for (let image of getAllProductImages) {
                    product_file_delete(`${process.env.PRODUCT_IMAGE_PATH}`, { deleteImage: image?.name });
                }

                let result = await prisma.productImage.deleteMany({
                    where: {
                        product_id: payload?.product_id
                    }
                });

                if (result) {
                    res = await prisma.product.delete({
                        where: {
                            id: payload?.product_id
                        }
                    })
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // async deleteMultipleProductService(payload: { product_ids: [] }) {
    //     try {
    //         let totalProductDeleted = 0;

    //         if (payload?.product_ids && payload?.product_ids?.length) {
    //             for (let product_id of payload?.product_ids) {
    //                 let checkProduct = await prisma.order_product_lookup.count({
    //                     where: {
    //                         product_id: product_id
    //                     }
    //                 });
    //                 // console.log("------------>>>>>>>>>>>>>",checkProduct);

    //                 if (!checkProduct) {
    //                     let downloadData = await prisma.productDownload.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     });

    //                     let productDimensionData = await prisma.productDimension.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     });

    //                     // image delete
    //                     let getAllProductImages = await prisma.productImage.findMany({
    //                         where: {
    //                             product_id: product_id
    //                         },
    //                         select: {
    //                             name: true
    //                         }
    //                     });

    //                     // console.log('getA: ', getAllProductImages);
    //                     for (let image of getAllProductImages) {
    //                         product_file_delete(`${process.env.PRODUCT_IMAGE_PATH}`, { deleteImage: image?.name });
    //                     }

    //                     let productImageData = await prisma.productImage.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     });

    //                     let productVideoData = await prisma.productVideo.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     })


    //                     let productAttributeItemData = await prisma.productAttributeItem.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     });

    //                     let productMetaData = await prisma.productMetaData.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     });

    //                     let productToProductTermData = await prisma.productToProductTerm.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     });

    //                     let productVariationData = await prisma.productVariation.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     });

    //                     let productCart = await prisma.cart.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     })

    //                     let newArrivalProductData = await prisma.newArrivalProduct.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     })

    //                     let bestSellingProductData = await prisma.bestSellingProduct.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     })

    //                     let restrictionWithProductsData = await prisma.restrictionWithProducts.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     })

    //                     let restrictionWithOutProductsData = await prisma.restrictionWithOutProducts.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     })

    //                     let userWishListData = await prisma.userWishList.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     })

    //                     let offerData = await prisma.offer.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     })

    //                     let notifyMeData = await prisma.notifyMe.deleteMany({
    //                         where: {
    //                             product_id: product_id
    //                         }
    //                     });

    //                     let productData = await prisma.product.delete({
    //                         where: {
    //                             id: product_id
    //                         }
    //                     });

    //                     if (productData?.id) {
    //                         totalProductDeleted++;
    //                     }

    //                     // if (checkProduct?.image) {
    //                     //     product_file_delete(`${process.env.IMAGE_PATH}`, { deleteImage: checkProduct?.image });
    //                     // }

    //                 }
    //             }
    //         }

    //         return service_success({ total_deleted_item: totalProductDeleted });
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async deleteMultipleProductService(payload: { product_ids: number[] }) {
        try {
            let totalProductDeleted = 0;
            let deletedProducts: number[] = [];
            let nonDeletedProducts: number[] = [];

            if (payload?.product_ids && payload?.product_ids.length) {
                const productsWithOrders = await prisma.order_product_lookup.findMany({
                    where: { product_id: { in: payload.product_ids } },
                    select: { product_id: true }
                });

                const productsWithOrdersIds = productsWithOrders.map(product => product.product_id);

                const productsToDelete = payload.product_ids.filter(
                    id => !productsWithOrdersIds.includes(BigInt(id))
                );

                if (!productsToDelete.length) {
                    return service_error("Cannot be deleted. Some product(s) are associated with orders.");
                }

                // const productsToDelete = payload.product_ids.filter(
                //     (id) => !productsWithOrders.some((product) => product?.id === BigInt(id))
                // );

                // if (!productsToDelete.length) {
                //     return service_error("Cannot be deleted. Some product(s) are associated with orders.");
                // }

                await Promise.all(productsToDelete.map(async (product_id) => {
                    const get = await prisma.product.findUnique({ where: { id: product_id } });

                    await prisma.productDownload.deleteMany({ where: { product_id } });
                    await prisma.productDimension.deleteMany({ where: { product_id } });
                    await prisma.productImage.deleteMany({ where: { product_id } });
                    await prisma.productVideo.deleteMany({ where: { product_id } });
                    await prisma.productAttributeItem.deleteMany({ where: { product_id } });
                    await prisma.productMetaData.deleteMany({ where: { product_id } });
                    await prisma.productToProductTerm.deleteMany({ where: { product_id } });
                    await prisma.productVariation.deleteMany({ where: { product_id } });
                    await prisma.cart.deleteMany({ where: { product_id } });
                    await prisma.newArrivalProduct.deleteMany({ where: { product_id } });
                    await prisma.bestSellingProduct.deleteMany({ where: { product_id } });
                    await prisma.restrictionWithProducts.deleteMany({ where: { product_id } });
                    await prisma.restrictionWithOutProducts.deleteMany({ where: { product_id } });
                    await prisma.userWishList.deleteMany({ where: { product_id } });
                    await prisma.offer.deleteMany({ where: { product_id } });
                    await prisma.notifyMe.deleteMany({ where: { product_id } });
                    await prisma.userReview.deleteMany({ where: { product_id } });

                    let productDelete = await prisma.product.delete({ where: { id: product_id } });
                    if (productDelete?.id) {
                        totalProductDeleted++;
                        deletedProducts.push(Number(product_id));
                        if (get) {
                            await prisma.adminLog.create({
                                data: {
                                    note: `Products deleted by Admin. id: #(${get?.id}), name: ${get?.name ?? 'N/A'}, itemCode: #(${get?.itemCode ?? 'N/A'})`,
                                    field: "product",
                                    status: "deleted"
                                }
                            });
                        }
                    }

                }));

                return service_success({
                    total_deleted: totalProductDeleted,
                    deleted_products: deletedProducts,
                    non_deleted_products: productsWithOrders.map((p) => p.product_id),
                    message: productsWithOrders.length
                        ? "Some products were not deleted because they are associated with orders."
                        : "Products deleted successfully."
                });
            }
            return service_error("No valid product IDs provided.");
        } catch (error) {
            return service_error(error);
        }
    }
    async updateVariationRankService(payload: any) {
        try {
            const { type, product_id, variation_id, rank } = payload;
            if (!['add', 'update', 'remove'].includes(type)) {
                return service_error("Invalid operation type.");
            }
            const existing = await prisma.productVariation.findUnique({
                where: {
                    id: variation_id,
                },
            });
            if (type === 'add') {
                const highest = await prisma.productVariation.findFirst({
                    where: { product_id },
                    orderBy: { display_rank: 'desc' },
                    select: { display_rank: true },
                });

                const highestRank = highest?.display_rank || 0;
                const newRank = Math.min(rank, highestRank + 1);

                await prisma.productVariation.updateMany({
                    where: {
                        product_id: product_id,
                        display_rank: { gte: newRank }
                    },
                    data: { display_rank: { increment: 1 } },
                });

                const created = await prisma.productVariation.update({
                    where: {
                        id: variation_id,
                    },
                    data: { display_rank: newRank },
                    select: {
                        display_rank: true,
                    }
                });
                return service_success(created);
            }

            if (type === 'update') {
                const currentRank = existing.display_rank;

                const allVariations = await prisma.productVariation.findMany({
                    where: { product_id },
                    orderBy: { id: 'asc' } // to have deterministic rank assignment
                });
                const ranks = allVariations.map(v => v.display_rank);
                const rankSet = new Set(ranks);

                const hasDuplicateRanks = ranks.length !== rankSet.size;
                const allRanksSame = rankSet.size === 1;
                if ((hasDuplicateRanks || allRanksSame) && allVariations.length > 1) {
                    let counter = 1;
                    for (const variation of allVariations) {
                        if (variation.id !== variation_id) {
                            await prisma.productVariation.update({
                                where: { id: variation.id },
                                data: { display_rank: counter++ }
                            });
                        }
                    }
                }
                if (rank === currentRank) {
                    return service_success(existing)
                }
                if (currentRank < rank) {
                    await prisma.productVariation.updateMany({
                        where: {
                            product_id,
                            display_rank: { gt: currentRank, lte: rank },
                        },
                        data: { display_rank: { decrement: 1 } },
                    });
                } else {
                    await prisma.productVariation.updateMany({
                        where: {
                            product_id,
                            display_rank: { gte: rank, lt: currentRank },
                        },
                        data: { display_rank: { increment: 1 } },
                    });
                }

                const updated = await prisma.productVariation.update({
                    where: { id: variation_id },
                    data: { display_rank: rank },
                    select: {
                        display_rank: true,
                    }
                });
                return service_success(updated);
            }

            if (type === 'remove') {
                const currentRank = existing.display_rank;

                await prisma.productVariation.update({
                    where: {
                        id: variation_id,
                    },
                    data: {
                        display_rank: 0
                    }
                });

                await prisma.productVariation.updateMany({
                    where: {
                        product_id: product_id,
                        display_rank: { gt: currentRank }
                    },
                    data: { display_rank: { decrement: 1 } },
                });
                return service_success("Variation removed and ranks updated.");
            }

        } catch (error) {
            return service_error(error);
        }
    }

    // ########### Product Category Service ################

    async createProductCategoryService(payload: createProductCategorySchema) {
        try {
            if (payload?.name && payload?.slug && payload?.description && payload?.display) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.productCategory.count({
                        where: {
                            slug: tempSlug
                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);

                const max = await prisma.productCategory.aggregate({
                    where: { parent: payload?.parent_id ?? null },
                    _max: { rank: true }
                });

                const nextRank = (max._max.rank ?? 0) + 1;


                const res = await prisma.productCategory.create({
                    data: {
                        // pink_id: payload?.id,
                        name: payload?.name,
                        slug: tempSlug,
                        parent: payload?.parent_id,
                        rank: nextRank,
                        description: payload?.description,
                        display: payload?.display,
                        show_home_page: payload?.show_home_page,
                        status_id: payload?.status_id
                    }
                });

                const productCategoryId = res.id;

                await prisma.adminLog.create({
                    data: {
                        note: `Product category created by Admin. category: #(${payload?.name})`,
                        field: "productCategory",
                        status: "created"
                    }
                })
                return service_success({ productCategoryId });
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductCategoryImageService(payload: any) {
        try {
            let res = null;

            if (payload?.category_image != "") {
                console.log("payload?.category_image::::::::>>>>>>>", payload?.category_image);

                res = await prisma.productCategory.update({
                    where: {
                        id: payload?.product_category_id
                    },
                    data: {
                        // image: `${process.env.PRODUCT_CATEGORY_IMAGE_PATH}/${payload?.filename}`,
                        image: `${payload?.filename}`,
                    }
                })
                console.log("payload?.filename::::::::>>>>>>>", payload?.filename);

            }
            await prisma.adminLog.create({
                data: {
                    note: `Product category image updated by Admin. category: #(${payload?.name})`,
                    field: "productCategory",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async getProductCategoryService(payload: productPaginationSchema) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productCategory: {
                        image: {
                            needs: { image: true },
                            compute(image) {
                                if (image.image)
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}/${image.image}`;
                            },
                        },
                    },
                },
            });

            const conditions: any[] = [];
            let searchWord = '';

            if (payload?.search && payload?.search.trim().length >= 3) {
                searchWord = payload.search.trim();

                conditions.push({
                    OR: [
                        { name: { contains: searchWord, mode: 'insensitive' } },
                        { description: { contains: searchWord, mode: 'insensitive' } },
                        { slug: { contains: searchWord, mode: 'insensitive' } },
                    ],
                });
            }

            if (payload?.status_id) {
                conditions.push({ status_id: payload.status_id });
            } else {
                conditions.push({ deleted_at: payload?.deleted_at });
            }

            if (payload?.dropdown) {
                conditions.push({ parent: null });
            }

            let res;
            if (payload?.page && payload?.rowsPerPage) {
                res = await prisma1.productCategory.findMany({
                    skip: (payload.page - 1) * payload.rowsPerPage,
                    take: payload.rowsPerPage,
                    orderBy: { rank: 'asc' },
                    where: { AND: conditions },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        image: true,
                        status: true,
                        description: true,
                        rank: true,
                        sub_categories: {
                            orderBy: { rank: 'asc' },
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                image: true,
                                status: true,
                                description: true,
                                rank: true,
                                sub_categories: {
                                    orderBy: { rank: 'asc' },
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true,
                                        image: true,
                                        status: true,
                                        description: true,
                                        rank: true,
                                        sub_categories: {
                                            orderBy: { rank: 'asc' },
                                            select: {
                                                id: true,
                                                name: true,
                                                slug: true,
                                                image: true,
                                                status: true,
                                                description: true,
                                                rank: true,
                                                sub_categories: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        _count: { select: { products: true } },
                    }
                });
            } else {
                res = await prisma1.productCategory.findMany({
                    orderBy: { rank: 'asc' },
                    where: { AND: conditions },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        image: true,
                        status: true,
                        description: true,
                        rank: true,
                        sub_categories: {
                            orderBy: { rank: 'asc' },
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                image: true,
                                status: true,
                                description: true,
                                rank: true,
                                sub_categories: {
                                    orderBy: { rank: 'asc' },
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true,
                                        image: true,
                                        status: true,
                                        description: true,
                                        rank: true,
                                        sub_categories: {
                                            orderBy: { rank: 'asc' },
                                            select: {
                                                id: true,
                                                name: true,
                                                slug: true,
                                                image: true,
                                                status: true,
                                                description: true,
                                                rank: true,
                                                sub_categories: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        _count: { select: { products: true } },
                    }
                });
            }

            const total = await prisma.productCategory.count({
                where: { AND: conditions },
            })

            return service_success({ Total: total, Categories: res });
        } catch (error) {
            return service_error(error);
        }
    }

    // async getProductCategoryByIdService(id: number) {
    //     try {
    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 productCategory: {
    //                     image: {
    //                         needs: { image: true },
    //                         compute(image) {
    //                             if (image.image != null && image.image != '' && image.image != undefined) {
    //                                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}/${image.image}`
    //                             }
    //                         },
    //                     },
    //                 }
    //             },
    //         })
    //         const res = await prisma1.productCategory.findFirst({
    //             where: {
    //                 id: Number(id)
    //             },
    //             orderBy: {
    //                 rank: "asc"
    //             },
    //             include: {
    //                 sub_categories: true
    //             }
    //         });
    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getProductCategoryByIdService(id: number, payload: productPaginationSchema) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productCategory: {
                        image: {
                            needs: { image: true },
                            compute(image) {
                                if (image.image != null && image.image != '' && image.image != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}/${image.image}`
                                }
                            },
                        },
                    }
                },
            });

            let conditions = [];
            let searchWord = '';
            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');
                conditions.push({
                    name: {
                        search: searchWord
                    },
                    description: {
                        search: searchWord
                    },
                    slug: {
                        search: searchWord
                    }
                })
            }

            const mainCategory = await prisma1.productCategory.findFirst({
                where: {
                    id: BigInt(id),
                },
                orderBy: {
                    rank: "asc"
                },
                select: {
                    pink_id: true,
                    id: true,
                    name: true,
                    slug: true,
                    parent: true,
                    description: true,
                    image: true,
                    display: true,
                    show_home_page: true,
                    status_id: true,
                    count: true,
                    rank: true,
                    sub_rank: true,
                    parent_one: true,
                    group_code_genesys: true,
                    deleted_at: true,
                    sub_categories: true,
                    _count: {
                        select: {
                            products: true
                        }
                    }
                }
            });
            let subCategories: any;
            if (payload?.page && payload?.rowsPerPage) {
                subCategories = await prisma1.productCategory.findMany({
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        parent: BigInt(id),
                        AND: conditions
                    },
                    orderBy: {
                        rank: 'asc'
                    },
                    select: {
                        pink_id: true,
                        id: true,
                        name: true,
                        slug: true,
                        parent: true,
                        description: true,
                        image: true,
                        display: true,
                        show_home_page: true,
                        status_id: true,
                        count: true,
                        rank: true,
                        sub_rank: true,
                        parent_one: true,
                        group_code_genesys: true,
                        deleted_at: true,
                        sub_categories: true,
                        _count: {
                            select: {
                                products: true
                            }
                        }
                    }
                });
            }
            else {
                subCategories = await prisma1.productCategory.findMany({
                    where: {
                        parent: BigInt(id),
                        AND: conditions
                    },
                    orderBy: {
                        rank: 'asc'
                    },
                    select: {
                        pink_id: true,
                        id: true,
                        name: true,
                        slug: true,
                        parent: true,
                        description: true,
                        image: true,
                        display: true,
                        show_home_page: true,
                        status_id: true,
                        count: true,
                        rank: true,
                        sub_rank: true,
                        parent_one: true,
                        group_code_genesys: true,
                        deleted_at: true,
                        sub_categories: true,
                        _count: {
                            select: {
                                products: true
                            }
                        }
                    }
                });
            }
            const result = {
                ...mainCategory,
                sub_categories: subCategories
            };
            return service_success(result);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductCategoryService(payload: any) {
        // console.log('---> ', payload);
        try {
            if (payload?.name && payload?.slug && payload?.description &&
                payload?.display && payload?.product_category_id) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');


                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.productCategory.count({
                        where: {
                            AND: [
                                {
                                    id: {
                                        notIn: [payload?.product_category_id]
                                    }
                                },
                                {
                                    slug: tempSlug
                                }
                            ]

                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);
                // product_image: [
                //     {
                //       fieldname: 'product_image',
                //       originalname: 'logo-nakshipar.png',
                //       encoding: '7bit',
                //       mimetype: 'image/png',
                //       destination: 'uploads/temporary/',
                //       filename: 'd1d712c5-f175-45ce-8069-6e823c0a4248-.png',
                //       path: 'uploads\\temporary\\d1d712c5-f175-45ce-8069-6e823c0a4248-.png',
                //       size: 27149
                //     }
                //   ],

                const res = await prisma.productCategory.update({
                    where: {
                        id: payload?.product_category_id
                    },
                    data: {
                        // pink_id: payload?.id,
                        name: payload?.name,
                        slug: tempSlug,
                        parent: payload?.parent_id,
                        description: payload?.description,
                        display: payload?.display,
                        show_home_page: payload?.show_home_page,
                        status_id: payload?.status_id
                    }
                });

                return service_success(res);
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductCategoryRankService(payload: any) {
        try {
            if (payload?.rank) {

                if (!isNumber(payload.rank) || +payload.rank === 0) {
                    return service_error("Please enter a valid rank!");
                }

                let getCatRank = await prisma.productCategory.findFirst({
                    where: {
                        id: payload?.product_category_id
                    },
                    select: {
                        id: true,
                        rank: true,
                        parent: true
                    }
                });

                if (+getCatRank?.rank !== +payload?.rank || getCatRank.parent != (payload?.parent_id)) {
                    let oldRank = +getCatRank.rank;
                    let newRank = +payload.rank;
                    let parent_id = getCatRank.parent
                    // let parent_id = +getCatRank.parent.toString()

                    if (parent_id != (payload?.parent_id)) {
                        const update_parent = await prisma.productCategory.update({
                            where: {
                                id: payload?.product_category_id
                            },
                            data: {
                                parent: payload?.parent_id,
                            }
                        });

                        if (update_parent && update_parent?.id) {
                            parent_id = update_parent?.parent;
                            // parent_id = payload?.parent_id ? +(payload?.parent_id.toString()) : null
                        }
                    }

                    let getCatListByParent = await prisma.productCategory.findMany({
                        where: {
                            parent: parent_id
                        },
                        select: {
                            id: true,
                            rank: true,
                        }
                    });

                    if (getCatListByParent && getCatListByParent?.length) {
                        if (newRank > oldRank) {
                            await prisma.productCategory.updateMany({
                                where: {
                                    parent: parent_id,
                                    rank: {
                                        gt: oldRank,
                                        lte: newRank
                                    }
                                },
                                data: {
                                    rank: {
                                        decrement: 1
                                    }
                                }
                            });
                        } else if (newRank < oldRank) {
                            await prisma.productCategory.updateMany({
                                where: {
                                    parent: parent_id,
                                    rank: {
                                        gte: newRank,
                                        lt: oldRank
                                    }
                                },
                                data: {
                                    rank: {
                                        increment: 1
                                    }
                                }
                            });
                        }
                    }

                    let result = await prisma.productCategory.update({
                        where: {
                            id: payload?.product_category_id
                        },
                        data: {
                            rank: payload?.rank,
                        }
                    });
                    await prisma.adminLog.create({
                        data: {
                            note: `Product category rank updated by Admin. category: #(${payload?.product_category_id})`,
                            field: "productCategory",
                            status: "updated"
                        }
                    })
                    return service_success(result);
                }

            } else if (payload?.rank == 0 || payload?.rank == null || payload?.rank == undefined) {
                return service_error("Please enter a valid rank!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    // async updateHomepageCategoryRankService(payload: any) {
    //     try {
    //         const category_id = payload?.category_id;
    //         let newRank = payload?.rank;

    //         const currentModule = await prisma.showHomePageCategory.findUnique({
    //             where: { category_id },
    //         });

    //         const highestRankModule = await prisma.showHomePageCategory.findFirst({
    //             orderBy: { rank: 'desc' },
    //             select: { rank: true },
    //         });

    //         const highestRank = highestRankModule ? highestRankModule.rank : 0;

    //         if (!currentModule) {
    //             const assignedRank = newRank && newRank <= highestRank + 1 ? newRank : highestRank + 1;

    //             if (newRank && newRank <= highestRank) {
    //                 await prisma.showHomePageCategory.updateMany({
    //                     where: {
    //                         rank: {
    //                             gte: newRank,
    //                         },
    //                     },
    //                     data: {
    //                         rank: { increment: 1 },
    //                     },
    //                 });
    //             }

    //             const created = await prisma.showHomePageCategory.create({
    //                 data: {
    //                     category_id,
    //                     rank: assignedRank,
    //                 },
    //             });

    //             return service_success(created);
    //         }

    //         const currentRank = currentModule.rank;
    //         if (currentRank === newRank) {
    //             return service_error("The rank is already set to the desired value.");
    //         }

    //         if (newRank > highestRank) {
    //             newRank = highestRank;
    //         }

    //         if (currentRank < newRank) {
    //             await prisma.showHomePageCategory.updateMany({
    //                 where: {
    //                     rank: {
    //                         gt: currentRank,
    //                         lte: newRank,
    //                     },
    //                 },
    //                 data: {
    //                     rank: { decrement: 1 },
    //                 },
    //             });
    //         } else {
    //             await prisma.showHomePageCategory.updateMany({
    //                 where: {
    //                     rank: {
    //                         gte: newRank,
    //                         lt: currentRank,
    //                     },
    //                 },
    //                 data: {
    //                     rank: { increment: 1 },
    //                 },
    //             });
    //         }

    //         const updated = await prisma.showHomePageCategory.update({
    //             where: { category_id },
    //             data: { rank: newRank },
    //         });

    //         return service_success(updated);

    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async deleteProductCategoryService(payload: { product_category_id: bigint, is_soft_delete: boolean, is_hard_delete: boolean }) {
        try {
            let res = null;
            const get = await prisma.productCategory.findFirst({
                where: {
                    id: payload?.product_category_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Product category deleted by Admin. category: #(${get?.name})`,
                    field: "productCategory",
                    status: "deleted"
                }
            })
            if (payload?.is_hard_delete !== true) {
                res = await prisma.productCategory.update({
                    where: {
                        id: payload?.product_category_id
                    },
                    data: {
                        deleted_at: payload?.is_soft_delete
                    }
                })
            } else {
                res = await prisma.productCategory.delete({
                    where: {
                        id: payload?.product_category_id
                    }
                })

                product_category_file_delete(`${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}`, { deleteImage: `${res?.image}` });
                // prisma.productCategory.deleteMany({
                //     where: {

                //     }
                // })
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteMultipleProductCategoryService(payload: { product_category_ids: [] }) {
        try {
            let totalCategoryDeleted = 0;
            let failedToDelete: number[] = [];

            if (payload?.product_category_ids && payload?.product_category_ids?.length) {
                for (let category_id of payload?.product_category_ids) {
                    let checkProduct = await prisma.productCategory.findFirst({
                        where: {
                            id: category_id
                        },
                        select: {
                            image: true,
                            products: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            }
                        }
                    });

                    if (!checkProduct?.products?.length) {
                        let catDelete = await prisma.productCategory.delete({
                            where: {
                                id: category_id
                            }
                        });

                        if (catDelete?.id) {
                            totalCategoryDeleted++;
                        }

                        if (checkProduct?.image) {
                            product_category_file_delete(`${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}`, { deleteImage: `${checkProduct?.image}` });
                            // product_file_delete(`${process.env.IMAGE_PATH}`, { deleteImage: checkProduct?.image });
                        }

                    }
                    else {
                        failedToDelete.push(category_id);
                    }
                    if (failedToDelete.length) {
                        return service_error(`Cannot delete category(s). One or more categories are linked to products.`);
                    }
                }
            }

            return service_success({ total_deleted_item: totalCategoryDeleted });
        } catch (error) {
            return service_error(error);
        }
    }

    // ########### Product Tag Service ################
    async createProductTagService(payload: createProductTagSchema) {
        try {
            if (payload?.name && payload?.slug && payload?.description) {
                let newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.productTags.count({
                        where: {
                            slug: tempSlug
                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);


                const res = await prisma.productTags.create({
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        description: payload?.description,
                        status_id: payload?.status_id
                    }
                });
                await prisma.adminLog.create({
                    data: {
                        note: `Product tag created by Admin. tag: #(${payload?.name})`,
                        field: "productTags",
                        status: "created"
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please fill up fields carefully!");
            }

        } catch (error) {
            return service_error(error);
        }
    }

    async getProductTagService(payload: productPaginationSchema) {
        try {
            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    name: {
                        search: searchWord
                    },
                    description: {
                        search: searchWord
                    },
                    slug: {
                        search: searchWord
                    }
                })
            }

            if (payload?.status_id) {
                // condition = {
                //     status_id: payload?.status_id
                // };
                conditions.push({
                    status_id: payload?.status_id
                });
            } else {
                // condition = {
                //     deleted_at: payload?.deleted_at
                // };
                conditions.push({
                    deleted_at: payload?.deleted_at
                });
            }

            let query: any = null;
            if (payload?.page && payload?.rowsPerPage) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        description: true,
                        deleted_at: true,
                        status_id: true,
                        _count: {
                            select: {
                                products: true
                            }
                        }
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        description: true,
                        deleted_at: true,
                        status_id: true,
                        _count: {
                            select: {
                                products: true
                            }
                        }
                    }
                }
            }
            const res = await prisma.productTags.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async getProductTagByIdService(id: number) {
        try {
            const res = await prisma.productTags.findFirst({
                where: {
                    id: Number(id)
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductTagService(payload: any) {
        // console.log('---> ', payload);
        try {
            if (payload?.name && payload?.slug && payload?.description && payload?.product_tag_id) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.productTags.count({
                        where: {
                            AND: [
                                {
                                    id: {
                                        notIn: [payload?.product_tag_id]
                                    }
                                },
                                {
                                    slug: tempSlug
                                }
                            ]

                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);

                // product_image: [
                //     {
                //       fieldname: 'product_image',
                //       originalname: 'logo-nakshipar.png',
                //       encoding: '7bit',
                //       mimetype: 'image/png',
                //       destination: 'uploads/temporary/',
                //       filename: 'd1d712c5-f175-45ce-8069-6e823c0a4248-.png',
                //       path: 'uploads\\temporary\\d1d712c5-f175-45ce-8069-6e823c0a4248-.png',
                //       size: 27149
                //     }
                //   ],

                const res = await prisma.productTags.update({
                    where: {
                        id: payload?.product_tag_id
                    },
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        description: payload?.description,
                        status_id: payload?.status_id,
                    }
                });
                await prisma.adminLog.create({
                    data: {
                        note: `Product tag updated by Admin. tag: #(${payload?.name})`,
                        field: "productTags",
                        status: "updated"
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteProductTagService(payload: { product_tag_id: bigint, is_soft_delete: boolean, is_hard_delete: boolean }) {
        try {
            let res = null;

            const get = await prisma.productTags.findFirst({
                where: {
                    id: payload?.product_tag_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Product tag deleted by Admin. tag: #(${get?.name})`,
                    field: "productTags",
                    status: "deleted"
                }
            })

            if (payload?.is_hard_delete !== true) {
                res = await prisma.productTags.update({
                    where: {
                        id: payload?.product_tag_id
                    },
                    data: {
                        deleted_at: payload?.is_soft_delete
                    }
                })
            } else {
                res = await prisma.productTags.delete({
                    where: {
                        id: payload?.product_tag_id
                    }
                })
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteMultipleProductTagService(payload: { product_tag_ids: [] }) {
        try {
            let totalTagDeleted = 0;

            for (let tag_id of payload?.product_tag_ids) {
                let checkProduct = await prisma.productTags.findFirst({
                    where: {
                        id: tag_id
                    },
                    select: {
                        products: {
                            select: {
                                id: true
                            }
                        }
                    }
                });

                if (!checkProduct?.products?.length) {
                    let tagDelete = await prisma.productTags.delete({
                        where: {
                            id: tag_id
                        }
                    });

                    if (tagDelete?.id) {
                        totalTagDeleted++;
                    }

                }
            }

            return service_success({ total_deleted_item: totalTagDeleted });
        } catch (error) {
            return service_error(error);
        }
    }

    // ########### Product Attribute Service ################
    async createProductAttributeService(payload: createProductAttributeSchema) {

        try {
            if (payload?.name && payload?.slug) {
                let newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.productAttribute.count({
                        where: {
                            slug: tempSlug
                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);


                const res = await prisma.productAttribute.create({
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        has_archives: payload?.has_archives
                        // position: payload?.position,
                        // variation: payload?.variation,
                        // visible: payload?.visible
                    }
                });

                let productAttribureId = res.id;

                // if (payload?.values?.length) {
                // for (let team of payload?.values) {
                const tem = await prisma.productAttributeTerm.create({
                    data: {
                        name: "Default",
                        slug: "Default",
                        show_home_page: false,
                        product_attribute_id: productAttribureId
                    }
                });
                // }
                // } else {
                // service_error("Atleast One attribute term is mandatory!");
                // }
                await prisma.adminLog.create({
                    data: {
                        note: `Product attribute created by Admin. attribute: #(${payload?.name})`,
                        field: "productAttribute",
                        status: "created"
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }


    async getProductAttributeService(payload: productPaginationSchema) {
        try {

            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    name: {
                        search: searchWord
                    },
                    slug: {
                        search: searchWord
                    }
                })
            }

            if (payload?.status_id) {
                // condition = {
                //     status_id: payload?.status_id
                // };
                conditions.push({
                    status_id: payload?.status_id
                });
            } else {
                // condition = {
                //     deleted_at: payload?.deleted_at
                // };
                conditions.push({
                    deleted_at: payload?.deleted_at
                });
            }

            let query: any = null;
            if (payload?.page && payload?.rowsPerPage) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        AND: conditions
                    },
                    include: {
                        options: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                show_home_page: true
                                // description: true
                            }
                        }
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    include: {
                        options: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                show_home_page: true
                                // description: true
                            }
                        }
                    }
                }
            }
            const res = await prisma.productAttribute.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async getProductAttributeByIdService(id: number, queries: any) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productTermImage: {
                        image: {
                            needs: { image: true },
                            compute(src) {
                                if (src.image != null && src.image != '' && src.image != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.TERM_IMAGE_PATH}/${src.image}`
                                }
                            },
                        },
                    }
                },
            })

            // let conditions = [];
            // // let condition = null;
            // let searchWord = '';

            // if (queries?.search) {
            //     var str = (queries?.search).trim();
            //     var newStr = str.split(" ");
            //     searchWord = newStr.join(' & ');


            //     conditions.push({
            //         name: {
            //             search: searchWord
            //         },
            //         description: {
            //             search: searchWord
            //         },
            //         slug: {
            //             search: searchWord
            //         }
            //     })
            // }

            const res = await prisma1.productAttribute.findFirst({
                where: {
                    id: Number(id)
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    visible: true,
                    variation: true,
                    has_archives: true,
                    status_id: true,
                    deleted_at: true,
                    options: {
                        orderBy: {
                            rank: 'asc',
                        },
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            description: true,
                            show_home_page: true,
                            term_rank: true,
                            rank: true,
                            status_id: true,
                            productTermImage: {
                                select: {
                                    image: true,
                                    term_id: true
                                }
                            },
                            _count: {
                                select: {
                                    productTerms: true,
                                    ProductVariationToProductTerm: true,
                                }
                            }
                        },

                    }
                }
            });
            if (res?.options) {
                res.options = res.options.sort((a, b) => {
                    if (a.rank === 0 && b.rank !== 0) return 1;
                    if (b.rank === 0 && a.rank !== 0) return -1;
                    return a.rank - b.rank;
                });
            }
            //console.log('res is --------->>>>>>>>>>',res)
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductAttributeService(payload: any) {
        // console.log('---> ', payload);
        try {
            if (payload?.name && payload?.slug && payload?.product_attribute_id) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.productAttribute.count({
                        where: {
                            AND: [
                                {
                                    id: {
                                        notIn: [payload?.product_attribute_id]
                                    }
                                },
                                {
                                    slug: tempSlug
                                }
                            ]
                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);

                // product_image: [
                //     {
                //       fieldname: 'product_image',
                //       originalname: 'logo-nakshipar.png',
                //       encoding: '7bit',
                //       mimetype: 'image/png',
                //       destination: 'uploads/temporary/',
                //       filename: 'd1d712c5-f175-45ce-8069-6e823c0a4248-.png',
                //       path: 'uploads\\temporary\\d1d712c5-f175-45ce-8069-6e823c0a4248-.png',
                //       size: 27149
                //     }
                //   ],


                const res = await prisma.productAttribute.update({
                    where: {
                        id: payload?.product_attribute_id
                    },
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        has_archives: payload?.has_archives,
                        status_id: payload?.status_id,
                    }
                });

                // if (payload?.values && payload?.values?.length) {
                //     let productAttribureId = res.id;
                //     for (let team of payload?.values) {
                //         const tem = await prisma.productAttributeTerm.create({
                //             data: {
                //                 name: team.name,
                //                 slug: team.slug,
                //                 product_attribute_id: productAttribureId
                //             }
                //         });
                //     }
                // }
                await prisma.adminLog.create({
                    data: {
                        note: `Product attribute updated by Admin. attribute: #(${payload?.name})`,
                        field: "productAttribute",
                        status: "updated"
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteProductAttributeService(payload: { product_attribute_id: bigint, is_soft_delete: boolean, is_hard_delete: boolean }) {
        try {
            let res = null;

            if (payload?.is_hard_delete !== true) {
                res = await prisma.productAttribute.update({
                    where: {
                        id: payload?.product_attribute_id
                    },
                    data: {
                        deleted_at: payload?.is_soft_delete
                    }
                })
            } else {
                res = await prisma.productAttribute.delete({
                    where: {
                        id: payload?.product_attribute_id
                    }
                })
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteProductAttrHard(payload: { product_attribute_id: string[] }) {
        try {
            let deleteArr: number[] = [];
            for (let p = 0; p < payload.product_attribute_id.length; p++) {

                const get = await prisma.productAttributeTerm.findFirst({
                    where: {
                        product_attribute_id: +payload.product_attribute_id[p]
                    }
                })
                await prisma.adminLog.create({
                    data: {
                        note: `Product attribute deleted by Admin. attribute: #(${get?.name})`,
                        field: "productAttribute",
                        status: "deleted"
                    }
                })
                const resAttV = await prisma.productAttributeTerm.findFirst({
                    where: {
                        product_attribute_id: +payload.product_attribute_id[p]
                    },
                    select: {
                        productTerms: {
                            select: {
                                product: true
                            }
                        }
                    }
                });
                console.log("resAttV", resAttV)
                if (!resAttV?.productTerms?.length) {
                    deleteArr.push(+payload.product_attribute_id[p]);
                }
            }
            if (deleteArr?.length) {
                console.log("deleteArr", deleteArr);
                const delRes = await prisma.productAttribute.deleteMany({
                    where: {
                        id: {
                            in: deleteArr
                        }
                    },
                });
                if (delRes && delRes?.count) {
                    return service_success("Deleted Recode " + delRes?.count);
                }
            }
            return service_success("Delete Recode Successfully");
        } catch (error) {
            return service_error(error);
        }
    }

    async updateTermRankService(payload: any) {
        try {
            if (!payload?.rank || !isNumber(payload.rank) || +payload.rank <= 0) {
                return service_error("Please enter a valid rank!");
            }

            const term = await prisma.productAttributeTerm.findFirst({
                where: {
                    id: payload.term_id
                },
                select: {
                    id: true,
                    rank: true,
                    product_attribute_id: true
                }
            });

            if (!term) {
                return service_error("Term not found.");
            }

            const oldRank = term.rank === 0 ? 0 : +term.rank; // 0 means "unranked"
            const newRank = +payload.rank;
            const parentId = term.product_attribute_id;

            // CASE 1: Term is currently unranked (rank = 0)
            if (oldRank === 0) {
                await prisma.productAttributeTerm.updateMany({
                    where: {
                        product_attribute_id: parentId,
                        rank: {
                            gte: newRank
                        }
                    },
                    data: {
                        rank: {
                            increment: 1
                        }
                    }
                });

                const updatedTerm = await prisma.productAttributeTerm.update({
                    where: { id: payload.term_id },
                    data: { rank: newRank }
                });

                await prisma.adminLog.create({
                    data: {
                        note: `Product attribute term rank set by Admin (was 0). Term ID: ${payload.term_id}`,
                        field: "productAttributeOption",
                        status: "updated"
                    }
                });

                return service_success(updatedTerm);
            }

            // CASE 2: New rank is same as old rank
            if (newRank === oldRank) {
                return service_error("Rank has not changed.");
            }

            // CASE 3: Rank has changed (shift other terms accordingly)
            if (newRank > oldRank) {
                await prisma.productAttributeTerm.updateMany({
                    where: {
                        product_attribute_id: parentId,
                        rank: {
                            gt: oldRank,
                            lte: newRank
                        }
                    },
                    data: {
                        rank: {
                            decrement: 1
                        }
                    }
                });
            } else if (newRank < oldRank) {
                await prisma.productAttributeTerm.updateMany({
                    where: {
                        product_attribute_id: parentId,
                        rank: {
                            gte: newRank,
                            lt: oldRank
                        }
                    },
                    data: {
                        rank: {
                            increment: 1
                        }
                    }
                });
            }

            const updatedTerm = await prisma.productAttributeTerm.update({
                where: { id: payload.term_id },
                data: { rank: newRank }
            });

            await prisma.adminLog.create({
                data: {
                    note: `Product attribute term rank updated by Admin. Term ID: ${payload.term_id}`,
                    field: "productAttributeOption",
                    status: "updated"
                }
            });

            return service_success(updatedTerm);
        } catch (error) {
            return service_error(error);
        }
    }


    async deleteProductAttrTermHard(payload: { product_attribute_id: string[] }) {
        try {
            let deleteArr: number[] = [];
            for (let p = 0; p < payload.product_attribute_id.length; p++) {
                const get = await prisma.productAttributeTerm.findFirst({
                    where: {
                        product_attribute_id: +payload.product_attribute_id[p]
                    }
                });

                await prisma.adminLog.create({
                    data: {
                        note: `Product attribute term deleted by Admin. name: #(${get?.name})`,
                        field: "productAttributeTerm",
                        status: "deleted"
                    }
                });

                deleteArr.push(+payload.product_attribute_id[p]);
            }

            if (deleteArr.length) {
                console.log("deleteArr", deleteArr);
                const delRes = await prisma.productAttributeTerm.deleteMany({
                    where: {
                        id: {
                            in: deleteArr
                        }
                    },
                });

                if (delRes && delRes.count) {
                    return service_success("Attribute Terms deleted successfully. Total: " + delRes.count);
                }
            }

            return service_success("No Attribute Terms were deleted.");
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
                return service_error("One or more attribute terms are associated with products and cannot be deleted.");
            }
            return service_error(error);
        }
    }
    async getProductsByAttributeIdService(attribute_id: string) {
        try {
            const prisma1 = prisma.$extends({
                result: {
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
                },
            })

            const attributeDate = await prisma1.productAttributeTerm.findFirst({
                where: {
                    id: BigInt(attribute_id)
                },
                select: {
                    id: true,
                    name: true,
                    productTerms: {
                        select: {
                            product: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    price: true,
                                    regular_price: true,
                                    sale_price: true,
                                    itemCode: true,
                                    images: {
                                        orderBy: {
                                            display_rank: "asc"
                                        },
                                        select: {
                                            id: true,
                                            name: true,
                                            src: true,
                                            main_image: true,
                                        }
                                    },
                                    variations: {
                                        select: {
                                            id: true,
                                            price: true,
                                            regular_price: true,
                                            sale_price: true,
                                            itemCode: true
                                        }
                                    }
                                }
                            }
                        }
                    }

                }
            });
            return service_success(attributeDate)
        } catch (error) {
            return service_error(error);
        }
    }

    // ########### Product Attribute Term Service ################
    async createProductAttributeTermService(payload: createProductAttributeTermSchema) {
        try {
            if (payload?.name && payload?.slug && payload?.product_attribute_id) {
                let newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.productAttributeTerm.count({
                        where: {
                            slug: tempSlug
                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);

                const res = await prisma.productAttributeTerm.create({
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        product_attribute_id: payload?.product_attribute_id,
                        description: payload?.description,
                        show_home_page: payload?.show_home_page ? payload?.show_home_page : false,
                        menu_order: payload?.menu_order ? payload?.menu_order : 0,
                    }
                });

                const productAttributeTermId = res.id;
                await prisma.adminLog.create({
                    data: {
                        note: `Product attribute term created by Admin. name: ${payload?.name}`,
                        field: "productAttributeTerm",
                        status: "created"
                    }
                })
                return service_success({ productAttributeTermId });
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateProductAttributeTermService(payload: any) {
        // console.log('---> ', payload);
        try {
            if (payload?.name && payload?.slug && payload?.product_attribute_id && payload?.product_attribute_term_id) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.productAttributeTerm.count({
                        where: {
                            AND: [
                                {
                                    id: {
                                        notIn: [payload?.product_attribute_term_id]
                                    }
                                },
                                {
                                    slug: tempSlug
                                }
                            ]

                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);

                const res = await prisma.productAttributeTerm.update({
                    where: {
                        id: payload?.product_attribute_term_id
                    },
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        product_attribute_id: payload?.product_attribute_id,
                        description: payload?.description,
                        show_home_page: payload?.show_home_page ? payload?.show_home_page : false,
                        // menu_order: payload?.menu_order,
                        status_id: payload?.status_id,
                    }
                });
                setImmediate(async () => {
                    try {
                        await indexAllProducts();
                        await indexCategoryBrandRanking();
                        console.log("All products reindexed");
                    } catch (e) {
                        console.error("Reindex failed", e);
                    } finally {
                        this.AllProductsReindexRunning = false;
                    }
                });

                await prisma.adminLog.create({
                    data: {
                        note: `Product attribute term updated by Admin. name: ${payload?.name}`,
                        field: "productAttributeTerm",
                        status: "updated"
                    }
                })
                return service_success(res);
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteProductAttributeTermService(payload: { product_attribute_term_id: bigint, is_soft_delete: boolean, is_hard_delete: boolean }) {
        try {
            let res = null;

            if (payload?.is_hard_delete !== true) {
                res = await prisma.productAttributeTerm.update({
                    where: {
                        id: payload?.product_attribute_term_id
                    },
                    data: {
                        deleted_at: payload?.is_soft_delete
                    }
                })
            } else {
                res = await prisma.productAttributeTerm.delete({
                    where: {
                        id: payload?.product_attribute_term_id
                    }
                })
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    //################################## Client side listing APIs Service Function ##########################
    private categoryBrandReindexRunning = false;
    private AllProductsReindexRunning = false;

    async getProductListService(payload: any, queries: any, userId?: bigint) {
        try {
            // console.log('queries:::::: ', queries);
            const prisma1 = prisma.$extends({
                result: {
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
                    product: {
                        price: {
                            needs: { price: true },
                            compute(product) {
                                return +(product?.price);
                            }
                        },
                        average_rating: {
                            needs: { average_rating: true },
                            compute(product) {
                                return product?.average_rating ? +(product?.average_rating) : 0
                            }
                        },
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        },
                        isInWishlist: {
                            needs: { id: true },
                            async compute(product) {
                                if (!userId) {
                                    return false;
                                } else {
                                    const wish = await prisma.userWishList.findFirst({
                                        where: { user_id: userId, product_id: product?.id, list_type: 'WISHLIST' },
                                        select: { id: true }
                                    });
                                    return !!wish;
                                }
                            }
                        }

                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    }
                },
            })

            let query: any = null;
            let initialCondition: any = [];
            let conditions = [];
            const productIdsByTerm = [];

            let productIdsByBreed = [];
            let productIdsByPackSize = [];
            let productIdsByBrand = [];

            let filteredProducts = null;
            let giveFilter = payload?.giveFilter ? payload?.giveFilter : false;

            let searchWord = '';
            let searchedProductIds = [];
            // ----------------------------
            // SEARCH LOGIC (SAFE VERSION)
            // ----------------------------
            let finalProductIds = null;

            if (queries?.search) {
                let keywords = [];
                let foundTermIds = [];

                let andProductIds = new Set();
                let orAttrProductIds = new Set();
                let orCategoryProductIds = new Set();
                let orNameProductIds = new Set();

                // STEP-1: Process keywords
                let str = queries.search.trim();
                let sanitizedStr = str.replace(/[&|\\$%@"`*+><!^()]/g, "");
                keywords = sanitizedStr.replace(/\s+/g, " ").split(" ");

                // -----------------------------------------
                // STEP-2: AND SEARCH (full string matching)
                // -----------------------------------------
                let andSearchTerm = keywords.join(" & ");

                // Product AND match
                let andProducts = await prisma1.product.findMany({
                    where: {
                        OR: [
                            { name: { search: andSearchTerm, mode: "insensitive" } },
                            { slug: { search: andSearchTerm, mode: "insensitive" } }
                        ],
                        status_id: 1,
                    },
                    select: { id: true }
                });
                andProducts.forEach(p => andProductIds.add(p.id));

                // Category AND match
                let andCategory = await prisma.productCategory.findMany({
                    where: {
                        slug: { search: andSearchTerm, mode: "insensitive" },
                        status_id: 1
                    },
                    select: {
                        products: { select: { id: true } }
                    }
                });
                andCategory.forEach(c =>
                    c.products.forEach(p => andProductIds.add(p.id))
                );

                // Attribute term AND match
                let andTerms = await prisma.productAttributeTerm.findMany({
                    where: {
                        slug: { search: andSearchTerm, mode: "insensitive" },
                        status_id: 1
                    },
                    select: { id: true }
                });

                for (let term of andTerms) {
                    foundTermIds.push(term.id);

                    let attrData = await prisma.productAttributeTerm.findFirst({
                        where: { id: term.id },
                        select: { product_attribute: { select: { variation: true } } }
                    });

                    if (attrData.product_attribute.variation) {
                        let list = await prisma.productVariationToProductTerm.findMany({
                            where: { term_variation_id: term.id },
                            select: { product_veiration: { select: { product_id: true } } }
                        });
                        list.forEach(o => andProductIds.add(o.product_veiration.product_id));
                    } else {
                        let list = await prisma.productToProductTerm.findMany({
                            where: { term_id: term.id },
                            select: { product_id: true }
                        });
                        list.forEach(o => andProductIds.add(o.product_id));
                    }
                }

                // -----------------------------------------------------
                // STEP-3: IF AND results exist, choose them (no return!!)
                // -----------------------------------------------------
                if (andProductIds.size > 0) {
                    finalProductIds = Array.from(andProductIds);
                } else {
                    // -----------------------------------------
                    // STEP-4: OR SEARCH (Keyword by keyword)
                    // PRIORITY:
                    // 1️⃣ Attribute Terms
                    // 2️⃣ Category
                    // 3️⃣ Product Name/Slug
                    // -----------------------------------------

                    for (let term of keywords) {
                        // 1️⃣ Attribute Terms
                        let terms = await prisma.productAttributeTerm.findMany({
                            where: {
                                slug: { search: term, mode: "insensitive" },
                                status_id: 1
                            },
                            select: { id: true }
                        });

                        for (let t of terms) {
                            let attrData = await prisma.productAttributeTerm.findFirst({
                                where: { id: t.id },
                                select: { product_attribute: { select: { variation: true } } }
                            });

                            if (attrData.product_attribute.variation) {
                                let list = await prisma.productVariationToProductTerm.findMany({
                                    where: { term_variation_id: t.id },
                                    select: { product_veiration: { select: { product_id: true } } }
                                });

                                list.forEach(o => orAttrProductIds.add(o.product_veiration?.product_id));
                            } else {
                                let list = await prisma.productToProductTerm.findMany({
                                    where: { term_id: t.id },
                                    select: { product_id: true }
                                });
                                list.forEach(o => orAttrProductIds.add(o?.product_id));
                            }
                        }

                        // 2️⃣ Category
                        let cat = await prisma.productCategory.findMany({
                            where: {
                                slug: { search: term, mode: "insensitive" },
                                status_id: 1
                            },
                            select: { products: { select: { id: true } } }
                        });

                        cat.forEach(c =>
                            c.products.forEach(p => orCategoryProductIds.add(p.id))
                        );

                        // 3️⃣ Product Name / Slug
                        let prod = await prisma1.product.findMany({
                            where: {
                                OR: [
                                    { name: { search: term, mode: "insensitive" } },
                                    { slug: { search: term, mode: "insensitive" } }
                                ],
                                status_id: 1,
                            },
                            select: { id: true }
                        });
                        prod.forEach(p => orNameProductIds.add(p.id));
                    }

                    // PICK PRIORITY
                    if (orAttrProductIds.size > 0)
                        finalProductIds = Array.from(orAttrProductIds);
                    else if (orCategoryProductIds.size > 0)
                        finalProductIds = Array.from(orCategoryProductIds);
                    else
                        finalProductIds = Array.from(orNameProductIds);
                }
            }

            // --------------------------------------------
            // OUTSIDE SEARCH: Final push to conditions
            // --------------------------------------------
            finalProductIds = Array.from(finalProductIds)
                .filter((id): id is number | bigint | string =>
                    id !== undefined &&
                    id !== null &&
                    (typeof id === "number" || typeof id === "bigint" || typeof id === "string")
                )
                .map(id => BigInt(id));
            console.log("finalProductIds++++++++", finalProductIds);

            if (finalProductIds && finalProductIds.length > 0) {
                searchedProductIds.push(...finalProductIds);
                conditions.push({ id: { in: finalProductIds } });
            }

            if (!giveFilter) {
                if (payload?.category_ids && payload?.category_ids.length) {
                    if (queries?.search) {
                        conditions.push({
                            categories: {
                                some: {

                                    id: {
                                        in: [...payload?.category_ids]
                                    },
                                }
                            }
                        })
                    } else {
                        conditions.push({
                            categories: {
                                some: {
                                    id: {
                                        in: [...payload?.category_ids]
                                    }
                                }
                            }
                        })
                    }
                }

                if (payload?.min_price && payload?.max_price) {
                    const minString = payload.min_price.toString();
                    const maxString = payload.max_price.toString();

                    conditions.push({
                        OR: [
                            {
                                AND: [
                                    {
                                        min_price: {
                                            gte: minString,
                                        },
                                    },
                                    {
                                        max_price: {
                                            lte: maxString,
                                        },
                                    },
                                ],
                            },
                        ],
                    });
                }

                if (payload?.out_of_stock) {
                    conditions.push({
                        stock_status_id: 1
                    });
                }


                if (payload?.attribute_term_ids && payload?.attribute_term_ids.length) {
                    let attribute_term_ids = payload?.attribute_term_ids;

                    // get data with variation checking
                    for (let termId of attribute_term_ids) {
                        let attributeCheck = await prisma.productAttributeTerm.findFirst({
                            where: {
                                id: termId
                            },
                            select: {
                                product_attribute: {
                                    select: {
                                        id: true,
                                        slug: true,
                                        variation: true
                                    }
                                }
                            }
                        });
                        console.log("attributeCheck+++++++", attributeCheck);

                        if (attributeCheck?.product_attribute && (attributeCheck?.product_attribute?.variation === true)) {
                            let ops = await prisma.productVariationToProductTerm.findMany({
                                where: {
                                    // term_variation_id: {
                                    //     in: [...payload?.attribute_term_ids, mainAttributeId]
                                    // }
                                    term_variation_id: termId
                                },
                                select: {
                                    product_veiration: {
                                        select: {
                                            product_id: true
                                        }
                                    }
                                }
                            });

                            for (let op of ops) {
                                if (op?.product_veiration && op?.product_veiration?.product_id) {
                                    let variationCheck = await prisma.product.findFirst({
                                        where: {
                                            id: op?.product_veiration?.product_id
                                        },
                                        select: {
                                            variations: true
                                        }
                                    });

                                    if (variationCheck?.variations?.length) {
                                        if (attributeCheck?.product_attribute?.slug === 'breed') {
                                            productIdsByBreed.push(op?.product_veiration?.product_id);
                                        } else if (attributeCheck?.product_attribute?.slug === 'brand') {
                                            productIdsByBrand.push(op?.product_veiration?.product_id);
                                        } else if (attributeCheck?.product_attribute?.slug === 'packsize') {
                                            productIdsByPackSize.push(op?.product_veiration?.product_id);
                                        } else {
                                            productIdsByTerm.push(op?.product_veiration?.product_id);
                                        }
                                        // productIdsByTerm.push(op?.product_veiration?.product_id);

                                    }
                                }
                            }
                        } else {
                            let ops = await prisma.productToProductTerm.findMany({
                                where: {
                                    term_id: termId
                                },
                                select: {
                                    product_id: true
                                }
                            });

                            for (let op of ops) {
                                if (op?.product_id) {
                                    if (attributeCheck?.product_attribute?.slug === 'breed') {
                                        productIdsByBreed.push(op?.product_id);
                                    } else if (attributeCheck?.product_attribute?.slug === 'brand') {
                                        productIdsByBrand.push(op?.product_id);
                                    } else if (attributeCheck?.product_attribute?.slug === 'packsize') {
                                        productIdsByPackSize.push(op?.product_id);
                                    } else {
                                        productIdsByTerm.push(op?.product_id);
                                    }
                                    // productIdsByTerm.push(op?.product_id);
                                }
                            }

                        }
                    }


                    let uniqueProductIdsByBrand = Array.from(new Set(productIdsByBrand));
                    let uniqueProductIdsByBreed = Array.from(new Set(productIdsByBreed));
                    let uniqueProductIdsByPackSize = Array.from(new Set(productIdsByPackSize));

                    let uniqueProductIds = Array.from(new Set(productIdsByTerm));

                    let allArrays = [
                        uniqueProductIdsByBrand,
                        uniqueProductIdsByBreed,
                        uniqueProductIdsByPackSize,
                        uniqueProductIds
                    ];

                    const nonEmptyArrays = allArrays.filter(arr => arr.length > 0).flat();
                    const attributeSet = new Set(nonEmptyArrays);
                    const filteredProductIds = searchedProductIds.filter(id => attributeSet.has(id));

                    conditions = [];
                    conditions.push({
                        id: {
                            in: [...filteredProductIds]
                        }
                    })
                }

                if (payload?.rowsPerPage && payload?.page) {
                    query = {
                        skip: (payload?.page - 1) * payload?.rowsPerPage,
                        take: payload?.rowsPerPage,
                        where: {
                            AND: conditions,
                            status_id: 1,
                            // price: {
                            //     gt: 0
                            // }
                        },
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            average_rating: true,
                            menu_order: true,
                            rating_count: true,
                            sale_price: true,
                            discount_amount: true,
                            max_price: true,
                            min_price: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                            bundle_enable: true,
                            bundle: {
                                orderBy: {
                                    bundle_size: "desc"
                                },
                                select: {
                                    id: true,
                                    bundle_size: true,
                                    discount_type: true,
                                    amount: true,
                                    Product: {
                                        select: {
                                            id: true,
                                            price: true,
                                            regular_price: true,
                                            sale_price: true,
                                            discount_amount: true
                                        }
                                    }
                                }
                            },
                            stock_quantity: true,
                            total_stock_quantity: true,
                            stock_status_id: true,
                            type: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            // description: true,
                            status: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            categories: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            attributes: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    options: {
                                        select: {
                                            id: true,
                                            name: true,
                                            // slug: true,
                                            // count: true
                                        }
                                    }
                                }
                            },
                            tags: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            variations: {
                                orderBy: {
                                    display_rank: 'asc'
                                },
                                select: {
                                    id: true,
                                    description: true,
                                    price: true,
                                    sale_price: true,
                                    stock_quantity: true,
                                    discount_amount: true,
                                    discount: {
                                        select: {
                                            title: true,
                                            enable: true,
                                            DiscountRange: {
                                                select: {
                                                    type: true,
                                                    value: true
                                                }
                                            },
                                            DiscountRuleLimit: {
                                                select: {
                                                    valid_from: true,
                                                    valid_to: true
                                                }
                                            }
                                        }
                                    },
                                    display_rank: true,
                                    attributes: {
                                        select: {
                                            id: true,
                                            name: true,
                                        }
                                    },
                                    image: true
                                }
                            },
                            images: {
                                orderBy: {
                                    main_image: "desc"
                                },
                                select: {
                                    id: true,
                                    src: true,
                                    name: true,
                                    // alt: true
                                },
                            },
                            isInWishlist: true
                        },
                        orderBy: [
                            {
                                total_stock_quantity: 'desc'
                            },
                            {
                                menu_order: "asc"
                            },
                            // {
                            //     name: "asc"
                            // }
                        ]
                    }
                } else {
                    query = {
                        where: {
                            AND: conditions,
                            status_id: 1,
                            // price: {
                            //     gt: 0
                            // },
                            stock_quantity: {
                                gt: 0
                            }
                        },
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            average_rating: true,
                            menu_order: true,
                            rating_count: true,
                            sale_price: true,
                            discount_amount: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                            bundle_enable: true,
                            bundle: {
                                orderBy: {
                                    bundle_size: "desc"
                                },
                                select: {
                                    id: true,
                                    bundle_size: true,
                                    discount_type: true,
                                    amount: true,
                                    Product: {
                                        select: {
                                            id: true,
                                            price: true,
                                            regular_price: true,
                                            sale_price: true,
                                            discount_amount: true
                                        }
                                    }
                                }
                            },
                            stock_quantity: true,
                            total_stock_quantity: true,
                            stock_status_id: true,
                            type: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            // description: true,
                            status: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            categories: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            attributes: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    options: {
                                        select: {
                                            id: true,
                                            name: true,
                                            // slug: true,
                                            // count: true
                                        }
                                    }
                                }
                            },
                            tags: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            variations: {
                                orderBy: {
                                    display_rank: 'asc'
                                },
                                select: {
                                    id: true,
                                    description: true,
                                    price: true,
                                    sale_price: true,
                                    discount_amount: true,
                                    discount: {
                                        select: {
                                            title: true,
                                            enable: true,
                                            DiscountRange: {
                                                select: {
                                                    type: true,
                                                    value: true
                                                }
                                            },
                                            DiscountRuleLimit: {
                                                select: {
                                                    valid_from: true,
                                                    valid_to: true
                                                }
                                            }
                                        }
                                    },
                                    stock_quantity: true,
                                    attributes: {
                                        select: {
                                            id: true,
                                            name: true,
                                        }
                                    },
                                    image: true
                                }
                            },
                            images: {
                                orderBy: {
                                    main_image: "desc"
                                },
                                select: {
                                    id: true,
                                    src: true,
                                    name: true,
                                    // alt: true
                                }
                            },
                            isInWishlist: true
                        },
                        orderBy: [
                            {
                                total_stock_quantity: 'desc'
                            },
                            {
                                menu_order: "asc"
                            },
                            // {
                            //     name: "asc"
                            // }
                        ]


                    }
                }
                if (payload?.sorting) {
                    if (payload?.sorting === "latest") {
                        // console.log("hell/o::::");
                        query.orderBy = [
                            {
                                date_created: "desc"
                            },
                            {
                                total_stock_quantity: "desc"
                            },
                        ]
                    } else if (payload?.sorting === "default") {
                        query.orderBy = [
                            {
                                total_stock_quantity: "desc"
                            },
                            { id: "desc" },
                        ]
                    } else if (payload?.sorting === "averageRating") {
                        query.orderBy = [
                            {
                                average_rating: "desc"
                            },
                            {
                                total_stock_quantity: "desc"
                            },
                            // { id: "desc" }
                        ]
                    }
                    else if (payload?.sorting === "highPrice") {
                        query.orderBy = [
                            // {
                            //     stock_status_id: "asc"
                            // },
                            {
                                price: "desc"
                            },
                            {
                                total_stock_quantity: "desc"
                            },
                            // { id: "desc" },
                        ]
                    } else if (payload?.sorting === "lowPrice") {
                        query.orderBy = [
                            // {
                            //     stock_status_id: "asc"
                            // },
                            {
                                price: "asc"
                            },
                            {
                                total_stock_quantity: "desc"
                            },
                            // { id: "desc" },
                        ]
                    }
                }

                const rawProducts: any = await prisma1.product.findMany(query);
                const res = await Promise.all(
                    rawProducts.map(async (prod: any) => {
                        const isInWishlist = await prod.isInWishlist;
                        return {
                            ...prod,
                            isInWishlist
                        };
                    })
                );

                res.sort((a, b) => {
                    const aOutOfStock = (a.total_stock_quantity ?? 0) <= 0;
                    const bOutOfStock = (b.total_stock_quantity ?? 0) <= 0;

                    if (aOutOfStock && !bOutOfStock) return 1;
                    if (!aOutOfStock && bOutOfStock) return -1;
                    switch (payload?.sorting) {
                        case "latest":
                            return new Date(b.date_created).getTime() - new Date(a.date_created).getTime();
                        case "averageRating":
                            return (b.average_rating ?? 0) - (a.average_rating ?? 0);
                        case "highPrice":
                            return (b.max_price ?? 0) - (a.max_price ?? 0);
                        case "lowPrice":
                            return (a.min_price ?? 0) - (b.min_price ?? 0);
                        default:
                            const stockDiff = (b.total_stock_quantity ?? 0) - (a.total_stock_quantity ?? 0);
                            if (stockDiff !== 0) return stockDiff;
                            return Number(b.id ?? 0) - Number(a.id ?? 0);
                    }
                });
                let buy_get_qtys = await orderService.fetchBuyGetQtysList();
                if (res && buy_get_qtys?.length) {
                    const now = new Date();
                    (res as any[]).forEach(product => {
                        product.buyXGetY = null;
                        for (const offer of buy_get_qtys) {
                            const found = offer.inList.some((id: bigint | number | string) =>
                                id.toString() === product.id.toString()
                            );

                            if (found) {
                                const validFrom = offer?.valid_from ? startOfDay(new Date(offer.valid_from)) : startOfDay(new Date());
                                const validTo = offer?.valid_to ? endOfDay(new Date(offer.valid_to)) : endOfDay(new Date("9999-12-31T00:00:00Z"));
                                if (validFrom) validFrom.setHours(0, 0, 0, 0);

                                const isWithinDateRange =
                                    (!validFrom || now >= validFrom) && (!validTo || now <= validTo);

                                if (isWithinDateRange) {
                                    product.buyXGetY = {
                                        buy_q: offer.buy_qty,
                                        get_q: offer.get_qty,
                                        title: offer.title || "Buy X Get Y",
                                        enable: offer.enable,
                                        valid_from: validFrom,
                                        valid_to: validTo,
                                    };
                                }
                                break;
                            }
                        }
                    });
                } else if (res) {
                    (res as any).buyXGetY = null;
                }
                if (res && res?.length) {
                    for (let product of res) {
                        if (product?.variations && product?.variations?.length) {
                            if (product?.type?.title == "Simple Product") {
                                product.variations = []
                            }
                            if (product?.bundle_enable === false) {
                                product.bundle = []
                            }
                            else {
                                const modPrice = product?.variations.map((item: any) => ({
                                    ...item,
                                    price: parseFloat(item.price ? item.price : "0"),
                                    sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : item.discount_amount : "0")
                                }));

                                modPrice.sort((a: any, b: any) => {
                                    let aa: number;
                                    let bb: number;
                                    if (+a?.sale_price) {
                                        aa = +a?.sale_price
                                    } else {
                                        aa = +a?.price
                                    };

                                    if (+b?.sale_price) {
                                        bb = +b?.sale_price
                                    } else {
                                        bb = +b?.price
                                    };
                                    return aa - bb;
                                })
                            }
                        }
                        else if (product?.bundle && product?.bundle?.length) {
                            for (const bundles of product?.bundle) {
                                if (bundles?.discount_type && bundles?.amount) {
                                    if (bundles?.discount_type === "parsentage") {
                                        const discount = bundles?.amount
                                        const price = bundles?.Product?.price
                                        const discount_amount = (price - (price * discount) / 100).toFixed(2)
                                        bundles.Product.sale_price = discount_amount
                                        bundles.Product.discount_amount = new Decimal(discount_amount)
                                    } else {
                                        const discount = bundles?.amount
                                        const price = bundles?.Product?.price
                                        const discount_amount = ((price) - (discount)).toFixed(2)
                                        bundles.Product.sale_price = discount_amount
                                        bundles.Product.discount_amount = new Decimal(discount_amount)
                                    }
                                }
                            }
                        }
                    }
                }


                const totalProducts = await prisma1.product.count({
                    where: {
                        AND: conditions,
                        status_id: 1,
                        // price: {
                        //     gt: 0
                        // }
                    }
                });

                let totalPage = (totalProducts >= payload?.rowsPerPage) ? +(Math.ceil(totalProducts / payload?.rowsPerPage)) : 1;
                let page_string = `Showing Products ${totalProducts} Result`;

                let result: any = await Promise.all(
                    res.map(async (r: any, i: any) => {
                        let rating = 0;
                        let getProductRatingData = await prisma.userReview.findMany({
                            where: {
                                product_id: r?.id
                            },
                            select: {
                                item_rating: true
                            }
                        });

                        if (getProductRatingData.length) {
                            let ratingCul = 0;
                            for (let rating of getProductRatingData) {
                                ratingCul += +rating?.item_rating;
                            }

                            rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

                            r.rating_count = +(rating).toFixed(1);
                        }

                        let attributes = await Promise.all(r.attributes.map(async (a: any, j: any) => {

                            let options = await prisma1.productToProductTerm.findMany({
                                where: {
                                    product_id: r.id,
                                    attribute_id: a.id
                                },
                                select: {
                                    term: {
                                        select: {
                                            id: true,
                                            name: true
                                        }
                                    }
                                }
                            });

                            let customOptions: { id: bigint; name: string; }[] = [];

                            options.map((op: any) => {
                                customOptions.push({
                                    id: op.term.id,
                                    name: op.term.name
                                });
                            })

                            a.options = customOptions;
                            return a;
                        }));

                        r.attributes = attributes;
                        let allVaraition = await Promise.all(r!.variations.map(async (v: any) => {
                            let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

                                let options = await prisma.productVariationToProductTerm.findMany({
                                    where: {
                                        product_variation_id: v!.id,
                                        attribute_variation_id: a.id
                                    },
                                    select: {
                                        term: {
                                            select: {
                                                id: true,
                                                name: true
                                            }
                                        }
                                    }
                                });

                                let customOptions: { id: bigint; name: string; }[] = [];

                                options.map((op: any) => {
                                    customOptions.push({
                                        id: op.term.id,
                                        name: op.term.name
                                    });
                                })
                                a.option = customOptions && customOptions[0] && customOptions[0]['name'];
                                return a;
                            }));

                            v!.attributes = attributes;
                            return v;
                        }));

                        r.variations = allVaraition;

                        return r;
                    })
                );

                return service_success({
                    // products: getProducts,
                    products: result,
                    total_products: totalProducts,
                    total_page: totalPage,
                    previous_page: payload?.page,
                    page_string,

                });

            } else {
                // ########################### filter list ######################################

                let categoryArray: any = [];
                let attributeArray: any = [];
                // let variationArray: any = [];

                if (payload?.attribute_term_ids && payload?.attribute_term_ids.length) {
                    let attribute_term_ids = payload?.attribute_term_ids;

                    // get data with variation checking
                    for (let termId of attribute_term_ids) {
                        let attributeCheck = await prisma.productAttributeTerm.findFirst({
                            where: {
                                id: termId
                            },
                            select: {
                                product_attribute: {
                                    select: {
                                        id: true,
                                        slug: true,
                                        variation: true
                                    }
                                }
                            }
                        });

                        if (attributeCheck?.product_attribute && (attributeCheck?.product_attribute?.variation === true)) {
                            let ops = await prisma.productVariationToProductTerm.findMany({
                                where: {
                                    term_variation_id: termId
                                },
                                select: {
                                    product_veiration: {
                                        select: {
                                            product_id: true
                                        }
                                    }
                                }
                            });

                            for (let op of ops) {
                                if (op?.product_veiration && op?.product_veiration?.product_id) {
                                    console.log('ovv: ', op.product_veiration)
                                    let variationCheck = await prisma.product.findFirst({
                                        where: {
                                            id: op?.product_veiration?.product_id
                                        },
                                        select: {
                                            variations: true
                                        }
                                    });

                                    if (variationCheck?.variations?.length) {
                                        if (attributeCheck?.product_attribute?.slug === 'breed') {
                                            productIdsByBreed.push(op?.product_veiration?.product_id);
                                        } else if (attributeCheck?.product_attribute?.slug === 'brand') {
                                            productIdsByBrand.push(op?.product_veiration?.product_id);
                                        } else if (attributeCheck?.product_attribute?.slug === 'packsize') {
                                            productIdsByPackSize.push(op?.product_veiration?.product_id);
                                        } else {
                                            productIdsByTerm.push(op?.product_veiration?.product_id);
                                        }
                                    }
                                }
                            }
                        } else {
                            let ops = await prisma.productToProductTerm.findMany({
                                where: {
                                    term_id: termId
                                },
                                select: {
                                    product_id: true
                                }
                            });

                            for (let op of ops) {
                                if (op?.product_id) {
                                    if (attributeCheck?.product_attribute?.slug === 'breed') {
                                        productIdsByBreed.push(op?.product_id);
                                    } else if (attributeCheck?.product_attribute?.slug === 'brand') {
                                        productIdsByBrand.push(op?.product_id);
                                    } else if (attributeCheck?.product_attribute?.slug === 'packsize') {
                                        productIdsByPackSize.push(op?.product_id);
                                    } else {
                                        productIdsByTerm.push(op?.product_id);
                                    }
                                    // productIdsByTerm.push(op?.product_id);
                                }
                            }

                        }
                    }

                    let uniqueProductIdsByBrand = Array.from(new Set(productIdsByBrand));
                    let uniqueProductIdsByBreed = Array.from(new Set(productIdsByBreed));
                    let uniqueProductIdsByPackSize = Array.from(new Set(productIdsByPackSize));

                    let uniqueProductIds = Array.from(new Set(productIdsByTerm));

                    let allArrays = [
                        uniqueProductIdsByBrand,
                        uniqueProductIdsByBreed,
                        uniqueProductIdsByPackSize,
                        uniqueProductIds
                    ];

                    let nonEmptyArrays = allArrays.filter(arr => arr.length > 0);

                    let filteredProductIds = searchedProductIds.filter(productId =>
                        nonEmptyArrays.every(arr => arr.includes(productId))
                    );
                    initialCondition.push({
                        id: {
                            in: [...filteredProductIds]
                        }
                    })
                }

                let selectedFilterPrice = null;
                if (payload?.min_price && payload?.max_price) {
                    const minPrice = +payload.min_price;
                    const maxPrice = +payload.max_price;

                    const minString = payload.min_price.toString();
                    const maxString = payload.max_price.toString();

                    conditions.push({
                        OR: [
                            {
                                price: {
                                    gte: minPrice,
                                    lte: maxPrice,
                                },
                            },
                            {
                                variations: {
                                    some: {
                                        price: {
                                            gte: minString,
                                            lte: maxString,
                                        },
                                    },
                                },
                            },
                        ],
                    });
                    selectedFilterPrice = {
                        max_price: maxPrice,
                        min_price: minPrice,
                    };
                }

                if (payload?.category_ids && payload?.category_ids.length) {
                    if (queries?.search) {
                        initialCondition.push({
                            categories: {
                                some: {
                                    id: {
                                        in: [...payload?.category_ids]
                                    },
                                }
                            }
                        })
                    } else {
                        initialCondition.push({
                            categories: {
                                some: {
                                    id: {
                                        in: [...payload?.category_ids]
                                    }
                                }
                            }
                        })
                    }
                }

                // console.log('initail_condition:::::', initialCondition)
                let getProducts = await prisma1.product.findMany({
                    where: {
                        AND: conditions,
                        // AND: initialCondition,
                        status_id: 1,
                        price: {
                            gt: 0
                        }
                    },
                    orderBy: {
                        stock_quantity: 'desc'
                    },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        max_price: true,
                        min_price: true,
                        categories: {
                            orderBy: {
                                name: "asc"
                            },
                            select: {
                                id: true,
                                name: true,
                                slug: true
                            }
                        },
                        attributes: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                options: {
                                    orderBy: {
                                        name: "asc"
                                    },
                                    select: {
                                        id: true,
                                        name: true,
                                        // slug: true
                                    }
                                }
                            }
                        },
                    },
                });

                let result: any = await Promise.all(
                    getProducts.map(async (r: any, i: any) => {
                        categoryArray.push(...r.categories);


                        let attributes = await Promise.all(r.attributes.map(async (a: any, j: any) => {

                            let options = await prisma1.productToProductTerm.findMany({
                                where: {
                                    product_id: r.id,
                                    attribute_id: a.id
                                },
                                select: {
                                    term: {
                                        select: {
                                            id: true,
                                            name: true
                                        }
                                    }
                                }
                            });

                            let customOptions: { id: bigint; name: string; }[] = [];

                            options.map((op: any) => {
                                customOptions.push({
                                    id: op.term.id,
                                    name: op.term.name
                                });
                            })

                            a.options = customOptions;
                            return a;
                        }));

                        r.attributes = attributes;
                        attributeArray.push(...attributes);
                        return r;
                    }));

                const uniqueCategories = Array.from(
                    categoryArray.reduce((map: { set: (arg0: any, arg1: any) => void; }, obj: { id: any; }) => {
                        map.set(obj.id, obj);
                        return map;
                    }, new Map()).values()
                )

                const uniqueAttributes: any = Array.from(attributeArray.reduce((map: { set: (arg0: any, arg1: any) => void; }, obj: { id: any; }) => {
                    map.set(obj.id, obj);
                    return map;
                }, new Map()).values())

                let attributeValues: any = [];

                uniqueAttributes.map((item: any) => {
                    attributeValues.push({
                        [item?.name]: []
                    })
                })

                await Promise.all(
                    attributeArray.map((item: any) => {
                        let name = item?.name;
                        let options = item?.options;

                        if (attributeValues.length) {
                            for (let value of attributeValues) {
                                if (value.hasOwnProperty(name)) {
                                    value[name] = Array.from([...value[name], ...options].reduce((map: { set: (arg0: any, arg1: any) => void; }, obj: { id: any; }) => {
                                        map.set(obj.id, obj);
                                        return map;
                                    }, new Map()).values());

                                    value['key'] = name;
                                }
                            }
                        }
                    }));

                for (let attributeValue of attributeValues) {
                    let key = attributeValue?.key;
                    let attrValues = attributeValue[key];

                    attrValues.sort((a: any, b: any) => {
                        return +(a.id.toString()) - +(b.id.toString());
                    });
                }

                const allMinPrices = getProducts
                    .map(p => Number(p.min_price))
                    .filter(n => !isNaN(n) && n > 0);

                const allMaxPrices = getProducts
                    .map(p => Number(p.max_price))
                    .filter(n => !isNaN(n) && n > 0);

                let globalMinPrice = 0;
                let globalMaxPrice = 0;

                if (allMinPrices.length > 0) {
                    globalMinPrice = Math.min(...allMinPrices);
                }

                if (allMaxPrices.length > 0) {
                    globalMaxPrice = Math.max(...allMaxPrices);
                }


                // ############################ End filter list ###################################
                return service_success({
                    // getProducts,
                    categories: uniqueCategories,
                    attributes: attributeValues,
                    filter_price: {
                        min_price: globalMinPrice,
                        max_price: globalMaxPrice
                    },
                    selected_filtered_price: selectedFilterPrice != null ? selectedFilterPrice : {
                        min_price: globalMinPrice,
                        max_price: globalMaxPrice
                    }
                    // variations: uniqueVariations,
                });
            }
        } catch (error) {
            return service_error(error)
        }
    }

    async getSearchedProductListService(payload: any, queries: any, userId?: bigint) {
        try {
            const prisma1 = prisma.$extends({
                result: {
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
                    product: {
                        price: {
                            needs: { price: true },
                            compute(product) {
                                return +(product?.price);
                            }
                        },
                        average_rating: {
                            needs: { average_rating: true },
                            compute(product) {
                                return product?.average_rating ? +(product?.average_rating) : 0
                            }
                        },
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        },
                        isInWishlist: {
                            needs: { id: true },
                            async compute(product) {
                                if (!userId) {
                                    return false;
                                } else {
                                    const wish = await prisma.userWishList.findFirst({
                                        where: { user_id: userId, product_id: product?.id, list_type: 'WISHLIST' },
                                        select: { id: true }
                                    });
                                    return !!wish;
                                }
                            }
                        }

                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    }
                },
            })
            let conditions = [];
            let str = queries.search.trim();
            let sanitizedStr = str.replace(/[&|\\$%@"`*+><!^()]/g, "");

            const page = Number(payload?.page || 1);
            const limit = Number(payload?.rowsPerPage || 40);

            const category_ids = Array.isArray(payload?.category_ids)
                ? payload?.category_ids.map(Number)
                : [];
            const attribute_ids = Array.isArray(payload?.attribute_term_ids)
                ? payload?.attribute_term_ids.map(Number)
                : [];

            const min_price = payload?.min_price ? Number(payload?.min_price) : undefined;
            const max_price = payload?.max_price ? Number(payload?.max_price) : undefined;
            const filter = payload?.sorting || null;

            const searchedProducts = await this.searchProductsService(
                sanitizedStr,
                page,
                limit,
                filter,
                category_ids,
                attribute_ids,
                min_price,
                max_price
            )
            if (searchedProducts?.success && searchedProducts?.data !== null) {
                const productIds: any = searchedProducts?.data?.PaginatedProducts
                if (productIds && productIds.length > 0) {
                    conditions.push({ id: { in: productIds } });
                }
                let giveFilter = payload?.giveFilter ? payload?.giveFilter : false;

                if (!giveFilter) {
                    if (productIds.length <= 0) {
                        return service_success({
                            products: [],
                            total_products: 0,
                            total_page: 0,
                            previous_page: 0,
                            page_string: "",
                        });
                    }
                    const rawProducts: any = await prisma1.product.findMany({
                        where: {
                            AND: conditions,
                            status_id: 1,
                            // total_stock_quantity: {
                            //     gt: 0
                            // }
                        },
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            average_rating: true,
                            menu_order: true,
                            rating_count: true,
                            sale_price: true,
                            discount_amount: true,
                            max_price: true,
                            min_price: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                            bundle_enable: true,
                            bundle: {
                                orderBy: {
                                    bundle_size: "desc"
                                },
                                select: {
                                    id: true,
                                    bundle_size: true,
                                    discount_type: true,
                                    amount: true,
                                    Product: {
                                        select: {
                                            id: true,
                                            price: true,
                                            regular_price: true,
                                            sale_price: true,
                                            discount_amount: true
                                        }
                                    }
                                }
                            },
                            stock_quantity: true,
                            total_stock_quantity: true,
                            stock_status_id: true,
                            type: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            status: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            categories: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            attributes: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    options: {
                                        select: {
                                            id: true,
                                            name: true,
                                        }
                                    }
                                }
                            },
                            tags: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            variations: {
                                orderBy: {
                                    display_rank: 'asc'
                                },
                                select: {
                                    id: true,
                                    description: true,
                                    price: true,
                                    sale_price: true,
                                    stock_quantity: true,
                                    discount_amount: true,
                                    discount: {
                                        select: {
                                            title: true,
                                            enable: true,
                                            DiscountRange: {
                                                select: {
                                                    type: true,
                                                    value: true
                                                }
                                            },
                                            DiscountRuleLimit: {
                                                select: {
                                                    valid_from: true,
                                                    valid_to: true
                                                }
                                            }
                                        }
                                    },
                                    display_rank: true,
                                    attributes: {
                                        select: {
                                            id: true,
                                            name: true,
                                        }
                                    },
                                    image: true
                                }
                            },
                            images: {
                                orderBy: {
                                    main_image: "desc"
                                },
                                select: {
                                    id: true,
                                    src: true,
                                    name: true,
                                },
                            },
                            isInWishlist: true
                        },
                    });

                    const idOrder = productIds.map(id => id.toString());
                    const sortedProducts = rawProducts.sort((a, b) =>
                        idOrder.indexOf(a.id.toString()) - idOrder.indexOf(b.id.toString())
                    );

                    const res = await Promise.all(
                        sortedProducts.map(async (prod: any) => {
                            const isInWishlist = await prod.isInWishlist;
                            return {
                                ...prod,
                                isInWishlist
                            };
                        })
                    );

                    let buy_get_qtys = await orderService.fetchBuyGetQtysList();
                    if (res && buy_get_qtys?.length) {
                        const now = new Date();
                        (res as any[]).forEach(product => {
                            product.buyXGetY = null;
                            for (const offer of buy_get_qtys) {
                                const found = offer.inList.some((id: bigint | number | string) =>
                                    id.toString() === product.id.toString()
                                );

                                if (found) {
                                    const validFrom = offer?.valid_from ? startOfDay(new Date(offer.valid_from)) : startOfDay(new Date());
                                    const validTo = offer?.valid_to ? endOfDay(new Date(offer.valid_to)) : endOfDay(new Date("9999-12-31T00:00:00Z"));
                                    if (validFrom) validFrom.setHours(0, 0, 0, 0);

                                    const isWithinDateRange =
                                        (!validFrom || now >= validFrom) && (!validTo || now <= validTo);

                                    if (isWithinDateRange) {
                                        product.buyXGetY = {
                                            buy_q: offer.buy_qty,
                                            get_q: offer.get_qty,
                                            title: offer.title || "Buy X Get Y",
                                            enable: offer.enable,
                                            valid_from: validFrom,
                                            valid_to: validTo,
                                        };
                                    }
                                    break;
                                }
                            }
                        });
                    } else if (res) {
                        (res as any).buyXGetY = null;
                    }
                    if (res && res?.length) {
                        for (let product of res) {
                            if (product?.variations && product?.variations?.length) {
                                if (product?.type?.title == "Simple Product") {
                                    product.variations = []
                                }
                                if (product?.bundle_enable === false) {
                                    product.bundle = []
                                }
                                else {
                                    const modPrice = product?.variations.map((item: any) => ({
                                        ...item,
                                        price: parseFloat(item.price ? item.price : "0"),
                                        sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : item.discount_amount : "0")
                                    }));

                                    modPrice.sort((a: any, b: any) => {
                                        let aa: number;
                                        let bb: number;
                                        if (+a?.sale_price) {
                                            aa = +a?.sale_price
                                        } else {
                                            aa = +a?.price
                                        };

                                        if (+b?.sale_price) {
                                            bb = +b?.sale_price
                                        } else {
                                            bb = +b?.price
                                        };
                                        return aa - bb;
                                    })
                                }
                            }
                            else if (product?.bundle && product?.bundle?.length) {
                                for (const bundles of product?.bundle) {
                                    if (bundles?.discount_type && bundles?.amount) {
                                        if (bundles?.discount_type === "parsentage") {
                                            const discount = bundles?.amount
                                            const price = bundles?.Product?.price
                                            const discount_amount = (price - (price * discount) / 100).toFixed(2)
                                            bundles.Product.sale_price = discount_amount
                                            bundles.Product.discount_amount = new Decimal(discount_amount)
                                        } else {
                                            const discount = bundles?.amount
                                            const price = bundles?.Product?.price
                                            const discount_amount = ((price) - (discount)).toFixed(2)
                                            bundles.Product.sale_price = discount_amount
                                            bundles.Product.discount_amount = new Decimal(discount_amount)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    const totalProducts = searchedProducts?.data?.Total;
                    let totalPage = (totalProducts >= payload?.rowsPerPage) ? +(Math.ceil(totalProducts / payload?.rowsPerPage)) : 1;
                    let page_string = `Showing Products ${totalProducts} Result`;

                    let result: any = await Promise.all(
                        res.map(async (r: any, i: any) => {
                            let rating = 0;
                            let getProductRatingData = await prisma.userReview.findMany({
                                where: {
                                    product_id: r?.id
                                },
                                select: {
                                    item_rating: true
                                }
                            });

                            if (getProductRatingData.length) {
                                let ratingCul = 0;
                                for (let rating of getProductRatingData) {
                                    ratingCul += +rating?.item_rating;
                                }

                                rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

                                r.rating_count = +(rating).toFixed(1);
                            }

                            let attributes = await Promise.all(r.attributes.map(async (a: any, j: any) => {

                                let options = await prisma1.productToProductTerm.findMany({
                                    where: {
                                        product_id: r.id,
                                        attribute_id: a.id
                                    },
                                    select: {
                                        term: {
                                            select: {
                                                id: true,
                                                name: true
                                            }
                                        }
                                    }
                                });

                                let customOptions: { id: bigint; name: string; }[] = [];

                                options.map((op: any) => {
                                    customOptions.push({
                                        id: op.term.id,
                                        name: op.term.name
                                    });
                                })

                                a.options = customOptions;
                                return a;
                            }));

                            r.attributes = attributes;
                            let allVaraition = await Promise.all(r!.variations.map(async (v: any) => {
                                let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

                                    let options = await prisma.productVariationToProductTerm.findMany({
                                        where: {
                                            product_variation_id: v!.id,
                                            attribute_variation_id: a.id
                                        },
                                        select: {
                                            term: {
                                                select: {
                                                    id: true,
                                                    name: true
                                                }
                                            }
                                        }
                                    });

                                    let customOptions: { id: bigint; name: string; }[] = [];

                                    options.map((op: any) => {
                                        customOptions.push({
                                            id: op.term.id,
                                            name: op.term.name
                                        });
                                    })
                                    a.option = customOptions && customOptions[0] && customOptions[0]['name'];
                                    return a;
                                }));

                                v!.attributes = attributes;
                                return v;
                            }));

                            r.variations = allVaraition;

                            return r;
                        })
                    );

                    return service_success({
                        products: result,
                        total_products: totalProducts,
                        total_page: totalPage,
                        previous_page: payload?.page,
                        page_string,
                    });
                }
                else {
                    const categoryFilter = searchedProducts?.data?.filters?.categories;
                    const attributeFilter = searchedProducts?.data?.filters?.attributes;
                    const priceFilter = searchedProducts?.data?.filters?.filter_price;

                    let selectedFilterPrice = null;
                    if (payload?.min_price && payload?.max_price) {
                        const minPrice = +payload.min_price;
                        const maxPrice = +payload.max_price;

                        selectedFilterPrice = {
                            max_price: maxPrice,
                            min_price: minPrice,
                        };
                    }

                    return service_success({
                        categories: categoryFilter,
                        attributes: attributeFilter,
                        filter_price: {
                            min_price: priceFilter?.min_price,
                            max_price: priceFilter?.max_price
                        },
                        selected_filtered_price: selectedFilterPrice != null ? selectedFilterPrice : {
                            min_price: priceFilter?.min_price,
                            max_price: priceFilter?.max_price
                        }
                    });
                }
            } else {
                return service_error(searchedProducts?.error);
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async searchProductsService(
        query: any,
        page: any,
        limit: any,
        filter?: any,
        category_ids: number[] = [],
        attribute_ids: number[] = [],
        min_price?: number,
        max_price?: number
    ): Promise<any> {
        try {
            if (!query) return service_success([]);

            const from = (page - 1) * limit;

            const q = query.toLowerCase();
            const words = q.split(/\s+/);
            const isMultiWord = words.length > 1;

            const should: any[] = [];
            const filterQueries: any[] = [];

            /* ---------------- SORTS ---------------- */
            let sortQuery: any[] = [];
            if (filter === "highPrice") {
                sortQuery.push({ "max_price": { order: "desc" } });
            } else if (filter === "lowPrice") {
                sortQuery.push({ "min_price": { order: "asc" } });
            } else if (filter === "latest") {
                sortQuery.push({ "date_created": { order: "desc" } });
            } else if (filter === "default") {
                sortQuery.push({ "_score": { order: "desc" } });
            }

            /* ---------------- MATCH RULES ---------------- */

            // 1️⃣ Exact full name
            should.push({
                match_phrase: {
                    name: { query: q, boost: 20 }
                }
            });

            // 2️⃣ Exact keyword term if exists
            should.push({
                term: { "name.exact": { value: q, boost: 18 } }
            });

            // 3️⃣ Multi-word partial phrases
            if (isMultiWord) {
                for (let i = 0; i < words.length - 1; i++) {
                    const twoWords = `${words[i]} ${words[i + 1]}`;
                    should.push({
                        match_phrase: {
                            name: { query: twoWords, boost: 12 }
                        }
                    });
                }
            }

            // 4️⃣ All words must exist
            should.push({
                match: {
                    name: { query: q, operator: "and", boost: 10 }
                }
            });

            // 5️⃣ Brand match
            should.push({
                multi_match: {
                    query: q,
                    fields: ["brand.name^8"],
                    operator: "and"
                }
            });

            // 6️⃣ Category
            should.push({
                multi_match: {
                    query: q,
                    fields: ["category.name^6"],
                    operator: "and"
                }
            });

            // 7️⃣ Breed
            should.push({
                multi_match: {
                    query: q,
                    fields: ["breed.name^5"],
                    operator: "and"
                }
            });

            // 8️⃣ Keywords boost
            should.push({
                multi_match: {
                    query: q,
                    fields: ["search_keywords^50"],
                    operator: "and"
                }
            });

            // 9️⃣ Fuzzy fallback
            should.push({
                multi_match: {
                    query: q,
                    fields: [
                        "name^2",
                        "brand.name",
                        "category.name",
                        "breed.name",
                        "search_keywords"
                    ],
                    fuzziness: "AUTO",
                    type: "best_fields",
                    boost: 1
                }
            });

            // 🔟 Prefix match
            should.push({
                prefix: {
                    name: { value: q, boost: 1 }
                }
            });

            /* ---------------- FILTER LOGIC ADDED HERE ---------------- */
            if (category_ids.length > 0) {
                filterQueries.push({
                    nested: {
                        path: "category",
                        query: {
                            bool: {
                                should: category_ids.map(id => ({
                                    term: { "category.id": id }
                                })),
                                minimum_should_match: 1
                            }
                        }
                    }
                });
            }
            const { brandIds, breedIds, packsizeIds } = await this.getAttributeTypeMap(attribute_ids);
            // BRAND
            if (brandIds.length > 0) {
                filterQueries.push({
                    nested: {
                        path: "brand",
                        query: {
                            bool: {
                                should: brandIds.map(id => ({
                                    term: { "brand.id": id }
                                })),
                                minimum_should_match: 1
                            }
                        }
                    }
                });
            }

            // BREED
            if (breedIds.length > 0) {
                filterQueries.push({
                    nested: {
                        path: "breed",
                        query: {
                            bool: {
                                should: breedIds.map(id => ({
                                    term: { "breed.id": id }
                                })),
                                minimum_should_match: 1
                            }
                        }
                    }
                });
            }

            // PACKSIZE
            if (packsizeIds.length > 0) {
                filterQueries.push({
                    nested: {
                        path: "packsize",
                        query: {
                            bool: {
                                should: packsizeIds.map(id => ({
                                    term: { "packsize.id": id }
                                })),
                                minimum_should_match: 1
                            }
                        }
                    }
                });
            }

            // PRICE RANGE
            if (min_price !== undefined && max_price !== undefined) {
                filterQueries.push({
                    bool: {
                        must: [
                            { range: { min_price: { lte: max_price } } }, // product.min <= user.max
                            { range: { max_price: { gte: min_price } } }  // product.max >= user.min
                        ]
                    }
                });
            }

            // FINAL QUERY
            const esQuery = {
                bool: {
                    should: should, // your main search clauses
                    filter: filterQueries,
                    minimum_should_match: 1
                }
            };

            const sidebarData = await esClient.search<any>({
                index: "products",
                // query: sidebarQuery,
                query: esQuery,
                size: 10000
            });

            const finalSort = [
                {
                    "_script": {
                        "type": "number",
                        "script": {
                            "source": "return doc['total_stock_quantity'].value == 0 ? 1 : 0;"
                        },
                        "order": "asc"
                    }
                },
                ...sortQuery
            ];

            /* ---------------- TOTAL COUNT ---------------- */
            const total = await esClient.search<any>({
                index: "products",
                query: esQuery,
                size: 10000,
                // sort: sortQuery
                sort: finalSort
            });

            const totalCount = typeof total.hits.total === "number"
                ? total.hits.total
                : total.hits.total.value;

            /* ---------------- PAGINATED RESULTS ---------------- */
            const response = await esClient.search<any>({
                index: "products",
                query: esQuery,
                from,
                size: limit,
                // sort: sortQuery
                sort: finalSort
            });

            const PaginatedProducts = response.hits.hits.map(hit =>
                BigInt(hit._source.product_id)
            );

            // const res = response.hits.hits.map(hit => ({
            //     product_id: BigInt(hit._source.product_id),
            //     search_keywords: hit._source.search_keywords,
            //     total: totalCount,
            //     matched_score: hit._score,
            // }));
            // console.log("response.hits+++++++++", response.hits.hits[0]?._source);
            // console.log("Res+++++++++", res);

            /* ---------------- SIDEBAR FILTER EXTRACTION ---------------- */

            const allHits = sidebarData.hits.hits.map(h => h._source);

            // UNIQUE CATEGORIES
            const categoriesMap = new Map();
            allHits.forEach(p => {
                p.category?.forEach(cat => {
                    categoriesMap.set(cat.id, { id: String(cat.id), name: cat.name });
                });
            });
            const uniqueCategories = Array.from(categoriesMap.values());
            uniqueCategories.sort((a, b) => a.name.localeCompare(b.name));
            // UNIQUE ATTRIBUTES (BRAND, BREED, PACKSIZE)
            const brandMap = new Map();
            const breedMap = new Map();
            const packsizeMap = new Map();

            allHits.forEach(p => {
                p.brand?.forEach(b => {
                    brandMap.set(b.id, { id: String(b.id), name: b.name });
                });
                p.breed?.forEach(b => {
                    breedMap.set(b.id, { id: String(b.id), name: b.name });
                });
                p.packsize?.forEach(pz => {
                    packsizeMap.set(pz.id, { id: String(pz.id), name: pz.name });
                });
            });
            const sortByName = (list: any[]) => list.sort((a, b) => a.name.localeCompare(b.name));

            const attributes = [
                { BRAND: sortByName(Array.from(brandMap.values())), key: "BRAND" },
                { BREED: sortByName(Array.from(breedMap.values())), key: "BREED" },
                { PACKSIZE: sortByName(Array.from(packsizeMap.values())), key: "PACKSIZE" }
            ];

            // MIN/MAX PRICE
            let globalMin = Infinity;
            let globalMax = -Infinity;

            allHits.forEach(p => {
                if (p.min_price < globalMin) globalMin = p.min_price;
                if (p.max_price > globalMax) globalMax = p.max_price;
            });

            const filter_price = {
                min_price: globalMin === Infinity ? 0 : globalMin,
                max_price: globalMax === -Infinity ? 0 : globalMax
            };

            return {
                success: true,
                error: null,
                data: {
                    PaginatedProducts,
                    Total: totalCount,
                    filters: {
                        categories: uniqueCategories,
                        attributes,
                        filter_price,
                    }
                }
            };

        } catch (error: any) {
            const errorType = error?.meta?.body?.error?.type;
            if (
                errorType === "index_not_found_exception" &&
                !this.AllProductsReindexRunning
            ) {
                this.AllProductsReindexRunning = true;
                setImmediate(async () => {
                    try {
                        await indexAllProducts();
                        await indexCategoryBrandRanking();
                        console.log("All products reindexed");
                    } catch (e) {
                        console.error("Reindex failed", e);
                    } finally {
                        this.AllProductsReindexRunning = false;
                    }
                });
            }
            return {
                success: false,
                data: null,
                error
            };
        }
    }

    async searchProductsByCategoryService(
        category_id: number,              // primary category
        page: any,
        limit: any,
        filter?: any,
        category_ids: number[] = [],      // additional AND categories
        attribute_ids: number[] = [],
        min_price?: number,
        max_price?: number
    ): Promise<any> {
        try {
            if (!category_id) return service_success([]);

            const from = (page - 1) * limit;
            const filterQueries: any[] = [];

            /* ----------------------------------------------------
               1️⃣ PRIMARY CATEGORY (must match)
            -----------------------------------------------------*/
            filterQueries.push({
                nested: {
                    path: "category",
                    query: {
                        bool: {
                            must: [{ term: { "category.id": category_id } }]
                        }
                    }
                }
            });

            /* ----------------------------------------------------
               2️⃣ ADDITIONAL CATEGORY FILTERS (AND)
            -----------------------------------------------------*/
            for (const cid of category_ids) {
                filterQueries.push({
                    nested: {
                        path: "category",
                        query: {
                            bool: {
                                must: [{ term: { "category.id": cid } }]
                            }
                        }
                    }
                });
            }

            /* ----------------------------------------------------
               3️⃣ ATTRIBUTE FILTERS
            -----------------------------------------------------*/
            const { brandIds, breedIds, packsizeIds } =
                await this.getAttributeTypeMap(attribute_ids);

            if (brandIds.length > 0) {
                filterQueries.push({
                    nested: {
                        path: "brand",
                        query: {
                            bool: {
                                should: brandIds.map(id => ({ term: { "brand.id": id } })),
                                minimum_should_match: 1
                            }
                        }
                    }
                });
            }

            if (breedIds.length > 0) {
                filterQueries.push({
                    nested: {
                        path: "breed",
                        query: {
                            bool: {
                                should: breedIds.map(id => ({ term: { "breed.id": id } })),
                                minimum_should_match: 1
                            }
                        }
                    }
                });
            }

            if (packsizeIds.length > 0) {
                filterQueries.push({
                    nested: {
                        path: "packsize",
                        query: {
                            bool: {
                                should: packsizeIds.map(id => ({ term: { "packsize.id": id } })),
                                minimum_should_match: 1
                            }
                        }
                    }
                });
            }

            /* ----------------------------------------------------
               4️⃣ PRICE RANGE FILTER
            -----------------------------------------------------*/
            if (min_price !== undefined && max_price !== undefined) {
                filterQueries.push({
                    bool: {
                        must: [
                            { range: { min_price: { lte: max_price } } },
                            { range: { max_price: { gte: min_price } } }
                        ]
                    }
                });
            }

            /* ----------------------------------------------------
               5️⃣ SORTING 
            -----------------------------------------------------*/

            let sortQuery: any[] = [];

            if (filter === "highPrice") {
                sortQuery.push({ max_price: { order: "desc" } });
            } else if (filter === "lowPrice") {
                sortQuery.push({ min_price: { order: "asc" } });
            } else if (filter === "latest") {
                sortQuery.push({ date_created: { order: "desc" } });
            }
            const stockSort = {
                _script: {
                    type: "number",
                    order: "asc",
                    script: {
                        source: "return doc['total_stock_quantity'].value == 0 ? 1 : 0;"
                    }
                }
            };

            const applyBrandRanking =
                !filter || !["highPrice", "lowPrice", "latest"].includes(filter);

            let brandRankingSort: any[] = [];

            if (applyBrandRanking) {
                const brandRanking = await this.getCategoryBrandRaning(category_id);

                let brandRankMap: any = {};
                for (const r of brandRanking.data) {
                    brandRankMap[String(r.brand_term_id)] = r.rank;
                }

                brandRankingSort.push({
                    _script: {
                        type: "number",
                        order: "asc",
                        script: {
                            source: `
                            def stock = params._source.total_stock_quantity != null
                                ? params._source.total_stock_quantity
                                : 0;

                            if (stock == 0) {
                                return 999999;
                            }

                            if (params._source.containsKey('brand_id')) {
                                for (b in params._source.brand_id) {
                                    def bid = b.toString();
                                    if (params.brandRankMap.containsKey(bid)) {
                                        return params.brandRankMap.get(bid);
                                    }
                                }
                            }

                            return 999998;
                        `,
                            params: { brandRankMap }
                        }
                    }
                });
            }

            // 5.4 FINAL SORT ORDER
            const finalSort = [
                stockSort,           // always
                ...brandRankingSort, // conditional
                ...sortQuery         // price / latest
            ];

            /* ----------------------------------------------------
               6️⃣ FINAL ELASTIC QUERY
            -----------------------------------------------------*/
            const esQuery = {
                bool: {
                    filter: filterQueries
                }
            };

            /* ----------------------------------------------------
               7️⃣ SIDEBAR PRODUCTS
            -----------------------------------------------------*/
            const sidebarData = await esClient.search<any>({
                index: "products",
                query: esQuery,
                size: 10000
            });

            /* ----------------------------------------------------
               8️⃣ TOTAL COUNT
            -----------------------------------------------------*/
            const total = await esClient.search<any>({
                index: "products",
                query: esQuery,
                size: 0
            });

            const totalCount =
                typeof total.hits.total === "number"
                    ? total.hits.total
                    : total.hits.total.value;

            /* ----------------------------------------------------
               9️⃣ PAGINATED RESULTS
            -----------------------------------------------------*/
            const response = await esClient.search<any>({
                index: "products",
                query: esQuery,
                from,
                size: limit,
                sort: finalSort
            });

            const PaginatedProducts = response.hits.hits.map(hit =>
                BigInt(hit._source.product_id)
            );

            /* ----------------------------------------------------
               🔟 SIDEBAR FILTER EXTRACTION
            -----------------------------------------------------*/
            const allHits = sidebarData.hits.hits.map(h => h._source);

            const categoriesMap = new Map();
            allHits.forEach(p => {
                p.category?.forEach(cat =>
                    categoriesMap.set(cat.id, { id: String(cat.id), name: cat.name })
                );
            });

            let categories = Array.from(categoriesMap.values());
            const mainCategory = categories.find(c => Number(c.id) === Number(category_id));
            let otherCategories = categories.filter(c => Number(c.id) !== Number(category_id));
            otherCategories.sort((a, b) => a.name.localeCompare(b.name));

            const uniqueCategories = mainCategory
                ? [mainCategory, ...otherCategories]
                : otherCategories;

            const brandMap = new Map();
            const breedMap = new Map();
            const packsizeMap = new Map();

            allHits.forEach(p => {
                p.brand?.forEach(b => brandMap.set(b.id, { id: String(b.id), name: b.name }));
                p.breed?.forEach(b => breedMap.set(b.id, { id: String(b.id), name: b.name }));
                p.packsize?.forEach(pz =>
                    packsizeMap.set(pz.id, { id: String(pz.id), name: pz.name })
                );
            });

            const sortAZ = (list: any[]) =>
                list.sort((a, b) => a.name.localeCompare(b.name));

            const attributes = [
                { BRAND: sortAZ(Array.from(brandMap.values())), key: "BRAND" },
                { BREED: sortAZ(Array.from(breedMap.values())), key: "BREED" },
                { PACKSIZE: sortAZ(Array.from(packsizeMap.values())), key: "PACKSIZE" }
            ];

            let globalMin = Infinity;
            let globalMax = -Infinity;

            allHits.forEach(p => {
                if (p.min_price < globalMin) globalMin = p.min_price;
                if (p.max_price > globalMax) globalMax = p.max_price;
            });

            const filter_price = {
                min_price: globalMin === Infinity ? 0 : globalMin,
                max_price: globalMax === -Infinity ? 0 : globalMax
            };

            return {
                success: true,
                error: null,
                data: {
                    PaginatedProducts,
                    Total: totalCount,
                    filters: {
                        categories: uniqueCategories,
                        attributes,
                        filter_price
                    }
                }
            };

        } catch (error: any) {
            const errorType = error?.meta?.body?.error?.type;
            if (
                errorType === "index_not_found_exception" &&
                !this.AllProductsReindexRunning
            ) {
                this.AllProductsReindexRunning = true;
                setImmediate(async () => {
                    try {
                        await indexAllProducts();
                        await indexCategoryBrandRanking();
                        console.log("All products reindexed");
                    } catch (e) {
                        console.error("Reindex failed", e);
                    } finally {
                        this.AllProductsReindexRunning = false;
                    }
                });
            }
            return {
                success: false,
                data: null,
                error
            };
        }
    }

    async getCategoryBrandRaning(category_id: number) {
        try {
            const result = await esClient.search({
                index: "category_brand_ranking",
                size: 5000,
                query: {
                    term: { category_id }
                },
                sort: [{ rank: "asc" }]
            });

            const list = result.hits.hits.map((h: any) => ({
                id: Number(h._id),
                brand_term_id: Number(h._source.brand_term_id),
                rank: Number(h._source.rank)
            }));

            return {
                success: true,
                data: list,
                error: null
            };

        } catch (error: any) {
            const errorType = error?.meta?.body?.error?.type;
            if (
                errorType === "index_not_found_exception" &&
                !this.categoryBrandReindexRunning
            ) {
                this.categoryBrandReindexRunning = true;
                setImmediate(async () => {
                    try {
                        await indexCategoryBrandRanking();
                        console.log("category_brand_ranking reindexed");
                    } catch (e) {
                        console.error("Reindex failed", e);
                    } finally {
                        this.categoryBrandReindexRunning = false;
                    }
                });
            }
            return {
                success: false,
                data: null,
                error
            };
        }
    }

    async getProductsByCategoryService(payload: any, slug: string, userId?: bigint) {
        try {
            const prisma1 = prisma.$extends({
                result: {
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
                    product: {
                        price: {
                            needs: { price: true },
                            compute(product) {
                                return +(product?.price);
                            }
                        },
                        average_rating: {
                            needs: { average_rating: true },
                            compute(product) {
                                return product?.average_rating ? +(product?.average_rating) : 0
                            }
                        },
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        },
                        isInWishlist: {
                            needs: { id: true },
                            async compute(product) {
                                if (!userId) {
                                    return false;
                                } else {
                                    const wish = await prisma.userWishList.findFirst({
                                        where: { user_id: userId, product_id: product?.id, list_type: 'WISHLIST' },
                                        select: { id: true }
                                    });
                                    return !!wish;
                                }
                            }
                        }

                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    }
                },
            })
            const categoryData = await prisma1.productCategory.findUnique({
                where: {
                    slug,
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                }
            });
            const category_id = Number(categoryData?.id)
            const category = String(categoryData?.name)

            const page = Number(payload?.page || 1);
            const limit = Number(payload?.rowsPerPage || 40);

            const category_ids = Array.isArray(payload?.category_ids)
                ? payload?.category_ids.map(Number)
                : [];
            const attribute_ids = Array.isArray(payload?.attribute_term_ids)
                ? payload?.attribute_term_ids.map(Number)
                : [];

            const min_price = payload?.min_price ? Number(payload?.min_price) : undefined;
            const max_price = payload?.max_price ? Number(payload?.max_price) : undefined;
            const filter = payload?.sorting || null;

            const getProducts = await this.searchProductsByCategoryService(
                category_id,
                page,
                limit,
                filter,
                category_ids,
                attribute_ids,
                min_price,
                max_price
            )
            let conditions = [];
            if (getProducts?.success && getProducts?.data !== null) {
                const productIds: any = getProducts?.data?.PaginatedProducts
                if (productIds && productIds.length > 0) {
                    conditions.push({ id: { in: productIds } });
                }
                let giveFilter = payload?.giveFilter ? payload?.giveFilter : false;

                if (!giveFilter) {
                    if (productIds.length <= 0) {
                        return service_success({
                            products: [],
                            total_products: 0,
                            total_page: 0,
                            previous_page: 0,
                            page_string: "",
                        });
                    }
                    const rawProducts: any = await prisma1.product.findMany({
                        where: {
                            AND: conditions,
                            status_id: 1,
                            // total_stock_quantity: {
                            //     gt: 0
                            // }
                        },
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            average_rating: true,
                            menu_order: true,
                            rating_count: true,
                            sale_price: true,
                            discount_amount: true,
                            max_price: true,
                            min_price: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                            bundle_enable: true,
                            bundle: {
                                orderBy: {
                                    bundle_size: "desc"
                                },
                                select: {
                                    id: true,
                                    bundle_size: true,
                                    discount_type: true,
                                    amount: true,
                                    Product: {
                                        select: {
                                            id: true,
                                            price: true,
                                            regular_price: true,
                                            sale_price: true,
                                            discount_amount: true
                                        }
                                    }
                                }
                            },
                            stock_quantity: true,
                            total_stock_quantity: true,
                            stock_status_id: true,
                            type: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            status: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            categories: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            attributes: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    options: {
                                        select: {
                                            id: true,
                                            name: true,
                                        }
                                    }
                                }
                            },
                            tags: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            variations: {
                                orderBy: {
                                    display_rank: 'asc'
                                },
                                select: {
                                    id: true,
                                    description: true,
                                    price: true,
                                    sale_price: true,
                                    stock_quantity: true,
                                    discount_amount: true,
                                    discount: {
                                        select: {
                                            title: true,
                                            enable: true,
                                            DiscountRange: {
                                                select: {
                                                    type: true,
                                                    value: true
                                                }
                                            },
                                            DiscountRuleLimit: {
                                                select: {
                                                    valid_from: true,
                                                    valid_to: true
                                                }
                                            }
                                        }
                                    },
                                    display_rank: true,
                                    attributes: {
                                        select: {
                                            id: true,
                                            name: true,
                                        }
                                    },
                                    image: true
                                }
                            },
                            images: {
                                orderBy: {
                                    main_image: "desc"
                                },
                                select: {
                                    id: true,
                                    src: true,
                                    name: true,
                                },
                            },
                            isInWishlist: true
                        },
                    });

                    const idOrder = productIds.map(id => id.toString());
                    const sortedProducts = rawProducts.sort((a, b) =>
                        idOrder.indexOf(a.id.toString()) - idOrder.indexOf(b.id.toString())
                    );

                    const res = await Promise.all(
                        sortedProducts.map(async (prod: any) => {
                            const isInWishlist = await prod.isInWishlist;
                            return {
                                ...prod,
                                isInWishlist
                            };
                        })
                    );

                    let buy_get_qtys = await orderService.fetchBuyGetQtysList();
                    if (res && buy_get_qtys?.length) {
                        const now = new Date();
                        (res as any[]).forEach(product => {
                            product.buyXGetY = null;
                            for (const offer of buy_get_qtys) {
                                const found = offer.inList.some((id: bigint | number | string) =>
                                    id.toString() === product.id.toString()
                                );

                                if (found) {
                                    const validFrom = offer?.valid_from ? startOfDay(new Date(offer.valid_from)) : startOfDay(new Date());
                                    const validTo = offer?.valid_to ? endOfDay(new Date(offer.valid_to)) : endOfDay(new Date("9999-12-31T00:00:00Z"));
                                    if (validFrom) validFrom.setHours(0, 0, 0, 0);

                                    const isWithinDateRange =
                                        (!validFrom || now >= validFrom) && (!validTo || now <= validTo);

                                    if (isWithinDateRange) {
                                        product.buyXGetY = {
                                            buy_q: offer.buy_qty,
                                            get_q: offer.get_qty,
                                            title: offer.title || "Buy X Get Y",
                                            enable: offer.enable,
                                            valid_from: validFrom,
                                            valid_to: validTo,
                                        };
                                    }
                                    break;
                                }
                            }
                        });
                    } else if (res) {
                        (res as any).buyXGetY = null;
                    }
                    if (res && res?.length) {
                        for (let product of res) {
                            if (product?.variations && product?.variations?.length) {
                                if (product?.type?.title == "Simple Product") {
                                    product.variations = []
                                }
                                if (product?.bundle_enable === false) {
                                    product.bundle = []
                                }
                                else {
                                    const modPrice = product?.variations.map((item: any) => ({
                                        ...item,
                                        price: parseFloat(item.price ? item.price : "0"),
                                        sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : item.discount_amount : "0")
                                    }));

                                    modPrice.sort((a: any, b: any) => {
                                        let aa: number;
                                        let bb: number;
                                        if (+a?.sale_price) {
                                            aa = +a?.sale_price
                                        } else {
                                            aa = +a?.price
                                        };

                                        if (+b?.sale_price) {
                                            bb = +b?.sale_price
                                        } else {
                                            bb = +b?.price
                                        };
                                        return aa - bb;
                                    })
                                }
                            }
                            else if (product?.bundle && product?.bundle?.length) {
                                for (const bundles of product?.bundle) {
                                    if (bundles?.discount_type && bundles?.amount) {
                                        if (bundles?.discount_type === "parsentage") {
                                            const discount = bundles?.amount
                                            const price = bundles?.Product?.price
                                            const discount_amount = (price - (price * discount) / 100).toFixed(2)
                                            bundles.Product.sale_price = discount_amount
                                            bundles.Product.discount_amount = new Decimal(discount_amount)
                                        } else {
                                            const discount = bundles?.amount
                                            const price = bundles?.Product?.price
                                            const discount_amount = ((price) - (discount)).toFixed(2)
                                            bundles.Product.sale_price = discount_amount
                                            bundles.Product.discount_amount = new Decimal(discount_amount)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    const totalProducts = getProducts?.data?.Total;
                    let totalPage = (totalProducts >= payload?.rowsPerPage) ? +(Math.ceil(totalProducts / payload?.rowsPerPage)) : 1;
                    let page_string = `Showing Products ${totalProducts} Result`;

                    let result: any = await Promise.all(
                        res.map(async (r: any, i: any) => {
                            let rating = 0;
                            let getProductRatingData = await prisma.userReview.findMany({
                                where: {
                                    product_id: r?.id
                                },
                                select: {
                                    item_rating: true
                                }
                            });

                            if (getProductRatingData.length) {
                                let ratingCul = 0;
                                for (let rating of getProductRatingData) {
                                    ratingCul += +rating?.item_rating;
                                }

                                rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

                                r.rating_count = +(rating).toFixed(1);
                            }

                            let attributes = await Promise.all(r.attributes.map(async (a: any, j: any) => {

                                let options = await prisma1.productToProductTerm.findMany({
                                    where: {
                                        product_id: r.id,
                                        attribute_id: a.id
                                    },
                                    select: {
                                        term: {
                                            select: {
                                                id: true,
                                                name: true
                                            }
                                        }
                                    }
                                });

                                let customOptions: { id: bigint; name: string; }[] = [];

                                options.map((op: any) => {
                                    customOptions.push({
                                        id: op.term.id,
                                        name: op.term.name
                                    });
                                })

                                a.options = customOptions;
                                return a;
                            }));

                            r.attributes = attributes;
                            let allVaraition = await Promise.all(r!.variations.map(async (v: any) => {
                                let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

                                    let options = await prisma.productVariationToProductTerm.findMany({
                                        where: {
                                            product_variation_id: v!.id,
                                            attribute_variation_id: a.id
                                        },
                                        select: {
                                            term: {
                                                select: {
                                                    id: true,
                                                    name: true
                                                }
                                            }
                                        }
                                    });

                                    let customOptions: { id: bigint; name: string; }[] = [];

                                    options.map((op: any) => {
                                        customOptions.push({
                                            id: op.term.id,
                                            name: op.term.name
                                        });
                                    })
                                    a.option = customOptions && customOptions[0] && customOptions[0]['name'];
                                    return a;
                                }));

                                v!.attributes = attributes;
                                return v;
                            }));

                            r.variations = allVaraition;

                            return r;
                        })
                    );

                    return service_success({
                        products: result,
                        total_products: totalProducts,
                        total_page: totalPage,
                        previous_page: payload?.page,
                        page_string,
                    });
                }
                else {
                    const categoryFilter = getProducts?.data?.filters?.categories;
                    const attributeFilter = getProducts?.data?.filters?.attributes;
                    const priceFilter = getProducts?.data?.filters?.filter_price;

                    let selectedFilterPrice = null;
                    if (payload?.min_price && payload?.max_price) {
                        const minPrice = +payload.min_price;
                        const maxPrice = +payload.max_price;

                        selectedFilterPrice = {
                            max_price: maxPrice,
                            min_price: minPrice,
                        };
                    }

                    return service_success({
                        categoryId: category_id,
                        categoryTitle: category.toLowerCase() || "",
                        categories: categoryFilter,
                        attributes: attributeFilter,
                        filter_price: {
                            min_price: priceFilter?.min_price,
                            max_price: priceFilter?.max_price
                        },
                        selected_filtered_price: selectedFilterPrice != null ? selectedFilterPrice : {
                            min_price: priceFilter?.min_price,
                            max_price: priceFilter?.max_price
                        }
                    });
                }
            } else {
                return service_error(getProducts?.error);
            }
        } catch (error) {
            return service_error(error)
        }
    }

    async searchProductsByAttributeService(
        attribute_id: number,          // main attribute
        page: number,
        limit: number,
        filter?: string,
        category_ids: number[] = [],   // AND categories
        attribute_ids: number[] = [],  // AND attributes
        min_price?: number,
        max_price?: number
    ): Promise<any> {
        try {
            if (!attribute_id) return service_success([]);

            const from = (page - 1) * limit;

            const filterQueries: any[] = [];

            /* ----------------------------------------------------
               1️⃣ MAIN ATTRIBUTE FILTER (must match)
            -----------------------------------------------------*/
            filterQueries.push({
                bool: {
                    should: [
                        { nested: { path: "brand", query: { term: { "brand.id": attribute_id } } } },
                        { nested: { path: "breed", query: { term: { "breed.id": attribute_id } } } },
                        { nested: { path: "packsize", query: { term: { "packsize.id": attribute_id } } } }
                    ],
                    minimum_should_match: 1
                }
            });

            /* ----------------------------------------------------
               2️⃣ ADDITIONAL ATTRIBUTE FILTERS (AND condition)
            -----------------------------------------------------*/
            for (const aid of attribute_ids) {
                filterQueries.push({
                    bool: {
                        should: [
                            { nested: { path: "brand", query: { term: { "brand.id": aid } } } },
                            { nested: { path: "breed", query: { term: { "breed.id": aid } } } },
                            { nested: { path: "packsize", query: { term: { "packsize.id": aid } } } }
                        ],
                        minimum_should_match: 1
                    }
                });
            }

            /* ----------------------------------------------------
               3️⃣ CATEGORY FILTERS (AND condition)
            -----------------------------------------------------*/
            for (const cid of category_ids) {
                filterQueries.push({
                    nested: {
                        path: "category",
                        query: {
                            bool: {
                                must: [{ term: { "category.id": cid } }]
                            }
                        }
                    }
                });
            }

            /* ----------------------------------------------------
               4️⃣ PRICE RANGE FILTER
            -----------------------------------------------------*/
            if (min_price !== undefined && max_price !== undefined) {
                filterQueries.push({
                    bool: {
                        must: [
                            { range: { min_price: { lte: max_price } } },
                            { range: { max_price: { gte: min_price } } }
                        ]
                    }
                });
            }

            /* ----------------------------------------------------
               5️⃣ SORTING — SAME AS CATEGORY API
            -----------------------------------------------------*/
            let sortQuery: any[] = [];

            if (filter === "highPrice") {
                sortQuery.push({ "max_price": { order: "desc" } });
            } else if (filter === "lowPrice") {
                sortQuery.push({ "min_price": { order: "asc" } });
            } else if (filter === "latest") {
                sortQuery.push({ "date_created": { order: "desc" } });
            } else {
                sortQuery.push({ "total_stock_quantity": { order: "desc" } });
            }

            const finalSort = [
                {
                    _script: {
                        type: "number",
                        script: {
                            source: "return doc['total_stock_quantity'].value == 0 ? 1 : 0;"
                        },
                        order: "asc"
                    }
                },
                ...sortQuery
            ];

            /* ----------------------------------------------------
               6️⃣ FINAL ES QUERY
            -----------------------------------------------------*/
            const esQuery = { bool: { filter: filterQueries } };

            /* ----------------------------------------------------
               7️⃣ SIDEBAR FETCH
            -----------------------------------------------------*/
            const sidebarData = await esClient.search<any>({
                index: "products",
                query: esQuery,
                size: 10000
            });

            /* ----------------------------------------------------
               8️⃣ TOTAL COUNT
            -----------------------------------------------------*/
            const total = await esClient.search<any>({
                index: "products",
                query: esQuery,
                size: 0
            });

            const totalCount = typeof total.hits.total === "number"
                ? total.hits.total
                : total.hits.total.value;

            /* ----------------------------------------------------
               9️⃣ PAGINATED RESULTS
            -----------------------------------------------------*/
            const response = await esClient.search<any>({
                index: "products",
                query: esQuery,
                from,
                size: limit,
                sort: finalSort
            });

            const PaginatedProducts = response.hits.hits.map(hit =>
                BigInt(hit._source.product_id)
            );

            /* ----------------------------------------------------
               🔟 SIDEBAR FILTERS
            -----------------------------------------------------*/
            const allHits = sidebarData.hits.hits.map(h => h._source);

            /* ----------------------------------------------------
               CATEGORY SORTING (A → Z)
            -----------------------------------------------------*/
            const categoriesMap = new Map();
            allHits.forEach(p => {
                p.category?.forEach(cat => {
                    categoriesMap.set(cat.id, { id: String(cat.id), name: cat.name });
                });
            });

            let uniqueCategories = Array.from(categoriesMap.values());
            uniqueCategories.sort((a, b) => a.name.localeCompare(b.name));

            /* ----------------------------------------------------
               ATTRIBUTE SORTING + MAIN ATTRIBUTE ON TOP
            -----------------------------------------------------*/
            const brandMap = new Map();
            const breedMap = new Map();
            const packsizeMap = new Map();

            allHits.forEach(p => {
                p.brand?.forEach(b => brandMap.set(b.id, { id: Number(b.id), name: b.name }));
                p.breed?.forEach(b => breedMap.set(b.id, { id: Number(b.id), name: b.name }));
                p.packsize?.forEach(pz => packsizeMap.set(pz.id, { id: Number(pz.id), name: pz.name }));
            });

            let brandList = Array.from(brandMap.values());
            let breedList = Array.from(breedMap.values());
            let packsizeList = Array.from(packsizeMap.values());

            // Sort A → Z
            brandList.sort((a, b) => a.name.localeCompare(b.name));
            breedList.sort((a, b) => a.name.localeCompare(b.name));
            packsizeList.sort((a, b) => a.name.localeCompare(b.name));

            // Move main attribute to TOP of correct group
            function reorderMain(list: any[], mainId: number) {
                const index = list.findIndex(i => i.id === mainId);
                if (index > -1) {
                    const item = list.splice(index, 1)[0];
                    list.unshift(item);
                }
                return list;
            }

            brandList = reorderMain(brandList, attribute_id);
            breedList = reorderMain(breedList, attribute_id);
            packsizeList = reorderMain(packsizeList, attribute_id);

            const attributes = [
                { BRAND: brandList, key: "BRAND" },
                { BREED: breedList, key: "BREED" },
                { PACKSIZE: packsizeList, key: "PACKSIZE" }
            ];

            /* ----------------------------------------------------
               1️⃣1️⃣ PRICE RANGE
            -----------------------------------------------------*/
            let globalMin = Infinity;
            let globalMax = -Infinity;

            allHits.forEach(p => {
                if (p.min_price < globalMin) globalMin = p.min_price;
                if (p.max_price > globalMax) globalMax = p.max_price;
            });

            const filter_price = {
                min_price: globalMin === Infinity ? 0 : globalMin,
                max_price: globalMax === -Infinity ? 0 : globalMax
            };

            /* ----------------------------------------------------
               FINAL RESPONSE
            -----------------------------------------------------*/
            return {
                success: true,
                error: null,
                data: {
                    PaginatedProducts,
                    Total: totalCount,
                    filters: {
                        categories: uniqueCategories,
                        attributes,
                        filter_price
                    }
                }
            };
        } catch (error: any) {
            const errorType = error?.meta?.body?.error?.type;
            if (
                errorType === "index_not_found_exception" &&
                !this.AllProductsReindexRunning
            ) {
                this.AllProductsReindexRunning = true;
                setImmediate(async () => {
                    try {
                        await indexAllProducts();
                        await indexCategoryBrandRanking();
                        console.log("All products reindexed");
                    } catch (e) {
                        console.error("Reindex failed", e);
                    } finally {
                        this.AllProductsReindexRunning = false;
                    }
                });
            }
            return {
                success: false,
                data: null,
                error
            };
        }
    }

    async getProductsByAttributeService(payload: any, slug: string, userId?: bigint) {
        try {
            const prisma1 = prisma.$extends({
                result: {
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
                    product: {
                        price: {
                            needs: { price: true },
                            compute(product) {
                                return +(product?.price);
                            }
                        },
                        average_rating: {
                            needs: { average_rating: true },
                            compute(product) {
                                return product?.average_rating ? +(product?.average_rating) : 0
                            }
                        },
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        },
                        isInWishlist: {
                            needs: { id: true },
                            async compute(product) {
                                if (!userId) {
                                    return false;
                                } else {
                                    const wish = await prisma.userWishList.findFirst({
                                        where: { user_id: userId, product_id: product?.id, list_type: 'WISHLIST' },
                                        select: { id: true }
                                    });
                                    return !!wish;
                                }
                            }
                        }

                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    }
                },
            })
            const attributeData = await prisma1.productAttributeTerm.findUnique({
                where: {
                    slug: slug.toLowerCase().trim(),
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                }
            });
            const attribute_term_id = Number(attributeData?.id)
            const attribute_term = String(attributeData?.name)

            const page = Number(payload?.page || 1);
            const limit = Number(payload?.rowsPerPage || 40);

            const category_ids = Array.isArray(payload?.category_ids)
                ? payload?.category_ids.map(Number)
                : [];
            const attribute_ids = Array.isArray(payload?.attribute_term_ids)
                ? payload?.attribute_term_ids.map(Number)
                : [];

            const min_price = payload?.min_price ? Number(payload?.min_price) : undefined;
            const max_price = payload?.max_price ? Number(payload?.max_price) : undefined;
            const filter = payload?.sorting || null;

            const getProducts = await this.searchProductsByAttributeService(
                attribute_term_id,
                page,
                limit,
                filter,
                category_ids,
                attribute_ids,
                min_price,
                max_price
            )
            let conditions = [];
            if (getProducts?.success && getProducts?.data !== null) {
                const productIds: any = getProducts?.data?.PaginatedProducts
                if (productIds && productIds.length > 0) {
                    conditions.push({ id: { in: productIds } });
                }
                let giveFilter = payload?.giveFilter ? payload?.giveFilter : false;

                if (!giveFilter) {
                    if (productIds.length <= 0) {
                        return service_success({
                            products: [],
                            total_products: 0,
                            total_page: 0,
                            previous_page: 0,
                            page_string: "",
                        });
                    }
                    const rawProducts: any = await prisma1.product.findMany({
                        where: {
                            AND: conditions,
                            status_id: 1,
                            // total_stock_quantity: {
                            //     gt: 0
                            // }
                        },
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            average_rating: true,
                            menu_order: true,
                            rating_count: true,
                            sale_price: true,
                            discount_amount: true,
                            max_price: true,
                            min_price: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                            bundle_enable: true,
                            bundle: {
                                orderBy: {
                                    bundle_size: "desc"
                                },
                                select: {
                                    id: true,
                                    bundle_size: true,
                                    discount_type: true,
                                    amount: true,
                                    Product: {
                                        select: {
                                            id: true,
                                            price: true,
                                            regular_price: true,
                                            sale_price: true,
                                            discount_amount: true
                                        }
                                    }
                                }
                            },
                            stock_quantity: true,
                            total_stock_quantity: true,
                            stock_status_id: true,
                            type: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            status: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            categories: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            attributes: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    options: {
                                        select: {
                                            id: true,
                                            name: true,
                                        }
                                    }
                                }
                            },
                            tags: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true
                                }
                            },
                            variations: {
                                orderBy: {
                                    display_rank: 'asc'
                                },
                                select: {
                                    id: true,
                                    description: true,
                                    price: true,
                                    sale_price: true,
                                    stock_quantity: true,
                                    discount_amount: true,
                                    discount: {
                                        select: {
                                            title: true,
                                            enable: true,
                                            DiscountRange: {
                                                select: {
                                                    type: true,
                                                    value: true
                                                }
                                            },
                                            DiscountRuleLimit: {
                                                select: {
                                                    valid_from: true,
                                                    valid_to: true
                                                }
                                            }
                                        }
                                    },
                                    display_rank: true,
                                    attributes: {
                                        select: {
                                            id: true,
                                            name: true,
                                        }
                                    },
                                    image: true
                                }
                            },
                            images: {
                                orderBy: {
                                    main_image: "desc"
                                },
                                select: {
                                    id: true,
                                    src: true,
                                    name: true,
                                },
                            },
                            isInWishlist: true
                        },
                    });

                    const idOrder = productIds.map(id => id.toString());
                    const sortedProducts = rawProducts.sort((a, b) =>
                        idOrder.indexOf(a.id.toString()) - idOrder.indexOf(b.id.toString())
                    );

                    const res = await Promise.all(
                        sortedProducts.map(async (prod: any) => {
                            const isInWishlist = await prod.isInWishlist;
                            return {
                                ...prod,
                                isInWishlist
                            };
                        })
                    );

                    let buy_get_qtys = await orderService.fetchBuyGetQtysList();
                    if (res && buy_get_qtys?.length) {
                        const now = new Date();
                        (res as any[]).forEach(product => {
                            product.buyXGetY = null;
                            for (const offer of buy_get_qtys) {
                                const found = offer.inList.some((id: bigint | number | string) =>
                                    id.toString() === product.id.toString()
                                );

                                if (found) {
                                    const validFrom = offer?.valid_from ? startOfDay(new Date(offer.valid_from)) : startOfDay(new Date());
                                    const validTo = offer?.valid_to ? endOfDay(new Date(offer.valid_to)) : endOfDay(new Date("9999-12-31T00:00:00Z"));
                                    if (validFrom) validFrom.setHours(0, 0, 0, 0);

                                    const isWithinDateRange =
                                        (!validFrom || now >= validFrom) && (!validTo || now <= validTo);

                                    if (isWithinDateRange) {
                                        product.buyXGetY = {
                                            buy_q: offer.buy_qty,
                                            get_q: offer.get_qty,
                                            title: offer.title || "Buy X Get Y",
                                            enable: offer.enable,
                                            valid_from: validFrom,
                                            valid_to: validTo,
                                        };
                                    }
                                    break;
                                }
                            }
                        });
                    } else if (res) {
                        (res as any).buyXGetY = null;
                    }
                    if (res && res?.length) {
                        for (let product of res) {
                            if (product?.variations && product?.variations?.length) {
                                if (product?.type?.title == "Simple Product") {
                                    product.variations = []
                                }
                                if (product?.bundle_enable === false) {
                                    product.bundle = []
                                }
                                else {
                                    const modPrice = product?.variations.map((item: any) => ({
                                        ...item,
                                        price: parseFloat(item.price ? item.price : "0"),
                                        sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : item.discount_amount : "0")
                                    }));

                                    modPrice.sort((a: any, b: any) => {
                                        let aa: number;
                                        let bb: number;
                                        if (+a?.sale_price) {
                                            aa = +a?.sale_price
                                        } else {
                                            aa = +a?.price
                                        };

                                        if (+b?.sale_price) {
                                            bb = +b?.sale_price
                                        } else {
                                            bb = +b?.price
                                        };
                                        return aa - bb;
                                    })
                                }
                            }
                            else if (product?.bundle && product?.bundle?.length) {
                                for (const bundles of product?.bundle) {
                                    if (bundles?.discount_type && bundles?.amount) {
                                        if (bundles?.discount_type === "parsentage") {
                                            const discount = bundles?.amount
                                            const price = bundles?.Product?.price
                                            const discount_amount = (price - (price * discount) / 100).toFixed(2)
                                            bundles.Product.sale_price = discount_amount
                                            bundles.Product.discount_amount = new Decimal(discount_amount)
                                        } else {
                                            const discount = bundles?.amount
                                            const price = bundles?.Product?.price
                                            const discount_amount = ((price) - (discount)).toFixed(2)
                                            bundles.Product.sale_price = discount_amount
                                            bundles.Product.discount_amount = new Decimal(discount_amount)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    const totalProducts = getProducts?.data?.Total;
                    let totalPage = (totalProducts >= payload?.rowsPerPage) ? +(Math.ceil(totalProducts / payload?.rowsPerPage)) : 1;
                    let page_string = `Showing Products ${totalProducts} Result`;

                    let result: any = await Promise.all(
                        res.map(async (r: any, i: any) => {
                            let rating = 0;
                            let getProductRatingData = await prisma.userReview.findMany({
                                where: {
                                    product_id: r?.id
                                },
                                select: {
                                    item_rating: true
                                }
                            });

                            if (getProductRatingData.length) {
                                let ratingCul = 0;
                                for (let rating of getProductRatingData) {
                                    ratingCul += +rating?.item_rating;
                                }

                                rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

                                r.rating_count = +(rating).toFixed(1);
                            }

                            let attributes = await Promise.all(r.attributes.map(async (a: any, j: any) => {

                                let options = await prisma1.productToProductTerm.findMany({
                                    where: {
                                        product_id: r.id,
                                        attribute_id: a.id
                                    },
                                    select: {
                                        term: {
                                            select: {
                                                id: true,
                                                name: true
                                            }
                                        }
                                    }
                                });

                                let customOptions: { id: bigint; name: string; }[] = [];

                                options.map((op: any) => {
                                    customOptions.push({
                                        id: op.term.id,
                                        name: op.term.name
                                    });
                                })

                                a.options = customOptions;
                                return a;
                            }));

                            r.attributes = attributes;
                            let allVaraition = await Promise.all(r!.variations.map(async (v: any) => {
                                let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

                                    let options = await prisma.productVariationToProductTerm.findMany({
                                        where: {
                                            product_variation_id: v!.id,
                                            attribute_variation_id: a.id
                                        },
                                        select: {
                                            term: {
                                                select: {
                                                    id: true,
                                                    name: true
                                                }
                                            }
                                        }
                                    });

                                    let customOptions: { id: bigint; name: string; }[] = [];

                                    options.map((op: any) => {
                                        customOptions.push({
                                            id: op.term.id,
                                            name: op.term.name
                                        });
                                    })
                                    a.option = customOptions && customOptions[0] && customOptions[0]['name'];
                                    return a;
                                }));

                                v!.attributes = attributes;
                                return v;
                            }));

                            r.variations = allVaraition;

                            return r;
                        })
                    );

                    return service_success({
                        products: result,
                        total_products: totalProducts,
                        total_page: totalPage,
                        previous_page: payload?.page,
                        page_string,
                    });
                }
                else {
                    const categoryFilter = getProducts?.data?.filters?.categories;
                    const attributeFilter = getProducts?.data?.filters?.attributes;
                    const priceFilter = getProducts?.data?.filters?.filter_price;

                    let selectedFilterPrice = null;
                    if (payload?.min_price && payload?.max_price) {
                        const minPrice = +payload.min_price;
                        const maxPrice = +payload.max_price;

                        selectedFilterPrice = {
                            max_price: maxPrice,
                            min_price: minPrice,
                        };
                    }

                    return service_success({
                        attributeId: attribute_term_id,
                        attributeTitle: attribute_term,
                        categories: categoryFilter,
                        attributes: attributeFilter,
                        filter_price: {
                            min_price: priceFilter?.min_price,
                            max_price: priceFilter?.max_price
                        },
                        selected_filtered_price: selectedFilterPrice != null ? selectedFilterPrice : {
                            min_price: priceFilter?.min_price,
                            max_price: priceFilter?.max_price
                        }
                    });
                }
            } else {
                return service_error(getProducts?.error);
            }
        } catch (error) {
            return service_error(error)
        }
    }

    async getAttributeTypeMap(attributeIds: number[]) {
        if (attributeIds.length === 0) return { brandIds: [], breedIds: [], packsizeIds: [] };

        const terms = await prisma.productAttributeTerm.findMany({
            where: {
                id: { in: attributeIds }
            },
            select: {
                id: true,
                product_attribute_id: true
            }
        });

        const brandIds: number[] = [];
        const breedIds: number[] = [];
        const packsizeIds: number[] = [];

        for (const t of terms) {
            if (t.product_attribute_id === BigInt(1)) brandIds.push(Number(t.id));
            else if (t.product_attribute_id === BigInt(2)) breedIds.push(Number(t.id));
            else if (t.product_attribute_id === BigInt(3)) packsizeIds.push(Number(t.id));
        }

        return { brandIds, breedIds, packsizeIds };
    }
    //###################################################################################################

    async updateProductAttributeTermImageService(payload: any) {
        try {
            if (payload?.product_attribute_term_id) {
                let res = null;

                let checkTermImage = await prisma.productTermImage.count({
                    where: {
                        term_id: payload?.product_attribute_term_id
                    }
                });

                if (checkTermImage) {
                    res = await prisma.productTermImage.update({
                        where: {
                            term_id: payload?.product_attribute_term_id
                        },
                        data: {
                            image: `${payload?.filename}` !== "undefined" && `${payload?.filename}` !== undefined ? `${payload?.filename}` : "",
                        }
                    })
                } else {
                    res = await prisma.productTermImage.create({
                        data: {
                            image: `${payload?.filename}` !== "undefined" && `${payload?.filename}` !== undefined ? `${payload?.filename}` : "",
                            term_id: payload?.product_attribute_term_id
                        }
                    })
                }
                await prisma.adminLog.create({
                    data: {
                        note: `Product attribute term image updated by Admin. Id: ${payload?.product_attribute_term_id}`,
                        field: "productAttributeTerm",
                        status: "updated"
                    }
                })
                return service_success(res);

            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error)
        }
    }

    async displayPopularKeywords() {
        try {
            const results = await prisma.popularSearch.groupBy({
                by: ['searchterm'],
                _sum: {
                    searchcount: true,
                },
                orderBy: {
                    _sum: {
                        searchcount: 'desc',
                    },
                },
                take: 50,
            });

            return service_success(results);
        } catch (error) {
            console.error("Error fetching popular keywords:", error);
            return service_error(error);
        }
    }

    async getPopularSearchListService() {
        try {
            let res = await prisma.popularSearch.findMany({
                take: 100,
                skip: 0
            });

            let searchKey = [];
            for (let key of res) {
                if (key?.searchterm) {
                    searchKey.push(key?.searchterm);
                }
            }

            // Convert the array to a set to remove duplicates
            var uniqueValuesSet = new Set(searchKey);

            // Convert the set back to an array
            var uniqueArray = Array.from(uniqueValuesSet);

            return service_success(uniqueArray);
        } catch (error) {
            return service_error(error);
        }
    }


    async getProductOfferListService(payload: any) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                            },
                        },
                    },
                    product: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    }
                },
            })

            let res = await prisma1.offer.findMany({
                skip: (payload?.page - 1) * payload?.rowsPerPage,
                take: payload?.rowsPerPage,
                where: {
                    product_offer: {
                        status_id: 1
                    }
                },
                orderBy: {
                    offer_rank: "asc"
                },
                select: {
                    id: true,
                    offer_rank: true,
                    product_offer: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            rating_count: true,
                            stock_quantity: true,
                            average_rating: true,
                            sale_price: true,
                            type: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            status: {
                                select: {
                                    id: true,
                                    title: true,
                                }
                            },
                            images: {
                                select: {
                                    id: true,
                                    name: true,
                                    src: true
                                }
                            },
                            variations: {
                                select: {
                                    id: true,
                                    price: true,
                                    sale_price: true,
                                    stock_quantity: true,
                                    stock_status: true
                                }
                            }
                        }
                    },
                    created_at: true
                }
            });
            console.log("res++++++", res);

            let offerList: any = [];
            let filteredProducts = [];

            if (res && res?.length) {
                for (let offer of res) {
                    if (offer?.product_offer && Object.keys(offer?.product_offer).length != 0) {
                        if (offer?.product_offer?.variations && offer?.product_offer?.variations?.length) {
                            if (offer?.product_offer?.type?.title == "Simple Product") {
                                offer.product_offer.variations = []
                            } else {
                                // convert string price to float price
                                const modPrice = offer?.product_offer?.variations.map(item => ({
                                    ...item,
                                    price: parseFloat(item.price ? item.price : "0"),
                                    sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
                                }));

                                modPrice.sort((a: any, b: any) => {
                                    let aa: number;
                                    let bb: number;
                                    if (a?.sale_price) {
                                        aa = a?.sale_price
                                    } else {
                                        aa = a?.price
                                    };

                                    if (b?.sale_price) {
                                        bb = b?.sale_price
                                    } else {
                                        bb = b?.price
                                    };
                                    return aa - bb;
                                })

                                if (modPrice && modPrice?.length) {
                                    offer.product_offer.price = modPrice[0]?.price ? modPrice[0]?.price : 0;
                                    offer.product_offer.sale_price = modPrice[0]?.sale_price ? `${modPrice[0]?.sale_price}` : "";

                                }
                                // console.log('modPrice: ', modPrice)
                            }
                        }
                    }
                }

                for (let offer of res) {
                    if (offer?.product_offer && offer?.product_offer?.status && offer?.product_offer?.status?.title == 'Published') {

                        // rating calculation
                        let rating = 0;
                        let getProductRatingData = await prisma.userReview.findMany({
                            where: {
                                product_id: offer?.product_offer?.id
                            },
                            select: {
                                item_rating: true
                            }
                        });

                        if (getProductRatingData.length) {
                            let ratingCul = 0;
                            for (let rating of getProductRatingData) {
                                ratingCul += +rating?.item_rating;
                            }

                            rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

                            offer.product_offer.rating_count = +(rating).toFixed(1);
                        }


                        filteredProducts.push(offer);
                    }
                }
            }

            res.map((product) => {
                offerList.push({
                    ...product?.product_offer
                })
            })
            console.log("offerList++++", offerList);


            return service_success({ products: [...offerList], previous_page: payload?.page });
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductTypeService() {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productType: {
                        name: {
                            needs: { title: true },
                            compute(v) {
                                return v.title;
                            },
                        },
                        value: {
                            needs: { id: true },
                            compute(v) {
                                return v.id;
                            },
                        },
                    }
                },
            })
            const results = await prisma1.productType.findMany({
                select: {
                    value: true,
                    name: true
                }
            });

            return service_success(results);
        } catch (error) {
            console.error("Error:", error);
            return service_error(error);
        }
    }

    async getProductStockTypeService() {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productStockStatus: {
                        name: {
                            needs: { title: true },
                            compute(v) {
                                return v.title;
                            },
                        },
                        value: {
                            needs: { id: true },
                            compute(v) {
                                return v.id;
                            },
                        },
                    }
                },
            })
            const results = await prisma1.productStockStatus.findMany({
                select: {
                    value: true,
                    name: true
                }
            });

            return service_success(results);
        } catch (error) {
            console.error("Error:", error);
            return service_error(error);
        }
    }

    async getProductBrandListService(payload: { attribute_id: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productTermImage: {
                        image: {
                            needs: {
                                image: true,
                                term_id: true,
                            }, compute(data) {
                                // return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                if (data.image != null && data.image != '' && data.image != undefined) {
                                    const localPath = path.join(`uploads/${process.env.TERM_IMAGE_PATH}`, data.image);
                                    if (!fs.existsSync(localPath)) {
                                        return ``;
                                    }
                                    return `${process.env.BASE_PATH}/uploads/${process.env.TERM_IMAGE_PATH}/${data.image}`
                                } else {
                                    return ``;
                                }
                            }
                        }
                    },
                    product: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    productAttributeTerm: {
                        name: {
                            needs: {
                                name: true,
                            },
                            compute(data) {
                                return data?.name.replace('&amp;', '&');
                            }
                        }
                    },
                },
            })

            let res = await prisma1.productAttributeTerm.findMany({
                orderBy: {
                    rank: "asc",
                },
                where: {
                    product_attribute_id: payload?.attribute_id,
                    status_id: 1,
                    OR: [
                        {
                            productTerms: {
                                some: {
                                    product: {
                                        status_id: 1
                                    }
                                }
                            }
                        },
                        {
                            ProductVariationToProductTerm: {
                                some: {
                                    product_veiration: {
                                        status_id: 1
                                    }
                                }
                            }
                        }
                    ]
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    rank: true,
                    productTermImage: {
                        select: {
                            id: true,
                            image: true
                        }
                    },
                    _count: {
                        select: {
                            productTerms: {
                                where: {
                                    product: {
                                        status_id: 1
                                    }
                                }
                            },
                            ProductVariationToProductTerm: {
                                where: {
                                    product_veiration: {
                                        status_id: 1
                                    }
                                }
                            }
                        }
                    }
                }
            });
            // console.log("res++++++++", res);

            const filteredRes = res.filter(item =>
                item._count.productTerms > 0 || item._count.ProductVariationToProductTerm > 0
            );
            const sortedRes = filteredRes.sort((a, b) => {
                if (a.rank === 0 && b.rank !== 0) return 1;
                if (b.rank === 0 && a.rank !== 0) return -1;
                return a.rank - b.rank;
            });

            const finalData = sortedRes.map(item => ({
                id: item.id,
                name: item.name,
                slug: item.slug,
                rank: item.rank,
                productTermImage: item.productTermImage || null,
                product_count: item._count.productTerms,
                variation_count: item._count.ProductVariationToProductTerm
            }));
            return service_success(finalData);
        } catch (error) {
            return service_error(error);
        }
    }

    async getAllProductCount() {
        try {
            const totalProduct = await prisma.product.count({
                where: {
                    status: {
                        title: 'Published'
                    }
                }
            });
            return service_success(totalProduct);
        } catch (error) {
            return service_error(error);
        }
    }

    async createProductMetaDataService(payload: { page: number, totalDataPerPage: number }) {
        try {
            const productData = await prisma.product.findMany({
                skip: (payload?.page - 1) * payload?.totalDataPerPage,
                take: payload?.totalDataPerPage,
                select: {
                    id: true,
                    name: true,
                    description: true,
                    categories: {
                        select: {
                            id: true,
                            name: true
                        }
                    },
                    productTerms: {
                        select: {
                            term: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            }
                        }
                    }
                }
            });

            if (productData && productData?.length) {
                let meta_key = ''
                // let meta_key = [];

                for (let product of productData) {
                    let isProductAvailable = await prisma.metaData.count({
                        where: {
                            table_id: product?.id,
                            table_name: 'product',
                            key: '_meta_info'
                        }
                    });

                    if (product && product?.categories && product?.categories?.length) {
                        for (let details of product?.categories) {
                            // meta_key.push(details?.name);
                            meta_key = (meta_key == '') ? `${details?.name}` : `${meta_key}, ${details?.name}`;
                        }
                    }

                    if (product && product?.productTerms && product.productTerms?.length) {
                        for (let details of product?.productTerms) {
                            // meta_key.push(details?.term?.name);
                            meta_key = (meta_key == '') ? `${details?.term?.name}` : `${meta_key}, ${details?.term?.name}`;
                        }
                    }

                    let title = product?.name;
                    let description = product?.description ? product?.description?.substring(0, 40) : '';

                    let metaDetails = {
                        meta_title: title,
                        meta_description: description,
                        meta_key: meta_key
                    }

                    if (isProductAvailable) {
                        await prisma.metaData.updateMany({
                            where: {
                                table_id: product?.id,
                                table_name: 'product',
                                key: '_meta_info'
                            },
                            data: {
                                table_id: product?.id,
                                table_name: 'product',
                                key: '_meta_info',
                                value: JSON.stringify(metaDetails)
                            }
                        })
                        await prisma.adminLog.create({
                            data: {
                                note: `Product metadata updated by Admin.`,
                                field: "metaData",
                                status: "updated"
                            }
                        })
                    } else {
                        await prisma.metaData.create({
                            data: {
                                table_id: product?.id,
                                table_name: 'product',
                                key: '_meta_info',
                                value: JSON.stringify(metaDetails)
                            }
                        })
                        await prisma.adminLog.create({
                            data: {
                                note: `Product metadata created by Admin.`,
                                field: "metaData",
                                status: "created"
                            }
                        })
                    }

                }
            }

            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }

    async getProductMetaBySlugService(slug: string) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    metaData: {
                        value: {
                            needs: {
                                value: true
                            },
                            compute(data) {
                                if (data.value) {
                                    return JSON.parse(data.value);
                                }
                            }
                        },
                    }
                }
            });

            let getProductDetails = await prisma.product.findFirst({
                where: {
                    slug: slug
                },
                select: {
                    id: true,
                    name: true
                }
            });

            if (getProductDetails && getProductDetails?.id) {
                const productMetas = await prisma1.metaData.findFirst({
                    where: {
                        table_id: getProductDetails?.id,
                        table_name: 'product',
                        key: '_meta_info',
                    },
                    select: {
                        value: true
                    }
                });

                let data = null;
                let metaDatas = [];
                if (productMetas && productMetas?.value) {
                    data = {
                        id: getProductDetails?.id,
                        title: getProductDetails?.name,
                        slug: slug,
                        meta_data: productMetas?.value
                    };

                    // for (let metas of pageMetas?.page_metas) {
                    //     if (metas && metas?.value) {
                    //         metaDatas.push({ ...metas?.value })
                    //     }
                    // }
                }

                return service_success(data);
            } else {
                return service_error("Information isn't available!");
            }

        } catch (error) {
            return service_error(error);
        }
    }
    async searchRelevantSearch2(queries: any) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                            },
                        },
                    },
                },
            })

            let searchWord = '';
            if (queries?.search?.trim()) {
                searchWord = (queries?.search).trim();
            }

            if (!searchWord) return service_success([]);
            const popular = await prisma.popularSearch.groupBy({
                by: ['searchterm'],
                orderBy: { _sum: { searchcount: 'desc' } },
                _sum: { searchcount: true },
                where: {
                    searchterm: { contains: searchWord, mode: 'insensitive' }
                },
                take: 6
            });

            const usedProductIds = new Set<number>();
            const usedImages = new Set<string>();

            const results = await Promise.all(
                popular.map(async ({ searchterm, _sum }) => {
                    let searchWord = searchterm;
                    const sanitizedStr = searchWord
                        .toLowerCase()
                        .replace(/[^a-z0-9\s-]/g, '')
                        .replace(/[-]/g, ' ')
                        .replace(/\s+/g, ' ')
                        .trim();
                    const tokens = sanitizedStr.split(' ').filter(Boolean);
                    if (!tokens.length) {
                        tokens.push('default');
                    }
                    searchWord = tokens.join(' & ');

                    const products = await prisma1.product.findMany({
                        take: 10,
                        where: {
                            AND: [
                                {
                                    OR: [
                                        { name: { search: searchWord, mode: "insensitive" } },
                                        { slug: { search: searchWord, mode: "insensitive" } }
                                    ]
                                },
                                { price: { gt: 0 } },
                                { id: { notIn: [...usedProductIds] } }
                            ]
                        },
                        select: {
                            id: true,
                            images: {
                                take: 6,
                                orderBy: [
                                    { main_image: 'desc' },
                                    { display_rank: 'asc' }
                                ],
                                select: { src: true }
                            }
                        }
                    });

                    let selectedImage: string | null = null;

                    for (const product of products) {
                        for (const img of product.images) {
                            if (!usedImages.has(img.src)) {
                                selectedImage = img.src;
                                usedProductIds.add(Number(product.id));
                                usedImages.add(img.src);
                                break;
                            }
                        }
                        if (selectedImage) break;
                    }

                    if (!selectedImage) {
                        const category = await prisma1.productCategory.findFirst({
                            where: {
                                OR: [
                                    { name: { search: searchWord, mode: "insensitive" } },
                                    { slug: { search: searchWord, mode: "insensitive" } }
                                ]
                            },
                            select: {
                                products: {
                                    take: 10,
                                    where: {
                                        id: { notIn: [...usedProductIds] }
                                    },
                                    select: {
                                        id: true,
                                        images: {
                                            take: 6,
                                            select: { src: true }
                                        }
                                    }
                                }
                            }
                        });

                        const fallbackImages =
                            category?.products?.flatMap(p =>
                                p.images.map(i => ({ src: i.src, productId: p.id }))
                            ) ?? [];

                        for (const { src, productId } of fallbackImages) {
                            if (!usedImages.has(src)) {
                                selectedImage = src;
                                usedProductIds.add(Number(productId));
                                usedImages.add(src);
                                break;
                            }
                        }
                    }

                    return {
                        name: searchterm,
                        images: selectedImage ? [selectedImage] : [],
                        relevance: _sum.searchcount
                    };
                })
            );


            return service_success(results);
        } catch (error) {
            return service_error(error);
        }
    }

    async searchRelevantSearch(queries: any) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                            },
                        },
                    },
                },
            })

            let searchWord = '';
            if (queries?.search?.trim()) {
                searchWord = (queries?.search).trim();
            }

            if (!searchWord) return service_success([]);
            const popular = await prisma.popularSearch.groupBy({
                by: ['searchterm'],
                orderBy: { _sum: { searchcount: 'desc' } },
                _sum: { searchcount: true },
                where: {
                    searchterm: { contains: searchWord, mode: 'insensitive' }
                },
                take: 6
            });

            // const results = await Promise.all(
            //     popular.map(async ({ searchterm, _sum }) => {
            //         let searchWord = searchterm
            //         var sanitizedStr = searchWord.replace(/[&|\\$%@"`*+><!^()]/g, '');
            //         var newStr = sanitizedStr.replace(/\s+/g, ' ').split(" ");
            //         searchWord = newStr.join(' & ');
            //         console.log("searchWord--->>>>", searchWord);

            //         const product = await prisma1.product.findFirst({
            //             where: {
            //                 OR: [
            //                     {
            //                         name: {
            //                             search: searchWord,
            //                             mode: "insensitive"
            //                         }
            //                     },
            //                     {
            //                         slug: {
            //                             search: searchWord,
            //                             mode: "insensitive"
            //                         }
            //                     }
            //                 ],
            //                 // name: { contains: searchterm, mode: 'insensitive' }
            //             },
            //             select: {
            //                 images: {
            //                     take: 1,
            //                     select: { src: true, product_id: true }
            //                 }
            //             }
            //         });

            //         console.log("product-->>>>", product);

            //         let fallbackImages: string[] = [];
            //         if (!product?.images?.length) {
            //             const category = await prisma1.productCategory.findFirst({
            //                 where: {
            //                     OR: [
            //                         {
            //                             name: {
            //                                 search: searchWord,
            //                                 mode: "insensitive"
            //                             }
            //                         },
            //                         {
            //                             slug: {
            //                                 search: searchWord,
            //                                 mode: "insensitive"
            //                             }
            //                         }
            //                     ],
            //                 },
            //                 select: {
            //                     products: {
            //                         select: {
            //                             images: {
            //                                 take: 1,
            //                                 select: { src: true, product_id: true }
            //                             }
            //                         }
            //                     }
            //                 }
            //             })

            //             fallbackImages =
            //                 category?.products?.[0]?.images
            //                     ?.map(i => i.src)
            //                     .filter(Boolean) ?? [];
            //             console.log("fallbackImages---->>>>>", fallbackImages);

            //         }

            //         const images =
            //             product?.images?.length
            //                 ? product.images.map(i => i.src).filter(Boolean)
            //                 : fallbackImages;
            //         return {
            //             name: searchterm,
            //             images, //: images[0],
            //             relevance: _sum.searchcount,
            //         };
            //     })
            // );

            const usedImages = new Set<string>();

            const results = await Promise.all(
                popular.map(async ({ searchterm, _sum }) => {
                    let searchWord = searchterm;
                    var sanitizedStr = searchWord.replace(/[&|\\$%@"`*+><!^()]/g, '');
                    var newStr = sanitizedStr.replace(/\s+/g, ' ').split(" ");
                    searchWord = newStr.join(' & ');
                    console.log("searchWord----->>>>>>", searchWord);

                    const products = await prisma1.product.findMany({
                        take: 1,
                        where: {
                            OR: [
                                { name: { search: searchWord, mode: "insensitive" } },
                                { slug: { search: searchWord, mode: "insensitive" } }
                            ],
                            price: { gt: 0 }
                        },

                        select: { images: { take: 6, select: { src: true } } }
                    });
                    const product = products?.[0];
                    console.log("product-->>>", product);

                    let fallbackImages: string[] = [];
                    if (!product?.images?.length) {
                        const category = await prisma1.productCategory.findFirst({
                            where: {
                                OR: [
                                    { name: { search: searchWord, mode: "insensitive" } },
                                    { slug: { search: searchWord, mode: "insensitive" } }
                                ]
                            },
                            select: {
                                products: {
                                    take: 3,
                                    select: {
                                        images: {
                                            take: 3,
                                            select: { src: true }
                                        }
                                    }
                                }
                            }
                        });

                        fallbackImages = (
                            category?.products?.flatMap(p => p.images.map(i => i.src)) ?? []
                        ).filter(Boolean);
                    }

                    const allImages = [
                        ...(product?.images?.map(i => i.src) || []),
                        ...fallbackImages
                    ].filter(Boolean);

                    const uniqueImage = allImages.find(img => !usedImages.has(img));
                    if (uniqueImage) usedImages.add(uniqueImage);

                    return {
                        name: searchterm,
                        images: uniqueImage ? [uniqueImage] : [],
                        relevance: _sum.searchcount
                    };
                })
            );


            return service_success(results);
        } catch (error) {
            return service_error(error);
        }
    }

    // async searchRelevantSearch(queries: any) {
    //     try {
    //         let searchWord = '';
    //         let newStr = [];

    //         if (queries?.search) {
    //             let str = (queries?.search).trim();
    //             newStr = str.split(" ");
    //             // searchWord = newStr.join(' | ');
    //             searchWord = str;
    //         }

    //         if (searchWord != '') {
    //             // let products = await prisma.product.findMany({
    //             //     where: {
    //             //         OR: [
    //             //             {
    //             //                 name: {
    //             //                     contains: searchWord,
    //             //                     mode: 'insensitive'
    //             //                 }
    //             //             },
    //             //             {
    //             //                 description: {
    //             //                     contains: searchWord,
    //             //                     mode: 'insensitive'
    //             //                 }
    //             //             },
    //             //             {
    //             //                 short_description: {
    //             //                     contains: searchWord,
    //             //                     mode: 'insensitive'
    //             //                 }
    //             //             },
    //             //             {
    //             //                 slug: {
    //             //                     contains: searchWord,
    //             //                     mode: 'insensitive'
    //             //                 }
    //             //             },
    //             //             {
    //             //                 categories: {
    //             //                     some: {
    //             //                         name: {
    //             //                             contains: searchWord,
    //             //                             mode: 'insensitive'
    //             //                         },
    //             //                     }
    //             //                 }
    //             //             }
    //             //         ]
    //             //     },
    //             //     select: {
    //             //         // id: true,
    //             //         name: true,
    //             //         // description: true,
    //             //         // short_description: true
    //             //     }
    //             // });

    //             let getPopularSearchList = await prisma.popularSearch.groupBy({
    //                 by: ['searchterm'],
    //                 orderBy: {
    //                     _sum: {
    //                         searchcount: 'desc',
    //                     },
    //                 },
    //                 _sum: {
    //                     searchcount: true,
    //                 },
    //                 where: {
    //                     searchterm: {
    //                         // search: searchWord
    //                         contains: searchWord,    // Filter terms containing 'searchWord'
    //                         mode: 'insensitive',     // Make the search case-insensitive
    //                     },
    //                 },
    //                 take: 6,
    //             });

    //             // let sortedProducts = getPopularSearchList
    //             // .map(product => ({ product, relevance: this.calculateRelevance(getPopularSearchList, newStr) }))
    //             // .filter((item: any) => item._sum.searchcount > 0 && item.searchterm.toLowerCase().includes(newStr))  // Filter out irrelevant products
    //             // .filter((item: any) => item._sum.searchcount > 0 && item.searchterm.toLowerCase().includes(newStr))  // Filter out irrelevant products
    //             // .sort((a: any, b: any) => b._sum.searchcount - a._sum.searchcount);  // Sort by relevance

    //             let sortedProducts = getPopularSearchList.map(item => ({
    //                 name: item.searchterm,
    //                 relevance: item._sum.searchcount
    //             }));

    //             return service_success(sortedProducts);
    //         } else {
    //             return service_success('');
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getProductStockService(payload: productPaginationSchema) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                if (src.src) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                                }
                            },
                        },
                    },
                },
            });

            const conditions: any[] = [{ itemCode: { not: null } }];
            if (payload?.itemCode) {
                const searchInput = payload?.itemCode.trim();

                // if (!/^\d+$/.test(searchInput)) {
                //     return service_error({
                //         message: "Invalid item code. Please provide a numeric value.",
                //     });
                // }

                // const searchValue = searchInput;
                conditions.push({
                    OR: [{ itemCode: searchInput }],
                });
            }

            if (payload?.stock_id) {
                conditions.push({ stock_status_id: payload.stock_id });
            }
            const skip = (payload?.page - 1) * payload?.rowsPerPage;
            const take = payload?.rowsPerPage;
            const [products, variations] = await Promise.all([
                prisma.product.findMany({
                    skip,
                    take,
                    orderBy: { date_created: "desc" },
                    where: { AND: conditions },
                    select: {
                        id: true,
                        name: true,
                        itemCode: true,
                        stock_quantity: true,
                        // stock_status: true,
                        // variations: {
                        //     select: {
                        //         // id: true,
                        //         itemCode: true,
                        //         stock_quantity: true,
                        //         // stock_status: true,
                        //     },
                        // },
                    },
                }),
                prisma.productVariation.findMany({
                    skip,
                    take,
                    orderBy: { date_created: "desc" },
                    where: { AND: conditions },
                    select: {
                        id: true,
                        // name:true,
                        itemCode: true,
                        stock_quantity: true,
                        // stock_status: true,
                    },
                }),
            ]);

            if (products.length === 0 && variations.length === 0) {
                return service_error({
                    message: "No products found with the given item code or criteria.",
                });
            }
            return service_success({ products, variations });
        } catch (error) {
            return service_error(error);
        }
    }

    async addGenesysRequestService(payload: any) {
        try {
            const eventName = payload?.event_name;
            await prisma.tempProductGenesys.create({
                data: {
                    request: payload ? JSON.stringify(payload) : "",
                    event_name: eventName ? eventName : ""
                }
            })
            return service_success({});
        } catch (error) {
            return service_error(error);
        }
    }

    // async productManageService(payload: any) {
    //     try {
    //         const eventName = payload?.event_name;

    //         // if (eventName === "site.inventory.item.updated") {
    //         //     const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : payload?.resource;

    //         //     const siteCode = resource.site_code;
    //         //     const itemCode = resource.icode;
    //         //     const stockQty = Number(resource.closing_stock_qty);
    //         //     const lastModifiedOn = resource.lastmodifiedon;

    //         //     if (isNaN(stockQty)) {
    //         //         return service_error({
    //         //             message: "Invalid Input. Please provide numeric values for stock quantity.",
    //         //         });
    //         //     }

    //         //     let getStockStatusIdForProductOutOfStock = await prisma.productStockStatus.findFirst({
    //         //         where: {
    //         //             title: 'Out of stock'
    //         //         }
    //         //     });

    //         //     if (!(getStockStatusIdForProductOutOfStock && getStockStatusIdForProductOutOfStock?.id)) {
    //         //         return service_error({
    //         //             message: "Something went wrong. please try again!",
    //         //         });
    //         //     }

    //         //     let getStockStatusIdForProductInStock = await prisma.productStockStatus.findFirst({
    //         //         where: {
    //         //             title: 'In stock'
    //         //         }
    //         //     });

    //         //     if (!(getStockStatusIdForProductInStock && getStockStatusIdForProductInStock?.id)) {
    //         //         return service_error({
    //         //             message: "Something went wrong. please try again!",
    //         //         });
    //         //     }

    //         //     const product = await prisma.product.findFirst({
    //         //         where: {
    //         //             itemCode: itemCode,
    //         //         },
    //         //     });

    //         //     let updatedProduct: any = null;
    //         //     let updatedProductVariation: any = null;

    //         //     if (product) {
    //         //         updatedProduct = await prisma.product.update({
    //         //             where: {
    //         //                 id: product.id,
    //         //             },
    //         //             data: {
    //         //                 stock_quantity: stockQty,
    //         //                 stock_status_id: stockQty > 0 ? getStockStatusIdForProductInStock?.id : getStockStatusIdForProductOutOfStock?.id,
    //         //                 // stock_status_id: stockQty > 0 ? BigInt(1) : BigInt(2),
    //         //                 date_modified: new Date(lastModifiedOn),
    //         //                 genesys_stock_update_paylaod: `${payload?.resource}`
    //         //             },
    //         //         });
    //         //     } else {
    //         //         const productVariation = await prisma.productVariation.findFirst({
    //         //             where: {
    //         //                 itemCode: itemCode,
    //         //             },
    //         //         });

    //         //         if (productVariation) {
    //         //             updatedProductVariation = await prisma.productVariation.update({
    //         //                 where: {
    //         //                     id: productVariation.id,
    //         //                 },
    //         //                 data: {
    //         //                     stock_quantity: stockQty,
    //         //                     stock_status_id: stockQty > 0 ? BigInt(1) : BigInt(2),
    //         //                     date_modified: new Date(lastModifiedOn),
    //         //                     date_modified_gmt: new Date(lastModifiedOn),
    //         //                     genesys_stock_update_paylaod: `${payload?.resource}`
    //         //                 },
    //         //             });
    //         //         } else {
    //         //             return service_error({
    //         //                 message: "Product with the given item code not found.",
    //         //             });
    //         //         }
    //         //     }

    //         //     const result = [];
    //         //     if (updatedProduct) {
    //         //         result.push({
    //         //             itemCode: updatedProduct.itemCode,
    //         //             stock: updatedProduct.stock_quantity,
    //         //             siteCode,
    //         //             lastModifiedOn: updatedProduct.last_modified_on,
    //         //         });
    //         //     }

    //         //     if (updatedProductVariation) {
    //         //         result.push({
    //         //             itemCode: updatedProductVariation.itemCode,
    //         //             stock: updatedProductVariation.stock_quantity,
    //         //             siteCode,
    //         //             lastModifiedOn: updatedProductVariation.last_modified_on,
    //         //         });
    //         //     }

    //         //     return service_success(result);
    //         // }
    //         if (eventName === "site.inventory.item.updated") {
    //             const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : payload?.resource;

    //             const siteCode = resource.site_code;
    //             const itemCode: string = resource.icode;
    //             const stockQty = resource.closing_stock_qty;
    //             const lastModifiedOn = resource.lastmodifiedon;
    //             const min_expiry_date = resource.min_expiry_date;
    //             const max_expiry_date = resource.max_expiry_date;

    //             if (isNaN(stockQty)) {
    //                 return service_error({
    //                     message: "Invalid Input. Please provide numeric values for stock quantity.",
    //                     payload: resource
    //                 });
    //             }

    //             const product = await prisma.product.findFirst({
    //                 where: {
    //                     itemCode: itemCode,
    //                 },
    //             });
    //             const productVariation = await prisma.productVariation.findFirst({
    //                 where: {
    //                     itemCode: itemCode,
    //                 },
    //             });
    //             if (product == null && productVariation == null) {
    //                 return service_error({
    //                     message: `Product with the given item code not found. (item_code: ${itemCode})`,
    //                     payload: resource
    //                 });
    //             }

    //             const tansactionSiteCode = await prisma.storeLocation.findFirst({
    //                 where: {
    //                     site_code: siteCode
    //                 },
    //             });
    //             if (tansactionSiteCode == null) {
    //                 return service_error({
    //                     message: `Invalid site_code ( Site_code: ${siteCode})`,
    //                     payload: resource
    //                 });
    //             }

    //             const dataExists = await prisma.productStocks.findFirst({
    //                 where: {
    //                     item_code: itemCode,
    //                     site_code: siteCode
    //                 },
    //             });
    //             let manageProductStock: any = null
    //             if (dataExists) {
    //                 manageProductStock = await prisma.productStocks.update({
    //                     where: {
    //                         id: dataExists.id,
    //                     },
    //                     data: {
    //                         closing_stock_qty: stockQty,
    //                         lastmodifiedon: new Date(lastModifiedOn),
    //                         max_expiry_date: max_expiry_date ? new Date(max_expiry_date) : null,
    //                         min_expiry_date: min_expiry_date ? new Date(min_expiry_date) : null,
    //                         genesys_stock_update_paylaod: JSON.stringify(payload)
    //                     },
    //                 });
    //             }
    //             else {
    //                 manageProductStock = await prisma.productStocks.create({
    //                     data: {
    //                         item_code: itemCode,
    //                         site_code: siteCode,
    //                         closing_stock_qty: stockQty,
    //                         lastmodifiedon: new Date(lastModifiedOn),
    //                         max_expiry_date: max_expiry_date ? new Date(max_expiry_date) : null,
    //                         min_expiry_date: min_expiry_date ? new Date(min_expiry_date) : null,
    //                         genesys_stock_update_paylaod: JSON.stringify(payload)
    //                     },
    //                 });
    //             }
    //             const Stock = await prisma.productStocks.aggregate({
    //                 where: {
    //                     item_code: itemCode
    //                 },
    //                 _sum: {
    //                     closing_stock_qty: true
    //                 }
    //             });
    //             const totalStock = Stock?._sum?.closing_stock_qty ?? 0
    //             console.log("totalStock+++++++>>>>>>", totalStock);
    //             let getStockStatusIdForProductOutOfStock = await prisma.productStockStatus.findFirst({
    //                 where: {
    //                     title: 'Out of stock'
    //                 }
    //             });
    //             let getStockStatusIdForProductInStock = await prisma.productStockStatus.findFirst({
    //                 where: {
    //                     title: 'In stock'
    //                 }
    //             });

    //             let updateProductStock;
    //             if (productVariation?.id) {
    //                 updateProductStock = await prisma.productVariation.update({
    //                     where: {
    //                         itemCode: itemCode
    //                     },
    //                     data: {
    //                         stock_status_id: totalStock > 0 ? getStockStatusIdForProductInStock?.id : getStockStatusIdForProductOutOfStock?.id,
    //                         stock_quantity: totalStock,
    //                         genesys_stock_update_paylaod: `${payload?.resource}`
    //                     }
    //                 })
    //             } else {
    //                 updateProductStock = await prisma.product.update({
    //                     where: {
    //                         itemCode: itemCode
    //                     },
    //                     data: {
    //                         stock_status_id: totalStock > 0 ? getStockStatusIdForProductInStock?.id : getStockStatusIdForProductOutOfStock?.id,
    //                         stock_quantity: totalStock,
    //                         genesys_stock_update_paylaod: `${payload?.resource}`
    //                     }
    //                 })
    //             }
    //             console.log("updateProductStock+++++++>>>>>>", updateProductStock);

    //             const result = [];
    //             if (manageProductStock) {
    //                 result.push({
    //                     itemCode: manageProductStock.itemCode,
    //                     siteCode: manageProductStock.site_code,
    //                     closing_stock_qty: manageProductStock.closing_stock_qty,
    //                     lastModifiedOn: manageProductStock.lastmodifiedon,
    //                     max_expiry_date: manageProductStock.max_expiry_date,
    //                     min_expiry_date: manageProductStock.min_expiry_date
    //                 });
    //             }
    //             return service_success(result);
    //         } else if (eventName === "item.added" || eventName === "item.updated") {
    //             const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

    //             if (resource === "") {
    //                 return service_error({
    //                     message: "Invalid resource!",
    //                     payload: resource
    //                 });
    //             }

    //             const itemCode = resource?.icode ? `${resource?.icode}`.replace(/\s+/g, ' ').trim() : "";
    //             const articleCode = resource?.article_code ? `${resource?.article_code}`.replace(/\s+/g, ' ').trim() : "";

    //             const itemName = resource?.item_name && Object.keys(resource?.item_name).length > 0
    //                 ? `${resource?.item_name}`.replace(/\s+/g, " ").trim()
    //                 : "";
    //             const mrp = resource?.mrp ? +resource.mrp : 0;
    //             const departmentCode = resource?.department_code;
    //             const brandName = resource?.description2 ? `${resource.description2}`.replace(/\s+/g, ' ').trim() : "";
    //             const packsize = resource?.category6_name ? `${resource?.category6_name}`.replace(/\s+/g, ' ').trim() : "";

    //             if (itemCode == null || itemCode == '') {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide valid string value for item code. ( item_code: ${itemCode})`,
    //                     payload: resource
    //                 });
    //             }

    //             // if (itemName == null || itemName == '') {
    //             //     return service_error({
    //             //         message: `Invalid Input. Please provide valid string value for item name. ( item_name: ${itemName})`,
    //             //         payload: resource
    //             //     });
    //             // }

    //             // if (typeof mrp == "number") {
    //             //     return service_error({
    //             //         message: "Invalid Input. Please provide valid decimal value for mrp.",
    //             //     });
    //             // }

    //             if (articleCode == null || articleCode == '') {
    //                 // if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide article code. ( article_code: ${articleCode})`,
    //                     payload: resource
    //                     // message: "Invalid Input. Please provide numeric value for article code.",
    //                 });
    //             }

    //             // ######################################## temporary comment #########################################
    //             // if (departmentCode == null || departmentCode == '' || isNaN(departmentCode)) {
    //             //     return service_error({
    //             //         message: "Invalid Input. Please provide numeric value for department code.",
    //             //     });
    //             // }

    //             // let checkDepartmentCode = await prisma.productCategory.findFirst({
    //             //     where: {
    //             //         group_code_genesys: departmentCode
    //             //     }
    //             // });

    //             // if (!(checkDepartmentCode && checkDepartmentCode?.id)) {
    //             //     return service_error({
    //             //         message: "Department code doesn't exist in our record!",
    //             //     });
    //             // }

    //             // ##########################################################################################

    //             let res = null;

    //             let checkProductItemCode = await prisma.product.findFirst({
    //                 where: {
    //                     itemCode: `${itemCode}`
    //                 }
    //             });

    //             let checkProductVariationItemCode = await prisma.productVariation.findFirst({
    //                 where: {
    //                     itemCode: `${itemCode}`
    //                 }
    //             });

    //             if ((checkProductItemCode && checkProductItemCode?.id) || (checkProductVariationItemCode && checkProductVariationItemCode?.id)) {
    //                 if (checkProductItemCode && checkProductItemCode?.id) {
    //                     let dbSku = `${checkProductItemCode?.sku}`;

    //                     if (dbSku !== `${articleCode}`) {
    //                         return service_error({ message: `Item Code is already exist! ( item_code: ${itemCode} )`, payload: resource });
    //                     }
    //                 } else if (checkProductVariationItemCode && checkProductVariationItemCode?.id) {
    //                     let dbSku = `${checkProductVariationItemCode?.sku}`;

    //                     if (dbSku !== `${articleCode}`) {
    //                         return service_error({ message: `Item Code is already exist!  ( item_code: ${itemCode} )`, payload: resource });
    //                     }
    //                 }
    //             }

    //             let checkProductArtileCode = await prisma.product.findFirst({
    //                 where: {
    //                     sku: `${articleCode}`
    //                 }
    //             });

    //             if (eventName === "item.added") {
    //                 if (!(checkProductArtileCode && checkProductArtileCode?.id)) {
    //                     return service_error({
    //                         message: `Article code is already exist in our record. please provide another one! Article Code: ${articleCode}`,
    //                     });
    //                 }
    //             }

    //             let checkProductVeriantArticleCode = await prisma.productVariation.findFirst({
    //                 where: {
    //                     sku: `${articleCode}`
    //                 }
    //             });

    //             if (eventName === "item.added") {
    //                 if (!(checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
    //                     return service_error({
    //                         message: `Item code is already exist in our record. please provide another one! Article Code: ${articleCode}`,
    //                     });
    //                 }
    //             }


    //             // if (false) {
    //             if ((checkProductArtileCode && checkProductArtileCode?.id) || (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
    //                 // return service_error({ message: 'You have provided dublicate article code!' });

    //                 if (checkProductArtileCode && checkProductArtileCode?.id) {
    //                     let isItValid = await prisma.product.findFirst({
    //                         where: {
    //                             sku: `${articleCode}`,
    //                             itemCode: `${itemCode}`
    //                         }
    //                     });

    //                     if (isItValid && isItValid?.id) {
    //                         const newSlug = (itemName).trim()
    //                             .toLowerCase()
    //                             .replace(/[\W_]+/g, '-')
    //                             .replace(/^-+|-+$/g, '');

    //                         let loop = 1;
    //                         let count = 1;
    //                         let tempSlug = newSlug;

    //                         do {
    //                             const slugCheck = await prisma.product.count({
    //                                 where: {
    //                                     slug: tempSlug
    //                                 }
    //                             });

    //                             if (!slugCheck) {
    //                                 loop = 0;
    //                             } else {
    //                                 tempSlug = `${newSlug}-${count}`;
    //                                 count++;
    //                             }
    //                         } while (loop);

    //                         res = await prisma.product.update({
    //                             where: {
    //                                 id: checkProductArtileCode?.id
    //                             },
    //                             data: {
    //                                 name: itemName,
    //                                 slug: tempSlug,
    //                                 regular_price: mrp,
    //                                 price: mrp,
    //                                 date_modified: new Date()
    //                             }
    //                         });

    //                         if (res && res?.id) {
    //                             // ############################################# temporary comment #################################
    //                             if (departmentCode != null && departmentCode != '') {
    //                                 let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
    //                                     where: {
    //                                         group_code_genesys: departmentCode
    //                                     }
    //                                 });

    //                                 if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
    //                                     await prisma.product.update({
    //                                         where: {
    //                                             id: res.id
    //                                         },
    //                                         data: {
    //                                             categories: {
    //                                                 connect: {
    //                                                     id: getProductIdByDapartmentCode?.id
    //                                                 }
    //                                             }
    //                                         }
    //                                     });
    //                                 }
    //                             }
    //                             // #################################################################################################

    //                             // if (brandName != '') {
    //                             //     let getBrandId = await prisma.productAttribute.findFirst({
    //                             //         where: {
    //                             //             name: "BRAND"
    //                             //         }
    //                             //     });

    //                             //     if (!(getBrandId && getBrandId?.id)) {
    //                             //         return service_error({
    //                             //             message: "Something went wrong. please try again!",
    //                             //         });
    //                             //     }

    //                             //     let checkBrandName = await prisma.productAttributeTerm.findFirst({
    //                             //         where: {
    //                             //             name: brandName ? brandName.trim() : "",
    //                             //             product_attribute_id: getBrandId?.id
    //                             //         }
    //                             //     });

    //                             //     if (checkBrandName && checkBrandName?.id) {
    //                             //         await prisma.product.update({
    //                             //             where: {
    //                             //                 id: res?.id
    //                             //             },
    //                             //             data: {
    //                             //                 attributes: {
    //                             //                     connect: {
    //                             //                         id: getBrandId?.id
    //                             //                     }
    //                             //                 }
    //                             //             }
    //                             //         });

    //                             //         await prisma.productAttributeItem.create({
    //                             //             data: {
    //                             //                 product_id: res?.id,
    //                             //                 attribute_id: getBrandId?.id,
    //                             //                 visible: false,
    //                             //                 variation: false
    //                             //             }
    //                             //         });

    //                             //         await prisma.productToProductTerm.create({
    //                             //             data: {
    //                             //                 attribute_id: getBrandId?.id,
    //                             //                 product_id: res?.id,
    //                             //                 term_id: checkBrandName?.id
    //                             //             }
    //                             //         });
    //                             //     } else {
    //                             //         const termNewSlug = (brandName).trim()
    //                             //             .toLowerCase()
    //                             //             .replace(/[\W_]+/g, '-')
    //                             //             .replace(/^-+|-+$/g, '');

    //                             //         let loop = 1;
    //                             //         let count = 1;
    //                             //         let tempTermSlug = termNewSlug;

    //                             //         do {
    //                             //             const slugCheck = await prisma.productAttributeTerm.count({
    //                             //                 where: {
    //                             //                     slug: tempTermSlug
    //                             //                 }
    //                             //             });

    //                             //             if (!slugCheck) {
    //                             //                 loop = 0;
    //                             //             } else {
    //                             //                 tempTermSlug = `${termNewSlug}-${count}`;
    //                             //                 count++;
    //                             //             }
    //                             //         } while (loop);

    //                             //         let getStatusIdForTerm = await prisma.status.findFirst({
    //                             //             where: {
    //                             //                 title: 'Published'
    //                             //             }
    //                             //         });

    //                             //         let createProductAttributeTerm = await prisma.productAttributeTerm.create({
    //                             //             data: {
    //                             //                 name: brandName,
    //                             //                 slug: tempTermSlug,
    //                             //                 product_attribute_id: getBrandId?.id,
    //                             //                 status_id: getStatusIdForTerm?.id
    //                             //             }
    //                             //         });

    //                             //         if (createProductAttributeTerm && createProductAttributeTerm?.id) {
    //                             //             await prisma.product.update({
    //                             //                 where: {
    //                             //                     id: res?.id
    //                             //                 },
    //                             //                 data: {
    //                             //                     attributes: {
    //                             //                         connect: {
    //                             //                             id: getBrandId?.id
    //                             //                         }
    //                             //                     }
    //                             //                 }
    //                             //             });

    //                             //             await prisma.productAttributeItem.create({
    //                             //                 data: {
    //                             //                     product_id: res?.id,
    //                             //                     attribute_id: getBrandId?.id,
    //                             //                     visible: false,
    //                             //                     variation: false
    //                             //                 }
    //                             //             });

    //                             //             await prisma.productToProductTerm.create({
    //                             //                 data: {
    //                             //                     attribute_id: getBrandId?.id,
    //                             //                     product_id: res?.id,
    //                             //                     term_id: createProductAttributeTerm?.id
    //                             //                 }
    //                             //             });
    //                             //         }

    //                             //     }
    //                             // }
    //                         }

    //                     } else {
    //                         return service_error({ message: `Article Code and item Code haven't matched! Please provide valid info! ( article_code: ${articleCode} & item_code: ${itemCode} )`, payload: resource });
    //                     }

    //                 } else if (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id) {
    //                     let isItValid = await prisma.product.findFirst({
    //                         where: {
    //                             sku: `${articleCode}`,
    //                             itemCode: `${itemCode}`
    //                         }
    //                     });

    //                     if (isItValid && isItValid?.id) {
    //                         res = await prisma.productVariation.update({
    //                             where: {
    //                                 id: checkProductVeriantArticleCode?.id
    //                             },
    //                             data: {
    //                                 regular_price: `${mrp}`,
    //                                 price: `${mrp}`,
    //                                 date_modified: new Date(),
    //                                 manage_stock: true
    //                             }
    //                         });

    //                         // if (res && res?.id) {

    //                         // }
    //                     } else {
    //                         return service_error({ message: `Article Code and item Code haven't matched! Please provide valid info! ( article_code: ${articleCode} & item_code: ${itemCode} )`, payload: resource });
    //                     }
    //                 }
    //             } else {
    //                 // connect with article code 
    //                 if (packsize != '') {
    //                     let packSizeStr = packsize.replace(/\s+/g, ' ').trim();
    //                     let itemNameStr = itemName.replace(`${packSizeStr}`, '').replace(/\s+/g, ' ').trim();

    //                     let checkProductName = await prisma.product.findFirst({
    //                         where: {
    //                             name: itemNameStr
    //                         }
    //                     });

    //                     if (checkProductName && checkProductName?.id) {
    //                         let typeId = await prisma.productType.findFirst({
    //                             where: {
    //                                 title: 'Variable Product'
    //                             }
    //                         });

    //                         if (!(typeId && typeId?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         let getStatusIdForProduct = await prisma.status.findFirst({
    //                             where: {
    //                                 title: 'Pending'
    //                                 // title: 'Published'
    //                             }
    //                         });

    //                         if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         let getCatalogVisibilityIdForProduct = await prisma.productCatalogVisibility.findFirst({
    //                             where: {
    //                                 title: 'visible'
    //                             }
    //                         });

    //                         if (!(getCatalogVisibilityIdForProduct && getCatalogVisibilityIdForProduct?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         let getStockStatusIdForProduct = await prisma.productStockStatus.findFirst({
    //                             where: {
    //                                 title: 'Out of stock'
    //                             }
    //                         });

    //                         if (!(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         // ############################################# temporary comment #################################
    //                         if (departmentCode != null && departmentCode != '') {
    //                             let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
    //                                 where: {
    //                                     group_code_genesys: departmentCode
    //                                 }
    //                             });

    //                             if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
    //                                 await prisma.product.update({
    //                                     where: {
    //                                         id: checkProductName?.id
    //                                     },
    //                                     data: {
    //                                         categories: {
    //                                             connect: {
    //                                                 id: getProductIdByDapartmentCode?.id
    //                                             }
    //                                         }
    //                                     }
    //                                 });
    //                             }
    //                         }
    //                         // ####################################################################################################

    //                         if (brandName != '') {
    //                             let getBrandId = await prisma.productAttribute.findFirst({
    //                                 where: {
    //                                     name: "BRAND"
    //                                 }
    //                             });

    //                             if (!(getBrandId && getBrandId?.id)) {
    //                                 return service_error({
    //                                     message: "Something went wrong. please try again!",
    //                                     payload: resource
    //                                 });
    //                             }

    //                             let checkBrandName = await prisma.productAttributeTerm.findFirst({
    //                                 where: {
    //                                     name: brandName ? brandName.trim() : "",
    //                                     product_attribute_id: getBrandId?.id
    //                                 }
    //                             });

    //                             if (checkBrandName && checkBrandName?.id) {
    //                                 await prisma.product.update({
    //                                     where: {
    //                                         id: checkProductName?.id
    //                                     },
    //                                     data: {
    //                                         attributes: {
    //                                             connect: {
    //                                                 id: getBrandId?.id
    //                                             }
    //                                         }
    //                                     }
    //                                 });

    //                                 await prisma.productAttributeItem.create({
    //                                     data: {
    //                                         product_id: checkProductName?.id,
    //                                         attribute_id: getBrandId?.id,
    //                                         visible: false,
    //                                         variation: false
    //                                     }
    //                                 });

    //                                 await prisma.productToProductTerm.create({
    //                                     data: {
    //                                         attribute_id: getBrandId?.id,
    //                                         product_id: checkProductName?.id,
    //                                         term_id: checkBrandName?.id
    //                                     }
    //                                 });
    //                             } else {
    //                                 const termNewSlug = (brandName).trim()
    //                                     .toLowerCase()
    //                                     .replace(/[\W_]+/g, '-')
    //                                     .replace(/^-+|-+$/g, '');

    //                                 let loop = 1;
    //                                 let count = 1;
    //                                 let tempTermSlug = termNewSlug;

    //                                 do {
    //                                     const slugCheck = await prisma.productAttributeTerm.count({
    //                                         where: {
    //                                             slug: tempTermSlug
    //                                         }
    //                                     });

    //                                     if (!slugCheck) {
    //                                         loop = 0;
    //                                     } else {
    //                                         tempTermSlug = `${termNewSlug}-${count}`;
    //                                         count++;
    //                                     }
    //                                 } while (loop);

    //                                 let getStatusIdForTerm = await prisma.status.findFirst({
    //                                     where: {
    //                                         title: 'Published'
    //                                     }
    //                                 });

    //                                 let createProductAttributeTerm = await prisma.productAttributeTerm.create({
    //                                     data: {
    //                                         name: brandName,
    //                                         slug: tempTermSlug,
    //                                         product_attribute_id: getBrandId?.id,
    //                                         status_id: getStatusIdForTerm?.id
    //                                     }
    //                                 });

    //                                 if (createProductAttributeTerm && createProductAttributeTerm?.id) {
    //                                     await prisma.product.update({
    //                                         where: {
    //                                             id: checkProductName?.id
    //                                         },
    //                                         data: {
    //                                             attributes: {
    //                                                 connect: {
    //                                                     id: getBrandId?.id
    //                                                 }
    //                                             }
    //                                         }
    //                                     });

    //                                     await prisma.productAttributeItem.create({
    //                                         data: {
    //                                             product_id: checkProductName?.id,
    //                                             attribute_id: getBrandId?.id,
    //                                             visible: false,
    //                                             variation: false
    //                                         }
    //                                     });

    //                                     await prisma.productToProductTerm.create({
    //                                         data: {
    //                                             attribute_id: getBrandId?.id,
    //                                             product_id: checkProductName?.id,
    //                                             term_id: createProductAttributeTerm?.id
    //                                         }
    //                                     });
    //                                 }

    //                             }
    //                         }

    //                         res = await prisma.productVariation.create({
    //                             data: {
    //                                 product_id: checkProductName?.id,
    //                                 sku: `${articleCode}`,
    //                                 itemCode: `${itemCode}`,
    //                                 type_id: typeId?.id,
    //                                 regular_price: `${mrp}`,
    //                                 price: `${mrp}`,
    //                                 status_id: getStatusIdForProduct?.id,
    //                                 stock_quantity: 0,
    //                                 stock_status_id: getStockStatusIdForProduct?.id,
    //                                 date_created: new Date(),
    //                                 date_modified: new Date(),
    //                             }
    //                         });


    //                         // packsize work
    //                         let getPackSizeId = await prisma.productAttribute.findFirst({
    //                             where: {
    //                                 name: "PACKSIZE"
    //                             }
    //                         });

    //                         if (!(getPackSizeId && getPackSizeId?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
    //                             where: {
    //                                 name: packSizeStr ? packSizeStr : "",
    //                                 product_attribute_id: getPackSizeId?.id
    //                             }
    //                         });

    //                         if (checkPackSizeName && checkPackSizeName?.id) {
    //                             await prisma.product.update({
    //                                 where: {
    //                                     id: checkProductName?.id
    //                                 },
    //                                 data: {
    //                                     attributes: {
    //                                         connect: {
    //                                             id: getPackSizeId?.id
    //                                         }
    //                                     }
    //                                 }
    //                             });

    //                             await prisma.productAttributeItem.create({
    //                                 data: {
    //                                     product_id: checkProductName?.id,
    //                                     attribute_id: getPackSizeId?.id,
    //                                     visible: true,
    //                                     variation: true
    //                                 }
    //                             });

    //                             await prisma.productToProductTerm.create({
    //                                 data: {
    //                                     attribute_id: getPackSizeId?.id,
    //                                     product_id: checkProductName?.id,
    //                                     term_id: checkPackSizeName?.id
    //                                 }
    //                             });
    //                         } else {
    //                             const termNewSlug = (packSizeStr).trim()
    //                                 .toLowerCase()
    //                                 .replace(/[\W_]+/g, '-')
    //                                 .replace(/^-+|-+$/g, '');

    //                             let loop = 1;
    //                             let count = 1;
    //                             let tempTermSlug = termNewSlug;

    //                             do {
    //                                 const slugCheck = await prisma.productAttributeTerm.count({
    //                                     where: {
    //                                         slug: tempTermSlug
    //                                     }
    //                                 });

    //                                 if (!slugCheck) {
    //                                     loop = 0;
    //                                 } else {
    //                                     tempTermSlug = `${termNewSlug}-${count}`;
    //                                     count++;
    //                                 }
    //                             } while (loop);

    //                             let getStatusIdForTerm = await prisma.status.findFirst({
    //                                 where: {
    //                                     title: 'Published'
    //                                 }
    //                             });

    //                             let createProductAttributeTerm = await prisma.productAttributeTerm.create({
    //                                 data: {
    //                                     name: packSizeStr,
    //                                     slug: tempTermSlug,
    //                                     product_attribute_id: getPackSizeId?.id,
    //                                     status_id: getStatusIdForTerm?.id
    //                                 }
    //                             });

    //                             if (createProductAttributeTerm && createProductAttributeTerm?.id) {
    //                                 await prisma.product.update({
    //                                     where: {
    //                                         id: checkProductName?.id
    //                                     },
    //                                     data: {
    //                                         attributes: {
    //                                             connect: {
    //                                                 id: getPackSizeId?.id
    //                                             }
    //                                         }
    //                                     }
    //                                 });

    //                                 await prisma.productAttributeItem.create({
    //                                     data: {
    //                                         product_id: checkProductName?.id,
    //                                         attribute_id: getPackSizeId?.id,
    //                                         visible: true,
    //                                         variation: true
    //                                     }
    //                                 });

    //                                 await prisma.productToProductTerm.create({
    //                                     data: {
    //                                         attribute_id: getPackSizeId?.id,
    //                                         product_id: checkProductName?.id,
    //                                         term_id: createProductAttributeTerm?.id
    //                                     }
    //                                 });
    //                             }
    //                         }

    //                         // packsize work end

    //                         if (res && res?.id) {
    //                             let variationCheck = await prisma.productAttributeItem.findFirst({
    //                                 where: {
    //                                     product_id: checkProductName?.id,
    //                                     attribute_id: getPackSizeId?.id
    //                                 },
    //                                 select: {
    //                                     visible: true,
    //                                     variation: true
    //                                 }
    //                             });

    //                             if (variationCheck?.variation) {
    //                                 await prisma.productVariation.update({
    //                                     where: {
    //                                         id: res?.id
    //                                     },
    //                                     data: {
    //                                         attributes: {
    //                                             connect: [{
    //                                                 id: getPackSizeId?.id
    //                                             }]
    //                                         }
    //                                     }
    //                                 });


    //                                 let termCount = await prisma.productVariationToProductTerm.count({
    //                                     where: {
    //                                         attribute_variation_id: getPackSizeId?.id,
    //                                         product_variation_id: res?.id,
    //                                     }
    //                                 });

    //                                 if (termCount) {
    //                                     let termDelete = await prisma.productVariationToProductTerm.deleteMany({
    //                                         where: {
    //                                             attribute_variation_id: getPackSizeId?.id,
    //                                             product_variation_id: res?.id
    //                                         }
    //                                     });

    //                                     if (termDelete?.count) {
    //                                         let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
    //                                             where: {
    //                                                 name: packSizeStr ? packSizeStr : "",
    //                                                 product_attribute_id: getPackSizeId?.id
    //                                             }
    //                                         });

    //                                         if (checkPackSizeName && checkPackSizeName?.id) {
    //                                             await prisma.productVariationToProductTerm.create({
    //                                                 data: {
    //                                                     attribute_variation_id: getPackSizeId?.id,
    //                                                     product_variation_id: res?.id,
    //                                                     term_variation_id: checkPackSizeName?.id
    //                                                 }
    //                                             })
    //                                         }

    //                                     }
    //                                 } else {
    //                                     let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
    //                                         where: {
    //                                             name: packSizeStr ? packSizeStr : "",
    //                                             product_attribute_id: getPackSizeId?.id
    //                                         }
    //                                     });

    //                                     if (checkPackSizeName && checkPackSizeName?.id) {
    //                                         await prisma.productVariationToProductTerm.create({
    //                                             data: {
    //                                                 attribute_variation_id: getPackSizeId?.id,
    //                                                 product_variation_id: res?.id,
    //                                                 term_variation_id: checkPackSizeName?.id
    //                                             }
    //                                         })
    //                                     }
    //                                 }
    //                             }
    //                         }

    //                         //################# article code connection.........
    //                         let articleCodeCheck = await prisma.productArticlesGenesys.findFirst({
    //                             where: {
    //                                 article_code: Number(articleCode)
    //                             }
    //                         });

    //                         if (articleCodeCheck && articleCodeCheck?.id) {
    //                             await prisma.productArticlesGenesys.update({
    //                                 where: {
    //                                     article_code: Number(articleCode)
    //                                 },
    //                                 data: {
    //                                     article_name: itemNameStr,
    //                                     product_id: checkProductName?.id
    //                                 }
    //                             });
    //                         } else {
    //                             await prisma.productArticlesGenesys.create({
    //                                 data: {
    //                                     article_code: Number(articleCode),
    //                                     article_name: itemNameStr,
    //                                     product_id: checkProductName?.id
    //                                 }
    //                             });
    //                         }
    //                         // ########################
    //                     } else {
    //                         const newSlug = (itemNameStr).trim()
    //                             .toLowerCase()
    //                             .replace(/[\W_]+/g, '-')
    //                             .replace(/^-+|-+$/g, '');

    //                         let loop = 1;
    //                         let count = 1;
    //                         let tempSlug = newSlug;

    //                         do {
    //                             const slugCheck = await prisma.product.count({
    //                                 where: {
    //                                     slug: tempSlug
    //                                 }
    //                             });

    //                             if (!slugCheck) {
    //                                 loop = 0;
    //                             } else {
    //                                 tempSlug = `${newSlug}-${count}`;
    //                                 count++;
    //                             }
    //                         } while (loop);

    //                         let typeId = await prisma.productType.findFirst({
    //                             where: {
    //                                 title: 'Variable Product'
    //                             }
    //                         });

    //                         if (!(typeId && typeId?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         let getStatusIdForProduct = await prisma.status.findFirst({
    //                             where: {
    //                                 title: 'Pending'
    //                                 // title: 'Published'
    //                             }
    //                         });

    //                         if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         let getCatalogVisibilityIdForProduct = await prisma.productCatalogVisibility.findFirst({
    //                             where: {
    //                                 title: 'visible'
    //                             }
    //                         });

    //                         if (!(getCatalogVisibilityIdForProduct && getCatalogVisibilityIdForProduct?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         let getStockStatusIdForProduct = await prisma.productStockStatus.findFirst({
    //                             where: {
    //                                 title: 'Out of stock'
    //                             }
    //                         });

    //                         if (!(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)) {
    //                             return service_error({
    //                                 message: "Something went wrong. please try again!",
    //                                 payload: resource
    //                             });
    //                         }

    //                         res = await prisma.product.create({
    //                             data: {
    //                                 name: itemNameStr,
    //                                 slug: tempSlug,
    //                                 type_id: typeId?.id,
    //                                 // sku: `${articleCode}`,
    //                                 // itemCode: `${itemCode}`,
    //                                 regular_price: 0,
    //                                 price: 0,
    //                                 status_id: getStatusIdForProduct?.id,
    //                                 catalog_visibility_id: getCatalogVisibilityIdForProduct?.id,
    //                                 stock_quantity: 0,
    //                                 manage_stock: true,
    //                                 stock_status_id: getStockStatusIdForProduct?.id,
    //                                 date_created: new Date(),
    //                                 date_modified: new Date()
    //                             }
    //                         });

    //                         if (res && res?.id) {
    //                             // ############################################# temporary comment #################################
    //                             if (departmentCode != null && departmentCode != '') {
    //                                 let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
    //                                     where: {
    //                                         group_code_genesys: departmentCode
    //                                     }
    //                                 });

    //                                 if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
    //                                     await prisma.product.update({
    //                                         where: {
    //                                             id: res.id
    //                                         },
    //                                         data: {
    //                                             categories: {
    //                                                 connect: {
    //                                                     id: getProductIdByDapartmentCode?.id
    //                                                 }
    //                                             }
    //                                         }
    //                                     });
    //                                 }
    //                             }

    //                             // ################################################################################################

    //                             if (brandName != '') {
    //                                 let getBrandId = await prisma.productAttribute.findFirst({
    //                                     where: {
    //                                         name: "BRAND"
    //                                     }
    //                                 });

    //                                 if (!(getBrandId && getBrandId?.id)) {
    //                                     return service_error({
    //                                         message: "Something went wrong. please try again!",
    //                                         payload: resource
    //                                     });
    //                                 }

    //                                 let checkBrandName = await prisma.productAttributeTerm.findFirst({
    //                                     where: {
    //                                         name: brandName ? brandName.trim() : "",
    //                                         product_attribute_id: getBrandId?.id
    //                                     }
    //                                 });

    //                                 if (checkBrandName && checkBrandName?.id) {
    //                                     await prisma.product.update({
    //                                         where: {
    //                                             id: res?.id
    //                                         },
    //                                         data: {
    //                                             attributes: {
    //                                                 connect: {
    //                                                     id: getBrandId?.id
    //                                                 }
    //                                             }
    //                                         }
    //                                     });

    //                                     await prisma.productAttributeItem.create({
    //                                         data: {
    //                                             product_id: res?.id,
    //                                             attribute_id: getBrandId?.id,
    //                                             visible: false,
    //                                             variation: false
    //                                         }
    //                                     });

    //                                     await prisma.productToProductTerm.create({
    //                                         data: {
    //                                             attribute_id: getBrandId?.id,
    //                                             product_id: res?.id,
    //                                             term_id: checkBrandName?.id
    //                                         }
    //                                     });
    //                                 } else {
    //                                     const termNewSlug = (brandName).trim()
    //                                         .toLowerCase()
    //                                         .replace(/[\W_]+/g, '-')
    //                                         .replace(/^-+|-+$/g, '');

    //                                     let loop = 1;
    //                                     let count = 1;
    //                                     let tempTermSlug = termNewSlug;

    //                                     do {
    //                                         const slugCheck = await prisma.productAttributeTerm.count({
    //                                             where: {
    //                                                 slug: tempTermSlug
    //                                             }
    //                                         });

    //                                         if (!slugCheck) {
    //                                             loop = 0;
    //                                         } else {
    //                                             tempTermSlug = `${termNewSlug}-${count}`;
    //                                             count++;
    //                                         }
    //                                     } while (loop);

    //                                     let getStatusIdForTerm = await prisma.status.findFirst({
    //                                         where: {
    //                                             title: 'Published'
    //                                         }
    //                                     });

    //                                     let createProductAttributeTerm = await prisma.productAttributeTerm.create({
    //                                         data: {
    //                                             name: brandName,
    //                                             slug: tempTermSlug,
    //                                             product_attribute_id: getBrandId?.id,
    //                                             status_id: getStatusIdForTerm?.id
    //                                         }
    //                                     });

    //                                     if (createProductAttributeTerm && createProductAttributeTerm?.id) {
    //                                         await prisma.product.update({
    //                                             where: {
    //                                                 id: res?.id
    //                                             },
    //                                             data: {
    //                                                 attributes: {
    //                                                     connect: {
    //                                                         id: getBrandId?.id
    //                                                     }
    //                                                 }
    //                                             }
    //                                         });

    //                                         await prisma.productAttributeItem.create({
    //                                             data: {
    //                                                 product_id: res?.id,
    //                                                 attribute_id: getBrandId?.id,
    //                                                 visible: false,
    //                                                 variation: false
    //                                             }
    //                                         });

    //                                         await prisma.productToProductTerm.create({
    //                                             data: {
    //                                                 attribute_id: getBrandId?.id,
    //                                                 product_id: res?.id,
    //                                                 term_id: createProductAttributeTerm?.id
    //                                             }
    //                                         });
    //                                     }

    //                                 }
    //                             }

    //                             let productVariation = await prisma.productVariation.create({
    //                                 data: {
    //                                     product_id: res.id,
    //                                     sku: `${articleCode}`,
    //                                     itemCode: `${itemCode}`,
    //                                     type_id: typeId?.id,
    //                                     regular_price: `${mrp}`,
    //                                     price: `${mrp}`,
    //                                     status_id: getStatusIdForProduct?.id,
    //                                     stock_quantity: 0,
    //                                     stock_status_id: getStockStatusIdForProduct?.id,
    //                                     date_created: new Date(),
    //                                     date_modified: new Date(),
    //                                 }
    //                             });


    //                             // packsize work
    //                             let getPackSizeId = await prisma.productAttribute.findFirst({
    //                                 where: {
    //                                     name: "PACKSIZE"
    //                                 }
    //                             });

    //                             if (!(getPackSizeId && getPackSizeId?.id)) {
    //                                 return service_error({
    //                                     message: "Something went wrong. please try again!",
    //                                     payload: resource
    //                                 });
    //                             }

    //                             let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
    //                                 where: {
    //                                     name: packSizeStr ? packSizeStr : "",
    //                                     product_attribute_id: getPackSizeId?.id
    //                                 }
    //                             });

    //                             if (checkPackSizeName && checkPackSizeName?.id) {
    //                                 await prisma.product.update({
    //                                     where: {
    //                                         id: res?.id
    //                                     },
    //                                     data: {
    //                                         attributes: {
    //                                             connect: {
    //                                                 id: getPackSizeId?.id
    //                                             }
    //                                         }
    //                                     }
    //                                 });

    //                                 await prisma.productAttributeItem.create({
    //                                     data: {
    //                                         product_id: res?.id,
    //                                         attribute_id: getPackSizeId?.id,
    //                                         visible: true,
    //                                         variation: true
    //                                     }
    //                                 });

    //                                 await prisma.productToProductTerm.create({
    //                                     data: {
    //                                         attribute_id: getPackSizeId?.id,
    //                                         product_id: res?.id,
    //                                         term_id: checkPackSizeName?.id
    //                                     }
    //                                 });
    //                             } else {
    //                                 const termNewSlug = (packSizeStr).trim()
    //                                     .toLowerCase()
    //                                     .replace(/[\W_]+/g, '-')
    //                                     .replace(/^-+|-+$/g, '');

    //                                 let loop = 1;
    //                                 let count = 1;
    //                                 let tempTermSlug = termNewSlug;

    //                                 do {
    //                                     const slugCheck = await prisma.productAttributeTerm.count({
    //                                         where: {
    //                                             slug: tempTermSlug
    //                                         }
    //                                     });

    //                                     if (!slugCheck) {
    //                                         loop = 0;
    //                                     } else {
    //                                         tempTermSlug = `${termNewSlug}-${count}`;
    //                                         count++;
    //                                     }
    //                                 } while (loop);

    //                                 let getStatusIdForTerm = await prisma.status.findFirst({
    //                                     where: {
    //                                         title: 'Published'
    //                                     }
    //                                 });

    //                                 let createProductAttributeTerm = await prisma.productAttributeTerm.create({
    //                                     data: {
    //                                         name: packSizeStr,
    //                                         slug: tempTermSlug,
    //                                         product_attribute_id: getPackSizeId?.id,
    //                                         status_id: getStatusIdForTerm?.id
    //                                     }
    //                                 });

    //                                 if (createProductAttributeTerm && createProductAttributeTerm?.id) {
    //                                     await prisma.product.update({
    //                                         where: {
    //                                             id: res?.id
    //                                         },
    //                                         data: {
    //                                             attributes: {
    //                                                 connect: {
    //                                                     id: getPackSizeId?.id
    //                                                 }
    //                                             }
    //                                         }
    //                                     });

    //                                     await prisma.productAttributeItem.create({
    //                                         data: {
    //                                             product_id: res?.id,
    //                                             attribute_id: getPackSizeId?.id,
    //                                             visible: true,
    //                                             variation: true
    //                                         }
    //                                     });

    //                                     await prisma.productToProductTerm.create({
    //                                         data: {
    //                                             attribute_id: getPackSizeId?.id,
    //                                             product_id: res?.id,
    //                                             term_id: createProductAttributeTerm?.id
    //                                         }
    //                                     });
    //                                 }
    //                             }

    //                             // packsize work end

    //                             if (productVariation && productVariation?.id) {
    //                                 let variationCheck = await prisma.productAttributeItem.findFirst({
    //                                     where: {
    //                                         product_id: res?.id,
    //                                         attribute_id: getPackSizeId?.id
    //                                     },
    //                                     select: {
    //                                         visible: true,
    //                                         variation: true
    //                                     }
    //                                 });

    //                                 if (variationCheck?.variation) {
    //                                     await prisma.productVariation.update({
    //                                         where: {
    //                                             id: productVariation?.id
    //                                         },
    //                                         data: {
    //                                             attributes: {
    //                                                 connect: [{
    //                                                     id: getPackSizeId?.id
    //                                                 }]
    //                                             }
    //                                         }
    //                                     });


    //                                     let termCount = await prisma.productVariationToProductTerm.count({
    //                                         where: {
    //                                             attribute_variation_id: getPackSizeId?.id,
    //                                             product_variation_id: productVariation?.id,
    //                                         }
    //                                     });

    //                                     if (termCount) {
    //                                         let termDelete = await prisma.productVariationToProductTerm.deleteMany({
    //                                             where: {
    //                                                 attribute_variation_id: getPackSizeId?.id,
    //                                                 product_variation_id: productVariation?.id
    //                                             }
    //                                         });

    //                                         if (termDelete?.count) {
    //                                             let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
    //                                                 where: {
    //                                                     name: packSizeStr ? packSizeStr : "",
    //                                                     product_attribute_id: getPackSizeId?.id
    //                                                 }
    //                                             });

    //                                             if (checkPackSizeName && checkPackSizeName?.id) {
    //                                                 await prisma.productVariationToProductTerm.create({
    //                                                     data: {
    //                                                         attribute_variation_id: getPackSizeId?.id,
    //                                                         product_variation_id: productVariation?.id,
    //                                                         term_variation_id: checkPackSizeName?.id
    //                                                     }
    //                                                 })
    //                                             }

    //                                         }
    //                                     } else {
    //                                         let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
    //                                             where: {
    //                                                 name: packSizeStr ? packSizeStr : "",
    //                                                 product_attribute_id: getPackSizeId?.id
    //                                             }
    //                                         });

    //                                         if (checkPackSizeName && checkPackSizeName?.id) {
    //                                             await prisma.productVariationToProductTerm.create({
    //                                                 data: {
    //                                                     attribute_variation_id: getPackSizeId?.id,
    //                                                     product_variation_id: productVariation?.id,
    //                                                     term_variation_id: checkPackSizeName?.id
    //                                                 }
    //                                             })
    //                                         }
    //                                     }
    //                                 }
    //                             }

    //                             //################# article code connection.........
    //                             let articleCodeCheck = await prisma.productArticlesGenesys.findFirst({
    //                                 where: {
    //                                     article_code: Number(articleCode)
    //                                 }
    //                             });

    //                             if (articleCodeCheck && articleCodeCheck?.id) {
    //                                 await prisma.productArticlesGenesys.update({
    //                                     where: {
    //                                         article_code: Number(articleCode)
    //                                     },
    //                                     data: {
    //                                         article_name: itemNameStr,
    //                                         product_id: res?.id
    //                                     }
    //                                 });
    //                             } else {
    //                                 await prisma.productArticlesGenesys.create({
    //                                     data: {
    //                                         article_code: Number(articleCode),
    //                                         article_name: itemNameStr,
    //                                         product_id: res?.id
    //                                     }
    //                                 });
    //                             }
    //                             // ########################
    //                         }
    //                     }
    //                 } else {
    //                     const newSlug = (itemName).trim()
    //                         .toLowerCase()
    //                         .replace(/[\W_]+/g, '-')
    //                         .replace(/^-+|-+$/g, '');

    //                     let loop = 1;
    //                     let count = 1;
    //                     let tempSlug = newSlug;

    //                     do {
    //                         const slugCheck = await prisma.product.count({
    //                             where: {
    //                                 slug: tempSlug
    //                             }
    //                         });

    //                         if (!slugCheck) {
    //                             loop = 0;
    //                         } else {
    //                             tempSlug = `${newSlug}-${count}`;
    //                             count++;
    //                         }
    //                     } while (loop);

    //                     let typeId = await prisma.productType.findFirst({
    //                         where: {
    //                             title: 'Simple Product'
    //                         }
    //                     });

    //                     if (!(typeId && typeId?.id)) {
    //                         return service_error({
    //                             message: "Something went wrong. please try again!",
    //                             payload: resource
    //                         });
    //                     }

    //                     let getStatusIdForProduct = await prisma.status.findFirst({
    //                         where: {
    //                             title: 'Pending'
    //                             // title: 'Published'
    //                         }
    //                     });

    //                     if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
    //                         return service_error({
    //                             message: "Something went wrong. please try again!",
    //                             payload: resource
    //                         });
    //                     }

    //                     let getCatalogVisibilityIdForProduct = await prisma.productCatalogVisibility.findFirst({
    //                         where: {
    //                             title: 'visible'
    //                         }
    //                     });

    //                     if (!(getCatalogVisibilityIdForProduct && getCatalogVisibilityIdForProduct?.id)) {
    //                         return service_error({
    //                             message: "Something went wrong. please try again!",
    //                             payload: resource
    //                         });
    //                     }

    //                     let getStockStatusIdForProduct = await prisma.productStockStatus.findFirst({
    //                         where: {
    //                             title: 'Out of stock'
    //                         }
    //                     });

    //                     if (!(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)) {
    //                         return service_error({
    //                             message: "Something went wrong. please try again!",
    //                             payload: resource
    //                         });
    //                     }

    //                     res = await prisma.product.create({
    //                         data: {
    //                             name: itemName,
    //                             slug: tempSlug,
    //                             type_id: typeId?.id,
    //                             sku: `${articleCode}`,
    //                             itemCode: `${itemCode}`,
    //                             regular_price: mrp,
    //                             price: mrp,
    //                             status_id: getStatusIdForProduct?.id,
    //                             catalog_visibility_id: getCatalogVisibilityIdForProduct?.id,
    //                             stock_quantity: 0,
    //                             manage_stock: true,
    //                             stock_status_id: getStockStatusIdForProduct?.id,
    //                             date_created: new Date(),
    //                             date_modified: new Date()
    //                         }
    //                     });

    //                     if (res && res?.id) {
    //                         // ############################################# temporary comment #################################
    //                         if (departmentCode != null && departmentCode != '') {
    //                             let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
    //                                 where: {
    //                                     group_code_genesys: departmentCode
    //                                 }
    //                             });

    //                             if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
    //                                 await prisma.product.update({
    //                                     where: {
    //                                         id: res.id
    //                                     },
    //                                     data: {
    //                                         categories: {
    //                                             connect: {
    //                                                 id: getProductIdByDapartmentCode?.id
    //                                             }
    //                                         }
    //                                     }
    //                                 });
    //                             }
    //                         }
    //                         // ##########################################################################################

    //                         if (brandName != '') {
    //                             let getBrandId = await prisma.productAttribute.findFirst({
    //                                 where: {
    //                                     name: "BRAND"
    //                                 }
    //                             });

    //                             if (!(getBrandId && getBrandId?.id)) {
    //                                 return service_error({
    //                                     message: "Something went wrong. please try again!",
    //                                     payload: resource
    //                                 });
    //                             }

    //                             let checkBrandName = await prisma.productAttributeTerm.findFirst({
    //                                 where: {
    //                                     name: brandName ? brandName.trim() : "",
    //                                     product_attribute_id: getBrandId?.id
    //                                 }
    //                             });

    //                             if (checkBrandName && checkBrandName?.id) {
    //                                 await prisma.product.update({
    //                                     where: {
    //                                         id: res?.id
    //                                     },
    //                                     data: {
    //                                         attributes: {
    //                                             connect: {
    //                                                 id: getBrandId?.id
    //                                             }
    //                                         }
    //                                     }
    //                                 });

    //                                 await prisma.productAttributeItem.create({
    //                                     data: {
    //                                         product_id: res?.id,
    //                                         attribute_id: getBrandId?.id,
    //                                         visible: false,
    //                                         variation: false
    //                                     }
    //                                 });

    //                                 await prisma.productToProductTerm.create({
    //                                     data: {
    //                                         attribute_id: getBrandId?.id,
    //                                         product_id: res?.id,
    //                                         term_id: checkBrandName?.id
    //                                     }
    //                                 });
    //                             } else {
    //                                 const termNewSlug = (brandName).trim()
    //                                     .toLowerCase()
    //                                     .replace(/[\W_]+/g, '-')
    //                                     .replace(/^-+|-+$/g, '');

    //                                 let loop = 1;
    //                                 let count = 1;
    //                                 let tempTermSlug = termNewSlug;

    //                                 do {
    //                                     const slugCheck = await prisma.productAttributeTerm.count({
    //                                         where: {
    //                                             slug: tempTermSlug
    //                                         }
    //                                     });

    //                                     if (!slugCheck) {
    //                                         loop = 0;
    //                                     } else {
    //                                         tempTermSlug = `${termNewSlug}-${count}`;
    //                                         count++;
    //                                     }
    //                                 } while (loop);

    //                                 let getStatusIdForTerm = await prisma.status.findFirst({
    //                                     where: {
    //                                         title: 'Published'
    //                                     }
    //                                 });

    //                                 let createProductAttributeTerm = await prisma.productAttributeTerm.create({
    //                                     data: {
    //                                         name: brandName,
    //                                         slug: tempTermSlug,
    //                                         product_attribute_id: getBrandId?.id,
    //                                         status_id: getStatusIdForTerm?.id
    //                                     }
    //                                 });

    //                                 if (createProductAttributeTerm && createProductAttributeTerm?.id) {
    //                                     await prisma.product.update({
    //                                         where: {
    //                                             id: res?.id
    //                                         },
    //                                         data: {
    //                                             attributes: {
    //                                                 connect: {
    //                                                     id: getBrandId?.id
    //                                                 }
    //                                             }
    //                                         }
    //                                     });

    //                                     await prisma.productAttributeItem.create({
    //                                         data: {
    //                                             product_id: res?.id,
    //                                             attribute_id: getBrandId?.id,
    //                                             visible: false,
    //                                             variation: false
    //                                         }
    //                                     });

    //                                     await prisma.productToProductTerm.create({
    //                                         data: {
    //                                             attribute_id: getBrandId?.id,
    //                                             product_id: res?.id,
    //                                             term_id: createProductAttributeTerm?.id
    //                                         }
    //                                     });
    //                                 }

    //                             }
    //                         }

    //                         //################# article code connection.........
    //                         let articleCodeCheck = await prisma.productArticlesGenesys.findFirst({
    //                             where: {
    //                                 article_code: Number(articleCode)
    //                             }
    //                         });

    //                         if (articleCodeCheck && articleCodeCheck?.id) {
    //                             await prisma.productArticlesGenesys.update({
    //                                 where: {
    //                                     article_code: Number(articleCode)
    //                                 },
    //                                 data: {
    //                                     article_name: itemName,
    //                                     product_id: res?.id
    //                                 }
    //                             });
    //                         } else {
    //                             await prisma.productArticlesGenesys.create({
    //                                 data: {
    //                                     article_code: Number(articleCode),
    //                                     article_name: itemName,
    //                                     product_id: res?.id
    //                                 }
    //                             });
    //                         }
    //                         // ########################
    //                     }
    //                 }
    //             }

    //             const result = [];
    //             if (res && res?.id) {
    //                 result.push({
    //                     item_code: itemCode,
    //                     article_code: articleCode,
    //                     item_name: itemName,
    //                     mrp: mrp,
    //                     department_code: departmentCode,
    //                     brand_name: brandName,
    //                     pack_size: packsize
    //                 });

    //                 return service_success(result);
    //             } else {
    //                 return service_error({ message: "Something went wrong! Please try again.", payload: resource })
    //             }
    //         } else if (eventName === "article.added") {
    //             const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

    //             if (resource === "") {
    //                 return service_error({
    //                     message: "Invalid resource!",
    //                     payload: resource
    //                 });
    //             }

    //             const articleCode = resource?.article_code;
    //             const articleName = resource?.article_name;

    //             if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide numeric values for article code. ( article_code: ${articleCode} )`,
    //                     payload: resource
    //                 });
    //             }

    //             if (articleName == null || articleName == '') {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide string values for article name. ( article_name: ${articleName} )`,
    //                     payload: resource
    //                 });
    //             }

    //             let articleCodeCheck = await prisma.productArticlesGenesys.count({
    //                 where: {
    //                     article_code: articleCode
    //                 }
    //             });

    //             let res = null;

    //             if (articleCodeCheck > 0) {
    //                 return service_error({ message: `Article is already exist! ( article_code: ${articleCode} )`, payload: resource });
    //                 // res = await prisma.productArticlesGenesys.update({
    //                 //     where: {
    //                 //         article_code: articleCode
    //                 //     },
    //                 //     data: {
    //                 //         article_name: articleName
    //                 //     }
    //                 // });
    //             } else {
    //                 res = await prisma.productArticlesGenesys.create({
    //                     data: {
    //                         article_name: articleName,
    //                         article_code: articleCode
    //                     }
    //                 });
    //             }

    //             const result = [];
    //             if (res && res?.id) {

    //                 let checkProductArtileCode = await prisma.product.findFirst({
    //                     where: {
    //                         sku: `${articleCode}`
    //                     }
    //                 });

    //                 let checkProductVeriantArticleCode = await prisma.productVariation.findFirst({
    //                     where: {
    //                         sku: `${articleCode}`
    //                     }
    //                 });

    //                 if ((checkProductArtileCode && checkProductArtileCode?.id) || (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
    //                     if (checkProductArtileCode && checkProductArtileCode?.id) {
    //                         await prisma.productArticlesGenesys.update({
    //                             where: {
    //                                 article_code: articleCode
    //                             },
    //                             data: {
    //                                 product_id: checkProductArtileCode?.id
    //                             }
    //                         });

    //                     } else if (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id) {
    //                         await prisma.productArticlesGenesys.update({
    //                             where: {
    //                                 article_code: articleCode
    //                             },
    //                             data: {
    //                                 product_id: checkProductVeriantArticleCode?.product_id
    //                             }
    //                         });
    //                     }
    //                 }

    //                 result.push({
    //                     article_code: res?.article_code,
    //                     article_name: res?.article_name,
    //                     last_modified_on: res?.date_modified
    //                 });

    //                 return service_success(result);
    //             } else {
    //                 return service_error({ message: "Something went wrong! Please try again.", payload: resource })
    //             }
    //         } else if (eventName === "article.updated") {
    //             const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

    //             if (resource === "") {
    //                 return service_error({
    //                     message: "Invalid resource!",
    //                     payload: resource
    //                 });
    //             }

    //             const articleCode = resource?.article_code;
    //             const articleName = resource?.article_name;

    //             if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide numeric value for article code. ( article_code: ${articleCode} )`,
    //                     payload: resource
    //                 });
    //             }

    //             if (articleName == null || articleName == '') {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide string value for article name. ( article_name: ${articleName} )`,
    //                     payload: resource
    //                 });
    //             }

    //             let articleCodeCheck = await prisma.productArticlesGenesys.count({
    //                 where: {
    //                     article_code: articleCode
    //                 }
    //             });

    //             let res = null;

    //             if (articleCodeCheck > 0) {
    //                 res = await prisma.productArticlesGenesys.update({
    //                     where: {
    //                         article_code: articleCode
    //                     },
    //                     data: {
    //                         article_name: articleName
    //                     }
    //                 });
    //             } else {
    //                 return service_error({ message: `The article does not exist in our record! ( article_code: ${articleCode} )`, payload: resource });
    //                 // res = await prisma.productArticlesGenesys.create({
    //                 //     data: {
    //                 //         article_name: articleName,
    //                 //         article_code: articleCode
    //                 //     }
    //                 // });
    //             }

    //             const result = [];
    //             if (res && res?.id) {
    //                 if (!res?.product_id) {
    //                     console.log('checking article code...................');

    //                     let checkProductArtileCode = await prisma.product.findFirst({
    //                         where: {
    //                             sku: `${articleCode}`
    //                         }
    //                     });

    //                     let checkProductVeriantArticleCode = await prisma.productVariation.findFirst({
    //                         where: {
    //                             sku: `${articleCode}`
    //                         }
    //                     });

    //                     if ((checkProductArtileCode && checkProductArtileCode?.id) || (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
    //                         if (checkProductArtileCode && checkProductArtileCode?.id) {
    //                             await prisma.productArticlesGenesys.update({
    //                                 where: {
    //                                     article_code: articleCode
    //                                 },
    //                                 data: {
    //                                     product_id: checkProductArtileCode?.id
    //                                 }
    //                             });

    //                         } else if (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id) {
    //                             await prisma.productArticlesGenesys.update({
    //                                 where: {
    //                                     article_code: articleCode
    //                                 },
    //                                 data: {
    //                                     product_id: checkProductVeriantArticleCode?.product_id
    //                                 }
    //                             });
    //                         }
    //                     }
    //                 }

    //                 result.push({
    //                     article_code: res?.article_code,
    //                     article_name: res?.article_name,
    //                     last_modified_on: res?.date_modified
    //                 });

    //                 return service_success(result);
    //             } else {
    //                 return service_error({ message: "Something went wrong! Please try again.", payload: resource })
    //             }
    //         } else if (eventName === "inventorygroup.added") {
    //             const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

    //             if (resource === "") {
    //                 return service_error({
    //                     message: "Invalid resource!",
    //                     payload: resource
    //                 });
    //             }

    //             const groupCode = resource?.group_code;
    //             const groupName = resource?.group_name ? `${resource?.group_name}`.replace(/\s+/g, ' ').trim() : "";
    //             const parentCode = resource?.parent_code;
    //             const level = resource?.level; // [Division / Section / Department]

    //             if (groupCode == null || groupCode == '' || isNaN(groupCode)) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide numeric value for group code. ( group_code: ${groupCode} )`,
    //                     payload: resource
    //                 });
    //             }

    //             if (groupName == null || groupName == '') {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide string value for group name. ( group_name: ${groupName} )`,
    //                     payload: resource
    //                 });
    //             }

    //             if ((level == null || level == '')) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide valid string value for level. ( level: ${level} )`,
    //                     payload: resource
    //                 });
    //             }

    //             if ((level === "Section" || level === "Department") && (parentCode == null || parentCode == '' || isNaN(parentCode))) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide valid numeric value for parent code. ( parent_code: ${parentCode} )`,
    //                     payload: resource
    //                 });
    //             }

    //             let res = null;

    //             if (level === "Division") {
    //                 let groupCodeCheck = await prisma.productCategory.count({
    //                     where: {
    //                         group_code_genesys: groupCode
    //                     }
    //                 });

    //                 if (groupCodeCheck > 0) {
    //                     return service_error({ message: `Group Code is already exist! ( group_code: ${groupCode} )`, payload: resource });
    //                     // res = await prisma.productArticlesGenesys.update({
    //                     //     where: {
    //                     //         article_code: articleCode
    //                     //     },
    //                     //     data: {
    //                     //         article_name: articleName
    //                     //     }
    //                     // });
    //                 } else {
    //                     let checkGroupName = await prisma.productCategory.findFirst({
    //                         where: {
    //                             name: groupName
    //                         }
    //                     });

    //                     if (checkGroupName && checkGroupName?.id) {
    //                         res = await prisma.productCategory.update({
    //                             where: {
    //                                 id: checkGroupName?.id
    //                             },
    //                             data: {
    //                                 group_code_genesys: groupCode
    //                             }
    //                         })
    //                     } else {
    //                         const newSlug = (groupName).trim()
    //                             .toLowerCase()
    //                             .replace(/[\W_]+/g, '-')
    //                             .replace(/^-+|-+$/g, '');

    //                         let loop = 1;
    //                         let count = 1;
    //                         let tempSlug = newSlug;

    //                         do {
    //                             const slugCheck = await prisma.productCategory.count({
    //                                 where: {
    //                                     slug: tempSlug
    //                                 }
    //                             });

    //                             if (!slugCheck) {
    //                                 loop = 0;
    //                             } else {
    //                                 tempSlug = `${newSlug}-${count}`;
    //                                 count++;
    //                             }
    //                         } while (loop);

    //                         res = await prisma.productCategory.create({
    //                             data: {
    //                                 group_code_genesys: groupCode,
    //                                 name: groupName,
    //                                 slug: tempSlug
    //                             }
    //                         });
    //                     }
    //                 }
    //             } else if (level === "Section" || level === "Department") {
    //                 let groupCodeCheck = await prisma.productCategory.count({
    //                     where: {
    //                         group_code_genesys: groupCode
    //                     }
    //                 });

    //                 if (groupCodeCheck > 0) {
    //                     return service_error({ message: `Group Code is already exist! ( group_code: ${groupCode} )`, payload: resource });
    //                     // res = await prisma.productArticlesGenesys.update({
    //                     //     where: {
    //                     //         article_code: articleCode
    //                     //     },
    //                     //     data: {
    //                     //         article_name: articleName
    //                     //     }
    //                     // });
    //                 } else {
    //                     let checkParentCode = await prisma.productCategory.findFirst({
    //                         where: {
    //                             group_code_genesys: parentCode
    //                         }
    //                     });

    //                     if (!(checkParentCode && checkParentCode?.id)) {
    //                         return service_error({ message: `Parent Code doesn't exist! ( parent_code: ${parentCode} ) `, payload: resource });
    //                     }

    //                     let checkGroupName = await prisma.productCategory.findFirst({
    //                         where: {
    //                             name: groupName
    //                         }
    //                     });

    //                     if (checkGroupName && checkGroupName?.id) {
    //                         res = await prisma.productCategory.update({
    //                             where: {
    //                                 id: checkGroupName?.id
    //                             },
    //                             data: {
    //                                 group_code_genesys: groupCode,
    //                             }
    //                         })
    //                     } else {
    //                         const newSlug = (groupName).trim()
    //                             .toLowerCase()
    //                             .replace(/[\W_]+/g, '-')
    //                             .replace(/^-+|-+$/g, '');

    //                         let loop = 1;
    //                         let count = 1;
    //                         let tempSlug = newSlug;

    //                         do {
    //                             const slugCheck = await prisma.productCategory.count({
    //                                 where: {
    //                                     slug: tempSlug
    //                                 }
    //                             });

    //                             if (!slugCheck) {
    //                                 loop = 0;
    //                             } else {
    //                                 tempSlug = `${newSlug}-${count}`;
    //                                 count++;
    //                             }
    //                         } while (loop);

    //                         res = await prisma.productCategory.create({
    //                             data: {
    //                                 group_code_genesys: groupCode,
    //                                 name: groupName,
    //                                 slug: tempSlug,
    //                                 parent: checkParentCode?.id
    //                             }
    //                         });
    //                     }
    //                 }
    //             } else {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide valid string value for level. ( level:  ${level} )`,
    //                     payload: resource
    //                 });
    //             }

    //             const result = [];
    //             if (res && res?.id) {
    //                 result.push({
    //                     group_code: res?.group_code_genesys,
    //                     group_name: res?.name,
    //                 });

    //                 return service_success(result);
    //             } else {
    //                 return service_error({ message: "Something went wrong! Please try again.", payload: resource })
    //             }
    //         } else if (eventName === "inventorygroup.updated") {
    //             const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

    //             if (resource === "") {
    //                 return service_error({
    //                     message: "Invalid resource!",
    //                     payload: resource
    //                 });
    //             }
    //             const groupCode = resource?.group_code;
    //             const groupName = resource?.group_name ? `${resource?.group_name}`.replace(/\s+/g, ' ').trim() : "";
    //             const parentCode = resource?.parent_code;
    //             const level = resource?.level; // [Division / Section / Department]

    //             if (groupCode == null || groupCode == '' || isNaN(groupCode)) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide numeric value for group code. ( group_code: ${groupCode} )`,
    //                     payload: resource
    //                 });
    //             }

    //             if (groupName == null || groupName == '') {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide string value for group name. ( group_name: ${groupName} )`,
    //                     payload: resource
    //                 });
    //             }

    //             if ((level == null || level == '')) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide valid string value for level. ( level: ${level} )`,
    //                     payload: resource
    //                 });
    //             }

    //             if ((level === "Section" || level === "Department") && (parentCode == null || parentCode == '' || isNaN(parentCode))) {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide valid numeric value for parent code. ( parent_code: ${parentCode} )`,
    //                     payload: resource
    //                 });
    //             }

    //             let res = null;

    //             if (level === "Division") {
    //                 let groupCodeCheck = await prisma.productCategory.count({
    //                     where: {
    //                         group_code_genesys: groupCode
    //                     }
    //                 });

    //                 if (groupCodeCheck > 0) {

    //                     const newSlug = (groupName).trim()
    //                         .toLowerCase()
    //                         .replace(/[\W_]+/g, '-')
    //                         .replace(/^-+|-+$/g, '');

    //                     let loop = 1;
    //                     let count = 1;
    //                     let tempSlug = newSlug;

    //                     do {
    //                         const slugCheck = await prisma.productCategory.count({
    //                             where: {
    //                                 slug: tempSlug
    //                             }
    //                         });

    //                         if (!slugCheck) {
    //                             loop = 0;
    //                         } else {
    //                             tempSlug = `${newSlug}-${count}`;
    //                             count++;
    //                         }
    //                     } while (loop);

    //                     res = await prisma.productCategory.update({
    //                         where: {
    //                             group_code_genesys: groupCode
    //                         },
    //                         data: {
    //                             name: groupName,
    //                             slug: tempSlug,
    //                             parent: null
    //                         }
    //                     });
    //                 } else {
    //                     return service_error({ message: `Group Code doesn't exist! ( group_code: ${groupCode} )`, payload: resource });
    //                     // let checkGroupName = await prisma.productCategory.findFirst({
    //                     //     where: {
    //                     //         name: groupName
    //                     //     }
    //                     // });

    //                     // if (checkGroupName && checkGroupName?.id) {
    //                     //     res = await prisma.productCategory.update({
    //                     //         where: {
    //                     //             id: checkGroupName?.id
    //                     //         },
    //                     //         data: {
    //                     //             group_code_genesys: groupCode
    //                     //         }
    //                     //     })
    //                     // } else {
    //                     //     const newSlug = (groupName).trim()
    //                     //         .toLowerCase()
    //                     //         .replace(/[\W_]+/g, '-')
    //                     //         .replace(/^-+|-+$/g, '');

    //                     //     let loop = 1;
    //                     //     let count = 1;
    //                     //     let tempSlug = newSlug;

    //                     //     do {
    //                     //         const slugCheck = await prisma.productCategory.count({
    //                     //             where: {
    //                     //                 slug: tempSlug
    //                     //             }
    //                     //         });

    //                     //         if (!slugCheck) {
    //                     //             loop = 0;
    //                     //         } else {
    //                     //             tempSlug = `${newSlug}-${count}`;
    //                     //             count++;
    //                     //         }
    //                     //     } while (loop);

    //                     //     res = await prisma.productCategory.create({
    //                     //         data: {
    //                     //             group_code_genesys: groupCode,
    //                     //             name: groupName,
    //                     //             slug: tempSlug
    //                     //         }
    //                     //     });
    //                     // }
    //                 }
    //             } else if (level === "Section" || level === "Department") {
    //                 let groupCodeCheck = await prisma.productCategory.findFirst({
    //                     where: {
    //                         group_code_genesys: groupCode
    //                     }
    //                 });

    //                 if (groupCodeCheck && groupCodeCheck?.id) {
    //                     let parentCodeCheck = await prisma.productCategory.findFirst({
    //                         where: {
    //                             group_code_genesys: parentCode
    //                         }
    //                     });

    //                     if (parentCodeCheck && parentCodeCheck?.id) {
    //                         const newSlug = (groupName).trim()
    //                             .toLowerCase()
    //                             .replace(/[\W_]+/g, '-')
    //                             .replace(/^-+|-+$/g, '');

    //                         let loop = 1;
    //                         let count = 1;
    //                         let tempSlug = newSlug;

    //                         do {
    //                             const slugCheck = await prisma.productCategory.count({
    //                                 where: {
    //                                     slug: tempSlug
    //                                 }
    //                             });

    //                             if (!slugCheck) {
    //                                 loop = 0;
    //                             } else {
    //                                 tempSlug = `${newSlug}-${count}`;
    //                                 count++;
    //                             }
    //                         } while (loop);

    //                         res = await prisma.productCategory.update({
    //                             where: {
    //                                 group_code_genesys: groupCode
    //                             },
    //                             data: {
    //                                 name: groupName,
    //                                 slug: tempSlug,
    //                                 parent: parentCodeCheck?.id
    //                             }
    //                         });
    //                     } else {
    //                         return service_error({ message: `Parent Code doesn't exist! ( parent_code: ${parentCode} )`, payload: resource });
    //                     }
    //                 } else {
    //                     return service_error({ message: `Group Code doesn't exist! ( group_code: ${groupCode} ) `, payload: resource });
    //                     // let checkParentCode = await prisma.productCategory.findFirst({
    //                     //     where: {
    //                     //         group_code_genesys: parentCode
    //                     //     }
    //                     // });

    //                     // if (!(checkParentCode && checkParentCode?.id)) {
    //                     //     return service_error({ message: "Parent Code doesn't exist!" });
    //                     // }

    //                     // let checkGroupName = await prisma.productCategory.findFirst({
    //                     //     where: {
    //                     //         name: groupName
    //                     //     }
    //                     // });

    //                     // if (checkGroupName && checkGroupName?.id) {
    //                     //     res = await prisma.productCategory.update({
    //                     //         where: {
    //                     //             id: checkGroupName?.id
    //                     //         },
    //                     //         data: {
    //                     //             group_code_genesys: groupCode,
    //                     //         }
    //                     //     })
    //                     // } else {
    //                     //     const newSlug = (groupName).trim()
    //                     //         .toLowerCase()
    //                     //         .replace(/[\W_]+/g, '-')
    //                     //         .replace(/^-+|-+$/g, '');

    //                     //     let loop = 1;
    //                     //     let count = 1;
    //                     //     let tempSlug = newSlug;

    //                     //     do {
    //                     //         const slugCheck = await prisma.productCategory.count({
    //                     //             where: {
    //                     //                 slug: tempSlug
    //                     //             }
    //                     //         });

    //                     //         if (!slugCheck) {
    //                     //             loop = 0;
    //                     //         } else {
    //                     //             tempSlug = `${newSlug}-${count}`;
    //                     //             count++;
    //                     //         }
    //                     //     } while (loop);

    //                     //     res = await prisma.productCategory.create({
    //                     //         data: {
    //                     //             group_code_genesys: groupCode,
    //                     //             name: groupName,
    //                     //             slug: tempSlug,
    //                     //             parent: parentCode
    //                     //         }
    //                     //     });
    //                     // }
    //                 }
    //             } else {
    //                 return service_error({
    //                     message: `Invalid Input. Please provide valid string value for level. ( level: ${level} ) `,
    //                     payload: resource
    //                 });
    //             }

    //             const result = [];
    //             if (res && res?.id) {
    //                 result.push({
    //                     group_code: res?.group_code_genesys,
    //                     group_name: res?.name
    //                 });

    //                 return service_success(result);
    //             } else {
    //                 return service_error({ message: "Something went wrong! Please try again.", payload: resource })
    //             }
    //         } else {
    //             return service_error({ message: `Invalid event_name ( event_name: ${eventName} )` })
    //         }
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async productManageServiceWithDuplicateSKU(payload: any) {
        try {
            const eventName = payload?.event_name;

            // if (eventName === "site.inventory.item.updated") {
            //     const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : payload?.resource;

            //     const siteCode = resource.site_code;
            //     const itemCode = resource.icode;
            //     const stockQty = Number(resource.closing_stock_qty);
            //     const lastModifiedOn = resource.lastmodifiedon;

            //     if (isNaN(stockQty)) {
            //         return service_error({
            //             message: "Invalid Input. Please provide numeric values for stock quantity.",
            //         });
            //     }

            //     let getStockStatusIdForProductOutOfStock = await prisma.productStockStatus.findFirst({
            //         where: {
            //             title: 'Out of stock'
            //         }
            //     });

            //     if (!(getStockStatusIdForProductOutOfStock && getStockStatusIdForProductOutOfStock?.id)) {
            //         return service_error({
            //             message: "Something went wrong. please try again!",
            //         });
            //     }

            //     let getStockStatusIdForProductInStock = await prisma.productStockStatus.findFirst({
            //         where: {
            //             title: 'In stock'
            //         }
            //     });

            //     if (!(getStockStatusIdForProductInStock && getStockStatusIdForProductInStock?.id)) {
            //         return service_error({
            //             message: "Something went wrong. please try again!",
            //         });
            //     }

            //     const product = await prisma.product.findFirst({
            //         where: {
            //             itemCode: itemCode,
            //         },
            //     });

            //     let updatedProduct: any = null;
            //     let updatedProductVariation: any = null;

            //     if (product) {
            //         updatedProduct = await prisma.product.update({
            //             where: {
            //                 id: product.id,
            //             },
            //             data: {
            //                 stock_quantity: stockQty,
            //                 stock_status_id: stockQty > 0 ? getStockStatusIdForProductInStock?.id : getStockStatusIdForProductOutOfStock?.id,
            //                 // stock_status_id: stockQty > 0 ? BigInt(1) : BigInt(2),
            //                 date_modified: new Date(lastModifiedOn),
            //                 genesys_stock_update_paylaod: `${payload?.resource}`
            //             },
            //         });
            //     } else {
            //         const productVariation = await prisma.productVariation.findFirst({
            //             where: {
            //                 itemCode: itemCode,
            //             },
            //         });

            //         if (productVariation) {
            //             updatedProductVariation = await prisma.productVariation.update({
            //                 where: {
            //                     id: productVariation.id,
            //                 },
            //                 data: {
            //                     stock_quantity: stockQty,
            //                     stock_status_id: stockQty > 0 ? BigInt(1) : BigInt(2),
            //                     date_modified: new Date(lastModifiedOn),
            //                     date_modified_gmt: new Date(lastModifiedOn),
            //                     genesys_stock_update_paylaod: `${payload?.resource}`
            //                 },
            //             });
            //         } else {
            //             return service_error({
            //                 message: "Product with the given item code not found.",
            //             });
            //         }
            //     }

            //     const result = [];
            //     if (updatedProduct) {
            //         result.push({
            //             itemCode: updatedProduct.itemCode,
            //             stock: updatedProduct.stock_quantity,
            //             siteCode,
            //             lastModifiedOn: updatedProduct.last_modified_on,
            //         });
            //     }

            //     if (updatedProductVariation) {
            //         result.push({
            //             itemCode: updatedProductVariation.itemCode,
            //             stock: updatedProductVariation.stock_quantity,
            //             siteCode,
            //             lastModifiedOn: updatedProductVariation.last_modified_on,
            //         });
            //     }

            //     return service_success(result);
            // }
            if (eventName === "site.inventory.item.updated") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : payload?.resource;

                const siteCode = resource.site_code;
                const itemCode: string = resource.icode;
                const stockQty = resource.closing_stock_qty;
                const lastModifiedOn = resource.lastmodifiedon;
                const min_expiry_date = resource.min_expiry_date;
                const max_expiry_date = resource.max_expiry_date;

                if (isNaN(stockQty)) {
                    return service_faulty({
                        message: "Invalid Input. Please provide numeric values for stock quantity.",
                        payload: resource
                    });
                    // return service_error({
                    //     message: "Invalid Input. Please provide numeric values for stock quantity.",
                    //     payload: resource
                    // });
                }

                const product = await prisma.product.findFirst({
                    where: {
                        itemCode: itemCode,
                    },
                });
                const productVariation = await prisma.productVariation.findFirst({
                    where: {
                        itemCode: itemCode,
                    },
                });
                if (product == null && productVariation == null) {
                    return service_faulty({
                        message: `Product with the given item code not found. (item_code: ${itemCode})`,
                        payload: resource
                    });
                    // return service_error({
                    //     message: `Product with the given item code not found. (item_code: ${itemCode})`,
                    //     payload: resource
                    // });
                }

                const tansactionSiteCode = await prisma.storeLocation.findFirst({
                    where: {
                        site_code: siteCode
                    },
                });
                if (tansactionSiteCode == null) {
                    return service_faulty({
                        message: `Invalid site_code ( Site_code: ${siteCode})`,
                        payload: resource
                    });
                    // return service_error({
                    //     message: `Invalid site_code ( Site_code: ${siteCode})`,
                    //     payload: resource
                    // });
                }

                const dataExists = await prisma.productStocks.findFirst({
                    where: {
                        item_code: itemCode,
                        site_code: siteCode
                    },
                });
                let manageProductStock: any = null
                if (dataExists) {
                    manageProductStock = await prisma.productStocks.update({
                        where: {
                            id: dataExists.id,
                        },
                        data: {
                            closing_stock_qty: stockQty,
                            lastmodifiedon: new Date(lastModifiedOn),
                            max_expiry_date: max_expiry_date ? new Date(max_expiry_date) : null,
                            min_expiry_date: min_expiry_date ? new Date(min_expiry_date) : null,
                            genesys_stock_update_paylaod: JSON.stringify(payload)
                        },
                    });
                    await prisma.adminLog.create({
                        data: {
                            note: `Product stock updated by Genesys. itemCode: #(${itemCode}), siteCode: (${siteCode}), closing_stock: (${stockQty})`,
                            field: "product",
                            status: "updated"
                        }
                    })
                }
                else {
                    manageProductStock = await prisma.productStocks.create({
                        data: {
                            item_code: itemCode,
                            site_code: siteCode,
                            closing_stock_qty: stockQty,
                            lastmodifiedon: new Date(lastModifiedOn),
                            max_expiry_date: max_expiry_date ? new Date(max_expiry_date) : null,
                            min_expiry_date: min_expiry_date ? new Date(min_expiry_date) : null,
                            genesys_stock_update_paylaod: JSON.stringify(payload)
                        },
                    });
                    await prisma.adminLog.create({
                        data: {
                            note: `Product stock added by Genesys. itemCode: #(${itemCode}), siteCode: (${siteCode}), closing_stock: (${stockQty})`,
                            field: "product",
                            status: "created"
                        }
                    })
                }
                const Stock = await prisma.productStocks.aggregate({
                    where: {
                        item_code: itemCode
                    },
                    _sum: {
                        closing_stock_qty: true
                    }
                });
                const totalStock = Stock?._sum?.closing_stock_qty ?? 0
                // console.log("totalStock+++++++>>>>>>", totalStock);
                let getStockStatusIdForProductOutOfStock = await prisma.productStockStatus.findFirst({
                    where: {
                        title: 'Out of stock'
                    }
                });
                let getStockStatusIdForProductInStock = await prisma.productStockStatus.findFirst({
                    where: {
                        title: 'In stock'
                    }
                });

                let updateProductStock;
                if (productVariation?.id) {
                    updateProductStock = await prisma.productVariation.update({
                        where: {
                            itemCode: itemCode
                        },
                        data: {
                            stock_status_id: totalStock > 0 ? getStockStatusIdForProductInStock?.id : getStockStatusIdForProductOutOfStock?.id,
                            stock_quantity: totalStock,
                            genesys_stock_update_paylaod: `${payload?.resource}`
                        }
                    })
                } else {
                    updateProductStock = await prisma.product.update({
                        where: {
                            itemCode: itemCode
                        },
                        data: {
                            stock_status_id: totalStock > 0 ? getStockStatusIdForProductInStock?.id : getStockStatusIdForProductOutOfStock?.id,
                            stock_quantity: totalStock,
                            genesys_stock_update_paylaod: `${payload?.resource}`
                        }
                    })
                }
                // console.log("updateProductStock+++++++>>>>>>", updateProductStock);

                const result = [];
                if (manageProductStock) {
                    result.push({
                        itemCode: manageProductStock.itemCode,
                        siteCode: manageProductStock.site_code,
                        closing_stock_qty: manageProductStock.closing_stock_qty,
                        lastModifiedOn: manageProductStock.lastmodifiedon,
                        max_expiry_date: manageProductStock.max_expiry_date,
                        min_expiry_date: manageProductStock.min_expiry_date
                    });
                }
                return service_success(result);
            } else if (eventName === "item.added" || eventName === "item.updated") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                        payload: resource
                    });
                }

                const itemCode = resource?.icode ? `${resource?.icode}`.replace(/\s+/g, ' ').trim() : "";
                const articleCode = resource?.article_code ? `${resource?.article_code}`.replace(/\s+/g, ' ').trim() : "";

                let itemName = resource?.item_name && Object.keys(resource?.item_name).length > 0
                    ? `${resource?.item_name}`.replace(/\s+/g, " ").trim()
                    : "";
                const mrp = resource?.mrp ? +resource.mrp : 0;
                const departmentCode = resource?.department_code;
                const brandName = resource?.description2 ? `${resource.description2}`.replace(/\s+/g, ' ').trim() : "";
                const packsize = resource?.category6_name ? `${resource?.category6_name}`.replace(/\s+/g, ' ').trim() : "";

                if (itemCode == null || itemCode == '') {
                    return service_error({
                        message: `Invalid Input. Please provide valid string value for item code. ( item_code: ${itemCode})`,
                        payload: resource
                    });
                }

                if (itemName !== null || itemName != '') {
                    if (itemName.includes("OA - ")) {
                        return service_error({
                            message: `"OA - " is not allowed in an item name!`
                        })
                    }
                }

                if (itemName == null || itemName == '' || mrp == 0) {
                    saveLogToTextFile(`${payload?.resource}`, `${itemCode}`);
                    if (eventName === "item.added") {
                        return service_error({
                            message: `Invalid Input. Please provide valid string value for item name. ( item_name: ${itemName}, mrp: ${mrp})`,
                            payload: resource
                        });
                    }
                }

                if (packsize != '') {
                    let packSizeStr = packsize.replace(/\s+/g, ' ').trim();
                    let itemNameStr = itemName.replace(` - ${packSizeStr}`, '').replace(/\s+/g, ' ').trim();
                    itemName = itemNameStr;
                }


                // if (typeof mrp == "number") {
                //     return service_error({
                //         message: "Invalid Input. Please provide valid decimal value for mrp.",
                //     });
                // }j

                // if (articleCode == null || articleCode == '') {
                //     // if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
                //     return service_error({
                //         message: `Invalid Input. Please provide article code. ( article_code: ${articleCode})`,
                //         payload: resource
                //         // message: "Invalid Input. Please provide numeric value for article code.",
                //     });
                // }

                // ######################################## temporary comment #########################################
                // if (departmentCode == null || departmentCode == '' || isNaN(departmentCode)) {
                //     return service_error({
                //         message: "Invalid Input. Please provide numeric value for department code.",
                //     });
                // }

                // let checkDepartmentCode = await prisma.productCategory.findFirst({
                //     where: {
                //         group_code_genesys: departmentCode
                //     }
                // });

                // if (!(checkDepartmentCode && checkDepartmentCode?.id)) {
                //     return service_error({
                //         message: "Department code doesn't exist in our record!",
                //     });
                // }

                // ##########################################################################################

                let res = null;

                // let checkProductItemCode = await prisma.product.findFirst({
                //     where: {
                //         itemCode: `${itemCode}`
                //     }
                // });

                // let checkProductVariationItemCode = await prisma.productVariation.findFirst({
                //     where: {
                //         itemCode: `${itemCode}`
                //     }
                // });

                // if ((checkProductItemCode && checkProductItemCode?.id) || (checkProductVariationItemCode && checkProductVariationItemCode?.id)) {
                //     if (checkProductItemCode && checkProductItemCode?.id) {
                //         let dbSku = `${checkProductItemCode?.sku}`;

                //         if (dbSku !== `${articleCode}`) {
                //             return service_error({ message: `Item Code is already exist! ( item_code: ${itemCode} )`, payload: resource });
                //         }
                //     } else if (checkProductVariationItemCode && checkProductVariationItemCode?.id) {
                //         let dbSku = `${checkProductVariationItemCode?.sku}`;

                //         if (dbSku !== `${articleCode}`) {
                //             return service_error({ message: `Item Code is already exist!  ( item_code: ${itemCode} )`, payload: resource });
                //         }
                //     }
                // }

                let checkProductItemCode = await prisma.product.findFirst({
                    where: {
                        itemCode: `${itemCode}`
                    }
                });

                // if (eventName === "item.added") {
                //     if (!(checkProductArtileCode && checkProductArtileCode?.id)) {
                //         return service_error({
                //             message: `Article code is already exist in our record. please provide another one! Article Code: ${articleCode}`,
                //         });
                //     }
                // }

                let checkProductVeriantItemCode = await prisma.productVariation.findFirst({
                    where: {
                        itemCode: `${itemCode}`
                    }
                });

                // if (eventName === "item.added") {
                //     if (!(checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
                //         return service_error({
                //             message: `Item code is already exist in our record. please provide another one! Article Code: ${articleCode}`,
                //         });
                //     }
                // }


                // if (false) {
                if ((checkProductItemCode && checkProductItemCode?.id) || (checkProductVeriantItemCode && checkProductVeriantItemCode?.id)) {
                    // return service_error({ message: 'You have provided dublicate article code!' });

                    if (checkProductItemCode && checkProductItemCode?.id) {
                        // let isItValid = await prisma.product.findFirst({
                        //     where: {
                        //         sku: `${articleCode}`,
                        //         itemCode: `${itemCode}`
                        //     }
                        // });

                        // if (isItValid && isItValid?.id) {
                        const newSlug = (itemName).trim()
                            .toLowerCase()
                            .replace(/[\W_]+/g, '-')
                            .replace(/^-+|-+$/g, '');

                        let loop = 1;
                        let count = 1;
                        let tempSlug = newSlug;

                        do {
                            const slugCheck = await prisma.product.count({
                                where: {
                                    slug: tempSlug
                                }
                            });

                            if (!slugCheck) {
                                loop = 0;
                            } else {
                                tempSlug = `${newSlug}-${count}`;
                                count++;
                            }
                        } while (loop);

                        let updateData: any = {
                            // name: itemName,
                            slug: tempSlug,
                            // regular_price: mrp,
                            // price: mrp,
                            date_modified: new Date(),
                            genesys_item_update_payload: `${payload?.resource}`
                        };

                        if (itemName != null && itemName != '' && eventName === "item.added") {
                            updateData.name = itemName;
                        }

                        if (mrp != 0) {
                            updateData.regular_price = mrp;
                            updateData.price = mrp;
                        }

                        res = await prisma.product.update({
                            where: {
                                id: checkProductItemCode?.id
                            },
                            data: updateData
                        });

                        if (res && res?.id) {
                            // ############################################# temporary comment #################################
                            if (departmentCode != null && departmentCode != '') {
                                let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
                                    where: {
                                        group_code_genesys: departmentCode
                                    }
                                });

                                if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
                                    await prisma.product.update({
                                        where: {
                                            id: res.id
                                        },
                                        data: {
                                            categories: {
                                                connect: {
                                                    id: getProductIdByDapartmentCode?.id
                                                }
                                            }
                                        }
                                    });
                                }
                            }
                            // #################################################################################################

                            // if (brandName != '') {
                            //     let getBrandId = await prisma.productAttribute.findFirst({
                            //         where: {
                            //             name: "BRAND"
                            //         }
                            //     });

                            //     if (!(getBrandId && getBrandId?.id)) {
                            //         return service_error({
                            //             message: "Something went wrong. please try again!",
                            //         });
                            //     }

                            //     let checkBrandName = await prisma.productAttributeTerm.findFirst({
                            //         where: {
                            //             name: brandName ? brandName.trim() : "",
                            //             product_attribute_id: getBrandId?.id
                            //         }
                            //     });

                            //     if (checkBrandName && checkBrandName?.id) {
                            //         await prisma.product.update({
                            //             where: {
                            //                 id: res?.id
                            //             },
                            //             data: {
                            //                 attributes: {
                            //                     connect: {
                            //                         id: getBrandId?.id
                            //                     }
                            //                 }
                            //             }
                            //         });

                            //         await prisma.productAttributeItem.create({
                            //             data: {
                            //                 product_id: res?.id,
                            //                 attribute_id: getBrandId?.id,
                            //                 visible: false,
                            //                 variation: false
                            //             }
                            //         });

                            //         await prisma.productToProductTerm.create({
                            //             data: {
                            //                 attribute_id: getBrandId?.id,
                            //                 product_id: res?.id,
                            //                 term_id: checkBrandName?.id
                            //             }
                            //         });
                            //     } else {
                            //         const termNewSlug = (brandName).trim()
                            //             .toLowerCase()
                            //             .replace(/[\W_]+/g, '-')
                            //             .replace(/^-+|-+$/g, '');

                            //         let loop = 1;
                            //         let count = 1;
                            //         let tempTermSlug = termNewSlug;

                            //         do {
                            //             const slugCheck = await prisma.productAttributeTerm.count({
                            //                 where: {
                            //                     slug: tempTermSlug
                            //                 }
                            //             });

                            //             if (!slugCheck) {
                            //                 loop = 0;
                            //             } else {
                            //                 tempTermSlug = `${termNewSlug}-${count}`;
                            //                 count++;
                            //             }
                            //         } while (loop);

                            //         let getStatusIdForTerm = await prisma.status.findFirst({
                            //             where: {
                            //                 title: 'Published'
                            //             }
                            //         });

                            //         let createProductAttributeTerm = await prisma.productAttributeTerm.create({
                            //             data: {
                            //                 name: brandName,
                            //                 slug: tempTermSlug,
                            //                 product_attribute_id: getBrandId?.id,
                            //                 status_id: getStatusIdForTerm?.id
                            //             }
                            //         });

                            //         if (createProductAttributeTerm && createProductAttributeTerm?.id) {
                            //             await prisma.product.update({
                            //                 where: {
                            //                     id: res?.id
                            //                 },
                            //                 data: {
                            //                     attributes: {
                            //                         connect: {
                            //                             id: getBrandId?.id
                            //                         }
                            //                     }
                            //                 }
                            //             });

                            //             await prisma.productAttributeItem.create({
                            //                 data: {
                            //                     product_id: res?.id,
                            //                     attribute_id: getBrandId?.id,
                            //                     visible: false,
                            //                     variation: false
                            //                 }
                            //             });

                            //             await prisma.productToProductTerm.create({
                            //                 data: {
                            //                     attribute_id: getBrandId?.id,
                            //                     product_id: res?.id,
                            //                     term_id: createProductAttributeTerm?.id
                            //                 }
                            //             });
                            //         }

                            //     }
                            // }
                        }

                        // } else {
                        //     return service_error({ message: `Article Code and item Code haven't matched! Please provide valid info! ( article_code: ${articleCode} & item_code: ${itemCode} )`, payload: resource });
                        // }

                    } else if (checkProductVeriantItemCode && checkProductVeriantItemCode?.id) {
                        // let isItValid = await prisma.productVariation.findFirst({
                        //     where: {
                        //         sku: `${articleCode}`,
                        //         itemCode: `${itemCode}`
                        //     }
                        // });

                        // if (isItValid && isItValid?.id) {
                        let updateVariationData: any = {
                            // regular_price: `${mrp}`,
                            // price: `${mrp}`,
                            date_modified: new Date(),
                            manage_stock: true,
                            genesys_item_update_payload: `${payload?.resource}`
                        };

                        if (mrp != 0) {
                            updateVariationData.regular_price = `${mrp}`;
                            updateVariationData.price = `${mrp}`;
                        }

                        res = await prisma.productVariation.update({
                            where: {
                                id: checkProductVeriantItemCode?.id
                            },
                            data: updateVariationData
                        });

                        // if (res && res?.id) {

                        // }
                        // } else {
                        //     return service_error({ message: `Article Code and item Code haven't matched! Please provide valid info! ( article_code: ${articleCode} & item_code: ${itemCode} )`, payload: resource });
                        // }
                    }
                } else {
                    // connect with article code 
                    if (packsize != '') {
                        let packSizeStr = packsize.replace(/\s+/g, ' ').trim();
                        let itemNameStr = itemName.replace(` - ${packSizeStr}`, '').replace(/\s+/g, ' ').trim();

                        let checkProductName = await prisma.product.findFirst({
                            where: {
                                name: itemNameStr
                            }
                        });

                        if (checkProductName && checkProductName?.id) {
                            let typeId = await prisma.productType.findFirst({
                                where: {
                                    title: 'Variable Product'
                                }
                            });

                            if (!(typeId && typeId?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            let getStatusIdForProduct = await prisma.status.findFirst({
                                where: {
                                    title: 'Pending'
                                    // title: 'Published'
                                }
                            });

                            if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            let getCatalogVisibilityIdForProduct = await prisma.productCatalogVisibility.findFirst({
                                where: {
                                    title: 'visible'
                                }
                            });

                            if (!(getCatalogVisibilityIdForProduct && getCatalogVisibilityIdForProduct?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            let getStockStatusIdForProduct = await prisma.productStockStatus.findFirst({
                                where: {
                                    title: 'Out of stock'
                                }
                            });

                            if (!(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            // ############################################# temporary comment #################################
                            if (departmentCode != null && departmentCode != '') {
                                let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
                                    where: {
                                        group_code_genesys: departmentCode
                                    }
                                });

                                if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
                                    await prisma.product.update({
                                        where: {
                                            id: checkProductName?.id
                                        },
                                        data: {
                                            categories: {
                                                connect: {
                                                    id: getProductIdByDapartmentCode?.id
                                                }
                                            },
                                            genesys_item_update_payload: `${payload?.resource}`
                                        }
                                    });
                                }
                            }
                            // ####################################################################################################

                            if (brandName != '') {
                                let getBrandId = await prisma.productAttribute.findFirst({
                                    where: {
                                        name: "BRAND"
                                    }
                                });

                                if (!(getBrandId && getBrandId?.id)) {
                                    return service_error({
                                        message: "Something went wrong. please try again!",
                                        payload: resource
                                    });
                                }

                                let checkBrandName = await prisma.productAttributeTerm.findFirst({
                                    where: {
                                        name: brandName ? brandName.trim() : "",
                                        product_attribute_id: getBrandId?.id
                                    }
                                });

                                if (checkBrandName && checkBrandName?.id) {
                                    await prisma.product.update({
                                        where: {
                                            id: checkProductName?.id
                                        },
                                        data: {
                                            attributes: {
                                                connect: {
                                                    id: getBrandId?.id
                                                }
                                            },
                                            genesys_item_update_payload: `${payload?.resource}`
                                        }
                                    });

                                    await prisma.productAttributeItem.create({
                                        data: {
                                            product_id: checkProductName?.id,
                                            attribute_id: getBrandId?.id,
                                            visible: false,
                                            variation: false
                                        }
                                    });

                                    await prisma.productToProductTerm.create({
                                        data: {
                                            attribute_id: getBrandId?.id,
                                            product_id: checkProductName?.id,
                                            term_id: checkBrandName?.id
                                        }
                                    });
                                } else {
                                    const termNewSlug = (brandName).trim()
                                        .toLowerCase()
                                        .replace(/[\W_]+/g, '-')
                                        .replace(/^-+|-+$/g, '');

                                    let loop = 1;
                                    let count = 1;
                                    let tempTermSlug = termNewSlug;

                                    do {
                                        const slugCheck = await prisma.productAttributeTerm.count({
                                            where: {
                                                slug: tempTermSlug
                                            }
                                        });

                                        if (!slugCheck) {
                                            loop = 0;
                                        } else {
                                            tempTermSlug = `${termNewSlug}-${count}`;
                                            count++;
                                        }
                                    } while (loop);

                                    let getStatusIdForTerm = await prisma.status.findFirst({
                                        where: {
                                            title: 'Published'
                                        }
                                    });

                                    let createProductAttributeTerm = await prisma.productAttributeTerm.create({
                                        data: {
                                            name: brandName,
                                            slug: tempTermSlug,
                                            product_attribute_id: getBrandId?.id,
                                            status_id: getStatusIdForTerm?.id
                                        }
                                    });

                                    if (createProductAttributeTerm && createProductAttributeTerm?.id) {
                                        await prisma.product.update({
                                            where: {
                                                id: checkProductName?.id
                                            },
                                            data: {
                                                attributes: {
                                                    connect: {
                                                        id: getBrandId?.id
                                                    }
                                                }
                                            }
                                        });

                                        await prisma.productAttributeItem.create({
                                            data: {
                                                product_id: checkProductName?.id,
                                                attribute_id: getBrandId?.id,
                                                visible: false,
                                                variation: false
                                            }
                                        });

                                        await prisma.productToProductTerm.create({
                                            data: {
                                                attribute_id: getBrandId?.id,
                                                product_id: checkProductName?.id,
                                                term_id: createProductAttributeTerm?.id
                                            }
                                        });
                                    }

                                }
                            }

                            res = await prisma.productVariation.create({
                                data: {
                                    product_id: checkProductName?.id,
                                    sku: `${articleCode}`,
                                    itemCode: `${itemCode}`,
                                    type_id: typeId?.id,
                                    regular_price: `${mrp}`,
                                    price: `${mrp}`,
                                    status_id: getStatusIdForProduct?.id,
                                    stock_quantity: 0,
                                    stock_status_id: getStockStatusIdForProduct?.id,
                                    date_created: new Date(),
                                    date_modified: new Date(),
                                }
                            });


                            // packsize work
                            let getPackSizeId = await prisma.productAttribute.findFirst({
                                where: {
                                    name: "PACKSIZE"
                                }
                            });

                            if (!(getPackSizeId && getPackSizeId?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
                                where: {
                                    name: packSizeStr ? packSizeStr : "",
                                    product_attribute_id: getPackSizeId?.id
                                }
                            });

                            if (checkPackSizeName && checkPackSizeName?.id) {
                                await prisma.product.update({
                                    where: {
                                        id: checkProductName?.id
                                    },
                                    data: {
                                        attributes: {
                                            connect: {
                                                id: getPackSizeId?.id
                                            }
                                        },
                                        genesys_item_update_payload: `${payload?.resource}`
                                    }
                                });

                                await prisma.productAttributeItem.create({
                                    data: {
                                        product_id: checkProductName?.id,
                                        attribute_id: getPackSizeId?.id,
                                        visible: true,
                                        variation: true
                                    }
                                });

                                await prisma.productToProductTerm.create({
                                    data: {
                                        attribute_id: getPackSizeId?.id,
                                        product_id: checkProductName?.id,
                                        term_id: checkPackSizeName?.id
                                    }
                                });
                            } else {
                                const termNewSlug = (packSizeStr).trim()
                                    .toLowerCase()
                                    .replace(/[\W_]+/g, '-')
                                    .replace(/^-+|-+$/g, '');

                                let loop = 1;
                                let count = 1;
                                let tempTermSlug = termNewSlug;

                                do {
                                    const slugCheck = await prisma.productAttributeTerm.count({
                                        where: {
                                            slug: tempTermSlug
                                        }
                                    });

                                    if (!slugCheck) {
                                        loop = 0;
                                    } else {
                                        tempTermSlug = `${termNewSlug}-${count}`;
                                        count++;
                                    }
                                } while (loop);

                                let getStatusIdForTerm = await prisma.status.findFirst({
                                    where: {
                                        title: 'Published'
                                    }
                                });

                                let createProductAttributeTerm = await prisma.productAttributeTerm.create({
                                    data: {
                                        name: packSizeStr,
                                        slug: tempTermSlug,
                                        product_attribute_id: getPackSizeId?.id,
                                        status_id: getStatusIdForTerm?.id
                                    }
                                });

                                if (createProductAttributeTerm && createProductAttributeTerm?.id) {
                                    await prisma.product.update({
                                        where: {
                                            id: checkProductName?.id
                                        },
                                        data: {
                                            attributes: {
                                                connect: {
                                                    id: getPackSizeId?.id
                                                }
                                            },
                                            genesys_item_update_payload: `${payload?.resource}`
                                        }
                                    });

                                    await prisma.productAttributeItem.create({
                                        data: {
                                            product_id: checkProductName?.id,
                                            attribute_id: getPackSizeId?.id,
                                            visible: true,
                                            variation: true
                                        }
                                    });

                                    await prisma.productToProductTerm.create({
                                        data: {
                                            attribute_id: getPackSizeId?.id,
                                            product_id: checkProductName?.id,
                                            term_id: createProductAttributeTerm?.id
                                        }
                                    });
                                }
                            }

                            // packsize work end

                            if (res && res?.id) {
                                let variationCheck = await prisma.productAttributeItem.findFirst({
                                    where: {
                                        product_id: checkProductName?.id,
                                        attribute_id: getPackSizeId?.id
                                    },
                                    select: {
                                        visible: true,
                                        variation: true
                                    }
                                });

                                if (variationCheck?.variation) {
                                    await prisma.productVariation.update({
                                        where: {
                                            id: res?.id
                                        },
                                        data: {
                                            attributes: {
                                                connect: [{
                                                    id: getPackSizeId?.id
                                                }]
                                            }
                                        }
                                    });


                                    let termCount = await prisma.productVariationToProductTerm.count({
                                        where: {
                                            attribute_variation_id: getPackSizeId?.id,
                                            product_variation_id: res?.id,
                                        }
                                    });

                                    if (termCount) {
                                        let termDelete = await prisma.productVariationToProductTerm.deleteMany({
                                            where: {
                                                attribute_variation_id: getPackSizeId?.id,
                                                product_variation_id: res?.id
                                            }
                                        });

                                        if (termDelete?.count) {
                                            let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
                                                where: {
                                                    name: packSizeStr ? packSizeStr : "",
                                                    product_attribute_id: getPackSizeId?.id
                                                }
                                            });

                                            if (checkPackSizeName && checkPackSizeName?.id) {
                                                await prisma.productVariationToProductTerm.create({
                                                    data: {
                                                        attribute_variation_id: getPackSizeId?.id,
                                                        product_variation_id: res?.id,
                                                        term_variation_id: checkPackSizeName?.id
                                                    }
                                                })
                                            }

                                        }
                                    } else {
                                        let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
                                            where: {
                                                name: packSizeStr ? packSizeStr : "",
                                                product_attribute_id: getPackSizeId?.id
                                            }
                                        });

                                        if (checkPackSizeName && checkPackSizeName?.id) {
                                            await prisma.productVariationToProductTerm.create({
                                                data: {
                                                    attribute_variation_id: getPackSizeId?.id,
                                                    product_variation_id: res?.id,
                                                    term_variation_id: checkPackSizeName?.id
                                                }
                                            })
                                        }
                                    }
                                }
                            }

                            //################# article code connection.........
                            // let articleCodeCheck = await prisma.productArticlesGenesys.findFirst({
                            //     where: {
                            //         article_code: Number(articleCode)
                            //     }
                            // });

                            // if (articleCodeCheck && articleCodeCheck?.id) {
                            //     await prisma.productArticlesGenesys.update({
                            //         where: {
                            //             article_code: Number(articleCode)
                            //         },
                            //         data: {
                            //             article_name: itemNameStr,
                            //             product_id: checkProductName?.id
                            //         }
                            //     });
                            // } else {
                            //     await prisma.productArticlesGenesys.create({
                            //         data: {
                            //             article_code: Number(articleCode),
                            //             article_name: itemNameStr,
                            //             product_id: checkProductName?.id
                            //         }
                            //     });
                            // }
                            // ########################
                        } else {
                            const newSlug = (itemNameStr).trim()
                                .toLowerCase()
                                .replace(/[\W_]+/g, '-')
                                .replace(/^-+|-+$/g, '');

                            let loop = 1;
                            let count = 1;
                            let tempSlug = newSlug;

                            do {
                                const slugCheck = await prisma.product.count({
                                    where: {
                                        slug: tempSlug
                                    }
                                });

                                if (!slugCheck) {
                                    loop = 0;
                                } else {
                                    tempSlug = `${newSlug}-${count}`;
                                    count++;
                                }
                            } while (loop);

                            let typeId = await prisma.productType.findFirst({
                                where: {
                                    title: 'Variable Product'
                                }
                            });

                            if (!(typeId && typeId?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            let getStatusIdForProduct = await prisma.status.findFirst({
                                where: {
                                    title: 'Pending'
                                    // title: 'Published'
                                }
                            });

                            if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            let getCatalogVisibilityIdForProduct = await prisma.productCatalogVisibility.findFirst({
                                where: {
                                    title: 'visible'
                                }
                            });

                            if (!(getCatalogVisibilityIdForProduct && getCatalogVisibilityIdForProduct?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            let getStockStatusIdForProduct = await prisma.productStockStatus.findFirst({
                                where: {
                                    title: 'Out of stock'
                                }
                            });

                            if (!(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)) {
                                return service_error({
                                    message: "Something went wrong. please try again!",
                                    payload: resource
                                });
                            }

                            res = await prisma.product.create({
                                data: {
                                    name: itemNameStr,
                                    slug: tempSlug,
                                    type_id: typeId?.id,
                                    // sku: `${articleCode}`,
                                    // itemCode: `${itemCode}`,
                                    regular_price: 0,
                                    price: 0,
                                    status_id: getStatusIdForProduct?.id,
                                    catalog_visibility_id: getCatalogVisibilityIdForProduct?.id,
                                    stock_quantity: 0,
                                    manage_stock: true,
                                    stock_status_id: getStockStatusIdForProduct?.id,
                                    date_created: new Date(),
                                    date_modified: new Date(),
                                    genesys_item_update_payload: `${payload?.resource}`
                                }
                            });

                            if (res && res?.id) {
                                // ############################################# temporary comment #################################
                                if (departmentCode != null && departmentCode != '') {
                                    let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
                                        where: {
                                            group_code_genesys: departmentCode
                                        }
                                    });

                                    if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
                                        await prisma.product.update({
                                            where: {
                                                id: res.id
                                            },
                                            data: {
                                                categories: {
                                                    connect: {
                                                        id: getProductIdByDapartmentCode?.id
                                                    }
                                                },
                                                genesys_item_update_payload: `${payload?.resource}`
                                            }
                                        });
                                    }
                                }

                                // ################################################################################################

                                if (brandName != '') {
                                    let getBrandId = await prisma.productAttribute.findFirst({
                                        where: {
                                            name: "BRAND"
                                        }
                                    });

                                    if (!(getBrandId && getBrandId?.id)) {
                                        return service_error({
                                            message: "Something went wrong. please try again!",
                                            payload: resource
                                        });
                                    }

                                    let checkBrandName = await prisma.productAttributeTerm.findFirst({
                                        where: {
                                            name: brandName ? brandName.trim() : "",
                                            product_attribute_id: getBrandId?.id
                                        }
                                    });

                                    if (checkBrandName && checkBrandName?.id) {
                                        await prisma.product.update({
                                            where: {
                                                id: res?.id
                                            },
                                            data: {
                                                attributes: {
                                                    connect: {
                                                        id: getBrandId?.id
                                                    }
                                                },
                                                genesys_item_update_payload: `${payload?.resource}`
                                            }
                                        });

                                        await prisma.productAttributeItem.create({
                                            data: {
                                                product_id: res?.id,
                                                attribute_id: getBrandId?.id,
                                                visible: false,
                                                variation: false
                                            }
                                        });

                                        await prisma.productToProductTerm.create({
                                            data: {
                                                attribute_id: getBrandId?.id,
                                                product_id: res?.id,
                                                term_id: checkBrandName?.id
                                            }
                                        });
                                    } else {
                                        const termNewSlug = (brandName).trim()
                                            .toLowerCase()
                                            .replace(/[\W_]+/g, '-')
                                            .replace(/^-+|-+$/g, '');

                                        let loop = 1;
                                        let count = 1;
                                        let tempTermSlug = termNewSlug;

                                        do {
                                            const slugCheck = await prisma.productAttributeTerm.count({
                                                where: {
                                                    slug: tempTermSlug
                                                }
                                            });

                                            if (!slugCheck) {
                                                loop = 0;
                                            } else {
                                                tempTermSlug = `${termNewSlug}-${count}`;
                                                count++;
                                            }
                                        } while (loop);

                                        let getStatusIdForTerm = await prisma.status.findFirst({
                                            where: {
                                                title: 'Published'
                                            }
                                        });

                                        let createProductAttributeTerm = await prisma.productAttributeTerm.create({
                                            data: {
                                                name: brandName,
                                                slug: tempTermSlug,
                                                product_attribute_id: getBrandId?.id,
                                                status_id: getStatusIdForTerm?.id
                                            }
                                        });

                                        if (createProductAttributeTerm && createProductAttributeTerm?.id) {
                                            await prisma.product.update({
                                                where: {
                                                    id: res?.id
                                                },
                                                data: {
                                                    attributes: {
                                                        connect: {
                                                            id: getBrandId?.id
                                                        }
                                                    },
                                                    genesys_item_update_payload: `${payload?.resource}`
                                                }
                                            });

                                            await prisma.productAttributeItem.create({
                                                data: {
                                                    product_id: res?.id,
                                                    attribute_id: getBrandId?.id,
                                                    visible: false,
                                                    variation: false
                                                }
                                            });

                                            await prisma.productToProductTerm.create({
                                                data: {
                                                    attribute_id: getBrandId?.id,
                                                    product_id: res?.id,
                                                    term_id: createProductAttributeTerm?.id
                                                }
                                            });
                                        }

                                    }
                                }

                                let productVariation = await prisma.productVariation.create({
                                    data: {
                                        product_id: res.id,
                                        sku: `${articleCode}`,
                                        itemCode: `${itemCode}`,
                                        type_id: typeId?.id,
                                        regular_price: `${mrp}`,
                                        price: `${mrp}`,
                                        status_id: getStatusIdForProduct?.id,
                                        stock_quantity: 0,
                                        stock_status_id: getStockStatusIdForProduct?.id,
                                        date_created: new Date(),
                                        date_modified: new Date(),
                                    }
                                });


                                // packsize work
                                let getPackSizeId = await prisma.productAttribute.findFirst({
                                    where: {
                                        name: "PACKSIZE"
                                    }
                                });

                                if (!(getPackSizeId && getPackSizeId?.id)) {
                                    return service_error({
                                        message: "Something went wrong. please try again!",
                                        payload: resource
                                    });
                                }

                                let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
                                    where: {
                                        name: packSizeStr ? packSizeStr : "",
                                        product_attribute_id: getPackSizeId?.id
                                    }
                                });

                                if (checkPackSizeName && checkPackSizeName?.id) {
                                    await prisma.product.update({
                                        where: {
                                            id: res?.id
                                        },
                                        data: {
                                            attributes: {
                                                connect: {
                                                    id: getPackSizeId?.id
                                                }
                                            },
                                            genesys_item_update_payload: `${payload?.resource}`
                                        }
                                    });

                                    await prisma.productAttributeItem.create({
                                        data: {
                                            product_id: res?.id,
                                            attribute_id: getPackSizeId?.id,
                                            visible: true,
                                            variation: true
                                        }
                                    });

                                    await prisma.productToProductTerm.create({
                                        data: {
                                            attribute_id: getPackSizeId?.id,
                                            product_id: res?.id,
                                            term_id: checkPackSizeName?.id
                                        }
                                    });
                                } else {
                                    const termNewSlug = (packSizeStr).trim()
                                        .toLowerCase()
                                        .replace(/[\W_]+/g, '-')
                                        .replace(/^-+|-+$/g, '');

                                    let loop = 1;
                                    let count = 1;
                                    let tempTermSlug = termNewSlug;

                                    do {
                                        const slugCheck = await prisma.productAttributeTerm.count({
                                            where: {
                                                slug: tempTermSlug
                                            }
                                        });

                                        if (!slugCheck) {
                                            loop = 0;
                                        } else {
                                            tempTermSlug = `${termNewSlug}-${count}`;
                                            count++;
                                        }
                                    } while (loop);

                                    let getStatusIdForTerm = await prisma.status.findFirst({
                                        where: {
                                            title: 'Published'
                                        }
                                    });

                                    let createProductAttributeTerm = await prisma.productAttributeTerm.create({
                                        data: {
                                            name: packSizeStr,
                                            slug: tempTermSlug,
                                            product_attribute_id: getPackSizeId?.id,
                                            status_id: getStatusIdForTerm?.id
                                        }
                                    });

                                    if (createProductAttributeTerm && createProductAttributeTerm?.id) {
                                        await prisma.product.update({
                                            where: {
                                                id: res?.id
                                            },
                                            data: {
                                                attributes: {
                                                    connect: {
                                                        id: getPackSizeId?.id
                                                    }
                                                },
                                                genesys_item_update_payload: `${payload?.resource}`
                                            }
                                        });

                                        await prisma.productAttributeItem.create({
                                            data: {
                                                product_id: res?.id,
                                                attribute_id: getPackSizeId?.id,
                                                visible: true,
                                                variation: true
                                            }
                                        });

                                        await prisma.productToProductTerm.create({
                                            data: {
                                                attribute_id: getPackSizeId?.id,
                                                product_id: res?.id,
                                                term_id: createProductAttributeTerm?.id
                                            }
                                        });
                                    }
                                }

                                // packsize work end

                                if (productVariation && productVariation?.id) {
                                    let variationCheck = await prisma.productAttributeItem.findFirst({
                                        where: {
                                            product_id: res?.id,
                                            attribute_id: getPackSizeId?.id
                                        },
                                        select: {
                                            visible: true,
                                            variation: true
                                        }
                                    });

                                    if (variationCheck?.variation) {
                                        await prisma.productVariation.update({
                                            where: {
                                                id: productVariation?.id
                                            },
                                            data: {
                                                attributes: {
                                                    connect: [{
                                                        id: getPackSizeId?.id
                                                    }]
                                                }
                                            }
                                        });


                                        let termCount = await prisma.productVariationToProductTerm.count({
                                            where: {
                                                attribute_variation_id: getPackSizeId?.id,
                                                product_variation_id: productVariation?.id,
                                            }
                                        });

                                        if (termCount) {
                                            let termDelete = await prisma.productVariationToProductTerm.deleteMany({
                                                where: {
                                                    attribute_variation_id: getPackSizeId?.id,
                                                    product_variation_id: productVariation?.id
                                                }
                                            });

                                            if (termDelete?.count) {
                                                let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
                                                    where: {
                                                        name: packSizeStr ? packSizeStr : "",
                                                        product_attribute_id: getPackSizeId?.id
                                                    }
                                                });

                                                if (checkPackSizeName && checkPackSizeName?.id) {
                                                    await prisma.productVariationToProductTerm.create({
                                                        data: {
                                                            attribute_variation_id: getPackSizeId?.id,
                                                            product_variation_id: productVariation?.id,
                                                            term_variation_id: checkPackSizeName?.id
                                                        }
                                                    })
                                                }

                                            }
                                        } else {
                                            let checkPackSizeName = await prisma.productAttributeTerm.findFirst({
                                                where: {
                                                    name: packSizeStr ? packSizeStr : "",
                                                    product_attribute_id: getPackSizeId?.id
                                                }
                                            });

                                            if (checkPackSizeName && checkPackSizeName?.id) {
                                                await prisma.productVariationToProductTerm.create({
                                                    data: {
                                                        attribute_variation_id: getPackSizeId?.id,
                                                        product_variation_id: productVariation?.id,
                                                        term_variation_id: checkPackSizeName?.id
                                                    }
                                                })
                                            }
                                        }
                                    }
                                }

                                //################# article code connection.........
                                // let articleCodeCheck = await prisma.productArticlesGenesys.findFirst({
                                //     where: {
                                //         article_code: Number(articleCode)
                                //     }
                                // });

                                // if (articleCodeCheck && articleCodeCheck?.id) {
                                //     await prisma.productArticlesGenesys.update({
                                //         where: {
                                //             article_code: Number(articleCode)
                                //         },
                                //         data: {
                                //             article_name: itemNameStr,
                                //             product_id: res?.id
                                //         }
                                //     });
                                // } else {
                                //     await prisma.productArticlesGenesys.create({
                                //         data: {
                                //             article_code: Number(articleCode),
                                //             article_name: itemNameStr,
                                //             product_id: res?.id
                                //         }
                                //     });
                                // }
                                // ########################
                            }
                        }
                    } else {
                        const newSlug = (itemName).trim()
                            .toLowerCase()
                            .replace(/[\W_]+/g, '-')
                            .replace(/^-+|-+$/g, '');

                        let loop = 1;
                        let count = 1;
                        let tempSlug = newSlug;

                        do {
                            const slugCheck = await prisma.product.count({
                                where: {
                                    slug: tempSlug
                                }
                            });

                            if (!slugCheck) {
                                loop = 0;
                            } else {
                                tempSlug = `${newSlug}-${count}`;
                                count++;
                            }
                        } while (loop);

                        let typeId = await prisma.productType.findFirst({
                            where: {
                                title: 'Simple Product'
                            }
                        });

                        if (!(typeId && typeId?.id)) {
                            return service_error({
                                message: "Something went wrong. please try again!",
                                payload: resource
                            });
                        }

                        let getStatusIdForProduct = await prisma.status.findFirst({
                            where: {
                                title: 'Pending'
                                // title: 'Published'
                            }
                        });

                        if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
                            return service_error({
                                message: "Something went wrong. please try again!",
                                payload: resource
                            });
                        }

                        let getCatalogVisibilityIdForProduct = await prisma.productCatalogVisibility.findFirst({
                            where: {
                                title: 'visible'
                            }
                        });

                        if (!(getCatalogVisibilityIdForProduct && getCatalogVisibilityIdForProduct?.id)) {
                            return service_error({
                                message: "Something went wrong. please try again!",
                                payload: resource
                            });
                        }

                        let getStockStatusIdForProduct = await prisma.productStockStatus.findFirst({
                            where: {
                                title: 'Out of stock'
                            }
                        });

                        if (!(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)) {
                            return service_error({
                                message: "Something went wrong. please try again!",
                                payload: resource
                            });
                        }

                        res = await prisma.product.create({
                            data: {
                                name: itemName,
                                slug: tempSlug,
                                type_id: typeId?.id,
                                sku: `${articleCode}`,
                                itemCode: `${itemCode}`,
                                regular_price: mrp,
                                price: mrp,
                                status_id: getStatusIdForProduct?.id,
                                catalog_visibility_id: getCatalogVisibilityIdForProduct?.id,
                                stock_quantity: 0,
                                manage_stock: true,
                                stock_status_id: getStockStatusIdForProduct?.id,
                                date_created: new Date(),
                                date_modified: new Date(),
                                genesys_item_update_payload: `${payload?.resource}`
                            }
                        });

                        if (res && res?.id) {
                            // ############################################# temporary comment #################################
                            if (departmentCode != null && departmentCode != '') {
                                let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
                                    where: {
                                        group_code_genesys: departmentCode
                                    }
                                });

                                if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
                                    await prisma.product.update({
                                        where: {
                                            id: res.id
                                        },
                                        data: {
                                            categories: {
                                                connect: {
                                                    id: getProductIdByDapartmentCode?.id
                                                }
                                            },
                                            genesys_item_update_payload: `${payload?.resource}`
                                        }
                                    });
                                }
                            }
                            // ##########################################################################################

                            if (brandName != '') {
                                let getBrandId = await prisma.productAttribute.findFirst({
                                    where: {
                                        name: "BRAND"
                                    }
                                });

                                if (!(getBrandId && getBrandId?.id)) {
                                    return service_error({
                                        message: "Something went wrong. please try again!",
                                        payload: resource
                                    });
                                }

                                let checkBrandName = await prisma.productAttributeTerm.findFirst({
                                    where: {
                                        name: brandName ? brandName.trim() : "",
                                        product_attribute_id: getBrandId?.id
                                    }
                                });

                                if (checkBrandName && checkBrandName?.id) {
                                    await prisma.product.update({
                                        where: {
                                            id: res?.id
                                        },
                                        data: {
                                            attributes: {
                                                connect: {
                                                    id: getBrandId?.id
                                                }
                                            },
                                            genesys_item_update_payload: `${payload?.resource}`
                                        }
                                    });

                                    await prisma.productAttributeItem.create({
                                        data: {
                                            product_id: res?.id,
                                            attribute_id: getBrandId?.id,
                                            visible: false,
                                            variation: false
                                        }
                                    });

                                    await prisma.productToProductTerm.create({
                                        data: {
                                            attribute_id: getBrandId?.id,
                                            product_id: res?.id,
                                            term_id: checkBrandName?.id
                                        }
                                    });
                                } else {
                                    const termNewSlug = (brandName).trim()
                                        .toLowerCase()
                                        .replace(/[\W_]+/g, '-')
                                        .replace(/^-+|-+$/g, '');

                                    let loop = 1;
                                    let count = 1;
                                    let tempTermSlug = termNewSlug;

                                    do {
                                        const slugCheck = await prisma.productAttributeTerm.count({
                                            where: {
                                                slug: tempTermSlug
                                            }
                                        });

                                        if (!slugCheck) {
                                            loop = 0;
                                        } else {
                                            tempTermSlug = `${termNewSlug}-${count}`;
                                            count++;
                                        }
                                    } while (loop);

                                    let getStatusIdForTerm = await prisma.status.findFirst({
                                        where: {
                                            title: 'Published'
                                        }
                                    });

                                    let createProductAttributeTerm = await prisma.productAttributeTerm.create({
                                        data: {
                                            name: brandName,
                                            slug: tempTermSlug,
                                            product_attribute_id: getBrandId?.id,
                                            status_id: getStatusIdForTerm?.id
                                        }
                                    });

                                    if (createProductAttributeTerm && createProductAttributeTerm?.id) {
                                        await prisma.product.update({
                                            where: {
                                                id: res?.id
                                            },
                                            data: {
                                                attributes: {
                                                    connect: {
                                                        id: getBrandId?.id
                                                    }
                                                },
                                                genesys_item_update_payload: `${payload?.resource}`
                                            }
                                        });

                                        await prisma.productAttributeItem.create({
                                            data: {
                                                product_id: res?.id,
                                                attribute_id: getBrandId?.id,
                                                visible: false,
                                                variation: false
                                            }
                                        });

                                        await prisma.productToProductTerm.create({
                                            data: {
                                                attribute_id: getBrandId?.id,
                                                product_id: res?.id,
                                                term_id: createProductAttributeTerm?.id
                                            }
                                        });
                                    }

                                }
                            }

                            //################# article code connection.........
                            // let articleCodeCheck = await prisma.productArticlesGenesys.findFirst({
                            //     where: {
                            //         article_code: Number(articleCode)
                            //     }
                            // });

                            // if (articleCodeCheck && articleCodeCheck?.id) {
                            //     await prisma.productArticlesGenesys.update({
                            //         where: {
                            //             article_code: Number(articleCode)
                            //         },
                            //         data: {
                            //             article_name: itemName,
                            //             product_id: res?.id
                            //         }
                            //     });
                            // } else {
                            //     await prisma.productArticlesGenesys.create({
                            //         data: {
                            //             article_code: Number(articleCode),
                            //             article_name: itemName,
                            //             product_id: res?.id
                            //         }
                            //     });
                            // }
                            // ########################
                        }
                    }
                }

                const result = [];
                if (res && res?.id) {
                    result.push({
                        item_code: itemCode,
                        article_code: articleCode,
                        item_name: itemName,
                        mrp: mrp,
                        department_code: departmentCode,
                        brand_name: brandName,
                        pack_size: packsize
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again.", payload: resource })
                }
            } else if (eventName === "article.added") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                        payload: resource
                    });
                }

                const articleCode = resource?.article_code;
                const articleName = resource?.article_name;

                if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
                    return service_error({
                        message: `Invalid Input. Please provide numeric values for article code. ( article_code: ${articleCode} )`,
                        payload: resource
                    });
                }

                if (articleName == null || articleName == '') {
                    return service_error({
                        message: `Invalid Input. Please provide string values for article name. ( article_name: ${articleName} )`,
                        payload: resource
                    });
                }

                let articleCodeCheck = await prisma.productArticlesGenesys.count({
                    where: {
                        article_code: articleCode
                    }
                });

                let res = null;

                if (articleCodeCheck > 0) {
                    return service_error({ message: `Article is already exist! ( article_code: ${articleCode} )`, payload: resource });
                    // res = await prisma.productArticlesGenesys.update({
                    //     where: {
                    //         article_code: articleCode
                    //     },
                    //     data: {
                    //         article_name: articleName
                    //     }
                    // });
                } else {
                    res = await prisma.productArticlesGenesys.create({
                        data: {
                            article_name: articleName,
                            article_code: articleCode
                        }
                    });
                }

                const result = [];
                if (res && res?.id) {

                    // let checkProductArtileCode = await prisma.product.findFirst({
                    //     where: {
                    //         sku: `${articleCode}`
                    //     }
                    // });

                    // let checkProductVeriantArticleCode = await prisma.productVariation.findFirst({
                    //     where: {
                    //         sku: `${articleCode}`
                    //     }
                    // });

                    // if ((checkProductArtileCode && checkProductArtileCode?.id) || (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
                    //     if (checkProductArtileCode && checkProductArtileCode?.id) {
                    //         await prisma.productArticlesGenesys.update({
                    //             where: {
                    //                 article_code: articleCode
                    //             },
                    //             data: {
                    //                 product_id: checkProductArtileCode?.id
                    //             }
                    //         });

                    //     } else if (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id) {
                    //         await prisma.productArticlesGenesys.update({
                    //             where: {
                    //                 article_code: articleCode
                    //             },
                    //             data: {
                    //                 product_id: checkProductVeriantArticleCode?.product_id
                    //             }
                    //         });
                    //     }
                    // }

                    result.push({
                        article_code: res?.article_code,
                        article_name: res?.article_name,
                        last_modified_on: res?.date_modified
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again.", payload: resource })
                }
            } else if (eventName === "article.updated") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                        payload: resource
                    });
                }

                const articleCode = resource?.article_code;
                const articleName = resource?.article_name;

                if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
                    return service_error({
                        message: `Invalid Input. Please provide numeric value for article code. ( article_code: ${articleCode} )`,
                        payload: resource
                    });
                }

                if (articleName == null || articleName == '') {
                    return service_error({
                        message: `Invalid Input. Please provide string value for article name. ( article_name: ${articleName} )`,
                        payload: resource
                    });
                }

                let articleCodeCheck = await prisma.productArticlesGenesys.count({
                    where: {
                        article_code: articleCode
                    }
                });

                let res = null;

                if (articleCodeCheck > 0) {
                    res = await prisma.productArticlesGenesys.update({
                        where: {
                            article_code: articleCode
                        },
                        data: {
                            article_name: articleName
                        }
                    });
                } else {
                    return service_error({ message: `The article does not exist in our record! ( article_code: ${articleCode} )`, payload: resource });
                    // res = await prisma.productArticlesGenesys.create({
                    //     data: {
                    //         article_name: articleName,
                    //         article_code: articleCode
                    //     }
                    // });
                }

                const result = [];
                if (res && res?.id) {
                    if (!res?.product_id) {
                        // console.log('checking article code...................');

                        // let checkProductArtileCode = await prisma.product.findFirst({
                        //     where: {
                        //         sku: `${articleCode}`
                        //     }
                        // });

                        // let checkProductVeriantArticleCode = await prisma.productVariation.findFirst({
                        //     where: {
                        //         sku: `${articleCode}`
                        //     }
                        // });

                        // if ((checkProductArtileCode && checkProductArtileCode?.id) || (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
                        //     if (checkProductArtileCode && checkProductArtileCode?.id) {
                        //         await prisma.productArticlesGenesys.update({
                        //             where: {
                        //                 article_code: articleCode
                        //             },
                        //             data: {
                        //                 product_id: checkProductArtileCode?.id
                        //             }
                        //         });

                        //     } else if (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id) {
                        //         await prisma.productArticlesGenesys.update({
                        //             where: {
                        //                 article_code: articleCode
                        //             },
                        //             data: {
                        //                 product_id: checkProductVeriantArticleCode?.product_id
                        //             }
                        //         });
                        //     }
                        // }
                    }

                    result.push({
                        article_code: res?.article_code,
                        article_name: res?.article_name,
                        last_modified_on: res?.date_modified
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again.", payload: resource })
                }
            } else if (eventName === "inventorygroup.added") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                        payload: resource
                    });
                }

                const groupCode = resource?.group_code;
                const groupName = resource?.group_name ? `${resource?.group_name}`.replace(/\s+/g, ' ').trim() : "";
                const parentCode = resource?.parent_code;
                const level = resource?.level; // [Division / Section / Department]

                if (groupCode == null || groupCode == '' || isNaN(groupCode)) {
                    return service_error({
                        message: `Invalid Input. Please provide numeric value for group code. ( group_code: ${groupCode} )`,
                        payload: resource
                    });
                }

                if (groupName == null || groupName == '') {
                    return service_error({
                        message: `Invalid Input. Please provide string value for group name. ( group_name: ${groupName} )`,
                        payload: resource
                    });
                }

                if ((level == null || level == '')) {
                    return service_error({
                        message: `Invalid Input. Please provide valid string value for level. ( level: ${level} )`,
                        payload: resource
                    });
                }

                if ((level === "Section" || level === "Department") && (parentCode == null || parentCode == '' || isNaN(parentCode))) {
                    return service_error({
                        message: `Invalid Input. Please provide valid numeric value for parent code. ( parent_code: ${parentCode} )`,
                        payload: resource
                    });
                }

                let res = null;

                if (level === "Division") {
                    let groupCodeCheck = await prisma.productCategory.count({
                        where: {
                            group_code_genesys: groupCode
                        }
                    });

                    if (groupCodeCheck > 0) {
                        return service_error({ message: `Group Code is already exist! ( group_code: ${groupCode} )`, payload: resource });
                        // res = await prisma.productArticlesGenesys.update({
                        //     where: {
                        //         article_code: articleCode
                        //     },
                        //     data: {
                        //         article_name: articleName
                        //     }
                        // });
                    } else {
                        let checkGroupName = await prisma.productCategory.findFirst({
                            where: {
                                name: groupName
                            }
                        });

                        if (checkGroupName && checkGroupName?.id) {
                            res = await prisma.productCategory.update({
                                where: {
                                    id: checkGroupName?.id
                                },
                                data: {
                                    group_code_genesys: groupCode
                                }
                            })
                        } else {
                            const newSlug = (groupName).trim()
                                .toLowerCase()
                                .replace(/[\W_]+/g, '-')
                                .replace(/^-+|-+$/g, '');

                            let loop = 1;
                            let count = 1;
                            let tempSlug = newSlug;

                            do {
                                const slugCheck = await prisma.productCategory.count({
                                    where: {
                                        slug: tempSlug
                                    }
                                });

                                if (!slugCheck) {
                                    loop = 0;
                                } else {
                                    tempSlug = `${newSlug}-${count}`;
                                    count++;
                                }
                            } while (loop);

                            res = await prisma.productCategory.create({
                                data: {
                                    group_code_genesys: groupCode,
                                    name: groupName,
                                    slug: tempSlug
                                }
                            });
                        }
                    }
                } else if (level === "Section" || level === "Department") {
                    let groupCodeCheck = await prisma.productCategory.count({
                        where: {
                            group_code_genesys: groupCode
                        }
                    });

                    if (groupCodeCheck > 0) {
                        return service_error({ message: `Group Code is already exist! ( group_code: ${groupCode} )`, payload: resource });
                        // res = await prisma.productArticlesGenesys.update({
                        //     where: {
                        //         article_code: articleCode
                        //     },
                        //     data: {
                        //         article_name: articleName
                        //     }
                        // });
                    } else {
                        let checkParentCode = await prisma.productCategory.findFirst({
                            where: {
                                group_code_genesys: parentCode
                            }
                        });

                        if (!(checkParentCode && checkParentCode?.id)) {
                            return service_error({ message: `Parent Code doesn't exist! ( parent_code: ${parentCode} ) `, payload: resource });
                        }

                        let checkGroupName = await prisma.productCategory.findFirst({
                            where: {
                                name: groupName
                            }
                        });

                        if (checkGroupName && checkGroupName?.id) {
                            res = await prisma.productCategory.update({
                                where: {
                                    id: checkGroupName?.id
                                },
                                data: {
                                    group_code_genesys: groupCode,
                                }
                            })
                        } else {
                            const newSlug = (groupName).trim()
                                .toLowerCase()
                                .replace(/[\W_]+/g, '-')
                                .replace(/^-+|-+$/g, '');

                            let loop = 1;
                            let count = 1;
                            let tempSlug = newSlug;

                            do {
                                const slugCheck = await prisma.productCategory.count({
                                    where: {
                                        slug: tempSlug
                                    }
                                });

                                if (!slugCheck) {
                                    loop = 0;
                                } else {
                                    tempSlug = `${newSlug}-${count}`;
                                    count++;
                                }
                            } while (loop);

                            res = await prisma.productCategory.create({
                                data: {
                                    group_code_genesys: groupCode,
                                    name: groupName,
                                    slug: tempSlug,
                                    parent: checkParentCode?.id
                                }
                            });
                        }
                    }
                } else {
                    return service_error({
                        message: `Invalid Input. Please provide valid string value for level. ( level:  ${level} )`,
                        payload: resource
                    });
                }

                const result = [];
                if (res && res?.id) {
                    result.push({
                        group_code: res?.group_code_genesys,
                        group_name: res?.name,
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again.", payload: resource })
                }
            } else if (eventName === "inventorygroup.updated") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                        payload: resource
                    });
                }
                const groupCode = resource?.group_code;
                const groupName = resource?.group_name ? `${resource?.group_name}`.replace(/\s+/g, ' ').trim() : "";
                const parentCode = resource?.parent_code;
                const level = resource?.level; // [Division / Section / Department]

                if (groupCode == null || groupCode == '' || isNaN(groupCode)) {
                    return service_error({
                        message: `Invalid Input. Please provide numeric value for group code. ( group_code: ${groupCode} )`,
                        payload: resource
                    });
                }

                if (groupName == null || groupName == '') {
                    return service_error({
                        message: `Invalid Input. Please provide string value for group name. ( group_name: ${groupName} )`,
                        payload: resource
                    });
                }

                if ((level == null || level == '')) {
                    return service_error({
                        message: `Invalid Input. Please provide valid string value for level. ( level: ${level} )`,
                        payload: resource
                    });
                }

                if ((level === "Section" || level === "Department") && (parentCode == null || parentCode == '' || isNaN(parentCode))) {
                    return service_error({
                        message: `Invalid Input. Please provide valid numeric value for parent code. ( parent_code: ${parentCode} )`,
                        payload: resource
                    });
                }

                let res = null;

                if (level === "Division") {
                    let groupCodeCheck = await prisma.productCategory.count({
                        where: {
                            group_code_genesys: groupCode
                        }
                    });

                    if (groupCodeCheck > 0) {

                        const newSlug = (groupName).trim()
                            .toLowerCase()
                            .replace(/[\W_]+/g, '-')
                            .replace(/^-+|-+$/g, '');

                        let loop = 1;
                        let count = 1;
                        let tempSlug = newSlug;

                        do {
                            const slugCheck = await prisma.productCategory.count({
                                where: {
                                    slug: tempSlug
                                }
                            });

                            if (!slugCheck) {
                                loop = 0;
                            } else {
                                tempSlug = `${newSlug}-${count}`;
                                count++;
                            }
                        } while (loop);

                        res = await prisma.productCategory.update({
                            where: {
                                group_code_genesys: groupCode
                            },
                            data: {
                                name: groupName,
                                slug: tempSlug,
                                parent: null
                            }
                        });
                    } else {
                        return service_error({ message: `Group Code doesn't exist! ( group_code: ${groupCode} )`, payload: resource });
                        // let checkGroupName = await prisma.productCategory.findFirst({
                        //     where: {
                        //         name: groupName
                        //     }
                        // });

                        // if (checkGroupName && checkGroupName?.id) {
                        //     res = await prisma.productCategory.update({
                        //         where: {
                        //             id: checkGroupName?.id
                        //         },
                        //         data: {
                        //             group_code_genesys: groupCode
                        //         }
                        //     })
                        // } else {
                        //     const newSlug = (groupName).trim()
                        //         .toLowerCase()
                        //         .replace(/[\W_]+/g, '-')
                        //         .replace(/^-+|-+$/g, '');

                        //     let loop = 1;
                        //     let count = 1;
                        //     let tempSlug = newSlug;

                        //     do {
                        //         const slugCheck = await prisma.productCategory.count({
                        //             where: {
                        //                 slug: tempSlug
                        //             }
                        //         });

                        //         if (!slugCheck) {
                        //             loop = 0;
                        //         } else {
                        //             tempSlug = `${newSlug}-${count}`;
                        //             count++;
                        //         }
                        //     } while (loop);

                        //     res = await prisma.productCategory.create({
                        //         data: {
                        //             group_code_genesys: groupCode,
                        //             name: groupName,
                        //             slug: tempSlug
                        //         }
                        //     });
                        // }
                    }
                } else if (level === "Section" || level === "Department") {
                    let groupCodeCheck = await prisma.productCategory.findFirst({
                        where: {
                            group_code_genesys: groupCode
                        }
                    });

                    if (groupCodeCheck && groupCodeCheck?.id) {
                        let parentCodeCheck = await prisma.productCategory.findFirst({
                            where: {
                                group_code_genesys: parentCode
                            }
                        });

                        if (parentCodeCheck && parentCodeCheck?.id) {
                            const newSlug = (groupName).trim()
                                .toLowerCase()
                                .replace(/[\W_]+/g, '-')
                                .replace(/^-+|-+$/g, '');

                            let loop = 1;
                            let count = 1;
                            let tempSlug = newSlug;

                            do {
                                const slugCheck = await prisma.productCategory.count({
                                    where: {
                                        slug: tempSlug
                                    }
                                });

                                if (!slugCheck) {
                                    loop = 0;
                                } else {
                                    tempSlug = `${newSlug}-${count}`;
                                    count++;
                                }
                            } while (loop);

                            res = await prisma.productCategory.update({
                                where: {
                                    group_code_genesys: groupCode
                                },
                                data: {
                                    name: groupName,
                                    slug: tempSlug,
                                    parent: parentCodeCheck?.id
                                }
                            });
                        } else {
                            return service_error({ message: `Parent Code doesn't exist! ( parent_code: ${parentCode} )`, payload: resource });
                        }
                    } else {
                        return service_error({ message: `Group Code doesn't exist! ( group_code: ${groupCode} ) `, payload: resource });
                        // let checkParentCode = await prisma.productCategory.findFirst({
                        //     where: {
                        //         group_code_genesys: parentCode
                        //     }
                        // });

                        // if (!(checkParentCode && checkParentCode?.id)) {
                        //     return service_error({ message: "Parent Code doesn't exist!" });
                        // }

                        // let checkGroupName = await prisma.productCategory.findFirst({
                        //     where: {
                        //         name: groupName
                        //     }
                        // });

                        // if (checkGroupName && checkGroupName?.id) {
                        //     res = await prisma.productCategory.update({
                        //         where: {
                        //             id: checkGroupName?.id
                        //         },
                        //         data: {
                        //             group_code_genesys: groupCode,
                        //         }
                        //     })
                        // } else {
                        //     const newSlug = (groupName).trim()
                        //         .toLowerCase()
                        //         .replace(/[\W_]+/g, '-')
                        //         .replace(/^-+|-+$/g, '');

                        //     let loop = 1;
                        //     let count = 1;
                        //     let tempSlug = newSlug;

                        //     do {
                        //         const slugCheck = await prisma.productCategory.count({
                        //             where: {
                        //                 slug: tempSlug
                        //             }
                        //         });

                        //         if (!slugCheck) {
                        //             loop = 0;
                        //         } else {
                        //             tempSlug = `${newSlug}-${count}`;
                        //             count++;
                        //         }
                        //     } while (loop);

                        //     res = await prisma.productCategory.create({
                        //         data: {
                        //             group_code_genesys: groupCode,
                        //             name: groupName,
                        //             slug: tempSlug,
                        //             parent: parentCode
                        //         }
                        //     });
                        // }
                    }
                } else {
                    return service_error({
                        message: `Invalid Input. Please provide valid string value for level. ( level: ${level} ) `,
                        payload: resource
                    });
                }

                const result = [];
                if (res && res?.id) {
                    result.push({
                        group_code: res?.group_code_genesys,
                        group_name: res?.name
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again.", payload: resource })
                }
            } else {
                return service_error({ message: `Invalid event_name ( event_name: ${eventName} )` })
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async setProductStockService(payload: any) {
        try {

            const orgId = payload?.org_id;
            const ouCode = payload?.ou_code;
            const eventName = payload?.event_name;
            const version = payload?.version;
            const erp_version = payload?.erp_version;
            const eventTimestamp = payload?.event_timestamp;
            const refCode = payload?.refcode;
            const event_reference_name = payload?.event_reference_name;
            const request_id = payload?.request_id;

            if (eventName === "site.inventory.item.updated") {

                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : payload?.resource;

                const siteCode = resource.site_code;
                const itemCode = resource.icode;
                const stockQty = Number(resource.closing_stock_qty);
                const lastModifiedOn = resource.lastmodifiedon;

                if (isNaN(stockQty)) {
                    return service_error({
                        message: "Invalid Input. Please provide numeric values for stock quantity.",
                    });
                }

                const product = await prisma.product.findFirst({
                    where: {
                        itemCode: itemCode,
                    },
                });

                let updatedProduct: any = null;
                let updatedProductVariation: any = null;

                if (product) {
                    updatedProduct = await prisma.product.update({
                        where: {
                            id: product.id,
                        },
                        data: {
                            stock_quantity: stockQty,
                            stock_status_id: stockQty > 0 ? BigInt(1) : BigInt(2),
                            date_modified: new Date(lastModifiedOn),
                        },
                    });
                } else {
                    const productVariation = await prisma.productVariation.findFirst({
                        where: {
                            itemCode: itemCode,
                        },
                    });

                    if (productVariation) {
                        updatedProductVariation = await prisma.productVariation.update({
                            where: {
                                id: productVariation.id,
                            },
                            data: {
                                stock_quantity: stockQty,
                                stock_status_id: stockQty > 0 ? BigInt(1) : BigInt(2),
                                date_modified: new Date(lastModifiedOn),
                                date_modified_gmt: new Date(lastModifiedOn),
                            },
                        });
                    } else {
                        return service_error({
                            message: "Product with the given item code not found.",
                        });
                    }
                }

                const result = [];
                if (updatedProduct) {
                    result.push({
                        itemCode: updatedProduct.itemCode,
                        stock: updatedProduct.stock_quantity,
                        siteCode,
                        lastModifiedOn: updatedProduct.last_modified_on,
                    });
                }

                if (updatedProductVariation) {
                    result.push({
                        itemCode: updatedProductVariation.itemCode,
                        stock: updatedProductVariation.stock_quantity,
                        siteCode,
                        lastModifiedOn: updatedProductVariation.last_modified_on,
                    });
                }

                return service_success(result);
            } else if (eventName === "app.allocation.item.added") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                    });
                }

                const itemCode = resource?.icode;
                const articleCode = resource?.article_code;

                const itemName = resource?.item_name;
                const mrp = resource?.mrp ? resource.mrp : 0;
                const departmentCode = resource?.department_code;
                const brandName = resource?.description2;
                const packsize = resource?.category6_name;

                if (itemCode == null || itemCode == '') {
                    return service_error({
                        message: "Invalid Input. Please provide valid string value for item code.",
                    });
                }

                if (itemName == null || itemName == '') {
                    return service_error({
                        message: "Invalid Input. Please provide valid string value for item name.",
                    });
                }

                if (typeof mrp === "number") {
                    return service_error({
                        message: "Invalid Input. Please provide valid decimal value for mrp.",
                    });
                }

                if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
                    return service_error({
                        message: "Invalid Input. Please provide numeric value for article code.",
                    });
                }

                if (departmentCode == null || departmentCode == '' || isNaN(departmentCode)) {
                    return service_error({
                        message: "Invalid Input. Please provide numeric value for department code.",
                    });
                }

                let checkDepartmentCode = await prisma.productCategory.findFirst({
                    where: {
                        group_code_genesys: departmentCode
                    }
                });

                if (!(checkDepartmentCode && checkDepartmentCode?.id)) {
                    return service_error({
                        message: "Department code doesn't exist in our record!",
                    });
                }

                let res = null;

                let checkProductArtileCode = await prisma.product.findFirst({
                    where: {
                        sku: articleCode
                    }
                });

                // if (!(checkProductArtileCode && checkProductArtileCode?.id)) {
                //     return service_error({
                //         message: "Article code is already exist in our record. please provide another one!",
                //     });
                // }

                let checkProductVeriantArticleCode = await prisma.productVariation.findFirst({
                    where: {
                        sku: articleCode
                    }
                });

                // if (!(checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
                //     return service_error({
                //         message: "Item code is already exist in our record. please provide another one!",
                //     });
                // }


                if ((checkProductArtileCode && checkProductArtileCode?.id) || (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {

                } else {
                    // connect with article code 
                    if (packsize != '') {

                    } else {
                        const newSlug = (itemName).trim()
                            .toLowerCase()
                            .replace(/[\W_]+/g, '-')
                            .replace(/^-+|-+$/g, '');

                        let loop = 1;
                        let count = 1;
                        let tempSlug = newSlug;

                        do {
                            const slugCheck = await prisma.product.count({
                                where: {
                                    slug: tempSlug
                                }
                            });

                            if (!slugCheck) {
                                loop = 0;
                            } else {
                                tempSlug = `${newSlug}-${count}`;
                                count++;
                            }
                        } while (loop);

                        let typeId = await prisma.productType.findFirst({
                            where: {
                                title: 'Simple Product'
                            }
                        });

                        if (!(typeId && typeId?.id)) {
                            return service_error({
                                message: "Something went wrong. please try again!",
                            });
                        }

                        let getStatusIdForProduct = await prisma.status.findFirst({
                            where: {
                                title: 'Pending'
                            }
                        });

                        if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
                            return service_error({
                                message: "Something went wrong. please try again!",
                            });
                        }

                        res = await prisma.product.create({
                            data: {
                                name: itemName,
                                slug: tempSlug,
                                type_id: typeId?.id,
                                sku: articleCode,
                                itemCode: itemCode,
                                regular_price: mrp,
                                price: mrp,
                                status_id: getStatusIdForProduct?.id
                            }
                        });

                        if (res && res?.id) {
                            let getProductIdByDapartmentCode = await prisma.productCategory.findFirst({
                                where: {
                                    group_code_genesys: departmentCode
                                }
                            });

                            if (getProductIdByDapartmentCode && getProductIdByDapartmentCode?.id) {
                                await prisma.product.update({
                                    where: {
                                        id: res.id
                                    },
                                    data: {
                                        categories: {
                                            connect: {
                                                id: getProductIdByDapartmentCode?.id
                                            }
                                        }
                                    }
                                });
                            }

                            if (brandName != '') {
                                let getBrandId = await prisma.productAttribute.findFirst({
                                    where: {
                                        slug: "brand"
                                    }
                                });

                                if (!(getBrandId && getBrandId?.id)) {
                                    return service_error({
                                        message: "Something went wrong. please try again!",
                                    });
                                }

                                let checkBrandName = await prisma.productAttributeTerm.findFirst({
                                    where: {
                                        name: brandName ? brandName.team() : "",
                                        product_attribute_id: getBrandId?.id
                                    }
                                });

                                if (checkBrandName && checkBrandName?.id) {
                                    await prisma.product.update({
                                        where: {
                                            id: res?.id
                                        },
                                        data: {
                                            attributes: {
                                                connect: {
                                                    id: getBrandId?.id
                                                }
                                            }
                                        }
                                    });

                                    await prisma.productAttributeItem.create({
                                        data: {
                                            product_id: res?.id,
                                            attribute_id: getBrandId?.id,
                                            visible: false,
                                            variation: false
                                        }
                                    });

                                    await prisma.productToProductTerm.create({
                                        data: {
                                            attribute_id: getBrandId?.id,
                                            product_id: res?.id,
                                            term_id: checkBrandName?.id
                                        }
                                    });
                                } else {
                                    const termNewSlug = (brandName).trim()
                                        .toLowerCase()
                                        .replace(/[\W_]+/g, '-')
                                        .replace(/^-+|-+$/g, '');

                                    let loop = 1;
                                    let count = 1;
                                    let tempTermSlug = termNewSlug;

                                    do {
                                        const slugCheck = await prisma.productAttributeTerm.count({
                                            where: {
                                                slug: tempTermSlug
                                            }
                                        });

                                        if (!slugCheck) {
                                            loop = 0;
                                        } else {
                                            tempTermSlug = `${termNewSlug}-${count}`;
                                            count++;
                                        }
                                    } while (loop);

                                    let getStatusIdForTerm = await prisma.status.findFirst({
                                        where: {
                                            title: 'Published'
                                        }
                                    });

                                    let createProductAttributeTerm = await prisma.productAttributeTerm.create({
                                        data: {
                                            name: brandName,
                                            slug: tempTermSlug,
                                            product_attribute_id: getBrandId?.id,
                                            status_id: getStatusIdForTerm?.id
                                        }
                                    })
                                }
                            }
                        }

                    }

                }

                // let checkProductICode = await prisma.product.findFirst({
                //     where: {
                //         itemCode: itemCode
                //     }
                // });

                // if (!(checkProductICode && checkProductICode?.id)) {
                //     return service_error({
                //         message: "Item code is already exist in our record. please provide another one!",
                //     });
                // }

                // let checkProductVeriantICode = await prisma.productVariation.findFirst({
                //     where: {
                //         itemCode: itemCode
                //     }
                // });

                // if (!(checkProductVeriantICode && checkProductVeriantICode?.id)) {
                //     return service_error({
                //         message: "Item code is already exist in our record. please provide another one!",
                //     });
                // }

                // let checkArticleCode = await prisma.productArticlesGenesys.findFirst({
                //     where: {
                //         article_code: articleCode
                //     }
                // });

                // if (!(checkArticleCode && checkArticleCode?.id)) {
                //     return service_error({
                //         message: "Article code doesn't exist in our record!",
                //     });
                // }

                // let checkProductName = await prisma.product.findFirst({
                //     where: {
                //         name: itemName
                //     }
                // });

                // let res = null;
                // if (checkProductName && checkProductName?.id) {

                // } else {

                // }

                const result = [];
                if (res && res?.id) {
                    result.push({
                        item_name: res?.name,
                        mrp: res?.regular_price
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again." })
                }
            }
            else {
                return service_error({ message: "Invalid event_name" })
            }

        } catch (error) {
            return service_error(error);
        }
    }

    async setProductArticlesService(payload: any) {
        try {
            const eventName = payload?.event_name;

            if (eventName === "article.added") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                    });
                }

                const articleCode = resource?.article_code;
                const articleName = resource?.article_name;

                if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
                    return service_error({
                        message: "Invalid Input. Please provide numeric values for article code.",
                    });
                }

                if (articleName == null || articleName == '') {
                    return service_error({
                        message: "Invalid Input. Please provide string values for article name.",
                    });
                }

                let articleCodeCheck = await prisma.productArticlesGenesys.count({
                    where: {
                        article_code: articleCode
                    }
                });

                let res = null;

                if (articleCodeCheck > 0) {
                    return service_error({ message: "Article is already exist!" });
                    // res = await prisma.productArticlesGenesys.update({
                    //     where: {
                    //         article_code: articleCode
                    //     },
                    //     data: {
                    //         article_name: articleName
                    //     }
                    // });
                } else {
                    res = await prisma.productArticlesGenesys.create({
                        data: {
                            article_name: articleName,
                            article_code: articleCode
                        }
                    });
                }

                const result = [];
                if (res && res?.id) {
                    result.push({
                        article_code: res?.article_code,
                        article_name: res?.article_name,
                        last_modified_on: res?.date_modified
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again." })
                }
            }
            else if (eventName === "article.updated") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                    });
                }

                const articleCode = resource?.article_code;
                const articleName = resource?.article_name;

                if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
                    return service_error({
                        message: "Invalid Input. Please provide numeric value for article code.",
                    });
                }

                if (articleName == null || articleName == '') {
                    return service_error({
                        message: "Invalid Input. Please provide string value for article name.",
                    });
                }

                let articleCodeCheck = await prisma.productArticlesGenesys.count({
                    where: {
                        article_code: articleCode
                    }
                });

                let res = null;

                if (articleCodeCheck > 0) {
                    res = await prisma.productArticlesGenesys.update({
                        where: {
                            article_code: articleCode
                        },
                        data: {
                            article_name: articleName
                        }
                    });
                } else {
                    return service_error({ message: "The article does not exist in our record!" });
                    // res = await prisma.productArticlesGenesys.create({
                    //     data: {
                    //         article_name: articleName,
                    //         article_code: articleCode
                    //     }
                    // });
                }

                const result = [];
                if (res && res?.id) {
                    result.push({
                        article_code: res?.article_code,
                        article_name: res?.article_name,
                        last_modified_on: res?.date_modified
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again." })
                }
            } else {
                return service_error({ message: "Invalid event_name" })
            }

        } catch (error) {
            return service_error(error);
        }
    }


    async setProductInventoryGroupService(payload: any) {
        try {
            const eventName = payload?.event_name;

            if (eventName === "inventorygroup.added") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                    });
                }

                const groupCode = resource?.group_code;
                const groupName = resource?.group_name;
                const parentCode = resource?.parent_code;
                const level = resource?.level; // [Division / Section / Department]

                if (groupCode == null || groupCode == '' || isNaN(groupCode)) {
                    return service_error({
                        message: "Invalid Input. Please provide numeric value for group code.",
                    });
                }

                if (groupName == null || groupName == '') {
                    return service_error({
                        message: "Invalid Input. Please provide string value for group name.",
                    });
                }

                if (level == null || level == '' || level !== 'Division' || level !== 'Section' || level !== 'Department') {
                    return service_error({
                        message: "Invalid Input. Please provide valid string value for level.",
                    });
                }

                if ((level === "Section" || level === "Department") && (parentCode == null || parentCode == '' || isNaN(parentCode))) {
                    return service_error({
                        message: "Invalid Input. Please provide valid numeric value for parent code.",
                    });
                }

                let res = null;

                if (level === "Division") {
                    let groupCodeCheck = await prisma.productCategory.count({
                        where: {
                            group_code_genesys: groupCode
                        }
                    });

                    if (groupCodeCheck > 0) {
                        return service_error({ message: "Group Code is already exist!" });
                        // res = await prisma.productArticlesGenesys.update({
                        //     where: {
                        //         article_code: articleCode
                        //     },
                        //     data: {
                        //         article_name: articleName
                        //     }
                        // });
                    } else {
                        // let checkGroupName = await prisma.productCategory.findFirst({
                        //     where: {
                        //         name: groupName
                        //     }
                        // });

                        // if (checkGroupName && checkGroupName?.id) {
                        //     res = await prisma.productCategory.update({
                        //         where: {
                        //             id: checkGroupName?.id
                        //         },
                        //         data: {
                        //             group_code_genesys: groupCode
                        //         }
                        //     })
                        // } else {
                        const newSlug = (groupName).trim()
                            .toLowerCase()
                            .replace(/[\W_]+/g, '-')
                            .replace(/^-+|-+$/g, '');

                        let loop = 1;
                        let count = 1;
                        let tempSlug = newSlug;

                        do {
                            const slugCheck = await prisma.productCategory.count({
                                where: {
                                    slug: tempSlug
                                }
                            });

                            if (!slugCheck) {
                                loop = 0;
                            } else {
                                tempSlug = `${newSlug}-${count}`;
                                count++;
                            }
                        } while (loop);

                        res = await prisma.productCategory.create({
                            data: {
                                group_code_genesys: groupCode,
                                name: groupName,
                                slug: tempSlug
                            }
                        });
                        // }
                    }
                }

                if (level === "Section" || level === "Department") {
                    let groupCodeCheck = await prisma.productCategory.count({
                        where: {
                            group_code_genesys: groupCode
                        }
                    });

                    if (groupCodeCheck > 0) {
                        return service_error({ message: "Group Code is already exist!" });
                        // res = await prisma.productArticlesGenesys.update({
                        //     where: {
                        //         article_code: articleCode
                        //     },
                        //     data: {
                        //         article_name: articleName
                        //     }
                        // });
                    } else {
                        let checkParentCode = await prisma.productCategory.findFirst({
                            where: {
                                group_code_genesys: parentCode
                            }
                        });

                        if (!(checkParentCode && checkParentCode?.id)) {
                            return service_error({ message: "Parent Code doesn't exist!" });
                        }

                        // let checkGroupName = await prisma.productCategory.findFirst({
                        //     where: {
                        //         name: groupName
                        //     }
                        // });

                        // if (checkGroupName && checkGroupName?.id) {
                        //     res = await prisma.productCategory.update({
                        //         where: {
                        //             id: checkGroupName?.id
                        //         },
                        //         data: {
                        //             group_code_genesys: groupCode,
                        //         }
                        //     })
                        // } else {
                        const newSlug = (groupName).trim()
                            .toLowerCase()
                            .replace(/[\W_]+/g, '-')
                            .replace(/^-+|-+$/g, '');

                        let loop = 1;
                        let count = 1;
                        let tempSlug = newSlug;

                        do {
                            const slugCheck = await prisma.productCategory.count({
                                where: {
                                    slug: tempSlug
                                }
                            });

                            if (!slugCheck) {
                                loop = 0;
                            } else {
                                tempSlug = `${newSlug}-${count}`;
                                count++;
                            }
                        } while (loop);

                        res = await prisma.productCategory.create({
                            data: {
                                group_code_genesys: groupCode,
                                name: groupName,
                                slug: tempSlug,
                                parent: parentCode
                            }
                        });
                        // }
                    }
                }

                const result = [];
                if (res && res?.id) {
                    result.push({
                        group_code: res?.group_code_genesys,
                        group_name: res?.name,
                        parent_code: res?.parent
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again." })
                }
            } else if (eventName === "inventorygroup.updated") {
                const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : "";

                if (resource === "") {
                    return service_error({
                        message: "Invalid resource!",
                    });
                }

                const groupCode = resource?.group_code;
                const groupName = resource?.group_name;
                const parentCode = resource?.parent_code;
                const level = resource?.level; // [Division / Section / Department]

                if (groupCode == null || groupCode == '' || isNaN(groupCode)) {
                    return service_error({
                        message: "Invalid Input. Please provide numeric value for group code.",
                    });
                }

                if (groupName == null || groupName == '') {
                    return service_error({
                        message: "Invalid Input. Please provide string value for group name.",
                    });
                }

                if (level == null || level == '' || level !== 'Division' || level !== 'Section' || level !== 'Department') {
                    return service_error({
                        message: "Invalid Input. Please provide valid string value for level.",
                    });
                }

                if ((level === "Section" || level === "Department") && (parentCode == null || parentCode == '' || isNaN(parentCode))) {
                    return service_error({
                        message: "Invalid Input. Please provide valid numeric value for parent code.",
                    });
                }

                let res = null;

                if (level === "Division") {
                    let groupCodeCheck = await prisma.productCategory.count({
                        where: {
                            group_code_genesys: groupCode
                        }
                    });

                    if (groupCodeCheck > 0) {
                        res = await prisma.productCategory.update({
                            where: {
                                group_code_genesys: groupCode
                            },
                            data: {
                                name: groupName
                            }
                        });
                    } else {
                        return service_error({ message: "Group Code doesn't exist!" });
                        // let checkGroupName = await prisma.productCategory.findFirst({
                        //     where: {
                        //         name: groupName
                        //     }
                        // });

                        // if (checkGroupName && checkGroupName?.id) {
                        //     res = await prisma.productCategory.update({
                        //         where: {
                        //             id: checkGroupName?.id
                        //         },
                        //         data: {
                        //             group_code_genesys: groupCode
                        //         }
                        //     })
                        // } else {
                        //     const newSlug = (groupName).trim()
                        //         .toLowerCase()
                        //         .replace(/[\W_]+/g, '-')
                        //         .replace(/^-+|-+$/g, '');

                        //     let loop = 1;
                        //     let count = 1;
                        //     let tempSlug = newSlug;

                        //     do {
                        //         const slugCheck = await prisma.productCategory.count({
                        //             where: {
                        //                 slug: tempSlug
                        //             }
                        //         });

                        //         if (!slugCheck) {
                        //             loop = 0;
                        //         } else {
                        //             tempSlug = `${newSlug}-${count}`;
                        //             count++;
                        //         }
                        //     } while (loop);

                        //     res = await prisma.productCategory.create({
                        //         data: {
                        //             group_code_genesys: groupCode,
                        //             name: groupName,
                        //             slug: tempSlug
                        //         }
                        //     });
                        // }
                    }
                }

                if (level === "Section" || level === "Department") {
                    let groupCodeCheck = await prisma.productCategory.count({
                        where: {
                            group_code_genesys: groupCode
                        }
                    });

                    if (groupCodeCheck > 0) {
                        res = await prisma.productCategory.update({
                            where: {
                                group_code_genesys: groupCode
                            },
                            data: {
                                name: groupName,
                                parent: parentCode
                            }
                        });
                    } else {
                        return service_error({ message: "Group Code doesn't exist!" });
                        // let checkParentCode = await prisma.productCategory.findFirst({
                        //     where: {
                        //         group_code_genesys: parentCode
                        //     }
                        // });

                        // if (!(checkParentCode && checkParentCode?.id)) {
                        //     return service_error({ message: "Parent Code doesn't exist!" });
                        // }

                        // let checkGroupName = await prisma.productCategory.findFirst({
                        //     where: {
                        //         name: groupName
                        //     }
                        // });

                        // if (checkGroupName && checkGroupName?.id) {
                        //     res = await prisma.productCategory.update({
                        //         where: {
                        //             id: checkGroupName?.id
                        //         },
                        //         data: {
                        //             group_code_genesys: groupCode,
                        //         }
                        //     })
                        // } else {
                        //     const newSlug = (groupName).trim()
                        //         .toLowerCase()
                        //         .replace(/[\W_]+/g, '-')
                        //         .replace(/^-+|-+$/g, '');

                        //     let loop = 1;
                        //     let count = 1;
                        //     let tempSlug = newSlug;

                        //     do {
                        //         const slugCheck = await prisma.productCategory.count({
                        //             where: {
                        //                 slug: tempSlug
                        //             }
                        //         });

                        //         if (!slugCheck) {
                        //             loop = 0;
                        //         } else {
                        //             tempSlug = `${newSlug}-${count}`;
                        //             count++;
                        //         }
                        //     } while (loop);

                        //     res = await prisma.productCategory.create({
                        //         data: {
                        //             group_code_genesys: groupCode,
                        //             name: groupName,
                        //             slug: tempSlug,
                        //             parent: parentCode
                        //         }
                        //     });
                        // }
                    }
                }

                const result = [];
                if (res && res?.id) {
                    result.push({
                        group_code: res?.group_code_genesys,
                        group_name: res?.name,
                        parent_code: res?.parent
                    });

                    return service_success(result);
                } else {
                    return service_error({ message: "Something went wrong! Please try again." })
                }
            } else {
                return service_error({ message: "Invalid event_name" })
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async calculateRelevance(product: any, queryTerms: any) {
        let score = 0;

        console.log('pl: ', queryTerms);

        // Check if any of the query terms match the product's name or description
        queryTerms.forEach((term: any) => {
            if (product?.searchterm && product.searchterm.toLowerCase().includes(term)) score += 1;
            // if (product.description.toLowerCase().includes(term?.searchterm)) score += 1;
        });
        console.log('seccccc: ', score);

        return score;
    }

    async resetProductRankService() {
        let categories = await prisma.productCategory.findMany({
            orderBy: {
                id: "asc"
            },
            where: {
                parent: null
            },
            select: {
                id: true,
                rank: true,
                sub_categories: {
                    orderBy: {
                        id: "asc"
                    },
                    select: {
                        id: true,
                        rank: true,
                        sub_categories: {
                            orderBy: {
                                id: "asc"
                            },
                            select: {
                                id: true,
                                rank: true,
                                sub_categories: {
                                    orderBy: {
                                        id: "asc"
                                    },
                                    select: {
                                        id: true,
                                        rank: true,
                                        sub_categories: {
                                            orderBy: {
                                                id: "asc"
                                            },
                                            select: {
                                                id: true,
                                                rank: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        // const updates = this.updateRanksRecursively(res);
        const updates = await this.updateRanksRecursively(categories);

        if (updates && updates?.length) {
            return true;
        } else {
            return false;
        }
    }

    async updateRanksRecursively(categories: any) {
        const updates = [];

        // Sort by id or any other criteria
        // categories.sort((a, b) => a.id - b.id);

        for (let i = 0; i < categories.length; i++) {
            const category = categories[i];
            const newRank = i + 1;

            // Prepare the update
            updates.push(
                await prisma.productCategory.update({
                    where: { id: category.id },
                    data: { rank: newRank }
                })
            );

            // Handle children recursively
            if (category.sub_categories && category.sub_categories.length > 0) {
                const subUpdates = await this.updateRanksRecursively(category.sub_categories);
                updates.push(...subUpdates);
            }
        }

        return updates;
    }

    // async updateRanksRecursively(categories, parentPath = []) {
    //     const updates = [];

    //     categories
    //         // .sort((a: { id: number; }, b: { id: number; }) => a.id - b.id)
    //         .forEach((category: { id: any; sub_categories: string | any[]; }, index: number) => {
    //             const newRank = index + 1;

    //             updates.push(
    //                 prisma.productCategory.update({
    //                     where: { id: category.id },
    //                     data: { rank: newRank }
    //                 })
    //             );

    //             if (category.sub_categories?.length) {
    //                 updates.push(...this.updateRanksRecursively(category.sub_categories, [...parentPath, category.id]));
    //             }
    //         });

    //     return updates;
    // }

    async imageRankUpdate(productId: number) {

        const images = await prisma.productImage.findMany({
            where: {
                product_id: BigInt(productId),
                deleted_at: false,
            },
            orderBy: {
                id: 'asc',
            },
        });

        if (!images || images.length === 0) {
            return { message: "No images found for this product.", data: null };
        }

        const mainImage = images.find(img => img.main_image);

        if (!mainImage) {
            return {
                message: "Product does not have main_image set. No changes made.",
                data: null,
            };
        }

        const rank1Images = images.filter(img => img.display_rank === 1);
        if (rank1Images.length < 2) {
            return {
                message: "Only one image has display_rank = 1. No changes made.",
                data: null,
            };
        }

        let currentRank = 1;
        await prisma.productImage.update({
            where: { id: mainImage.id },
            data: { display_rank: currentRank },
        });

        currentRank++;
        for (const img of images) {
            if (img.id !== mainImage.id) {
                await prisma.productImage.update({
                    where: { id: img.id },
                    data: { display_rank: currentRank++ },
                });
            }
        }
        return {
            message: "Image rank updated successfully with main image set to rank 1.",
            data: true,
        };
    }

    // async createSubcategoryBrandService(category_id: number, brand_term_id: number, rank: number) {
    //     try {
    //         const exists = await prisma.categoryBrandRanking.findFirst({
    //             where: {
    //                 category_id,
    //                 brand_term_id
    //             }
    //         })
    //         if (exists) {
    //             return service_error("This brand is already assigned to the subcategory")
    //         }
    //         const subcategoryBrand = await prisma.categoryBrandRanking.create({
    //             data: {
    //                 category_id,
    //                 brand_term_id,
    //                 rank,
    //             },
    //         });
    //         return service_success(subcategoryBrand);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }
    async createSubcategoryBrandService(category_id: number, brands: { brand_term_id: number, rank: number }[]) {
        try {
            const existing = await prisma.categoryBrandRanking.findMany({
                where: {
                    category_id,
                    brand_term_id: {
                        in: brands.map(b => b.brand_term_id)
                    }
                },
                select: {
                    brand_term_id: true
                }
            })
            const existingIds = new Set(existing.map(e => e.brand_term_id))

            const newBrands = brands.filter(
                b => !existingIds.has(BigInt(b.brand_term_id))
            );

            if (newBrands.length === 0) {
                return service_error("All brands are already assigned to this subcategory");
            }
            const createdBrands = await Promise.all(
                newBrands.map(b =>
                    prisma.categoryBrandRanking.create({
                        data: {
                            category_id,
                            brand_term_id: b.brand_term_id,
                            rank: b.rank,
                        },
                    })
                )
            );
            return service_success(createdBrands);
        } catch (error) {
            return service_error(error);
        }
    }

    async getBrandsWithProductsByCategory(categoryId: number) {
        try {
            if (categoryId) {
                const category = await prisma.productCategory.findUnique({
                    where: { id: categoryId },
                    select: { id: true, name: true }
                });

                //console.log('category name is ------>>>>>>', category)
                const brandRankings = await prisma.categoryBrandRanking.findMany({
                    where: { category_id: categoryId },
                    orderBy: { rank: "asc" },
                    include: {
                        brand: { select: { id: true, name: true } }
                    }
                });
                //   const brandProducts = await prisma.product.findMany({
                //     where: {
                //       productTerms: {
                //         some: { term_id: 33 }
                //       }
                //     },
                //     select: {
                //       id: true,
                //       name: true,
                //       categories: {
                //         select: { id: true, name: true }
                //       }
                //     }
                //   });
                //console.log("All products for brand 33 with their categories:", brandProducts);

                // console.log('brandRanking is ------>>>>>>>', brandRankings)
                const result = await Promise.all(
                    brandRankings.map(async (ranking) => {
                        const products = await prisma.product.findMany({
                            where: {
                                deleted_at: false,
                                status_id: 1,
                                //   categories: {
                                //     some: { id: categoryId } 
                                //   },
                                productTerms: {
                                    some: {
                                        term_id: ranking.brand_term_id
                                    }
                                }
                            },
                            select: {
                                id: true,
                                name: true,
                                price: true
                            }
                        });
                        //console.log('products are ----->>>>>>',products)
                        return {
                            brand_term_id: ranking?.brand_term_id,
                            brand_name: ranking?.brand?.name || "",
                            rank: ranking?.rank,
                            products
                        };
                    })
                );
                //console.log('results is ----->>>>>>',result)
                return service_success({
                    category_id: category.id,
                    category_name: category?.name || "",
                    brands: result
                });
            } else {
                service_error("Category not found.");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async BrandRankings(categoryId: number) {
        try {
            const category = await prisma.productCategory.findUnique({
                where: { id: categoryId },
                select: { id: true, name: true }
            });

            //console.log('category name is ------>>>>>>', category)
            const brandRankings = await prisma.categoryBrandRanking.findMany({
                where: { category_id: categoryId },
                orderBy: { rank: "asc" },
                include: {
                    brand: { select: { id: true, name: true } }
                }
            });

            const brandRankingsOnce = await prisma.categoryBrandRanking.findMany({
                where: {
                    category_id: categoryId
                },
                orderBy: { rank: 'asc' },
                include: {
                    brand: { select: { id: true, name: true } }
                }
            })
            console.log('brandRankingOnce is-------->>>>>>>>>', brandRankingsOnce)

            //console.log('brandRankings are ------->>>>>>', brandRankings)
            const result = await Promise.all(
                brandRankings.map(async (ranking) => {
                    // const products = await prisma.product.findMany({
                    //     where: {
                    //         deleted_at: false,
                    //         status_id: 1,
                    //         categories: {
                    //             some: { id: categoryId }
                    //         },
                    //         productTerms: {
                    //             some: {
                    //                 term_id: ranking.brand_term_id
                    //             }
                    //         }
                    //     },
                    //     select: {
                    //         id: true,
                    //         name: true,
                    //         price: true
                    //     }
                    // });
                    //console.log('products length ----->>>>>>', products.length)
                    //console.log('products are ----->>>>>>', products)
                    return {
                        brand_id: ranking.id,
                        brand_term_id: ranking.brand_term_id,
                        brand_name: ranking.brand.name,
                        rank: ranking.rank,
                        //products
                    };
                })
            );
            //console.log('results is ----->>>>>>',result)
            return service_success({
                category_id: category.id,
                category_name: category.name,
                brands: result
            });
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteSubcategoryBrandService(id: number) {
        try {

            const exists = await prisma.categoryBrandRanking.findUnique({
                where: { id: BigInt(id) },
            });
            if (!exists) {
                return service_error("Record not found");
            }
            const deleted = await prisma.categoryBrandRanking.delete({
                where: { id: BigInt(id) },
            });

            return service_success(deleted);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateSubcategoryBrandService(
        id: number,
        category_id: number,
        brand_term_id: number,
        newRank: number
    ) {
        try {
            // Get all brands for this category ordered by rank
            const existingRanks = await prisma.categoryBrandRanking.findMany({
                where: { category_id: BigInt(category_id) },
                orderBy: { rank: "asc" }
            });
            //console.log('existingRanks are ----<<<<<>>>>>>>>',existingRanks)
            if (!existingRanks.length) {
                return service_error("No brands found for this category");
            }

            // Find the item to update
            const currentItem = existingRanks.find(item => item.id === BigInt(id));
            if (!currentItem) {
                return service_error("Brand ranking not found");
            }

            const currentRank = currentItem.rank;

            // If rank is unchanged, just return the current state
            if (currentRank === newRank) {
                return service_success(currentItem);
            }

            // Start a transaction to update ranks properly
            const result = await prisma.$transaction(async (tx) => {
                // Case 1: Moving UP (e.g. 3 → 1)
                if (newRank < currentRank) {
                    await tx.categoryBrandRanking.updateMany({
                        where: {
                            category_id: BigInt(category_id),
                            rank: {
                                gte: newRank,
                                lt: currentRank,
                            },
                        },
                        data: {
                            rank: { increment: 1 }, // shift down
                        },
                    });
                }
                // Case 2: Moving DOWN (e.g. 1 → 3)
                else if (newRank > currentRank) {
                    await tx.categoryBrandRanking.updateMany({
                        where: {
                            category_id: BigInt(category_id),
                            rank: {
                                gt: currentRank,
                                lte: newRank,
                            },
                        },
                        data: {
                            rank: { decrement: 1 }, // shift up
                        },
                    });
                }

                // Update the selected item with the new rank
                const updatedItem = await tx.categoryBrandRanking.update({
                    where: { id: BigInt(id) },
                    data: {
                        rank: newRank,
                        category_id: BigInt(category_id),
                        brand_term_id: BigInt(brand_term_id),
                    },
                });

                return updatedItem;
            });
            if (result) {
                await indexCategoryBrandRanking();
            }
            //console.log('results is ------->>>>', result)
            return service_success(result);
        } catch (error: any) {
            return service_error(error?.message || error);
        }
    }


    async getProductFeedsService() {
        try {
            function getFinalSalePrice(salePrice: any, discountAmt: any) {
                const s = Number(salePrice);
                const d = Number(discountAmt);

                const validSale = s > 0 ? s : null;
                const validDiscount = d > 0 ? d : null;

                if (validSale && validDiscount) {
                    return Math.min(validSale, validDiscount);
                }

                if (validSale) return validSale;
                if (validDiscount) return validDiscount;

                return null;
            }

            const products = await prisma.product.findMany({
                where: {
                    deleted_at: false,
                    status_id: 1,
                    itemCode: { not: null }
                },
                orderBy: { date_created: 'asc' },
                select: {
                    id: true,
                    itemCode: true,
                    name: true,
                    slug: true,
                    price: true,
                    sale_price: true,
                    discount_amount: true,
                    description: true,
                    short_description: true,
                    stock_status_id: true,
                    images: true,
                    productTerms: {
                        select: {
                            attribute_id: true,
                            term: {
                                select: {
                                    name: true,
                                }
                            }
                        }
                    }
                }
            });

            const variations = await prisma.productVariation.findMany({
                where: {
                    deleted_at: false,
                    product: { status_id: 1 },
                    itemCode: { not: null }
                },
                orderBy: { date_created: 'asc' },
                select: {
                    id: true,
                    itemCode: true,
                    price: true,
                    sale_price: true,
                    discount_amount: true,
                    stock_status_id: true,
                    product: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            images: true,
                            description: true,
                            short_description: true,
                            productTerms: {
                                select: {
                                    attribute_id: true,
                                    term: {
                                        select: {
                                            name: true,
                                        }
                                    }
                                }
                            }
                        }
                    },
                    productVariationTerms: {
                        select: {
                            term: { select: { name: true } }
                        }
                    }
                }
            });

            const root = create({ version: '1.0', encoding: 'UTF-8' })
                .ele('rss', { version: '2.0', 'xmlns:g': 'http://base.google.com/ns/1.0' })
                .ele('channel');

            root.ele('title').txt('Pink Paws Store');
            root.ele('link').txt('https://www.pinkpaws.co.in');
            root.ele('description').txt('Product feed for Pink Paws');

            for (const product of products) {
                let brand_name = "generic";

                // Get brand from attributes
                const brandAttr = product.productTerms.find(a => a.attribute_id === BigInt(1));
                if (brandAttr?.attribute_id) {
                    brand_name = brandAttr?.term.name;
                }

                // Product image
                const validImages = product.images.filter((img: any) => img.src && img.src.trim() !== '');
                const firstImage = validImages.length > 0
                    ? `https://www.pinkpaws.co.in/rest/uploads/products/${product.id}/${validImages[0].src}`
                    : "";

                // Clean description
                const cleanDescription = convert(product.short_description || "", {
                    wordwrap: false,
                    selectors: [
                        { selector: "a", options: { ignoreHref: true } },
                        { selector: "img", format: "skip" }
                    ]
                });

                const stock_status = product.stock_status_id === BigInt(1) ? "in stock" : "out of stock";

                const item = root.ele('item');
                item.ele('g:id').txt(product.itemCode);
                item.ele('g:title').txt(product.name);
                item.ele('g:description').dat(cleanDescription || '');
                item.ele('g:link').txt(`https://www.pinkpaws.co.in/product/${product.slug}`);
                item.ele('g:image_link').txt(firstImage);
                item.ele('g:availability').txt(stock_status);
                item.ele('g:price').txt(`${Number(product.price).toFixed(2)} INR`);
                const finalSale = getFinalSalePrice(product.sale_price, product.discount_amount);
                if (finalSale !== null) {
                    item.ele("g:sale_price").txt(`${finalSale.toFixed(2)} INR`);
                }
                item.ele('g:brand').txt(brand_name);
                item.ele('g:condition').txt('new');
            }

            for (const v of variations) {
                const p = v.product;

                // Brand
                let brand_name = "generic";
                const brandAttr = p.productTerms.find(a => a.attribute_id === BigInt(1));
                if (brandAttr?.attribute_id) {
                    brand_name = brandAttr?.term.name;
                }

                const variationLabels = v.productVariationTerms.map(t => t.term.name);
                const variationName = variationLabels.length
                    ? `${p.name} - ${variationLabels.join(" ")}`
                    : p.name;

                const validImages = p.images.filter((img: any) => img.src && img.src.trim() !== '');
                const firstImage = validImages.length > 0
                    ? `https://www.pinkpaws.co.in/rest/uploads/products/${p.id}/${validImages[0].src}`
                    : "";

                // Clean description
                const cleanDescription = convert(p.short_description || "", {
                    wordwrap: false,
                    selectors: [
                        { selector: "a", options: { ignoreHref: true } },
                        { selector: "img", format: "skip" }
                    ]
                });

                const stock_status = v.stock_status_id === BigInt(1) ? "in stock" : "out of stock";
                // ----------- ADDING VARIATION XML -----------
                const item = root.ele("item");
                item.ele("g:id").txt(v.itemCode);
                item.ele("g:title").txt(variationName);
                item.ele("g:description").dat(cleanDescription || "");
                item.ele("g:link").txt(`https://www.pinkpaws.co.in/product/${p.slug}`);
                item.ele("g:image_link").txt(firstImage);
                item.ele("g:availability").txt(stock_status);

                item.ele("g:price").txt(`${Number(v.price).toFixed(2)} INR`);

                const finalSale = getFinalSalePrice(v.sale_price, v.discount_amount);
                if (finalSale !== null) {
                    item.ele("g:sale_price").txt(`${finalSale.toFixed(2)} INR`);
                }
                item.ele("g:brand").txt(brand_name);
                item.ele("g:condition").txt("new");
            }

            const xml = root.end({ prettyPrint: true });

            const outputDir = path.join(__dirname, '../../uploads/feed');

            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir, { recursive: true });
            } else {
                const existingFiles = fs.readdirSync(outputDir);
                for (const file of existingFiles) {
                    const filePath = path.join(outputDir, file);
                    if (fs.lstatSync(filePath).isFile()) {
                        fs.unlinkSync(filePath);
                    }
                }
            }
            // const filePath = path.join(__dirname, '../../public/google-feed.xml');

            const timestamp = new Date().toISOString().replace(/[-:.]/g, "");
            const randomNum = Math.floor(Math.random() * 10000);
            const fileName = `products_feed.xml`;
            const filePath = path.join(outputDir, fileName);
            // const downloadLink = `${process.env.BASE_PATH}/google_feed/${fileName}`

            // fs.writeFileSync(filePath, xml, 'utf8');

            // // res.send(`Feed generated and saved to file at: ${filePath}`);
            // res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
            // res.setHeader('Content-Type', 'application/xml');
            // res.sendFile(filePath);
            // // const response = convertBigInts({ downloadLink });
            // // __success("File saved successfully", response, res, false);

            fs.writeFileSync(filePath, xml, 'utf8');

            // return res.download(filePath, fileName);
            return filePath;

        } catch (error: any) {
            // console.error("Error generating feed:", error);
            // res.status(500).send("Failed to generate feed.");
            return service_error(error || "Failed to generate feed.")
        }
    }
}
export default new ProductService;


// const numbers = [15.5, 2.3, 1.1, 4.7];
// document.getElementById("demo").innerHTML = numbers.reduce(getSum, 0);

// function getSum(total, num) {
//   return total + Math.round(num);
// }