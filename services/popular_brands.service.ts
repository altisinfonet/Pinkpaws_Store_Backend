import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import fs from "fs";
import path from "path";

class BrandService {
    constructor() {
    }

    async updateHomepagePopularBrandsService(payload: any) {
        try {
            const { type, term_id, rank } = payload;

            if (!['add', 'update', 'remove', 'remove_all'].includes(type)) {
                return service_error("Invalid operation type.");
            }

            if (type === 'remove_all') {
                await prisma.popularAttributes.deleteMany({});
                return service_success("All new arrival products removed.");
            }
            let attributes = await prisma.productAttribute.findFirst({
                where: {
                    slug: "brand",
                }
            })
            const existing = await prisma.popularAttributes.findUnique({
                where: { term_id: term_id, attribute_id: attributes?.id }
            });

            if (type === 'add') {
                if (existing) return service_error("Product already exists.");

                const highest = await prisma.popularAttributes.findFirst({
                    orderBy: { rank: 'desc' },
                    select: { rank: true },
                });
                const highestRank = highest?.rank || 0;

                const newRank = Math.min(rank, highestRank + 1);

                await prisma.popularAttributes.updateMany({
                    where: { rank: { gte: newRank } },
                    data: { rank: { increment: 1 } },
                });

                const created = await prisma.popularAttributes.create({
                    data: { term_id, rank: newRank, attribute_id: attributes?.id },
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
                    await prisma.popularAttributes.updateMany({
                        where: {
                            rank: { gt: currentRank, lte: rank },
                        },
                        data: { rank: { decrement: 1 } },
                    });
                } else {
                    await prisma.popularAttributes.updateMany({
                        where: {
                            rank: { gte: rank, lt: currentRank },
                        },
                        data: { rank: { increment: 1 } },
                    });
                }

                const updated = await prisma.popularAttributes.update({
                    where: { term_id: term_id },
                    data: { rank },
                });

                return service_success(updated);
            }

            if (type === 'remove') {
                if (!existing) return service_error("Product not found.");

                const currentRank = existing.rank;

                await prisma.popularAttributes.delete({
                    where: { term_id },
                });

                await prisma.popularAttributes.updateMany({
                    where: { rank: { gt: currentRank } },
                    data: { rank: { decrement: 1 } },
                });

                return service_success("New arrival removed and ranks updated.");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getPopularBrandsService() {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productTermImage: {
                        image: {
                            needs: {
                                image: true,
                            },
                            compute(term) {
                                if (term.image != null && term.image != '' && term.image != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/attributes/terms/${term.image}`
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
                },
            })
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
                id: item?.id,
                rank: item.rank,
                term_id: item.productAttributeTerm.id,
                name: item.productAttributeTerm.name,
                slug: item.productAttributeTerm.slug,
                productTermImage: item.productAttributeTerm.productTermImage
            }));

            return service_success(formattedBrands);
        } catch (error) {
            return service_error(error);
        }
    }

    async popularBrandsService(payload: { all: boolean, home?: boolean, page: any, rowsPerPage: any }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productTermImage: {
                        image: {
                            needs: {
                                image: true,
                            },
                            compute(term) {
                                if (term.image != null && term.image != '' && term.image != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/attributes/terms/${term.image}`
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
                },
            })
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
                            status_id:true,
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
            popularBrands = popularBrands.filter((item: any) => Number(item.productAttributeTerm?.status_id) === 1);
            const formattedBrands = popularBrands.map((item: any) => ({
                id: item.productAttributeTerm.id,
                rank: item.productAttributeTerm.rank,
                name: item.productAttributeTerm.name,
                slug: item.productAttributeTerm.slug,
                productTermImage: item.productAttributeTerm.productTermImage
            }));

            return service_success(formattedBrands);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new BrandService;