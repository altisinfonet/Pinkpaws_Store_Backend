import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import fs from "fs";
import path from "path";
import { Decimal } from "@prisma/client/runtime/library";
import orderService from "./order.service";
import { endOfDay, startOfDay } from "date-fns";

class BestSellingService {
    constructor() {
    }

    async updateHomepageBestSellingsService(payload: any) {
        try {
            const { type, product_id, rank } = payload;

            if (!['add', 'update', 'remove', 'remove_all'].includes(type)) {
                return service_error("Invalid operation type.");
            }

            if (type === 'remove_all') {
                await prisma.bestSellingProducts.deleteMany({});
                return service_success("All Best selling products removed.");
            }

            const existing = await prisma.bestSellingProducts.findUnique({
                where: { product_id },
            });

            if (type === 'add') {
                if (existing) return service_error("Product already exists.");

                const highest = await prisma.bestSellingProducts.findFirst({
                    orderBy: { rank: 'desc' },
                    select: { rank: true },
                });
                const highestRank = highest?.rank || 0;

                const newRank = Math.min(rank, highestRank + 1);

                await prisma.bestSellingProducts.updateMany({
                    where: { rank: { gte: newRank } },
                    data: { rank: { increment: 1 } },
                });

                const created = await prisma.bestSellingProducts.create({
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
                    await prisma.bestSellingProducts.updateMany({
                        where: {
                            rank: { gt: currentRank, lte: rank },
                        },
                        data: { rank: { decrement: 1 } },
                    });
                } else {
                    await prisma.bestSellingProducts.updateMany({
                        where: {
                            rank: { gte: rank, lt: currentRank },
                        },
                        data: { rank: { increment: 1 } },
                    });
                }

                const updated = await prisma.bestSellingProducts.update({
                    where: { product_id },
                    data: { rank },
                });

                return service_success(updated);
            }

            if (type === 'remove') {
                if (!existing) return service_error("Product not found.");

                const currentRank = existing.rank;

                await prisma.bestSellingProducts.delete({
                    where: { product_id },
                });

                await prisma.bestSellingProducts.updateMany({
                    where: { rank: { gt: currentRank } },
                    data: { rank: { decrement: 1 } },
                });

                return service_success("Best selling product removed and ranks updated.");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getAllBestSellingsService() {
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

            const bestSelling = await prisma1.bestSellingProducts.findMany({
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
                                orderBy: {
                                    main_image: "desc"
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
            return service_success(bestSelling);
        } catch (error) {
            return service_error(error);
        }
    }

    async getBestSellingsService(payload: { all: boolean, home?: boolean, page: any, rowsPerPage: any }, userId: bigint) {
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
                                // orderBy:{
                                //     main_image:"desc"
                                // },
                                orderBy: [
                                    { main_image: 'desc' },
                                    { display_rank: 'asc' }
                                ],
                                select: {
                                    name: true,
                                    src: true
                                }
                            },
                            variations: {
                                orderBy: {
                                    display_rank: 'asc'
                                },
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

            // Pagination
            if (payload?.all) {
                query.skip = (payload.page - 1) * payload.rowsPerPage;
                query.take = payload.rowsPerPage;
            } else {
                query.take = 8;
            }

            // OrderBy logic
            if (payload?.home) {
                query.orderBy = [
                    {
                        product_details: {
                            stock_status_id: "asc"
                        }
                    },
                    {
                        rank: "asc"
                    }
                ];
            } else {
                query.orderBy = {
                    rank: "asc"
                };
            }

            const rawProducts: any = await prisma1.bestSellingProducts.findMany(query);
            const res = await Promise.all(
                rawProducts.map(async (prod: any) => {
                    const isInWishlist = await prod?.product_details?.isInWishlist;
                    prod.product_details.isInWishlist = isInWishlist;
                    return prod
                })
            );

            let buy_get_qtys = await orderService.fetchBuyGetQtysList();
            if (res && buy_get_qtys?.length) {
                const now = new Date();
                (res as any[]).forEach(product => {
                    product.product_details.buyXGetY = null;
                    for (const offer of buy_get_qtys) {
                        const found = offer.inList.some((id: bigint | number | string) =>
                            id.toString() === product?.product_details?.id.toString()
                        );

                        if (found) {
                            const validFrom = offer?.valid_from ? startOfDay(new Date(offer.valid_from)) : startOfDay(new Date());
                            const validTo = offer?.valid_to ? endOfDay(new Date(offer.valid_to)) : endOfDay(new Date("9999-12-31T00:00:00Z"));
                            if (validFrom) validFrom.setHours(0, 0, 0, 0);

                            const isWithinDateRange =
                                (!validFrom || now >= validFrom) && (!validTo || now <= validTo);

                            if (isWithinDateRange) {
                                product.product_details.buyXGetY = {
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
                (res as any[]).forEach(product => {
                    product.product_details.buyXGetY = null;
                });
            }

            let filteredProducts = [];
            if (res && res?.length) {
                for (let details of res) {
                    if (details && Object.keys(details?.product_details).length !== 0 && details?.product_details?.variations && details?.product_details?.variations?.length) {
                        if (details?.product_details?.type?.title == "Simple Product") {
                            details.product_details.variations = []
                        }
                        if (details?.product_details?.bundle_enable === false) {
                            details.product_details.bundle = []
                        }
                        else {
                            // convert string price to float price
                            const modPrice = details?.product_details?.variations.map((item: any) => ({
                                ...item,
                                price: parseFloat(item.price ? item.price : "0"),
                                sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
                                // sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : item.discount_amount : "0")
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
                    if (details?.product_details?.bundle_enable === true && details?.product_details?.bundle && details?.product_details?.bundle.length) {
                        for (const bundles of details?.product_details?.bundle) {
                            console.log("bundles--->>>", bundles);

                            if (bundles?.discount_type && bundles?.amount) {
                                if (bundles?.discount_type === "parsentage") {
                                    const discount = bundles?.amount
                                    const price = bundles?.Product?.price
                                    const discount_amount = (price - (price * discount) / 100).toFixed(2)
                                    bundles.Product.sale_price = discount_amount
                                    bundles.Product.discount_amount = new Decimal(discount_amount)
                                    console.log("bundles.Product.discount_amount--->>>", bundles.Product.discount_amount);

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
                        details.product_details.bundle = []
                    }
                }

                for (let product of res) {
                    if (product?.product_details && product?.product_details?.status && product?.product_details?.status?.title == 'Published') {

                        // rating calculation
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
                            //console.log("rating is -------->>>>",rating)

                            //product.products.rating_count = +(rating).toFixed(1);
                            if (product && product.products) {
                                product.products.rating_count = +rating.toFixed(1);
                            } else {
                                console.error("product or product.products is undefined", product);
                            }
                        }


                        filteredProducts.push(product);
                        //console.log('filteredProducts', filteredProducts)
                    }
                }
            }

            const data = payload?.all ? { products: filteredProducts, previous_page: payload?.page } : res
            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }

    async createBestSellingRankServiceMigration() {
        try {

            const totalRank = await prisma.bestSellingRank.count();
            // console.log('rank: ', totalRank);

            const res = await prisma.bestSellingRank.create({
                data: {
                    ranking: totalRank + 1
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async createBestSellingRankService(payload: Prisma.BestSellingProductCreateManyInput) {
        try {

            const totalRank = await prisma.bestSellingRank.count();
            console.log('rank: ', totalRank);


            let res = null;
            if (totalRank > 0) {

                let getRankId = await prisma.bestSellingRank.findFirst({
                    where: {
                        ranking: totalRank
                    },
                    select: {
                        id: true,
                        ranking: true
                    }
                });

                const fetchBestSellingProductDetails = await prisma.bestSellingProduct.findFirst({
                    where: {
                        best_selling_rank_id: getRankId?.id
                    },
                    select: {
                        product_id: true
                    }
                });

                console.log('fetchBestSellingProductDetails: ', fetchBestSellingProductDetails);

                const productId = fetchBestSellingProductDetails && fetchBestSellingProductDetails?.product_id ? fetchBestSellingProductDetails?.product_id : null;

                if (productId) {
                    res = await prisma.bestSellingRank.create({
                        data: {
                            ranking: totalRank + 1
                        }
                    })
                } else {
                    res = {
                        id: getRankId?.id
                    }
                }

                // if (productId == undefined || productId == null) {
                //     return service_error('Sorry, We can not fulfill your request.');
                // }
            } else {
                res = await prisma.bestSellingRank.create({
                    data: {
                        ranking: totalRank + 1
                    }
                })
            }

            const rank_Id = res && res?.id ? res?.id : null;

            return service_success({ rank_id: rank_Id });
        } catch (error) {
            return service_error(error);
        }
    }

    async createBestSellingProductService(payload: Prisma.BestSellingProductCreateManyInput) {
        try {
            const res = await prisma.bestSellingProduct.create({
                data: {
                    product_id: payload?.product_id,
                    best_selling_rank_id: payload?.best_selling_rank_id,
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateBestSellingService(payload: { ranking_id: number, updated_ranking: number, best_selling_product_id: number, new_product_id: number }) {
        try {
            // const rankIdCountFromProduct = await prisma.newArrivalProduct.count({
            //     where: {
            //         new_arrival_rank_id: payload?.ranking_id
            //     }
            // });

            if (payload?.ranking_id && payload?.updated_ranking) {
                const newRankIdCount = await prisma.bestSellingRank.count({
                    where: {
                        id: payload?.ranking_id
                    }
                })

                const newRankingCount = await prisma.bestSellingRank.count({
                    where: {
                        ranking: payload?.updated_ranking
                    }
                });

                if (newRankingCount) {
                    if (newRankIdCount) {
                        const rankData = await prisma?.bestSellingRank.findFirst({
                            where: {
                                id: payload?.ranking_id
                            },
                            select: {
                                id: true,
                                ranking: true,
                                product: {
                                    select: {
                                        product_id: true
                                    }
                                }
                            }
                        });

                        if (+(rankData?.ranking!) == +(payload?.updated_ranking)) {
                            return service_success(null);
                        } else {
                            const fetchUpdatedRankId = await prisma.bestSellingRank.findFirst({
                                where: {
                                    ranking: payload?.updated_ranking
                                }
                            });

                            const updatedRankId = fetchUpdatedRankId?.id; //

                            const fetchUpdateRankDetails = await prisma.bestSellingProduct.findFirst({
                                where: {
                                    best_selling_rank_id: updatedRankId
                                },
                                select: {
                                    product_id: true
                                }
                            });

                            const updatedProductId = fetchUpdateRankDetails?.product_id; //


                            if (updatedProductId == undefined || updatedProductId == null) {
                                return service_error('Sorry, Swaping is not possible.');
                            }

                            const firstRankId = payload?.ranking_id;
                            const firstRankProductId = rankData?.product?.product_id;

                            for (let rankId of [firstRankId, updatedRankId]) {
                                await prisma.bestSellingProduct.delete({
                                    where: {
                                        best_selling_rank_id: rankId
                                    }
                                })
                            }

                            const addData = await prisma.bestSellingProduct.createMany({
                                data: [
                                    { best_selling_rank_id: firstRankId, product_id: updatedProductId! },
                                    { best_selling_rank_id: updatedRankId!, product_id: firstRankProductId! },
                                ]
                            });

                            // const productData = await prisma.newArrivalProduct.findFirst({
                            //     where: {
                            //         new_arrival_rank_id: payload?.ranking_id
                            //     },
                            //     select: {
                            //         product_id: true
                            //     }
                            // });

                            // console.log('productId: ', productData)
                            return service_success(addData);
                        }
                    } else {
                        return service_error('This rank id is not available');
                    }
                } else {
                    return service_error('This ranking is not available');
                }
            } else if (payload?.best_selling_product_id && payload?.new_product_id) {

                const isProductExist = await prisma.bestSellingProduct.count({
                    where: {
                        product_id: payload?.new_product_id
                    }
                })

                if (isProductExist) {
                    return service_error("This product is already exist!");
                } else {
                    let updateProduct = await prisma.bestSellingProduct.update({
                        where: {
                            best_selling_rank_id: payload?.best_selling_product_id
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

    async deleteAllForMigrations() {
        try {
            await prisma.bestSellingProduct.deleteMany();
            await prisma.bestSellingRank.deleteMany();
            return service_success(true);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteBestSellingByIdService(best_selling_rank_id: number) {
        try {

            let res = await prisma.bestSellingProduct.delete({
                where: {
                    best_selling_rank_id: best_selling_rank_id
                }
            })



            // const productCount = await prisma.bestSellingProduct.count({
            //     where: {
            //         best_selling_rank_id: best_selling_rank_id
            //     }
            // });

            // let res = null;
            // if (productCount) {
            //     return service_error("Sorry, You won't delete this.")
            // } else {
            //     res = await prisma.bestSellingRank.delete({
            //         where: {
            //             id: best_selling_rank_id
            //         }
            //     })
            // }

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

    async getBestSellingService(payload: { page: number, rowsPerPage: number, all: boolean }) {
        try {
            let query = {};
            if (payload?.all) {
                query = {
                    orderBy: {
                        ranking: "asc"
                    },
                    select: {
                        id: true,
                        ranking: true,
                        product: {
                            select: {
                                products: {
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true,
                                        images: true,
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
                }
            } else {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    orderBy: {
                        ranking: "asc"
                    },
                    select: {
                        id: true,
                        ranking: true,
                        product: {
                            select: {
                                products: {
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true,
                                        images: true,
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
                    }
                },
            })

            const res = await prisma1.bestSellingRank.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getBestSellingByIdService(new_arrival_id: number) {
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

            const res = await prisma1.bestSellingProduct.findFirst({
                where: {
                    best_selling_rank_id: +(new_arrival_id)
                },
                select: {
                    id: true,
                    best_selling_rank_id: true,
                    product_details: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            rating_count: true,
                            images: true,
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

    // client side
    // async getBestSellingsService(payload: { all: boolean, page: any, rowsPerPage: any }) {
    //     try {
    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 productImage: {
    //                     src: {
    //                         needs: { src: true, product_id: true },
    //                         compute(src) {
    //                             if (src.src != null && src.src != '' && src.src != undefined) {
    //                                 const localPath = path.join(`${process.env.PRODUCT_IMAGE_PATH}`, `${src.product_id}`, src.src);
    //                                 if (!fs.existsSync(localPath)) {
    //                                     return ``;
    //                                 }

    //                                 return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
    //                             } else {
    //                                 return ``;
    //                             }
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
    //                     products: {
    //                         select: {
    //                             id: true,
    //                             name: true,
    //                             slug: true,
    //                             price: true,
    //                             sale_price: true,
    //                             stock_quantity: true,
    //                             discount_amount: true,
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
    //                                     sale_price: true,
    //                                     discount_amount: true,
    //                                     stock_quantity: true,
    //                                     attributes: {
    //                                         select: {
    //                                             id: true,
    //                                             name: true,
    //                                             slug: true,
    //                                             options: {
    //                                                 select: {
    //                                                     id: true,
    //                                                     name: true
    //                                                 }
    //                                             }
    //                                         }
    //                                     }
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
    //                     products: {
    //                         select: {
    //                             id: true,
    //                             name: true,
    //                             slug: true,
    //                             price: true,
    //                             sale_price: true,
    //                             stock_quantity: true,
    //                             discount_amount: true,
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
    //                                     sale_price: true,
    //                                     discount_amount: true,
    //                                     stock_quantity: true,
    //                                     attributes: {
    //                                         select: {
    //                                             id: true,
    //                                             name: true,
    //                                             slug: true,
    //                                             options: {
    //                                                 select: {
    //                                                     id: true,
    //                                                     name: true
    //                                                 }
    //                                             }
    //                                         }
    //                                     }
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
    //                 if (details && Object.keys(details?.products).length !== 0 && details?.products?.variations && details?.products?.variations?.length) {
    //                     if (details?.products?.type?.title == "Simple Product") {
    //                         details.products.variations = []
    //                     } else {
    //                         // convert string price to float price
    //                         const modPrice = details?.products?.variations.map((item: any) => ({
    //                             ...item,
    //                             price: parseFloat(item.price ? item.price : "0"),
    //                             sale_price: parseFloat(item.sale_price ? item.sale_price : "0")
    //                             // sale_price: parseFloat(item.sale_price ? (+item.sale_price > +item.discount_amount) ? item.sale_price : item.discount_amount : "0")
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
    //                             details.products.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
    //                             details.products.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";

    //                         }
    //                         // console.log('modPrice: ', modPrice)
    //                     }
    //                 }

    //                 let variation_low_price = 0;

    //                 // modify variation
    //                 if (details && details?.products && details?.products?.variations) {
    //                     let allVaraition = await Promise.all(details.products.variations.map(async (v: any) => {
    //                         if (variation_low_price == 0 || variation_low_price > +(v?.price)) {
    //                             variation_low_price = +(v?.price);
    //                         }

    //                         let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

    //                             let options = await prisma.productVariationToProductTerm.findMany({
    //                                 where: {
    //                                     product_variation_id: v!.id,
    //                                     attribute_variation_id: a.id
    //                                 },
    //                                 select: {
    //                                     term: {
    //                                         select: {
    //                                             id: true,
    //                                             name: true,
    //                                             slug: true
    //                                         }
    //                                     }
    //                                 }
    //                             });

    //                             let customOptions: { id: bigint; name: string; slug: string }[] = [];

    //                             options.map((op: any) => {
    //                                 customOptions.push({
    //                                     id: op.term.id,
    //                                     name: op.term.name,
    //                                     slug: op.term.slug
    //                                 });
    //                             })

    //                             // console.log('variationOption:: ', customOptions)
    //                             // a.options = customOptions;
    //                             if (customOptions && customOptions.length) {
    //                                 // a.option = customOptions && customOptions[0] && customOptions[0]['name'];
    //                                 a.option = customOptions[0]['name'];
    //                             } else {
    //                                 a.option = ""
    //                             }

    //                             delete a.options;

    //                             return a;
    //                         }));

    //                         v!.attributes = attributes;
    //                         // console.log(v);
    //                         return v;
    //                     }));

    //                     details.products.variations = allVaraition;
    //                 }
    //             }

    //             for (let product of res) {
    //                 if (product?.products && product?.products?.status && product?.products?.status?.title == 'Published') {

    //                     // rating calculation
    //                     let rating = 0;
    //                     let getProductRatingData = await prisma.userReview.findMany({
    //                         where: {
    //                             product_id: product?.products?.id
    //                         },
    //                         select: {
    //                             item_rating: true
    //                         }
    //                     });

    //                     if (getProductRatingData.length) {
    //                         let ratingCul = 0;
    //                         for (let rating of getProductRatingData) {
    //                             ratingCul += +rating?.item_rating;
    //                         }

    //                         rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);

    //                         product.products.rating_count = +(rating).toFixed(1);
    //                     }


    //                     filteredProducts.push(product);
    //                     // console.log('filteredProducts', filteredProducts)
    //                 }
    //             }
    //         }

    //         const data = payload?.all ? { products: filteredProducts, previous_page: payload?.page } : res
    //         return service_success(data);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

}

export default new BestSellingService;