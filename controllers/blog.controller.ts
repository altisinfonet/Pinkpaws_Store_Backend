import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import BlogService from "../services/blog.service";
import { blogResponseSchema } from "../type/blog.type";
import { blog_image_move } from "../_helpers/common.helper";


class BlogController {

    // ############# blog ###############
    async createBlog(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const serviceRes: blogResponseSchema = await BlogService.createBlogService({ ...req?.body, userId: userId });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Blog Created Successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateBlog(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const serviceRes: blogResponseSchema = await BlogService.updateBlogService({ ...req?.body, userId: userId });
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Blog Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMultipleBlog(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.deleteMultipleBlogService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Blog Category Delete Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateBlogImage(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.updateBlogImageService({ ...req?.body, ...req?.files });
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                const fileRes = blog_image_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.BLOG_IMAGE_PATH}`, { ...req?.files }, req?.body?.blog_id);

                if (fileRes?.success) {
                    const deleteFileRes = await BlogService.deleteBlogImageService({ ...req?.body });
                    if (deleteFileRes?.success) {
                        __success("Blog Image Updated", JSON.parse(updatedData), res, false);
                    }
                }
            } else {
                __error(serviceRes.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getBlog(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.getBlogService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                __success("All Blogs", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async getResentBlogs(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.getResentBlogsService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                __success("Resent blogs", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }



    async getBlogById(req: Request, res: Response) {
        try {
            if (req?.params?.id) {
                const id: number = +(req?.params?.id);
                const serviceRes: blogResponseSchema = await BlogService.getBlogByIdService({ ...req?.body, blog_id: id });
                // serviceRes.data['id'] = serviceRes.data['id'].toString();
                if (serviceRes?.success) {
                    const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                        return typeof value === 'bigint' ? value = value.toString() : value
                    })

                    __success("All Blogs", JSON.parse(updatedData), res, false);
                } else {
                    __error(serviceRes?.error, res);
                }
            } else {
                __error("please provide blog id!", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getBlogBySlug(req: Request, res: Response) {
        try {
            if (req?.params?.slug) {
                const slug: string = req?.params?.slug;
                const serviceRes: blogResponseSchema = await BlogService.getBlogBySlugService(slug);
                // serviceRes.data['id'] = serviceRes.data['id'].toString();
                if (serviceRes?.success) {
                    const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                        return typeof value === 'bigint' ? value = value.toString() : value
                    })

                    __success("Blog details", JSON.parse(updatedData), res, false);
                } else {
                    __error(serviceRes?.error, res);
                }
            } else {
                __error("please provide blog slug", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // ############ blog category #############
    async createBlogCategory(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.createBlogCategoryService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            // console.log(updatedData, 'update...');
            __success("Blog Category Created Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getBlogCatgory(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.getBlogCategoryService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Blog categories", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getBlogCategoryById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: blogResponseSchema = await BlogService.getBlogCategoryByIdService(id);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Blog Category details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateBlogCategory(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.updateBlogCategoryService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Blog Category Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMultipleBlogCategory(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.deleteMultipleBlogCategoryService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Blog Category Delete Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // ############ blog tag ####################
    async createBlogTag(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.createBlogTagService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            // console.log(updatedData, 'update...');
            __success("Blog Tag Created Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getBlogTag(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.getBlogTagService(req?.body);
            // serviceRes.data['id'] = serviceRes.data['id'].toString();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Blog Tags", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getBlogTagById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            if (id) {
                const serviceRes: blogResponseSchema = await BlogService.getBlogTagByIdService(id);
                if (serviceRes?.error) {
                    return __error(serviceRes?.error, res);
                }
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Blog Tag details", JSON.parse(updatedData), res, false);

            } else {
                __error("please provide blog tag id", res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateBlogTag(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.updateBlogTagService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Blog Tag Update is Successful", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteMultipleBlogTag(req: Request, res: Response) {
        try {
            const serviceRes: blogResponseSchema = await BlogService.deleteMultipleBlogTagService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Blog Tag has Deleted Successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
}

const init = new BlogController;
export default init;