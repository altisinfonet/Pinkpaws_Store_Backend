import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { Decimal } from "@prisma/client/runtime/library";
import orderService from "./order.service";
import { endOfDay, startOfDay } from "date-fns";

class OfferService {
    constructor() {
    }

    async createOfferRankService(payload: Prisma.BestSellingProductCreateManyInput) {
        try {

            const totalRank = await prisma.offer.count();
            console.log('rank: ', totalRank);


            let res = null;
            if (totalRank > 0) {

                let getOfferData = await prisma.offer.findFirst({
                    where: {
                        offer_rank: totalRank
                    },
                    select: {
                        id: true,
                        offer_rank: true,
                        product_id: true
                    }
                });

                console.log('getOfferData: ', getOfferData);

                const productId = getOfferData && getOfferData?.product_id ? getOfferData?.product_id : null;

                if (productId) {
                    res = await prisma.offer.create({
                        data: {
                            offer_rank: totalRank + 1,
                        }
                    })
                } else {
                    res = {
                        id: getOfferData?.id
                    }
                }

                // if (productId == undefined || productId == null) {
                //     return service_error('Sorry, We can not fulfill your request.');
                // }
            } else {
                res = await prisma.offer.create({
                    data: {
                        offer_rank: totalRank + 1,
                    }
                })
            }

            const rank_Id = res && res?.id ? res?.id : null;

            return service_success({ rank_id: rank_Id });
        } catch (error) {
            return service_error(error);
        }
    }

