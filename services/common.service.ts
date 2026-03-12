import { createStatusSchema } from "../type/status.type";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { query } from "express";
import { getStatusId } from "../util/common";

class StatusService {
    constructor() { }

    async getTotalItemsService(payload: { itemName: string }, data: any) {
        try {

            // const dataCustom = {
            //     products: prisma.product,
            //     categories: prisma.productCategory,
            //     attributes: prisma.productAttribute,
            //     product_tag: prisma.productTags,
            //     coupon: prisma.coupon,
            //     storeLocator: prisma.storeLocation,
            //     testimonial: prisma.testimonial,
            //     user: prisma.user
            // }

            console.log('data: ', data)

            let totalItem = 0;
            let totalPublished = 0;
            let totalDraft = 0;
            let totalTrash = 0;
            let totalDataPerPage = 10;
            let totalPage = 0;
            // let condition = null;
            let searchWord = '';


            if (payload?.itemName === 'products') {
                let conditions = [];
                let conditionsWithStatus = [];

                let publishedStatusData = await getStatusId('Published');
                let publishedStatusId = publishedStatusData?.id;

                let draftStatusData = await getStatusId('Draft');
                let draftStatusId = draftStatusData?.id;

                console.log("data: ", data);
                if (data?.search) {
                    var str = (data?.search).trim();
                    var sanitizedStr = str.replace(/[&|\\$%@"`*+><!^()]/g, '');
                    var newStr = sanitizedStr.replace(/\s+/g, ' ').split(" ");
                    searchWord = newStr.join(' & ');
                    if (!data?.stock_id && !data?.type_id) {
                        conditionsWithStatus.push({
                            OR: [
                                {
                                    name: {
                                        search: searchWord,
                                        mode: "insensitive"
                                    }
                                },
                                {
                                    slug: {
                                        search: searchWord,
                                        mode: "insensitive"
                                    }
                                },
                                {
                                    itemCode: {
                                        search: searchWord,
                                        mode: "insensitive"
                                    }
                                },
                                {
                                    variations: {
                                        some: {
                                            itemCode: {
                                                search: searchWord,
                                                mode: "insensitive"
                                            }
                                        }
                                    }
                                }
                            ]
                        })
                        conditions.push({
                            OR: [
                                {
                                    name: {
                                        search: searchWord,
                                        mode: "insensitive"
                                    }
                                },
                                {
                                    slug: {
                                        search: searchWord,
                                        mode: "insensitive"
                                    }
                                },
                                {
                                    itemCode: {
                                        search: searchWord,
                                        mode: "insensitive"
                                    }
                                },
                                {
                                    variations: {
                                        some: {
                                            itemCode: {
                                                search: searchWord,
                                                mode: "insensitive"
                                            }
                                        }
                                    }
                                }
                            ]
                        });
                    }
                }

                if (data?.stock_id && data?.stock_id != "null" && data?.stock_id != "undefined") {
                    conditions.push({
                        stock_status_id: +(data?.stock_id)
                    });

                    conditionsWithStatus.push({
                        stock_status_id: +(data?.stock_id)
                    })
                }

                if (data?.type_id && data?.type_id != "null" && data?.stock_id != "undefined") {
                    conditions.push({
                        type_id: +(data?.type_id)
                    });

                    conditionsWithStatus.push({
                        type_id: +(data?.type_id)
                    })
                }

                if (data?.status_id && data?.status_id != "null" && data?.status_id != "undefined") {
                    conditionsWithStatus.push({
                        status_id: +(data?.status_id)
                    })
                }

                if (data?.category_id && data?.category_id != "null" && data?.category_id != "undefined") {
                    conditions.push({
                        categories: {
                            some: {
                                id: data?.category_id
                            }
                        }
                    });
                }


                console.log('con: ', conditions)
                totalItem = await prisma.product.count({
                    where: {
                        AND: conditions
                    }
                });
                console.log('totalItem: ', totalItem)

                totalPublished = await prisma.product.count({
                    where: {
                        AND: conditions,
                        status_id: publishedStatusId
                    }
                });

                totalDraft = await prisma.product.count({
                    where: {
                        AND: conditions,
                        status_id: draftStatusId
                    }
                });

                totalTrash = await prisma.product.count({
                    where: {
                        AND: conditions,
                        deleted_at: true
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'categories') {
                let conditions = [];
                console.log("data: ", data);
                const category_id = data?.type_id
                if (data?.search) {
                    var str = (data?.search).trim();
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

                totalItem = await prisma.productCategory.count({
                    where: {
                        AND: conditions,
                        parent: category_id ? category_id : null
                    }
                });

                totalPublished = await prisma.productCategory.count({
                    where: {
                        AND: conditions,
                        status_id: 1,
                        parent: category_id ? category_id : null
                    }
                });

                totalDraft = await prisma.productCategory.count({
                    where: {
                        AND: conditions,
                        status_id: 3,
                        parent: category_id ? category_id : null
                    }
                });

                totalTrash = await prisma.productCategory.count({
                    where: {
                        AND: conditions,
                        deleted_at: true,
                        parent: category_id ? category_id : null
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'attributes') {
                let conditions = [];
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    conditions.push({
                        name: {
                            search: searchWord
                        },
                        slug: {
                            search: searchWord
                        }
                    })
                }

                totalItem = await prisma.productAttribute.count({
                    where: {
                        AND: conditions
                    }
                });
                totalPublished = await prisma.productAttribute.count({
                    where: {
                        AND: conditions,
                        status_id: 1
                    }
                });

                totalDraft = await prisma.productAttribute.count({
                    where: {
                        AND: conditions,
                        status_id: 3
                    }
                });

                totalTrash = await prisma.productAttribute.count({
                    where: {
                        AND: conditions,
                        deleted_at: true
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'product_tag') {
                let conditions = [];
                if (data?.search) {
                    var str = (data?.search).trim();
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

                totalItem = await prisma.productTags.count({
                    where: {
                        AND: conditions
                    }
                });
                totalPublished = await prisma.productTags.count({
                    where: {
                        AND: conditions,
                        status_id: 1
                    }
                });

                totalDraft = await prisma.productTags.count({
                    where: {
                        AND: conditions,
                        status_id: 3
                    }
                });

                totalTrash = await prisma.productTags.count({
                    where: {
                        AND: conditions,
                        deleted_at: true
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'coupon') {
                let conditions = [];
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    conditions.push({
                        code: {
                            search: searchWord
                        },
                        descriptions: {
                            search: searchWord
                        }
                    })
                }

                totalItem = await prisma.coupon.count({
                    where: {
                        AND: conditions
                    }
                });
                totalPublished = await prisma.coupon.count({
                    where: {
                        AND: conditions
                    }
                });

                totalDraft = await prisma.coupon.count({
                    where: {
                        AND: conditions
                    }
                });

                totalTrash = await prisma.coupon.count({
                    where: {
                        AND: conditions
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'storeLocator') {
                let conditions = [];
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    conditions.push({
                        title: {
                            search: searchWord
                        },
                        slug: {
                            search: searchWord
                        },
                        address_1: {
                            search: searchWord
                        },
                        address_2: {
                            search: searchWord
                        }
                    })
                }

                totalItem = await prisma.storeLocation.count({
                    where: {
                        AND: conditions
                    }
                });
                totalPublished = await prisma.storeLocation.count({
                    where: {
                        AND: conditions
                    }
                });

                totalDraft = await prisma.storeLocation.count({
                    where: {
                        AND: conditions
                    }
                });

                totalTrash = await prisma.storeLocation.count({
                    where: {
                        AND: conditions
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'testimonial') {
                let conditions = [];
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');
                    conditions.push({
                        rating: {
                            search: searchWord
                        },
                        description: {
                            search: searchWord
                        },
                        title: {
                            search: searchWord
                        }
                    })
                }

                totalItem = await prisma.testimonial.count({
                    where: {
                        AND: conditions
                    }
                });
                totalPublished = await prisma.testimonial.count({
                    where: {
                        AND: conditions,
                    }
                });

                totalDraft = await prisma.testimonial.count({
                    where: {
                        AND: conditions,
                    }
                });

                totalTrash = await prisma.testimonial.count({
                    where: {
                        AND: conditions,
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'user') {
                let conditions = [];
                // console.log("data:::::::::>>>>>>", data);
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    const isNumber = !isNaN(Number(searchWord));
                    // conditions.push({
                    //     id: {
                    //         search: searchWord
                    //     },
                    //     username: {
                    //         search: searchWord
                    //     },
                    //     email: {
                    //         search: searchWord
                    //     },
                    //     display_name: {
                    //         search: searchWord
                    //     }
                    //     // role: {
                    //     //     label: {
                    //     //         search: searchWord
                    //     //     }
                    //     // }
                    // })
                    conditions.push({
                        OR: [
                            ...(isNumber
                                ? [
                                    {
                                        id: {
                                            equals: Number(searchWord),
                                        },
                                    },
                                ]
                                : []),
                            { username: { contains: searchWord, mode: "insensitive" } },
                            { email: { contains: searchWord, mode: "insensitive" } },
                            { phone_no: { contains: searchWord, mode: "insensitive" } },
                            { first_name: { contains: searchWord, mode: "insensitive" } },
                            { last_name: { contains: searchWord, mode: "insensitive" } },
                            {
                                AND: [
                                    { first_name: { contains: searchWord.split(" ")[0], mode: "insensitive" } },
                                    { last_name: { contains: searchWord.split(" ")[1] ?? "", mode: "insensitive" } }
                                ]
                            }
                        ]
                    });
                }
                if (data?.type_id) {
                    conditions.push({
                        role: {
                            label: data?.type_id
                        }
                    });
                }

                totalItem = await prisma.user.count({
                    where: {
                        AND: conditions
                    }
                });

                totalPublished = await prisma.user.count({
                    where: {
                        AND: conditions,
                        status_id: 1
                    }
                });

                totalDraft = await prisma.user.count({
                    where: {
                        AND: conditions,
                        status_id: 3
                    }
                });

                totalTrash = await prisma.user.count({
                    where: {
                        AND: conditions,
                        deleted_at: true
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            // if (payload?.itemName === 'order') {
            //     let conditions = [];
            //     console.log("data: ", data);
            //     if (data?.search) {
            //         var str = (data?.search).trim();
            //         var newStr = str.split(" ");
            //         let searchWord1 = +(data?.search).trim();

            //         conditions.push({
            //             id: {
            //                 in: [searchWord1]
            //             }
            //         });
            //     }

            //     totalItem = await prisma.order.count({
            //         where: {
            //             AND: conditions
            //         }
            //     });

            //     totalPublished = await prisma.order.count({
            //         where: {
            //             AND: conditions,
            //         }
            //     });

            //     totalPage = +(Math.ceil(totalItem / totalDataPerPage));

            //     totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            // }

            if (payload?.itemName === 'order') {
                let conditions: any[] = [];
                if (data?.search) {
                    const orConditions = [];
                    const search = data.search.trim();
                    if (search === "deleted") {
                        orConditions.push({
                            isDeleted: true
                        });
                    } else {
                        const searchAsNumber = Number(search);
                        const isNumber = !isNaN(searchAsNumber);
                        const nameParts = search.split(" ");


                        if (isNumber) {
                            orConditions.push({
                                id: {
                                    in: [searchAsNumber],
                                },
                            });
                        }
                        orConditions.push({
                            user: {
                                first_name: {
                                    contains: search,
                                    mode: "insensitive",
                                },
                            },
                        });
                        orConditions.push({
                            user: {
                                phone_no: {
                                    contains: searchWord,
                                    mode: "insensitive",
                                }
                            }
                        });
                        orConditions.push({
                            user: {
                                last_name: {
                                    contains: search,
                                    mode: "insensitive",
                                },
                            },
                        });
                        orConditions.push({
                            order_status: {
                                order_status: {
                                    title: {
                                        contains: search,
                                        mode: "insensitive",
                                    },
                                }
                            },
                        });
                        if (nameParts.length > 1) {
                            orConditions.push({
                                user: {
                                    AND: [
                                        {
                                            first_name: {
                                                contains: nameParts[0],
                                                mode: "insensitive",
                                            },
                                        },
                                        {
                                            last_name: {
                                                contains: nameParts[1],
                                                mode: "insensitive",
                                            },
                                        },
                                    ],
                                },
                            });
                        }
                    }
                    conditions.push({ OR: orConditions });
                }

                totalItem = await prisma.order.count({
                    where: {
                        AND: conditions,
                    },
                });

                totalPublished = await prisma.order.count({
                    where: {
                        AND: conditions,
                    },
                });

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));
                totalPage = totalPage === 0 ? (totalItem > 0 ? 1 : 0) : totalPage;
            }

            if (payload?.itemName === 'review') {
                // let conditions = [];
                console.log("data: ", data);
                let totalReviewIds: any = [];
                // if (data?.search) {
                //     var str = (data?.search).trim();
                //     var newStr = str.split(" ");
                //     searchWord = newStr.join(' & ');

                //     // conditions.push({
                //     //     user: {
                //     //         first_name: {
                //     //             search: searchWord
                //     //         },
                //     //         last_name: {
                //     //             search: searchWord
                //     //         }
                //     //     }
                //     // })

                //     if (["PENDING", "ACTIVATED", "DEACTIVATED"].includes(str)) {
                //         conditions.push({
                //             review_status: {
                //                 equals: str
                //             }
                //         })
                //     }
                // }

                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    const regexPattern = /id:\d+/;
                    // Test if the string matches the regex pattern
                    const isMatch = regexPattern.test(str);

                    if (isMatch) {
                        console.log("is: ", isMatch);
                        const components = str.split(':');
                        const reviewId = +components[components.length - 1];

                        totalItem = await prisma.userReview.count({
                            where: {
                                id: reviewId
                            }
                        });

                        totalPublished = await prisma.userReview.count({
                            where: {
                                id: reviewId
                            }
                        });

                        totalDraft = await prisma.userReview.count({
                            where: {
                                id: reviewId
                            }
                        });

                        totalTrash = await prisma.userReview.count({
                            where: {
                                id: reviewId
                            }
                        })
                    } else {
                        // conditions.push({
                        //     user: {
                        //         first_name: {
                        //             search: searchWord
                        //         },
                        //         last_name: {
                        //             search: searchWord
                        //         }
                        //     }
                        // })

                        const reviewData1 = await prisma.userReview.findMany({
                            where: {
                                AND: {
                                    user: {
                                        first_name: {
                                            search: searchWord
                                        },
                                        last_name: {
                                            search: searchWord
                                        }
                                    }
                                }
                            },
                            select: {
                                id: true,
                            }
                        });

                        for (let review of reviewData1) {
                            totalReviewIds.push(review?.id);
                        }


                        if (["pending", "PENDING", "activated", "ACTIVATED", "deactivated", "DEACTIVATED"].includes(data?.search)) {
                            // conditions.push({
                            //     review_status: {
                            //         equals: str
                            //     }
                            // })
                            let status: any = "PENDING";
                            if (data?.search === "activated" || data?.search === "ACTIVATED") {
                                status = "ACTIVATED";
                            } else if (data?.search === "deactivated" || data?.search === "DEACTIVATED") {
                                status = "DEACTIVATED"
                            }

                            const reviewData2 = await prisma.userReview.findMany({
                                where: {
                                    review_status: {
                                        equals: status
                                    }
                                },
                                select: {
                                    id: true
                                }
                            });

                            for (let review of reviewData2) {
                                totalReviewIds.push(review?.id);
                            }
                        }

                        console.log('totalReviewIds: ', totalReviewIds);

                        totalItem = await prisma.userReview.count({
                            where: {
                                id: {
                                    in: [...totalReviewIds]
                                }
                            }
                        });

                        totalPublished = await prisma.userReview.count({
                            where: {
                                id: {
                                    in: [...totalReviewIds]
                                }
                            }
                        });

                        totalDraft = await prisma.userReview.count({
                            where: {
                                id: {
                                    in: [...totalReviewIds]
                                }
                            }
                        });

                        totalTrash = await prisma.userReview.count({
                            where: {
                                id: {
                                    in: [...totalReviewIds]
                                }
                            }
                        })
                    }

                }

                if (!data?.search) {
                    totalItem = await prisma.userReview.count({
                    });

                    totalPublished = await prisma.userReview.count({
                    });

                    totalDraft = await prisma.userReview.count({
                    });

                    totalTrash = await prisma.userReview.count({
                    })
                }

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'discount') {
                let conditions: any[] = [];
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    conditions.push({
                        title: {
                            contains: searchWord,
                            mode: "insensitive"
                        }
                    },
                        {
                            discountType: {
                                lable: {
                                    contains: searchWord,
                                    mode: "insensitive"
                                }
                            }
                        })
                }

                let conData: any = {};
                if (conditions.length) {
                    conData['where'] = {
                        OR: conditions
                    }
                }

                totalItem = await prisma.discount.count(conData);
                totalPublished = await prisma.discount.count(conData);

                // totalDraft = await prisma.discount.count(conData);

                // totalTrash = await prisma.discount.count(conData)

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'blogs') {
                let conditions = [];
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    conditions.push({
                        title: {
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

                totalItem = await prisma.blog.count({
                    where: {
                        AND: conditions
                    }
                });
                totalPublished = await prisma.blog.count({
                    where: {
                        AND: conditions,
                        status_id: 1
                    }
                });

                totalDraft = await prisma.blog.count({
                    where: {
                        AND: conditions,
                        status_id: 3
                    }
                });

                totalTrash = await prisma.blog.count({
                    where: {
                        AND: conditions
                        // deleted_at: true
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'blog_tag') {
                let conditions = [];
                if (data?.search) {
                    var str = (data?.search).trim();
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

                totalItem = await prisma.blogTags.count({
                    where: {
                        AND: conditions
                    }
                });
                totalPublished = await prisma.blogTags.count({
                    where: {
                        AND: conditions,
                        status_id: 1
                    }
                });

                totalDraft = await prisma.blogTags.count({
                    where: {
                        AND: conditions,
                        status_id: 3
                    }
                });

                totalTrash = await prisma.blogTags.count({
                    where: {
                        AND: conditions,
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'blog_categories') {
                let conditions = [];
                console.log("data: ", data);
                if (data?.search) {
                    var str = (data?.search).trim();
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

                totalItem = await prisma.blogCategory.count({
                    where: {
                        AND: conditions
                    }
                });

                totalPublished = await prisma.blogCategory.count({
                    where: {
                        AND: conditions,
                        status_id: 1
                    }
                });

                totalDraft = await prisma.blogCategory.count({
                    where: {
                        AND: conditions,
                        status_id: 3
                    }
                });

                totalTrash = await prisma.blogCategory.count({
                    where: {
                        AND: conditions,
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'page') {
                console.log("payload?.itemName", payload?.itemName)
                let conditions: any[] = [];
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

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

                let conData: any = {};
                if (conditions.length) {
                    conData['where'] = {
                        OR: conditions
                    }
                }

                totalItem = await prisma.pages.count(conData);
                totalPublished = await prisma.pages.count(conData);

                // totalDraft = await prisma.discount.count(conData);

                // totalTrash = await prisma.discount.count(conData)

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'home_banner') {
                let conditions = [];
                console.log("data: ", data);
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    conditions.push({
                        title: {
                            search: searchWord
                        }
                    })
                }

                totalItem = await prisma.homeBanner.count({
                    where: {
                        AND: conditions
                    }
                });

                totalPublished = await prisma.homeBanner.count({
                    where: {
                        AND: conditions,
                        status_id: 1
                    }
                });

                totalDraft = await prisma.homeBanner.count({
                    where: {
                        AND: conditions,
                        status_id: 3
                    }
                });

                totalTrash = await prisma.homeBanner.count({
                    where: {
                        AND: conditions,
                        // deleted_at: true
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }


            if (payload?.itemName === 'seller_banner') {
                let conditions = [];
                console.log("data: ", data);
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    conditions.push({
                        title: {
                            search: searchWord
                        }
                    })
                }

                totalItem = await prisma.bestSellerBanner.count({
                    where: {
                        AND: conditions
                    }
                });

                totalPublished = await prisma.bestSellerBanner.count({
                    where: {
                        AND: conditions,
                        status_id: 1
                    }
                });

                totalDraft = await prisma.bestSellerBanner.count({
                    where: {
                        AND: conditions,
                        status_id: 3
                    }
                });

                totalTrash = await prisma.bestSellerBanner.count({
                    where: {
                        AND: conditions,
                        // deleted_at: true
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }

            if (payload?.itemName === 'hsn') {
                let conditions = [];
                console.log("data: ", data);
                if (data?.search) {
                    var str = (data?.search).trim();
                    var newStr = str.split(" ");
                    searchWord = newStr.join(' & ');

                    conditions.push({
                        hsn_no: +searchWord
                    })
                }

                totalItem = await prisma.gST.count({
                    where: {
                        AND: conditions
                    }
                });

                totalPublished = await prisma.gST.count({
                    where: {
                        AND: conditions,
                        // status_id: 1
                    }
                });

                totalDraft = await prisma.gST.count({
                    where: {
                        AND: conditions,
                        // status_id: 3
                    }
                });

                totalTrash = await prisma.gST.count({
                    where: {
                        AND: conditions,
                        // deleted_at: true
                    }
                })

                totalPage = +(Math.ceil(totalItem / totalDataPerPage));

                totalPage == 0 ? totalItem > 0 ? 1 : 0 : totalPage;
            }


            return service_success({
                totalItem,
                totalPublished,
                totalDraft,
                totalTrash,
                totalPage
            });
        } catch (error) {
            return service_error(error);
        }
    }

    async productSearchService(payload: { search: string }) {
        try {
            let conditions: any[] = [];
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var sanitizedStr = str.replace(/[&|\\$%@"`*+><!^()]/g, '');
                var newStr = sanitizedStr.replace(/\s+/g, ' ').split(" ");
                searchWord = newStr.join(' & ');

                conditions.push({
                    OR: [
                        {
                            name: {
                                search: searchWord
                            }
                        },
                        {
                            itemCode: {
                                search: searchWord
                            }
                        },
                        {
                            variations: {
                                some: {
                                    itemCode: {
                                        search: searchWord,
                                        mode: "insensitive"
                                    }
                                }
                            }
                        }
                    ]
                });
            }

            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                            },
                        },
                    },
                    product: {
                        label: {
                            needs: { itemCode: true, name: true },
                            compute(pro) {

                                let label = `#${pro.itemCode} ${pro.name}`;
                                return label;
                            },
                        },
                    },
                    productVariation: {
                        label: {
                            needs: { itemCode: true },
                            compute(pro) {

                                let label = `#${pro.itemCode}`;
                                return label;
                            },
                        },
                    }
                },
            })

            let proRes = await prisma1.product.findMany({
                where: {
                    AND: conditions,
                    status_id: BigInt(1),
                },
                select: {
                    id: true,
                    label: true,
                    itemCode: true,
                    images: {
                        select: {
                            name: true,
                            src: true
                        }
                    },
                    variations: {
                        select: {
                            itemCode: true,
                            label: true,
                        }
                    }
                }
            });
            return service_success(proRes)
        } catch (error: any) {
            return service_error(error)
        }
    }
    async searchProductsService(payload: { search: string }) {
        try {
            const { search } = payload;
            if (!search) {
                return service_error("Item code is required");
            }

            // -----------------------------
            // 1️⃣ Search Products by itemCode
            // -----------------------------
            const products = await prisma.product.findMany({
                where: {
                    deleted_at: false,
                    status_id: 1,
                    // stock_quantity: {
                    //     gt: 0,
                    // },
                    itemCode: { contains: search, mode: "insensitive" },
                },
                select: {
                    id: true,
                    name: true,
                    itemCode: true,
                },
                take: 20,
            });

            // -----------------------------
            // 2️⃣ Search Variations by itemCode
            // -----------------------------
            const variations = await prisma.productVariation.findMany({
                where: {
                    deleted_at: false,
                    product: {
                        status_id: 1,
                    },
                    // stock_quantity: {
                    //     gt: 0,
                    // },
                    itemCode: { contains: search, mode: "insensitive" },
                },
                select: {
                    id: true,
                    itemCode: true,
                    product_id: true,
                    product: {
                        select: { name: true },
                    },
                    productVariationTerms: {
                        select: {
                            term: {
                                select: { name: true },
                            },
                        },
                    },
                },
                take: 20,
            });

            // -----------------------------
            // 3️⃣ Format Products
            // -----------------------------
            const formattedProducts = products.map((p) => ({
                id: p.id.toString(),
                name: p.name ?? "",
                itemCode: p.itemCode ?? null,
                label: `#${p.itemCode ?? "null"} ${p.name ?? ""}`,
                type: "product",
            }));

            // -----------------------------
            // 4️⃣ Format Variations
            // -----------------------------
            const formattedVariations = variations.map((v) => {
                const attrTerm =
                    v.productVariationTerms?.[0]?.term?.name ?? "";

                const label = `#${v.itemCode ?? "null"} ${v.product?.name ?? ""}${attrTerm ? `-${attrTerm}` : ""
                    }`;

                return {
                    id: v.id.toString(),
                    product_id: v.product_id.toString(),
                    name: `${v.product?.name ?? ""}${attrTerm ? `-${attrTerm}` : ""}`,
                    itemCode: v.itemCode ?? null,
                    label,
                    type: "variation",
                };
            });

            // -----------------------------
            // 5️⃣ Combine and Return
            // -----------------------------
            const result = [...formattedProducts, ...formattedVariations];
            return service_success(result);

        } catch (error: any) {
            return service_error(error);
        }
    }



    async variationProductSearchService(payload: { search: string }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: { src: true, product_id: true },
                            compute(src) {
                                return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                            },
                        },
                    },
                    product: {
                        label: {
                            needs: { itemCode: true, name: true },
                            compute(pro) {

                                let label = `#${pro.itemCode} ${pro.name}`;
                                return label;
                            },
                        },
                    },

                    productAttributeTerm: {
                        label: {
                            needs: { id: true, name: true },
                            compute(pro) {

                                let label = `#${pro.id} ${pro.name}`;
                                return label;
                            },
                        },
                    }
                },
            })

            let andConditions: any[] = [];
            let searchWord: any = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var sanitizedStr = str.replace(/[&|\\$%@"`*+><!^()]/g, '');
                var newStr = sanitizedStr.replace(/\s+/g, ' ').split(" ");
                searchWord = newStr.join(' & ');

                andConditions.push({
                    OR: [
                        {
                            name: {
                                search: searchWord,
                                mode: "insensitive"
                            }
                        },
                        {
                            itemCode: {
                                search: searchWord,
                                mode: "insensitive"
                            }
                        },
                        {
                            variations: {
                                some: {
                                    itemCode: {
                                        search: searchWord,
                                        mode: "insensitive"
                                    }
                                }
                            }
                        }
                    ]
                });
            }

            let proRes = await prisma1.product.findMany({
                where: {
                    AND: [
                        ...andConditions,
                        { status_id: 1 },
                        { type_id: 2 },
                    ]
                },
                select: {
                    id: true,
                    name: true,
                    label: true,
                    itemCode: true,
                    variations: {
                        select: {
                            id: true,
                            itemCode: true,
                            attributes: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    // label: true,
                                    // options: {
                                    //     select: {
                                    //         id: true,
                                    //         name: true
                                    //     }
                                    // }
                                }
                            },
                        }
                    },
                    attributes: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            options: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    label: true,
                                    // count: true
                                }
                            }
                        }
                    },
                    images: {
                        select: {
                            name: true,
                            src: true
                        }
                    }
                }
            });
            for (const res of proRes) {
                if (res && res?.attributes) {
                    let attributes = await Promise.all(res!.attributes.map(async (a: any, j: any) => {

                        let options = await prisma1.productToProductTerm.findMany({
                            where: {
                                product_id: res!.id,
                                attribute_id: a.id
                            },
                            select: {
                                term: {
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true,
                                        label: true,
                                    }
                                }
                            }
                        });

                        let customOptions: { id: bigint; name: string; slug: string, label: string }[] = [];
                        options.map((op: any) => {
                            customOptions.push({
                                id: op.term.id,
                                name: op.term.name,
                                slug: op.term.slug,
                                label: op.term.label,

                            });
                        })

                        a.options = customOptions;
                        return a;
                    }));

                    res!.attributes = attributes;
                }
                if (res && res?.variations) {
                    let allVaraition = await Promise.all(res!.variations.map(async (v: any) => {
                        let attributes = await Promise.all(v!.attributes.map(async (a: any, j: any) => {

                            let options = await prisma1.productVariationToProductTerm.findMany({
                                where: {
                                    product_variation_id: v!.id,
                                    attribute_variation_id: a.id
                                },
                                select: {
                                    term: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true,
                                            label: true,
                                        }
                                    }
                                }
                            });

                            let customOptions: { id: bigint; name: string; slug: string; label: string }[] = [];

                            options.map((op: any) => {
                                customOptions.push({
                                    id: op.term.id,
                                    name: op.term.name,
                                    slug: op.term.slug,
                                    label: op.term.lable
                                });
                            })
                            if (customOptions && customOptions.length) {
                                a.option = customOptions[0]['name'];
                                // a.option = customOptions[0]['label'];

                            } else {
                                a.option = ""
                            }
                            return a;
                        }));

                        v!.attributes = attributes;
                        return v;
                    }));

                    res!.variations = allVaraition;
                }
            }
            return service_success(proRes)
        } catch (error) {
            return service_error(error);
        }
    }


    async getProductSearchDataService(payload: { product_id: number }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    product: {
                        label: {
                            needs: { id: true, name: true },
                            compute(pro) {

                                let label = `#${pro.id} ${pro.name}`;
                                return label;
                            },
                        },
                    }
                },
            })

            let proRes = await prisma1.product.findFirst({
                where: {
                    id: payload?.product_id
                },
                select: {
                    id: true,
                    label: true
                }
            });
            return service_success(proRes)
        } catch (error: any) {
            return service_error(error)
        }
    }


    async categorySearchService(payload: { search: string }) {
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
                        label: {
                            needs: { id: true, name: true },
                            compute(pro) {

                                let label = `#${pro.id} ${pro.name}`;
                                return label;
                            },
                        },
                    }
                },
            });
            // const available_category_id = await prisma.showHomePageCategory.findMany({})
            let conditions: any[] = [];
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');

                conditions.push({
                    name: {
                        contains: searchWord,
                        mode: "insensitive"
                    }
                });

                const num = parseFloat(searchWord);

                if (!isNaN(num)) {
                    conditions.push({
                        id: {
                            in: [num]
                        }
                    });
                }
            }

            let proRes = await prisma1.productCategory.findMany({
                where: {
                    OR: conditions
                },
                select: {
                    id: true,
                    label: true,
                    name: true,
                    slug: true,
                    image: true
                }
            });

            return service_success(proRes)
        } catch (error: any) {
            return service_error(error)
        }
    }

    async catCategorySearchService(payload: { search: string }) {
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
                        label: {
                            needs: { id: true, name: true },
                            compute(pro) {

                                let label = `#${pro.id} ${pro.name}`;
                                return label;
                            },
                        },
                    }
                },
            });
            let conditions: any[] = [];
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');

                conditions.push({
                    name: {
                        contains: searchWord,
                        mode: "insensitive"
                    }
                });

                const num = parseFloat(searchWord);

                if (!isNaN(num)) {
                    conditions.push({
                        id: {
                            in: [num]
                        }
                    });
                }
            }
            const rootCat = await prisma.productCategory.findFirst({
                where: { slug: "cats", parent: null },
                select: { id: true }
            });
            const rootCatId = rootCat.id;

            const level1Cats = await prisma.productCategory.findMany({
                where: { parent: rootCatId },
                select: { id: true }
            });
            const level1Ids = level1Cats.map(c => c.id);

            const categories = await prisma1.productCategory.findMany({
                where: {
                    OR: [
                        { parent: rootCatId },
                        { parent: { in: level1Ids } }
                    ],
                    AND: conditions
                },
                select: {
                    id: true,
                    label: true,
                    name: true,
                    slug: true,
                    image: true
                }
            });

            return service_success(categories);

        } catch (error: any) {
            return service_error(error)
        }
    }

    async attributeSearchService(payload: { search: string }) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    productTermImage: {
                        image: {
                            needs: { image: true },
                            compute(image) {
                                if (image.image != null && image.image != '' && image.image != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${process.env.TERM_IMAGE_PATH}/${image.image}`
                                }
                            },
                        },
                    },
                    productAttributeTerm: {
                        label: {
                            needs: { id: true, name: true },
                            compute(pro) {

                                let label = `#${pro.id} ${pro.name}`;
                                return label;
                            },
                        },
                    }
                },
            });

            let andConditions: any[] = [];

            if (payload?.search) {
                const searchWords = payload.search.trim().split(/\s+/); // split by any whitespace

                andConditions = searchWords.map(word => ({
                    name: {
                        contains: word,
                        mode: "insensitive"
                    }
                }));

                const num = parseFloat(payload.search);
                if (!isNaN(num)) {
                    andConditions.push({
                        id: {
                            in: [num]
                        }
                    });
                }
            }
            const brands = await prisma1.productAttributeTerm.findMany({
                where: {
                    product_attribute: {
                        name: "BRAND"
                    },
                    AND: [
                        ...andConditions,
                    ]
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    description: true,
                    menu_order: true,
                    count: true,
                    product_attribute_id: true,
                    status_id: true,
                    show_home_page: true,
                    term_rank: true,
                    deleted_at: true,
                    label: true,
                    productTermImage: {
                        select: {
                            id: true,
                            image: true
                        }
                    }
                }
            })
            return service_success(brands)

        } catch (error) {
            return service_error(error)
        }
    }

    async skuSearchService(payload: { search: string }) {
        try {
            let conditions: any[] = [];
            let searchWord = '';

            if (payload?.search) {
                var str = (payload?.search).trim();
                var newStr = str.split(" ");
                searchWord = newStr.join(' & ');

                conditions.push({
                    sku: {
                        contains: searchWord,
                        mode: "insensitive"
                    }
                });
            }

            // const prisma1 = prisma.$extends({
            //     result: {
            //         product: {
            //             name: {
            //                 needs: { id: true, name: true },
            //                 compute(pro) {

            //                     let name = `#${pro.id} ${pro.name}`;
            //                     return name;
            //                 },
            //             },
            //         }
            //     },
            // })

            let skuRes = await prisma.product.findMany({
                where: {
                    OR: conditions
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    sku: true,
                }
            });
            return service_success(skuRes)
        } catch (error: any) {
            return service_error(error)
        }
    }


    async siteMapItemsService() {
        try {
            // const prisma1 = prisma.$extends({
            //     result: {
            //         product: {
            //             name: {
            //                 needs: { id: true, name: true },
            //                 compute(pro) {

            //                     let name = `#${pro.id} ${pro.name}`;
            //                     return name;
            //                 },
            //             },
            //         }
            //     },
            // })

            let productSlugs = await prisma.product.findMany({
                where: {
                    status: {
                        title: "Published"
                    }
                },
                select: {
                    slug: true,
                }
            });

            let productCategorySlugs = await prisma.productCategory.findMany({
                where: {
                    status: {
                        title: "Published"
                    }
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    sub_categories: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            sub_categories: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    sub_categories: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true,
                                            sub_categories: {
                                                select: {
                                                    id: true,
                                                    name: true,
                                                    slug: true
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            });

            let productAttributeSlugs = await prisma.productAttribute.findMany({
                where: {
                    status: {
                        title: "Published",
                    },
                    variation: false
                },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    options: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        }
                    }
                }
            });

            let pageSlugs = await prisma.pages.findMany({
                where: {
                    status: {
                        title: "Published",
                    },
                },
                select: {
                    id: true,
                    title: true,
                    slug: true
                }
            });

            let product_slugs = [];
            let product_category_slugs: any = [];
            let product_attribute_terms: any = [];
            let page_slugs: any = [];
            let slugUrls: any = [];

            // product
            for (let pSlug of productSlugs) {
                pSlug && pSlug?.slug ? product_slugs.push(pSlug?.slug) : null;
            }

            // product category
            slugUrls = await this.productCategoryUrlPathMakerV2(productCategorySlugs);
            product_category_slugs = [...slugUrls];

            // product attribute
            if (productAttributeSlugs && productAttributeSlugs?.length) {
                let urls = [];
                for (let attributeSlug of productAttributeSlugs) {
                    urls.push(`/${attributeSlug?.slug}`);
                    if (attributeSlug && attributeSlug?.options && attributeSlug?.options?.length) {
                        for (let term of attributeSlug?.options) {
                            urls.push(`/${attributeSlug?.slug}/${term?.slug}`)
                        }
                    }
                }
                product_attribute_terms = [...urls];
            }

            // page
            if (pageSlugs && pageSlugs?.length) {
                for (let pageSlug of pageSlugs) {
                    pageSlug && pageSlug?.slug && page_slugs.push(pageSlug?.slug === 'home' ? `/` : `/${pageSlug?.slug}`);
                }
            }

            return service_success({
                product_slugs,
                product_category_slugs,
                product_attribute_terms,
                page_slugs
            })

        } catch (error: any) {
            return service_error(error)
        }
    }

    async productCategoryUrlPathMakerV2(slugDetails: any, preUrl = ''): Promise<any> {
        try {
            const urls = [];
            for (let slugDtls of slugDetails) {
                let url = `${preUrl}/${slugDtls?.slug}`;

                urls.push(url);

                if (slugDtls && slugDtls?.sub_categories && slugDtls?.sub_categories?.length) {
                    urls.push(...await this.productCategoryUrlPathMakerV2(slugDtls?.sub_categories, url))
                }
            }
            return urls;
        } catch (error: any) {
            console.log('error: ', error)
        }
    }

    // async productCategoryUrlPathMaker(parentSlug: any, categorySlugs: any[], preSlug: any[]): Promise<any> {
    //     try {
    //         console.log('categoryLength: ', categorySlugs?.length);

    //         let slugUrlsF: any = [...preSlug];
    //         for (let cSlug of categorySlugs) {
    //             // console.log('cSlug: ', cSlug);

    //             // console.log('----------->... cSlug: ', cSlug);
    //             // this.productCategoryUrlPathMaker(`${parentSlug}/${cSlug?.slug}`, cSlug?.sub_categories, [...slugUrlsF, `${parentSlug}/${cSlug?.slug}`]);

    //             // if (categorySlugs && categorySlugs?.length) {
    //             //     let slugUrls = [];
    //             //     for (let cSlug of categorySlugs) {
    //             //         slugUrls.push(`${parentSlug}/${cSlug?.slug}`);
    //             //     }

    //             //     slugUrlsF = [...slugUrlsF, ...slugUrls];
    //             //     // console.log('final: ', categorySlugs, slugUrls, slugUrlsF)
    //             //     console.log('final: ', slugUrlsF)
    //             //     return [...slugUrlsF, ...await this.productCategoryUrlPathMaker(`${parentSlug}/${cSlug?.slug}`, cSlug?.sub_categories, [...slugUrlsF, `${parentSlug}/${cSlug?.slug}`])];
    //             // }else {
    //             //     return;
    //             // }



    //             if (cSlug && cSlug?.sub_categories && cSlug?.sub_categories?.length) {
    //                 // console.log('----------->... cSlug: ', cSlug);
    //                 this.productCategoryUrlPathMaker(`${parentSlug}/${cSlug?.slug}`, cSlug?.sub_categories, [...slugUrlsF, `${parentSlug}/${cSlug?.slug}`]);
    //             } else {
    //                 if (categorySlugs && categorySlugs?.length) {
    //                     let slugUrls = [];
    //                     for (let cSlug of categorySlugs) {
    //                         slugUrls.push(`${parentSlug}/${cSlug?.slug}`);
    //                     }

    //                     slugUrlsF = [...slugUrlsF, ...slugUrls];
    //                     // console.log('final: ', categorySlugs, slugUrls, slugUrlsF)
    //                     console.log('final: ', slugUrlsF)
    //                     return slugUrlsF;
    //                 }
    //             }
    //         }

    //         // return slugUrlsF;

    //         // return service_success("")
    //     } catch (error: any) {
    //         return service_error(error)
    //     }
    // }



}
export default new StatusService;