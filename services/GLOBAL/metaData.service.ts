import prisma from "../../util/prisma_client";
import StatusService from "../../services/status.service";
import { service_error, service_success } from "../../_helpers/response.helper";

class MetaDataService {
    constructor() { }

    async createMetaService(payload: any) {
        try {
            const res = await prisma.metaData.create({
                data: {
                    table_id: payload?.table_id,
                    table_name: payload?.table_name,
                    key: payload?.key,
                    value: JSON.stringify(payload?.value)
                }
            });
            return service_success(res);
        } catch (error: any) {
            return service_error(error);
        }
    }

    async updateMetaService(payload: any) {
        try {
            const res = await prisma.metaData.update({
                where: {
                    id: payload?.meta_id
                },
                data: {
                    table_id: payload?.table_id,
                    table_name: payload?.table_name,
                    key: payload?.key,
                    value: JSON.stringify(payload?.value)
                }
            });
            return service_success(res);
        } catch (error: any) {
            return service_error(error);
        }
    }

    async getMetaServiceWithMetaId(payload: any) {
        try {
            const res = await prisma.metaData.findFirst({
                where: {
                    id: payload?.meta_id
                }
            });
            return service_success(res);
        } catch (error: any) {
            return service_error(error);
        }
    }

    async getMetaServiceWithTableId(payload: any) {
        try {
            const res = await prisma.metaData.findFirst({
                where: {
                    table_id: payload?.table_id
                }
            });
            return service_success(res);
        } catch (error: any) {
            return service_error(error);
        }
    }

    async getMetaServiceWithSlug(payload: any) {
        try {
            const prisma_extends = prisma.$extends({
                result: {
                    metaData: {
                        value: {
                            needs: { value: true },
                            compute(data) {
                                if (data?.value) {
                                    return JSON.parse(data?.value)
                                }
                            }
                        }
                    }
                }
            });

            const table_name: any = payload?.table_name;
            const table_slug = payload?.table_slug
            // prisma.blog
            const model: any = await prisma[table_name];

            let obj: any = null;

            if (table_name === "productAttributeTerm") {
                obj = {
                    id: true,
                    name: true,
                    description: true,
                    show_home_page: true
                }
            }
            else if (table_name === "blog") {
                obj = {
                    id: true,
                    title: true,
                    description: true,
                }
            }
            else {
                obj = {
                    id: true,
                    name: true,
                    description: true
                }
            }

            const model_res: any = await model.findFirst({
                where: {
                    slug: table_slug
                },
                select: obj
                // select: {
                //     id: true,
                //     name: true,
                //     description: true
                // }
            });
            console.log("model_res>>>>>>>>>>>>>>>>>>>>", model_res)
            if (model_res?.id) {
                let res: any = await prisma_extends.metaData.findFirst({
                    where: {
                        table_id: model_res?.id,
                        table_name: table_name
                    }
                });

                console.log("res>>>>>>>>>>>>>>>>>>>>", res)

                if (res && res?.value) {
                    for (let key in res?.value) {
                        if (key == "meta_title" && !res.value[key]) {
                            res.value[key] = model_res?.name;
                        }
                        if (key == "meta_descriptions" && !res.value[key]) {
                            res.value[key] = model_res?.description;
                        }
                        if (key == "meta_key" && !res.value[key]) {
                            res.value[key] = model_res?.name;
                        }
                    }
                } else {
                    res = {
                        value: {
                            meta_title: '',
                            meta_key: '',
                            meta_descriptions: ''
                        }
                    };

                    for (let key in res?.value) {
                        if (key == "meta_title" && !res.value[key]) {
                            res.value[key] = model_res?.name;
                        }
                        if (key == "meta_descriptions" && !res.value[key]) {
                            res.value[key] = model_res?.description;
                        }
                        if (key == "meta_key" && !res.value[key]) {
                            res.value[key] = model_res?.name;
                        }
                    }
                }

                if (table_name === "productAttributeTerm") {
                    res.value['show_home_page'] = model_res?.show_home_page ? model_res?.show_home_page : false;
                }

                console.log("productCategory>>>>>>>>>", res);
                return service_success(res);
            } else {
                return service_success(null);
            }
        } catch (error: any) {
            return service_error(error);
        }
    }
}

export default new MetaDataService