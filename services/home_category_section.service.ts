import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
class HomeCategoryService {
    constructor() {
    }

    async getHomepageCategoryService() {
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
            const homePageCategory = await prisma1.showHomePageCategory.findMany({
                orderBy: {
                    rank: "asc"
                },
                select: {
                    id: true,
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            image: true
                        }
                    },
                    rank: true,
                    created_at: true
                }
            })
            return service_success(homePageCategory);
        } catch (error) {
            return service_error(error);

        }
    }

    async getHomepageCatCategoryService() {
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
            const homePageCatCategory = await prisma1.homePageCatCategory.findMany({
                orderBy: {
                    rank: "asc"
                },
                select: {
                    id: true,
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            image: true
                        }
                    },
                    rank: true,
                    created_at: true
                }
            })
            return service_success(homePageCatCategory);
        } catch (error) {
            return service_error(error);

        }
    }

    async updateHomepageCategoryRankService(payload: any) {
        try {
            const { type, category_id, rank } = payload;

            if (!['add', 'update', 'remove', 'remove_all'].includes(type)) {
                return service_error("Invalid operation type.");
            }

            if (type === 'remove_all') {
                await prisma.showHomePageCategory.deleteMany({});
                return service_success("All homepage categories removed.");
            }

            const existing = await prisma.showHomePageCategory.findUnique({
                where: { category_id },
            });

            if (type === 'add') {
                if (existing) return service_error("Category already exists.");

                const highest = await prisma.showHomePageCategory.findFirst({
                    orderBy: { rank: 'desc' },
                    select: { rank: true },
                });
                const highestRank = highest?.rank || 0;

                const newRank = Math.min(rank, highestRank + 1);

                await prisma.showHomePageCategory.updateMany({
                    where: { rank: { gte: newRank } },
                    data: { rank: { increment: 1 } },
                });

                const created = await prisma.showHomePageCategory.create({
                    data: { category_id, rank: newRank },
                });

                return service_success(created);
            }

            if (type === 'update') {
                if (!existing) return service_error("Category not found.");

                const currentRank = existing.rank;

                if (currentRank === rank) {
                    return service_error("Rank already set.");
                }

                if (currentRank < rank) {
                    await prisma.showHomePageCategory.updateMany({
                        where: {
                            rank: { gt: currentRank, lte: rank },
                        },
                        data: { rank: { decrement: 1 } },
                    });
                } else {
                    await prisma.showHomePageCategory.updateMany({
                        where: {
                            rank: { gte: rank, lt: currentRank },
                        },
                        data: { rank: { increment: 1 } },
                    });
                }

                const updated = await prisma.showHomePageCategory.update({
                    where: { category_id },
                    data: { rank },
                });

                return service_success(updated);
            }

            if (type === 'remove') {
                if (!existing) return service_error("Category not found.");

                const currentRank = existing.rank;

                await prisma.showHomePageCategory.delete({
                    where: { category_id },
                });

                await prisma.showHomePageCategory.updateMany({
                    where: { rank: { gt: currentRank } },
                    data: { rank: { decrement: 1 } },
                });

                return service_success("Category removed and ranks updated.");
            }

        } catch (error) {
            return service_error(error);
        }
    }

    async updateHomepageCatCategoryRankService(payload: any) {
        try {
            const { type, category_id, rank } = payload;

            if (!['add', 'update', 'remove', 'remove_all'].includes(type)) {
                return service_error("Invalid operation type.");
            }

            if (type === 'remove_all') {
                await prisma.homePageCatCategory.deleteMany({});
                return service_success("All homepage categories removed.");
            }

            const existing = await prisma.homePageCatCategory.findUnique({
                where: { category_id },
            });

            if (type === 'add') {
                if (existing) return service_error("Category already exists.");

                const highest = await prisma.homePageCatCategory.findFirst({
                    orderBy: { rank: 'desc' },
                    select: { rank: true },
                });
                const highestRank = highest?.rank || 0;

                const newRank = Math.min(rank, highestRank + 1);

                await prisma.homePageCatCategory.updateMany({
                    where: { rank: { gte: newRank } },
                    data: { rank: { increment: 1 } },
                });

                const created = await prisma.homePageCatCategory.create({
                    data: { category_id, rank: newRank },
                });

                return service_success(created);
            }

            if (type === 'update') {
                if (!existing) return service_error("Category not found.");

                const currentRank = existing.rank;

                if (currentRank === rank) {
                    return service_error("Rank already set.");
                }

                if (currentRank < rank) {
                    await prisma.homePageCatCategory.updateMany({
                        where: {
                            rank: { gt: currentRank, lte: rank },
                        },
                        data: { rank: { decrement: 1 } },
                    });
                } else {
                    await prisma.homePageCatCategory.updateMany({
                        where: {
                            rank: { gte: rank, lt: currentRank },
                        },
                        data: { rank: { increment: 1 } },
                    });
                }

                const updated = await prisma.homePageCatCategory.update({
                    where: { category_id },
                    data: { rank },
                });

                return service_success(updated);
            }

            if (type === 'remove') {
                if (!existing) return service_error("Category not found.");

                const currentRank = existing.rank;

                await prisma.homePageCatCategory.delete({
                    where: { category_id },
                });

                await prisma.homePageCatCategory.updateMany({
                    where: { rank: { gt: currentRank } },
                    data: { rank: { decrement: 1 } },
                });

                return service_success("Category removed and ranks updated.");
            }

        } catch (error) {
            return service_error(error);
        }
    }


    async homePageCatCategoryService() {
        try {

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
                                else {
                                    return null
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
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                } else {
                                    return null
                                }
                            },
                        },
                    },
                },
            })

            let homeCatCategories = await prisma1.homePageCatCategory.findMany({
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
            const formattedCategories = homeCatCategories
                .map(item => item.category)
                .map(category => ({
                    id: category.id.toString(),
                    name: category.name,
                    slug: category.slug,
                    image: category?.image
                    // ...(category.image && { image: category.image })
                }));

            return service_success(formattedCategories);
        } catch (error) {
            return service_error(error);
        }
    }

}

export default new HomeCategoryService;