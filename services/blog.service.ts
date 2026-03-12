import { blog_file_delete } from "../_helpers/common.helper";
import { service_error, service_success } from "../_helpers/response.helper";
import { blogPaginationSchema, createBlogCategorySchema, createBlogSchema, createBlogTagSchema, updateBlogSchema } from "../type/blog.type";
import fs from "fs-extra";
import prisma from "../util/prisma_client";
import { ImageVerification } from "../util/common";

class BlogService {
    async createBlogService(payload: createBlogSchema) {
        // console.log('---> ', payload);
        try {
            if (payload?.title && payload?.slug && payload?.status_id) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.blog.count({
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

                const res = await prisma.blog.create({
                    data: {
                        title: payload?.title,
                        slug: tempSlug,
                        description: payload?.description,
                        user_id: payload?.userId,
                        status_id: payload?.status_id,
                        categories: {
                            connect: payload?.category_ids
                        },
                        tags: {
                            connect: payload?.tag_ids
                        },
                        created_at: payload?.created_at ? payload?.created_at : new Date(),
                        updated_at: payload?.updated_at ? payload?.updated_at : new Date()
                    }
                });

                if (res?.id) {
                    const blogId = res.id;

                    //create tags
                    // if (payload?.new_tags?.length) {
                    //     for (let tag of payload?.new_tags) {
                    //         const productTag = await prisma.productTags.create({
                    //             data: {
                    //                 name: tag.name,
                    //                 slug: tag.slug
                    //             }
                    //         });

                    //         const productTagId = productTag.id;

                    //         await prisma.product.update({
                    //             where: {
                    //                 id: productId
                    //             },
                    //             data: {
                    //                 tags: {
                    //                     connect: {
                    //                         id: productTagId
                    //                     }
                    //                 }
                    //             }
                    //         })
                    //     }
                    // }

                    // create category and connect with product
                    // if (payload?.new_categories?.length) {
                    //     for (let category of payload?.new_categories) {
                    //         const cat = await prisma.productCategory.create({
                    //             data: {
                    //                 name: category?.name,
                    //                 slug: category?.slug,
                    //                 parent: category?.parent_id,
                    //                 status_id: 1
                    //             }
                    //         });

                    //         let categoryId = cat.id;

                    //         await prisma.product.update({
                    //             where: {
                    //                 id: productId
                    //             },
                    //             data: {
                    //                 categories: {
                    //                     connect: {
                    //                         id: categoryId
                    //                     }
                    //                 }
                    //             }
                    //         })
                    //     }
                    // }
                    await prisma.adminLog.create({
                        data: {
                            note: `Blog created by admin.  title: (${payload?.title}),`,
                            field: "blog",
                            status: "created"
                        }
                    })
                    return service_success({ blog_id: blogId });
                } else {
                    return service_error("Server error!");
                }

            } else {
                return service_error("please provide data properly!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async updateBlogImageService(payload: any) {
        // console.log('pay:: ', payload);
        try {
            let res = null;

            if (payload?.blog_id && payload?.blog_image && payload?.blog_image?.length) {
                let gallery = [];

                if (payload?.blog_image_id &&
                    payload?.blog_image_id !== "" &&
                    payload?.blog_image_id !== null &&
                    payload?.blog_image_id !== undefined &&
                    payload?.blog_image_id !== "null" &&
                    payload?.blog_image_id !== "undefined"
                ) {
                    console.log('--> ', payload?.blog_image)
                    let fileName = payload?.blog_image[0]?.filename;
                    let splitFileName = fileName.split('.');
                    let fileNameWithoutExtension = splitFileName[0];

                    res = await prisma.blogImage.update({
                        where: {
                            id: payload?.blog_image_id
                        },
                        data: {
                            src: `${payload?.blog_image[0]?.filename}`,
                            name: fileNameWithoutExtension
                        }
                    });
                } else {
                    for (let image of payload?.blog_image) {
                        let fileName = image?.filename;
                        let splitFileName = fileName.split('.');
                        let fileNameWithoutExtension = splitFileName[0];

                        let data = {
                            name: fileNameWithoutExtension,
                            // src: `${process.env.PRODUCT_IMAGE_PATH}/${image?.filename}`,
                            src: `${image?.filename}`,
                            blog_id: BigInt(payload?.blog_id)
                        };
                        gallery.push(data);
                    }

                    res = await prisma.blogImage.createMany({
                        data: gallery
                    })

                }


            } else {
                return service_error("please provide data properly!");
            }
            await prisma.adminLog.create({
                data: {
                    note: `Blog image updated by admin.  title: (${payload?.title}),`,
                    field: "Blog",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    // async getBlogService(payload: blogPaginationSchema) {
    //     try {
    //         const prisma1 = prisma.$extends({
    //             result: {
    //                 blogImage: {
    //                     src: {
    //                         needs: { src: true, blog_id: true },
    //                         compute(image) {
    //                             // if (image.src != null && image.src != '' && image.src != undefined) {
    //                             return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.BLOG_IMAGE_PATH}/${image.blog_id}/${image.src}`
    //                             // }
    //                         },
    //                     },
    //                 }
    //             },
    //         })

    //         let conditions = [];
    //         // let condition = null;
    //         let searchWord = '';

    //         if (payload?.search) {
    //             var str = (payload?.search).trim();
    //             var newStr = str.split(" ");
    //             searchWord = newStr.join(' & ');


    //             conditions.push({
    //                 title: {
    //                     search: searchWord
    //                 },
    //                 description: {
    //                     search: searchWord
    //                 },
    //                 slug: {
    //                     search: searchWord
    //                 }
    //             })
    //         }

    //         if (payload?.status_id) {
    //             // condition = {
    //             //     status_id: payload?.status_id
    //             // };
    //             conditions.push({
    //                 status_id: payload?.status_id
    //             });
    //         }

    //         // if (payload?.dropdown) {
    //         //     // condition = { ...condition, parent: null }
    //         //     conditions.push({
    //         //         parent: null
    //         //     });
    //         // }


    //         let res = null;
    //         if (payload?.page && payload?.rowsPerPage) {
    //             res = await prisma1.blog.findMany({
    //                 skip: (payload?.page - 1) * payload?.rowsPerPage,
    //                 take: payload?.rowsPerPage,
    //                 where: {
    //                     AND: conditions
    //                 },
    //                 orderBy: {
    //                     created_at: "desc"
    //                 },
    //                 select: {
    //                     id: true,
    //                     title: true,
    //                     slug: true,
    //                     status: true,
    //                     description: true,
    //                     blogImage: {
    //                         orderBy: {
    //                             id: "asc"
    //                         },
    //                         select: {
    //                             id: true,
    //                             src: true,
    //                             name: true
    //                         }
    //                     },
    //                     tags: {
    //                         select: {
    //                             id: true,
    //                             name: true,
    //                             slug: true
    //                         }
    //                     },
    //                     categories: {
    //                         select: {
    //                             id: true,
    //                             name: true,
    //                             slug: true
    //                         }
    //                     },
    //                     created_at: true,
    //                     updated_at: true
    //                 }
    //             });
    //         } else {
    //             res = await prisma1.blog.findMany({
    //                 where: {
    //                     AND: conditions
    //                 },
    //                 orderBy: {
    //                     created_at: "desc"
    //                 },
    //                 select: {
    //                     id: true,
    //                     title: true,
    //                     slug: true,
    //                     status: true,
    //                     description: true,
    //                     blogImage: {
    //                         orderBy: {
    //                             id: "asc"
    //                         },
    //                         select: {
    //                             id: true,
    //                             src: true,
    //                             name: true
    //                         }
    //                     },
    //                     tags: {
    //                         select: {
    //                             id: true,
    //                             name: true,
    //                             slug: true
    //                         }
    //                     },
    //                     categories: {
    //                         select: {
    //                             id: true,
    //                             name: true,
    //                             slug: true
    //                         }
    //                     },
    //                     created_at: true,
    //                     updated_at: true
    //                 }
    //             });
    //         }


    //         for (let blog of res) {
    //             let blogImages = blog?.blogImage?.length;

    //             if (blogImages) {
    //                 for (let image of blog?.blogImage) {
    //                     if (image?.src)
    //                         image.src = await ImageVerification(image?.src);
    //                     // if (image?.src != null && image?.src != '' && image?.src != undefined) {
    //                     //     let img = image?.src.replace(`${process.env.BASE_PATH}/`, '');
    //                     //     console.log("img", img)
    //                     //     const exists = await fs.pathExists(`${img}`);
    //                     //     image.src = exists ? image?.src : '';
    //                     // }
    //                 }
    //             }
    //         }

    //         return service_success(res);
    //     } catch (error) {
    //         return service_error(error)
    //     }
    // }

    async getBlogService(payload: blogPaginationSchema) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    blogImage: {
                        src: {
                            needs: { src: true, blog_id: true },
                            compute(image) {
                                return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.BLOG_IMAGE_PATH}/${image.blog_id}/${image.src}`;
                            },
                        },
                    },
                },
            });

            const conditions: any[] = [];
            let searchWord = '';

            // 🔍 Search filter
            if (payload?.search) {
                const str = payload.search.trim();
                const newStr = str.split(' ');
                searchWord = newStr.join(' & ');
                conditions.push({
                    OR: [
                        { title: { search: searchWord } },
                        { description: { search: searchWord } },
                        { slug: { search: searchWord } },
                    ],
                });
            }

            // 🟢 Status filter
            if (payload?.status_id) {
                conditions.push({
                    status_id: payload.status_id,
                });
            }

            // 🏷️ Category slug filter
            if (payload?.categoryslug) {
                conditions.push({
                    categories: {
                        some: {
                            slug: payload.categoryslug,
                        },
                    },
                });
            }

            // 🧩 Pagination and query
            const pagination =
                payload?.page && payload?.rowsPerPage
                    ? {
                        skip: (payload.page - 1) * payload.rowsPerPage,
                        take: payload.rowsPerPage,
                    }
                    : {};

            const res = await prisma1.blog.findMany({
                where: { AND: conditions },
                orderBy: { created_at: 'desc' },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    status: true,
                    description: true,
                    blogImage: {
                        orderBy: { id: 'asc' },
                        select: { id: true, src: true, name: true },
                    },
                    tags: { select: { id: true, name: true, slug: true } },
                    categories: { select: { id: true, name: true, slug: true } },
                    created_at: true,
                    updated_at: true,
                },
                ...pagination,
            });

            // 🖼️ Validate image paths
            for (const blog of res) {
                const images = blog?.blogImage?.length;
                if (images) {
                    for (const image of blog.blogImage) {
                        if (image?.src) {
                            image.src = await ImageVerification(image.src);
                        }
                    }
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }


    async getResentBlogsService(payload: blogPaginationSchema) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    blogImage: {
                        src: {
                            needs: { src: true, blog_id: true },
                            compute(image) {
                                if (image.src != null && image.src != '' && image.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.BLOG_IMAGE_PATH}/${image.blog_id}/${image.src}`
                                }
                            },
                        },
                    }
                },
            })

            let res = await prisma1.blog.findMany({
                orderBy: {
                    created_at: "desc"
                },
                take: 5,
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    status: true,
                    description: true,
                    blogImage: {
                        orderBy: {
                            id: "asc"
                        },
                        select: {
                            id: true,
                            src: true,
                            name: true
                        }
                    },
                    tags: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    categories: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    created_at: true,
                    updated_at: true
                }
            });


            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async getBlogByIdService(payload: { blog_id: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    blogImage: {
                        src: {
                            needs: { src: true, blog_id: true },
                            compute(image) {
                                if (image.src != null && image.src != '' && image.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.BLOG_IMAGE_PATH}/${image.blog_id}/${image.src}`
                                }
                            },
                        },
                    }
                },
            })

            let res = await prisma1.blog.findFirst({
                where: {
                    id: payload?.blog_id
                },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    status: true,
                    description: true,
                    blogImage: {
                        orderBy: {
                            id: "asc"
                        },
                        select: {
                            id: true,
                            src: true,
                            name: true
                        }
                    },
                    tags: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    categories: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    }
                }
            });

            let blogImages = res?.blogImage?.length;

            if (blogImages && res) {
                for (let image of res.blogImage) {
                    if (image?.src) {
                        image.src = await ImageVerification(image?.src);
                        // if (image?.src != null && image?.src != '' && image?.src != undefined) {
                        //     let img = image?.src.replace(`${process.env.BASE_PATH}/`, '');
                        //     console.log("img", img)
                        //     const exists = await fs.pathExists(`${img}`);
                        //     image.src = exists ? image?.src : '';
                        // }
                    }
                }
            }
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async getBlogBySlugService(blog_slug: string) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    blogImage: {
                        src: {
                            needs: { src: true, blog_id: true },
                            compute(image) {
                                if (image.src != null && image.src != '' && image.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.BLOG_IMAGE_PATH}/${image.blog_id}/${image.src}`
                                }
                            },
                        },
                    }
                },
            })

            let res = await prisma1.blog.findFirst({
                where: {
                    slug: blog_slug
                },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    status: true,
                    description: true,
                    blogImage: {
                        orderBy: {
                            id: "asc"
                        },
                        select: {
                            id: true,
                            src: true,
                            name: true
                        }
                    },
                    tags: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    categories: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    created_at: true,
                    updated_at: true
                }
            });


            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async updateBlogService(payload: updateBlogSchema) {
        // console.log('---> ', payload);
        try {
            if (payload?.blog_id && payload?.title && payload?.slug) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.blog.count({
                        where: {
                            id: {
                                notIn: [payload?.blog_id]
                            },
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

                const res = await prisma.blog.update({
                    where: {
                        id: payload?.blog_id
                    },
                    data: {
                        title: payload?.title,
                        slug: tempSlug,
                        description: payload?.description,
                        status_id: payload?.status_id,
                        user_id: payload?.userId,
                        categories: {
                            set: payload?.category_ids
                        },
                        tags: {
                            set: payload?.tag_ids
                        }
                    }
                });


                //create tags
                // if (payload?.new_tags?.length) {
                //     for (let tag of payload?.new_tags) {
                //         const productTag = await prisma.productTags.create({
                //             data: {
                //                 name: tag.name,
                //                 slug: tag.slug
                //             }
                //         });

                //         const productTagId = productTag.id;

                //         await prisma.product.update({
                //             where: {
                //                 id: productId
                //             },
                //             data: {
                //                 tags: {
                //                     connect: {
                //                         id: productTagId
                //                     }
                //                 }
                //             }
                //         })
                //     }
                // }

                // create category and connect with product
                // if (payload?.new_categories?.length) {
                //     for (let category of payload?.new_categories) {
                //         const cat = await prisma.productCategory.create({
                //             data: {
                //                 name: category?.name,
                //                 slug: category?.slug,
                //                 parent: category?.parent_id,
                //                 status_id: 1
                //             }
                //         });

                //         let categoryId = cat.id;

                //         await prisma.product.update({
                //             where: {
                //                 id: productId
                //             },
                //             data: {
                //                 categories: {
                //                     connect: {
                //                         id: categoryId
                //                     }
                //                 }
                //             }
                //         })
                //     }
                // }
                await prisma.adminLog.create({
                    data: {
                        note: `Blog updated by admin.  title: (${payload?.title}),`,
                        field: "blog",
                        status: "updated"
                    }
                })
                return service_success(res);


            } else {
                return service_error("please provide data properly!");
            }
        } catch (error) {
            return service_error(error);
        }
    }


    async deleteMultipleBlogService(payload: { blog_ids: [] }) {
        try {
            let totalBlogDeleted = 0;

            if (payload?.blog_ids && payload?.blog_ids?.length) {
                for (let blog_id of payload?.blog_ids) {
                    const get = await prisma.blog.findFirst({
                        where: {
                            id: blog_id
                        },
                    })
                    await prisma.adminLog.create({
                        data: {
                            note: `Blog deleted by admin.  title: (${get?.title}),`,
                            field: "blog",
                            status: "deleted"
                        }
                    })
                    let checkBlog = await prisma.blog.findFirst({
                        where: {
                            id: blog_id
                        },
                        select: {
                            blogImage: {
                                select: {
                                    id: true,
                                    src: true,
                                    name: true
                                }
                            }
                        }
                    });

                    if (checkBlog?.blogImage?.length) {
                        for (let image of checkBlog?.blogImage) {
                            let deleteImageData = await prisma.blogImage.delete({
                                where: {
                                    id: image?.id
                                }
                            });
                        }

                        let catDelete = await prisma.blog.delete({
                            where: {
                                id: blog_id
                            }
                        });

                        if (catDelete?.id) {
                            totalBlogDeleted++;
                        }

                    } else {
                        let catDelete = await prisma.blog.delete({
                            where: {
                                id: blog_id
                            }
                        });

                        if (catDelete?.id) {
                            totalBlogDeleted++;
                        }
                    }
                }
            }

            return service_success({ total_deleted_item: totalBlogDeleted });
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteBlogImageService(payload: { blog_id: number, old_blog_gallery_images: any }) {
        // console.log('pay:: ', payload);

        try {
            let res = null;

            if (payload?.old_blog_gallery_images && payload?.old_blog_gallery_images?.length) {
                for (let image of payload?.old_blog_gallery_images) {
                    // console.log('ooo___> ', `${process.env.PRODUCT_IMAGE_PATH}/${imageName}`);
                    blog_file_delete(`${process.env.IMAGE_PATH}/${process.env.BLOG_IMAGE_PATH}/${image?.id}`, { deleteImage: image?.name });

                    // res = await prisma.blogImage.delete({
                    //     where: {
                    //         id: +(image?.id),
                    //     },
                    // })
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }



    // ########### blog Category Service ################

    async createBlogCategoryService(payload: createBlogCategorySchema) {
        try {
            if (payload?.name && payload?.slug) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.blogCategory.count({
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


                const res = await prisma.blogCategory.create({
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        parent: payload?.parent_id,
                        description: payload?.description,
                        status_id: payload?.status_id
                    }
                });

                const productBlogId = res.id;
                await prisma.adminLog.create({
                    data: {
                        note: `Blog category created by admin.  title: (${payload?.name}),`,
                        field: "blogCategory",
                        status: "created"
                    }
                })
                return service_success({ product_blog_id: productBlogId });
            } else {
                return service_error("Please fill up fields carefully!");
            }
        } catch (error) {
            return service_error(error);
        }
    }

    async getBlogCategoryService(payload: blogPaginationSchema) {
        try {
            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    name: {
                        search: searchWord
                    },
                    description: {
                        search: searchWord
                    },
                    slug: {
                        search: searchWord
                    }
                })
            }

            if (payload?.status_id) {
                // condition = {
                //     status_id: payload?.status_id
                // };
                conditions.push({
                    status_id: payload?.status_id
                });
            }

            if (payload?.dropdown) {
                // condition = { ...condition, parent: null }
                conditions.push({
                    parent: null
                });
            }


            let res = null;
            if (payload?.page && payload?.rowsPerPage) {
                res = await prisma.blogCategory.findMany({
                    skip: (payload?.page - 1) * payload?.rowsPerPage,
                    take: payload?.rowsPerPage,
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        status: true,
                        description: true,
                        sub_categories: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                status: true,
                                description: true,
                                sub_categories: {
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true,
                                        status: true,
                                        description: true,
                                        sub_categories: {
                                            select: {
                                                id: true,
                                                name: true,
                                                slug: true,
                                                status: true,
                                                description: true,
                                                sub_categories: true
                                            }
                                        }
                                    }
                                }
                            }
                        },
                        _count: {
                            select: {
                                blogs: true
                            }
                        }
                    }
                });
            } else {
                res = await prisma.blogCategory.findMany({
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        status: true,
                        description: true,
                        sub_categories: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                status: true,
                                description: true,
                                sub_categories: {
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true,
                                        status: true,
                                        description: true,
                                        sub_categories: {
                                            select: {
                                                id: true,
                                                name: true,
                                                slug: true,
                                                status: true,
                                                description: true,
                                                sub_categories: true
                                            }
                                        }
                                    }
                                }
                            }
                        },
                        _count: {
                            select: {
                                blogs: true
                            }
                        }
                    }
                });
            }

            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async getBlogCategoryByIdService(id: number) {
        try {
            const res = await prisma.blogCategory.findFirst({
                where: {
                    id: Number(id)
                },
                include: {
                    sub_categories: true
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateBlogCategoryService(payload: any) {
        // console.log('---> ', payload);
        try {
            if (payload?.name && payload?.slug && payload?.blog_category_id) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');


                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.blogCategory.count({
                        where: {
                            AND: [
                                {
                                    id: {
                                        notIn: [payload?.blog_category_id]
                                    }
                                },
                                {
                                    slug: tempSlug
                                }
                            ]

                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);

                const res = await prisma.blogCategory.update({
                    where: {
                        id: payload?.blog_category_id
                    },
                    data: {
                        // pink_id: payload?.id,
                        name: payload?.name,
                        slug: tempSlug,
                        parent: payload?.parent_id,
                        description: payload?.description,
                        status_id: payload?.status_id
                    }
                });
                await prisma.adminLog.create({
                    data: {
                        note: `Blog category updated by admin.  title: (${payload?.name}),`,
                        field: "blogCategory",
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

    async deleteMultipleBlogCategoryService(payload: { blog_category_ids: [] }) {
        try {
            let totalCategoryDeleted = 0;

            if (payload?.blog_category_ids && payload?.blog_category_ids?.length) {
                for (let category_id of payload?.blog_category_ids) {
                    const get = await prisma.blogCategory.findFirst({
                        where: {
                            id: category_id
                        },
                    })
                    await prisma.adminLog.create({
                        data: {
                            note: `Blog category deleted by admin.  title: (${get?.name}),`,
                            field: "blogCategory",
                            status: "deleted"
                        }
                    })
                    let checkBlog = await prisma.blogCategory.findFirst({
                        where: {
                            id: category_id
                        },
                        select: {
                            blogs: {
                                select: {
                                    id: true
                                }
                            }
                        }
                    });

                    if (!checkBlog?.blogs?.length) {
                        let catDelete = await prisma.blogCategory.delete({
                            where: {
                                id: category_id
                            }
                        });

                        if (catDelete?.id) {
                            totalCategoryDeleted++;
                        }

                    }
                }
            }

            return service_success({ total_deleted_item: totalCategoryDeleted });
        } catch (error) {
            return service_error(error);
        }
    }

    // ############# blog tag service ###############
    async createBlogTagService(payload: createBlogTagSchema) {
        try {
            if (payload?.name && payload?.slug) {
                let newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.blogTags.count({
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


                const res = await prisma.blogTags.create({
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        description: payload?.description,
                        status_id: payload?.status_id
                    }
                });
                await prisma.adminLog.create({
                    data: {
                        note: `Blog tags created by admin.  title: (${payload?.name}),`,
                        field: "blogTags",
                        status: "created"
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

    async getBlogTagService(payload: blogPaginationSchema) {
        try {
            let conditions = [];
            // let condition = null;
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');


                conditions.push({
                    name: {
                        search: searchWord
                    },
                    description: {
                        search: searchWord
                    },
                    slug: {
                        search: searchWord
                    }
                })
            }

            if (payload?.status_id) {
                // condition = {
                //     status_id: payload?.status_id
                // };
                conditions.push({
                    status_id: payload?.status_id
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
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        description: true,
                        status_id: true,
                        _count: true,
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        description: true,
                        status_id: true,
                        _count: true,
                    }
                }
            }
            const res = await prisma.blogTags.findMany(query);
            return service_success(res);
        } catch (error) {
            return service_error(error)
        }
    }

    async getBlogTagByIdService(id: number) {
        try {
            const res = await prisma.blogTags.findFirst({
                where: {
                    id: Number(id)
                }
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateBlogTagService(payload: any) {
        // console.log('---> ', payload);
        try {
            if (payload?.name && payload?.slug && payload?.blog_tag_id) {
                const newSlug = (payload?.slug).trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, '-')
                    .replace(/^-+|-+$/g, '');

                let loop = 1;
                let count = 1;
                let tempSlug = newSlug;

                do {
                    const slugCheck = await prisma.blogTags.count({
                        where: {
                            AND: [
                                {
                                    id: {
                                        notIn: [payload?.blog_tag_id]
                                    }
                                },
                                {
                                    slug: tempSlug
                                }
                            ]

                        }
                    });

                    if (!slugCheck) {
                        loop = 0;
                    } else {
                        tempSlug = `${newSlug}-${count}`;
                        count++;
                    }
                } while (loop);

                const res = await prisma.blogTags.update({
                    where: {
                        id: payload?.blog_tag_id
                    },
                    data: {
                        name: payload?.name,
                        slug: tempSlug,
                        description: payload?.description,
                        status_id: payload?.status_id,
                    }
                });
                await prisma.adminLog.create({
                    data: {
                        note: `Blog tags updated by admin.  title: (${payload?.name}),`,
                        field: "blogTags",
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

    async deleteMultipleBlogTagService(payload: { blog_tag_ids: [] }) {
        try {
            let totalTagDeleted = 0;

            for (let tag_id of payload?.blog_tag_ids) {

                const get = await prisma.blogTags.findFirst({
                    where: {
                        id: tag_id
                    },
                })
                await prisma.adminLog.create({
                    data: {
                        note: `Blog tags deleted by admin.  title: (${get?.name}),`,
                        field: "blogTags",
                        status: "deleted"
                    }
                })
                let checkProduct = await prisma.blogTags.findFirst({
                    where: {
                        id: tag_id
                    },
                    select: {
                        blogs: {
                            select: {
                                id: true
                            }
                        }
                    }
                });

                if (!checkProduct?.blogs?.length) {
                    let tagDelete = await prisma.blogTags.delete({
                        where: {
                            id: tag_id
                        }
                    });

                    if (tagDelete?.id) {
                        totalTagDeleted++;
                    }

                }
            }

            return service_success({ total_deleted_item: totalTagDeleted });
        } catch (error) {
            return service_error(error);
        }
    }

}

const init = new BlogService;
export default init;