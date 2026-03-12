import { PrismaClient } from "@prisma/client";
import { createStatusSchema } from "../type/status.type";
import { service_error, service_success } from "../_helpers/response.helper";
import { getServiceParams } from "../type/order.type";
import prisma from "../util/prisma_client";
import StatusService from "../services/status.service";
const { getStatusByTitleService } = StatusService;

class PageService {
    constructor() {
        //
    }

    async getPageListService(payload: { page: number, rowsPerPage: number, search?: string }, all?: boolean, options?: any) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    pages: {
                        name: {
                            needs: { title: true },
                            compute(data) {
                                return `${data.title}`
                            },
                        },
                    }
                },
            })
            let query: any = {};
            if (all) {
                delete query?.skip;
                delete query?.take;
                if (options) {
                    query.select = options
                }
            } else {
                let conditions: any[] = [];
                if (payload?.search) {
                    if (payload?.search) {
                        var str = (payload?.search).trim();
                        var newStr = str.split(" ");
                        let searchWord = newStr.join(' & ');

                        conditions.push({
                            title: {
                                search: searchWord,
                            }
                        },
                            {
                                slug: {
                                    search: searchWord,
                                }
                            })
                    }
                    // query['where'] = {
                    //     AND: conditions
                    // }
                }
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
                        slug: true,
                        status: true
                    }
                }
                // if (payload?.search) {
                //     let conditions: any[] = [];
                //     if (payload?.search) {
                //         var str = (payload?.search).trim();
                //         var newStr = str.split(" ");
                //         let searchWord = newStr.join(' & ');

                //         conditions.push({
                //             title: {
                //                 contains: searchWord,
                //                 mode: "insensitive"
                //             }
                //         },
                //             {
                //                 slug: {
                //                     contains: searchWord,
                //                     mode: "insensitive"
                //                 }
                //             })
                //     }
                //     query['where'] = {
                //         AND: conditions
                //     }
                // }
            }
            console.log("query", query)
            const res = await prisma1.pages.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    async getPageBySlugService(slug: string) {
        try {
            const { data, error, success }: any = await StatusService.getActiveStatusService("active");
            if (error) {
                return service_error(error);
            }
            if (success) {
                const prisma1 = prisma.$extends({
                    result: {
                        pageMeta: {
                            page_meta_id: {
                                needs: {
                                    id: true,
                                },
                                compute(data) {
                                    if (data.id) {
                                        return data.id
                                    }
                                }
                            },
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
                })
                const res = await prisma1.pages.findFirst({
                    where: {
                        slug,
                        // status_id: data?.id
                    },
                    include: {
                        page_metas: {
                            select: {
                                key: true,
                                value: true,
                                page_meta_id: true
                            }
                        }
                    }
                });
                // console.log("res: ", res);
                const dataSet: any = { ...res };
                if (dataSet?.slug === 'home') {
                    dataSet['_redirect'] = "/"
                }
                if (dataSet?.page_metas && dataSet?.page_metas) {
                    for (let m = 0; m < dataSet?.page_metas.length; m++) {
                        if (dataSet?.page_metas[m]['key'] === 'page_template') {
                            if (dataSet?.page_metas[m]['value'] && dataSet?.page_metas[m]['value']['redirect'] && dataSet?.page_metas[m]['value']['data'] === "home_page") {
                                dataSet['_redirect'] = "/";
                            } else {
                                if (dataSet?.page_metas[m]['value']['data'] == "default") {
                                    dataSet['_redirect'] = false;
                                } else {
                                    dataSet['_redirect'] = false;
                                    dataSet['component'] = dataSet?.page_metas[m]['value']['data'];
                                    dataSet['template_system'] = true;
                                }
                            }
                        }

                        if (dataSet?.page_metas[m]['key'] === '_not_page' && dataSet?.page_metas[m]['value']['data']) {
                            dataSet['_not_page'] = true;
                        }

                        if (dataSet?.page_metas[m]['key'] === '_meta_info' && dataSet?.page_metas[m]['value']) {
                            dataSet['_meta_info'] = dataSet?.page_metas[m]['value'];
                        }
                    }
                }
                console.log("dataSet", dataSet)
                return service_success(dataSet);
            } else {
                return service_error("Status Service Issue");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async adminGetPageBySlugService(slug: string) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    pageMeta: {
                        page_meta_id: {
                            needs: {
                                id: true,
                            },
                            compute(data) {
                                if (data.id) {
                                    return data.id
                                }
                            }
                        },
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
            })
            const res = await prisma1.pages.findFirst({
                where: {
                    slug,
                },
                include: {
                    page_metas: {
                        select: {
                            key: true,
                            value: true,
                            page_meta_id: true
                        }
                    }
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deletePageBySlugService(id: number) {
        try {
            const get = await prisma.pages.findFirst({
                where: {
                    id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Page deleted by admin. Title: #(${get?.title})`,
                    field: "pages",
                    status: "deleted"
                }
            })
            await prisma.pageMeta.deleteMany({
                where: {
                    page_id: id
                }
            })
            const res = await prisma.pages.delete({
                where: {
                    id
                }
            });
            return service_success(res);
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
                const slugCheck = await prisma.pages.count({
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

    async getPageMetaBySlugService(slug: string) {
        try {
            // const prisma1 = prisma.$extends({
            //     result: {
            //         pageMeta: {
            //             value: {
            //                 needs: {
            //                     value: true
            //                 },
            //                 compute(data) {
            //                     if (data.value) {
            //                         return data.value;
            //                     }
            //                 }
            //             },
            //         }
            //     }
            // })

            const pageMetas = await prisma.pages.findFirst({
                where: {
                    slug,
                },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    page_metas: {
                        where: {
                            key: "_meta_info"
                        },
                        select: {
                            id: true,
                            value: true
                        }
                    },
                    description: true
                }
            });

            // console.log("pageMetas>>>>>>>>>", pageMetas)

            let data: any = null;
            let metaDatas = [];
            if (pageMetas && pageMetas?.page_metas && pageMetas?.page_metas?.length) {
                data = {
                    id: pageMetas?.id,
                    title: pageMetas?.title,
                    slug: pageMetas?.slug,
                    meta_data: pageMetas?.page_metas[0].value,
                    meta_id: pageMetas?.page_metas[0].id
                };

                if (pageMetas?.page_metas[0].value) {
                    let parse = JSON.parse(pageMetas?.page_metas[0].value);
                    if (parse) {
                        for (let key in parse) {
                            if (key == "meta_title" && !parse[key]) {
                                parse[key] = pageMetas?.title;
                            }
                            if (key == "meta_description" && !parse[key]) {
                                parse[key] = pageMetas?.description;
                            }
                            if (key == "meta_key" && !parse[key]) {
                                parse[key] = pageMetas?.title;
                            }
                        }
                    }
                    data['meta_data'] = JSON.stringify(parse);
                }

                // console.log("data>>>>>>>>", data)

                // for (let metas of pageMetas?.page_metas) {
                //     if (metas && metas?.value) {
                //         metaDatas.push({ ...metas?.value })
                //     }
                // }
            } else {
                data = {
                    id: pageMetas?.id,
                    title: pageMetas?.title,
                    slug: pageMetas?.slug,
                    meta_data: null,
                };
                let parse: any = {
                    meta_title: '',
                    meta_key: '',
                    meta_description: ''
                };

                for (let key in parse) {
                    if (key == "meta_title" && !parse[key]) {
                        parse[key] = pageMetas?.title;
                    }
                    if (key == "meta_description" && !parse[key]) {
                        parse[key] = pageMetas?.description;
                    }
                    if (key == "meta_key" && !parse[key]) {
                        parse[key] = pageMetas?.title;
                    }
                }

                data['meta_data'] = JSON.stringify(parse);
            }

            return service_success(data);
        } catch (error) {
            return service_error(error);
        }
    }

    async updatePageImageService(payload: any) {
        try {
            let res = null;

            if (payload?.page_image != "") {
                res = await prisma.pages.update({
                    where: {
                        id: payload?.page_id
                    },
                    data: {
                        image: `${payload?.filename}`,
                    }
                })
            }
            const get = await prisma.pages.findFirst({
                where: {
                    id: payload?.page_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Page image updated by admin. Title: #(${get?.title})`,
                    field: "pages",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

}

export default new PageService;