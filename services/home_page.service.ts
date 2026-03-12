import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import { PrismaClient } from "@prisma/client";
import { createDiffLeaseSchema, createFeatureSectionSchema, createPopularBrandSchema, homeBannerSchema, pageMetaUpdateSchema, pageUpdateSchema, sellerBannerSchema, updateDiffLeaseSchema, updateFeatureSectionSchema, updatePopularBrandSchema } from "../type/home.type";
import { image_delete, home_banner_file_delete } from "../_helpers/common.helper";
import prisma from "../util/prisma_client";
import fs from "fs-extra";
import { getStaticHomeBannerResults, getStaticHomeBestSellerBannerResults, getStaticHomeCategoryDataResults, getStaticHomeResults, getStatusId } from "../util/common";
import { Decimal } from "@prisma/client/runtime/library";

class HomePageService {
    constructor() {
        //
    }

    // create page
    async createHomePageService(payload: Prisma.PagesCreateInput) {
        try {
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

            const res = await prisma.pages.create({
                data: {
                    title: payload?.title,
                    slug: tempSlug,
                    description: payload?.description
                }
            });

            const pageId = res.id;
            await prisma.adminLog.create({
                data: {
                    note: `Home Page created by admin. Title: #(${payload?.title})`,
                    field: "pages",
                    status: "created"
                }
            })

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // update page
    async updateHomePageService(payload: pageUpdateSchema) {
        try {
            // const newSlug = (payload?.slug).trim()
            //     .toLowerCase()
            //     .replace(/[\W_]+/g, '-')
            //     .replace(/^-+|-+$/g, '');

            // let loop = 1;
            // let count = 1;
            // let tempSlug = newSlug;

            // do {
            //     const slugCheck = await prisma.productCategory.count({
            //         where: {
            //             slug: tempSlug
            //         }
            //     });

            //     if (!slugCheck) {
            //         loop = 0;
            //     } else {
            //         tempSlug = `${newSlug}-${count}`;
            //         count++;
            //     }
            // } while (loop);

            const res = await prisma.pages.update({
                where: {
                    id: payload?.page_id
                },
                data: {
                    title: payload?.title,
                    // slug: payload?.slug,
                    description: payload?.description,
                    status_id: payload?.status_id
                }
            });

            const pageId = res.id;

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    // create page diff
    async createHomeDiffLeaseService(payload: createDiffLeaseSchema, pageId: number) {
        try {
            const res = await prisma.diffLease.create({
                data: {
                    title: payload?.title,
                    sub_title: payload?.sub_title,
                    description: payload?.description,
                    page_id: pageId,
                    categories: {
                        connect: payload?.category_ids
                    }
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // create popular brand
    // async createHomePopularBrandService(payload: createPopularBrandSchema, pageId: number) {
    //     try {
    //         const res = await prisma.popularBrand.create({
    //             data: {
    //                 title: payload?.title,
    //                 sub_title: payload?.sub_title,
    //                 description: payload?.description,
    //                 page_id: pageId,
    //                 terms: {
    //                     connect: payload?.terms_ids
    //                 }
    //             }
    //         });

    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    // create feature section
    async createHomeFeatureSectionService(payload: createFeatureSectionSchema, pageId: number) {
        try {
            const res = await prisma.featureSection.create({
                data: {
                    title: payload?.title,
                    sub_title: payload?.sub_title,
                    description: payload?.description,
                    page_id: pageId,
                    // products: {
                    //     connect: payload?.product_ids
                    // }
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // update page diff
    async updateHomeDiffLeaseService(payload: updateDiffLeaseSchema) {
        try {
            const res = await prisma.diffLease.update({
                where: {
                    id: payload?.diff_lease_id
                },
                data: {
                    title: payload?.title,
                    sub_title: payload?.sub_title,
                    description: payload?.description,
                    page_id: payload?.page_id,
                    categories: {
                        set: payload?.category_ids
                    }
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // update popular brand
    // async updateHomePopularBrandService(payload: updatePopularBrandSchema) {
    //     try {
    //         const res = await prisma.popularBrand.update({
    //             where: {
    //                 id: payload?.popular_brand_id
    //             },
    //             data: {
    //                 title: payload?.title,
    //                 sub_title: payload?.sub_title,
    //                 description: payload?.description,
    //                 page_id: payload?.page_id,
    //                 terms: {
    //                     set: payload?.terms_ids
    //                 }
    //             }
    //         });

    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    // update feature section
    async updateHomeFeatureSectionService(payload: updateFeatureSectionSchema) {
        try {
            const res = await prisma.featureSection.update({
                where: {
                    id: payload?.feature_section_id
                },
                data: {
                    title: payload?.title,
                    sub_title: payload?.sub_title,
                    description: payload?.description,
                    page_id: payload?.page_id,
                    // products: {
                    //     set: payload?.product_ids
                    // }
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // create page meta
    async createHomePageMetaService(payload: any, pageId: number) {
        try {
            const res = await prisma.pageMeta.create({
                data: {
                    key: payload?.key,
                    value: JSON.stringify(payload?.value),
                    page_id: payload?.page_id,
                }
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // update page meta
    async updateHomePageMetaService(payload: pageMetaUpdateSchema, pageId: number) {
        if (!payload?.page_meta_id) {
            try {
                const res = await prisma.pageMeta.create({
                    data: {
                        key: payload?.key,
                        value: JSON.stringify(payload?.value),
                        page_id: payload?.page_id,
                    }
                });

                return service_success(res);
            } catch (error) {
                return service_error(error);
            }
        } else {
            try {
                const res = await prisma.pageMeta.update({
                    where: {
                        id: payload?.page_meta_id
                    },
                    data: {
                        key: payload?.key,
                        value: JSON.stringify(payload?.value),
                        page_id: payload?.page_id,
                    }
                });

                return service_success(res);
            } catch (error) {
                return service_error(error);
            }
        }

    }

    // get page
    async getHomePageService() {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    homeBanner: {
                        large_image_device: {
                            needs: {
                                large_image_device: true,
                            },
                            compute(src) {
                                if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                                }
                            },
                        },
                        medium_image_device: {
                            needs: {
                                medium_image_device: true,
                            },
                            compute(src) {
                                if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                                }
                            },
                        },
                        small_image_device: {
                            needs: {
                                small_image_device: true,
                            },
                            compute(src) {
                                if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                                }
                            },
                        },
                    },
                    bestSellerBanner: {
                        large_image_device: {
                            needs: {
                                large_image_device: true,
                            },
                            compute(src) {
                                if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                                }
                            },
                        },
                        medium_image_device: {
                            needs: {
                                medium_image_device: true,
                            },
                            compute(src) {
                                if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                                }
                            },
                        },
                        small_image_device: {
                            needs: {
                                small_image_device: true,
                            },
                            compute(src) {
                                if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                                }
                            },
                        },
                    },
                    productCategory: {
                        image: {
                            needs: {
                                image: true,
                            },
                            compute(src) {
                                if (src.image != null && src.image != '' && src.image != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.image}`
                                }
                            },
                        },
                    },
                    productImage: {
                        src: {
                            needs: {
                                src: true,
                                product_id: true
                            },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                            },
                        },
                    },
                },
            })

            let res: any = await prisma1.pages.findFirst({
                where: {
                    slug: 'home'
                },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    description: true,
                    // home_banners: {
                    //     select: {
                    //         id: true,
                    //         large_image_device: true,
                    //         medium_image_device: true,
                    //         small_image_device: true
                    //     }
                    // },
                    // popular_brand: {
                    //     select: {
                    //         id: true,
                    //         title: true,
                    //         sub_title: true,
                    //         description: true,
                    //         terms: {
                    //             select: {
                    //                 id: true,
                    //                 name: true,
                    //                 description: true
                    //             }
                    //         }
                    //     }
                    // },
                    features_section: {
                        select: {
                            id: true,
                            title: true,
                            sub_title: true,
                            description: true,
                            // products: {
                            //     where: {
                            //         status_id: 1
                            //     },
                            //     select: {
                            //         id: true,
                            //         name: true,
                            //         images: {
                            //             select: {
                            //                 id: true,
                            //                 name: true,
                            //                 src: true
                            //             }
                            //         }
                            //     }
                            // }
                        }
                    },
                    // best_seller_banners: {
                    //     select: {
                    //         id: true,
                    //         large_image_device: true,
                    //         medium_image_device: true,
                    //         small_image_device: true
                    //     }
                    // },
                    page_metas: {
                        select: {
                            id: true,
                            key: true,
                            value: true
                        }
                    },
                    diff_leases: {
                        select: {
                            id: true,
                            title: true,
                            sub_title: true,
                            description: true,
                            categories: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    image: true,
                                }
                            }
                        }
                    }
                }
            });

            if (res && res?.id) {
                let publishedStatusData = await getStatusId('Published');
                let publishedStatusId = publishedStatusData?.id;

                let getHomeBanner = await prisma1.homeBanner.findMany({
                    where: {
                        status_id: publishedStatusId
                    },
                    select: {
                        id: true,
                        title: true,
                        link: true,
                        searchTerm: true,
                        large_image_device: true,
                        medium_image_device: true,
                        small_image_device: true
                    }
                })

                let getBestSellerBanner = await prisma1.bestSellerBanner.findMany({
                    where: {
                        status_id: publishedStatusId
                    },
                    orderBy: {
                        created_at: "desc"
                    },
                    select: {
                        id: true,
                        title: true,
                        large_image_device: true,
                        medium_image_device: true,
                        small_image_device: true
                    }
                })

                let featureProducts: any[] = await prisma1.featureSectionProduct.findMany({
                    orderBy: {
                        feature_rank: "asc"
                    },
                    select: {
                        feature_product: {
                            where: {
                                status_id: 1
                            },
                            select: {
                                id: true,
                                name: true,
                                images: {
                                    select: {
                                        id: true,
                                        name: true,
                                        src: true
                                    }
                                }
                            }
                        }
                    }
                });

                let allFeatureProducts: any[] = [];
                if (featureProducts?.length) {
                    for (let i = 0; i < featureProducts.length; i++) {
                        allFeatureProducts.push(featureProducts[i]?.feature_product);
                        // const d = { ...featureProducts[i] };
                        // d['product'] = d['feature_product'];
                        // delete d['feature_product'];
                        // featureProducts[i] = d;
                    }
                }

                if (res && res?.id && featureProducts?.length) {
                    const d = { ...res };
                    d['features_section'][0]['products'] = allFeatureProducts;
                    res = d;
                }


                return service_success({ ...res, home_banners: getHomeBanner, best_seller_banners: getBestSellerBanner });
            } else {
                return service_error("Home page data isn't available!");
            }

        } catch (error) {
            return service_error(error);
        }
    }


    // #################################
    // featureSection
    // pageMeta

    async getHomeBannerListService(payload: { search: any, page: number, rowsPerPage: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    homeBanner: {
                        large_image_device: {
                            needs: {
                                large_image_device: true,
                            },
                            compute(src) {
                                if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                                }
                            },
                        },
                        medium_image_device: {
                            needs: {
                                medium_image_device: true,
                            },
                            compute(src) {
                                if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                                }
                            },
                        },
                        small_image_device: {
                            needs: {
                                small_image_device: true,
                            },
                            compute(src) {
                                if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                                }
                            },
                            link: {
                                needs: {
                                    link: true,
                                },
                                compute(src: any) {
                                    if (src.link != null && src.link != '' && src.link != undefined) {
                                        return `${process.env.WEB_BASE_PATH}${src.link}`
                                    }
                                    else {
                                        return `${process.env.WEB_BASE_PATH}`
                                    }
                                },
                            },
                        },
                    },
                },
            })

            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    title: {
                        search: searchWord
                    }
                })
            }

            let query = null;
            if (payload?.page && payload?.rowsPerPage) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    orderBy: {
                        id: "desc"
                    },
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        title: true,
                        searchTerm: true,
                        link: true,
                        large_image_device: true,
                        medium_image_device: true,
                        small_image_device: true,
                        created_at: true,
                        updated_at: true,
                        status: {
                            select: {
                                id: true,
                                title: true
                            }
                        }
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    orderBy: {
                        id: "desc"
                    },
                    select: {
                        id: true,
                        title: true,
                        searchTerm: true,
                        link: true,
                        large_image_device: true,
                        medium_image_device: true,
                        small_image_device: true,
                        created_at: true,
                        updated_at: true,
                        status: {
                            select: {
                                id: true,
                                title: true
                            }
                        }
                    }
                }
            }
            const res = await prisma1.homeBanner.findMany(query);

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getHomeBannerListByIdService(id: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    homeBanner: {
                        large_image_device: {
                            needs: {
                                large_image_device: true,
                            },
                            compute(src) {
                                if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                                }
                            },
                        },
                        medium_image_device: {
                            needs: {
                                medium_image_device: true,
                            },
                            compute(src) {
                                if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                                }
                            },
                        },
                        small_image_device: {
                            needs: {
                                small_image_device: true,
                            },
                            compute(src) {
                                if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                                }
                            },
                        },
                    },
                },
            });

            const res = await prisma1.homeBanner.findFirst({
                where: {
                    id: Number(id)
                },
                select: {
                    id: true,
                    title: true,
                    large_image_device: true,
                    medium_image_device: true,
                    small_image_device: true,
                    created_at: true,
                    updated_at: true,
                    status_id: true,
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteMultipleHomeBannerService(payload: { home_banner_ids: [] }) {
        try {
            let totalBannerDeleted = 0;

            if (payload?.home_banner_ids && payload?.home_banner_ids?.length) {
                for (let home_banner_id of payload?.home_banner_ids) {

                    let bannerDetails = await prisma.homeBanner.findFirst({
                        where: {
                            id: home_banner_id
                        },
                        select: {
                            id: true,
                            title: true,
                            large_image_device: true,
                            medium_image_device: true,
                            small_image_device: true,
                        }
                    });
                    await prisma.adminLog.create({
                        data: {
                            note: `Home Banner deleted by admin. Title: #(${bannerDetails?.title})`,
                            field: "homeBanner",
                            status: "updated"
                        }
                    })

                    if (bannerDetails?.large_image_device) {
                        image_delete(`${process.env.IMAGE_PATH}`, { deleteImage: bannerDetails?.large_image_device });
                    }

                    if (bannerDetails?.medium_image_device) {
                        image_delete(`${process.env.IMAGE_PATH}`, { deleteImage: bannerDetails?.medium_image_device });
                    }

                    if (bannerDetails?.small_image_device) {
                        image_delete(`${process.env.IMAGE_PATH}`, { deleteImage: bannerDetails?.small_image_device });
                    }

                    let banDelete = await prisma.homeBanner.delete({
                        where: {
                            id: home_banner_id
                        }
                    });

                    if (banDelete?.id) {
                        totalBannerDeleted++;
                    }
                }
            }

            return service_success({ total_deleted_item: totalBannerDeleted });
        } catch (error) {
            return service_error(error);
        }
    }


    getRandomInt(min: number, max: number) {
        const minCeiled = Math.ceil(min);
        const maxFloored = Math.floor(max);
        return Math.floor(Math.random() * (maxFloored - minCeiled) + minCeiled); // The maximum is exclusive and the minimum is inclusive
    }


    async createHomeBannerService(payload: { title: string, created_at: any, status_id: number, link: string, searchTerm: string }) {
        try {

            let draftStatusData = await getStatusId('Draft');
            let draftStatusId = draftStatusData?.id;

            if (payload?.title) {
                const res = await prisma.homeBanner.create({
                    data: {
                        title: payload?.title,
                        status_id: payload?.status_id ? payload?.status_id : draftStatusId!,
                        searchTerm: payload?.searchTerm,
                        link: payload?.link,

                        created_at: payload?.created_at ? payload?.created_at : new Date()
                    }
                });
                //console.log('searchterm is ------------------------->',res)
                const homeBannerId = res.id;
                await prisma.adminLog.create({
                    data: {
                        note: `Home Banner created by admin. Title: #(${payload?.title})`,
                        field: "homeBanner",
                        status: "created"
                    }
                })
                return service_success({ homeBannerId });
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateHomeBannerService(payload: { title: string, created_at: any, updated_at: any, status_id: number, home_banner_id: number, link: string, searchTerm: string }) {
        try {

            // let draftStatusData = await getStatusId('Draft');
            // let draftStatusId = draftStatusData?.id;

            if (payload?.home_banner_id && payload?.title && payload?.status_id) {
                const res = await prisma.homeBanner.update({
                    where: {
                        id: payload?.home_banner_id
                    },
                    data: {
                        title: payload?.title,
                        status_id: payload?.status_id,
                        link: payload?.link,
                        searchTerm: payload?.searchTerm,
                    }
                });
                const get = await prisma.homeBanner.findFirst({
                    where: {
                        id: payload?.home_banner_id
                    }
                })
                await prisma.adminLog.create({
                    data: {
                        note: `Home Banner updated by admin. Title: #(${get?.title})`,
                        field: "homeBanner",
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

    // create or update home banner
    async updateHomeBannerImageService(payload: homeBannerSchema) {
        try {
            console.log("payload", payload);
            let res = null;
            // let oldImageName = null;

            if (payload?.home_banner_id) {
                // oldImageName = await prisma.homeBanner.findFirst({
                //     where: {
                //         id: +(payload?.banner_id)
                //     }
                // });

                const dataSet: any = {};

                if (payload?.large_image_device && payload?.large_image_device[0] && payload?.large_image_device[0]['filename']) {
                    dataSet['large_image_device'] = `${process.env.HOME_BANNER_PATH}/${payload?.large_image_device[0]['filename']}`;
                }

                if (payload?.medium_image_device && payload?.medium_image_device[0] && payload?.medium_image_device[0]['filename']) {
                    dataSet['medium_image_device'] = `${process.env.HOME_BANNER_PATH}/${payload?.medium_image_device[0]['filename']}`;
                }

                if (payload?.small_image_device && payload?.small_image_device[0] && payload?.small_image_device[0]['filename']) {
                    dataSet['small_image_device'] = `${process.env.HOME_BANNER_PATH}/${payload?.small_image_device[0]['filename']}`;
                }


                res = await prisma.homeBanner.update({
                    where: {
                        id: payload?.home_banner_id
                    },
                    data: dataSet
                });

            } else {
                return service_error("Please provide home banner id!");
            }

            // else {
            //     res = await prisma.homeBanner.create({
            //         data: {
            //             // page_id: +(payload?.page_id),
            //             large_image_device: payload?.large_image_device && payload?.large_image_device?.length ? `${process.env.HOME_BANNER_PATH}/${payload?.large_image_device[0]['filename']}` : '',
            //             medium_image_device: payload?.large_image_device && payload?.medium_image_device?.length ? `${process.env.HOME_BANNER_PATH}/${payload?.medium_image_device[0]['filename']}` : '',
            //             small_image_device: payload?.large_image_device && payload?.small_image_device?.length ? `${process.env.HOME_BANNER_PATH}/${payload?.small_image_device[0]['filename']}` : '',
            //             // title: payload?.title || "",
            //             // sub_title: payload.sub_title || ""
            //         }
            //     })
            // }


            // return service_success({  ...oldImageName });
            const get = await prisma.homeBanner.findFirst({
                where: {
                    id: payload?.home_banner_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Home Banner image updated by admin. Title: #(${get?.title})`,
                    field: "homeBanner",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async deleteHomeBannerImageService(payload: any) {
        try {
            home_banner_file_delete(`${process.env.IMAGE_PATH}/${process.env.HOME_BANNER_PATH}`, { deleteImage: payload?.old_product_image[0]['name'] });

            const res = await prisma.productImage.delete({
                where: {
                    id: +(payload?.old_product_image[0]['id']),
                },
            })

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }


    async getCurrentBannerImage(payload: sellerBannerSchema) {
        try {
            let res = null;

            if (payload?.best_seller_banner_id) {

                res = await prisma.bestSellerBanner.findFirst({
                    where: {
                        id: +(payload?.best_seller_banner_id)
                    },
                    select: {
                        id: true,
                        large_image_device: true,
                        medium_image_device: true,
                        small_image_device: true
                    }
                });

            } else {
                return service_error("Please provide best seller banner id!");
            }

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    // create or update seller banner
    // async updateSellerBannerImageService(payload: sellerBannerSchema) {
    //     try {
    //         let res = null;
    //         // let oldImageName = null;

    //         if (payload?.best_seller_banner_id) {
    //             // oldImageName = await prisma.homeBanner.findFirst({
    //             //     where: {
    //             //         id: +(payload?.banner_id)
    //             //     }
    //             // });

    //             let oldData = await prisma.bestSellerBanner.findFirst({
    //                 where: {
    //                     id: +(payload?.best_seller_banner_id)
    //                 },
    //                 select: {
    //                     id: true,
    //                     large_image_device: true,
    //                     medium_image_device: true,
    //                     small_image_device: true
    //                 }
    //             });

    //             const dataSet: any = {};

    //             if (payload?.large_image_device) {
    //                 dataSet['large_image_device'] = `${process.env.SELLER_BANNER_PATH}/${payload?.large_image_device}`;

    //                 const currentBannerPath = oldData?.large_image_device;
    //                 const oldImagePath = `${process.env.IMAGE_PATH}/${currentBannerPath}`;

    //                 if (fs.existsSync(oldImagePath)) {
    //                     fs.unlinkSync(oldImagePath);
    //                 }
    //             }

    //             if (payload?.medium_image_device) {
    //                 dataSet['medium_image_device'] = `${process.env.SELLER_BANNER_PATH}/${payload?.medium_image_device}`;

    //                 const currentBannerPath = oldData?.medium_image_device;
    //                 const oldImagePath = `${process.env.IMAGE_PATH}/${currentBannerPath}`;

    //                 if (fs.existsSync(oldImagePath)) {
    //                     fs.unlinkSync(oldImagePath);
    //                 }
    //             }

    //             if (payload?.small_image_device) {
    //                 dataSet['small_image_device'] = `${process.env.SELLER_BANNER_PATH}/${payload?.small_image_device}`;

    //                 const currentBannerPath = oldData?.small_image_device;
    //                 const oldImagePath = `${process.env.IMAGE_PATH}/${currentBannerPath}`;

    //                 if (fs.existsSync(oldImagePath)) {
    //                     fs.unlinkSync(oldImagePath);
    //                 }
    //             }

    //             res = await prisma.bestSellerBanner.update({
    //                 where: {
    //                     id: +(payload?.best_seller_banner_id)
    //                 },
    //                 data: dataSet
    //             });

    //             console.log('res;:::::: ', res);
    //             // res = await prisma.bestSellerBanner.update({
    //             //     where: {
    //             //         id: +(payload?.best_seller_banner_id)
    //             //     },
    //             //     data: {
    //             //         large_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.large_image_device[0]['filename']}`,
    //             //         medium_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.medium_image_device[0]['filename']}`,
    //             //         small_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.small_image_device[0]['filename']}`,
    //             //     }
    //             // });
    //         } else {
    //             return service_error("Please provide best seller banner id!");
    //         }


    //         // else {
    //         //     res = await prisma.bestSellerBanner.create({
    //         //         data: {
    //         //             large_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.large_image_device[0]['filename']}`,
    //         //             medium_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.medium_image_device[0]['filename']}`,
    //         //             small_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.small_image_device[0]['filename']}`,
    //         //             status_id: payload?.status_id 
    //         //         }
    //         //     })
    //         // }

    //         // return service_success({  ...oldImageName });
    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error)
    //     }
    // }

    async updateSellerBannerImageService(payload: sellerBannerSchema) {
        try {
            let res = null;
            // let oldImageName = null;

            if (payload?.best_seller_banner_id) {
                // oldImageName = await prisma.homeBanner.findFirst({
                //     where: {
                //         id: +(payload?.banner_id)
                //     }
                // });

                const dataSet: any = {};

                if (payload?.large_image_device && payload?.large_image_device[0] && payload?.large_image_device[0]['filename']) {
                    dataSet['large_image_device'] = `${process.env.SELLER_BANNER_PATH}/${payload?.large_image_device[0]['filename']}`;
                }

                if (payload?.medium_image_device && payload?.medium_image_device[0] && payload?.medium_image_device[0]['filename']) {
                    dataSet['medium_image_device'] = `${process.env.SELLER_BANNER_PATH}/${payload?.medium_image_device[0]['filename']}`;
                }

                if (payload?.small_image_device && payload?.small_image_device[0] && payload?.small_image_device[0]['filename']) {
                    dataSet['small_image_device'] = `${process.env.SELLER_BANNER_PATH}/${payload?.small_image_device[0]['filename']}`;
                }

                res = await prisma.bestSellerBanner.update({
                    where: {
                        id: +(payload?.best_seller_banner_id)
                    },
                    data: dataSet
                });

                // res = await prisma.bestSellerBanner.update({
                //     where: {
                //         id: +(payload?.best_seller_banner_id)
                //     },
                //     data: {
                //         large_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.large_image_device[0]['filename']}`,
                //         medium_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.medium_image_device[0]['filename']}`,
                //         small_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.small_image_device[0]['filename']}`,
                //     }
                // });
            } else {
                return service_error("Please provide best seller banner id!");
            }


            // else {
            //     res = await prisma.bestSellerBanner.create({
            //         data: {
            //             large_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.large_image_device[0]['filename']}`,
            //             medium_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.medium_image_device[0]['filename']}`,
            //             small_image_device: `${process.env.SELLER_BANNER_PATH}/${payload?.small_image_device[0]['filename']}`,
            //             status_id: payload?.status_id 
            //         }
            //     })
            // }

            // return service_success({  ...oldImageName });

            const get = await prisma.homeBanner.findFirst({
                where: {
                    id: payload?.best_seller_banner_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Seller Banner image updated by admin. Title: #(${get?.title})`,
                    field: "bestSellerBanner",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }


    // ############ best seller service ##########
    async getSellerBannerListService(payload: { search: any, page: number, rowsPerPage: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    bestSellerBanner: {
                        large_image_device: {
                            needs: {
                                large_image_device: true,
                            },
                            compute(src) {
                                if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                                }
                            },
                        },
                        medium_image_device: {
                            needs: {
                                medium_image_device: true,
                            },
                            compute(src) {
                                if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                                }
                            },
                        },
                        small_image_device: {
                            needs: {
                                small_image_device: true,
                            },
                            compute(src) {
                                if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                                }
                            },
                        },
                        link: {
                            needs: {
                                link: true,
                            },
                            compute(src) {
                                if (src.link != null && src.link != '' && src.link != undefined) {
                                    return `${process.env.WEB_BASE_PATH}/${src.link}`
                                }
                                else {
                                    return `${process.env.WEB_BASE_PATH}/`
                                }
                            },
                        },
                    },
                },
            })

            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    title: {
                        search: searchWord
                    }
                })
            }

            let query = null;
            if (payload?.page && payload?.rowsPerPage) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        title: true,
                        description: true,
                        section: true,
                        link: true,
                        large_image_device: true,
                        medium_image_device: true,
                        small_image_device: true,
                        created_at: true,
                        updated_at: true,
                        status: {
                            select: {
                                id: true,
                                title: true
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
                        title: true,
                        description: true,
                        section: true,
                        link: true,
                        large_image_device: true,
                        medium_image_device: true,
                        small_image_device: true,
                        created_at: true,
                        updated_at: true,
                        status: {
                            select: {
                                id: true,
                                title: true
                            }
                        }
                    }
                }
            }
            const res = await prisma1.bestSellerBanner.findMany(query);

            console.log("res is ------>>>>>>>", res)

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getSellerBannserListByIdService(id: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    bestSellerBanner: {
                        large_image_device: {
                            needs: {
                                large_image_device: true,
                            },
                            compute(src) {
                                if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                                }
                            },
                        },
                        medium_image_device: {
                            needs: {
                                medium_image_device: true,
                            },
                            compute(src) {
                                if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                                }
                            },
                        },
                        small_image_device: {
                            needs: {
                                small_image_device: true,
                            },
                            compute(src) {
                                if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                                }
                            },
                        },
                        link: {
                            needs: {
                                link: true,
                            },
                            compute(src) {
                                if (src.link != null && src.link != '' && src.link != undefined) {
                                    return `${process.env.WEB_BASE_PATH}${src.link}`
                                }
                                else {
                                    return `${process.env.WEB_BASE_PATH}`
                                }
                            },
                        },
                    },
                },
            });

            const res = await prisma1.bestSellerBanner.findFirst({
                where: {
                    id: Number(id)
                },
                select: {
                    id: true,
                    title: true,
                    description: true,
                    section: true,
                    link: true,
                    large_image_device: true,
                    medium_image_device: true,
                    small_image_device: true,
                    created_at: true,
                    updated_at: true,
                    status_id: true,
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteMultipleSellerBannerService(payload: { best_seller_banner_ids: [] }) {
        try {
            let totalBannerDeleted = 0;

            if (payload?.best_seller_banner_ids && payload?.best_seller_banner_ids?.length) {
                for (let best_seller_banner_id of payload?.best_seller_banner_ids) {
                    let bannerDetails = await prisma.bestSellerBanner.findFirst({
                        where: {
                            id: best_seller_banner_id
                        },
                        select: {
                            id: true,
                            title: true,
                            large_image_device: true,
                            medium_image_device: true,
                            small_image_device: true,
                        }
                    });

                    await prisma.adminLog.create({
                        data: {
                            note: `Seller Banner deleted by admin. Title: #(${bannerDetails?.title})`,
                            field: "bestSellerBanner",
                            status: "updated"
                        }
                    })

                    if (bannerDetails?.large_image_device) {
                        image_delete(`${process.env.IMAGE_PATH}`, { deleteImage: bannerDetails?.large_image_device });
                    }

                    if (bannerDetails?.medium_image_device) {
                        image_delete(`${process.env.IMAGE_PATH}`, { deleteImage: bannerDetails?.medium_image_device });
                    }

                    if (bannerDetails?.small_image_device) {
                        image_delete(`${process.env.IMAGE_PATH}`, { deleteImage: bannerDetails?.small_image_device });
                    }

                    let banDelete = await prisma.bestSellerBanner.delete({
                        where: {
                            id: best_seller_banner_id
                        }
                    });

                    if (banDelete?.id) {
                        totalBannerDeleted++;
                    }
                }
            }

            return service_success({ total_deleted_item: totalBannerDeleted });
        } catch (error) {
            return service_error(error);
        }
    }

    async createSellerBannerService(payload: { title: string, description: string, section: string, link: string, created_at: any, status_id: number }) {
        try {

            let draftStatusData = await getStatusId('Draft');
            let draftStatusId = draftStatusData?.id;

            if (payload?.title) {
                const res = await prisma.bestSellerBanner.create({
                    data: {
                        title: payload?.title,
                        description: payload?.description,
                        section: payload?.section,
                        link: payload?.link,
                        status_id: payload?.status_id ? payload?.status_id : draftStatusId!,
                        created_at: payload?.created_at ? payload?.created_at : new Date()
                    }
                });

                const bestSellerBannerId = res.id;
                await prisma.adminLog.create({
                    data: {
                        note: `Seller Banner created by admin. Title: #(${payload?.title})`,
                        field: "bestSellerBanner",
                        status: "created"
                    }
                })
                return service_success({ bestSellerBannerId });
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateSellerBannerService(payload: { title: string, description: string, section: string, link: string, created_at: any, updated_at: any, status_id: number, best_seller_banner_id: number }) {
        try {

            // let draftStatusData = await getStatusId('Draft');
            // let draftStatusId = draftStatusData?.id;

            if (payload?.best_seller_banner_id && payload?.title && payload?.status_id) {

                if (payload.status_id == 3) {
                    const publishedProduct = await prisma.bestSellerBanner.count({
                        where: {
                            status_id: 1,
                            id: { not: payload.best_seller_banner_id }
                        }
                    });

                    if (!publishedProduct) {
                        return service_error("At least one product must be published to proceed.");
                    }
                }

                if (payload.status_id == 1) {
                    await prisma.bestSellerBanner.updateMany({
                        where: {
                            NOT: { id: payload.best_seller_banner_id },
                            status_id: 1
                        },
                        data: {
                            status_id: 3
                        }
                    });
                }



                const res = await prisma.bestSellerBanner.update({
                    where: {
                        id: payload?.best_seller_banner_id
                    },
                    data: {
                        title: payload?.title,
                        description: payload?.description,
                        section: payload?.section,
                        link: payload?.link,
                        status_id: payload?.status_id,
                        updated_at: payload?.updated_at ? payload?.updated_at : new Date(),
                    }
                });
                const get = await prisma.homeBanner.findFirst({
                    where: {
                        id: payload?.best_seller_banner_id
                    }
                })
                await prisma.adminLog.create({
                    data: {
                        note: `Seller Banner updated by admin. Title: #(${get?.title})`,
                        field: "bestSellerBanner",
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

    // ############## client side #############
    // home banner page
    async homePageBannerService() {
        try {
            const staticData: any = getStaticHomeBannerResults();
            if (staticData?.data) {
                return service_success(staticData?.data);
            }
            const prisma1 = prisma.$extends({
                result: {
                    homeBanner: {
                        large_image_device: {
                            needs: {
                                large_image_device: true,
                            },
                            compute(src) {
                                // if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                                return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`

                                // async function checkFileExistence(filePath: string) {
                                //     try {
                                //         const exists = await fs.pathExists(filePath);
                                //         return exists;
                                //     } catch (err) {
                                //         console.error('Error checking file existence:', err);
                                //         return false; // Handle error
                                //     }
                                // }

                                // let filePath = `${process.env.IMAGE_PATH}/${src.large_image_device}`
                                // return checkFileExistence(filePath)
                                //     .then(exists => {
                                //         if (exists) {
                                //             console.log('File exists.');
                                //         } else {
                                //             console.log('File does not exist.');
                                //             return null;

                                //         }
                                //     })
                                //     .catch(error => {
                                //         console.error('Error:', error);
                                //     });
                            }
                            // },
                        },
                        medium_image_device: {
                            needs: {
                                medium_image_device: true,
                            },
                            compute(src) {
                                // if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                                return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                                // }
                            },
                        },
                        small_image_device: {
                            needs: {
                                small_image_device: true,
                            },
                            compute(src) {
                                // if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                                return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`

                                // }
                            },
                        },
                    }
                },
            });

            // const res = await prisma1.pages.findFirst({
            //     // select: {
            //     //     home_banners: {
            //     //         select: {
            //     //             id: true,
            //     //             large_image_device: true,
            //     //             medium_image_device: true,
            //     //             small_image_device: true
            //     //         }
            //     //     },
            //     // }
            // });

            let publishedStatusData = await getStatusId('Published');
            let publishedStatusId = publishedStatusData?.id;

            let banners = await prisma1.homeBanner.findMany({
                where: {
                    status_id: publishedStatusId
                },
                orderBy: {
                    updated_at: "desc"
                },
                select: {
                    id: true,
                    title: true,
                    searchTerm: true,
                    link: true,
                    large_image_device: true,
                    medium_image_device: true,
                    small_image_device: true
                }
            });

            for (let banner of banners) {
                if (banner.large_image_device != null && banner.large_image_device != '' && banner.large_image_device != undefined) {
                    let large_image_device = banner.large_image_device.replace(`${process.env.BASE_PATH}/`, '');
                    const exists = await fs.pathExists(`${large_image_device}`);
                    banner.large_image_device = exists ? banner.large_image_device : '';
                }

                if (banner.medium_image_device != null && banner.medium_image_device != '' && banner.medium_image_device != undefined) {
                    let medium_image_device = banner.medium_image_device.replace(`${process.env.BASE_PATH}/`, '');
                    const exists = await fs.pathExists(`${medium_image_device}`);
                    banner.medium_image_device = exists ? banner.medium_image_device : '';
                }

                if (banner.small_image_device != null && banner.small_image_device != '' && banner.small_image_device != undefined) {
                    let small_image_device = banner.small_image_device.replace(`${process.env.BASE_PATH}/`, '');
                    const exists = await fs.pathExists(`${small_image_device}`);
                    banner.small_image_device = exists ? banner.small_image_device : '';
                }
            }

            return service_success({ home_banners: banners });
        } catch (error) {
            return service_error(error);
        }
    }

    // home bestseller banner page
    async homePageBestsellerBannerService() {
        try {
            const staticData: any = getStaticHomeBestSellerBannerResults();
            if (staticData?.data) {
                return service_success(staticData?.data);
            }
            const prisma1 = prisma.$extends({
                result: {
                    bestSellerBanner: {
                        large_image_device: {
                            needs: {
                                large_image_device: true,
                            },
                            compute(src) {
                                if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                                }
                            },
                        },
                        medium_image_device: {
                            needs: {
                                medium_image_device: true,
                            },
                            compute(src) {
                                if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                                }
                            },
                        },
                        small_image_device: {
                            needs: {
                                small_image_device: true,
                            },
                            compute(src) {
                                if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                                }
                            },
                        },
                        link: {
                            needs: {
                                link: true,
                            },
                            compute(src) {
                                if (src.link != null && src.link != '' && src.link != undefined) {
                                    return `${process.env.WEB_BASE_PATH}/${src.link}`
                                }
                                else {
                                    return `${process.env.WEB_BASE_PATH}`
                                }
                            },
                        },
                    },
                },
            });

            let publishedStatusData = await getStatusId('Published');
            let publishedStatusId = publishedStatusData?.id;

            let res = await prisma1.bestSellerBanner.findMany({
                where: {
                    status_id: publishedStatusId
                },
                select: {
                    id: true,
                    title: true,
                    description: true,
                    section: true,
                    link: true,
                    large_image_device: true,
                    medium_image_device: true,
                    small_image_device: true,
                    created_at: true,
                    updated_at: true,
                }
            })
            return service_success({ best_seller_banners: res });
        } catch (error) {
            return service_error(error);
        }
    }

    // home category data
    async homePageCategoryService() {
        try {
            const staticData: any = getStaticHomeCategoryDataResults();
            if (staticData?.data) {
                return service_success(staticData?.data);
            }
            const prisma1 = prisma.$extends({
                result: {
                    productCategory: {
                        image: {
                            needs: {
                                image: true,
                            },
                            compute(src) {
                                if (src.image != null && src.image != '' && src.image != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}/${src.image}`
                                }
                            },
                        },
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
            });

            let categories = await prisma1.productCategory.findMany({
                // skip: +customSkip,
                // take: totalDataPerPage,
                where: {
                    show_home_page: true
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    image: true
                }
            });
            return service_success({ explore_categories_lists: categories });
        } catch (error) {
            return service_error(error);
        }
    }

    async homePageCatalogsService() {
        try {
            const [categories, brandAttribute, breedAttribute] = await Promise.all([
                prisma.productCategory.findMany({
                    where: { deleted_at: false },
                    orderBy: { rank: 'asc' },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                }),

                prisma.productAttribute.findFirst({
                    where: {
                        slug: 'brand',
                        status_id: 1,
                        deleted_at: false,
                    },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        options: {
                            where: {
                                status_id: 1,
                                deleted_at: false,
                            },
                            orderBy: { rank: 'asc' },
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                rank: true,
                            },
                        },
                    },
                }),

                prisma.productAttribute.findFirst({
                    where: {
                        slug: 'breed',
                        status_id: 1,
                        deleted_at: false,
                    },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        options: {
                            where: {
                                status_id: 1,
                                deleted_at: false,
                            },
                            orderBy: { rank: 'asc' },
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                rank: true,
                            },
                        },
                    },
                }),
            ]);

            const brands = brandAttribute?.options || [];
            const breeds = breedAttribute?.options || [];

            return service_success({
                Categories: categories,
                Brands: brands,
                Breeds: breeds,
            });
        } catch (error) {
            return service_error(error);
        }
    }

    // home page
    async homePageService() {
        try {
            // const staticData: any = getStaticHomeResults();

            // if (staticData?.data) {
            //     return service_success(staticData?.data);
            // }

            const prisma1 = prisma.$extends({
                result: {
                    // homeBanner: {
                    //     large_image_device: {
                    //         needs: {
                    //             large_image_device: true,
                    //         },
                    //         compute(src) {
                    //             if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                    //                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                    //             }
                    //         },
                    //     },
                    //     medium_image_device: {
                    //         needs: {
                    //             medium_image_device: true,
                    //         },
                    //         compute(src) {
                    //             if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                    //                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                    //             }
                    //         },
                    //     },
                    //     small_image_device: {
                    //         needs: {
                    //             small_image_device: true,
                    //         },
                    //         compute(src) {
                    //             if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                    //                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                    //             }
                    //         },
                    //     },
                    // },
                    // bestSellerBanner: {
                    //     large_image_device: {
                    //         needs: {
                    //             large_image_device: true,
                    //         },
                    //         compute(src) {
                    //             if (src.large_image_device != null && src.large_image_device != '' && src.large_image_device != undefined) {
                    //                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.large_image_device}`
                    //             }
                    //         },
                    //     },
                    //     medium_image_device: {
                    //         needs: {
                    //             medium_image_device: true,
                    //         },
                    //         compute(src) {
                    //             if (src.medium_image_device != null && src.medium_image_device != '' && src.medium_image_device != undefined) {
                    //                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.medium_image_device}`
                    //             }
                    //         },
                    //     },
                    //     small_image_device: {
                    //         needs: {
                    //             small_image_device: true,
                    //         },
                    //         compute(src) {
                    //             if (src.small_image_device != null && src.small_image_device != '' && src.small_image_device != undefined) {
                    //                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.small_image_device}`
                    //             }
                    //         },
                    //     },
                    // },
                    productCategory: {
                        image: {
                            needs: {
                                image: true,
                            },
                            compute(src) {
                                if (src.image != null && src.image != '' && src.image != undefined && src.image !== "undefined") {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}/${src.image}`
                                }
                                else {
                                    return ""
                                }
                            },
                        },
                        name: {
                            needs: {
                                name: true,
                            },
                            compute(data) {
                                return data?.name.replace('&amp;', '&');
                            }
                        }
                    },
                    productImage: {
                        src: {
                            needs: {
                                src: true,
                                product_id: true
                            },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined && src.src !== "undefined") {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                                else {
                                    return ""
                                }
                            },
                        },
                    },
                    productTermImage: {
                        image: {
                            needs: {
                                image: true,
                            },
                            compute(term) {
                                if (term.image != null && term.image != '' && term.image != undefined && term.image !== "undefined") {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/attributes/terms/${term.image}`
                                } else {
                                    return ""
                                }
                            }
                        }
                    },
                    productAttribute: {
                        name: {
                            needs: { name: true },
                            compute(attr) {
                                return attr?.name.replace('&amp;', '&');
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
                    }

                },
            })

            let res: any = await prisma1.pages.findFirst({
                where: {
                    slug: 'home'
                },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    description: true,
                    features_section: {
                        select: {
                            id: true,
                            title: true,
                            sub_title: true,
                            description: true,
                            // products: {
                            //     where: {
                            //         status_id: 1
                            //     },
                            //     select: {
                            //         id: true,
                            //         name: true,
                            //         price: true,
                            //         sale_price: true,
                            //         slug: true,
                            //         type: {
                            //             select: {
                            //                 id: true,
                            //                 title: true
                            //             }
                            //         },
                            //         variations: {
                            //             select: {
                            //                 id: true,
                            //                 price: true,
                            //                 sale_price: true
                            //             }
                            //         },
                            //         images: {
                            //             select: {
                            //                 name: true,
                            //                 src: true
                            //             }
                            //         }
                            //     }
                            // }
                        }
                    },
                    // best_seller_banners: {
                    //     where: {
                    //         is_active: true,
                    //     },
                    //     select: {
                    //         id: true,
                    //         large_image_device: true,
                    //         medium_image_device: true,
                    //         small_image_device: true
                    //     }
                    // },
                    page_metas: {
                        select: {
                            id: true,
                            key: true,
                            value: true
                        }
                    },
                    diff_leases: {
                        select: {
                            id: true,
                            title: true,
                            sub_title: true,
                            description: true,
                            categories: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    image: true,
                                }
                            }
                        }
                    }
                }
            });

            let featureProducts: any[] = await prisma1.featuredProducts.findMany({
                orderBy: {
                    rank: "asc"
                },
                take: 8,
                select: {
                    id: true,
                    rank: true,
                    product_details: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            rating_count: true,
                            stock_quantity: true,
                            average_rating: true,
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
                                    stock_status: true,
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
                                    attributes: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true,
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            });

            let allFeatureProducts: any[] = [];
            // if (featureProducts && featureProducts?.length) {
            //     // console.log('featureProducts?.length ', featureProducts?.length)
            //     // for (let feature of featureProducts) {
            //     for (let product of featureProducts) {
            //         if (product && product?.feature_product && product?.feature_product?.variations && product?.feature_product?.variations?.length) {
            //             if (product?.feature_product?.type?.title == "Simple Product") {
            //                 // product
            //                 product.feature_product.variations = []
            //             } else {
            //                 // convert string price to float price
            //                 const modPrice = product?.feature_product?.variations.map((item: any) => ({
            //                     ...item,
            //                     price: parseFloat(item.price ? item.price : "0"),
            //                     sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
            //                     // sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : item.discount_amount : "0")
            //                 }));

            //                 modPrice.sort((a: any, b: any) => {
            //                     let aa: number;
            //                     let bb: number;
            //                     if (a?.sale_price) {
            //                         aa = a?.sale_price
            //                     } else {
            //                         aa = a?.price
            //                     };

            //                     if (b?.sale_price) {
            //                         bb = b?.sale_price
            //                     } else {
            //                         bb = b?.price
            //                     };
            //                     return aa - bb;
            //                 })

            //                 if (modPrice && modPrice?.length) {
            //                     const productsWithNonZeroPrice = modPrice.filter((modPrice: any) => modPrice.price !== 0);
            //                     product.feature_product.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
            //                     product.feature_product.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";

            //                 }
            //                 // console.log('modPrice: ', modPrice)
            //             }

            //             // rating calculation
            //             let rating = 0;
            //             let getProductRatingData = await prisma.userReview.findMany({
            //                 where: {
            //                     product_id: product?.feature_product?.id,
            //                     review_status: "ACTIVATED"
            //                 },
            //                 select: {
            //                     item_rating: true
            //                 }
            //             });

            //             if (getProductRatingData.length) {
            //                 let ratingCul = 0;
            //                 for (let rating of getProductRatingData) {
            //                     ratingCul += +rating?.item_rating;
            //                 }

            //                 rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

            //                 product.feature_product.rating_count = +(rating).toFixed(1);
            //             }

            //             allFeatureProducts.push(product?.feature_product);
            //         }

            //         let variation_low_price = 0;

            //         // modify variation
            //         if (product && product?.feature_product && product?.feature_product?.variations) {
            //             let allVaraition = await Promise.all(product.feature_product.variations.map(async (v: any) => {
            //                 if (variation_low_price == 0 || variation_low_price > +(v?.price)) {
            //                     variation_low_price = +(v?.price);
            //                 }

            //                 let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

            //                     let options = await prisma.productVariationToProductTerm.findMany({
            //                         where: {
            //                             product_variation_id: v!.id,
            //                             attribute_variation_id: a.id
            //                         },
            //                         select: {
            //                             term: {
            //                                 select: {
            //                                     id: true,
            //                                     name: true,
            //                                     slug: true
            //                                 }
            //                             }
            //                         }
            //                     });

            //                     let customOptions: { id: bigint; name: string; slug: string }[] = [];

            //                     options.map((op: any) => {
            //                         customOptions.push({
            //                             id: op.term.id,
            //                             name: op.term.name,
            //                             slug: op.term.slug
            //                         });
            //                     })

            //                     // console.log('variationOption:: ', customOptions)
            //                     // a.options = customOptions;
            //                     if (customOptions && customOptions.length) {
            //                         // a.option = customOptions && customOptions[0] && customOptions[0]['name'];
            //                         a.option = customOptions[0]['name'];
            //                     } else {
            //                         a.option = ""
            //                     }

            //                     delete a.options;

            //                     return a;
            //                 }));

            //                 v!.attributes = attributes;
            //                 // console.log(v);
            //                 return v;
            //             }));

            //             product.feature_product.variations = allVaraition;
            //         }

            //     }
            //     // }
            // }
            if (featureProducts && featureProducts?.length) {
                for (let product of featureProducts) {
                    if (product?.product_details && Object.keys(product?.product_details).length != 0) {
                        // console.log("product?.product_details", product?.product_details);

                        if (product?.product_details?.variations && product?.product_details?.variations?.length) {
                            if (product?.product_details?.type?.title == "Simple Product") {
                                product.product_details.variations = []
                            }
                            if (product?.bundle_enable === false) {
                                product.bundle = []
                            }
                            else {
                                // convert string price to float price
                                const modPrice = product?.product_details?.variations.map(item => ({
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
                                    product.product_details.price = modPrice[0]?.price ? modPrice[0]?.price : 0;
                                    product.product_details.sale_price = modPrice[0]?.sale_price ? `${modPrice[0]?.sale_price}` : "";

                                }
                            }
                        }
                    }
                    let variation_low_price = 0;

                    // modify variation
                    if (product && product?.product_details && product?.product_details?.variations) {
                        let allVaraition = await Promise.all(product.product_details.variations.map(async (v: any) => {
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
                                if (customOptions && customOptions.length) {
                                    a.option = customOptions[0]['name'];
                                } else {
                                    a.option = ""
                                }

                                delete a.options;

                                return a;
                            }));

                            v!.attributes = attributes;
                            // console.log(v);
                            return v;
                        }));

                        product.product_details.variations = allVaraition;
                    }
                    if (product?.product_details && product?.product_details?.status && product?.product_details?.status?.title == 'Published') {
                        let rating = 0;
                        let getProductRatingData = await prisma.userReview.findMany({
                            where: {
                                product_id: product?.product_details?.id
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

                            product.product_details.rating_count = +(rating).toFixed(1);
                        }

                        allFeatureProducts.push(product);
                    }
                    if (product?.product_details?.bundle_enable === true && product?.product_details?.bundle && product?.product_details?.bundle.length) {
                        for (const bundles of product?.product_details?.bundle) {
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
                    else {
                        product.product_details.bundle = []
                    }
                }
            }


            // console.log('resss:: ', res?.diff_leases)

            // let totalCategoryItem = await prisma1.productCategory.count();
            // let totalDataPerPage = 10;
            // let totalPage = +(Math.round(totalCategoryItem / totalDataPerPage));

            // let customSkip = this.getRandomInt(0, totalPage);
            // console.log('cus:: ', customSkip);


            // result.sort((a: any, b: any) => {
            //     return a.price - b.price;
            // });

            // if(Object.keys(res).length !=0)
            // if (res && res?.features_section) {
            //     for (let feature of res?.features_section) {
            //         for (let product of feature?.products) {
            //             if (product?.variations && product?.variations?.length) {
            //                 if (product?.type?.title == "Simple Product") {
            //                     product.variations = []
            //                 } else {
            //                     // convert string price to float price
            //                     const modPrice = product?.variations.map(item => ({
            //                         ...item,
            //                         price: parseFloat(item.price ? item.price : "0"),
            //                         sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
            //                     }));

            //                     modPrice.sort((a: any, b: any) => {
            //                         let aa: number;
            //                         let bb: number;
            //                         if (a?.sale_price) {
            //                             aa = a?.sale_price
            //                         } else {
            //                             aa = a?.price
            //                         };

            //                         if (b?.sale_price) {
            //                             bb = b?.sale_price
            //                         } else {
            //                             bb = b?.price
            //                         };
            //                         return aa - bb;
            //                     })

            //                     if (modPrice && modPrice?.length) {
            //                         const productsWithNonZeroPrice = modPrice.filter(modPrice => modPrice.price !== 0);
            //                         product.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
            //                         product.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";

            //                     }
            //                     // console.log('modPrice: ', modPrice)
            //                 }
            //             }
            //         }
            //     }
            // }

            let categories = await prisma1.productCategory.findMany({
                // skip: +customSkip,
                // take: totalDataPerPage,
                where: {
                    show_home_page: true
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    image: true
                }
            });
            let homeCategories = await prisma1.showHomePageCategory.findMany({
                orderBy: {
                    rank: "asc"
                },
                select: {
                    id: true,
                    rank: true,
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            image: true,
                        }
                    }
                }
            });
            const formattedCategories = homeCategories
                .map(item => item.category)
                .filter(Boolean)
                .map(category => ({
                    id: category.id.toString(),
                    name: category.name,
                    slug: category.slug,
                    ...(category.image && { image: category.image })
                }));

            // console.log("formattedCategories >>>", formattedCategories);


            // Get All Brand For Populer Brand
            let terms: any = await prisma1.productAttribute.findFirst({
                where: {
                    slug: "brand",
                },
                select: {
                    id: true,
                    options: {
                        orderBy: {
                            term_rank: "asc"
                        },
                        where: {
                            show_home_page: true,
                        },
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            description: true,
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

            let popularBrands: any = await prisma1.popularAttributes.findMany({
                orderBy: {
                    rank: "asc"
                },
                select: {
                    id: true,
                    rank: true,
                    productAttributeTerm: {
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
            const formattedBrands = popularBrands.map((item: any) => ({
                id: item.productAttributeTerm.id,
                rank: item.productAttributeTerm.rank,
                name: item.productAttributeTerm.name,
                slug: item.productAttributeTerm.slug,
                productTermImage: item.productAttributeTerm.productTermImage
            }));


            // if (featureProducts?.length) {
            //     for (let i = 0; i < featureProducts.length; i++) {

            //         // rating calculation
            //         let rating = 0;
            //         let getProductRatingData = await prisma.userReview.findMany({
            //             where: {
            //                 product_id: featureProducts[i]?.feature_product?.id
            //             },
            //             select: {
            //                 item_rating: true
            //             }
            //         });

            //         if (getProductRatingData.length) {
            //             let ratingCul = 0;
            //             for (let rating of getProductRatingData) {
            //                 ratingCul += +rating?.item_rating;
            //             }

            //             rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

            //             featureProducts[i].feature_product.rating_count = +(rating).toFixed(1);
            //         }

            //         allFeatureProducts.push(featureProducts[i]?.feature_product);
            //         // const d = { ...featureProducts[i] };
            //         // d['product'] = d['feature_product'];
            //         // delete d['feature_product'];
            //         // featureProducts[i] = d;
            //     }
            // }

            // let d: any = { ...res };

            // console.log('dddddddddddddddddddddd:: ', d);
            allFeatureProducts = featureProducts.map(p => p.product_details);
            if (res && res?.id && featureProducts?.length) {
                let d = { ...res };
                d['features_section'][0]['products'] = allFeatureProducts;
                res = d;
                // res['features_section'][0]['products'] = allFeatureProducts;
            }



            // let terms = await prisma.productAttributeTerm.findMany({
            //     where: {
            //         show_home_page: true
            //     },
            //     select: {
            //         id: true,
            //         name: true,
            //         description: true
            //     }
            // });

            let testimonials = await prisma.testimonial.findMany({
                select: {
                    id: true,
                    title: true,
                    description: true,
                    rating: true,
                    customer: {
                        select: {
                            first_name: true,
                            last_name: true
                        }
                    },
                }
            });


            // return service_success({ ...res, explore_categories_lists: formattedCategories, popular_brand_values: (terms && terms['options'] && terms['options'].length) ? terms['options'] : [], our_stories: testimonials });
            return service_success({ ...res, explore_categories_lists: formattedCategories, popular_brand_values: formattedBrands, our_stories: testimonials });
        } catch (error) {
            return service_error(error);
        }
    }

}

export default new HomePageService;