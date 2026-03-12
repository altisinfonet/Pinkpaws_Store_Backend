import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { getStatusIdWithName } from "../util/common";

class UserService {
    constructor() {
    }

    async createFAQModuleService(payload: any) {
        try {
            const lastModule = await prisma.fAQModule.findFirst({
                orderBy: { rank: 'desc' },
            });
            const newRank = lastModule ? lastModule.rank + BigInt(1) : BigInt(1);

            const res = await prisma.fAQModule.create({
                data: {
                    name: payload.name,
                    rank: newRank,
                    status_id: payload?.status_id
                },
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateFAQModuleService(payload: {
        id: number;
        name?: string;
        status_id?: number;
        rank?: bigint;
    }) {
        try {
            let { id, rank, ...updateFields } = payload;

            const updatedData: { name?: string; status_id?: number; rank?: bigint } = { ...updateFields };

            const currentModule = await prisma.fAQModule.findUnique({
                where: { id },
            });

            if (!currentModule) {
                return service_error(`FAQ Module with ID ${id} not found.`);
            }

            const currentRank = currentModule.rank;

            if (rank && currentRank !== rank) {
                const highestRankModule = await prisma.fAQModule.findFirst({
                    orderBy: { rank: 'desc' },
                    select: { rank: true },
                });

                const highestRank = highestRankModule ? highestRankModule.rank : BigInt(0);

                if (rank > highestRank) {
                    rank = highestRank;
                }

                if (currentRank < rank) {
                    await prisma.fAQModule.updateMany({
                        where: {
                            rank: {
                                gt: currentRank,
                                lte: rank,
                            },
                        },
                        data: {
                            rank: { decrement: BigInt(1) },
                        },
                    });
                } else {
                    await prisma.fAQModule.updateMany({
                        where: {
                            rank: {
                                gte: rank,
                                lt: currentRank,
                            },
                        },
                        data: {
                            rank: { increment: BigInt(1) },
                        },
                    });
                }

                updatedData.rank = rank;
            }

            const updatedModule = await prisma.fAQModule.update({
                where: { id },
                data: updatedData,
            });

            return service_success(updatedModule);
        } catch (error) {
            return service_error(error);
        }
    }

    // async updateFAQModuleRankService(payload: { id: number; newRank: bigint }) {
    //     try {

    //         const currentModule = await prisma.fAQModule.findUnique({
    //             where: { id: payload.id },
    //         });

    //         if (!currentModule) {
    //             throw new Error(`FAQ Module with ID ${payload.id} not found.`);
    //         }

    //         const currentRank = currentModule.rank;
    //         const newRank = payload.newRank;

    //         if (currentRank === newRank) {
    //             throw new Error("The rank is already set to the desired value.");
    //         }

    //         if (currentRank < newRank) {
    //             await prisma.fAQModule.updateMany({
    //                 where: {
    //                     rank: {
    //                         gt: currentRank, 
    //                         lte: newRank,   
    //                     },
    //                 },
    //                 data: {
    //                     rank: { decrement: BigInt(1) }, 
    //                 },
    //             });
    //         } else {
    //             await prisma.fAQModule.updateMany({
    //                 where: {
    //                     rank: {
    //                         gte: newRank,   
    //                         lt: currentRank,
    //                     },
    //                 },
    //                 data: {
    //                     rank: { increment: BigInt(1) },
    //                 },
    //             });
    //         }
    //         const updatedModule = await prisma.fAQModule.update({
    //             where: { id: payload.id },
    //             data: { rank: newRank },
    //         });

    //         return service_success(updatedModule);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async updateFAQModuleRankService(payload: { id: number; newRank: bigint }) {
        try {
            const currentModule = await prisma.fAQModule.findUnique({
                where: { id: payload.id },
            });

            if (!currentModule) {
                return service_error(`FAQ Module with ID ${payload.id} not found.`);
            }

            const currentRank = currentModule.rank;
            let newRank = payload.newRank;

            const highestRankModule = await prisma.fAQModule.findFirst({
                orderBy: { rank: 'desc' },
                select: { rank: true },
            });

            const highestRank = highestRankModule ? highestRankModule.rank : BigInt(0);

            if (newRank > highestRank) {
                newRank = highestRank;
            }

            if (currentRank === newRank) {
                return service_error("The rank is already set to the desired value.");
            }

            if (currentRank < newRank) {
                await prisma.fAQModule.updateMany({
                    where: {
                        rank: {
                            gt: currentRank,
                            lte: newRank,
                        },
                    },
                    data: {
                        rank: { decrement: BigInt(1) },
                    },
                });
            }
            else {
                await prisma.fAQModule.updateMany({
                    where: {
                        rank: {
                            gte: newRank,
                            lt: currentRank,
                        },
                    },
                    data: {
                        rank: { increment: BigInt(1) },
                    },
                });
            }

            const updatedModule = await prisma.fAQModule.update({
                where: { id: payload.id },
                data: { rank: newRank },
            });

            return service_success(updatedModule);
        } catch (error) {
            return service_error(error);
        }
    }


    async deleteFAQModuleService(payload: { module_id: number[] }) {
        try {
            // console.log("Payload received:", payload);

            const { module_id } = payload;

            if (!module_id || module_id.length === 0) {
                return service_error("No module IDs provided for deletion.");
            }

            const modulesToDelete = await prisma.fAQModule.findMany({
                where: {
                    id: { in: module_id },
                },
                select: {
                    rank: true,
                },
            });

            if (modulesToDelete.length === 0) {
                return service_error("No matching FAQ Modules found to delete.");
            }

            const ranksToDelete = modulesToDelete.map((module) => module.rank).sort((a, b) => Number(a - b));

            await prisma.fAQModule.deleteMany({
                where: {
                    id: { in: module_id },
                },
            });

            const lowestDeletedRank = ranksToDelete[0];

            await prisma.fAQModule.updateMany({
                where: {
                    rank: { gt: lowestDeletedRank },
                },
                data: {
                    rank: {
                        decrement: BigInt(ranksToDelete.length),
                    },
                },
            });

            return service_success("FAQ Modules deleted successfully!");
        } catch (error) {
            return service_error(error);
        }
    }

    // async deleteFAQModuleService(module_ids: number[]) {
    //     try {
    //         if (module_ids && module_ids.length > 0) {
    //             for (const moduleId of module_ids) {
    //                 const moduleToDelete = await prisma.fAQModule.findUnique({
    //                     where: { id: moduleId },
    //                 });

    //                 const deletedRank = moduleToDelete?.rank;

    //                 await prisma.fAQModule.delete({
    //                     where: { id: moduleId },
    //                 });

    //                 await prisma.fAQModule.updateMany({
    //                     where: {
    //                         rank: { gt: deletedRank },
    //                     },
    //                     data: {
    //                         rank: { decrement: BigInt(1) },
    //                     },
    //                 });
    //             }
    //         }

    //         return service_success("FAQ Module(s) deleted successfully!");
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async getFAQModuleService(payload: { page: number, rowsPerPage: number, search: any }) {
        try {
            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    question: {
                        search: searchWord
                    },
                    anwser: {
                        search: searchWord
                    }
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
                    orderBy: {
                        rank: 'asc'
                    },
                    select: {
                        id: true,
                        name: true,
                        rank: true,
                        status: true,
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    orderBy: {
                        rank: 'asc'
                    },
                    select: {
                        id: true,
                        name: true,
                        rank: true,
                        status: true,
                    }
                }
            }

            const res = await prisma.fAQModule.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getFAQModuleByIdService(module_id: number) {
        try {
            const res = await prisma.fAQModule.findFirst({
                where: {
                    id: +(module_id)
                },
                select: {
                    id: true,
                    name: true,
                    rank: true,
                    status: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // async createFAQService(payload: any) {
    //     try {
    //         const res = await prisma.fAQ.create({
    //             data: { ...payload, status_id: payload?.status_id ? payload?.status_id : await getStatusIdWithName("draft") }
    //         });
    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async createFAQService(payload: { question: string; anwser: string; module_id: number; status_id?: number }) {
        try {
            const lastFAQ = await prisma.fAQ.findFirst({
                where: {
                    module_id: payload.module_id,
                },
                orderBy: {
                    rank: 'desc',
                },
            });

            const newRank = lastFAQ ? lastFAQ.rank + BigInt(1) : BigInt(1);
            const statusId = payload?.status_id ?? (await getStatusIdWithName("draft")) as number;

            const res = await prisma.fAQ.create({
                data: {
                    question: payload.question,
                    anwser: payload.anwser,
                    rank: newRank,
                    module_id: payload.module_id,
                    status_id: statusId,
                },
            });

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateFAQService(payload: {
        id: number;
        question?: string;
        anwser?: string;
        module_id?: number;
        status_id?: number;
        rank?: bigint;
    }) {
        try {
            const { id, rank, ...updateFields } = payload;

            const currentFAQ = await prisma.fAQ.findUnique({
                where: { id },
            });

            if (!currentFAQ) {
                return service_error(`FAQ with ID ${id} not found.`);
            }

            const currentRank = currentFAQ.rank;

            if (rank && currentRank !== rank) {
                if (currentRank < rank) {
                    await prisma.fAQ.updateMany({
                        where: {
                            module_id: currentFAQ.module_id,
                            rank: {
                                gt: currentRank,
                                lte: rank,
                            },
                        },
                        data: {
                            rank: { decrement: BigInt(1) },
                        },
                    });
                } else {
                    await prisma.fAQ.updateMany({
                        where: {
                            module_id: currentFAQ.module_id,
                            rank: {
                                gte: rank,
                                lt: currentRank,
                            },
                        },
                        data: {
                            rank: { increment: BigInt(1) },
                        },
                    });
                }
            }

            const updatedFAQ = await prisma.fAQ.update({
                where: { id },
                data: {
                    ...updateFields,
                    ...(rank && { rank: rank }),
                },
            });

            return service_success(updatedFAQ);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateFAQRankService(payload: { id: number; newRank: bigint }) {
        try {
            const currentFAQ = await prisma.fAQ.findUnique({
                where: { id: payload.id },
            });

            if (!currentFAQ) {
                return service_error(`FAQ with ID ${payload.id} not found.`);
            }

            const currentRank = currentFAQ.rank;
            const newRank = payload.newRank;

            if (currentRank === newRank) {
                return service_error("The rank is already set to the desired value.");
            }

            if (currentRank < newRank) {
                await prisma.fAQ.updateMany({
                    where: {
                        rank: {
                            gt: currentRank,
                            lte: newRank,
                        },
                    },
                    data: {
                        rank: { decrement: BigInt(1) },
                    },
                });
            } else {
                await prisma.fAQ.updateMany({
                    where: {
                        rank: {
                            gte: newRank,
                            lt: currentRank,
                        },
                    },
                    data: {
                        rank: { increment: BigInt(1) },
                    },
                });
            }
            const updatedFAQ = await prisma.fAQ.update({
                where: { id: payload.id },
                data: { rank: newRank },
            });

            return service_success(updatedFAQ);
        } catch (error) {
            return service_error(error);
        }
    }

    // async deleteFAQService(faq_id: number[]) {
    //     try {
    //         if (faq_id && faq_id?.length) {
    //             for (let t = 0; t < faq_id.length; t++) {
    //                 const res = await prisma.fAQ.deleteMany({
    //                     where: {
    //                         id: faq_id[t]
    //                     }
    //                 });
    //             }
    //         }
    //         return service_success("Deleted Recode Successfully Completed!");
    //     } catch (error) {
    //         return service_error(error);
    //     }
    // }

    async deleteFAQService(payload: { faq_id: number[] }) {
        try {
            const { faq_id } = payload;

            if (!faq_id || faq_id.length === 0) {
                return service_error("No FAQ IDs provided for deletion.");
            }

            const faqsToDelete = await prisma.fAQ.findMany({
                where: {
                    id: { in: faq_id },
                },
                select: {
                    rank: true,
                },
            });

            if (faqsToDelete.length === 0) {
                return service_error("No matching FAQ found to delete.");
            }

            const ranksToDelete = faqsToDelete.map((faq) => faq.rank).sort((a, b) => Number(a - b));

            await prisma.fAQ.deleteMany({
                where: {
                    id: { in: faq_id },
                },
            });

            const lowestDeletedRank = ranksToDelete[0];

            await prisma.fAQ.updateMany({
                where: {
                    rank: { gt: lowestDeletedRank },
                },
                data: {
                    rank: {
                        decrement: BigInt(ranksToDelete.length),
                    },
                },
            });

            return service_success("FAQ deleted successfully!");
        } catch (error) {
            return service_error(error);
        }
    }

    async getFAQByModuleService(payload: { page: number, rowsPerPage: number, module_id: number, search: any }) {
        try {
            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    question: {
                        search: searchWord
                    },
                    anwser: {
                        search: searchWord
                    }
                });
            }

            let query: any = null;
            if (payload?.page && payload?.rowsPerPage) {
                query = {
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        module_id: payload.module_id,
                        AND: conditions
                    },
                    orderBy: {
                        rank: 'asc'
                    },
                    select: {
                        id: true,
                        question: true,
                        anwser: true,
                        rank: true,
                        module: true,
                        status: true,
                    }
                }
            } else {
                query = {
                    where: {
                        module_id: payload.module_id,
                        AND: conditions
                    },
                    orderBy: {
                        rank: 'asc'
                    },
                    select: {
                        id: true,
                        question: true,
                        anwser: true,
                        rank: true,
                        module: true,
                        status: true,
                    }
                }
            }

            const res = await prisma.fAQ.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async getFAQByIdService(faq_id: number) {
        try {
            const res = await prisma.fAQ.findFirst({
                where: {
                    id: +(faq_id)
                },
                select: {
                    id: true,
                    question: true,
                    anwser: true,
                    rank: true,
                    module: true,
                    status: true,
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    // client side
    async getFAQsService(payload: { module_id: bigint }) {
        try {
            const res = await prisma.fAQ.findMany({
                where: {
                    module_id: payload.module_id,
                    status_id: 1
                },
                orderBy: {
                    rank: 'asc'
                },
                select: {
                    id: true,
                    question: true,
                    anwser: true,
                    rank: true,
                    module: true,
                    status: true,
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new UserService;