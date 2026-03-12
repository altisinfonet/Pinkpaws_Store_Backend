import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { sendEmail } from "../config/nodemailer.config"
import gift_cartService from "./gift_cart.service";
import fs from "fs";
import path from "path";
import { compileTemplate } from "../_helpers/common.helper";

class NotifyMeService {
    constructor() {
    }

    async createNotifyMeService(payload: any, userId?: number,) {
        try {
            const findOne = await prisma.notifyMe.findFirst({
                where: {
                    product_id: payload?.product_id,
                    variation_id: payload?.variation_id,
                    email_id: payload?.email,
                    phone_no: payload?.phone_no,
                }
            });
            // console.log("findOne-------->>>>>>", findOne);

            if (!findOne) {
                const res = await prisma.notifyMe.create({
                    data: {
                        product_id: payload?.product_id,
                        variation_id: payload?.variation_id,
                        email_id: payload?.email,
                        phone_no: payload?.phone_no,
                        notification_count: 0,
                        user_id: userId
                    }
                })
                // console.log("res-------->>>>>>", res);
                return service_success(res);
            } else {
                return service_error("Request already exists");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteNotifyMeService(notify_ids: number[]) {
        try {
            if (notify_ids && notify_ids?.length) {
                for (let s = 0; s < notify_ids.length; s++) {
                    const res = await prisma.notifyMe.deleteMany({
                        where: {
                            id: notify_ids[s]
                        }
                    });
                }
            }
            return service_success("Delete StoreLocator Recode Successfully Completed!");
        } catch (error) {
            return service_error(error);
        }
    }

    async checkStockAndNotifyService(productId: bigint) {
        try {
            const product = await prisma.product.findUnique({
                where: { id: productId },
                select: {
                    name: true, stock_quantity: true,
                }
            });

            if (product && product.stock_quantity !== null && product.stock_quantity >= 1) {
                const notifyUsers = await prisma.notifyMe.findMany({
                    where: { product_id: productId },
                    select: { email_id: true }
                });

                if (notifyUsers.length > 0) {
                    const emailHtml = `
                        <h2>Product Stock Update</h2>
                        <p>The product <strong>${product.name}</strong> is now back in stock!</p>
                        <p>We noticed you showed interest in this product. Don't miss out, place your order now!</p>
                    `;

                    // for (const user of notifyUsers) {
                    //     if (user.email_id) {
                    //         await sendEmail(user.email_id, "Product Notification Update", emailHtml);
                    //     }
                    // }
                    return service_success("Emails sent to users");
                } else {
                    return service_success("No users to notify");
                }
            } else {
                return service_success("Stock quantity is not sufficient to notify");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getNotifyService(payload: { page: number, rowsPerPage: number, search: string }) {
        try {
            let conditions = [];
            let searchWord = '';
            if (payload?.search) {
                var str = (payload?.search).trim();
                searchWord = str;
                conditions.push({
                    OR: [
                        { product: { name: { contains: searchWord, mode: "insensitive" } } },
                        { email_id: { contains: searchWord, mode: "insensitive" } },
                        { phone_no: { contains: searchWord, mode: "insensitive" } },
                    ]
                });
            }
            const whereCondition = conditions.length > 0 ? { AND: conditions } : {};
            let notifyData: any = null;
            if (payload?.page && payload?.rowsPerPage) {
                notifyData = await prisma.notifyMe.findMany({
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: whereCondition,
                    orderBy: {
                        created_at: 'desc'
                    },
                    select: {
                        id: true,
                        email_id: true,
                        phone_no: true,
                        variation_id: true,
                        product: {
                            select: {
                                id: true,
                                name: true,
                                stock_status: {
                                    select: {
                                        id: true,
                                        title: true,
                                    }
                                },
                                variations: {
                                    select: {
                                        id: true,
                                        stock_status: {
                                            select: {
                                                id: true,
                                                title: true,
                                            }
                                        },
                                        attributes: {
                                            select: {
                                                id: true,
                                                name: true,
                                            }
                                        },
                                    }
                                },
                            }
                        },
                        created_at: true,
                    }
                })
            }
            else {
                notifyData = await prisma.notifyMe.findMany({
                    where: whereCondition,
                    orderBy: {
                        created_at: 'desc'
                    },
                    select: {
                        id: true,
                        email_id: true,
                        phone_no: true,
                        variation_id: true,
                        product: {
                            select: {
                                id: true,
                                name: true,
                                stock_status: {
                                    select: {
                                        id: true,
                                        title: true,
                                    }
                                },
                                variations: {
                                    select: {
                                        id: true,
                                        stock_status: {
                                            select: {
                                                id: true,
                                                title: true,
                                            }
                                        },
                                        attributes: {
                                            select: {
                                                id: true,
                                                name: true,
                                            }
                                        },
                                    }
                                },
                            }
                        },
                        created_at: true,
                    }
                })
            }
            // const notifyData = await prisma.notifyMe.findMany(query)
            const enhancedNotifyData = await Promise.all(notifyData.map(async (product) => {
                let allVariation = await Promise.all(product?.product?.variations.map(async (v: any) => {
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

                if (product.variation_id) {
                    allVariation = allVariation.filter((v: any) => v.id === product.variation_id);
                } else {
                    allVariation = [];
                }

                product.product.variations = allVariation;
                return product
            }));
            const totalNotifyData = await prisma.notifyMe.count({ where: whereCondition })
            return service_success({ enhancedNotifyData: enhancedNotifyData, totalNotifyData: totalNotifyData });
        } catch (error) {
            return service_error(error);
        }
    }

    async sendNotifyMeNotificationService() {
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
                    theamOptions: {
                        site_logo: {
                            needs: { site_logo: true },
                            compute(data) {
                                if (data.site_logo) {
                                    return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                                } else {
                                    return ``;
                                }
                            },
                        },
                    }
                },
            })
            const subscribers = await prisma1.notifyMe.findMany({
                where: {
                    notification_count: {
                        lt: 1
                    }
                },
                select: {
                    id: true,
                    email_id: true,
                    phone_no: true,
                    product_id: true,
                    variation_id: true,
                    user_id: true,
                }
            });
            const year = new Date().getFullYear();
            const theamOptions = await prisma1.theamOptions.findFirst({
                select: {
                    support_email: true,
                    site_logo: true,
                },
            });
            // console.log("subscribers+++++", subscribers);

            for (const sub of subscribers) {
                let user = null;
                if (sub.user_id) {
                    user = await prisma1.user.findFirst({
                        where: { phone_no: sub?.phone_no },
                        select: {
                            first_name: true,
                            last_name: true,
                        },
                    });
                }

                let productData = null;
                let isInStock = false;
                if (sub.variation_id) {
                    productData = await prisma1.productVariation.findUnique({
                        where: { id: Number(sub.variation_id) },
                        select: {
                            stock_quantity: true,
                            discount_amount: true,
                            price: true,
                            product: {
                                select: {
                                    name: true,
                                    slug: true,
                                    short_description: true,
                                    images: {
                                        select: {
                                            src: true,
                                            display_rank: true,
                                        }
                                    }
                                },
                            },
                        },
                    });
                    if (productData?.stock_qty > 0) isInStock = true;
                } else {
                    productData = await prisma1.product.findUnique({
                        where: { id: BigInt(sub.product_id) },
                        select: {
                            name: true,
                            slug: true,
                            short_description: true,
                            discount_amount: true,
                            price: true,
                            stock_quantity: true,
                            images: {
                                select: {
                                    src: true,
                                    display_rank: true,
                                }
                            }
                        },
                    });
                    if (productData?.stock_quantity > 0) isInStock = true;
                }
                if (!isInStock) {
                    continue;
                }
                const Front_Url = process.env.FRONTEND_URL || "https://www.pinkpaws.co.in"
                const subject = 'Product Back in Stock - Mignonee Pinkpaws';
                const productUrl = productData?.product
                    ? `${Front_Url}/product/${productData.product.slug}`
                    : `${Front_Url}/product/${productData?.slug}`;

                let images = productData?.product?.images || productData?.images || [];
                let rankedImage = images.find(img => img.display_rank === 1);
                let productImage = rankedImage ? rankedImage.src : (images[0]?.src || "");
                let price = +productData?.discount_amount || 0;
                let originalPrice = +productData?.price || 0;
                let hasDiscount = price > 0 && price < originalPrice;
                const context = {
                    CustomerName: user ? `${user.first_name} ${user.last_name}`.trim() : "Customer",
                    SupportEmail: theamOptions?.support_email,
                    LogoUrl: theamOptions?.site_logo,
                    Year: year,
                    ProductName: productData?.product?.name || productData?.name,
                    ProductImage: productImage,
                    ProductUrl: productUrl,
                    Price: hasDiscount ? price : originalPrice,
                    OriginalPrice: hasDiscount ? originalPrice : null,
                    ProductDescription: productData?.product?.short_description || productData?.short_description,
                };
                const html = await compileTemplate("notifyMeTemplate.hbs", context);
                setImmediate(async () => {
                    try {
                        await sendEmail(sub?.email_id, subject, html, undefined, undefined, undefined, undefined, context);
                        await prisma.notifyMe.update({
                            where: {
                                id: sub?.id
                            },
                            data: {
                                notification_count: { increment: 1 },
                            },
                        });
                    } catch (error) {
                        return service_error(error)
                    }
                })
            }
            return service_success("");
        } catch (error) {
            return service_error(error);
        }
    }
}
export default new NotifyMeService;