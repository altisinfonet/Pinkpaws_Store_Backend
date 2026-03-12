import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";

class BestSellingService {
    constructor() {
    }

    async createFeatureSeactionRankService(payload: Prisma.BestSellingProductCreateManyInput) {
        try {


            const totalRank = await prisma.featureSectionProduct.count();
            console.log('rank: ', totalRank);


            let res = null;
            if (totalRank > 0) {

                let getFeatureSectionProductData = await prisma.featureSectionProduct.findFirst({
                    where: {
                        feature_rank: totalRank
                    },
                    select: {
                        id: true,
                        feature_rank: true,
                        product_id: true
                    }
                });

                console.log('getFeatureSectionData: ', getFeatureSectionProductData);

                const productId = getFeatureSectionProductData && getFeatureSectionProductData?.product_id ? getFeatureSectionProductData?.product_id : null;

                if (productId) {
                    res = await prisma.featureSectionProduct.create({
                        data: {
                            feature_rank: totalRank + 1,
                        }
                    })
                } else {
                    res = {
                        id: getFeatureSectionProductData?.id
                    }
                }

                // if (productId == undefined || productId == null) {
                //     return service_error('Sorry, We can not fulfill your request.');
                // }
            } else {
                res = await prisma.featureSectionProduct.create({
                    data: {
                        feature_rank: totalRank + 1,
                    }
                })
            }

            const rank_Id = res && res?.id ? res?.id : null;

            return service_success({ feature_product_id: rank_Id });
        } catch (error) {
            return service_error(error);
        }
    }

    async createFeatureSeactionProductService(payload: { product_id: number, feature_product_id: number }) {
        try {
            const res = await prisma.featureSectionProduct.update({
                where: {
                    id: payload?.feature_product_id
                },
                data: {
                    product_id: payload?.product_id,
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateFeatureSeactionService(payload: {
        // ranking_id: number, 
        // updated_ranking: number, 
        feature_product_id: number,
        new_product_id: number
    }) {
        try {
            if (payload?.feature_product_id && payload?.new_product_id) {

                const isProductExist = await prisma.featureSectionProduct.count({
                    where: {
                        product_id: payload?.new_product_id
                    }
                })

                if (isProductExist) {
                    return service_error("This product is already exist!");
                } else {
                    let updateProduct = await prisma.featureSectionProduct.update({
                        where: {
                            id: payload?.feature_product_id
                        },
                        data: {
                            product_id: payload?.new_product_id
                        }
                    });

                    if (updateProduct?.id) {
                        return service_success(updateProduct);
                    } else {
                        return service_error('something went to be wrong!')
                    }
                }
            } else {
                return service_error("please give data properly");
            }



        } catch (error) {
            return service_error(error);
        }
    }

    async deleteFeatureSeactionByIdService(feature_product_id: number) {
        try {
            let checkFeatureProductId = await prisma.featureSectionProduct.count({
                where: {
                    id: feature_product_id
                }
            });

            let res = null;
            if (checkFeatureProductId) {
                res = await prisma.featureSectionProduct.update({
                    where: {
                        id: feature_product_id
                    },
                    data: {
                        product_id: null
                    }
                })
            } else {
                service_error("Feature Product Id is not available!")
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // async deleteBestSellingByIdService(best_selling_rank_id: number) {
    //     try {
    //         const productCount = await prisma.bestSellingProduct.count({
    //             where: {
    //                 best_selling_rank_id: best_selling_rank_id
    //             }
    //         });

    //         let res = null;
    //         if (productCount) {
    //             return service_error("Sorry, You won't delete this.")
    //         } else {
    //             res = await prisma.bestSellingRank.delete({
    //                 where: {
    //                     id: best_selling_rank_id
    //                 }
    //             })
    //         }

    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getFeatureSeactionService(payload: { page: number, rowsPerPage: number, all: boolean }) {
        try {
            let query = {};
            if (payload?.all) {
                query = {
                    orderBy: {
                        feature_rank: "asc"
                    },
                    select: {
                        id: true,
                        ranking: true,
                        feature_product: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                images: {
                                    select: {
                                        id: true,
                                        name: true,
                                        alt: true,
                                        src: true,
                                    }
                                },
                                // images: {
                                // where: {
                                //     main_image: true
                                // }
                                // },
                                price: true,
                                rating_count: true,
                                average_rating: true,
                                sale_price: true
                            }

                        }
                    }
                }
            } else {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    orderBy: {
                        feature_rank: "asc"
                    },
                    select: {
                        id: true,
                        ranking: true,
                        feature_product: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                images: {
                                    select: {
                                        id: true,
                                        name: true,
                                        alt: true,
                                        src: true,
                                    }
                                },
                                // images: {
                                // where: {
                                //     main_image: true
                                // }
                                // },
                                price: true,
                                rating_count: true,
                                average_rating: true,
                                sale_price: true
                            }

                        }
                    }
                }
            }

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
                    featureSectionProduct: {
                        ranking: {
                            needs: { feature_rank: true },
                            compute(item) {
                                return `${item?.feature_rank}`
                            },
                        }
                    }
                },
            })

            const res: any[] = await prisma1.featureSectionProduct.findMany(query);
            if (res?.length) {
                for (let i = 0; i < res.length; i++) {
                    const d = { ...res[i] };
                    d['product'] = { product_details: d['feature_product'] };
                    delete d['feature_product'];
                    res[i] = d;
                }
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getFeatureSeactionByIdService(offer_id: number) {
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
                    }
                },
            })

