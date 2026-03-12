import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import testimonialService from "../services/testimonial.service";
import { serviceResponse } from "../type/common.type";
import {testimonial_image_move } from "../_helpers/common.helper";
import prisma from "../util/prisma_client";
const { createTestimonialService, updateTestimonialService, deleteTestimonialService, getTestimonialService, getTestimonialByIdService, getTestimonialsService ,updateTestimonialImageService , deleteTestimonialImageService} = testimonialService;

class TestimonialController {
    constructor() { }

    async createTestimonial(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createTestimonialService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Testimonial is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateTestimonial(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await updateTestimonialService(req?.body);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Testimonial is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteTestimonial(req: Request, res: Response) {
        try {
            const testimonail_id = req?.body?.testimonail_id;
            const serviceRes: serviceResponse = await deleteTestimonialService(testimonail_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            if (serviceRes.error) {
                return __error(serviceRes.error, res);
            }
            __success("Testimonial is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getTestimonial(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getTestimonialService(req.body);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Testimonials", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async getTestimonialById(req: Request, res: Response) {
        try {
            const testimonail_id: number = +(req?.params?.id);
            // const testimonail_id: number = +(req?.body?.testimonail_id);
            const serviceRes: serviceResponse = await getTestimonialByIdService(testimonail_id);

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Testimonial Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }


    // client side
    async getTestimonials(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getTestimonialsService();

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Testimonials", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async updateTestimonialImage (req: Request, res: Response){
        try {
            const serviceRes:any = await updateTestimonialImageService({ ...req?.body, ...req?.files });
            //console.log('serviceRes is -------<<<>>>>>>',serviceRes)
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                const fileRes = testimonial_image_move(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`, `${process.env.IMAGE_PATH}/${process.env.TESTIMONIAL_IMAGE_PATH}`, { ...req?.files }, req?.body?.testimonialId);
                //console.log('fileRes is ------->>>>>>>>>',fileRes)

                if (fileRes?.success) {
                    const oldImages = await prisma.testimonialImage.findMany({
                        where: { testimonialId: +req?.body?.testimonialId }
                    });
                    //const deleteFileRes = await deleteTestimonialImageService({ ...req?.body });
                    const deleteFileRes = await deleteTestimonialImageService({
                        ...req?.body,
                        old_testimonial_images: oldImages
                    });
                    if (deleteFileRes?.success) {
                        __success("Testmonial Image updated successfully", JSON.parse(updatedData), res, false);
                    }
                }
            } else {
                __error(serviceRes.error, res);
            }
            
        } catch (error:any) {
            __error(error?.message, res);
        }
    }
}

export default new TestimonialController;