    async createOfferProductService(payload: { product_id: number, offer_rank_id: number }) {
        try {
            const res = await prisma.offer.update({
                where: {
                    id: payload?.offer_rank_id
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

    async updateOfferService(payload: {
        // ranking_id: number, 
        // updated_ranking: number, 
        offer_id: number,
        new_product_id: number
    }) {
        try {
            // const rankIdCountFromProduct = await prisma.newArrivalProduct.count({
            //     where: {
            //         new_arrival_rank_id: payload?.ranking_id
            //     }
            // });

            // if (payload?.ranking_id && payload?.updated_ranking) {
            //     const newRankIdCount = await prisma.bestSellingRank.count({
            //         where: {
            //             id: payload?.ranking_id
            //         }
            //     })

            //     const newRankingCount = await prisma.bestSellingRank.count({
            //         where: {
            //             ranking: payload?.updated_ranking
            //         }
            //     });

            //     if (newRankingCount) {
            //         if (newRankIdCount) {
            //             const rankData = await prisma?.bestSellingRank.findFirst({
            //                 where: {
            //                     id: payload?.ranking_id
            //                 },
            //                 select: {
            //                     id: true,
            //                     ranking: true,
            //                     product: {
            //                         select: {
            //                             product_id: true
            //                         }
            //                     }
            //                 }
            //             });

            //             if (+(rankData?.ranking!) == +(payload?.updated_ranking)) {
            //                 return service_success(null);
            //             } else {
            //                 const fetchUpdatedRankId = await prisma.bestSellingRank.findFirst({
            //                     where: {
            //                         ranking: payload?.updated_ranking
            //                     }
            //                 });

            //                 const updatedRankId = fetchUpdatedRankId?.id; //

            //                 const fetchUpdateRankDetails = await prisma.bestSellingProduct.findFirst({
            //                     where: {
            //                         best_selling_rank_id: updatedRankId
            //                     },
            //                     select: {
            //                         product_id: true
            //                     }
            //                 });

            //                 const updatedProductId = fetchUpdateRankDetails?.product_id; //


            //                 if (updatedProductId == undefined || updatedProductId == null) {
            //                     return service_error('Sorry, Swaping is not possible.');
            //                 }

            //                 const firstRankId = payload?.ranking_id;
            //                 const firstRankProductId = rankData?.product?.product_id;

            //                 for (let rankId of [firstRankId, updatedRankId]) {
            //                     await prisma.bestSellingProduct.delete({
            //                         where: {
            //                             best_selling_rank_id: rankId
            //                         }
            //                     })
            //                 }

            //                 const addData = await prisma.bestSellingProduct.createMany({
            //                     data: [
            //                         { best_selling_rank_id: firstRankId, product_id: updatedProductId! },
            //                         { best_selling_rank_id: updatedRankId!, product_id: firstRankProductId! },
            //                     ]
            //                 });

            //                 // const productData = await prisma.newArrivalProduct.findFirst({
            //                 //     where: {
            //                 //         new_arrival_rank_id: payload?.ranking_id
            //                 //     },
            //                 //     select: {
            //                 //         product_id: true
            //                 //     }
            //                 // });

            //                 // console.log('productId: ', productData)
            //                 return service_success(addData);
            //             }
            //         } else {
            //             return service_error('This rank id is not available');
            //         }
            //     } else {
            //         return service_error('This ranking is not available');
            //     }
            // } 
            if (payload?.offer_id && payload?.new_product_id) {

                const isProductExist = await prisma.offer.count({
                    where: {
                        product_id: payload?.new_product_id
                    }
                })

                if (isProductExist) {
                    return service_error("This product is already exist!");
                } else {
                    let updateProduct = await prisma.offer.update({
                        where: {
                            id: payload?.offer_id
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

    async deleteOfferByIdService(offer_id: number) {
        try {
            let res = await prisma.offer.update({
                where: {
                    id: offer_id
                },
                data: {
                    product_id: null
                }
            })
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

    async getOfferService(payload: { page: number, rowsPerPage: number, all: boolean }) {
        try {
            let query = {};
            if (payload?.all) {
                query = {
                    orderBy: {
                        offer_rank: "asc"
                    },
                    select: {
                        id: true,
                        ranking: true,
                        product_offer: {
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
                        offer_rank: "asc"
                    },
                    select: {
                        id: true,
                        ranking: true,
                        product_offer: {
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
                    offer: {
                        ranking: {
                            needs: { offer_rank: true },
                            compute(item) {
                                return `${item?.offer_rank}`
                            },
                        }
                    }
                },
            })

            const res: any[] = await prisma1.offer.findMany(query);
            if (res?.length) {
                for (let i = 0; i < res.length; i++) {
                    const d = { ...res[i] };
                    d['product'] = { product_details: d['product_offer'] };
                    delete d['product_offer'];
                    res[i] = d;
                }
            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getOfferByIdService(offer_id: number) {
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

            const res = await prisma1.offer.findFirst({
                where: {
                    id: +(offer_id)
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

    // client side
    async getBestSellingsService(payload: { all: boolean, page: any, rowsPerPage: any }) {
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

            let query = {};
            if (payload?.all) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    // where: {
                    //     status_id: 1
                    // },
                    select: {
                        id: true,
                        best_selling_rank_id: true,
                        product_details: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                price: true,
                                sale_price: true,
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
                                        title: true,
                                    }
                                },
                                images: {
                                    select: {
                                        name: true,
                                        src: true
                                    }
                                },
                                variations: {
                                    select: {
                                        id: true,
                                        price: true,
                                        sale_price: true
                                    }
                                }
                                // images: {
                                //     where: {
                                //         main_image: true
                                //     }
                                // }
                            }
                        },
                    }
                }
            } else {
                query = {
                    // where: {
                    //     status_id: 1
                    // },
                    orderBy: {
                        id: "asc"
                    },
                    take: 8,
                    select: {
                        id: true,
                        best_selling_rank_id: true,
                        product_details: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                price: true,
                                sale_price: true,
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
                                        title: true,
                                    }
                                },
                                images: {
                                    select: {
                                        name: true,
                                        src: true
                                    }
                                },
                                variations: {
                                    select: {
                                        id: true,
                                        price: true,
                                        sale_price: true
                                    }
                                }
                                // images: {
                                //     where: {
                                //         main_image: true
                                //     }
                                // }
                            }
                        },
                    }
                }
            }

            const res: any = await prisma1.bestSellingProduct.findMany(query);

            let filteredProducts = [];
            if (res && res?.length) {
                for (let details of res) {
                    if (details && Object.keys(details?.product_details).length !== 0 && details?.product_details?.variations && details?.product_details?.variations?.length) {
                        if (details?.product_details?.type?.title == "Simple Product") {
                            details.product_details.variations = []
                        } else {
                            // convert string price to float price
                            const modPrice = details?.product_details?.variations.map((item: any) => ({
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
                                const productsWithNonZeroPrice = modPrice.filter((modPrice: any) => modPrice.price !== 0);
                                details.product_details.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
                                details.product_details.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";

                            }
                            // console.log('modPrice: ', modPrice)
                        }
                    }
                }

                for (let product of res) {
                    if (product?.product_details && product?.product_details?.status && product?.product_details?.status?.title == 'Published') {
                        filteredProducts.push(product);
                    }
                }
            }

            const data = payload?.all ? { products: filteredProducts, previous_page: payload?.page } : res
            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateHomepageOfferProductsService(payload: any) {
        try {
            const { type, product_id, rank } = payload;

            if (!['add', 'update', 'remove', 'remove_all'].includes(type)) {
                return service_error("Invalid operation type.");
            }

            if (type === 'remove_all') {
                await prisma.offer.deleteMany({});
                return service_success("All Best selling products removed.");
            }

            const existing = await prisma.offer.findUnique({
                where: { product_id: product_id },
            });

            if (type === 'add') {
                if (existing) return service_error("Product already exists.");

                const highest = await prisma.offer.findFirst({
                    orderBy: { offer_rank: 'desc' },
                    select: { offer_rank: true },
                });
                const highestRank = highest?.offer_rank || 0;

                const newRank = Math.min(rank, highestRank + 1);

                await prisma.offer.updateMany({
                    where: { offer_rank: { gte: newRank } },
                    data: { offer_rank: { increment: 1 } },
                });

                const created = await prisma.offer.create({
                    data: { product_id, offer_rank: newRank },
                });

                return service_success(created);
            }

            if (type === 'update') {
                if (!existing) return service_error("Product not found.");
                const currentRank = existing.offer_rank;

                if (currentRank === rank) {
                    return service_error("Rank already set.");
                }

                if (currentRank < rank) {
                    await prisma.offer.updateMany({
                        where: {
                            offer_rank: { gt: currentRank, lte: rank },
                        },
                        data: { offer_rank: { decrement: 1 } },
                    });
                } else {
                    await prisma.offer.updateMany({
                        where: {
                            offer_rank: { gte: rank, lt: currentRank },
                        },
                        data: { offer_rank: { increment: 1 } },
                    });
                }

                const updated = await prisma.offer.update({
                    where: { product_id },
                    data: { offer_rank: rank },
                });

                return service_success(updated);
            }

            if (type === 'remove') {
                if (!existing) return service_error("Product not found.");

                const currentRank = existing.offer_rank;

                await prisma.offer.delete({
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

    async getAllOfferProductsService() {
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

            const bestSelling = await prisma1.offer.findMany({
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
                            images: {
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

    async getDiscountsService() {
        try {
            const discounts = await prisma.discount.findMany({
                orderBy: {
                    id: 'desc'
                },
                where: {
                    OR: [
                        {
                            DiscountRuleLimit: {
                                is: {
                                    valid_from: { lte: new Date() },
                                    valid_to: { gte: new Date() }
                                }
                            }
                        },
                        {
                            DiscountRuleLimit: null
                        }
                    ],
                    discountType: {
                        lable: "Bulk Discount"
                    },
                    enable: true,
                },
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
            })
            const filteredAndSortedDiscounts = discounts
                .filter(d => Array.isArray(d.DiscountRange) && d.DiscountRange.length > 0)
                .sort((a, b) => b.DiscountRange[0].value - a.DiscountRange[0].value);

            return service_success(filteredAndSortedDiscounts);
            // return service_success(discounts);
        } catch (error) {
            return service_error(error);
        }
    }

    async getAllDiscountedProductsByIdService(discount_id: string, payload: { all: boolean, home?: boolean, page: any, rowsPerPage: any }) {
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

            const skip = payload?.all ? (payload?.page - 1) * payload?.rowsPerPage : 1;
            const take = payload?.all ? payload?.rowsPerPage : 8;
            const res = await prisma1.product.findMany({
                where: {
                    status_id: 1,
                    discount_id: BigInt(discount_id)
                },
                skip,
                take,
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
                    }
                }
            })

            let filteredProducts = [];
            if (res && res?.length) {
                for (let details of res) {
                    if (details && Object.keys(details).length !== 0 &&
                        details?.variations && details?.variations?.length) {
                        if (details?.type?.title == "Simple Product") {
                            details.variations = []
                        } else {
                            // convert string price to float price
                            const modPrice = details?.variations.map((item: any) => ({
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
                                details.price = productsWithNonZeroPrice[0]?.price ? productsWithNonZeroPrice[0]?.price : 0;
                                details.sale_price = productsWithNonZeroPrice[0]?.sale_price ? `${productsWithNonZeroPrice[0]?.sale_price}` : "";

                            }


                            // console.log('modPrice: ', modPrice)
                        }
                    }

                    let variation_low_price = 0;

                    // modify variation
                    if (details && details?.variations) {
                        let allVaraition = await Promise.all(details.variations.map(async (v: any) => {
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

                        details.variations = allVaraition;
                    }
                }

                for (let product of res) {
                    if (product && product?.status && product?.status?.title == 'Published') {
                        let rating = 0;
                        let getProductRatingData = await prisma.userReview.findMany({
                            where: {
                                product_id: product?.id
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

                            product.rating_count = +(rating).toFixed(1);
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

    async getAllDiscountedProductsByIdService2(payload: { all: boolean, home?: boolean, page: any, rowsPerPage: any, sorting: any }, discount_id: string, userId: bigint) {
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
            const all_valid_discount_id = await prisma.discount.findMany({
                orderBy: {
                    id: 'desc'
                },
                where: {
                    OR: [
                        {
                            DiscountRuleLimit: {
                                is: {
                                    valid_from: { lte: new Date() },
                                    valid_to: { gte: new Date() }
                                }
                            }
                        },
                        {
                            DiscountRuleLimit: null
                        }
                    ],
                    discountType: {
                        lable: "Bulk Discount"
                    },
                    enable: true,
                },
                select: {
                    id: true,
                    DiscountRange: {
                        select: {
                            value: true,
                        }
                    }
                }
            })
            const sortedDiscounts = all_valid_discount_id
                .filter(d => Array.isArray(d.DiscountRange) && d.DiscountRange.length > 0 && d.DiscountRange[0]?.value !== undefined)
                .sort((a, b) => b.DiscountRange[0].value - a.DiscountRange[0].value);

            const validIds = sortedDiscounts.map(d => d.id);

            const discountFilter = discount_id
                ? { discount_id: BigInt(discount_id) }
                : { discount_id: { in: validIds } };

            const productFilter = discount_id
                ? {
                    discount_id: BigInt(discount_id),
                    bundle_enable: false    // <-- Only for product table
                }
                : {
                    discount_id: { in: validIds }
                };

            const variationFilter = discount_id
                ? {
                    discount_id: BigInt(discount_id)
                }
                : {
                    discount_id: { in: validIds }
                };


            // const [product_ids, variation_ids] = await Promise.all([
            //     prisma.product.findMany({
            //         where: {
            //             ...discountFilter
            //         },
            //         select: { id: true }
            //     }),
            //     prisma.productVariation.findMany({
            //         where: {
            //             ...discountFilter
            //         },
            //         select: { product_id: true }
            //     })
            // ]);
            // const uniqueProductIds = Array.from(new Set([
            //     ...product_ids.map(p => p.id),
            //     ...variation_ids.map(v => v.product_id)
            // ]));

            const all_product_ids = await prisma.product.findMany({
                where: {
                    status_id: 1,
                    // discount_id: BigInt(discount_id)
                    ...productFilter
                },
                select: { id: true }
            })
            const all_variaiton_ids = await prisma.productVariation.findMany({
                where: {
                    product: {
                        status_id: 1,
                    },
                    // discount_id: BigInt(discount_id)
                    ...variationFilter,
                    // product: {
                    //     type: {
                    //         title: {
                    //             notIn: ["Simple Product"]
                    //         }
                    //     }
                    // }
                },
                select: { product_id: true }
            })
            const uniqueProductIds = Array.from(new Set([
                ...all_product_ids.map(p => p.id),
                ...all_variaiton_ids.map(v => v.product_id)
            ]));



            const skip = payload?.page ? (payload?.page - 1) * payload?.rowsPerPage : 0;
            const take = payload?.rowsPerPage ? payload?.rowsPerPage : 8;

            const orderBy: any[] = [];

            if (payload?.sorting === "latest") {
                orderBy.push(
                    { total_stock_quantity: "desc" },
                    { date_created: "desc" }
                );
            } else if (payload?.sorting === "default") {
                orderBy.push(
                    { total_stock_quantity: "desc" },
                    { id: "desc" }
                );
            } else if (payload?.sorting === "averageRating") {
                orderBy.push(
                    { average_rating: "desc" },
                    { total_stock_quantity: "desc" },
                    { id: "desc" }
                );
            } else if (payload?.sorting === "highPrice") {
                orderBy.push(
                    { total_stock_quantity: "desc" },
                    // { sale_price: "desc" },
                    { price: "desc" },
                    // { id: "desc" }
                );
            } else if (payload?.sorting === "lowPrice") {
                orderBy.push(
                    { total_stock_quantity: "desc" },
                    // { sale_price: "asc" },
                    { price: "asc" },
                    // { id: "desc" }
                );
            } else if (discount_id) {
                orderBy.push(
                    { discount_value: "desc" },
                    { total_stock_quantity: "desc" },
                    { id: "desc" }
                );
            } else {
                orderBy.push(
                    { total_stock_quantity: "desc" },
                    { id: "desc" }
                );
            }

            const products = await prisma1.product.findMany({
                where: {
                    id: { in: uniqueProductIds },
                    status_id: 1,
                    deleted_at: false,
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
                    ],
                },
                orderBy,
                skip,
                take,
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    price: true,
                    sale_price: true,
                    stock_quantity: true,
                    total_stock_quantity: true,
                    stock_status_id: true,
                    stock_status: true,
                    discount_amount: true,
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
                    discount: {
                        select: {
                            id: true,
                            title: true,
                            enable: true,
                            DiscountRange: {
                                select: {
                                    discountId: true,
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
                                    name: true,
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
                            description: true,
                            price: true,
                            sale_price: true,
                            sku: true,
                            discount_amount: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            discountId: true,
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
                            stock_status_id: true,
                            attributes: {
                                select: {
                                    id: true,
                                    name: true,
                                }
                            },
                            image: true
                        }
                    },
                    isInWishlist: true
                }
            })

            let buy_get_qtys = await orderService.fetchBuyGetQtysList();
            if (products && buy_get_qtys?.length) {
                const now = new Date();
                (products as any[]).forEach(product => {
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
            } else if (products) {
                (products as any).buyXGetY = null;
            }

            if (products && products?.length) {
                for (let product of products) {
                    if (product?.variations && product?.variations?.length) {
                        if (product?.type?.title === "Simple Product") {
                            product.variations = [];
                        }
                        if (product?.bundle_enable === false) {
                            product.bundle = []
                        }
                        else {
                            const modPrice = product.variations.map(v => {
                                const rawPrice = v.price?.toString() || "0";
                                const rawSale = v.sale_price && +v.sale_price > +v.discount_amount
                                    ? v.sale_price
                                    : v.discount_amount || "0";

                                return {
                                    ...v,
                                    price: parseFloat(rawPrice).toString(),
                                    sale_price: parseFloat(rawSale.toString()).toString(),
                                };
                            });

                            modPrice.sort((a, b) => {
                                const priceA = parseFloat(a.sale_price || a.price);
                                const priceB = parseFloat(b.sale_price || b.price);
                                return priceA - priceB;
                            });

                            const valid = modPrice.find(v => parseFloat(v.price) > 0);

                            product.price = +valid?.price || 0;
                            product.sale_price = valid?.sale_price || "";

                            product.variations = modPrice;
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

            const enhancedProducts = await Promise.all(products.map(async (product) => {
                const isInWishlist = await product.isInWishlist;

                let rating = 0;
                let getProductRatingData = await prisma.userReview.findMany({
                    where: {
                        product_id: product?.id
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

                    product.rating_count = +(rating).toFixed(1);
                }


                let attributes = await Promise.all(product.attributes.map(async (a: any, j: any) => {
                    let options = await prisma1.productToProductTerm.findMany({
                        where: {
                            product_id: product.id,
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
                product.attributes = attributes;

                let allVariation = await Promise.all(product!.variations.map(async (v: any) => {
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
                product.variations = allVariation;

                return {
                    ...product,
                    isInWishlist
                };
            }));


            if (enhancedProducts && enhancedProducts?.length) {
                for (let product of enhancedProducts) {
                    let validDiscountedVariationProducts = [];
                    if (product?.variations && product?.variations?.length) {
                        const discountIds: bigint[] = (() => {
                            if (typeof variationFilter.discount_id === 'object' && 'in' in variationFilter.discount_id) {
                                return variationFilter.discount_id.in;
                            } else if (typeof variationFilter.discount_id === 'bigint') {
                                return [variationFilter.discount_id];
                            } else {
                                return [];
                            }
                        })();
                        for (let vP of product.variations) {
                            if (!discountIds.includes(vP.discount?.DiscountRange[0]?.discountId)) {
                                continue;
                            }
                            validDiscountedVariationProducts.push(vP);
                        }
                    }
                    product.variations = validDiscountedVariationProducts
                }
            }

            const data = payload?.all
                ? { products: enhancedProducts, previous_page: payload?.page }
                : { products: enhancedProducts, previous_page: payload?.page };

            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new OfferService;