            const res = await prisma1.featureSectionProduct.findFirst({
                where: {
                    id: +(offer_id)
                },
                select: {
                    id: true,
                    feature_rank: true,
                    feature_product: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            rating_count: true,
                            images: {
                                select: {
                                    id: true,
                                    name: true,
                                    alt: true,
                                    src: true
                                }
                            },
                            variations: {
                                select: {
                                    id: true
                                }
                            }
                            // images: {
                            // where: {
                            //     main_image: true
                            // }
                            // }
                        }
                    },
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateHomepageFeatureProductsService(payload: any) {
        try {
            const { type, product_id, rank } = payload;

            if (!['add', 'update', 'remove', 'remove_all'].includes(type)) {
                return service_error("Invalid operation type.");
            }

            if (type === 'remove_all') {
                await prisma.featuredProducts.deleteMany({});
                return service_success("All new arrival products removed.");
            }

            const existing = await prisma.featuredProducts.findUnique({
                where: { product_id },
            });

            if (type === 'add') {
                if (existing) return service_error("Product already exists.");

                const highest = await prisma.featuredProducts.findFirst({
                    orderBy: { rank: 'desc' },
                    select: { rank: true },
                });
                const highestRank = highest?.rank || 0;

                const newRank = Math.min(rank, highestRank + 1);

                await prisma.featuredProducts.updateMany({
                    where: { rank: { gte: newRank } },
                    data: { rank: { increment: 1 } },
                });

                const created = await prisma.featuredProducts.create({
                    data: { product_id, rank: newRank },
                });

                return service_success(created);
            }

            if (type === 'update') {
                if (!existing) return service_error("Product not found.");
                const currentRank = existing.rank;

                if (currentRank === rank) {
                    return service_error("Rank already set.");
                }

                if (currentRank < rank) {
                    await prisma.featuredProducts.updateMany({
                        where: {
                            rank: { gt: currentRank, lte: rank },
                        },
                        data: { rank: { decrement: 1 } },
                    });
                } else {
                    await prisma.featuredProducts.updateMany({
                        where: {
                            rank: { gte: rank, lt: currentRank },
                        },
                        data: { rank: { increment: 1 } },
                    });
                }

                const updated = await prisma.featuredProducts.update({
                    where: { product_id },
                    data: { rank },
                });

                return service_success(updated);
            }

            if (type === 'remove') {
                if (!existing) return service_error("Product not found.");

                const currentRank = existing.rank;

                await prisma.featuredProducts.delete({
                    where: { product_id },
                });

                await prisma.featuredProducts.updateMany({
                    where: { rank: { gt: currentRank } },
                    data: { rank: { decrement: 1 } },
                });

                return service_success("New arrival removed and ranks updated.");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getFeatureProductsService() {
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
                    }
                },
            })

            const newArrivals = await prisma1.featuredProducts.findMany({
                orderBy: {
                    rank: "asc"
                },
                select: {
                    id: true,
                    rank: true,
                    product_details: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            images: {
                                orderBy:{
                                    main_image:"desc"
                                },
                                select: {
                                    name: true,
                                    src: true,
                                    main_image: true
                                }
                            },
                        }
                    },
                    created_at: true
                }
            })
            return service_success(newArrivals);
        } catch (error) {
            return service_error(error);
        }
    }

    // client side
    // async getBestSellingsService(payload: { all: boolean, page: any, rowsPerPage: any }) {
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
    //                 }
    //             },
    //         })

    //         let query = {};
    //         if (payload?.all) {
    //             query = {
    //                 skip: (payload?.page - 1) * payload?.rowsPerPage,
    //                 take: payload?.rowsPerPage,
    //                 // where: {
    //                 //     status_id: 1
    //                 // },
    //                 select: {
    //                     id: true,
    //                     best_selling_rank_id: true,
    //                     product_details: {
    //                         select: {
    //                             id: true,
    //                             name: true,
    //                             slug: true,
    //                             price: true,
    //                             sale_price: true,
    //                             rating_count: true,
    //                             type: {
    //                                 select: {
    //                                     id: true,
    //                                     title: true
    //                                 }
    //                             },
    //                             status: {
    //                                 select: {
    //                                     id: true,
    //                                     title: true,
    //                                 }
    //                             },
    //                             images: {
    //                                 select: {
    //                                     name: true,
    //                                     src: true
    //                                 }
    //                             },
    //                             variations: {
    //                                 select: {
    //                                     id: true,
    //                                     price: true,
    //                                     sale_price: true
    //                                 }
    //                             }
    //                             // images: {
    //                             //     where: {
    //                             //         main_image: true
    //                             //     }
    //                             // }
    //                         }
    //                     },
    //                 }
    //             }
    //         } else {
    //             query = {
    //                 // where: {
    //                 //     status_id: 1
    //                 // },
    //                 orderBy: {
    //                     id: "asc"
    //                 },
    //                 take: 8,
    //                 select: {
    //                     id: true,
    //                     best_selling_rank_id: true,
    //                     product_details: {
    //                         select: {
    //                             id: true,
    //                             name: true,
    //                             slug: true,
    //                             price: true,
    //                             sale_price: true,
    //                             rating_count: true,
    //                             type: {
    //                                 select: {
    //                                     id: true,
    //                                     title: true
    //                                 }
    //                             },
    //                             status: {
    //                                 select: {
    //                                     id: true,
    //                                     title: true,
    //                                 }
    //                             },
    //                             images: {
    //                                 select: {
    //                                     name: true,
    //                                     src: true
    //                                 }
    //                             },
    //                             variations: {
    //                                 select: {
    //                                     id: true,
    //                                     price: true,
    //                                     sale_price: true
    //                                 }
    //                             }
    //                             // images: {
    //                             //     where: {
    //                             //         main_image: true
    //                             //     }
    //                             // }
    //                         }
    //                     },
    //                 }
    //             }
    //         }

    //         const res: any = await prisma1.bestSellingProduct.findMany(query);

    //         let filteredProducts = [];
    //         if (res && res?.length) {
    //             for (let details of res) {
    //                 if (details && Object.keys(details?.product_details).length !== 0 && details?.product_details?.variations && details?.product_details?.variations?.length) {
    //                     if (details?.product_details?.type?.title == "Simple Product") {
    //                         details.product_details.variations = []
    //                     } else {
    //                         // convert string price to float price
    //                         const modPrice = details?.product_details?.variations.map((item: any) => ({
    //                             ...item,
    //                             price: parseFloat(item.price ? item.price : "0"),
    //                             sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
    //                         }));

    //                         modPrice.sort((a: any, b: any) => {
    //                             let aa: number;
    //                             let bb: number;
    //                             if (a?.sale_price) {
    //                                 aa = a?.sale_price
    //                             } else {
    //                                 aa = a?.price
    //                             };

    //                             if (b?.sale_price) {
    //                                 bb = b?.sale_price
    //                             } else {
    //                                 bb = b?.price
    //                             };
    //                             return aa - bb;
    //                         })

    //                         if (modPrice && modPrice?.length) {
    //                             const productsWithNonZeroPrice = modPrice.filter((modPrice: any) => modPrice.price !== 0);
    //                             details.product_details.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
    //                             details.product_details.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";

    //                         }
    //                         // console.log('modPrice: ', modPrice)
    //                     }
    //                 }
    //             }

    //             for (let product of res) {
    //                 if (product?.product_details && product?.product_details?.status && product?.product_details?.status?.title == 'Published') {
    //                     filteredProducts.push(product);
    //                 }
    //             }
    //         }

    //         const data = payload?.all ? { products: filteredProducts, previous_page: payload?.page } : res
    //         return service_success(data);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }


    async featureProductsService(payload: { all: boolean, home?: boolean, page: any, rowsPerPage: any }, userId: bigint) {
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

            let query: any = {
                where: {
                    product_details: {
                        status_id: 1
                    }
                },
                select: {
                    id: true,
                    rank: true,
                    product_details: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            sale_price: true,
                            stock_quantity: true,
                            stock_status_id: true,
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
                            rating_count: true,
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
                            images: {
                                orderBy:{
                                    main_image:"desc"
                                },
                                select: {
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
                                    stock_status_id: true,
                                    stock_status: true,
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
                                    attributes: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true,
                                            options: {
                                                select: {
                                                    id: true,
                                                    name: true
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            isInWishlist: true,
                        }
                    }
                }
            };

            // Add pagination
            if (payload?.all) {
                query.skip = (payload?.page - 1) * payload?.rowsPerPage;
                query.take = payload?.rowsPerPage;
            } else {
                query.take = 8;
            }

            if (payload?.home) {
                query.orderBy = [
                    {
                        product_details: {
                            stock_status_id: "asc"
                        }
                    },
                    {
                        rank: 'asc'
                    },
                ];
            } else {
                query.orderBy = {
                    rank: 'asc'
                }
            }

            const rawProducts: any = await prisma1.featuredProducts.findMany(query);
            const res = await Promise.all(
                rawProducts.map(async (prod: any) => {
                    const isInWishlist = await prod?.product_details?.isInWishlist;
                    prod.product_details.isInWishlist = isInWishlist;
                    return prod
                })
            );
            let filteredProducts = [];
            if (res && res?.length) {
                for (let details of res) {
                    if (details && Object.keys(details?.product_details).length !== 0 &&
                        details?.product_details?.variations && details?.product_details?.variations?.length) {
                        if (details?.product_details?.type?.title == "Simple Product") {
                            details.product_details.variations = []
                        } else {
                            // convert string price to float price
                            const modPrice = details?.product_details?.variations.map((item: any) => ({
                                ...item,
                                price: parseFloat(item.price ? item.price : "0"),
                                // sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
                                sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : item.discount_amount : "0")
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
                                const productsWithNonZeroPrice = modPrice.filter((modPrice: any) => modPrice.price !== 0);
                                details.product_details.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
                                details.product_details.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";

                            }


                            // console.log('modPrice: ', modPrice)
                        }
                    }

                    let variation_low_price = 0;

                    // modify variation
                    if (details && details?.product_details && details?.product_details?.variations) {
                        let allVaraition = await Promise.all(details.product_details.variations.map(async (v: any) => {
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

                                delete a.options;

                                return a;
                            }));

                            v!.attributes = attributes;
                            // console.log(v);
                            return v;
                        }));

                        details.product_details.variations = allVaraition;
                    }
                }

                for (let product of res) {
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


                        filteredProducts.push(product);
                        // console.log('filteredProducts', filteredProducts)
                    }
                }
            }

            const data = payload?.all ? { products: filteredProducts, previous_page: payload?.page } : res
            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new BestSellingService;