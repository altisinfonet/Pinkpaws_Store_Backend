import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import GiftCardService from "../services/gift_cart.service";
import { CreateGiftCardDto } from "../Dto/GiftCard/create-giftcart.dto";
import { PaginationDto } from "../Dto/GiftCard/pagination.dto";
import { UpdateGiftCardDto } from "../Dto/GiftCard/update-giftcard.dto";



class GiftCardController {

    async createGiftCard(req: Request, res: Response) {
        try {
            const dto = req?.body as CreateGiftCardDto;
            const serviceRes: any = await GiftCardService.createGiftCard(dto);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Giftcard Created Successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getGiftCards(req: Request, res: Response) {
        try {
            const dto = req?.body as PaginationDto;
            const serviceRes: any = await GiftCardService.GiftCards(dto);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Giftcards", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getOneGiftCard(req: Request, res: Response) {
        try {
            const card_id: string = req.params.id
            const serviceRes: any = await GiftCardService.GiftCard(BigInt(card_id));

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Giftcard", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateGiftCard(req: Request, res: Response) {
        try {
            const card_id: string = req.params.id
            const dto = req?.body as UpdateGiftCardDto;
            const serviceRes: any = await GiftCardService.updateGiftCard(BigInt(card_id), dto);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Giftcard updated Successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async deleteGiftCard(req: Request, res: Response) {
        try {
            const card_id: string = req.params.id
            const serviceRes: any = await GiftCardService.DelGiftCard(BigInt(card_id));

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Giftcard deleted succesfully.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async redeemGiftCard(req: Request, res: Response) {
        try {
            const code: string = req.params.code
            const userId: bigint = res?.locals?.userData?.id;
            const serviceRes: any = await GiftCardService.redeemGiftCard(userId, code);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Why did you reeddeeeeeem it!!!!!!!!!.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async sendGiftCard(req: Request, res: Response) {
        try {
            const { card_id, assignmentType, emails, phone_numbers, user_ids } = req?.body;

            // Validate required fields
            if (!card_id) {
                return __error("Card ID is required", res);
            }

            if (!assignmentType) {
                return __error("Assignment type is required", res);
            }

            // Prepare assignment data based on type
            let assignmentData: any = {};
            
            if (assignmentType === 'email') {
                if (!emails || !Array.isArray(emails) || emails.length === 0) {
                    return __error("Emails array is required for email assignment type", res);
                }
                assignmentData.emails = emails;
            } else if (assignmentType === 'phone') {
                if (!phone_numbers || !Array.isArray(phone_numbers) || phone_numbers.length === 0) {
                    return __error("Phone numbers array is required for phone assignment type", res);
                }
                assignmentData.phone_numbers = phone_numbers;
            } else if (assignmentType === 'user_id') {
                if (!user_ids || !Array.isArray(user_ids) || user_ids.length === 0) {
                    return __error("User IDs array is required for user_id assignment type", res);
                }
                assignmentData.user_ids = user_ids;
            } else {
                return __error("Invalid assignment type. Supported types: email, phone, user_id", res);
            }

            const serviceRes: any = await GiftCardService.sendGiftCard(BigInt(card_id), assignmentData, assignmentType);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Gift card sent successfully.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getGiftCardWalletBalance(req: Request, res: Response) {
        try {
            const userId: bigint = res?.locals?.userData?.id;
            const serviceRes: any = await GiftCardService.getGiftCardBalance(userId);

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Gift card wallet Balance", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async giftCardWalletTransactionDetails(req: Request, res: Response) {
        try {
            const userId: number = res?.locals?.userData?.id;

            const serviceRes: any = await GiftCardService.giftCardWalletTransactionDetailsService(
                req?.body,
                userId
            );

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === "bigint" ? (value = value.toString()) : value;
                });
                __success("GiftCard Wallet Transaction Details", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error, res);
        }
    }


    async giftCardWalletAllTransactionDetails(req: Request, res: Response) {
        try {
            const serviceRes: any =
                await GiftCardService.giftCardWalletAllTransactionDetailsService(req?.body);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === "bigint" ? (value = value.toString()) : value;
                });
                __success(
                    "All users giftcard wallet transaction details:",
                    JSON.parse(updatedData),
                    res,
                    false
                );
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error, res);
        }
    }

}

export default new GiftCardController;