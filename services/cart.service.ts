import { Prisma } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { updateAbandonedCart } from "../_helpers/common.helper";
import fs from "fs";
import path from "path";
import orderService from "./order.service";
import { GetCartDto } from "../Dto/Cart/get-cart.dto";
import couponService from "./coupon.service";
import { endOfDay, startOfDay } from "date-fns";
import { toZonedTime } from "date-fns-tz";

class CartService {
    constructor() { }

    async createCartService(payload: Prisma.CartCreateManyInput) {
        try {
            let res = null;
            // const localDateTime = new Date();
            // console.log("localDateTime----------",localDateTime);

            await prisma.userWishList.deleteMany({
                where: {
                    product_id: payload.product_id,
                    user_id: payload.customer_id,
                    list_type: {
                        in: ["SAVEFORLATER", "RESENTLYVIEWPRODUCT"]
                    }
                }
            });


            const productData = await prisma.product.findFirst({
                where: {
                    id: payload?.product_id
                },
                select: {
                    manage_stock: true,
                    stock_quantity: true,
                    variations: {
                        select: {
                            id: true
                        }
                    },
                    // bundle: true,
                    status_id: true,
                    sold_individually: true
                }
            });

            if (productData.status_id !== BigInt(1)) {
                return service_error("Product currently unavailable.")
            }
            let productSwitch: any = productData;

            // if (payload?.bundle_id) {
            //     if (productData && productData?.bundle?.length) {
            //         // if (!payload?.variation_id) {
            //         //     return service_error("please send data carefully!");
            //         // }

            //         let productBundleData = await prisma.productBundle.findFirst({
            //             where: {
            //                 id: payload?.bundle_id
            //             },
            //             select: {
            //                 bundle_size: true,
            //                 Product: {
            //                     select: {
            //                         manage_stock: true,
            //                         stock_quantity: true,
            //                         status_id: true,
            //                     }
            //                 }
            //             }
            //         });
            //         console.log("productBundleData+++++++++", productBundleData);

            //         // if (productVariationData.status_id !== BigInt(1)) {
            //         //     return service_error("Product currently unavailable.")
            //         // }
            //         productSwitch = productBundleData
            //     }

            // }


            if (payload?.variation_id) {
                if (productData && productData?.variations?.length) {
                    // if (!payload?.variation_id) {
                    //     return service_error("please send data carefully!");
                    // }

                    let productVariationData = await prisma.productVariation.findFirst({
                        where: {
                            id: payload?.variation_id
                        },
                        select: {
                            manage_stock: true,
                            stock_quantity: true,
                            status_id: true,
                        }
                    });
                    // if (productVariationData.status_id !== BigInt(1)) {
                    //     return service_error("Product currently unavailable.")
                    // }
                    productSwitch = productVariationData
                }

            }

            let conditions: any = [
                { customer_id: payload?.customer_id },
                { product_id: payload?.product_id }
            ];
            // if (payload?.bundle_id) {
            //     conditions.push({ bundle_id: payload?.bundle_id })
            // }

            if (payload?.variation_id) {
                conditions.push({ variation_id: payload?.variation_id })
            }

            if (productSwitch && productSwitch?.manage_stock) {
                // if (productSwitch.bundle !== null) {

                // } else {
                console.log('productSwitch', productSwitch);
                if (productSwitch?.stock_quantity !== null && productSwitch?.stock_quantity > 0 && (productSwitch?.stock_quantity > payload?.quantity || productSwitch?.stock_quantity == payload?.quantity)) {
                    // const productRes = await prisma.product.update({
                    //     where: {
                    //         id: payload?.product_id
                    //     },
                    //     data: {
                    //         stock_quantity: +(productData?.stock_quantity - payload?.quantity)
                    //     }
                    // })

                    const checkCart = await prisma.cart.count({
                        where: {
                            AND: conditions
                        }
                    });

                    if (checkCart) {
                        if (!payload?.variation_id && productSwitch?.sold_individually && payload?.quantity >= 1) {
                            payload.quantity = 0;
                        }
                        let getOldData = await prisma.cart.findFirst({
                            where: {
                                AND: conditions
                            },
                            select: {
                                quantity: true,
                            }
                        });

                        if (productSwitch?.stock_quantity >= +((getOldData?.quantity ? getOldData?.quantity : 0) + payload?.quantity)) {
                            const totalQuantity = +(getOldData?.quantity! + payload?.quantity)

                            res = await prisma.cart.updateMany({
                                where: {
                                    AND: conditions
                                },
                                data: {
                                    quantity: totalQuantity
                                }
                            });
                            await updateAbandonedCart(payload.customer_id, payload.quantity);
                        } else {
                            return service_error(`Stock not available.`)
                        }
                    } else {
                        if (!payload?.variation_id && productSwitch?.sold_individually && payload?.quantity > 1) {
                            payload.quantity = 1;
                        }
                        res = await prisma.cart.create({
                            data: {
                                variation_id: payload?.variation_id,
                                product_id: payload?.product_id,
                                customer_id: payload?.customer_id,
                                quantity: payload?.quantity,
                                // created_at: localDateTime 
                            }
                        });
                        console.log("res---->>>", res);

                        await updateAbandonedCart(payload?.customer_id, payload?.quantity);
                    }
                }
                else {
                    return service_error("Out of Stock!")
                    // }
                }
            } else {
                const checkCart = await prisma.cart.count({
                    where: {
                        AND: conditions
                    }
                });

                if (checkCart) {
                    let getOldData = await prisma.cart.findFirst({
                        where: {
                            AND: conditions
                        },
                        select: {
                            quantity: true,
                        }
                    });

                    const totalQuantity = +(getOldData?.quantity! + payload?.quantity)

                    res = await prisma.cart.updateMany({
                        where: {
                            AND: conditions
                        },
                        data: {
                            quantity: totalQuantity
                        }
                    });
                    await updateAbandonedCart(payload.customer_id, payload.quantity);

                } else {
                    res = await prisma.cart.create({
                        data: {
                            variation_id: payload?.variation_id,
                            product_id: payload?.product_id,
                            customer_id: payload?.customer_id,
                            quantity: payload?.quantity,
                            // created_at: localDateTime 
                        }
                    });
                    await updateAbandonedCart(payload.customer_id, payload.quantity);
                }
            }

            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async createCartService2(payload: Prisma.CartCreateManyInput) {
        try {
            await prisma.userWishList.deleteMany({
                where: {
                    product_id: payload.product_id,
                    user_id: payload.customer_id,
                    list_type: {
                        in: ["SAVEFORLATER", "RESENTLYVIEWPRODUCT"]
                    }
                }
            });
            let res: any = "";
            if (payload?.product_id && payload?.variation_id) {
                let productVariationData = await prisma.productVariation.findFirst({
                    where: {
                        id: payload?.variation_id
                    },
                    select: {
                        manage_stock: true,
                        stock_quantity: true,
                        status_id: true,
                        sold_individually: true,
                    }
                });
                if (productVariationData?.stock_quantity !== null
                    && productVariationData?.stock_quantity > 0
                    && (productVariationData?.stock_quantity >= payload?.quantity)) {
                    if (productVariationData?.sold_individually && payload.quantity > 1) {
                        payload.quantity = 1;
                    }
                    const haveOldCart = await prisma.cart.findFirst({
                        where: {
                            product_id: payload?.product_id,
                            variation_id: payload?.variation_id,
                            customer_id: payload?.customer_id
                        }
                    });
                    if (haveOldCart) {
                        if (productVariationData?.stock_quantity >= +((haveOldCart?.quantity ? haveOldCart?.quantity : 0) + payload?.quantity)) {
                            const totalQuantity = +(haveOldCart?.quantity! + payload?.quantity)
                            res = await prisma.cart.updateMany({
                                where: {
                                    product_id: payload?.product_id,
                                    variation_id: payload?.variation_id,
                                    customer_id: payload?.customer_id
                                },
                                data: {
                                    quantity: totalQuantity
                                }
                            });
                            await updateAbandonedCart(payload?.customer_id, totalQuantity);
                        } else {
                            return service_error("Stock not available!")
                        }
                    } else {
                        res = await prisma.cart.create({
                            data: {
                                variation_id: payload?.variation_id,
                                product_id: payload?.product_id,
                                customer_id: payload?.customer_id,
                                quantity: payload?.quantity,
                            }
                        });
                        await updateAbandonedCart(payload?.customer_id, payload?.quantity);
                    }
                }
                else {
                    return service_error("Out of Stock!")
                }
            }
            else {
                const isBundle = await prisma.product.findUnique({
                    where: {
                        id: payload?.product_id
                    },
                    select: {
                        bundle_enable: true
                    }
                })
                if (payload?.product_id && payload?.bundle_id && isBundle?.bundle_enable) {
                    let productBundleData = await prisma.productBundle.findFirst({
                        where: {
                            id: payload?.bundle_id
                        },
                        select: {
                            bundle_size: true,
                            Product: {
                                select: {
                                    manage_stock: true,
                                    stock_quantity: true,
                                    status_id: true,
                                    sold_individually: true,
                                }
                            }
                        }
                    });
                    const {
                        bundle_size,
                        Product: { manage_stock, stock_quantity, sold_individually, status_id }
                    } = productBundleData;
                    const bundleData = {
                        bundle_size,
                        manage_stock,
                        stock_quantity,
                        sold_individually,
                        status_id
                    };
                    let alltotalStock = payload?.quantity * bundleData?.bundle_size
                    if (bundleData?.stock_quantity !== null
                        && bundleData?.stock_quantity > 0
                        && (bundleData?.stock_quantity >= alltotalStock)) {
                        if (bundleData?.sold_individually && payload.quantity > 1) {
                            alltotalStock = bundle_size;
                        }
                        const haveOldCart = await prisma.cart.findFirst({
                            where: {
                                product_id: payload?.product_id,
                                bundle_id: payload?.bundle_id,
                                customer_id: payload?.customer_id
                            }
                        })
                        const oldData = await prisma.cart.aggregate({
                            where: {
                                product_id: payload?.product_id,
                                customer_id: payload?.customer_id,
                                bundle_id: {
                                    not: null
                                }
                            },
                            _sum: {
                                quantity: true
                            }
                        })
                        const totalStockAdded = oldData?._sum?.quantity ? oldData?._sum?.quantity : 0
                        if (haveOldCart) {
                            if (bundleData?.stock_quantity >= totalStockAdded + alltotalStock
                                && bundleData?.stock_quantity >= +((haveOldCart?.quantity ? haveOldCart?.quantity : 0) + alltotalStock)) {
                                const totalQuantity = +(haveOldCart?.quantity! + alltotalStock)
                                res = await prisma.cart.updateMany({
                                    where: {
                                        product_id: payload?.product_id,
                                        bundle_id: payload?.bundle_id,
                                        customer_id: payload?.customer_id
                                    },
                                    data: {
                                        quantity: totalQuantity
                                    }
                                });
                                await updateAbandonedCart(payload?.customer_id, totalQuantity);
                            }
                            else {
                                return service_error("Stock not available!")
                            }
                        } else {
                            if (bundleData?.stock_quantity >= totalStockAdded + alltotalStock) {
                                res = await prisma.cart.create({
                                    data: {
                                        bundle_id: payload?.bundle_id,
                                        product_id: payload?.product_id,
                                        customer_id: payload?.customer_id,
                                        quantity: alltotalStock,
                                    }
                                });
                                await updateAbandonedCart(payload?.customer_id, alltotalStock);
                            } else {
                                return service_error("Stock not available!")
                            }
                        }
                    } else {
                        return service_error("Stock not available.")
                    }
                }
                else {
                    let productData = await prisma.product.findFirst({
                        where: {
                            id: payload?.product_id
                        },
                        select: {
                            manage_stock: true,
                            stock_quantity: true,
                            status_id: true,
                            sold_individually: true,
                        }
                    });
                    if (productData?.stock_quantity !== null
                        && productData?.stock_quantity > 0
                        && (productData?.stock_quantity >= payload?.quantity)) {
                        if (productData?.sold_individually && payload.quantity > 1) {
                            payload.quantity = 1;
                        }
                        const haveOldCart = await prisma.cart.findFirst({
                            where: {
                                product_id: payload?.product_id,
                                customer_id: payload?.customer_id
                            }
                        });
                        if (haveOldCart) {
                            if (productData?.stock_quantity >= +((haveOldCart?.quantity ? haveOldCart?.quantity : 0) + payload?.quantity)) {
                                const totalQuantity = +(haveOldCart?.quantity! + payload?.quantity)
                                res = await prisma.cart.updateMany({
                                    where: {
                                        product_id: payload?.product_id,
                                        customer_id: payload?.customer_id
                                    },
                                    data: {
                                        quantity: totalQuantity
                                    }
                                });
                                await updateAbandonedCart(payload?.customer_id, totalQuantity);
                            } else {
                                return service_error("Stock not available!")
                            }
                        } else {
                            res = await prisma.cart.create({
                                data: {
                                    product_id: payload?.product_id,
                                    customer_id: payload?.customer_id,
                                    quantity: payload?.quantity,
                                }
                            });
                            await updateAbandonedCart(payload?.customer_id, payload?.quantity);
                        }
                    } else {
                        return service_error("Out of Stock!")
                    }
                }
            }
            return service_success(res);
        } catch (error) {
            return service_success(error);
        }
    }

    async updateCartService(payload: {
        cart_id: number,
        quantity: number,
        increase: boolean,
        userId: any
    }) {
        try {
            let res = null;
            const cartData = await prisma.cart.findFirst({
                where: {
                    id: payload?.cart_id
                },
                select: {
                    quantity: true,
                    product_id: true,
                    variation_id: true
                }
            });

            const productData = await prisma.product.findFirst({
                where: {
                    id: cartData?.product_id
                },
                select: {
                    manage_stock: true,
                    stock_quantity: true,
                    sold_individually: true,
                }
            });

            let productSwitch: any = productData;

            if (!cartData?.variation_id && productSwitch?.sold_individually && payload?.increase && payload?.quantity >= 1) {
                payload.quantity = 0;
                return service_error("You cannot add more than 1 of this item to your cart.");
            }

            if (cartData?.variation_id) {
                if (!cartData?.variation_id) {
                    return service_error("please send data carefully!");
                }
                // console.log("variation_id+++++++", cartData?.variation_id);

                let productVariationData = await prisma.productVariation.findFirst({
                    where: {
                        id: cartData?.variation_id
                    },
                    select: {
                        manage_stock: true,
                        stock_quantity: true,
                    }
                });

                productSwitch = productVariationData
            }

            // console.log('pV::::::::::::::::', productSwitch);

            if (productSwitch && productSwitch?.manage_stock) {

                // productData?.stock_quantity >= payload?.quantity
                let updatedQuantity = cartData?.quantity ? cartData?.quantity : 0;
                if (payload?.increase) {
                    if (productSwitch?.stock_quantity != null && productSwitch?.stock_quantity >= 0 && productSwitch?.stock_quantity >= payload?.quantity) {

                        let getOldData = await prisma.cart.findFirst({
                            where: {
                                id: payload?.cart_id
                            },
                            select: {
                                quantity: true,
                                product_id: true
                            }
                        });

                        //cart holding check -----------------------
                        let getOldUserCartHoldingData = await prisma.cartItemHolding.findFirst({
                            where: {
                                user_id: payload?.userId
                            },
                            select: {
                                items: true
                            }
                        });

                        let getOldDataQuantity = (getOldData && getOldData?.quantity) ? getOldData?.quantity : 0
                        let userOldCartHoldingQuantity = 0;

                        if (getOldUserCartHoldingData && getOldUserCartHoldingData?.items) {
                            let items = JSON.parse(getOldUserCartHoldingData?.items);

                            for (let item of items) {
                                let itm = JSON.parse(item);
                                if (itm && (itm?.product_id == ((getOldData && getOldData?.product_id) ? getOldData?.product_id : 0))) {
                                    userOldCartHoldingQuantity += +itm?.quantity;
                                }
                            }
                        }
                        //cart holding check end -----------------------

                        if (+(+productSwitch?.stock_quantity + userOldCartHoldingQuantity) >= +(+getOldDataQuantity + +payload?.quantity)) {
                            updatedQuantity += payload?.quantity;

                            // const totalQuantity = +(getOldData?.quantity! + payload?.quantity)

                            // res = await prisma.cart.updateMany({
                            //     where: {
                            //         AND: [
                            //             { customer_id: payload.customer_id },
                            //             { product_id: payload.product_id }
                            //         ]
                            //     },
                            //     data: {
                            //         quantity: totalQuantity
                            //     }
                            // });
                        } else {
                            // return service_error("Out of Stock!")
                            return service_error(`Stock not available.`)
                        }

                        // await prisma.product.update({
                        //     where: {
                        //         id: cartData?.product_id
                        //     },
                        //     data: {
                        //         stock_quantity: +(productData?.stock_quantity - payload?.quantity)
                        //     }
                        // });
                    } else {
                        return service_error("Out of Stock!")
                    }
                } else {
                    updatedQuantity -= payload?.quantity;
                    if (updatedQuantity < 0) {
                        updatedQuantity = 0;
                    }

                    // let productQty = productData?.stock_quantity ? productData?.stock_quantity : 0;

                    // await prisma.product.update({
                    //     where: {
                    //         id: cartData?.product_id
                    //     },
                    //     data: {
                    //         stock_quantity: +(productQty + payload?.quantity)
                    //     }
                    // })
                }

                if (updatedQuantity === 0) {
                    res = await prisma.cart.delete({
                        where: {
                            id: payload?.cart_id
                        }
                    });
                    await updateAbandonedCart(payload.userId, -cartData?.quantity!); // Subtract full quantity if removed

                } else {
                    res = await prisma.cart.update({
                        where: {
                            id: payload?.cart_id
                        },
                        data: {
                            quantity: updatedQuantity
                        }
                    });
                    const quantityChange = payload?.increase ? payload?.quantity : -payload?.quantity;
                    await updateAbandonedCart(payload.userId, quantityChange);
                }

            } else {
                let updatedQuantity = cartData?.quantity ? cartData?.quantity : 0;
                // console.log("Here.........>>>>>>>>");

                // let updateQty = productData?.stock_quantity ? productData?.stock_quantity : 0;

                if (payload?.increase) {
                    updatedQuantity += payload?.quantity;

                    // await prisma.product.update({
                    //     where: {
                    //         id: cartData?.product_id
                    //     },
                    //     data: {
                    //         stock_quantity: +(updateQty - payload?.quantity)
                    //     }
                    // })
                } else {
                    updatedQuantity -= payload?.quantity;
                    if (updatedQuantity < 0) {
                        updatedQuantity = 0;
                    }

                    // await prisma.product.update({
                    //     where: {
                    //         id: cartData?.product_id
                    //     },
                    //     data: {
                    //         stock_quantity: +(updateQty + payload?.quantity)
                    //     }
                    // })
                }

                if (updatedQuantity === 0) {
                    res = await prisma.cart.delete({
                        where: {
                            id: payload?.cart_id
                        }
                    });
                    await updateAbandonedCart(payload.userId, -cartData?.quantity!); // Subtract full quantity if removed

                } else {
                    res = await prisma.cart.update({
                        where: {
                            id: payload?.cart_id
                        },
                        data: {
                            quantity: updatedQuantity
                        }
                    });
                    const quantityChange = payload?.increase ? payload?.quantity : -payload?.quantity;
                    await updateAbandonedCart(payload.userId, quantityChange);
                }
            }

            return service_success(res);

        } catch (error) {
            return service_error(error);
        }
    }

    async updateCartService2(payload: {
        cart_id: number,
        quantity: number,
        increase: boolean,
        userId: any
        bundle_id?: bigint
    }) {
        try {
            let res = null;
            const cartData = await prisma.cart.findFirst({
                where: {
                    id: payload?.cart_id
                },
                select: {
                    quantity: true,
                    product_id: true,
                    variation_id: true,
                    bundle_id: true,
                }
            });
            if (cartData?.product_id && cartData?.variation_id) {
                let productVariationData = await prisma.productVariation.findFirst({
                    where: {
                        id: cartData?.variation_id
                    },
                    select: {
                        manage_stock: true,
                        stock_quantity: true,
                        sold_individually: true
                    }
                });
                if (productVariationData?.sold_individually && payload?.increase && payload?.quantity >= 1) {
                    return service_error("You cannot add more than 1 of this item to your cart.");
                }
                let updatedQuantity = cartData?.quantity
                if (payload?.increase) {
                    if (productVariationData?.stock_quantity != null && productVariationData?.stock_quantity >= 0 && productVariationData?.stock_quantity >= payload?.quantity) {
                        let getOldUserCartHoldingData = await prisma.cartItemHolding.findFirst({
                            where: {
                                user_id: payload?.userId
                            },
                            select: {
                                items: true
                            }
                        });

                        let getOldDataQuantity = (cartData && cartData?.quantity) ? cartData?.quantity : 0
                        let userOldCartHoldingQuantity = 0;

                        if (getOldUserCartHoldingData && getOldUserCartHoldingData?.items) {
                            let items = JSON.parse(getOldUserCartHoldingData?.items);

                            for (let item of items) {
                                let itm = JSON.parse(item);
                                if (itm && (itm?.product_id == ((cartData && cartData?.product_id) ? cartData?.product_id : 0))) {
                                    userOldCartHoldingQuantity += +itm?.quantity;
                                }
                            }
                        }

                        if (+(+productVariationData?.stock_quantity + userOldCartHoldingQuantity) >= +(+getOldDataQuantity + +payload?.quantity)) {
                            updatedQuantity += payload?.quantity;
                        } else {
                            return service_error(`Stock not available!`)
                        }
                    }
                    else {
                        return service_error("Out of Stock!")
                    }
                }
                else {
                    updatedQuantity -= payload?.quantity;
                    if (updatedQuantity < 0) {
                        updatedQuantity = 0;
                    }
                }
                if (updatedQuantity === 0) {
                    res = await prisma.cart.delete({
                        where: {
                            id: payload?.cart_id
                        }
                    });
                    await updateAbandonedCart(payload.userId, -cartData?.quantity!); // Subtract full quantity if removed

                } else {
                    res = await prisma.cart.update({
                        where: {
                            id: payload?.cart_id
                        },
                        data: {
                            quantity: updatedQuantity
                        }
                    });
                    const quantityChange = payload?.increase ? payload?.quantity : -payload?.quantity;
                    await updateAbandonedCart(payload.userId, quantityChange);
                }
            } else {
                const isBundle = await prisma.product.findUnique({
                    where: {
                        id: cartData?.product_id,
                    },
                    select: {
                        bundle_enable: true
                    }
                })
                if (payload?.bundle_id && isBundle?.bundle_enable) {
                    let productBundleData = await prisma.productBundle.findFirst({
                        where: {
                            id: payload?.bundle_id
                        },
                        select: {
                            bundle_size: true,
                            Product: {
                                select: {
                                    manage_stock: true,
                                    stock_quantity: true,
                                    sold_individually: true,
                                    status_id: true
                                }
                            }
                        }
                    });
                    const oldData = await prisma.cart.aggregate({
                        where: {
                            customer_id: payload.userId,
                            product_id: cartData?.product_id,
                            bundle_id: {
                                not: null
                            }
                        },
                        _sum: {
                            quantity: true
                        }
                    })
                    const totalStockAdded = oldData?._sum?.quantity
                    if (productBundleData?.Product?.stock_quantity >= totalStockAdded + productBundleData?.bundle_size) {
                        res = await prisma.cart.update({
                            where: {
                                id: payload?.cart_id
                            },
                            data: {
                                bundle_id: payload?.bundle_id,
                                quantity: productBundleData?.bundle_size * payload?.quantity
                            }
                        });
                        return service_success(res)
                    } else {
                        return service_error("Stock not available.")
                    }
                }
                else if (cartData?.product_id && cartData?.bundle_id && isBundle?.bundle_enable) {
                    let productBundleData = await prisma.productBundle.findFirst({
                        where: {
                            id: cartData?.bundle_id
                        },
                        select: {
                            bundle_size: true,
                            Product: {
                                select: {
                                    manage_stock: true,
                                    stock_quantity: true,
                                    sold_individually: true,
                                    status_id: true
                                }
                            }
                        }
                    });
                    const {
                        bundle_size,
                        Product: { manage_stock, stock_quantity, sold_individually, status_id }
                    } = productBundleData;
                    const bundleData = {
                        bundle_size,
                        manage_stock,
                        stock_quantity,
                        sold_individually,
                        status_id
                    };
                    if (bundleData?.sold_individually && payload?.increase && payload?.quantity >= bundleData?.bundle_size) {
                        return service_error("You cannot add more than 1 of this item to your cart.");
                    }
                    let updatedQuantity = cartData?.quantity
                    let alltotalStock = payload?.quantity * bundleData?.bundle_size

                    if (payload?.increase) {
                        const oldData = await prisma.cart.aggregate({
                            where: {
                                customer_id: payload.userId,
                                product_id: cartData?.product_id,
                                bundle_id: {
                                    not: null
                                }
                            },
                            _sum: {
                                quantity: true
                            }
                        })
                        const totalStockAdded = oldData?._sum?.quantity ? oldData?._sum?.quantity : 0

                        if (bundleData?.stock_quantity != null && bundleData?.stock_quantity >= 0 && bundleData?.stock_quantity >= totalStockAdded) {
                            let getOldUserCartHoldingData = await prisma.cartItemHolding.findFirst({
                                where: {
                                    user_id: payload?.userId
                                },
                                select: {
                                    items: true
                                }
                            });

                            let getOldDataQuantity = (cartData && cartData?.quantity) ? cartData?.quantity : 0
                            let userOldCartHoldingQuantity = 0;

                            if (getOldUserCartHoldingData && getOldUserCartHoldingData?.items) {
                                let items = JSON.parse(getOldUserCartHoldingData?.items);

                                for (let item of items) {
                                    let itm = JSON.parse(item);
                                    if (itm && (itm?.product_id == ((cartData && cartData?.product_id) ? cartData?.product_id : 0))) {
                                        userOldCartHoldingQuantity += +itm?.quantity;
                                    }
                                }
                            }
                            if (+(+bundleData?.stock_quantity + userOldCartHoldingQuantity) >= +((+alltotalStock) + (+totalStockAdded))) {
                                updatedQuantity += alltotalStock;

                            } else {
                                return service_error(`Stock not available.`)
                            }
                        }
                        else {
                            return service_error("Out of Stock!!")
                        }
                    }
                    else {
                        updatedQuantity -= alltotalStock;
                        if (updatedQuantity < 0) {
                            updatedQuantity = 0;
                        }
                    }
                    if (updatedQuantity === 0) {
                        res = await prisma.cart.delete({
                            where: {
                                id: payload?.cart_id
                            }
                        });
                        await updateAbandonedCart(payload.userId, -cartData?.quantity!); // Subtract full quantity if removed
                    } else {
                        res = await prisma.cart.update({
                            where: {
                                id: payload?.cart_id
                            },
                            data: {
                                quantity: updatedQuantity
                            }
                        });
                        const quantityChange = payload?.increase ? payload?.quantity : -payload?.quantity;
                        await updateAbandonedCart(payload.userId, quantityChange);
                    }
                }
                else {
                    let productData = await prisma.product.findFirst({
                        where: {
                            id: cartData?.product_id
                        },
                        select: {
                            manage_stock: true,
                            stock_quantity: true,
                            sold_individually: true
                        }
                    });
                    if (productData?.sold_individually && payload?.increase && payload?.quantity >= 1) {
                        return service_error("You cannot add more than 1 of this item to your cart.");
                    }
                    let updatedQuantity = cartData?.quantity
                    if (payload?.increase) {
                        if (productData?.stock_quantity != null && productData?.stock_quantity >= 0 && productData?.stock_quantity >= payload?.quantity) {
                            let getOldUserCartHoldingData = await prisma.cartItemHolding.findFirst({
                                where: {
                                    user_id: payload?.userId
                                },
                                select: {
                                    items: true
                                }
                            });

                            let getOldDataQuantity = (cartData && cartData?.quantity) ? cartData?.quantity : 0
                            let userOldCartHoldingQuantity = 0;

                            if (getOldUserCartHoldingData && getOldUserCartHoldingData?.items) {
                                let items = JSON.parse(getOldUserCartHoldingData?.items);

                                for (let item of items) {
                                    let itm = JSON.parse(item);
                                    if (itm && (itm?.product_id == ((cartData && cartData?.product_id) ? cartData?.product_id : 0))) {
                                        userOldCartHoldingQuantity += +itm?.quantity;
                                    }
                                }
                            }

                            if (+(+productData?.stock_quantity + userOldCartHoldingQuantity) >= +(+getOldDataQuantity + +payload?.quantity)) {
                                updatedQuantity += payload?.quantity;
                            } else {
                                return service_error(`Stock not available.`)
                            }
                        }
                        else {
                            return service_error("Out of Stock!")
                        }
                    }
                    else {
                        updatedQuantity -= payload?.quantity;
                        if (updatedQuantity < 0) {
                            updatedQuantity = 0;
                        }
                    }
                    if (updatedQuantity === 0) {
                        res = await prisma.cart.delete({
                            where: {
                                id: payload?.cart_id
                            }
                        });
                        await updateAbandonedCart(payload.userId, -cartData?.quantity!); // Subtract full quantity if removed

                    } else {
                        res = await prisma.cart.update({
                            where: {
                                id: payload?.cart_id
                            },
                            data: {
                                quantity: updatedQuantity
                            }
                        });
                        const quantityChange = payload?.increase ? payload?.quantity : -payload?.quantity;
                        await updateAbandonedCart(payload.userId, quantityChange);
                    }
                }
            }
            return service_success(res)
        } catch (error) {
            return service_success(error);
        }
    }

    async getCartService(userId: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    // product: {
                    //     shipping_charges: {
                    //         needs: { shipping_class_id: true },
                    //         compute(src) {
                    //             if (src.src != null && src.src != '' && src.src != undefined) {
                    //                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`
                    //             }
                    //         },
                    //     },
                    // }

                    productImage: {
                        src: {
                            needs: {
                                src: true,
                                product_id: true
                            },
                            compute(src) {
                                if (src.src != null && src.src != '' && src.src != undefined) {
                                    return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                }
                            },
                        },
                    },
                    product: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }

                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    }
                },
            });

            // const res = await prisma1.cart.findMany({
            //     where: {
            //         customer_id: userId
            //     },
            //     orderBy: {
            //         id: "asc"
            //     },
            //     select: {
            //         id: true,
            //         quantity: true,
            //         product_id: true,
            //         variation_id: true,
            //         product: {
            //             select: {
            //                 id: true,
            //                 name: true,
            //                 images: {
            //                     select: {
            //                         name: true,
            //                         src: true
            //                     }
            //                     // where: {
            //                     //     main_image: true
            //                     // }
            //                 },
            //                 price: true,
            //                 categories: {
            //                     select: {
            //                         id: true,
            //                         name: true
            //                     }
            //                 }
            //             },
            //         },
            //         variation: {
            //             select: {
            //                 id: true,
            //                 weight: true
            //             }
            //         }
            //     }
            // });

            const res = await prisma1.cart.findMany({
                where: {
                    customer_id: userId
                },
                orderBy: {
                    id: "asc"
                },
                select: {
                    id: true,
                    quantity: true,
                    product_id: true,
                    variation_id: true,
                    product: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            images: {
                                select: {
                                    name: true,
                                    src: true
                                }
                                // where: {
                                //     main_image: true
                                // }
                            },
                            price: true,
                            sale_price: true,
                            discount_amount: true,
                            categories: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            }
                        },
                    },
                    variation: {
                        select: {
                            id: true,
                            price: true,
                            sale_price: true,
                            discount_amount: true,
                            productVariationTerms: {
                                select: {
                                    term_variation_id: true,
                                    term: {
                                        select: {
                                            id: true,
                                            name: true
                                        }
                                    }

                                }
                            }
                        }
                    }
                }
            });

            let productPriceTotal = 0;
            let productDiscountAmountTotal = 0;
            let shippingTotal = 0;
            let walletAmount = 0;
            let productIds: any = [];
            let catIds: any = [];
            let couponList: any = [];
            let productList: any = [];
            let price = 0;
            let discountPrice = 0;

            // discount with buy x get y
            let buy_qty = 3;
            let get_qty = 1;
            let buyGetTotalPrice = 0;
            let total_product_qty = 0;
            console.log(buy_qty, get_qty, buyGetTotalPrice, total_product_qty);

            res.map((item) => {
                price = 0;
                discountPrice = 0;

                total_product_qty += +item?.quantity;

                if (item.variation_id) {
                    price = +(item?.variation?.price ? item?.variation?.price : 0) * +(item?.quantity);

                    let sale_price = item?.variation?.sale_price;
                    let discount_amount = item?.variation?.discount_amount ? +item?.variation?.discount_amount : 0;

                    if (sale_price != null && sale_price != '' && sale_price != undefined) {
                        if (+sale_price >= +discount_amount) {
                            discountPrice = +sale_price;
                        } else if (+sale_price < +discount_amount) {
                            discountPrice = +discount_amount;
                        }
                    } else {
                        if (discount_amount > 0) {
                            discountPrice = +discount_amount;
                        }
                    }

                    discountPrice = +(discountPrice) * +(item?.quantity);

                    productList.push({
                        id: item.id,
                        quantity: item.quantity,
                        product_id: item.product_id,
                        variation_id: item.variation_id,
                        product: {
                            id: item.product.id,
                            name: item.product.name,
                            slug: item.product.slug,
                            images: item.product.images,
                            price: item.variation?.price ? item.variation?.price : 0,
                            sale_price: item.variation?.sale_price == "0" ? '' : item.variation?.sale_price,
                            discount_amount: item.variation?.discount_amount ? item.variation?.discount_amount : 0,
                            categories: item.product.categories
                        },
                        variation: item.variation
                    })
                } else {
                    price = +(item?.product?.price) * +(item?.quantity);

                    let sale_price = item.product?.sale_price;
                    let discount_amount = item.product?.discount_amount ? +item.product?.discount_amount : 0;

                    if (sale_price != null && sale_price != '' && sale_price != undefined) {
                        if (+sale_price >= +discount_amount) {
                            discountPrice = +sale_price;
                        } else if (+sale_price < +discount_amount) {
                            discountPrice = +discount_amount;
                        }
                    } else {
                        if (discount_amount > 0) {
                            discountPrice = +discount_amount;
                        }
                    }

                    discountPrice = +(discountPrice) * +(item?.quantity);

                    productList.push({
                        id: item.id,
                        quantity: item.quantity,
                        product_id: item.product_id,
                        variation_id: item.variation_id,
                        product: {
                            id: item.product.id,
                            name: item.product.name,
                            slug: item.product.slug,
                            images: item.product.images,
                            price: item.product.price,
                            sale_price: item.product.sale_price,
                            discount_amount: item.product.discount_amount,
                            categories: item.product.categories
                        },
                        variation: item.variation
                    })
                }

                productPriceTotal += price
                productDiscountAmountTotal += (discountPrice <= 0) ? 0 : (price - discountPrice) >= 0 ? +(price - discountPrice).toFixed(2) : 0;

                productIds.push(item?.id);
                item?.product?.categories.map((cat) => {
                    catIds.push(cat.id);
                })

            });


            // buy x get y .............
            let total_applicable_buy_product = 0;
            let total_applicable_get_product = get_qty;
            let total_buy_qty = buy_qty;

            while (total_product_qty > total_buy_qty) {
                total_applicable_buy_product++;
                total_buy_qty += buy_qty;
            }

            total_applicable_get_product *= total_applicable_buy_product;

            console.log('total_applicable_discount: ', total_applicable_buy_product, total_applicable_get_product, productList?.length);

            let inList = [126, 1168];
            let outList = [1168];

            let filteredProductIds = productList.filter((element: any) => {
                console.log('############ ', element?.product_id);
                return !outList.includes(element?.product_id)
            });
            // let filteredProductIds = inList.filter((element: any) => !outList.includes(element));
            console.log('filteredProductIds ', filteredProductIds);
            console.log('filteredProductIds ', inList);




            productList.sort((a: any, b: any) => +a.product.price - +b.product.price);
            console.log('productLIst: ', productList);

            let count = 1;
            let buyGetPrice = 0;
            let temp_total_applicable_get_product = total_applicable_get_product;


            if (total_applicable_get_product > 0) {
                for (let item of productList) {
                    buyGetPrice = 0;

                    // if (item.variation_id) {
                    //     if (count <= total_applicable_get_product) {
                    //         console.log(' p qff: ', item?.quantity, 'count: ', count);


                    //         // if(item?.quantity >)
                    //         // item.product.sale_price = "0"
                    //         let total_item_discount = item?.quantity - temp_total_applicable_get_product;
                    //         if (total_item_discount <= 0) {
                    //             // item.variation.sale_price = ""

                    //             //calculate sales amount.....
                    //             let sale_price = item?.variation?.sale_price;
                    //             let discount_amount = item?.variation?.discount_amount ? +item?.variation?.discount_amount : 0;
                    //             let final_sale_price = 0;

                    //             if (sale_price != null && sale_price != '' && sale_price != undefined) {
                    //                 if (+sale_price > +discount_amount) {
                    //                     final_sale_price = +sale_price;
                    //                 } else if (+sale_price < +discount_amount) {
                    //                     final_sale_price = +discount_amount;
                    //                 }
                    //             } else {
                    //                 if (discount_amount > 0) {
                    //                     final_sale_price = +discount_amount;
                    //                 }
                    //             }


                    //             // buyGetPrice = final_sale_price;
                    //             buyGetPrice = +final_sale_price == 0 ? item?.variation?.price : final_sale_price;
                    //             item.variation.sale_price = ""
                    //             // console.log('buuuuuuuuuuu: ', buyGetPrice)
                    //             // buyGetPrice = 0;
                    //         } else {
                    //             let not_applicable_qty = +(+item?.quantity - +temp_total_applicable_get_product);


                    //             //calculate sales amount.....
                    //             let sale_price = item?.variation?.sale_price;
                    //             let discount_amount = item?.variation?.discount_amount ? +item?.variation?.discount_amount : 0;
                    //             let final_sale_price = 0;

                    //             if (sale_price != null && sale_price != '' && sale_price != undefined) {
                    //                 if (+sale_price > +discount_amount) {
                    //                     final_sale_price = +sale_price;
                    //                 } else if (+sale_price < +discount_amount) {
                    //                     final_sale_price = +discount_amount;
                    //                 }
                    //             } else {
                    //                 if (discount_amount > 0) {
                    //                     final_sale_price = +discount_amount;
                    //                 }
                    //             }


                    //             // buyGetPrice = final_sale_price;
                    //             buyGetPrice = +final_sale_price == 0 ? (+item?.variation?.price * (+item?.quantity - +(not_applicable_qty))) : (+final_sale_price * (+item?.quantity - +(not_applicable_qty)));
                    //             console.log('buuuuuuuuuuu 3: ', buyGetPrice)
                    //             // buyGetPrice = +(item?.variation?.price ? item?.variation?.price : 0) * +(not_applicable_qty);

                    //             console.log('item?.quantity: ', item?.quantity)
                    //             console.log('total_applicable_get_product: ', temp_total_applicable_get_product)
                    //             console.log('not_applicable_qty: ', not_applicable_qty)

                    //             item.variation.sale_price = "";
                    //             // item.product.sale_price = +not_applicable_qty * +item?.product?.price;
                    //         }

                    //         temp_total_applicable_get_product -= +item?.quantity;
                    //         count += +item?.quantity
                    //     } else {
                    //         item.variation.sale_price = "";
                    //         // buyGetPrice = +(item?.product?.price ? item?.product?.price : 0) * +(item?.quantity);
                    //         console.log('other->>>>>>>qqq', item?.quantity)
                    //     }
                    // } else {
                    if (count <= total_applicable_get_product) {
                        console.log(' p q: ', item?.quantity, 'count: ', count);


                        // if(item?.quantity >)
                        // item.product.sale_price = "0"
                        let total_item_discount = item?.quantity - temp_total_applicable_get_product;
                        if (total_item_discount <= 0) {
                            // item.product.sale_price = "0"
                            // item.product.sale_price = "";

                            //calculate sales amount.....
                            let sale_price = item?.product?.sale_price;
                            let discount_amount = item?.product?.discount_amount ? +item?.product?.discount_amount : 0;
                            let final_sale_price = 0;

                            console.log('sale_price ', sale_price)
                            console.log('discount_amount ', discount_amount)

                            if (sale_price != null && sale_price != '' && sale_price != undefined) {
                                if (+sale_price > +discount_amount) {
                                    final_sale_price = +sale_price;
                                } else if (+sale_price < +discount_amount) {
                                    final_sale_price = +discount_amount;
                                }
                            } else {
                                if (discount_amount > 0) {
                                    final_sale_price = +discount_amount;
                                }
                            }

                            console.log('final_sale_price ', final_sale_price)
                            buyGetPrice = +final_sale_price == 0 ? +item?.product?.price : +final_sale_price;
                            console.log('sale---1')
                            item.product.sale_price = "";
                            console.log('buuuuuuuuuuu: 5', buyGetPrice)
                            // buyGetPrice = 0;
                        } else {
                            let not_applicable_qty = +(+item?.quantity - +temp_total_applicable_get_product);

                            //calculate sales amount.....
                            let sale_price = item?.product?.sale_price;
                            let discount_amount = item?.product?.discount_amount ? +item?.product?.discount_amount : 0;
                            let final_sale_price = 0;

                            if (sale_price != null && sale_price != '' && sale_price != undefined) {
                                if (+sale_price > +discount_amount) {
                                    final_sale_price = +sale_price;
                                } else if (+sale_price < +discount_amount) {
                                    final_sale_price = +discount_amount;
                                }
                            } else {
                                if (discount_amount > 0) {
                                    final_sale_price = +discount_amount;
                                }
                            }


                            // buyGetPrice = final_sale_price;
                            buyGetPrice = +final_sale_price == 0 ? (+item?.product?.price * (+item?.quantity - +(not_applicable_qty))) : (+final_sale_price * (+item?.quantity - +(not_applicable_qty)));
                            console.log('buuuuuuuuuuu: 88', buyGetPrice)
                            // buyGetPrice = +(item?.product?.price ? item?.product?.price : 0) * +(not_applicable_qty);

                            console.log('item?.quantity: ', item?.quantity)
                            console.log('total_applicable_get_product: ', temp_total_applicable_get_product)
                            console.log('not_applicable_qty: ', not_applicable_qty)

                            // item.product.sale_price = +not_applicable_qty * +item?.product?.price;
                            console.log('sale---2')
                            item.product.sale_price = "";
                        }

                        temp_total_applicable_get_product -= +item?.quantity;
                        count += +item?.quantity
                    } else {
                        console.log('sale---3')
                        item.product.sale_price = "";
                        // buyGetPrice = +(item?.product?.price ? item?.product?.price : 0) * +(item?.quantity);
                        console.log('other->>>>>>>777', item?.quantity)
                    }
                    // }

                    buyGetTotalPrice += +buyGetPrice
                    // buyGetTotalPrice += (buyGetPrice <= 0) ? 0 : (productPriceTotal - buyGetPrice) >= 0 ? +(productPriceTotal - buyGetPrice).toFixed(2) : 0;
                }
            }

            //..........................

            if (total_applicable_get_product > 0) {
                if (buyGetTotalPrice < 500) {
                    shippingTotal += 50
                }
            } else {
                if (productPriceTotal - productDiscountAmountTotal < 500) {
                    shippingTotal += 50
                }
            }

            // if (+productDiscountAmountTotal > 0) {
            //     if (productDiscountAmountTotal < 500) {
            //         shippingTotal += 50
            //     }
            // } else {
            //     if (productPriceTotal < 500) {
            //         shippingTotal += 50
            //     }
            // }

            const restrictions = await prisma.couponMetaData.findMany({
                select: {
                    id: true,
                    usageRestictions: {
                        select: {
                            min_spend: true,
                            max_spend: true,
                            restictionWithProducts: true,
                            restictionWithOutProducts: true,
                            restictionWithCategoies: true,
                            restictionWithOutCategoies: true
                        }
                    }
                }
            });

            for (let restriction of restrictions) {
                let conditions: any = [];
                let query: any = {};
                // console.log("re:: ", restriction);

                if (restriction && restriction?.usageRestictions && restriction?.usageRestictions?.min_spend > 0) {
                    conditions.push({
                        usageRestictions: {
                            min_spend: {
                                lte: productPriceTotal
                            }
                        }
                    })
                }

                if (restriction && restriction?.usageRestictions && restriction?.usageRestictions?.max_spend > 0) {
                    conditions.push({
                        usageRestictions: {
                            max_spend: {
                                gte: productPriceTotal
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithProducts.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithProducts: {
                                some: {
                                    product_id: {
                                        in: productIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithOutProducts.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithOutProducts: {
                                some: {
                                    product_id: {
                                        notIn: productIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithCategoies.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithCategoies: {
                                some: {
                                    category_id: {
                                        in: catIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithOutCategoies.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithOutCategoies: {
                                some: {
                                    category_id: {
                                        notIn: catIds
                                    }
                                }
                            }
                        }
                    })
                }


                if (conditions?.length) {
                    query = {
                        where: {
                            id: restriction?.id,
                            AND: conditions
                        },
                        select: {
                            coupon: {
                                select: {
                                    id: true,
                                    code: true,
                                    descriptions: true,
                                    couponMetaData: {
                                        select: {
                                            general: {
                                                select: {
                                                    id: true,
                                                    type: true,
                                                    amount: true,
                                                    ex_date: true,
                                                    ex_date_gmt: true,
                                                }
                                            },
                                            usageLimit: {
                                                select: {
                                                    id: true,
                                                    per_user: true,
                                                    per_coupon: true
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            // usageRestictions: {
                            //     select: {
                            //         min_spend: true,
                            //         max_spend: true
                            //     }
                            // }
                        }
                    }
                } else {
                    query = {
                        where: {
                            id: restriction?.id,
                        },
                        select: {
                            coupon: {
                                select: {
                                    id: true,
                                    code: true,
                                    descriptions: true,
                                    couponMetaData: {
                                        select: {
                                            general: {
                                                select: {
                                                    id: true,
                                                    type: true,
                                                    amount: true,
                                                    ex_date: true,
                                                    ex_date_gmt: true,
                                                }
                                            },
                                            usageLimit: {
                                                select: {
                                                    id: true,
                                                    per_user: true,
                                                    per_coupon: true
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            // usageRestictions: {
                            //     select: {
                            //         min_spend: true,
                            //         max_spend: true
                            //     }
                            // }
                        }
                    }
                }


                const couponData: any = await prisma.couponMetaData.findMany(query);

                // console.log('coupondata: ', couponData)
                let allTotalAmount = (productPriceTotal - productDiscountAmountTotal) + shippingTotal;

                if (couponData?.length) {
                    let couponDetails = (couponData[0]?.coupon && couponData[0]?.coupon?.couponMetaData && couponData[0]?.coupon?.couponMetaData?.general) ? couponData[0]?.coupon?.couponMetaData?.general : null;
                    if (couponDetails != null) {
                        // console.log('notnull ', couponDetails)
                        // type: 'parsentage',
                        // amount: '566',
                        // fixed
                        if (couponDetails?.type === 'parsentage') {
                            let amount = +couponDetails?.amount > 0 ? +couponDetails?.amount : 0;
                            let isAllowed = +(allTotalAmount - ((+allTotalAmount * +amount) / 100)) > 0 ? true : false;

                            if (isAllowed) {
                                couponList.push(couponData[0]['coupon']);
                            }
                        }

                        if (couponDetails?.type === 'fixed') {
                            let amount = +couponDetails?.amount > 0 ? +couponDetails?.amount : 0;
                            let isAllowed = +(allTotalAmount - amount) > 0 ? true : false;

                            if (isAllowed) {
                                couponList.push(couponData[0]['coupon']);
                            }
                        }
                    }

                }
            }

            console.log('buyGetTotalPrice ', buyGetTotalPrice);




            return service_success({
                items: productList,
                coupon_list: couponList,
                shippingTotal,
                productPriceTotal,
                productDiscountAmountTotal: (total_applicable_get_product > 0) ? 0 : productDiscountAmountTotal,
                // allTotalAmount: ((total_applicable_get_product > 0) ? +buyGetTotalPrice : (productPriceTotal - productDiscountAmountTotal)) + shippingTotal,
                allTotalAmount: ((total_applicable_get_product > 0) ? +(+productPriceTotal - +buyGetTotalPrice) : (productPriceTotal - productDiscountAmountTotal)) + shippingTotal,
                // promotional_discount: (total_applicable_get_product > 0) ? +(+productPriceTotal - +buyGetTotalPrice) > 0 ? +(+productPriceTotal - +buyGetTotalPrice) : 0 : 0
                promotional_discount: +(buyGetTotalPrice) > 0 ? +(buyGetTotalPrice) : 0
            });

        } catch (error) {
            return service_error(error);
        }
    }


    async getCartServiceOp(userId: number) {
        try {
            const prisma1 = prisma.$extends({
                result: {
                    // product: {
                    //     shipping_charges: {
                    //         needs: { shipping_class_id: true },
                    //         compute(src) {
                    //             if (src.src != null && src.src != '' && src.src != undefined) {
                    //                 return `${process.env.BASE_PATH}/${process.env.IMAGE_PATH}/${src.src}`
                    //             }
                    //         },
                    //     },
                    // }

                    productImage: {
                        src: {
                            needs: {
                                src: true,
                                product_id: true
                            },
                            compute(src) {
                                // if (src.src != null && src.src != '' && src.src != undefined) {
                                //     return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`
                                // }

                                if (!src?.src) return null;

                                const localPath = path.join(
                                    `${process.env.PRODUCT_IMAGE_PATH}`,
                                    src.product_id.toString(),
                                    src.src
                                );
                                if (!fs.existsSync(localPath)) {
                                    return null;
                                }
                                return `${process.env.BASE_PATH}/${localPath}`;
                            },
                        },
                    },
                    product: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }

                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    discountFilterMetaData: {
                        metadata: {
                            needs: { metadata: true },
                            compute(item) {
                                return JSON.parse(item.metadata);
                            }
                        }
                    }
                },
            });

            // const res = await prisma1.cart.findMany({
            //     where: {
            //         customer_id: userId
            //     },
            //     orderBy: {
            //         id: "asc"
            //     },
            //     select: {
            //         id: true,
            //         quantity: true,
            //         product_id: true,
            //         variation_id: true,
            //         product: {
            //             select: {
            //                 id: true,
            //                 name: true,
            //                 images: {
            //                     select: {
            //                         name: true,
            //                         src: true
            //                     }
            //                     // where: {
            //                     //     main_image: true
            //                     // }
            //                 },
            //                 price: true,
            //                 categories: {
            //                     select: {
            //                         id: true,
            //                         name: true
            //                     }
            //                 }
            //             },
            //         },
            //         variation: {
            //             select: {
            //                 id: true,
            //                 weight: true
            //             }
            //         }
            //     }
            // });

            const res = await prisma1.cart.findMany({
                where: {
                    customer_id: userId
                },
                orderBy: {
                    id: "asc"
                },
                select: {
                    id: true,
                    quantity: true,
                    product_id: true,
                    variation_id: true,
                    bundle_id: true,
                    bundle: true,
                    product: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            stock_quantity: true,
                            rating_count: true,
                            average_rating: true,
                            status_id: true,
                            type: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            images: {
                                orderBy: {
                                    main_image: "desc"
                                },
                                select: {
                                    name: true,
                                    src: true
                                }
                                // where: {
                                //     main_image: true
                                // }
                            },
                            price: true,
                            sale_price: true,
                            discount_amount: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                            categories: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            },
                            bundle_enable: true,
                            bundle: true,
                            hsn: {
                                select: {
                                    id: true,
                                    gst_percentage: true,
                                    hsn_no: true
                                }
                            }
                        },
                    },
                    variation: {
                        select: {
                            id: true,
                            price: true,
                            sale_price: true,
                            stock_quantity: true,
                            status_id: true,
                            discount_amount: true,
                            productVariationTerms: {
                                select: {
                                    term_variation_id: true,
                                    term: {
                                        select: {
                                            id: true,
                                            name: true
                                        }
                                    }

                                }
                            }
                        }
                    },
                }
            });

            let productPriceTotal = 0;
            let productDiscountAmountTotal = 0;
            let shippingTotal = 0;
            let walletAmount = 0;
            let productIds: any = [];
            let catIds: any = [];
            let couponList: any = [];
            let productList: any = [];
            let price = 0;
            let discountPrice = 0;
            let rating = 0;


            res.map((item) => {
                price = 0;
                discountPrice = 0;
                rating = 0;

                // total_product_qty += +item?.quantity;

                if (item.variation_id) {
                    price = +(item?.variation?.price ? item?.variation?.price : 0) * +(item?.quantity);
                    console.log('product variation Price Total ==========> ', price);

                    let sale_price = item?.variation?.sale_price;
                    let discount_amount = item?.variation?.discount_amount ? +item?.variation?.discount_amount : 0;

                    if (sale_price != null && sale_price != '' && sale_price != undefined) {
                        if (+sale_price >= +discount_amount) {
                            discountPrice = +sale_price;
                        } else if (+sale_price < +discount_amount) {
                            discountPrice = +discount_amount;
                        }
                    } else {
                        if (discount_amount > 0) {
                            discountPrice = +discount_amount;
                        }
                    }

                    discountPrice = +(discountPrice) * +(item?.quantity);

                    // ######## review ##########
                    // let getProductRatingData = await prisma.userReview.findMany({
                    //     where: {
                    //         product_id: item.product.id
                    //     },
                    //     select: {
                    //         item_rating: true
                    //     }
                    // });

                    // if (getProductRatingData.length) {
                    //     let ratingCul = 0;
                    //     for (let rating of getProductRatingData) {
                    //         ratingCul += +rating?.item_rating;
                    //     }

                    //     rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);
                    // }

                    // ############ GST ################

                    const inclusivePrice = item.variation?.price ? Number(item.variation?.price) : 0
                    const gstRate = item?.product?.hsn?.gst_percentage || 18
                    const cgst = gstRate / 2
                    const sgst = cgst

                    const basePrice = +(inclusivePrice / (1 + gstRate / 100)).toFixed(2);
                    const gstAmount = +(inclusivePrice - basePrice).toFixed(2);
                    const cgstAmount = +(gstAmount / 2).toFixed(2)
                    const sgstAmount = cgstAmount

                    productList.push({
                        id: item.id,
                        quantity: item.quantity,
                        product_id: item.product_id,
                        variation_id: item.variation_id,
                        product: {
                            id: item.product.id,
                            name: item.product.name,
                            slug: item.product.slug,
                            status_id: item.product.status_id,
                            stock_quantity: item.product.stock_quantity,
                            rating_count: +(rating).toFixed(1),
                            average_rating: item.product.average_rating,
                            images: item.product.images,
                            price: item.variation?.price ? item.variation?.price : 0,
                            gstRate, cgst, sgst, gstAmount, cgstAmount, sgstAmount, basePrice,
                            sale_price: item.variation?.sale_price == "0" ? '' : item.variation?.sale_price,
                            discount_amount: item.variation?.discount_amount ? item.variation?.discount_amount : 0,
                            categories: item.product.categories,
                        },
                        variation: item.variation
                    })
                }
                else if (item?.product?.bundle_enable && item.bundle_id && item.bundle.id) {
                    if (item.bundle.discount_type && item?.bundle?.amount) {
                        price = +(item?.product?.price ? item?.product?.price : 0) * +(item?.quantity);
                        let sale_price = item?.product?.sale_price;
                        let discount_amount = item?.product?.discount_amount ? +item?.product?.discount_amount : 0;

                        const discount_type = item.bundle.discount_type
                        const amount = item.bundle.amount

                        const regular_price = +(item?.product?.price ? item?.product?.price : 0)
                        if (discount_type !== null && discount_type === "parsentage") {
                            const discountAmount = ((+regular_price) * (+amount)) / 100;
                            const discountedPrice = (+(regular_price) - (+discountAmount)).toFixed(2);
                            sale_price = discountedPrice;
                            discount_amount = +discountedPrice;
                            // // console.log("sale_price+++++++", sale_price);
                            // console.log("discount_amount+++++++", discount_amount);

                        } else if (discount_type !== null && discount_type === "fixed") {
                            sale_price = (+(regular_price) - (+amount)).toFixed(2)
                            discount_amount = +sale_price
                        }

                        if (sale_price != null && sale_price != '' && sale_price != undefined) {
                            if (+sale_price >= +discount_amount) {
                                discountPrice = +sale_price;
                            } else if (+sale_price < +discount_amount) {
                                discountPrice = +discount_amount;
                            }
                        } else {
                            if (discount_amount > 0) {
                                discountPrice = +discount_amount;
                            }
                        }
                        discountPrice = +(+(discountPrice) * +(item?.quantity)).toFixed(2);
                        const inclusivePrice = Number(item.product?.price) ?? 0
                        const gstRate = item?.product?.hsn?.gst_percentage || 18
                        const cgst = gstRate / 2
                        const sgst = cgst

                        const basePrice = +(inclusivePrice / (1 + gstRate / 100)).toFixed(2);
                        const gstAmount = +(inclusivePrice - basePrice).toFixed(2);
                        const cgstAmount = +(gstAmount / 2).toFixed(2)
                        const sgstAmount = cgstAmount

                        productList.push({
                            id: item.id,
                            quantity: item.quantity,
                            product_id: item.product_id,
                            variation_id: item.variation_id,
                            bundle_id: item.bundle_id,
                            product: {
                                id: item.product.id,
                                name: item.product.name,
                                slug: item.product.slug,
                                status_id: item.product.status_id,
                                stock_quantity: item.product.stock_quantity,
                                rating_count: +(rating).toFixed(1),
                                average_rating: item.product.average_rating,
                                images: item.product.images,
                                price: item.product?.price ?? 0,
                                gstRate, cgst, sgst, gstAmount, cgstAmount, sgstAmount, basePrice,
                                sale_price: sale_price,
                                discount_amount: discount_amount,
                                categories: item.product.categories,
                                bundle: item.bundle,
                                all_bundles: item?.product?.bundle
                            },
                            variation: item.variation
                        });
                    }
                    else {
                        price = +(item?.product?.price ? item?.product?.price : 0) * +(item?.quantity);
                        // const discount = item?.product?.discount?.DiscountRange?.map(dis => dis.value)
                        // console.log("discount+++++++++", discount);

                        let sale_price = item?.product?.sale_price;
                        let discount_amount = item?.product?.discount_amount ? +item?.product?.discount_amount : 0;

                        if (sale_price != null && sale_price != '' && sale_price != undefined) {
                            if (+sale_price >= +discount_amount) {
                                discountPrice = +sale_price;
                            } else if (+sale_price < +discount_amount) {
                                discountPrice = +discount_amount;
                            }
                        } else {
                            if (discount_amount > 0) {
                                discountPrice = +discount_amount;
                            }
                        }
                        discountPrice = +(discountPrice) * +(item?.quantity);

                        const inclusivePrice = Number(item.product?.price) ?? 0
                        const gstRate = item?.product?.hsn?.gst_percentage || 18
                        const cgst = gstRate / 2
                        const sgst = cgst

                        const basePrice = +(inclusivePrice / (1 + gstRate / 100)).toFixed(2);
                        const gstAmount = +(inclusivePrice - basePrice).toFixed(2);
                        const cgstAmount = +(gstAmount / 2).toFixed(2)
                        const sgstAmount = cgstAmount

                        productList.push({
                            id: item.id,
                            quantity: item.quantity,
                            product_id: item.product_id,
                            variation_id: item.variation_id,
                            bundle_id: item.bundle_id,
                            product: {
                                id: item.product.id,
                                name: item.product.name,
                                slug: item.product.slug,
                                status_id: item.product.status_id,
                                stock_quantity: item.product.stock_quantity,
                                rating_count: +(rating).toFixed(1),
                                average_rating: item.product.average_rating,
                                images: item.product.images,
                                price: item.product?.price ? item.product?.price : 0,
                                gstRate, cgst, sgst, gstAmount, cgstAmount, sgstAmount, basePrice,
                                sale_price: sale_price,
                                discount_amount: discount_amount,
                                categories: item.product.categories,
                                bundle: item.bundle,
                                all_bundles: item?.product?.bundle
                            },
                            variation: item.variation
                        })
                    }
                }
                else {
                    price = +(item?.product?.price) * +(item?.quantity);
                    // console.log('product Price Total ==========> ', price);

                    let sale_price = item.product?.sale_price;
                    let discount_amount = item.product?.discount_amount ? +item.product?.discount_amount : 0;

                    if (sale_price != null && sale_price != '' && sale_price != undefined) {
                        if (+sale_price >= +discount_amount) {
                            discountPrice = +sale_price;
                        } else if (+sale_price < +discount_amount) {
                            discountPrice = +discount_amount;
                        }
                    } else {
                        if (discount_amount > 0) {
                            discountPrice = +discount_amount;
                        }
                    }

                    discountPrice = +(discountPrice) * +(item?.quantity);

                    // ######## review ##########
                    // let getProductRatingData = await prisma.userReview.findMany({
                    //     where: {
                    //         product_id: item.id
                    //     },
                    //     select: {
                    //         item_rating: true
                    //     }
                    // });

                    // if (getProductRatingData.length) {
                    //     let ratingCul = 0;
                    //     for (let rating of getProductRatingData) {
                    //         ratingCul += +rating?.item_rating;
                    //     }

                    //     rating += (+(ratingCul / getProductRatingData?.length) < 0) ? 0 : (ratingCul / getProductRatingData?.length);
                    // }

                    const inclusivePrice = Number(item.product?.price) ?? 0
                    const gstRate = item?.product?.hsn?.gst_percentage || 18
                    const cgst = gstRate / 2
                    const sgst = cgst

                    const basePrice = +(inclusivePrice / (1 + gstRate / 100)).toFixed(2);
                    const gstAmount = +(inclusivePrice - basePrice).toFixed(2);
                    const cgstAmount = +(gstAmount / 2).toFixed(2)
                    const sgstAmount = cgstAmount

                    productList.push({
                        id: item.id,
                        quantity: item.quantity,
                        product_id: item.product_id,
                        variation_id: item.variation_id,
                        product: {
                            id: item.product.id,
                            name: item.product.name,
                            slug: item.product.slug,
                            stock_quantity: item.product.stock_quantity,
                            rating_count: +(rating).toFixed(1),
                            average_rating: item.product.average_rating,
                            images: item.product.images,
                            price: item.product.price,
                            gstRate, cgst, sgst, gstAmount, cgstAmount, sgstAmount, basePrice,
                            sale_price: item.product.sale_price,
                            discount_amount: item.product.discount_amount,
                            categories: item.product.categories,
                        },
                        variation: item.variation
                    })
                }

                // console.log('tooooooooo =============> ', price);
                productPriceTotal += price
                // console.log('productPriceTotal ==========> ', productPriceTotal);
                productDiscountAmountTotal += (discountPrice <= 0) ? 0 : (price - discountPrice) >= 0 ? +(price - discountPrice).toFixed(2) : 0;

                productIds.push(item?.id);
                item?.product?.categories.map((cat) => {
                    catIds.push(cat.id);
                })

            });

            ////////////////////////////////////
            let buy_get_qtys: any = [];
            const today = new Date();

            let buyGetDatas = await prisma1.discount.findMany({
                where: {
                    AND: [
                        {
                            enable: true,
                        },
                        {
                            discountType: {
                                lable: "Buy x & Get y"
                            }
                        }
                    ]
                    // enable: true,
                    // discountType: {
                    //     lable: "Buy x & Get y"
                    // }
                },
                select: {
                    id: true,
                    DiscountFilter: {
                        select: {
                            condition: true,
                            discountFiltertype: {
                                select: {
                                    lable: true
                                }
                            },
                            DiscountFilterMetaData: {
                                select: {
                                    buy_q: true,
                                    get_q: true,
                                    metadata: true,
                                }
                            }
                        }
                    },
                    DiscountRuleLimit: {
                        select: {
                            id: true,
                            valid_from: true,
                            valid_to: true,
                        }
                    }
                }
            });



            if (buyGetDatas && buyGetDatas?.length) {

                for (let buyGetData of buyGetDatas) {
                    let isValid = true;

                    if (buyGetData && buyGetData?.DiscountRuleLimit && buyGetData?.DiscountRuleLimit?.id) {
                        const isValidFrom = buyGetData.DiscountRuleLimit.valid_from === null || new Date(buyGetData.DiscountRuleLimit.valid_from) <= today;

                        const isValidTo = buyGetData.DiscountRuleLimit.valid_to === null || new Date(buyGetData.DiscountRuleLimit.valid_to) >= today;

                        isValid = isValidFrom && isValidTo;
                    }

                    if (isValid) {
                        if (buyGetData && buyGetData?.DiscountFilter && buyGetData?.DiscountFilter?.length) {
                            for (let filterData of buyGetData?.DiscountFilter) {
                                if (filterData?.condition && filterData?.DiscountFilterMetaData) {
                                    if (filterData?.discountFiltertype?.lable == "products") {
                                        buy_get_qtys.push({
                                            buy_qty: filterData?.DiscountFilterMetaData?.buy_q ? +(filterData?.DiscountFilterMetaData?.buy_q) : 0,
                                            get_qty: filterData?.DiscountFilterMetaData?.get_q ? +(filterData?.DiscountFilterMetaData?.get_q) : 0,
                                            inList: filterData?.condition === "INLIST" ? filterData?.DiscountFilterMetaData?.metadata : [],
                                            outList: filterData?.condition === "NOTINLIST" ? filterData?.DiscountFilterMetaData?.metadata : []
                                        })
                                    }

                                    if (filterData?.discountFiltertype?.lable == "category") {
                                        let productIds: any = [];

                                        for (let catId of filterData?.DiscountFilterMetaData?.metadata) {
                                            let category_id = +catId;

                                            let productCategoryData = await prisma1.productCategory.findFirst({
                                                where: {
                                                    id: category_id
                                                },
                                                select: {
                                                    products: {
                                                        select: {
                                                            id: true
                                                        }
                                                    }
                                                }
                                            });

                                            if (productCategoryData && productCategoryData?.products && productCategoryData?.products?.length) {
                                                for (let product of productCategoryData?.products) {
                                                    productIds.push(product?.id);
                                                }
                                            }
                                        }

                                        buy_get_qtys.push({
                                            buy_qty: filterData?.DiscountFilterMetaData?.buy_q ? +(filterData?.DiscountFilterMetaData?.buy_q) : 0,
                                            get_qty: filterData?.DiscountFilterMetaData?.get_q ? +(filterData?.DiscountFilterMetaData?.get_q) : 0,
                                            inList: filterData?.condition === "INLIST" ? productIds : [],
                                            outList: filterData?.condition === "NOTINLIST" ? productIds : []
                                        })
                                    }
                                }
                            }
                        }
                    }
                }

            }

            console.log('productList::===========>', productList);

            console.log('buy -----cart ==============> ', buy_get_qtys);
            console.log('discount with buy x get y: ', buy_get_qtys)
            // discount with buy x get y
            // let buy_get_qtys = [
            //     { buy_qty: 3, get_qty: 1, inList: [105, 126, 1168], outList: [1168] },
            //     { buy_qty: 6, get_qty: 2, inList: [105, 126, 1168], outList: [105, 126] }
            // ];

            // let buy_qty = 3;
            // let get_qty = 1;
            let buyGetTotalPrice = 0;
            let total_product_qty = 0;
            let total_applicable_buy_product = 0;
            let total_applicable_get_product = 0;
            let total_buy_qty = 0;
            let isBuyGet = 0;
            let tempCount = 0;

            if (buy_get_qtys && buy_get_qtys?.length) {
                for (let buyGet of buy_get_qtys) {
                    // buy x get y .............
                    tempCount = 0;
                    total_buy_qty = buyGet?.buy_qty + buyGet?.get_qty;
                    // total_buy_qty = buyGet?.buy_qty;
                    total_applicable_buy_product = 0;
                    total_product_qty = 0;
                    total_applicable_get_product = buyGet?.get_qty;

                    // let inList = [105, 126, 1168];
                    // let outList = [1168];

                    // Convert outList and inList to arrays of integers
                    let outListInts = buyGet?.outList.map((element: any) => Number(element)) || [];
                    let inListInts = buyGet?.inList.map((element: any) => Number(element)) || [];

                    // Filter inList to exclude elements present in outList
                    let filterInList = inListInts.filter((element: any) => !outListInts.includes(element));

                    // let filterInList = buyGet?.inList.filter((element: any) => !buyGet?.outList.includes(+element));
                    console.log('filterInList', filterInList, buyGet)

                    let filteredProductList = productList.filter((element: any) => filterInList.includes(+element?.product_id.toString()));

                    // total product quantity...
                    for (let productQty of filteredProductList) {
                        total_product_qty += +productQty?.quantity;
                    }

                    // let filteredProductIds = inList.filter((element: any) => !outList.includes(element));
                    console.log('filteredProductList ', filteredProductList);


                    console.log('total----------pre:::: ', total_buy_qty, total_product_qty);
                    // while (total_product_qty > total_buy_qty) {
                    tempCount = total_buy_qty;
                    while (total_product_qty >= total_buy_qty) {
                        total_applicable_buy_product++;
                        isBuyGet++;
                        // total_buy_qty += buyGet?.buy_qty;
                        total_buy_qty = total_buy_qty + tempCount;
                        // total_buy_qty = total_buy_qty * 2;
                        console.log('total----------post:::: ', total_buy_qty);

                    }

                    total_applicable_get_product *= total_applicable_buy_product;

                    console.log('total_applicable_discount: ', total_applicable_buy_product, total_applicable_get_product, filteredProductList?.length);


                    filteredProductList.sort((a: any, b: any) => +a.product.price - +b.product.price);
                    console.log('productLIst: ', filteredProductList);

                    let count = 1;
                    let buyGetPrice = 0;
                    let temp_total_applicable_get_product = total_applicable_get_product;


                    if (total_applicable_get_product > 0) {

                        for (let item of filteredProductList) {
                            buyGetPrice = 0;

                            if (count <= total_applicable_get_product) {
                                console.log(' p q: ', item?.quantity, 'count: ', count);

                                let total_item_discount = item?.quantity - temp_total_applicable_get_product;
                                if (total_item_discount <= 0) {
                                    console.log('=================>      total_item: ', total_item_discount);

                                    //calculate sales amount.....
                                    let sale_price = item?.product?.sale_price;
                                    let discount_amount = item?.product?.discount_amount ? +item?.product?.discount_amount : 0;
                                    let final_sale_price = 0;

                                    console.log('sale_price ', sale_price)
                                    console.log('discount_amount ', discount_amount)

                                    if (sale_price != null && sale_price != '' && sale_price != undefined) {
                                        if (+sale_price > +discount_amount) {
                                            final_sale_price = +sale_price;
                                        } else if (+sale_price < +discount_amount) {
                                            final_sale_price = +discount_amount;
                                        }
                                    } else {
                                        if (discount_amount > 0) {
                                            final_sale_price = +discount_amount;
                                        }
                                    }

                                    console.log('final_sale_price ', final_sale_price)
                                    // buyGetPrice = +final_sale_price == 0 ? +item?.product?.price : +final_sale_price;
                                    buyGetPrice = +final_sale_price == 0 ? +item?.product?.price * +item?.quantity : +final_sale_price * +item?.quantity;
                                    console.log('sale---1')
                                    item.product.sale_price = "";
                                    console.log('buuuuuuuuuuu: 5', buyGetPrice)
                                    // buyGetPrice = 0;
                                } else {
                                    let not_applicable_qty = +(+item?.quantity - +temp_total_applicable_get_product);

                                    //calculate sales amount.....
                                    let sale_price = item?.product?.sale_price;
                                    let discount_amount = item?.product?.discount_amount ? +item?.product?.discount_amount : 0;
                                    let final_sale_price = 0;

                                    if (sale_price != null && sale_price != '' && sale_price != undefined) {
                                        if (+sale_price > +discount_amount) {
                                            final_sale_price = +sale_price;
                                        } else if (+sale_price < +discount_amount) {
                                            final_sale_price = +discount_amount;
                                        }
                                    } else {
                                        if (discount_amount > 0) {
                                            final_sale_price = +discount_amount;
                                        }
                                    }


                                    // buyGetPrice = final_sale_price;
                                    buyGetPrice = +final_sale_price == 0 ? (+item?.product?.price * (+item?.quantity - +(not_applicable_qty))) : (+final_sale_price * (+item?.quantity - +(not_applicable_qty)));
                                    console.log('final_sale_pricefinal_sale_price: ', final_sale_price);
                                    console.log('buuuuuuuuuuu: 88', buyGetPrice)
                                    // buyGetPrice = +(item?.product?.price ? item?.product?.price : 0) * +(not_applicable_qty);

                                    console.log('item?.quantity: ', item?.quantity)
                                    console.log('total_applicable_get_product: ', temp_total_applicable_get_product)
                                    console.log('not_applicable_qty: ', not_applicable_qty)

                                    // item.product.sale_price = +not_applicable_qty * +item?.product?.price;
                                    console.log('sale---2')
                                    item.product.sale_price = "";
                                }

                                temp_total_applicable_get_product -= +item?.quantity;
                                count += +item?.quantity
                            } else {
                                console.log('sale---3')
                                item.product.sale_price = "";
                                // buyGetPrice = +(item?.product?.price ? item?.product?.price : 0) * +(item?.quantity);
                                console.log('other->>>>>>>777', item?.quantity)
                            }

                            console.log('buyGetPrice: buyGetPrice:: ', buyGetPrice);
                            buyGetTotalPrice += +buyGetPrice
                            // buyGetTotalPrice += (buyGetPrice <= 0) ? 0 : (productPriceTotal - buyGetPrice) >= 0 ? +(productPriceTotal - buyGetPrice).toFixed(2) : 0;
                        }

                        for (let item of productList) {
                            if (!filterInList.includes(+item?.product_id.toString())) {
                                item.product.sale_price = "";
                            }
                        }
                    }

                }
            }

            //..........................
            if (isBuyGet > 0) {
                if (productPriceTotal - buyGetTotalPrice < 500 && productPriceTotal - buyGetTotalPrice > 0) {
                    shippingTotal += 50
                }
            } else {
                if (productPriceTotal - productDiscountAmountTotal < 500 && productPriceTotal - productDiscountAmountTotal > 0) {
                    shippingTotal += 50
                }
            }

            // if (+productDiscountAmountTotal > 0) {
            //     if (productDiscountAmountTotal < 500) {
            //         shippingTotal += 50
            //     }
            // } else {
            //     if (productPriceTotal < 500) {
            //         shippingTotal += 50
            //     }
            // }

            const restrictions = await prisma.couponMetaData.findMany({
                select: {
                    id: true,
                    usageRestictions: {
                        select: {
                            min_spend: true,
                            max_spend: true,
                            restictionWithProducts: true,
                            restictionWithOutProducts: true,
                            restictionWithCategoies: true,
                            restictionWithOutCategoies: true
                        }
                    }
                }
            });

            for (let restriction of restrictions) {
                let conditions: any = [];
                let query: any = {};
                // console.log("res++++++::>> ", restriction);

                if (restriction && restriction?.usageRestictions && restriction?.usageRestictions?.min_spend > 0) {
                    conditions.push({
                        usageRestictions: {
                            min_spend: {
                                lte: productPriceTotal
                            }
                        }
                    })
                }

                if (restriction && restriction?.usageRestictions && restriction?.usageRestictions?.max_spend > 0) {
                    conditions.push({
                        usageRestictions: {
                            max_spend: {
                                gte: productPriceTotal
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithProducts.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithProducts: {
                                some: {
                                    product_id: {
                                        in: productIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithOutProducts.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithOutProducts: {
                                some: {
                                    product_id: {
                                        notIn: productIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithCategoies.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithCategoies: {
                                some: {
                                    category_id: {
                                        in: catIds
                                    }
                                }
                            }
                        }
                    })
                }

                if (restriction?.usageRestictions?.restictionWithOutCategoies.length) {
                    conditions.push({
                        usageRestictions: {
                            restictionWithOutCategoies: {
                                some: {
                                    category_id: {
                                        notIn: catIds
                                    }
                                }
                            }
                        }
                    })
                }


                if (conditions?.length) {
                    query = {
                        where: {
                            id: restriction?.id,
                            AND: conditions
                        },
                        select: {
                            coupon: {
                                select: {
                                    id: true,
                                    code: true,
                                    descriptions: true,
                                    couponMetaData: {
                                        select: {
                                            general: {
                                                select: {
                                                    id: true,
                                                    type: true,
                                                    amount: true,
                                                    cashback_to_wallet: true,
                                                    ex_date: true,
                                                    ex_date_gmt: true,
                                                }
                                            },
                                            usageLimit: {
                                                select: {
                                                    id: true,
                                                    per_user: true,
                                                    per_coupon: true
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            usageRestictions: {
                                select: {
                                    min_spend: true,
                                    max_spend: true
                                }
                            }
                        }
                    }
                } else {
                    query = {
                        where: {
                            id: restriction?.id,
                        },
                        select: {
                            coupon: {
                                select: {
                                    id: true,
                                    code: true,
                                    descriptions: true,
                                    couponMetaData: {
                                        select: {
                                            general: {
                                                select: {
                                                    id: true,
                                                    type: true,
                                                    amount: true,
                                                    ex_date: true,
                                                    ex_date_gmt: true,
                                                }
                                            },
                                            usageLimit: {
                                                select: {
                                                    id: true,
                                                    per_user: true,
                                                    per_coupon: true
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            usageRestictions: {
                                select: {
                                    min_spend: true,
                                    max_spend: true
                                }
                            }
                        }
                    }
                }


                const couponData: any = await prisma.couponMetaData.findMany(query);
                console.log('couponData is ------>>>>', couponData)

                console.log('shippingTotal::::::::: ', shippingTotal)
                let allTotalAmount = (productPriceTotal - productDiscountAmountTotal) + shippingTotal;

                if (couponData?.length) {
                    let couponDetails = (couponData[0]?.coupon && couponData[0]?.coupon?.couponMetaData && couponData[0]?.coupon?.couponMetaData?.general) ? couponData[0]?.coupon?.couponMetaData?.general : null;
                    if (couponDetails != null) {
                        // console.log('notnull ', couponDetails)
                        // type: 'parsentage',
                        // amount: '566',
                        // fixed
                        if (couponDetails?.type === 'parsentage') {
                            let amount = +couponDetails?.amount > 0 ? +couponDetails?.amount : 0;
                            let isAllowed = +(allTotalAmount - ((+allTotalAmount * +amount) / 100)) > 0 ? true : false;

                            if (isAllowed) {
                                //couponList.push(couponData[0]['coupon']);
                                couponList.push({
                                    ...couponData[0]['coupon'],
                                    usageRestictions: couponData[0]['usageRestictions']
                                });

                            }
                        }

                        if (couponDetails?.type === 'fixed') {
                            let amount = +couponDetails?.amount > 0 ? +couponDetails?.amount : 0;
                            let isAllowed = +(allTotalAmount - amount) > 0 ? true : false;

                            if (isAllowed) {
                                //couponList.push(couponData[0]['coupon']);
                                couponList.push({
                                    ...couponData[0]['coupon'],
                                    usageRestictions: couponData[0]['usageRestictions']
                                });

                            }
                        }
                    }

                }
            }

            console.log('buyGetTotalPrice ', buyGetTotalPrice);

            return service_success({
                items: productList,
                coupon_list: couponList,
                shippingTotal,
                productPriceTotal: +(productPriceTotal.toFixed(2)),
                productDiscountAmountTotal: (isBuyGet > 0) ? 0 : +productDiscountAmountTotal.toFixed(2),
                // allTotalAmount: ((total_applicable_get_product > 0) ? +buyGetTotalPrice : (productPriceTotal - productDiscountAmountTotal)) + shippingTotal,
                allTotalAmount: +((isBuyGet > 0) ? +(+productPriceTotal - +buyGetTotalPrice) : (productPriceTotal - productDiscountAmountTotal)).toFixed(2) + shippingTotal,
                allTotalAmountWithoutShipping: +(((isBuyGet > 0) ? +(+productPriceTotal - +buyGetTotalPrice) : (productPriceTotal - productDiscountAmountTotal)).toFixed(2)),
                // promotional_discount: (total_applicable_get_product > 0) ? +(+productPriceTotal - +buyGetTotalPrice) > 0 ? +(+productPriceTotal - +buyGetTotalPrice) : 0 : 0
                promotional_discount: +(buyGetTotalPrice) > 0 ? +(buyGetTotalPrice) : 0
            });

        } catch (error) {
            return service_error(error);
        }
    }

    async getCartItemsService(user_id: bigint, dto: GetCartDto) {
        try {
            const timeZone = process.env.TIMEZONE;
            const prisma1 = prisma.$extends({
                result: {
                    productImage: {
                        src: {
                            needs: {
                                src: true,
                                product_id: true
                            },
                            compute(src) {
                                if (!src?.src) return null;

                                const localPath = path.join(
                                    `${process.env.PRODUCT_IMAGE_PATH}`,
                                    src.product_id.toString(),
                                    src.src
                                );
                                if (!fs.existsSync(localPath)) {
                                    return null;
                                }
                                return `${process.env.BASE_PATH}/${localPath}`;
                            },
                        },
                    },
                    product: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }

                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    productVariation: {
                        sale_price: {
                            needs: { sale_price: true, discount_amount: true },
                            compute(item) {
                                let sale_price = (item?.sale_price == null || item?.sale_price == undefined || item?.sale_price == "") ? 0 : +item?.sale_price;

                                if (sale_price < Number(item.discount_amount)) {
                                    sale_price = Number(item.discount_amount);
                                }
                                return sale_price <= 0 ? '' : `${sale_price}`;
                            }
                        }
                    },
                    discountFilterMetaData: {
                        metadata: {
                            needs: { metadata: true },
                            compute(item) {
                                return JSON.parse(item.metadata);
                            }
                        }
                    }
                },
            });

            const cartData = await prisma1.cart.findMany({
                where: {
                    customer_id: user_id
                },
                orderBy: {
                    id: "asc"
                },
                select: {
                    id: true,
                    quantity: true,
                    product_id: true,
                    variation_id: true,
                    bundle_id: true,
                    bundle: true,
                    product: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            stock_quantity: true,
                            rating_count: true,
                            average_rating: true,
                            status_id: true,
                            type: {
                                select: {
                                    id: true,
                                    title: true
                                }
                            },
                            images: {
                                orderBy: {
                                    display_rank: 'asc'
                                },
                                select: {
                                    src: true,
                                    main_image: true,
                                }
                            },
                            price: true,
                            sale_price: true,
                            discount_amount: true,
                            discount: {
                                select: {
                                    id: true,
                                    title: true,
                                    enable: true,
                                    DiscountRange: {
                                        select: {
                                            type: true,
                                            value: true
                                        }
                                    },
                                    DiscountRuleLimit: {
                                        select: {
                                            valid_from: true,
                                            valid_to: true
                                        }
                                    }
                                }
                            },
                            categories: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            },
                            bundle_enable: true,
                            bundle: true,
                            hsn: {
                                select: {
                                    id: true,
                                    gst_percentage: true,
                                    hsn_no: true
                                }
                            }
                        },
                    },
                    variation: {
                        select: {
                            id: true,
                            price: true,
                            sale_price: true,
                            stock_quantity: true,
                            status_id: true,
                            discount_amount: true,
                            productVariationTerms: {
                                select: {
                                    term: {
                                        select: {
                                            id: true,
                                            name: true
                                        }
                                    }

                                }
                            }
                        }
                    },
                }
            });
            let buy_get_qtys = await orderService.fetchBuyGetQtysList();

            let getWalletData: any = await orderService.getWallerData(Number(user_id));
            let walletBalance = 0
            if (getWalletData?.success && getWalletData?.data) {
                if (getWalletData?.data?.total_amount > 0) {
                    walletBalance = getWalletData?.data?.total_amount;
                }
            }

            let getGiftCardWalletData: any = await orderService.getGiftcardData(user_id);
            let giftcardWalletBalance = 0
            if (getGiftCardWalletData?.success && getGiftCardWalletData?.data) {
                if (getGiftCardWalletData?.data?.amount > 0) {
                    giftcardWalletBalance = getGiftCardWalletData?.data?.amount;
                }
            }

            let productPriceTotal = 0;
            let productDiscountAmountTotal = 0;
            let promoDis = 0;
            let productList: any[] = [];
            let resItems: any[] = [];
            let shippingTotal = 0;
            let catIds: any[] = [];
            const calculateDiscountPrice = (price: number, sale_price: any, discount_amount: any, quantity: number) => {
                let discountPrice = 0;
                discount_amount = +discount_amount || 0;

                if (sale_price != null && sale_price !== '') {
                    discountPrice = Math.max(+sale_price, discount_amount);
                } else {
                    discountPrice = discount_amount > 0 ? discount_amount : price;
                }

                return +(discountPrice * quantity).toFixed(2);
            };

            const buildProductObject = (item: any, price: number, discountPrice: number) => {
                let buyXGetY = null;
                if (buy_get_qtys?.length) {
                    const now = new Date();
                    for (const offer of buy_get_qtys) {
                        const found = offer.inList.some((id: bigint | number | string) =>
                            id.toString() === item.product?.id.toString()
                        );
                        if (found) {
                            const validFrom = offer?.valid_from ? startOfDay(new Date(offer.valid_from)) : startOfDay(new Date());
                            const validTo = offer?.valid_to ? endOfDay(new Date(offer.valid_to)) : endOfDay(new Date("9999-12-31T00:00:00Z"));
                            if (validFrom) validFrom.setHours(0, 0, 0, 0);

                            const isWithinDateRange =
                                (!validFrom || now >= validFrom) && (!validTo || now <= validTo);

                            if (isWithinDateRange) {
                                buyXGetY = {
                                    buy_q: offer.buy_qty,
                                    get_q: offer.get_qty,
                                    title: offer.title || "Buy X Get Y",
                                    enable: offer.enable,
                                    valid_from: validFrom,
                                    valid_to: validTo,
                                };
                            }
                        }
                    }
                }

                if (item?.product?.bundle_enable && item.bundle_id && item.bundle?.id) {
                    price = +((+item.product?.price || 0) * item.quantity).toFixed(2);
                    item.product.sale_price = item.product.sale_price;
                    let discount_amount = +item.product.discount_amount || 0;
                    if (item.bundle.discount_type === "parsentage") {
                        const discountAmount = ((+item.product.price) * (+item?.bundle?.amount)) / 100;
                        item.product.sale_price = (+item.product.price - discountAmount).toFixed(2);
                        discount_amount = +item.product.sale_price;
                    } else if (item.bundle.discount_type === "fixed") {
                        item.product.sale_price = (+item.product.price - +item.bundle.amount).toFixed(2);
                        discount_amount = +item.product.sale_price;
                    }
                }

                const Prodprice = item.variation?.price || item.product.price || 0
                const s_price = buyXGetY && Number(item?.quantity) >= Number(buyXGetY?.buy_q || 0) ? "" : item.variation?.sale_price || item.product.sale_price || ''
                const d_price = buyXGetY && Number(item?.quantity) >= Number(buyXGetY?.buy_q || 0) ? "0" : item.variation?.discount_amount || item.product.discount_amount || 0

                return {
                    id: item.id,
                    quantity: item.quantity,
                    product_id: item.product_id,
                    variation_id: item.variation_id,
                    bundle_id: item.bundle_id,
                    product: {
                        id: item.product.id,
                        name: item.product.name,
                        slug: item.product.slug,
                        status_id: item.product.status_id,
                        stock_quantity: item.product.stock_quantity,
                        rating_count: item.product?.rating_count,
                        average_rating: item.product.average_rating,
                        images: item.product.images,
                        price: Prodprice,
                        sale_price: `${s_price}`,
                        discount_amount: d_price,
                        categories: item.product.categories,
                        buyXGetY,
                        // ...gstData,
                        bundle: item?.product?.bundle_enable ? item?.bundle : [],
                        all_bundles: item?.product?.bundle_enable ? item.product.bundle : []
                    },
                    variation: item.variation
                };
            };

            cartData.forEach((item) => {
                let price = 0;
                let sale_price = "0";
                let discountPrice = 0;

                if (item.variation_id) {
                    price = +((+item.variation?.price || 0) * item.quantity).toFixed(2);
                    discountPrice = calculateDiscountPrice(
                        Number(item.variation?.price || 0),
                        Number(item.variation?.sale_price || 0),
                        Number(item.variation?.discount_amount || 0),
                        item.quantity
                    );
                    resItems.push({
                        name: item?.product?.name,
                        quantity: item.quantity,
                        slug: item?.product?.slug,
                        product_id: item?.product?.id,
                        variation_id: item.variation_id,
                        price: item?.variation?.price,
                        sale_price: item?.variation?.sale_price,
                        discount_amount: item?.variation?.discount_amount,
                        total_product_amount: price,
                    });

                } else if (item?.product?.bundle_enable && item.bundle_id && item.bundle?.id) {
                    price = +((+item.product?.price || 0) * item.quantity).toFixed(2);
                    sale_price = item.product.sale_price;
                    let discount_amount = +item.product.discount_amount || 0;
                    if (item.bundle.discount_type === "parsentage") {
                        const discountAmount = ((+item.product.price) * (+item?.bundle?.amount)) / 100;
                        sale_price = (+item.product.price - discountAmount).toFixed(2);
                        discount_amount = +sale_price;
                    } else if (item.bundle.discount_type === "fixed") {
                        sale_price = (+item.product.price - +item.bundle.amount).toFixed(2);
                        discount_amount = +sale_price;
                    }
                    discountPrice = calculateDiscountPrice(item.product.price, sale_price, discount_amount, item.quantity);

                    resItems.push({
                        name: item?.product?.name,
                        quantity: item.quantity,
                        slug: item?.product?.slug,
                        product_id: item?.product?.id,
                        price: item?.product?.price,
                        sale_price: sale_price,
                        discount_amount: discount_amount,
                        total_product_amount: price,
                    });
                } else {
                    price = +((+item.product?.price || 0) * item.quantity).toFixed(2);
                    discountPrice = calculateDiscountPrice(item.product.price, item.product.sale_price, item.product.discount_amount, item.quantity);
                    resItems.push({
                        name: item?.product?.name,
                        quantity: item.quantity,
                        slug: item?.product?.slug,
                        product_id: item?.product?.id,
                        price: item?.product?.price,
                        sale_price: item?.product?.sale_price,
                        discount_amount: item?.product?.discount_amount,
                        total_product_amount: price,
                    });
                }

                item.product?.categories?.forEach((cat: any) => catIds.push(cat.id));
                productPriceTotal += price;

                const productId = Number(item?.product?.id);
                let matchedPromotion = null;
                let totalBuyQty = 0
                if (buy_get_qtys?.length) {
                    for (let buyGet of buy_get_qtys) {
                        totalBuyQty = buyGet?.buy_qty
                        const outListInts = buyGet?.outList?.map(Number) || [];
                        const inListInts = buyGet?.inList?.map(Number) || [];

                        const filterInList = inListInts.filter(
                            (id) => !outListInts.includes(id)
                        );

                        if (filterInList.includes(productId)) {
                            matchedPromotion = buyGet;
                            if (item?.quantity >= totalBuyQty) {
                                discountPrice = 0;
                            }
                            break;
                        }
                    }
                }

                productDiscountAmountTotal += discountPrice > 0 ? Number((Math.max(0, price - discountPrice)).toFixed(2)) : 0;
                productList.push(buildProductObject(item, price, discountPrice));
            });

            // #################################### Buy x & Get y ###########################################
            // let buy_get_qtys = await orderService.fetchBuyGetQtysList();
            // console.log("buy_get_qtys++++++++", buy_get_qtys);

            // let buyGetTotalPrice = 0;
            // let total_product_qty = 0;
            // let total_applicable_buy_product = 0;
            // let total_applicable_get_product = 0;
            // let total_buy_qty = 0;
            // let isBuyGet = 0;
            // let tempCount = 0;

            // if (buy_get_qtys && buy_get_qtys?.length) {
            //     for (let buyGet of buy_get_qtys) {

            //         tempCount = 0;
            //         total_buy_qty = buyGet?.buy_qty + buyGet?.get_qty;
            //         total_applicable_buy_product = 0;
            //         total_product_qty = 0;
            //         total_applicable_get_product = buyGet?.get_qty;

            //         let outListInts =
            //             buyGet?.outList.map((element: any) => Number(element)) || [];
            //         let inListInts =
            //             buyGet?.inList.map((element: any) => Number(element)) || [];

            //         let filterInList = inListInts.filter(
            //             (element: any) => !outListInts.includes(element)
            //         );

            //         let filteredProductList = resItems.filter((element: any) =>
            //             filterInList.includes(+element?.product_id.toString())
            //         );

            //         for (let productQty of filteredProductList) {
            //             total_product_qty += +productQty?.quantity;
            //         }

            //         tempCount = total_buy_qty;
            //         while (total_product_qty >= total_buy_qty) {
            //             total_applicable_buy_product++;
            //             isBuyGet++;
            //             total_buy_qty = total_buy_qty + tempCount;
            //         }
            //         total_applicable_get_product *=
            //             total_applicable_buy_product;

            //         console.log("total_applicable_get_product+++++++++", total_applicable_get_product);

            //         filteredProductList.sort(
            //             (a: any, b: any) => +a.price - +b.price
            //         );

            //         let count = 1;
            //         let buyGetPrice = 0;
            //         let temp_total_applicable_get_product =
            //             total_applicable_get_product;

            //         if (total_applicable_get_product > 0) {
            //             for (let item of filteredProductList) {
            //                 console.log("filteredProductList+++++++++", item);

            //                 buyGetPrice = 0;

            //                 if (count <= total_applicable_get_product) {

            //                     let total_item_discount =
            //                         item?.quantity - temp_total_applicable_get_product;
            //                     if (total_item_discount <= 0) {
            //                         //calculate sales amount.....
            //                         let sale_price = item?.sale_price;
            //                         let discount_amount = item?.discount_amount
            //                             ? +item?.discount_amount
            //                             : 0;
            //                         let final_sale_price = 0;

            //                         if (
            //                             sale_price != null &&
            //                             sale_price != "" &&
            //                             sale_price != undefined
            //                         ) {
            //                             if (+sale_price >= +discount_amount) {
            //                                 final_sale_price = +sale_price;
            //                             } else if (+sale_price <= +discount_amount) {
            //                                 final_sale_price = +discount_amount;
            //                             }
            //                         } else {
            //                             if (discount_amount > 0) {
            //                                 final_sale_price = +discount_amount;
            //                             }
            //                         }

            //                         buyGetPrice = +final_sale_price == 0 ? +item?.product?.price * +item?.quantity : +final_sale_price * +item?.quantity;
            //                         item.sale_price = 0;


            //                         // ############ update Lookup data ##############
            //                         let updated_gross_revenue =
            //                             +final_sale_price == 0
            //                                 ? +item?.price
            //                                 : +final_sale_price;

            //                         resItems.forEach((product: any) => {
            //                             if (product.product_id == item.product_id) {
            //                                 // product.price = updated_gross_revenue;
            //                                 // product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
            //                                 product.promotional_discount_applicable_qty = +item?.quantity;
            //                                 product.promotional_discount_amount = +buyGetPrice;
            //                             }
            //                         });

            //                     } else {
            //                         let not_applicable_qty = +(
            //                             +item?.quantity -
            //                             +temp_total_applicable_get_product
            //                         );

            //                         //calculate sales amount.....
            //                         let sale_price = item?.sale_price;
            //                         let discount_amount = item?.discount_amount
            //                             ? +item?.discount_amount
            //                             : 0;
            //                         console.log("discount_amount+++++", discount_amount);

            //                         let final_sale_price = 0;

            //                         if (
            //                             sale_price != null &&
            //                             sale_price != "" &&
            //                             sale_price != undefined
            //                         ) {
            //                             if (+sale_price >= +discount_amount) {
            //                                 final_sale_price = +sale_price;
            //                             } else if (+sale_price <= +discount_amount) {
            //                                 final_sale_price = +discount_amount;
            //                             }
            //                         } else {
            //                             if (discount_amount > 0) {
            //                                 final_sale_price = +discount_amount;
            //                             }
            //                         }
            //                         console.log("final_sale_price+++++", final_sale_price);

            //                         buyGetPrice =
            //                             +final_sale_price == 0
            //                                 ? +item?.price *
            //                                 (+item?.quantity - +not_applicable_qty)
            //                                 : +final_sale_price *
            //                                 (+item?.quantity - +not_applicable_qty);
            //                         item.sale_price = 0;


            //                         // ############ update Lookup data ##############
            //                         let updated_gross_revenue =
            //                             +final_sale_price == 0
            //                                 ? +item?.price
            //                                 : +final_sale_price;

            //                         resItems.forEach((product: any) => {
            //                             if (product.product_id == item.product_id) {
            //                                 // product.price = updated_gross_revenue;
            //                                 // product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
            //                                 product.promotional_discount_applicable_qty = +item?.quantity - +not_applicable_qty;
            //                                 product.promotional_discount_amount = +buyGetPrice;
            //                             }
            //                         });
            //                     }

            //                     temp_total_applicable_get_product -= +item?.quantity;
            //                     count += +item?.quantity;
            //                 } else {
            //                     item.sale_price = 0;
            //                 }

            //                 buyGetTotalPrice += +buyGetPrice;
            //             }

            //             for (let item of resItems) {
            //                 if (
            //                     !filterInList.includes(+item?.product_id.toString())
            //                 ) {
            //                     item.sale_price = 0;
            //                 }
            //             }
            //         }
            //     }
            // }

            // --- inside your existing function where buy_get_qtys is iterated ---
            // keep your existing variables and surrounding code

            console.log("buy_get_qtys++++++++", buy_get_qtys);

            let buyGetTotalPrice = 0;
            let haveToDecductProductDiscountAmountTotal = 0;
            let isBuyGet = 0;
            let tempCount = 0;
            if (buy_get_qtys && buy_get_qtys?.length) {
                for (let buyGet of buy_get_qtys) {
                    let total_product_qty = 0;
                    let total_applicable_buy_product = 0;
                    let total_applicable_get_product = buyGet?.get_qty;
                    let total_buy_qty = buyGet?.buy_qty + buyGet?.get_qty;
                    let freeQtyTotal = 0;
                    // tempCount = 0;
                    // total_buy_qty = buyGet?.buy_qty + buyGet?.get_qty;
                    // total_applicable_buy_product = 0;
                    // total_applicable_get_product = buyGet?.get_qty;

                    let outListProducts =
                        buyGet?.outList?.map((e: any) => Number(e)) || [];
                    let inListProducts =
                        buyGet?.inList?.map((e: any) => Number(e)) || [];

                    let filterInListProducts = inListProducts.filter(
                        (e: any) => !outListProducts.includes(e)
                    );

                    let filterInListVariations: number[] = [];
                    if (buyGet?.inListVariations && buyGet?.inListVariations.length > 0) {
                        let outListVariations =
                            buyGet?.outListVariations?.map((e: any) => Number(e)) || [];
                        let inListVariations =
                            buyGet?.inListVariations?.map((e: any) => Number(e)) || [];

                        filterInListVariations = inListVariations.filter(
                            (e: any) => !outListVariations.includes(e)
                        );
                    }
                    let filteredProductList = resItems.filter((element: any) =>
                        filterInListProducts.includes(Number(element.product_id))
                    );

                    if (filterInListVariations.length > 0) {
                        const variationMatchedItems = resItems.filter(
                            (element: any) =>
                                element.variation_id &&
                                filterInListVariations.includes(Number(element.variation_id))
                        );

                        for (const item of variationMatchedItems) {
                            if (!filteredProductList.some((i: any) => i.product_id === item.product_id)) {
                                filteredProductList.push(item);
                            }
                        }
                    }


                    for (let productQty of filteredProductList) {
                        total_product_qty += +productQty?.quantity;
                    }

                    // compute slabs / applicable buy counts
                    tempCount = total_buy_qty;
                    while (total_product_qty >= total_buy_qty) {
                        total_applicable_buy_product++;
                        isBuyGet++;
                        total_buy_qty = total_buy_qty + tempCount;
                    }
                    total_applicable_get_product *= total_applicable_buy_product;

                    // --- NEW: If getQtyproductIds provided, treat free product(s) differently ---
                    if (buyGet.getQtyproductIds && buyGet.getQtyproductIds.length > 0) {
                        try {
                            let parsed = buyGet?.getQtyproductIds;
                            try {
                                while (typeof parsed === "string") parsed = JSON.parse(parsed);
                            } catch (e) {
                                console.error("Failed to parse JSON:", e);
                            }
                            if (Array.isArray(parsed[0])) parsed = parsed[0];
                            const itemCode = parsed[0];
                            console.log("itemCode+++++", itemCode);

                            function computeFinalPrice(price: number, sale_price?: number | null, discount_amount?: number | null) {
                                const sp = sale_price ?? 0;
                                const da = discount_amount ?? 0;

                                if (sp > 0 && da > 0) {
                                    return Math.min(sp, da);
                                }
                                if (sp > 0) return sp;
                                if (da > 0) return da;
                            }

                            // --- SEARCH PRODUCT ---
                            const product = await prisma.product.findUnique({
                                where: { itemCode },
                                select: {
                                    id: true,
                                    itemCode: true,
                                    stock_quantity: true,
                                    price: true,
                                    sale_price: true,
                                    discount_amount: true,
                                },
                            });

                            // --- SEARCH VARIATION ---
                            const variation = await prisma.productVariation.findUnique({
                                where: { itemCode },
                                select: {
                                    id: true,
                                    itemCode: true,
                                    price: true,
                                    sale_price: true,
                                    discount_amount: true,
                                    stock_quantity: true,
                                    product_id: true,
                                },
                            });

                            let resolvedFreeItem = null;

                            // Variation has priority
                            if (variation) {
                                resolvedFreeItem = {
                                    product_id: variation.product_id,
                                    variation_id: variation.id,
                                    price: variation.price,
                                    discount_price: computeFinalPrice(Number(variation.price), Number(variation?.sale_price), Number(variation?.discount_amount)),
                                    stockQuantity: variation?.stock_quantity,
                                    itemCode,
                                };
                                console.log("resolvedFreeItem+++++1", resolvedFreeItem);
                            }
                            // Fall back to product
                            else if (product) {
                                resolvedFreeItem = {
                                    product_id: product.id,
                                    variation_id: null,
                                    price: product.price,
                                    discount_price: computeFinalPrice(Number(product.price), Number(product?.sale_price), Number(product?.discount_amount)),
                                    stockQuantity: product?.stock_quantity,
                                    itemCode,
                                };
                                console.log("resolvedFreeItem+++++2", resolvedFreeItem);
                            }

                            // ----------------------------------------
                            // RESOLVED FREE ITEM IS ALWAYS SINGLE
                            // ----------------------------------------
                            if (!resolvedFreeItem) {
                                console.log("No free-products found for itemCode:", itemCode);
                            } else {
                                // ------------------------------------
                                // 1) Calculate free qty
                                // ------------------------------------
                                const slabSize = buyGet.buy_qty;
                                const slabs = Math.floor(total_product_qty / slabSize);
                                freeQtyTotal = slabs * buyGet.get_qty;
                                isBuyGet += freeQtyTotal
                                console.log("isBuyGet++++++++++", isBuyGet);

                                const newFreeQty = slabs * buyGet.get_qty;
                                if (freeQtyTotal > 0) {

                                    // ------------------------------------
                                    // 1) Check if FREE ITEM already exists in cart
                                    // ------------------------------------
                                    const existingFreeCart = await prisma.cart.findFirst({
                                        where: {
                                            customer_id: user_id,
                                            product_id: resolvedFreeItem.product_id,
                                            variation_id: resolvedFreeItem.variation_id ?? undefined,
                                            // quantity: freeQtyTotal,
                                        },
                                    });
                                    console.log("existingFreeCart++++++++", existingFreeCart);

                                    // ------------------------------------
                                    // 2) If NOT added before → ADD it ONCE
                                    // ------------------------------------
                                    if (!existingFreeCart) {
                                        const createCart: any = await orderService.createCartService2({
                                            customer_id: user_id,
                                            product_id: resolvedFreeItem.product_id,
                                            variation_id: resolvedFreeItem.variation_id,
                                            quantity: freeQtyTotal,
                                        });
                                        const newCartData: any = await orderService.fetchCart(user_id)
                                        const newItem = newCartData?.data?.find(item => item.id === createCart?.data.id);

                                        if (newItem) {
                                            let price = 0;
                                            let discountPrice = 0;
                                            // productList.push(buildProductObject(newItem, price, discountPrice));

                                            // Replace entire productList with fresh updated data
                                            productList = newCartData?.data.map(item =>
                                                buildProductObject(item, item.price ?? 0, item.discount_price ?? 0)
                                            );

                                            const productToUpdate = productList.find(
                                                (p) => p.product_id === newItem?.product?.id
                                            )
                                            const basePrice = Number(resolvedFreeItem.price);
                                            productPriceTotal += basePrice;

                                            haveToDecductProductDiscountAmountTotal += discountPrice * freeQtyTotal
                                            buyGetTotalPrice += basePrice * freeQtyTotal;
                                            productToUpdate.product.sale_price = "";
                                            productToUpdate.product.discount_amount = "0";
                                            productToUpdate.promotional_discount_applicable_qty = freeQtyTotal;
                                            productToUpdate.promotional_discount_amount = basePrice * freeQtyTotal;
                                            productToUpdate.free = true;
                                        }
                                        continue;
                                    }

                                    // ------------------------------------
                                    // 3) If already added, update ONLY IF quantity changed
                                    // ------------------------------------
                                    if (existingFreeCart.quantity !== freeQtyTotal && resolvedFreeItem?.stockQuantity >= freeQtyTotal) {
                                        await prisma.cart.update({
                                            where: { id: existingFreeCart.id },
                                            data: {
                                                quantity: freeQtyTotal,
                                            },
                                        });
                                    } else if (resolvedFreeItem?.stockQuantity <= freeQtyTotal) {
                                        freeQtyTotal = resolvedFreeItem?.stockQuantity
                                    }

                                    // ------------------------------------
                                    // 4) No need to push into resItems (your old logic does that later)
                                    // ------------------------------------

                                    const basePrice = Number(resolvedFreeItem.price);
                                    const discountPrice = Number(resolvedFreeItem.discount_price);
                                    const targetProductId = resolvedFreeItem.product_id;
                                    const productToUpdate = productList.find(
                                        (p) => p.product_id === targetProductId
                                    );
                                    haveToDecductProductDiscountAmountTotal += discountPrice * freeQtyTotal
                                    buyGetTotalPrice += basePrice * freeQtyTotal;
                                    if (productToUpdate) {
                                        productToUpdate.product.sale_price = "";
                                        productToUpdate.product.discount_amount = "0";
                                        productToUpdate.promotional_discount_applicable_qty = freeQtyTotal;
                                        productToUpdate.promotional_discount_amount = basePrice * freeQtyTotal;
                                        productToUpdate.free = true;
                                    }

                                    // productDiscountAmountTotal = productDiscountAmountTotal - (discountPrice * freeQtyTotal) <= 0 ? 0 : productDiscountAmountTotal - (discountPrice * freeQtyTotal)
                                    // freeQtyTotal = freeQtyTotal
                                    continue;
                                }

                            }

                        } catch (err) {
                            console.error("Error processing getQtyproductIds promo:", err);
                        }
                    }
                    // end

                    // -------------------- EXISTING (OLD) LOGIC: discount on same product --------------------
                    filteredProductList.sort(
                        (a: any, b: any) => +a.price - +b.price
                    );

                    let count = 1;
                    let buyGetPrice = 0;
                    let temp_total_applicable_get_product =
                        total_applicable_get_product;

                    if (total_applicable_get_product > 0 &&
                        (!buyGet.getQtyproductIds || buyGet.getQtyproductIds.length === 0)) {
                        for (let item of filteredProductList) {

                            buyGetPrice = 0;

                            if (count <= total_applicable_get_product) {

                                let total_item_discount =
                                    item?.quantity - temp_total_applicable_get_product;
                                if (total_item_discount <= 0) {
                                    //calculate sales amount.....
                                    let sale_price = item?.sale_price;
                                    let discount_amount = item?.discount_amount
                                        ? +item?.discount_amount
                                        : 0;
                                    let final_sale_price = 0;

                                    if (
                                        sale_price != null &&
                                        sale_price != "" &&
                                        sale_price != undefined
                                    ) {
                                        if (+sale_price >= +discount_amount) {
                                            final_sale_price = +sale_price;
                                        } else if (+sale_price <= +discount_amount) {
                                            final_sale_price = +discount_amount;
                                        }
                                    } else {
                                        if (discount_amount > 0) {
                                            final_sale_price = +discount_amount;
                                        }
                                    }

                                    buyGetPrice = +final_sale_price == 0 ? +item?.product?.price * +item?.quantity : +final_sale_price * +item?.quantity;
                                    item.sale_price = 0;


                                    // ############ update Lookup data ##############
                                    let updated_gross_revenue =
                                        +final_sale_price == 0
                                            ? +item?.price
                                            : +final_sale_price;

                                    resItems.forEach((product: any) => {
                                        if (product.product_id == item.product_id) {
                                            // product.price = updated_gross_revenue;
                                            // product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
                                            product.promotional_discount_applicable_qty = +item?.quantity;
                                            product.promotional_discount_amount = +buyGetPrice;
                                        }
                                    });

                                } else {
                                    let not_applicable_qty = +(
                                        +item?.quantity -
                                        +temp_total_applicable_get_product
                                    );

                                    //calculate sales amount.....
                                    let sale_price = item?.sale_price;
                                    let discount_amount = item?.discount_amount
                                        ? +item?.discount_amount
                                        : 0;
                                    console.log("discount_amount+++++", discount_amount);

                                    let final_sale_price = 0;

                                    if (
                                        sale_price != null &&
                                        sale_price != "" &&
                                        sale_price != undefined
                                    ) {
                                        if (+sale_price >= +discount_amount) {
                                            final_sale_price = +sale_price;
                                        } else if (+sale_price <= +discount_amount) {
                                            final_sale_price = +discount_amount;
                                        }
                                    } else {
                                        if (discount_amount > 0) {
                                            final_sale_price = +discount_amount;
                                        }
                                    }
                                    console.log("final_sale_price+++++", final_sale_price);

                                    buyGetPrice =
                                        +final_sale_price == 0
                                            ? +item?.price *
                                            (+item?.quantity - +not_applicable_qty)
                                            : +final_sale_price *
                                            (+item?.quantity - +not_applicable_qty);
                                    item.sale_price = 0;


                                    // ############ update Lookup data ##############
                                    let updated_gross_revenue =
                                        +final_sale_price == 0
                                            ? +item?.price
                                            : +final_sale_price;

                                    resItems.forEach((product: any) => {
                                        if (product.product_id == item.product_id) {
                                            // product.price = updated_gross_revenue;
                                            // product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
                                            product.promotional_discount_applicable_qty = +item?.quantity - +not_applicable_qty;
                                            product.promotional_discount_amount = +buyGetPrice;
                                        }
                                    });
                                }

                                temp_total_applicable_get_product -= +item?.quantity;
                                count += +item?.quantity;
                            } else {
                                item.sale_price = 0;
                            }

                            buyGetTotalPrice += +buyGetPrice;
                        }

                        for (let item of resItems) {
                            if (
                                !filterInListProducts.includes(+item?.product_id.toString())
                            ) {
                                item.sale_price = 0;
                            }
                        }
                    }
                    // -------------------- END OLD LOGIC --------------------
                }
            }

            // #################################### Buy x & Get y End ###########################################
            productDiscountAmountTotal = Math.max(
                productDiscountAmountTotal - haveToDecductProductDiscountAmountTotal, 0);
            if (isBuyGet > 0) {
                if (productPriceTotal - buyGetTotalPrice < 500 && productPriceTotal - buyGetTotalPrice > 0) {
                    shippingTotal = 50
                }
            } else {
                if (productPriceTotal - productDiscountAmountTotal < 500 && productPriceTotal - productDiscountAmountTotal > 0) {
                    shippingTotal = 50
                }
            }
            let allTotalAmount = +((isBuyGet > 0) ? +(+productPriceTotal - +buyGetTotalPrice) : (productPriceTotal - productDiscountAmountTotal)).toFixed(2);
            let allTotalAmountWithoutShipping = +(((isBuyGet > 0) ? +((+productPriceTotal) - (+buyGetTotalPrice) - (+productDiscountAmountTotal)) : (productPriceTotal - productDiscountAmountTotal)).toFixed(2));

            let withDiscount = allTotalAmountWithoutShipping;
            let discountAmount = 0;
            let couponAmount = 0;
            let couponType = null;
            let code = null;

            const userOrderCount = await prisma.order.count({
                where: {
                    customer_id: user_id,
                }
            });

            const showFirstOrderCoupons = userOrderCount === 0;
            const nowIST = toZonedTime(new Date(), timeZone);

            const couponList = await prisma.newCoupon.findMany({
                where: {
                    min_order_value: {
                        lte: allTotalAmountWithoutShipping
                    },
                    expire_at: { gte: nowIST },
                    ...(showFirstOrderCoupons
                        ? {}
                        : { for_first_order: false }
                    ),
                    status_id: 1,
                },
                select: {
                    id: true,
                    code: true,
                    descriptions: true,
                    type: true,
                    amount: true,
                    min_order_value: true,
                    cashback_to_wallet: true,
                    for_first_order: true,
                    status: {
                        select: {
                            id: true,
                            title: true
                        }
                    },
                    couponRule: {
                        select: {
                            target_type: true,
                            target_ids: true,
                        }
                    },
                    created_at: true,
                    expire_at: true,
                }
            })

            const enrichedCoupons = await Promise.all(
                couponList.map(async (coupon) => {
                    const enrichedRules = await Promise.all(
                        coupon.couponRule.map(async (rule) => {
                            let items: { id: string; name: string }[] = [];

                            if (rule.target_type === "CATEGORY") {
                                const categories = await prisma.productCategory.findMany({
                                    where: { id: { in: rule.target_ids as number[] } },
                                    orderBy: { id: "desc" },
                                    select: { id: true, name: true },
                                });

                                items = categories.map(cat => ({
                                    id: cat.id.toString(),
                                    name: cat.name,
                                }));
                            }

                            if (rule.target_type === "BRAND") {
                                const brands = await prisma.productAttributeTerm.findMany({
                                    where: { id: { in: rule.target_ids as number[] } },
                                    orderBy: { id: "desc" },
                                    select: { id: true, name: true },
                                });

                                items = brands.map(brand => ({
                                    id: brand.id.toString(),
                                    name: brand.name,
                                }));
                            }

                            if (rule.target_type === "PRODUCT") {
                                const products = await prisma.product.findMany({
                                    where: { id: { in: rule.target_ids as number[] } },
                                    orderBy: { id: "desc" },
                                    select: { id: true, name: true },
                                });

                                items = products.map(product => ({
                                    id: product.id.toString(),
                                    name: product.name,
                                }));
                            }

                            return {
                                target_type: rule.target_type,
                                targets: items,
                            };
                        })
                    );

                    return {
                        ...coupon,
                        couponRule: enrichedRules,
                    };
                })
            );

            const applicableCoupons = enrichedCoupons.filter(coupon => {
                const rules = coupon.couponRule || [];

                // No rules = universal coupon = always valid
                if (rules.length === 0) return true;

                // Check if any rule matches the cart
                return rules.some(rule => {
                    const targetIds = rule.targets.map(t => t.id);

                    if (rule.target_type === "CATEGORY") {
                        return catIds.some(id => targetIds.includes(id.toString()));
                    }
                    return false;
                });
            });


            if (dto?.coupon_id !== undefined && dto?.coupon_id !== null) {
                const couponCode: any = await couponService.getNewCouponByIdService(BigInt(dto.coupon_id));
                const couponCodeData = couponCode?.data;

                const targets = couponCodeData?.couponRule?.[0]?.targets || [];

                const isRuleBased = Array.isArray(targets) && targets.length > 0;
                const isMatchFound = targets.some(target => catIds.includes(target.id));

                const isUniversalCoupon = !isRuleBased;

                const isCouponApplicable = isUniversalCoupon || isMatchFound;

                if (!isCouponApplicable) {
                    return service_error(`This coupon is not applicable to your cart.`);
                }

                if ((+couponCodeData?.min_order_value) > (+allTotalAmountWithoutShipping)) {
                    return service_error(`This coupon requires a minimum order value of ₹${couponCodeData.min_order_value}.`);
                }

                if (couponCodeData?.for_first_order && userOrderCount > 0) {
                    return service_error("This coupon is only valid for your first order.");
                }

                couponType = couponCodeData?.type;
                couponAmount = +couponCodeData?.amount || 0;
                code = couponCodeData?.code;

                if (couponType === "parsentage") {
                    discountAmount = +((+allTotalAmountWithoutShipping * couponAmount) / 100).toFixed(2);
                    if (!couponCodeData?.cashback_to_wallet) {
                        withDiscount = +(+allTotalAmountWithoutShipping - discountAmount).toFixed(2);
                    }
                } else if (couponType === "fixed") {
                    discountAmount = couponAmount;
                    if (!couponCodeData?.cashback_to_wallet) {
                        withDiscount = +(+allTotalAmountWithoutShipping - discountAmount).toFixed(2);
                    }
                }

                if (withDiscount < 0) withDiscount = 0;
                if (withDiscount < 500 && withDiscount > 0) {
                    shippingTotal = 50
                }
            }

            return service_success({
                items: productList,
                coupons: applicableCoupons,
                productPriceTotal: Number(productPriceTotal.toFixed(2)),
                productDiscountAmountTotal: Number(productDiscountAmountTotal.toFixed(2)),
                shippingTotal,
                allTotalAmount: (withDiscount < 500 && withDiscount > 0) ? (+withDiscount) + (shippingTotal) : (+withDiscount),
                allTotalAmountWithoutShipping: +withDiscount,
                couponDiscount: discountAmount,
                promotional_discount: Math.max(+buyGetTotalPrice, 0),
                haveToDecductProductDiscountAmountTotal
            });
        } catch (error) {
            return service_error(error);
        }
    }

    async deleteCartByIdService(id: number) {
        try {
            let res = null;
            const cartData = await prisma.cart.findFirst({
                where: {
                    id
                },
                select: {
                    quantity: true,
                    product_id: true
                }
            });

            const productData = await prisma.product.findFirst({
                where: {
                    id: cartData?.product_id
                },
                select: {
                    manage_stock: true,
                    stock_quantity: true,
                }
            });



            if (productData?.manage_stock) {

                res = await prisma.cart.delete({
                    where: {
                        id
                    }
                });

                // let qty = productData?.stock_quantity ? productData?.stock_quantity : 0;

                // await prisma.product.update({
                //     where: {
                //         id: cartData?.product_id
                //     },
                //     data: {
                //         stock_quantity: +(qty + cartData?.quantity!)
                //     }
                // })
            } else {
                res = await prisma.cart.delete({
                    where: {
                        id
                    }
                });

            }
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async totalCartItemService(userId: number) {
        try {
            const quantities = await prisma.cart.findMany({
                where: {
                    customer_id: userId
                },
                select: {
                    quantity: true
                }
            });

            let totalQuantity = 0;
            for (let quantity of quantities) {
                totalQuantity += +(quantity?.quantity)
            }

            return service_success({ totalItems: totalQuantity });
        } catch (error) {
            return service_error(error);
        }
    }

    async cartHoldingManageService(payload: { userId: number, type: string, dateChange: any }) {
        // Get the current date
        // var currentDate = new Date();
        // var updatedDate = new Date("2024-04-24T05:57:46.120Z");
        // console.log("date: ", currentDate);

        // Add 10 minutes to the current date
        // var updatedDate = new Date(currentDate.getTime() + 10 * 60000); // 10 minutes in milliseconds

        // Calculate the difference in milliseconds
        // var differenceInMilliseconds = updatedDate.getTime() - currentDate.getTime();

        // Convert milliseconds to minutes
        // var differenceInMinutes = differenceInMilliseconds / 60000;

        // Format the updated date like the current date
        // var formattedUpdatedDate = updatedDate.toLocaleString();
        // var formattedUpdatedDate = updatedDate.toISOString();

        // Output the difference in minutes
        // console.log("Difference in minutes:", differenceInMinutes);
        // console.log("Formatted updated date:", formattedUpdatedDate);

        try {
            if (!payload?.userId || !payload?.type) {
                return service_error('please provide necessary informations');
            }

            let holdItems = [];
            let unavailableProductIds = [];
            let response = null;

            // only for updated cartholding api
            let currentCartholdingDate = new Date();
            let expireCatholdingDate = new Date();

            if (payload?.type === "hold") {
                // For updating the stock status of all the products available according to the product stock or products variation stock
                // const products = await prisma.product.findMany({
                //     select: {
                //         id: true,
                //         stock_quantity: true,
                //         stock_status_id: true,
                //         variations: {
                //             select: {
                //                 id: true,
                //                 stock_quantity: true
                //             }
                //         }
                //     }
                // });
                // for (const product of products) {
                //     const hasVariations = product.variations && product.variations.length > 0;

                //     let newStockStatusId: number;
                //     if (hasVariations) {
                //         const hasStock = product.variations.some(v => (v.stock_quantity > 0));
                //         newStockStatusId = hasStock ? 1 : 2;
                //         // console.log(`newStockStatusId:::`, newStockStatusId);

                //     } else {
                //         const stockQty = product.stock_quantity || 0;
                //         newStockStatusId = stockQty > 0 ? 1 : 2;
                //     }
                //     if (product.stock_status_id !== BigInt(newStockStatusId)) {
                //         await prisma.product.update({
                //             where: { id: product.id },
                //             data: { stock_status_id: newStockStatusId }
                //         });
                //     }
                // }
                ////////////////////[END]//////////////////////

                let createNew = false;
                // delete old data
                const cartItemData = await prisma.cartItemHolding.count({
                    where: {
                        user_id: payload?.userId
                    }
                });

                if (cartItemData) {
                    const prisma1 = prisma.$extends({
                        result: {
                            cartItemHolding: {
                                items: {
                                    needs: { items: true },
                                    compute(src) {
                                        return JSON.parse(src?.items);
                                    },
                                },
                            }
                        },
                    })


                    const cartItems = await prisma1.cartItemHolding.findFirst({
                        where: {
                            user_id: payload?.userId
                        },
                        select: {
                            items: true,
                            created_at: true,
                            expired_at: true
                        }
                    });

                    currentCartholdingDate = cartItems?.created_at ? cartItems?.created_at : new Date();
                    expireCatholdingDate = cartItems?.expired_at ? cartItems?.expired_at : new Date();

                    let updateRes = null;
                    await Promise.all(
                        cartItems?.items.map(async (item: any) => {
                            const itm = JSON.parse(item);

                            let proSwitch: any = {};

                            if (itm?.variation_id) {
                                let productVariationData = await prisma.productVariation.findFirst({
                                    where: {
                                        id: itm?.variation_id
                                    },
                                    select: {
                                        id: true,
                                        manage_stock: true,
                                        stock_quantity: true,
                                    }
                                });

                                proSwitch = productVariationData
                            } else {
                                const itemData = await prisma.product.findFirst({
                                    where: {
                                        id: +(itm?.product_id)
                                    },
                                    select: {
                                        id: true,
                                        manage_stock: true,
                                        stock_quantity: true
                                    }
                                });

                                proSwitch = itemData
                            }

                            // console.log('itemData:::::::::::>>>>>>>', proSwitch);



                            if (proSwitch && proSwitch?.manage_stock) {
                                // console.log('itm:: ', itm?.variation_id, proSwitch?.id)

                                if (itm?.variation_id) {
                                    updateRes = await prisma.productVariation.update({
                                        where: {
                                            id: proSwitch?.id,
                                        },
                                        data: {
                                            stock_quantity: proSwitch?.stock_quantity! + +(itm.quantity)
                                        }
                                    })

                                    // console.log('updateRes itm: ', updateRes)
                                } else {
                                    updateRes = await prisma.product.update({
                                        where: {
                                            id: proSwitch?.id,
                                        },
                                        data: {
                                            stock_quantity: proSwitch?.stock_quantity! + +(itm.quantity)
                                        }
                                    })
                                }

                            }
                            // console.log('pp.: ', JSON.parse(item))
                        }));

                    // console.log('updateRes: ', updateRes)

                    // if(updateRes){
                    const delOldData = await prisma.cartItemHolding.delete({
                        where: {
                            user_id: payload?.userId
                        }
                    })


                    // console.log("delHold: ", delOldData)

                    if (delOldData && delOldData?.id) {
                        createNew = true;
                    }
                    // }else {
                    // console.log("delHold:ddd ")

                    // return service_error("please try again!");
                    // }
                } else {
                    createNew = true;
                    // console.log('new:: ', createNew)
                }


                if (createNew) {

                    const res = await prisma.cart.findMany({
                        where: {
                            customer_id: payload?.userId
                        },
                        select: {
                            quantity: true,
                            product_id: true,
                            bundle_id: true,
                            variation_id: true,
                            customer_id: true
                        }
                    });


                    for (let item of res) {
                        let productSwitch: any = {};

                        if (item?.variation_id) {
                            console.log('var:: ', item);
                            let productVariationData = await prisma.productVariation.findFirst({
                                where: {
                                    id: item?.variation_id
                                },
                                select: {
                                    manage_stock: true,
                                    stock_quantity: true,
                                }
                            });

                            productSwitch = productVariationData
                        } else {
                            const productData = await prisma.product.findFirst({
                                where: {
                                    id: item?.product_id
                                },
                                select: {
                                    id: true,
                                    manage_stock: true,
                                    stock_quantity: true,

                                }
                            });

                            productSwitch = productData;
                        }

                        console.log('pV: ', productSwitch)

                        // console.log("p: ", productData);

                        if (productSwitch && productSwitch?.manage_stock) {
                            if (productSwitch?.stock_quantity != null && productSwitch?.stock_quantity > 0 && productSwitch?.stock_quantity >= item?.quantity) {

                                // if (item?.variation_id) {
                                //     const productVariationRes = await prisma.productVariation.update({
                                //         where: {
                                //             id: item?.variation_id
                                //         },
                                //         data: {
                                //             stock_quantity: +(productSwitch?.stock_quantity - item?.quantity)
                                //         }
                                //     });

                                // } else {
                                //     const productRes = await prisma.product.update({
                                //         where: {
                                //             id: item?.product_id
                                //         },
                                //         data: {
                                //             stock_quantity: +(productSwitch?.stock_quantity - item?.quantity)
                                //         }
                                //     });
                                // }
                                if (item?.variation_id) {
                                    const variation_stock_quantity = +(productSwitch?.stock_quantity - item?.quantity)
                                    const productVariationRes = await prisma.productVariation.update({
                                        where: {
                                            id: item?.variation_id
                                        },
                                        data: {
                                            stock_quantity: variation_stock_quantity,
                                            stock_status_id: variation_stock_quantity === 0 ? 2 : 1
                                        }
                                    });

                                } else {
                                    const product_stock_quantity = +(productSwitch?.stock_quantity - item?.quantity)
                                    const productRes = await prisma.product.update({
                                        where: {
                                            id: item?.product_id
                                        },
                                        data: {
                                            stock_quantity: product_stock_quantity,
                                            stock_status_id: product_stock_quantity === 0 ? 2 : 1
                                        }
                                    });
                                }

                                const updatedData = JSON.stringify(item, (_key, value) => {
                                    return typeof value === 'bigint' ? value = value.toString() : value
                                })
                                holdItems.push(updatedData);

                            } else {
                                // unavailableProductIds.push(item?.product_id);
                                unavailableProductIds.push(item?.product_id?.toString());

                                // console.log('false : ', item, productSwitch);
                            }
                        } else {
                            const updatedData = JSON.stringify(item, (_key, value) => {
                                return typeof value === 'bigint' ? value = value.toString() : value
                            })

                            holdItems.push(updatedData);
                        }
                        // else {
                        //     return service_error("Out of Stock!")
                        // }
                    }

                    if (holdItems.length) {
                        // Get the current date
                        var currentDate = new Date();

                        // Add 10 minutes to the current date
                        var updatedDate = new Date(currentDate.getTime() + 10 * 60000); // 10 minutes in milliseconds

                        // var formattedUpdatedDate = updatedDate.toLocaleString();
                        var formattedUpdatedDate = updatedDate.toISOString();



                        if (payload?.dateChange == true) {
                            const holdRes = await prisma.cartItemHolding.create({
                                data: {
                                    items: JSON.stringify(holdItems),
                                    unavailable_product_ids: JSON.stringify(unavailableProductIds),
                                    user_id: payload?.userId,
                                    created_at: currentDate,
                                    expired_at: updatedDate
                                }
                            });
                        }

                        if (payload?.dateChange == false) {
                            const holdRes = await prisma.cartItemHolding.create({
                                data: {
                                    items: JSON.stringify(holdItems),
                                    unavailable_product_ids: JSON.stringify(unavailableProductIds),
                                    user_id: payload?.userId,
                                    created_at: currentCartholdingDate,
                                    expired_at: expireCatholdingDate
                                }
                            });
                        }
                    }

                    response = {
                        type: payload?.type,
                        unavailable_product_ids: unavailableProductIds
                    }
                } else {
                    service_error("please try again!")
                }
            }

            if (payload?.type === "rollback") {
                const checkUser = await prisma.cartItemHolding.count({
                    where: {
                        user_id: payload?.userId
                    }
                });

                if (checkUser) {
                    const prisma1 = prisma.$extends({
                        result: {
                            cartItemHolding: {
                                items: {
                                    needs: { items: true },
                                    compute(src) {
                                        return JSON.parse(src?.items);
                                    },
                                },
                            }
                        },
                    })


                    const cartItems = await prisma1.cartItemHolding.findFirst({
                        where: {
                            user_id: payload?.userId
                        },
                        select: {
                            items: true,
                        }
                    });

                    // cartItems?.items.map(async (item: any) => {
                    for (const item of cartItems?.items) {
                        const itm = JSON.parse(item);

                        let proSwitch: any = {};

                        if (itm?.variation_id) {
                            let productVariationData = await prisma.productVariation.findFirst({
                                where: {
                                    id: itm?.variation_id
                                },
                                select: {
                                    id: true,
                                    manage_stock: true,
                                    stock_quantity: true,
                                }
                            });

                            proSwitch = productVariationData
                        } else {
                            const itemData = await prisma.product.findFirst({
                                where: {
                                    id: +(itm?.product_id)
                                },
                                select: {
                                    id: true,
                                    manage_stock: true,
                                    stock_quantity: true
                                }
                            });

                            proSwitch = itemData
                        }
                        // if (proSwitch && proSwitch?.manage_stock) {
                        //     if (itm?.variation_id) {
                        //         await prisma.productVariation.update({
                        //             where: {
                        //                 id: proSwitch?.id,
                        //             },
                        //             data: {
                        //                 stock_quantity: proSwitch?.stock_quantity! + +(itm.quantity)
                        //             }
                        //         })
                        //     } else {
                        //         await prisma.product.update({
                        //             where: {
                        //                 id: proSwitch?.id,
                        //             },
                        //             data: {
                        //                 stock_quantity: proSwitch?.stock_quantity! + +(itm.quantity)
                        //             }
                        //         })
                        //     }
                        // }

                        if (proSwitch && proSwitch?.manage_stock) {
                            if (itm?.variation_id) {
                                const variation_stock_quantity = proSwitch?.stock_quantity! + +(itm.quantity)
                                await prisma.productVariation.update({
                                    where: {
                                        id: proSwitch?.id,
                                    },
                                    data: {
                                        stock_quantity: proSwitch?.stock_quantity! + +(itm.quantity),
                                        stock_status_id: variation_stock_quantity > 0 ? 1 : 2
                                    }
                                })
                            } else {
                                const product_stock_quantity = proSwitch?.stock_quantity! + +(itm.quantity)
                                await prisma.product.update({
                                    where: {
                                        id: proSwitch?.id,
                                    },
                                    data: {
                                        stock_quantity: proSwitch?.stock_quantity! + +(itm.quantity),
                                        stock_status_id: product_stock_quantity > 0 ? 1 : 2
                                    }
                                })
                            }
                        }
                    };

                    await prisma.cartItemHolding.delete({
                        where: {
                            user_id: payload?.userId
                        }
                    })

                }

                response = {
                    type: payload?.type,
                    unavailable_product_ids: []
                }
            }
            // let totalQuantity = 0;
            // for (let quantity of quantities) {
            //     totalQuantity += +(quantity?.quantity)
            // }
            return service_success(response);
        } catch (error) {
            return service_error(error);
        }
    }


    async cartHoldingDetailsService(userId: number) {
        try {
            const res = await prisma.cartItemHolding.findFirst({
                where: {
                    user_id: userId
                },
                select: {
                    id: true,
                    created_at: true,
                    expired_at: true,
                    unavailable_product_ids: true,
                }
            })

            // console.log('res:: ', res);
            if (res) {


                const unavailableProductIds = JSON.parse(res?.unavailable_product_ids!);

                let products: any = [];
                for (let productId of unavailableProductIds!) {
                    let product = await prisma.product.findFirst({
                        where: {
                            id: productId
                        },
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                        }
                    });

                    products.push(product);
                }

                const currentDate = new Date();
                const expiredDate = res?.expired_at;
                // Calculate the difference in milliseconds
                var differenceInMilliseconds = 0;

                if (currentDate && expiredDate) {
                    differenceInMilliseconds = expiredDate.getTime() - currentDate.getTime();
                }

                // Convert milliseconds to seconds
                var differenceInSeconds = differenceInMilliseconds / 1000;

                const data = {
                    created_at: res?.created_at,
                    expired_at: res?.expired_at,
                    differenceInSeconds,
                    unavailable_products: products
                }

                return service_success(data);
            } else {
                return service_error('Holding is not available!')
            }

        } catch (error) {
            return service_error(error);
        }
    }
}

export default new CartService();