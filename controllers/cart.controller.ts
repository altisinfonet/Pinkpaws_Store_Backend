import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import CartService from "../services/cart.service";
const { createCartService, createCartService2, getCartService, getCartItemsService, deleteCartByIdService, updateCartService, updateCartService2, totalCartItemService, cartHoldingManageService, cartHoldingDetailsService, getCartServiceOp } = CartService;
import { cartServiceResponse } from "../type/cart.type";
import { GetCartDto } from "../Dto/Cart/get-cart.dto";

class CartController {
    constructor() { }

    async createCart(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            // const serviceRes: cartServiceResponse = await createCartService({ ...req?.body, customer_id: userId });
            const serviceRes: cartServiceResponse = await createCartService2({ ...req?.body, customer_id: userId });

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })

                __success("Cart created successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateCart(req: Request, res: Response) {
        try {

            const userId: number = res?.locals?.userData?.id;
            // const serviceRes: cartServiceResponse = await updateCartService({ ...req?.body, userId });
            const serviceRes: cartServiceResponse = await updateCartService2({ ...req?.body, userId });
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res, 1, 400);
            }
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                });

                __success("Cart updated successfully", JSON.parse(updatedData), res, false);
            }

        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getCartItem(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const serviceRes: cartServiceResponse = await getCartService(userId);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Cart items", JSON.parse(updatedData), res, false);

            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }


    async getCartItemOp(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const serviceRes: cartServiceResponse = await getCartServiceOp(userId);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Cart items", JSON.parse(updatedData), res, false);

            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }


    async getCart(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const dto = req?.body as GetCartDto;

            const serviceRes: cartServiceResponse = await getCartItemsService(BigInt(userId), dto);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Cart items", JSON.parse(updatedData), res, false);

            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async deleteCartById(req: Request, res: Response) {
        try {
            const id: number = +(req?.params?.id);
            const serviceRes: cartServiceResponse = await deleteCartByIdService(id);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("cart item is deleted successfully", JSON.parse(updatedData), res, false);

            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error) {
            __error("something went to wrong", res);
        }
    }

    async totalCartItem(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const serviceRes: cartServiceResponse = await totalCartItemService(userId);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("total cart items", JSON.parse(updatedData), res, false);

            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error, res);
        }
    }

    async cartHoldingManage(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const serviceRes: cartServiceResponse = await cartHoldingManageService({ ...req?.body, userId, dateChange: true });
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                return __success("Mange Cart Holding", JSON.parse(updatedData), res, false);

            } else {
                return __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            return __error(error, res);
        }
    }


    async cartHoldingDetails(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;
            const serviceRes: cartServiceResponse = await cartHoldingDetailsService(userId);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Cart Holding Details", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error, res);
        }
    }

    async updateCartHolidingManage(req: Request, res: Response) {
        try {
            // cart_id: number,
            // quantity: number,
            // increase: boolean
            // userId
            // type: 'hold'

            const userId: number = res?.locals?.userData?.id;

            const serviceRes: cartServiceResponse = await updateCartService2({ ...req?.body, userId });
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            if (serviceRes?.success) {
                const serviceRes: cartServiceResponse = await cartHoldingManageService({ ...req?.body, type: 'hold', userId, dateChange: false });

                if (serviceRes?.error) {
                    return __error(serviceRes.error, res);
                }

                if (serviceRes?.success) {
                    const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                        return typeof value === 'bigint' ? value = value.toString() : value
                    })
                    __success("Mange Cart Holding", JSON.parse(updatedData), res, false);

                } else {
                    __error(serviceRes?.error, res);
                }
            } else {
                __error(serviceRes?.error, res);
            }

        } catch (error: any) {
            __error(error, res);
        }
    }
}

export default new CartController;