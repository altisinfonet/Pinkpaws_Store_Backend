import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { blog_file_delete } from "../_helpers/common.helper";

class UserService {
    constructor() {
    }

    async createTestimonialService(payload: Prisma.TestimonialCreateManyInput) {
        try {
            const res = await prisma.testimonial.create({
                data: {
                    title: payload?.title,
                    description: payload?.description,
                    rating: `${payload?.rating}`,
                    customer_id: payload?.customer_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Testimonial created by admin. Title: #(${payload?.title})`,
                    field: "testimonial",
                    status: "created"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateTestimonialService(payload: Prisma.TestimonialCreateManyInput) {
        try {
            const res = await prisma.testimonial.update({
                where: {
                    id: payload?.id
                },
                data: {
                    title: payload?.title,
                    description: payload?.description,
                    rating: `${payload?.rating}`,
                    customer_id: payload?.customer_id
                }
            })
            await prisma.adminLog.create({
                data: {
                    note: `Testimonial updated by admin. Title: #(${payload?.title})`,
                    field: "testimonial",
                    status: "updated"
                }
            })
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteTestimonialService(testimonail_id: number[]) {
        try {
            if (testimonail_id && testimonail_id?.length) {
                for (let t = 0; t < testimonail_id.length; t++) {
                    const get = await prisma.testimonial.findFirst({
                        where: {
                            id: testimonail_id[t]
                        }
                    })
                    await prisma.adminLog.create({
                        data: {
                            note: `Testimonial deleted by admin. Title: #(${get?.title})`,
                            field: "testimonial",
                            status: "deleted"
                        }
                    })
                    await prisma.testimonialImage.deleteMany({
                        where: {
                            testimonialId: testimonail_id[t]
                        }
                    });
                    const res = await prisma.testimonial.deleteMany({
                        where: {
                            id: testimonail_id[t]
                        }
                    });
                }
            }
            return service_success("Deleted Recode Successfully Completed!");
        } catch (error) {
            return service_error(error);
        }
    }

    async getTestimonialService(payload: { page: number, rowsPerPage: number, search: any }) {
        try {
            let conditions = [];
            // let condition = null;
            let searchWord = '';
            //var str = payload?.search.trim();

            if (payload?.search) {
                var str = payload.search.trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');
                


                // conditions.push({
                //     rating: {
                //         search: searchWord
                //     },
                //     description: {
                //         search: searchWord
                //     },
                //     title: {
                //         // search: searchWord
                //         equals: str
                //     }
                // })

                conditions.push({
                    OR: [
                        {
                            title: {
                                contains: str,
                                mode: 'insensitive'
                            }
                        },
                        {
                            description: {
                                search: searchWord
                            }
                        },
                        {
                            rating: {
                                search: searchWord
                            }
                        },
                        {
                            customer:{
                                OR: [
                                    {
                                      first_name: {
                                        contains: str,
                                        mode: 'insensitive'
                                      }
                                    },
                                    {
                                      last_name: {
                                        contains: str,
                                        mode: 'insensitive'
                                      }
                                    }
                                  ]
                            }
                        }
                    ]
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
                        description: true,
                        rating: true,
                        customer: {
                            select: {
                                first_name: true,
                                last_name: true
                            }
                        },
                        title: true,
                        images:{
                            select:{
                                image_url:true
                            },
                            take:1
                        }
                    }
                }
            } else {
                query = {
                    where: {
                        AND: conditions
                    },
                    select: {
                        id: true,
                        description: true,
                        rating: true,
                        customer: {
                            select: {
                                first_name: true,
                                last_name: true
                            }
                        },
                        title: true,
                        images:{
                            select:{
                                image_url:true
                            },
                            take:1
                        }
                    }
                }
            }

            const res:any[] = await prisma.testimonial.findMany(query);
            const finalRes = res.map(t => ({
                ...t,
                images: t.images?.length
                    ? [
                        {
                            src: `${process.env.BASE_PATH}/uploads/testimonials/${t.id}/${t.images[0].image_url}`
                        }
                    ]
                    : []
            }));
            return service_success(finalRes);
        } catch (error) {
            return service_error(error);
        }
    }

    async getTestimonialByIdService(testimonail_id: number) {
        try {
            const res = await prisma.testimonial.findFirst({
                where: {
                    id: +(testimonail_id)
                },
                select: {
                    id: true,
                    description: true,
                    rating: true,
                    customer_id: true,
                    title: true,
                    images:{
                        select:{
                            id:true,
                            image_url:true
                        },
                        take:1
                    }
                }
            });
            let updatedRes = null;
            if (res) {
                updatedRes = {
                    id: res.id,
                    description: res.description,
                    rating: res.rating,
                    customer_id: res.customer_id,
                    title: res.title,
                    src: res.images?.length
                        ? `${process.env.BASE_PATH}/uploads/testimonials/${res.id}/${res.images[0].image_url}`
                        : null
                };
            }
            return service_success(updatedRes);
        } catch (error) {
            return service_error(error);
        }
    }

    // client side
    async getTestimonialsService() {
        try {
            const res:any[] = await prisma.testimonial.findMany({
                select: {
                    id: true,
                    description: true,
                    rating: true,
                    title: true,
                    images:{
                        select:{
                            image_url:true
                        },
                        take:1
                    },
                    customer: {
                        select: {
                            id: true,
                            first_name: true,
                            last_name: true,
                            avatar_url: true
                        }
                    },
                }
            });
            const finalRes = res.map(t => ({
                ...t,
                images: t.images?.length
                    ? [
                        {
                            src: `${process.env.BASE_PATH}/uploads/testimonials/${t.id}/${t.images[0].image_url}`
                        }
                    ]
                    : []
            }));
            //console.log('res is ----->>>>>',res)
            return service_success(finalRes);
        } catch (error) {
            return service_error(error);
        }
    }

    async updateTestimonialImageService(payload: any) {
        try {
          let res = null;
      
          if (payload?.testimonialId && payload?.image_url && payload?.image_url?.length) {
            const oldImages = await prisma.testimonialImage.findMany({
                where: { testimonialId: +payload.testimonialId }
              });
        
              if (oldImages?.length) {
                for (let image of oldImages) {
                  blog_file_delete(
                    `${process.env.IMAGE_PATH}/${process.env.TESTIMONIAL_IMAGE_PATH}/${payload.testimonialId}`,
                    { deleteImage: image?.image_url }
                  );
                  await prisma.testimonialImage.delete({
                    where: { id: image.id }
                  });
                }
              }
            let gallery = [];
      
            if (payload?.testimonial_image_id) {
              let fileName = payload?.image_url[0]?.filename;
              let splitFileName = fileName.split(".");
              let fileNameWithoutExtension = splitFileName[0];
      
              res = await prisma.testimonialImage.update({
                where: {
                  id: payload?.testimonial_image_id,
                },
                data: {
                  image_url: fileName,
                },
              });
            } else {
              // Add multiple testimonial images
              for (let image of payload?.image_url) {
                let fileName = image?.filename;
                let splitFileName = fileName.split(".");
                let fileNameWithoutExtension = splitFileName[0];
      
                let data = {
                  image_url: fileName,
                  testimonialId: +(payload?.testimonialId),
                };
                gallery.push(data);
              }
      
              res = await prisma.testimonialImage.createMany({
                data: gallery,
              });
            }
          } else {
            return service_error("Please provide data properly!");
          }
      
          await prisma.adminLog.create({
            data: {
              note: `Testimonial image updated by admin. title: (${payload?.title}),`,
              field: "testimonial",
              status: "updated",
            },
          });
      
          return service_success(res);
        } catch (error) {
          return service_error(error);
        }
      }
      

      async deleteTestimonialImageService(payload: { testimonialId: number; old_testimonial_images: any }) {
        try {
          let res = null;
          //console.log('testimonialId is --------->>>>>>>>>',payload.testimonialId)
          //console.log('old_testimonial_images is ---------->>>>>>>>>',payload.old_testimonial_images)
      
          if (payload?.old_testimonial_images && payload?.old_testimonial_images?.length) {
            for (let image of payload?.old_testimonial_images) {
              blog_file_delete(
                `${process.env.IMAGE_PATH}/${process.env.TESTIMONIAL_IMAGE_PATH}/${payload?.testimonialId}`,
                { deleteImage: image?.image_url }
              );
            }
          }
      
          return service_success(res);
        } catch (error) {
          return service_error(error);
        }
      }
      
}

export default new UserService;