import { NextFunction, Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import UserService from "../services/user.service";
import cron from "node-cron";
import CartService from "../services/cart.service";
import Razorpay from "razorpay";
import { create } from 'xmlbuilder2';
const {
  createUserService,
  getUserByIdService,
  getWishListIdsService,
  getUserService,
  getTemplatesService,
  updateAddressService,
  getDeletedUsersService,
  deleteInactiveUsersService,
  deleteMultipleUserService,
  getWpJsonUsers,
  userRoleGetService,
  userDataMigrationService,
  updateUserService,
  deactivateUserService,
  deactivateUserByNumber,
  checkUserCredentialService,
  getUserShippingAddressesService,
  addUserShippingAddresseService,
  updateUserShippingAddresseService,
  deleteUserShippingAddresseService,
  addUserBillingAddresseService,
  updateUserBillingAddresseService,
  deleteUserBillingAddresseService,
  getUserBillingAddressesService,
  getUserDetailsService,
  getUserByCredentialService,
  setResetTokenService,
  resetPasswordService, getStatusService,
  getUserForDropDown,
  updatePassword, getRolesService,
  getUserOrderListService,
  createWishListService,
  getWishListService,
  deleteWishListService,
  getCurrentProfilePicture,
  createUserReviewService,
  getAppReviewService,
  createAppReviewService,
  updateUserReviewService,
  deleteUserReviewService,
  getUserReviewService,
  getUserReviewByIdService,
  updateUserReviewImageService,
  deleteUserReviewImageService,
  createOTPService,
  checkUserService,
  verifyOTP,
  verifyPhoneOTP,
  userFind,
  changeAccountDetailsService,
  updateProfilePictureService,
  createWalletTransactionService,
  getTotalWalletAmountService,
  allWalletTransactionDetailService,
  giftWalletAmountService,
  walletTransactionDetailService,
  getProductReviewsService,
  deleteMultipleReviewsService,
  getAllUserReviewService,
  updateReviewService,
  updateReviewPermissionService,
  getReviewPermissionService,
  updateMultipleReviewsStatusService,
  checkAdminCredentialService,
  getSearchHistoryService,
  checkGuestUserDetailsService,
  checkGuestCart, getAdminLogsService,
  transferGuestCartItemToLogedinUser,
  deleteGuestRelatedUserData,
  deleteGuestUserDataService,
  quickverifyService, getUserByCredentialsService,
  sendRequestService, getUsersCredentialsService,
  getRequestService, userTokenService,
  updateRequestService,
  updateAdminProfile,
  archiveOldWalletTransactions,
  getArchivedWalletDataService
} = UserService;

const { cartHoldingManageService } = CartService;

import { userResponseSchema, userServiceResponse } from "../type/user.type";
import jwt from "jsonwebtoken";
import cookie from "cookie";
import bcrypt from "bcrypt";
import BaseController from "./base.controller";
import { serviceResponse } from "../type/common.type";
import {
  CheckPassword,
  decryptData,
  file_delete,
  file_move,
  isPHPassHash,
  product_file_move,
  user_review_file_move,
} from "../_helpers/common.helper";
import {
  generateOTP,
  generateRandomUsername,
  generateUsername,
  getAdminSettingMeta,
  getUser,
  getUserInfo,
  updatedData,
} from "../util/common";
import { sendEmailToCustomer, testMailService } from "../services/mail.service";
import { _OTP_SMS_SEND } from "../services/SMS/service";
import { otpSendEmail } from "../services/emailSettingService";
import prisma from "../util/prisma_client";
import whatsappService from "../services/whatsapp.service";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { isValidImage } from "../config/nodemailer.config";
import { signToken, StringValue } from "../type/jwt.type";
import smsService from "../services/sms.service";
import admin_settingService from "../services/admin_setting.service";
const ExcelJS = require('exceljs');

class UserController extends BaseController {
  constructor() {
    super();
  }

  async userDataMigration(req: Request, res: Response) {
    try {
      let page = 1;
      let availableData = 1;
      while (availableData > 0) {
        const wpData: userServiceResponse = await getWpJsonUsers(page);
        availableData = wpData?.data?.length ? wpData.data.length : 0;
        if (wpData.success && wpData.data && wpData.data.length) {
          wpData.data.map(async (v: any, i) => {
            if (v && v.role) {
              const role_data: userServiceResponse = await userRoleGetService(
                v.role
              );
              if (
                role_data.success &&
                role_data.data &&
                role_data.data.length
              ) {
                const a: object[] = role_data.data; // Assuming role_data.data is an array of objects
                v.role = a[0];
              }
              await userDataMigrationService(v);
            }
          });
          page++;
        }
      }
      __success("Role created successfully", [], res, false);
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async createUser(req: Request, res: Response) {
    try {
      const serviceRes: userServiceResponse = await createUserService(
        req?.body
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Role created successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async updateUser(req: Request, res: Response) {
    try {
      const serviceRes: userServiceResponse = await updateUserService(
        req?.body
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error.msg, res, serviceRes.error.code);
      }
      __success(
        "Role updated successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  // async deactivateUser(req: Request, res: Response) {
  //     try {
  //         const userId: number = res?.locals?.userData?.id;

  //         const serviceRes: any = await deactivateUserService({ userId });

  //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
  //             return typeof value === 'bigint' ? value = value.toString() : value
  //         });

  //         if (serviceRes.error) {
  //             return __error(serviceRes.error.msg, res, serviceRes.error.code);
  //         }
  //         __success("Role updated successfully", JSON.parse(updatedData), res, false);
  //     } catch (error: any) {
  //         __error(error?.message, res);
  //     }
  // }

  // async deactivateUser(req: Request, res: Response) {
  //     try {
  //         const userId: number = req?.body?.user_id;
  //         const phone_number = req?.body?.phone_number;

  //         console.log("userID------>>>>>>>>>>", userId);

  //         if (!userId) {
  //             const serviceRes: any = await deactivateUserByNumber({ phone_number });
  //             if (serviceRes.error) {
  //                 return __error(serviceRes.error.msg, res, serviceRes.error.code);
  //             }
  //             const updatedData = JSON.parse(
  //                 JSON.stringify(serviceRes?.data, (_key, value) =>
  //                     typeof value === 'bigint' ? value.toString() : value
  //                 )
  //             );
  //             return __success("Your account is deleted successfully", updatedData, res, false);
  //         }

  //         const serviceRes: any = await deactivateUserService({ userId });
  //         if (serviceRes.error) {
  //             return __error(serviceRes.error.msg, res, serviceRes.error.code);
  //         }
  //         const updatedData = JSON.parse(
  //             JSON.stringify(serviceRes?.data, (_key, value) =>
  //                 typeof value === 'bigint' ? value.toString() : value
  //             )
  //         );

  //         return __success("Your account is deleted successfully", updatedData, res, false);
  //     } catch (error: any) {
  //         console.log('errrrrrrrrrrr: ', error);
  //         return __error("Internal server error", res);
  //     }
  // }

  async deactivateUser(req: Request, res: Response) {
    try {
      const decryptedData = decryptData(req?.body?.data);
      const { user_id, phone_number, OTP } = decryptedData;

      // const { user_id, phone_number, OTP } = req.body;

      if (!user_id) {
        if (!phone_number || !OTP) {
          return __error("Phone number and OTP are required", res);
        }
        const otpRes: userServiceResponse = await verifyPhoneOTP({
          phone_number,
          OTP,
        });
        if (otpRes.error) {
          return __error(otpRes.error, res);
        }
      }
      let serviceRes: any;
      if (user_id) {
        serviceRes = await deactivateUserService({ userId: user_id });
      } else {
        serviceRes = await deactivateUserByNumber({ phone_number });
      }

      if (serviceRes.error) {
        return __error(serviceRes.error.msg, res, serviceRes.error.code);
      }

      const updatedData = JSON.parse(
        JSON.stringify(serviceRes?.data, (_key, value) =>
          typeof value === "bigint" ? value.toString() : value
        )
      );
      return __success(
        "Your account has been deleted successfully",
        updatedData,
        res,
        false
      );
    } catch (error: any) {
      console.log("Error in deactivating user: ", error);
      return __error("Internal Server Error", res);
    }
  }

  async verifyDeactivationOTP(req: Request, res: Response, next: NextFunction) {
    if (!req?.body) {
      return __error("Body is required", res);
    }
    if (req.method === "OPTIONS") {
      return __error("BAD REQUEST", res);
    }
    try {
      // const { credential, OTP } = req?.body;
      const decryptedData = decryptData(req?.body?.data);
      const { credential, OTP } = decryptedData;
      const user: any = await checkUserCredentialService(credential);

      // console.log("user-->>", user);

      if (!user?.data?.id) {
        return __error("Invalid credentials", res);
      }
      console.log("OTP--->>>>>", OTP);

      const otpRes: userServiceResponse = await verifyOTP({ credential, OTP });

      if (otpRes.error) {
        return __error(otpRes.error, res);
      }
      __success("OTP varified successfully", null, res, false);
    } catch (error) {
      console.log("er:: ", error);
      return __error("Internal Server Error", res);
    }
  }

  async getUser(req: Request, res: Response) {
    try {
      const serviceRes: userResponseSchema = await getUserService(
        req?.body,
        res.locals.userData?.id
      );

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Get users successfully!", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async getUserDropDown(req: Request, res: Response) {
    try {
      const serviceRes: userResponseSchema = await getUserForDropDown(
        req?.body
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Get users successfully!", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async getUserById(req: Request, res: Response) {
    try {
      const id: number = +req?.params?.id;
      const serviceRes: userResponseSchema = await getUserByIdService(id);
      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("Role details", JSON.parse(updatedData), res, false);
    } catch (error) {
      __error("something went to wrong", res);
    }
  }

  // async deleteUser(req: Request, res: Response) {
  //     try {
  //         const serviceRes: userResponseSchema = await deleteMultipleUserService(req?.body);

  //         if (serviceRes?.error) {
  //             return __error(serviceRes?.error, res);
  //         }

  //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
  //             return typeof value === 'bigint' ? value = value.toString() : value
  //         })
  //         __success("User deleted successfully", JSON.parse(updatedData), res, false);
  //     } catch (error: any) {
  //         __error(error, res);
  //     }
  // }

  async deleteUser(req: Request, res: Response) {
    try {
      const serviceRes: userResponseSchema = await deleteMultipleUserService(
        req?.body
      );

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData: Record<string, any> = JSON.parse(
        JSON.stringify(serviceRes?.data, (_key, value) =>
          typeof value === "bigint" ? value.toString() : value
        )
      );
      const responseMessage =
        updatedData?.message ?? "User deleted successfully.";
      delete updatedData.message;

      return __success(responseMessage, updatedData, res, false);
    } catch (error: any) {
      console.error("Error in deleteUser:", error);
      return __error(error, res);
    }
  }

  async getdeletedUsers(req: Request, res: Response) {
    try {
      const search = req?.body?.search;
      const serviceRes: userResponseSchema = await getDeletedUsersService(
        search
      );

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData: Record<string, any> = JSON.parse(
        JSON.stringify(serviceRes?.data, (_key, value) =>
          typeof value === "bigint" ? value.toString() : value
        )
      );

      return __success("", updatedData, res, false);
    } catch (error: any) {
      return __error(error, res);
    }
  }
  async deleteInactiveUsers(req: Request, res: Response) {
    try {
      const batch = req?.body?.limit || 500;
      const serviceRes: any = await deleteInactiveUsersService(batch);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData: Record<string, any> = JSON.parse(
        JSON.stringify(serviceRes?.data, (_key, value) =>
          typeof value === "bigint" ? value.toString() : value
        )
      );

      return __success("Users deelted successfully", updatedData, res, false);
    } catch (error: any) {
      return __error(error, res);
    }
  }

  async getTemplates(req: Request, res: Response) {
    try {
      const serviceRes: any = await getTemplatesService();

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("All sms template:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async updateAddress(req: Request, res: Response) {
    try {
      // const userService = new UserService(); // ✅ instantiate class
      const serviceRes: any = await UserService.updateAddressService();
      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("All address updated:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async addUserShippingAddresse(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const userData = res?.locals?.userData;
      const serviceRes: userServiceResponse =
        await addUserShippingAddresseService({
          ...req?.body,
          user_id: userId,
          user_data: userData,
        });

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Shipping address is created successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async updateUserShippingAddresse(req: Request, res: Response) {
    try {
      const serviceRes: userServiceResponse =
        await updateUserShippingAddresseService(req?.body);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Shipping address is updated successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async deleteUserShippingAddresse(req: Request, res: Response) {
    try {
      const serviceRes: userServiceResponse =
        await deleteUserShippingAddresseService(req?.body);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Shipping address is deleted successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async getUserShippingAddresses(req: Request, res: Response) {
    try {
      // const userId: number = +(req?.params?.id);
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: userResponseSchema =
        await getUserShippingAddressesService(userId);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success(
        "User shipping addresses successfully!",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async getUserAddress(req: Request, res: Response) {
    try {
      const userId: number = req?.body?.user_id;
      const serviceRes: any =
        await getUserShippingAddressesService(userId);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success(
        "User shipping addresses successfully!",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async addUserBillingAddresse(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: userServiceResponse =
        await addUserBillingAddresseService({ ...req?.body, user_id: userId });

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Billing address is created successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async updateUserBillingAddresse(req: Request, res: Response) {
    try {
      const serviceRes: userServiceResponse =
        await updateUserBillingAddresseService(req?.body);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Billing address is updated successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async deleteUserBillingAddresse(req: Request, res: Response) {
    try {
      const serviceRes: userServiceResponse =
        await deleteUserBillingAddresseService(req?.body);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Billing address is deleted successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async getUserBillingAddresses(req: Request, res: Response) {
    try {
      // const userId: number = +(req?.params?.id);
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: userResponseSchema =
        await getUserBillingAddressesService(userId);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success(
        "User billing addresses successfully!",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async setToken(req: Request, res: Response) {
    try {
      const userData = res.locals.userData;
      // Generating the Access Token
      // const accessToken = jwt.sign(
      //     {
      //         id: userData.data?.id.toString(),
      //         email: userData.data?.email,
      //         phone_no: userData.data?.phone_no,
      //         username: userData.data?.username,
      //         role: userData?.data?.role?.label
      //     },
      //     process.env.JWT_SECRET!,
      //     {
      //         expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
      //     }
      // );

      const accessToken = signToken(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        `${process.env.ACCESS_TOKEN_EXPIRATION_TIME}` as StringValue
      );

      // Generating the Refresh Token
      const refreshToken = jwt.sign(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        process.env.REFRESH_JWT_SECRET!
      );

      const finalToken = `${accessToken} ${refreshToken}`;

      //current date
      var currentDate = new Date();

      // Get the current month and year
      let currentMonth = currentDate.getMonth();
      let currentYear = currentDate.getFullYear();

      // Calculate the new month and year
      let newMonth = currentMonth + 1;
      let newYear = currentYear;

      if (newMonth > 11) {
        // Month index is 0-based, so 11 is December
        newMonth = 0; // January of the next year
        newYear++;
      }

      // after one month's date
      let expire_date = new Date(currentDate);
      expire_date.setFullYear(newYear, newMonth);

      let differenceInMilliseconds =
        expire_date.getTime() - currentDate.getTime();

      // Convert milliseconds to seconds
      var differenceInSeconds = differenceInMilliseconds / 1000;

      // id: userData.data?.id.toString(),
      // let userTokenCount = await prisma.userToken.count({
      //     where: {
      //         user_id: userData?.data?.id,
      //         token: req?.cookies?.token
      //     }
      // })

      // if (userTokenCount) {
      //     let updateUserToken = await prisma.userToken.updateMany({
      //         where: {
      //             user_id: userData?.data?.id,
      //             token: req?.cookies?.token
      //         },
      //         data: {
      //             token: finalToken,
      //             ex_date: expire_date
      //         }
      //     })

      //     res.set(
      //         "Set-Cookie",
      //         cookie.serialize("token", finalToken, {
      //             httpOnly: true,
      //             secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
      //             // secure: true,
      //             sameSite: "strict",
      //             // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
      //             maxAge: parseInt(`${differenceInSeconds}`, 10),
      //             path: "/", //cookie valid for whole site
      //             domain: process.env.COOKIE_DOMAIN
      //         })
      //     );
      // } else {
      let addUserToken = await prisma.userToken.create({
        data: {
          user_id: userData.data?.id,
          token: finalToken,
          ex_date: expire_date,
        },
      });

      res.set(
        "Set-Cookie",
        cookie.serialize("token", finalToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
          // secure: true,
          sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
          // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
          maxAge: parseInt(`${differenceInSeconds}`, 10),
          path: "/", //cookie valid for whole site
          domain: process.env.COOKIE_DOMAIN,
        })
      );
      // }

      const updatedData = JSON.stringify(userData, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("Login successful", JSON.parse(updatedData)?.data, res, false);
    } catch (error) {
      console.log(error);
      __error("Internal Server Error", res);
    }
  }

  async setNewToken(req: Request, res: Response) {
    try {
      const userData = res.locals.userData;
      console.log("userData+++++++", userData);

      // Generating the Access Token
      //   const accessToken = jwt.sign(
      //     {
      //       id: userData.data?.id.toString(),
      //       email: userData.data?.email,
      //       phone_no: userData.data?.phone_no,
      //       username: userData.data?.username,
      //       role: userData?.data?.role?.label,
      //     },
      //     process.env.JWT_SECRET!,
      //     {
      //       expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
      //     }
      //   );

      const accessToken = signToken(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        `${process.env.ACCESS_TOKEN_EXPIRATION_TIME}` as StringValue
      );

      // Generating the Refresh Token
      const refreshToken = jwt.sign(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        process.env.REFRESH_JWT_SECRET!
      );

      const finalToken = `${accessToken} ${refreshToken}`;

      //current date
      var currentDate = new Date();

      // Get the current month and year
      let currentMonth = currentDate.getMonth();
      let currentYear = currentDate.getFullYear();

      // Calculate the new month and year
      let newMonth = currentMonth + 1;
      let newYear = currentYear;

      if (newMonth > 11) {
        // Month index is 0-based, so 11 is December
        newMonth = 0; // January of the next year
        newYear++;
      }

      let expire_date = new Date(currentDate);
      expire_date.setFullYear(newYear, newMonth);

      let differenceInMilliseconds =
        expire_date.getTime() - currentDate.getTime();

      var differenceInSeconds = differenceInMilliseconds / 1000;

      let addUserToken = await prisma.userToken.create({
        data: {
          user_id: userData.data?.id,
          token: finalToken,
          ex_date: expire_date,
        },
      });

      res.set(
        "Set-Cookie",
        cookie.serialize("token", finalToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
          // secure: true,
          sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
          // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
          maxAge: parseInt(`${differenceInSeconds}`, 10),
          path: "/", //cookie valid for whole site
          domain: process.env.COOKIE_DOMAIN,
        })
      );
      // }

      const updatedData = JSON.stringify(userData, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      const parsedData = JSON.parse(updatedData);
      // console.log("parsedData+++++++", parsedData);
      const responseData = {
        ...parsedData.data,
        success: parsedData.success,
        isLogin: parsedData.isLogin,
      };
      __success("Login successful", responseData, res, false);
    } catch (error) {
      console.log(error);
      __error("Internal Server Error", res);
    }
  }

  async setToken2(req: Request, res: Response) {
    try {
      const userData = res.locals.userData;
      const { visitor_id, ...newUserData } = userData?.data;
      res.locals.userData = newUserData;
      // Generating the Access Token
      //   const accessToken = jwt.sign(
      //     {
      //       id: userData.data?.id.toString(),
      //       email: userData.data?.email,
      //       phone_no: userData.data?.phone_no,
      //       username: userData.data?.username,
      //       role: userData?.data?.role?.label,
      //     },
      //     process.env.JWT_SECRET!,
      //     {
      //       expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
      //     }
      //   );

      const accessToken = signToken(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        `${process.env.ACCESS_TOKEN_EXPIRATION_TIME}` as StringValue
      );

      // Generating the Refresh Token
      const refreshToken = jwt.sign(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        process.env.REFRESH_JWT_SECRET!
      );

      const finalToken = `${accessToken} ${refreshToken}`;

      //current date
      var currentDate = new Date();

      // Get the current month and year
      let currentMonth = currentDate.getMonth();
      let currentYear = currentDate.getFullYear();

      // Calculate the new month and year
      let newMonth = currentMonth + 1;
      let newYear = currentYear;

      if (newMonth > 11) {
        // Month index is 0-based, so 11 is December
        newMonth = 0; // January of the next year
        newYear++;
      }

      // after one month's date
      let expire_date = new Date(currentDate);
      expire_date.setFullYear(newYear, newMonth);

      let differenceInMilliseconds =
        expire_date.getTime() - currentDate.getTime();

      // Convert milliseconds to seconds
      var differenceInSeconds = differenceInMilliseconds / 1000;

      // id: userData.data?.id.toString(),
      let userTokenCount = await prisma.userToken.count({
        where: {
          user_id: userData?.data?.id,
          token: req?.cookies?.token,
        },
      });

      if (userTokenCount) {
        let updateUserToken = await prisma.userToken.updateMany({
          where: {
            user_id: userData?.data?.id,
            token: req?.cookies?.token,
          },
          data: {
            token: finalToken,
            visitor_id: visitor_id,
            ex_date: expire_date,
          },
        });

        res.set(
          "Set-Cookie",
          cookie.serialize("token", finalToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
            // secure: true,
            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
            // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
            maxAge: parseInt(`${differenceInSeconds}`, 10),
            path: "/", //cookie valid for whole site
            domain: process.env.COOKIE_DOMAIN,
          })
        );
      } else {
        let addUserToken = await prisma.userToken.create({
          data: {
            user_id: userData.data?.id,
            token: finalToken,
            visitor_id: visitor_id,
            ex_date: expire_date,
          },
        });

        res.set(
          "Set-Cookie",
          cookie.serialize("token", finalToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
            // secure: true,
            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
            // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
            maxAge: parseInt(`${differenceInSeconds}`, 10),
            path: "/", //cookie valid for whole site
            domain: process.env.COOKIE_DOMAIN,
          })
        );
      }

      const updatedData = JSON.stringify(userData, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      return __success(
        "Login successfully",
        JSON.parse(updatedData)?.data,
        res,
        false
      );
    } catch (error) {
      console.log(error);
      return __error("Internal Server Error", res);
    }
  }

  async setTokenForAdmin(req: Request, res: Response) {
    try {
      res.cookie("token", "", {
        domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // Only secure in production
        sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none", // For cross-subdomain compatibility
        expires: new Date(0), // Expire immediately
      });

      const userData = res.locals.userData;

      // Generating the Access Token
      //   const accessToken = jwt.sign(
      //     {
      //       id: userData.data?.id.toString(),
      //       email: userData.data?.email,
      //       phone_no: userData.data?.phone_no,
      //       username: userData.data?.username,
      //       role: userData?.data?.role?.label,
      //     },
      //     process.env.JWT_SECRET!,
      //     {
      //       expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN,
      //     }
      //   );

      const accessToken = signToken(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        `${process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN}` as StringValue
      );

      // Generating the Refresh Token
      const refreshToken = jwt.sign(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        process.env.REFRESH_JWT_SECRET!
      );

      const finalToken = `${accessToken} ${refreshToken}`;

      //current date
      var currentDate = new Date();

      // Get the current month and year
      let currentMonth = currentDate.getMonth();
      let currentYear = currentDate.getFullYear();

      // Calculate the new month and year
      let newMonth = currentMonth + 1;
      let newYear = currentYear;

      if (newMonth > 11) {
        // Month index is 0-based, so 11 is December
        newMonth = 0; // January of the next year
        newYear++;
      }

      // after one month's date
      let expire_date = new Date(currentDate);
      expire_date.setFullYear(newYear, newMonth);

      let differenceInMilliseconds =
        expire_date.getTime() - currentDate.getTime();

      // Convert milliseconds to seconds
      var differenceInSeconds = differenceInMilliseconds / 1000;

      // id: userData.data?.id.toString(),
      let userTokenCount = await prisma.userToken.count({
        where: {
          user_id: userData?.data?.id,
          token: req?.cookies?.token,
        },
      });

      if (userTokenCount) {
        let updateUserToken = await prisma.userToken.updateMany({
          where: {
            user_id: userData?.data?.id,
            token: req?.cookies?.token,
          },
          data: {
            token: finalToken,
            ex_date: expire_date,
          },
        });

        res.set(
          "Set-Cookie",
          cookie.serialize("token", finalToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
            // secure: true,
            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
            // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
            maxAge: parseInt(`${differenceInSeconds}`, 10),
            path: "/", //cookie valid for whole site
            domain: process.env.COOKIE_DOMAIN,
          })
        );
      } else {
        let addUserToken = await prisma.userToken.create({
          data: {
            user_id: userData.data?.id,
            token: finalToken,
            ex_date: expire_date,
          },
        });

        res.set(
          "Set-Cookie",
          cookie.serialize("token", finalToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
            // secure: true,
            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
            // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
            maxAge: parseInt(`${differenceInSeconds}`, 10),
            path: "/", //cookie valid for whole site
            domain: process.env.COOKIE_DOMAIN,
          })
        );
      }

      const updatedData = JSON.stringify(userData, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      return __success(
        "Login successfully",
        JSON.parse(updatedData)?.data,
        res,
        false
      );
    } catch (error) {
      console.log(error);
      return __error("Internal Server Error", res);
    }
  }

  async setTokenForAdmin2(req: Request, res: Response) {
    try {
      const userData = res.locals.userData;
      const { visitor_id, ...newUserData } = userData?.data;
      res.locals.userData = newUserData;

      // Generating the Access Token
      //   const accessToken = jwt.sign(
      //     {
      //       id: userData.data?.id.toString(),
      //       email: userData.data?.email,
      //       phone_no: userData.data?.phone_no,
      //       username: userData.data?.username,
      //       role: userData?.data?.role?.label,
      //     },
      //     process.env.JWT_SECRET!,
      //     {
      //       expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN,
      //     }
      //   );

      const accessToken = signToken(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        `${process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN}` as StringValue
      );

      // Generating the Refresh Token
      const refreshToken = jwt.sign(
        {
          id: userData.data?.id.toString(),
          email: userData.data?.email,
          phone_no: userData.data?.phone_no,
          username: userData.data?.username,
          role: userData?.data?.role?.label,
        },
        process.env.REFRESH_JWT_SECRET!
      );

      const finalToken = `${accessToken} ${refreshToken}`;

      //current date
      var currentDate = new Date();

      // Get the current month and year
      let currentMonth = currentDate.getMonth();
      let currentYear = currentDate.getFullYear();

      // Calculate the new month and year
      let newMonth = currentMonth + 1;
      let newYear = currentYear;

      if (newMonth > 11) {
        // Month index is 0-based, so 11 is December
        newMonth = 0; // January of the next year
        newYear++;
      }

      // after one month's date
      let expire_date = new Date(currentDate);
      expire_date.setFullYear(newYear, newMonth);

      let differenceInMilliseconds =
        expire_date.getTime() - currentDate.getTime();

      // Convert milliseconds to seconds
      var differenceInSeconds = differenceInMilliseconds / 1000;

      // id: userData.data?.id.toString(),
      let userTokenCount = await prisma.userToken.count({
        where: {
          user_id: userData?.data?.id,
          token: req?.cookies?.token,
        },
      });

      if (userTokenCount) {
        let updateUserToken = await prisma.userToken.updateMany({
          where: {
            user_id: userData?.data?.id,
            token: req?.cookies?.token,
          },
          data: {
            token: finalToken,
            visitor_id: visitor_id,
            ex_date: expire_date,
          },
        });

        res.set(
          "Set-Cookie",
          cookie.serialize("token", finalToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
            // secure: true,
            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
            // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
            maxAge: parseInt(`${differenceInSeconds}`, 10),
            path: "/", //cookie valid for whole site
            domain: process.env.COOKIE_DOMAIN,
          })
        );
      } else {
        let addUserToken = await prisma.userToken.create({
          data: {
            user_id: userData.data?.id,
            token: finalToken,
            visitor_id: visitor_id,
            ex_date: expire_date,
          },
        });

        res.set(
          "Set-Cookie",
          cookie.serialize("token", finalToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
            // secure: true,
            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
            // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
            maxAge: parseInt(`${differenceInSeconds}`, 10),
            path: "/", //cookie valid for whole site
            domain: process.env.COOKIE_DOMAIN,
          })
        );
      }

      const updatedData = JSON.stringify(userData, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success(
        "Login successfully",
        JSON.parse(updatedData)?.data,
        res,
        false
      );
    } catch (error) {
      console.log(error);
      __error("Internal Server Error", res);
    }
  }

  // Email & Phone With Password Login
  async singInv1(req: Request, res: Response, next: NextFunction) {
    try {
      const { credential, password, guest_id } = req?.body;

      /* Check if there is any user exists in database */
      const user: any = await checkUserCredentialService(credential);

      // if (!user?.data?.id) {
      //     __error("Invalid credentials", res);
      // }

      if (user && user?.data && user?.data?.id) {
        let matchPassword = false;

        const isPHPassHashd = await isPHPassHash(`${user?.data?.password}`);

        if (isPHPassHashd) {
          matchPassword = CheckPassword(password, user?.data?.password);
        } else {
          matchPassword = await bcrypt.compare(password, user?.data?.password);
        }

        // const matchPassword = await bcrypt.compare(password, user?.data?.password);

        if (matchPassword) {
          // transfer guest cart item to logged in user
          if (guest_id != null && guest_id != undefined && guest_id != "") {
            let checkGuestUser: any = await checkGuestUserDetailsService(
              +guest_id
            );
            if (
              checkGuestUser?.success &&
              checkGuestUser?.data &&
              checkGuestUser.data?.count
            ) {
              const serviceRes: any = await cartHoldingManageService({
                type: "rollback",
                userId: +guest_id,
                dateChange: true,
              });
              if (serviceRes?.success) {
                let checkCart: any = await checkGuestCart(+guest_id);
                if (
                  checkCart?.success &&
                  checkCart?.data &&
                  checkCart?.data?.count
                ) {
                  let transferGuestCartItemToLogedinUserData =
                    await transferGuestCartItemToLogedinUser(
                      user?.data?.id,
                      +guest_id
                    );

                  if (transferGuestCartItemToLogedinUserData?.success) {
                    let deleteGuestUserData = await deleteGuestRelatedUserData(
                      +guest_id
                    );
                    if (deleteGuestUserData?.success) {
                      let deleteGuestUser = await deleteGuestUserDataService(
                        +guest_id
                      );
                    }
                  }
                }
              }
            }
          }

          // else {
          //     let checkGuestUser: any = await checkGuestUserDetailsService(+1796);
          //     console.log('checkGuestUserv', checkGuestUser);

          //     if (checkGuestUser?.success && checkGuestUser?.data && checkGuestUser.data?.count) {
          //         let checkCart: any = await checkGuestCart(+1796);
          //         if (checkCart?.success && checkCart?.data && checkCart?.data?.count) {
          //             console.log('ccccccccccccccccccccccccoooooooooooart', checkCart?.data)
          //             let transferGuestCartItemToLogedinUserData = await transferGuestCartItemToLogedinUser(user?.data?.id, +1796);

          //             if (transferGuestCartItemToLogedinUserData?.success) {
          //                 let deleteGuestUserData = await deleteGuestRelatedUserData(+1796);
          //                 if(deleteGuestUserData?.success) {
          //                     let deleteGuestUser = await deleteGuestUserDataService(+1796)
          //                 }
          //                 console.log('crrrrrrrrrrrrrrrrrrrrrrrrrrrrrr', checkCart?.data)
          //             }
          //         }
          //     }
          // }

          res.locals.userData = user;

          next();
        } else {
          // bcrypt.hash('12345678', 10, function(err, hash) {
          //     // Store hash in your password DB.
          // });
          __error("Invalid credentials", res);
        }
      } else {
        __error("Invalid credentials", res);
      }
    } catch (error) {
      console.log("er:: ", error);
      __error("Internal Server Error", res);
    }
  }

  async singInv12(req: Request, res: Response, next: NextFunction) {
    try {
      const { credential, password, guest_id } = req?.body;
      let visitor_id = req?.headers["x-fingerprint"];

      if (visitor_id == "" || visitor_id == null || visitor_id == undefined) {
        return __error("Invalid credentials", res);
      }

      /* Check if there is any user exists in database */
      const user: any = await checkUserCredentialService(credential);

      // if (!user?.data?.id) {
      //     __error("Invalid credentials", res);
      // }

      if (user && user?.data && user?.data?.id) {
        let matchPassword = false;
        const isPHPassHashd = await isPHPassHash(`${user?.data?.password}`);

        if (isPHPassHashd) {
          matchPassword = CheckPassword(password, user?.data?.password);
        } else {
          matchPassword = await bcrypt.compare(password, user?.data?.password);
        }

        // const matchPassword = await bcrypt.compare(password, user?.data?.password);
        if (matchPassword) {
          // transfer guest cart item to logged in user
          if (guest_id != null && guest_id != undefined && guest_id != "") {
            let checkGuestUser: any = await checkGuestUserDetailsService(
              +guest_id
            );
            if (
              checkGuestUser?.success &&
              checkGuestUser?.data &&
              checkGuestUser.data?.count
            ) {
              const serviceRes: any = await cartHoldingManageService({
                type: "rollback",
                userId: +guest_id,
                dateChange: true,
              });
              if (serviceRes?.success) {
                let checkCart: any = await checkGuestCart(+guest_id);
                if (
                  checkCart?.success &&
                  checkCart?.data &&
                  checkCart?.data?.count
                ) {
                  let transferGuestCartItemToLogedinUserData =
                    await transferGuestCartItemToLogedinUser(
                      user?.data?.id,
                      +guest_id
                    );

                  if (transferGuestCartItemToLogedinUserData?.success) {
                    let deleteGuestUserData = await deleteGuestRelatedUserData(
                      +guest_id
                    );
                    if (deleteGuestUserData?.success) {
                      let deleteGuestUser = await deleteGuestUserDataService(
                        +guest_id
                      );
                    }
                  }
                }
              }
            }
          }

          // else {
          //     let checkGuestUser: any = await checkGuestUserDetailsService(+1796);
          //     console.log('checkGuestUserv', checkGuestUser);

          //     if (checkGuestUser?.success && checkGuestUser?.data && checkGuestUser.data?.count) {
          //         let checkCart: any = await checkGuestCart(+1796);
          //         if (checkCart?.success && checkCart?.data && checkCart?.data?.count) {
          //             console.log('ccccccccccccccccccccccccoooooooooooart', checkCart?.data)
          //             let transferGuestCartItemToLogedinUserData = await transferGuestCartItemToLogedinUser(user?.data?.id, +1796);

          //             if (transferGuestCartItemToLogedinUserData?.success) {
          //                 let deleteGuestUserData = await deleteGuestRelatedUserData(+1796);
          //                 if(deleteGuestUserData?.success) {
          //                     let deleteGuestUser = await deleteGuestUserDataService(+1796)
          //                 }
          //                 console.log('crrrrrrrrrrrrrrrrrrrrrrrrrrrrrr', checkCart?.data)
          //             }
          //         }
          //     }
          // }

          user.data.visitor_id = visitor_id;
          res.locals.userData = user;

          next();
        } else {
          // bcrypt.hash('12345678', 10, function(err, hash) {
          //     // Store hash in your password DB.
          // });
          return __error("Invalid credentials", res);
        }
      } else {
        return __error("Invalid credentials", res);
      }
    } catch (error) {
      console.log("er:: ", error);
      return __error("Internal Server Error", res);
    }
  }

  // Email & Phone With OTP Login
  async singInv2(req: Request, res: Response, next: NextFunction) {
    if (!req?.body) {
      return __error("Body is required", res);
    }
    if (req.method === "OPTIONS") {
      return __error("BAD REQUEST", res);
    }
    try {
      const decryptedData = decryptData(req?.body?.data);
      const { credential, OTP, guest_id } = decryptedData;
      // const { credential, OTP, guest_id } = req?.body;

      /* Check if there is any user exists in database */
      const user: any = await checkUserCredentialService(credential);

      // console.log("user:::::::::", user.data.role.label);

      // const isAdmin = user?.data?.role?.id

      if (!user?.data?.id) {
        return __error("Invalid credentials", res);
      }

      // Match OTP Here
      const otpRes: userServiceResponse = await verifyOTP({ credential, OTP });

      if (otpRes.error) {
        return __error(otpRes.error, res);
      }

      if (otpRes.success) {
        // transfer guest cart item to logged in user
        if (guest_id != null && guest_id != undefined && guest_id != "") {
          let checkGuestUser: any = await checkGuestUserDetailsService(
            +guest_id
          );
          if (
            checkGuestUser?.success &&
            checkGuestUser?.data &&
            checkGuestUser.data?.count
          ) {
            const serviceRes: any = await cartHoldingManageService({
              type: "rollback",
              userId: +guest_id,
              dateChange: true,
            });
            if (serviceRes?.success) {
              let checkCart: any = await checkGuestCart(+guest_id);
              if (
                checkCart?.success &&
                checkCart?.data &&
                checkCart?.data?.count
              ) {
                let transferGuestCartItemToLogedinUserData =
                  await transferGuestCartItemToLogedinUser(
                    user?.data?.id,
                    +guest_id
                  );

                if (transferGuestCartItemToLogedinUserData?.success) {
                  let deleteGuestUserData = await deleteGuestRelatedUserData(
                    +guest_id
                  );
                  if (deleteGuestUserData?.success) {
                    let deleteGuestUser = await deleteGuestUserDataService(
                      +guest_id
                    );
                  }
                }
              }
            }
          }
        }

        res.locals.userData = user;
        next();
      } else {
        return __error("Invalid credentials", res);
      }
    } catch (error) {
      console.log("er:: ", error);
      return __error("Internal Server Error", res);
    }
  }

  async singInv22(req: Request, res: Response, next: NextFunction) {
    if (!req?.body) {
      return __error("Body is required", res);
    }
    if (req.method === "OPTIONS") {
      return __error("BAD REQUEST", res);
    }
    try {
      const { credential, OTP, guest_id, visitor_id } = req?.body;

      if (visitor_id == "" || visitor_id == null || visitor_id == undefined) {
        return __error("Invalid credentials", res);
      }

      /* Check if there is any user exists in database */
      const user: any = await checkUserCredentialService(credential);

      if (!user?.data?.id) {
        return __error("Invalid credentials", res);
      }

      // Match OTP Here
      const otpRes: userServiceResponse = await verifyOTP({ credential, OTP });

      if (otpRes.error) {
        return __error(otpRes.error, res);
      }

      if (otpRes.success) {
        // transfer guest cart item to logged in user
        if (guest_id != null && guest_id != undefined && guest_id != "") {
          let checkGuestUser: any = await checkGuestUserDetailsService(
            +guest_id
          );
          if (
            checkGuestUser?.success &&
            checkGuestUser?.data &&
            checkGuestUser.data?.count
          ) {
            const serviceRes: any = await cartHoldingManageService({
              type: "rollback",
              userId: +guest_id,
              dateChange: true,
            });
            if (serviceRes?.success) {
              let checkCart: any = await checkGuestCart(+guest_id);
              if (
                checkCart?.success &&
                checkCart?.data &&
                checkCart?.data?.count
              ) {
                let transferGuestCartItemToLogedinUserData =
                  await transferGuestCartItemToLogedinUser(
                    user?.data?.id,
                    +guest_id
                  );

                if (transferGuestCartItemToLogedinUserData?.success) {
                  let deleteGuestUserData = await deleteGuestRelatedUserData(
                    +guest_id
                  );
                  if (deleteGuestUserData?.success) {
                    let deleteGuestUser = await deleteGuestUserDataService(
                      +guest_id
                    );
                  }
                }
              }
            }
          }
        }

        user.data.visitor_id = visitor_id;
        res.locals.userData = user;
        next();
      } else {
        return __error("Invalid credentials", res);
      }
    } catch (error) {
      console.log("er:: ", error);
      return __error("Internal Server Error", res);
    }
  }

  // Phone & Email signup with password
  async singUpv1(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        credential,
        password,
        first_name,
        last_name,
        common_credential,
        type,
        guest_id,
      } = req?.body;

      const payload: any = {
        username: generateRandomUsername({ f: first_name, l: last_name }),
        first_name,
        last_name,
        phone_no:
          type == "p" ? credential : type == "e" ? common_credential : "",
        password,
        email: type == "e" ? credential : type == "p" ? common_credential : "",
      };
      const role_data: userServiceResponse = await userRoleGetService(
        "customer"
      );
      if (role_data.success && role_data.data && role_data.data.length) {
        const a: object[] = role_data.data; // Assuming role_data.data is an array of objects
        payload["role"] = a[0];
      }
      // const resP: userServiceResponse = await createUserService(payload);
      const resP: any = await createUserService(payload);
      if (resP.success) {
        console.log("resP", resP);
        // transfer guest cart item to logged in user
        if (guest_id != null && guest_id != undefined && guest_id != "") {
          let checkGuestUser: any = await checkGuestUserDetailsService(
            +guest_id
          );
          if (
            checkGuestUser?.success &&
            checkGuestUser?.data &&
            checkGuestUser.data?.count
          ) {
            const serviceRes: any = await cartHoldingManageService({
              type: "rollback",
              userId: +guest_id,
              dateChange: true,
            });
            if (serviceRes?.success) {
              let checkCart: any = await checkGuestCart(+guest_id);
              if (
                checkCart?.success &&
                checkCart?.data &&
                checkCart?.data?.count
              ) {
                let transferGuestCartItemToLogedinUserData =
                  await transferGuestCartItemToLogedinUser(
                    resP?.data?.id,
                    +guest_id
                  );

                if (transferGuestCartItemToLogedinUserData?.success) {
                  let deleteGuestUserData = await deleteGuestRelatedUserData(
                    +guest_id
                  );
                  if (deleteGuestUserData?.success) {
                    let deleteGuestUser = await deleteGuestUserDataService(
                      +guest_id
                    );
                  }
                }
              }
            }
          }
        }

        res.locals.userData = resP;
        next();
      }

      if (resP.error) {
        return __error(resP.error, res);
      }
    } catch (error) {
      console.log("er:: ", error);
      return __error("Internal Server Error", res);
    }
  }

  async singUpv12(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        credential,
        password,
        first_name,
        last_name,
        common_credential,
        type,
        guest_id,
        visitor_id,
      } = req?.body;

      if (visitor_id == "" || visitor_id == null || visitor_id == undefined) {
        return __error("Invalid credentials", res);
      }

      const payload: any = {
        username: generateRandomUsername({ f: first_name, l: last_name }),
        first_name,
        last_name,
        phone_no:
          type == "p" ? credential : type == "e" ? common_credential : "",
        password,
        email: type == "e" ? credential : type == "p" ? common_credential : "",
      };
      const role_data: userServiceResponse = await userRoleGetService(
        "customer"
      );
      if (role_data.success && role_data.data && role_data.data.length) {
        const a: object[] = role_data.data; // Assuming role_data.data is an array of objects
        payload["role"] = a[0];
      }
      // const resP: userServiceResponse = await createUserService(payload);
      const resP: any = await createUserService(payload);
      if (resP.success) {
        console.log("resP", resP);
        // transfer guest cart item to logged in user
        if (guest_id != null && guest_id != undefined && guest_id != "") {
          let checkGuestUser: any = await checkGuestUserDetailsService(
            +guest_id
          );
          if (
            checkGuestUser?.success &&
            checkGuestUser?.data &&
            checkGuestUser.data?.count
          ) {
            const serviceRes: any = await cartHoldingManageService({
              type: "rollback",
              userId: +guest_id,
              dateChange: true,
            });
            if (serviceRes?.success) {
              let checkCart: any = await checkGuestCart(+guest_id);
              if (
                checkCart?.success &&
                checkCart?.data &&
                checkCart?.data?.count
              ) {
                let transferGuestCartItemToLogedinUserData =
                  await transferGuestCartItemToLogedinUser(
                    resP?.data?.id,
                    +guest_id
                  );

                if (transferGuestCartItemToLogedinUserData?.success) {
                  let deleteGuestUserData = await deleteGuestRelatedUserData(
                    +guest_id
                  );
                  if (deleteGuestUserData?.success) {
                    let deleteGuestUser = await deleteGuestUserDataService(
                      +guest_id
                    );
                  }
                }
              }
            }
          }
        }

        resP.data.visitor_id = visitor_id;
        res.locals.userData = resP;
        next();
      }

      if (resP.error) {
        return __error(resP.error, res);
      }
    } catch (error) {
      console.log("er:: ", error);
      return __error("Internal Server Error", res);
    }
  }

  // Phone & Email signup with otp
  async singUpv2(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        credential,
        otp,
        first_name,
        last_name,
        common_credential,
        type,
        guest_id,
      } = req?.body;

      const payload: any = {
        phone_no:
          type == "p" ? credential : type == "e" ? common_credential : "",
        email: type == "e" ? credential : type == "p" ? common_credential : "",
      };
      const check_credential: any = await checkUserService(payload);

      // console.log("check_credentital-->>", check_credential);

      if (check_credential.success === false) {
        return __error(check_credential.error, res);
      }

      // Match OTP Here
      const otpRes: userServiceResponse = await verifyOTP({
        credential,
        OTP: otp,
      });

      if (otpRes.error) {
        return __error(otpRes.error, res);
      }

      if (otpRes.success) {
        const payload: any = {
          username: generateRandomUsername({ f: first_name, l: last_name }),
          first_name,
          last_name,
          phone_no:
            type == "p" ? credential : type == "e" ? common_credential : "",
          email:
            type == "e" ? credential : type == "p" ? common_credential : "",
        };
        const role_data: userServiceResponse = await userRoleGetService(
          "customer"
        );
        if (role_data.success && role_data.data && role_data.data.length) {
          const a: object[] = role_data.data; // Assuming role_data.data is an array of objects
          payload["role"] = a[0];
        }
        // const resP: userServiceResponse = await createUserService(payload);
        const resP: any = await createUserService(payload);

        if (resP.success) {
          console.log("resP.data;", resP.data);
          // transfer guest cart item to logged in user
          if (guest_id != null && guest_id != undefined && guest_id != "") {
            let checkGuestUser: any = await checkGuestUserDetailsService(
              +guest_id
            );
            if (
              checkGuestUser?.success &&
              checkGuestUser?.data &&
              checkGuestUser.data?.count
            ) {
              const serviceRes: any = await cartHoldingManageService({
                type: "rollback",
                userId: +guest_id,
                dateChange: true,
              });
              if (serviceRes?.success) {
                let checkCart: any = await checkGuestCart(+guest_id);
                if (
                  checkCart?.success &&
                  checkCart?.data &&
                  checkCart?.data?.count
                ) {
                  let transferGuestCartItemToLogedinUserData =
                    await transferGuestCartItemToLogedinUser(
                      resP?.data?.id,
                      +guest_id
                    );

                  if (transferGuestCartItemToLogedinUserData?.success) {
                    let deleteGuestUserData = await deleteGuestRelatedUserData(
                      +guest_id
                    );
                    if (deleteGuestUserData?.success) {
                      let deleteGuestUser = await deleteGuestUserDataService(
                        +guest_id
                      );
                    }
                  }
                }
              }
            }
          }

          res.locals.userData = resP;
          next();
        } else {
          return __error(resP.error, res);
        }
      }

      // const payload: any = {
      //     username: generateRandomUsername({ f: first_name, l: last_name }),
      //     first_name,
      //     last_name,
      //     phone_no: type == "p" ? credential : type == "e" ? common_credential : "",
      //     email: type == "e" ? credential : type == "p" ? common_credential : ""
      // }
      // const role_data: userServiceResponse = await userRoleGetService("customer");
      // if (role_data.success && role_data.data && role_data.data.length) {
      //     const a: object[] = role_data.data; // Assuming role_data.data is an array of objects
      //     payload['role'] = a[0];
      // }
      // const resP: userServiceResponse = await createUserService(payload);

      // if (resP.success) {
      //     console.log("resP.data;", resP.data)
      //     // res.locals.userData = resP;

      //     // Match OTP Here
      //     const otpRes: userServiceResponse = await verifyOTP({ credential, OTP: otp });

      //     if (otpRes.error) {
      //         return __error(otpRes.error, res);
      //     }

      //     if (otpRes.success) {
      //         res.locals.userData = resP;
      //         next();
      //     } else {
      //         return __error("Invalid credentials", res);
      //     }
      // }

      // if (resP.error) {
      //     return __error(resP.error, res);
      // }
    } catch (error) {
      return __error("Internal Server Error", res);
    }
  }

  async singUpv22(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        credential,
        otp,
        first_name,
        last_name,
        common_credential,
        type,
        guest_id,
        visitor_id,
      } = req?.body;

      if (visitor_id == "" || visitor_id == null || visitor_id == undefined) {
        return __error("Invalid credentials", res);
      }

      // Match OTP Here
      const otpRes: userServiceResponse = await verifyOTP({
        credential,
        OTP: otp,
      });

      if (otpRes.error) {
        return __error(otpRes.error, res);
      }

      if (otpRes.success) {
        const payload: any = {
          username: generateRandomUsername({ f: first_name, l: last_name }),
          first_name,
          last_name,
          phone_no:
            type == "p" ? credential : type == "e" ? common_credential : "",
          email:
            type == "e" ? credential : type == "p" ? common_credential : "",
        };
        const role_data: userServiceResponse = await userRoleGetService(
          "customer"
        );
        if (role_data.success && role_data.data && role_data.data.length) {
          const a: object[] = role_data.data; // Assuming role_data.data is an array of objects
          payload["role"] = a[0];
        }
        // const resP: userServiceResponse = await createUserService(payload);
        const resP: any = await createUserService(payload);

        if (resP.success) {
          console.log("resP.data;", resP.data);
          // transfer guest cart item to logged in user
          if (guest_id != null && guest_id != undefined && guest_id != "") {
            let checkGuestUser: any = await checkGuestUserDetailsService(
              +guest_id
            );
            if (
              checkGuestUser?.success &&
              checkGuestUser?.data &&
              checkGuestUser.data?.count
            ) {
              const serviceRes: any = await cartHoldingManageService({
                type: "rollback",
                userId: +guest_id,
                dateChange: true,
              });
              if (serviceRes?.success) {
                let checkCart: any = await checkGuestCart(+guest_id);
                if (
                  checkCart?.success &&
                  checkCart?.data &&
                  checkCart?.data?.count
                ) {
                  let transferGuestCartItemToLogedinUserData =
                    await transferGuestCartItemToLogedinUser(
                      resP?.data?.id,
                      +guest_id
                    );

                  if (transferGuestCartItemToLogedinUserData?.success) {
                    let deleteGuestUserData = await deleteGuestRelatedUserData(
                      +guest_id
                    );
                    if (deleteGuestUserData?.success) {
                      let deleteGuestUser = await deleteGuestUserDataService(
                        +guest_id
                      );
                    }
                  }
                }
              }
            }
          }

          resP.data.visitor_id = visitor_id;
          res.locals.userData = resP;
          next();
        } else {
          return __error("Invalid credentials", res);
        }
      }

      // const payload: any = {
      //     username: generateRandomUsername({ f: first_name, l: last_name }),
      //     first_name,
      //     last_name,
      //     phone_no: type == "p" ? credential : type == "e" ? common_credential : "",
      //     email: type == "e" ? credential : type == "p" ? common_credential : ""
      // }
      // const role_data: userServiceResponse = await userRoleGetService("customer");
      // if (role_data.success && role_data.data && role_data.data.length) {
      //     const a: object[] = role_data.data; // Assuming role_data.data is an array of objects
      //     payload['role'] = a[0];
      // }
      // const resP: userServiceResponse = await createUserService(payload);

      // if (resP.success) {
      //     console.log("resP.data;", resP.data)
      //     // res.locals.userData = resP;

      //     // Match OTP Here
      //     const otpRes: userServiceResponse = await verifyOTP({ credential, OTP: otp });

      //     if (otpRes.error) {
      //         return __error(otpRes.error, res);
      //     }

      //     if (otpRes.success) {
      //         res.locals.userData = resP;
      //         next();
      //     } else {
      //         return __error("Invalid credentials", res);
      //     }
      // }

      // if (resP.error) {
      //     return __error(resP.error, res);
      // }
    } catch (error) {
      return __error("Internal Server Error", res);
    }
  }

  // OTP Send Sms & Email And Save Recode in Table
  async sendOtp(req: Request, res: Response, next: NextFunction) {
    try {
      console.log("res-------------> ", req?.body);
      const decryptedData = decryptData(req?.body?.data);
      console.log("req?.body:------>>>>>>", decryptedData);
      const { credential, type, otp_type } = decryptedData;
      // const { credential, type, otp_type } = req?.body;
      // Get the current date
      var currentDate = new Date();
      let validFor = 1;
      // Add 1 minutes to the current date
      var updatedDate = new Date(currentDate.getTime() + validFor * 60000); // 1 minutes in milliseconds

      let payload: any = {};
      if (type == 1) {
        // payload['phone'] = credential;
        // payload['email'] = "";
        // SMS send for otp
        payload = {
          phone: credential,
          email: "",
          OTP: credential === "9999999999" ? "5555" : generateOTP(),
          limit: 4,
          cr_date: currentDate,
          ex_date: updatedDate,
        };
      } else if (type == 2) {
        // payload['email'] = credential;
        // payload['phone'] = "";
        // Email send for otp
        payload = {
          phone: "",
          email: credential,
          OTP: generateOTP(),
          limit: 4,
          cr_date: currentDate,
          ex_date: updatedDate,
        };
      }
      // const resP: userServiceResponse = await createOTPService(payload);
      console.log("payload+++++++", payload);

      const resP: any = await createOTPService(payload);
      if (resP.success) {
        console.log("resP.data;", resP.data);
        if (type == 2) {
          let to: any = `${credential}`;
          //  let to: any = 'sayakpanda100@gmail.com';
          // let to: any = 'supratimneogi1997@gmail.com';
          // let to: any = 'milan@altisinfonet.in';
          // let subject = "User Verification";
          otpSendEmail(to, {
            code: `${payload?.OTP}`,
            name: `${credential}`,
            otp_type: otp_type,
          });
          // sendEmailToCustomer(
          //     to,
          //     subject,
          //     `
          //     <div>
          //         <h4>OTP for Verification</h4>
          //         <b>Code: </b>${payload?.OTP}<br />
          //         <b>Valid For: </b> ${validFor} minutes<br/>
          //     </div>
          //     <div>
          //     `
          // )
        }

        if (type == 1) {
          let Pnumber: string = `${credential}`;
          let OTP: number = payload?.OTP;

          // if (process.env.OTP_SMS_SEND === "true") {
          //     _OTP_SMS_SEND(OTP, Pnumber, otp_type);
          // }
          const smsPayload = {
            phone_no: Pnumber,
            OTP
          }

          const smsConfiguaration = await prisma.adminSetting.findFirst({
            where: {
              setting_id: "_SMS"
            },
            select: {
              metadata: true,
            }
          })
          const metaData = smsConfiguaration?.metadata;
          let OTP_SMS_SEND = true;
          if (metaData) {
            const parsedMetadata = JSON.parse(metaData);
            OTP_SMS_SEND = parsedMetadata.sendOtpSms
          }
          if (OTP_SMS_SEND === true) {
            if (otp_type == "register") {
              await smsService.sendSmsOtpService(smsPayload)
            }
            if (otp_type == "login") {
              await smsService.sendSmsOtpService(smsPayload)
            }
            if (otp_type == "delete account") {
              await smsService.sendSmsOtpService(smsPayload)
            }
            if (otp_type == "data request") {
              await smsService.sendSmsOtpService(smsPayload)
            }
          }
          const userData = await getUser(Pnumber, {
            first_name: true,
            last_name: true,
          });
          let full_name = `${userData?.first_name} ${userData?.last_name}`;

          setImmediate(async () => {
            try {
              const WPconfiguaration = await prisma.adminSetting.findFirst({
                where: {
                  setting_id: "_WHATSAPP"
                },
                select: {
                  metadata: true,
                }
              })
              const metaData = WPconfiguaration?.metadata;
              let OTP_WP_SEND = true;
              if (metaData) {
                const parsedMetadata = JSON.parse(metaData);
                OTP_WP_SEND = parsedMetadata.sendOtp
              }
              if (OTP_WP_SEND) {
                const sendOTP: any = await whatsappService.sendOTPWp(
                  OTP,
                  +Pnumber,
                  full_name,
                );
              }
            } catch (error) {
              console.error("Error sending OTP via WhatsApp:", error);
            }
          });
        }
        const currentDate = new Date();
        const expiredDate = resP?.data && resP?.data?.ex_date;
        console.log("ex: ", expiredDate);
        // Calculate the difference in milliseconds
        var differenceInMilliseconds = 0;

        if (currentDate && expiredDate) {
          differenceInMilliseconds =
            expiredDate.getTime() - currentDate.getTime();
        }

        // Convert milliseconds to seconds
        var differenceInSeconds = differenceInMilliseconds / 1000;

        let resData = resP.data;
        if (process.env.OTP_SMS_SEND == "false") {
          return __success(
            "OTP send successfully",
            updatedData({
              ...resData,
              difference_in_seconds: differenceInSeconds,
            }),
            res
          );
        } else {
          delete resData["OTP"];
          return __success(
            "OTP send successfully",
            updatedData({
              ...resData,
              difference_in_seconds: differenceInSeconds,
            }),
            res
          );
        }
      }

      if (resP.error) {
        console.log("resP.data;", resP.error);
        return __error(resP.error, res);
      }
    } catch (error) {
      console.log("er:: ", error);
      __error("Internal Server Error", res);
    }
  }

  async sendOtpSMS(req: Request, res: Response, next: NextFunction) {
    try {
      // console.log('res-------------> ', req?.body);
      const decryptedData = decryptData(req?.body?.data);
      const { phone_number } = decryptedData;
      // const { phone_number } = req?.body;
      if (!/^\d{10}$/.test(phone_number)) {
        return __error("Invalid phone number.", res);
      }
      console.log("req?.body:------>>>>>>", phone_number);

      var currentDate = new Date();
      let validFor = 1;
      var updatedDate = new Date(currentDate.getTime() + validFor * 60000);

      let payload = {
        phone: phone_number,
        email: "",
        OTP: phone_number === "9999999999" ? "5555" : generateOTP(),
        limit: 4,
        cr_date: currentDate,
        ex_date: updatedDate,
      };
      const resP: any = await createOTPService(payload);
      if (resP.success) {
        let OTP: number = Number(payload?.OTP);
        const smsPayload = {
          phone_no: phone_number,
          OTP
        }
        await smsService.sendSmsOtpService(smsPayload)
        setImmediate(async () => {
          try {
            const WPconfiguaration = await prisma.adminSetting.findFirst({
              where: {
                setting_id: "_WHATSAPP"
              },
              select: {
                metadata: true,
              }
            })
            const metaData = WPconfiguaration?.metadata;
            let OTP_WP_SEND = true;
            if (metaData) {
              const parsedMetadata = JSON.parse(metaData);
              OTP_WP_SEND = parsedMetadata.sendOtp
            }
            if (OTP_WP_SEND) {
              const sendOTP: any = await whatsappService.sendOTPWp(OTP, +phone_number);
            }
          } catch (error) {
            console.error("Error sending OTP via WhatsApp:", error);
          }
        });

        const currentDate = new Date();
        const expiredDate = resP?.data && resP?.data?.ex_date;
        console.log("ex: ", expiredDate);
        // Calculate the difference in milliseconds
        var differenceInMilliseconds = 0;

        if (currentDate && expiredDate) {
          differenceInMilliseconds =
            expiredDate.getTime() - currentDate.getTime();
        }

        // Convert milliseconds to seconds
        var differenceInSeconds = differenceInMilliseconds / 1000;

        let resData = resP.data;
        if (process.env.OTP_SMS_SEND == "false") {
          return __success(
            "OTP send successfully",
            updatedData({
              ...resData,
              difference_in_seconds: differenceInSeconds,
            }),
            res
          );
        } else {
          delete resData["OTP"];
          return __success(
            "OTP send successfully",
            updatedData({
              ...resData,
              difference_in_seconds: differenceInSeconds,
            }),
            res
          );
        }
      }

      if (resP.error) {
        console.log("resP.data;", resP.error);
        return __error(resP.error, res);
      }
    } catch (error) {
      console.log("er:: ", error);
      __error("Internal Server Error", res);
    }
  }

  async verifyOTP2(req: Request, res: Response, next: NextFunction) {
    try {
      // const decryptedData = decryptData(req?.body?.data);
      // const { credential, OTP, guest_id } = decryptedData;
      // console.log("req?.body+++++>>>>>>", decryptedData);

      const { phone_number, OTP, guest_id } = req?.body;

      // Match OTP Here
      const otpRes: userServiceResponse = await verifyPhoneOTP({
        phone_number,
        OTP,
      });
      if (otpRes.error) {
        return __error(otpRes.error, res);
      }

      /* Check if there is any user exists in database */
      const user: any = await checkUserCredentialService(phone_number);
      const f_name = user?.data?.first_name || "";
      const l_name = user?.data?.last_name || "";
      console.log("user+++++>>>>>>", user);

      if (!user?.data?.id) {
        const payload: any = {
          username: generateUsername(f_name, l_name),
          first_name: f_name,
          last_name: l_name,
          phone_no: phone_number,
          email: "",
        };
        const role_data: userServiceResponse = await userRoleGetService(
          "customer"
        );
        if (role_data.success && role_data.data && role_data.data.length) {
          const a: object[] = role_data.data; // Assuming role_data.data is an array of objects
          payload["role"] = a[0];
        }
        const resP: any = await createUserService(payload);
        if (resP.success) {
          res.locals.userData = resP;
          // next();
          console.log("resP======>>>>>>", resP);
        }
      }

      if (otpRes.success) {
        // transfer guest cart item to logged in user
        if (guest_id != null && guest_id != undefined && guest_id != "") {
          let checkGuestUser: any = await checkGuestUserDetailsService(
            +guest_id
          );
          if (
            checkGuestUser?.success &&
            checkGuestUser?.data &&
            checkGuestUser.data?.count
          ) {
            const serviceRes: any = await cartHoldingManageService({
              type: "rollback",
              userId: +guest_id,
              dateChange: true,
            });
            if (serviceRes?.success) {
              let checkCart: any = await checkGuestCart(+guest_id);
              if (
                checkCart?.success &&
                checkCart?.data &&
                checkCart?.data?.count
              ) {
                let transferGuestCartItemToLogedinUserData =
                  await transferGuestCartItemToLogedinUser(
                    user?.data?.id,
                    +guest_id
                  );

                if (transferGuestCartItemToLogedinUserData?.success) {
                  let deleteGuestUserData = await deleteGuestRelatedUserData(
                    +guest_id
                  );
                  if (deleteGuestUserData?.success) {
                    let deleteGuestUser = await deleteGuestUserDataService(
                      +guest_id
                    );
                  }
                }
              }
            }
          }
        }
        res.locals.userData = user;
        next();
      } else {
        return __error("Invalid credentials", res);
      }
    } catch (error) {
      console.log("er:: ", error);
      return __error("Internal Server Error", res);
    }
  }

  // async verifyOTP(req: Request, res: Response, next: NextFunction) {
  //     try {

  //         const decryptedData = decryptData(req?.body?.data);
  //         const { phone_number, OTP, guest_id } = decryptedData;

  //         // console.log("req?.body+++++>>>>>>", decryptedData);
  //         // const { phone_number, OTP, guest_id } = req?.body;

  //         const otpRes: userServiceResponse = await verifyPhoneOTP({ phone_number, OTP });
  //         if (otpRes.error) {
  //             return __error(otpRes.error, res);
  //         }

  //         // Check if user exists in the database
  //         let user: any = await checkUserCredentialService(phone_number);
  //         if (!user?.data?.id) {
  //             // User does not exist, create a new one
  //             const f_name = user?.data?.first_name || "";
  //             const l_name = user?.data?.last_name || "";

  //             const payload: any = {
  //                 username: generateUsername(f_name, l_name),
  //                 first_name: f_name,
  //                 last_name: l_name,
  //                 phone_no: phone_number,
  //                 email: ""
  //             };

  //             const role_data: userServiceResponse = await userRoleGetService("customer");
  //             if (role_data.success && role_data.data && role_data.data.length) {
  //                 const a: object[] = role_data.data;
  //                 payload['role'] = a[0];
  //             }

  //             // Create user
  //             const resP: any = await createUserService(payload);
  //             if (!resP.success) {
  //                 return __error("User registration failed", res);
  //             }
  //             user = resP;
  //         }

  //         res.locals.userData = user;

  //         if (otpRes.success) {
  //             if (guest_id != null && guest_id != undefined && guest_id != '') {
  //                 let checkGuestUser: any = await checkGuestUserDetailsService(+guest_id);
  //                 if (checkGuestUser?.success && checkGuestUser?.data && checkGuestUser.data?.count) {
  //                     const serviceRes: any = await cartHoldingManageService({ type: 'rollback', userId: +guest_id, dateChange: true });
  //                     if (serviceRes?.success) {
  //                         let checkCart: any = await checkGuestCart(+guest_id);
  //                         if (checkCart?.success && checkCart?.data && checkCart?.data?.count) {
  //                             let transferGuestCartItemToLogedinUserData = await transferGuestCartItemToLogedinUser(user?.data?.id, +guest_id);

  //                             if (transferGuestCartItemToLogedinUserData?.success) {
  //                                 let deleteGuestUserData = await deleteGuestRelatedUserData(+guest_id);
  //                                 if (deleteGuestUserData?.success) {
  //                                     let deleteGuestUser = await deleteGuestUserDataService(+guest_id)
  //                                 }
  //                             }
  //                         }
  //                     }
  //                 }
  //             }
  //             res.locals.userData = {
  //                 ...user,
  //                 status: user?.data?.id && !resP?.success ? "logged_in" : "registered"
  //             }; next();
  //         }
  //         else {
  //             return __error("Invalid credentials", res);
  //         }
  //     } catch (error) {
  //         console.error('Error in verifyOTP:', error);
  //         return __error("Internal Server Error", res);
  //     }
  // }

  async verifyOTP(req: Request, res: Response, next: NextFunction) {
    try {
      const decryptedData = decryptData(req?.body?.data);
      const { phone_number, OTP, guest_id } = decryptedData;
      // const { phone_number, OTP, guest_id } = req?.body;

      if (!/^\d{10}$/.test(phone_number)) {
        return __error("Invalid phone number.", res);
      }
      const otpRes: userServiceResponse = await verifyPhoneOTP({
        phone_number,
        OTP,
      });
      if (otpRes.error) {
        return __error(otpRes.error, res);
      }

      let user: any;
      let isLogged_in = true;

      const existingUser: any = await checkUserCredentialService(phone_number);
      if (!existingUser?.data?.id) {
        const payload: any = {
          username: generateUsername("", ""),
          first_name: "",
          last_name: "",
          phone_no: phone_number,
          email: "",
        };

        const role_data: userServiceResponse = await userRoleGetService(
          "customer"
        );
        if (role_data.success && role_data.data?.length) {
          const a: object[] = role_data.data;
          payload["role"] = a[0];
        }

        const resP = await createUserService(payload);
        if (!resP.success) {
          return __error("User registration failed", res);
        }
        user = resP;
        isLogged_in = false;
      } else {
        user = existingUser;
      }

      res.locals.userData = {
        ...user,
        isLogin: isLogged_in,
      };
      // console.log("res.locals.userData+++++", res.locals.userData);

      if (otpRes.success) {
        if (guest_id != null && guest_id !== "") {
          let checkGuestUser: any = await checkGuestUserDetailsService(
            +guest_id
          );
          if (checkGuestUser?.success && checkGuestUser?.data?.count) {
            const serviceRes: any = await cartHoldingManageService({
              type: "rollback",
              userId: +guest_id,
              dateChange: true,
            });

            if (serviceRes?.success) {
              let checkCart: any = await checkGuestCart(+guest_id);
              if (checkCart?.success && checkCart?.data?.count) {
                let transferGuestCartItemToLogedinUserData =
                  await transferGuestCartItemToLogedinUser(
                    user?.data?.id,
                    +guest_id
                  );

                if (transferGuestCartItemToLogedinUserData?.success) {
                  await deleteGuestRelatedUserData(+guest_id);
                  await deleteGuestUserDataService(+guest_id);
                }
              }
            }
          }
        }

        next();
      } else {
        return __error("Invalid credentials", res);
      }
    } catch (error) {
      console.error("Error in verifyOTP:", error);
      return __error("Internal Server Error", res);
    }
  }

  async userDetails(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      //console.log('userId is --------->>>>>>>',userId)
      const serviceRes: userResponseSchema = await getUserDetailsService(
        userId
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("User Details", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async updateUserDetails(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: userResponseSchema = await updateAdminProfile(userId, req.body)

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Admin profile update successfully", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      return __error("something west wrong", res)

    }
  }


  async userDetails2(req: Request, res: Response) {
    try {
      const userId: number = req?.body?.user_id;
      const serviceRes: userResponseSchema = await getUserDetailsService(
        userId
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("User Details", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async getUserByCredential(req: Request, res: Response) {
    try {
      const phone_number: string = req?.body?.phone_number;
      const email: string = req?.body?.email;
      const id: string = req?.body?.id;

      const serviceRes: userResponseSchema = await getUserByCredentialService(
        phone_number,
        email,
        id
      );
      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("User Details", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async setResetToken(req: Request, res: Response) {
    try {
      const email: string = req.body.email;
      const serviceRes: userResponseSchema = await setResetTokenService(email);
      if (serviceRes.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        return __success(
          "Token created successfully:",
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        return __error(serviceRes?.error, res, false);
      }
    } catch (error: any) {
      return __error("something went to wrong", res);
    }
  }
  async resetPassword(req: Request, res: Response) {
    try {
      const new_password: string = req.body.new_password;
      const token: any = req.body.reset_password_token;
      // console.log("token---------->>>>>>>>>>>", token);

      const serviceRes: userResponseSchema = await resetPasswordService(
        token,
        new_password
      );
      if (serviceRes.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success(
          "Password reset successfully:",
          JSON.parse(updatedData),
          res,
          false
        );
      } else __error(serviceRes?.error, res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async getStatus(req: Request, res: Response) {
    try {
      const status: string = req.body.status;
      const serviceRes: any = await getStatusService(status);
      if (serviceRes.success) {
        const response = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        return __success(
          "Fetched all status",
          JSON.parse(response),
          res,
          false
        );
      } else {
        return __error(serviceRes?.error, res, false);
      }
    } catch (error: any) {
      return __error("something went to wrong", res);
    }
  }

  async getRoles(req: Request, res: Response) {
    try {
      const role: string = req.body.role;
      const serviceRes: any = await getRolesService(role);
      if (serviceRes.success) {
        const response = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        return __success(
          "Fetched all roles",
          JSON.parse(response),
          res,
          false
        );
      } else {
        return __error(serviceRes?.error, res, false);
      }
    } catch (error: any) {
      return __error("something went to wrong", res);
    }
  }

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { new_password } = req?.body;

      const userId: number = res?.locals?.userData?.id;
      bcrypt.hash(new_password, 10, async (err, hash) => {
        // Store hash in your password DB.
        const updatePasswordRes: serviceResponse = await updatePassword(
          hash,
          userId
        );

        const updatedData = JSON.stringify(
          updatePasswordRes?.data,
          (_key, value) => {
            return typeof value === "bigint"
              ? (value = value.toString())
              : value;
          }
        );

        __success(
          "Password is successfully updated!",
          JSON.parse(updatedData),
          res,
          false
        );
      });
    } catch (error) {
      console.log("er:: ", error);
      __error("Internal Server Error", res);
    }
  }

  async changeAccountDetails(req: Request, res: Response, next: NextFunction) {
    try {
      const userId: number =
        res?.locals && res?.locals?.userData && res?.locals?.userData?.id;
      const userRole: number =
        res?.locals && res?.locals?.userData && res?.locals?.userData?.role_id;
      const username: string =
        res?.locals && res?.locals?.userData && res?.locals?.userData?.username;

      if (
        req?.body?.mobile_no &&
        req?.body?.first_name &&
        req?.body?.last_name &&
        req?.body?.display_name
      ) {
        // if (req?.body?.email && req?.body?.mobile_no && req?.body?.first_name && req?.body?.last_name && req?.body?.display_name) {
        const serviceRes: any = await changeAccountDetailsService({
          firstName: req?.body?.first_name,
          lastName: req?.body?.last_name,
          mobileNo: req?.body?.mobile_no,
          email: req?.body?.email,
          userId,
          displayName: req?.body?.display_name,
          userRole,
          username,
        });

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        if (userRole == 3 && serviceRes?.success) {
          // Generating the Access Token
          //   const accessToken = jwt.sign(
          //     {
          //       id: serviceRes?.data?.id.toString(),
          //       email: serviceRes?.data?.email,
          //       phone_no: serviceRes?.data?.phone_no,
          //       username: serviceRes?.data?.username,
          //       role: serviceRes?.data?.role?.label,
          //     },
          //     process.env.JWT_SECRET!,
          //     {
          //       expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
          //     }
          //   );

          const accessToken = signToken(
            {
              id: serviceRes?.data?.id.toString(),
              email: serviceRes?.data?.email,
              phone_no: serviceRes?.data?.phone_no,
              username: serviceRes?.data?.username,
              role: serviceRes?.data?.role?.label,
            },
            `${process.env.ACCESS_TOKEN_EXPIRATION_TIME}` as StringValue
          );

          // Generating the Refresh Token
          const refreshToken = jwt.sign(
            {
              id: serviceRes?.data?.id.toString(),
              email: serviceRes?.data?.email,
              phone_no: serviceRes?.data?.phone_no,
              username: serviceRes?.data?.username,
              role: serviceRes?.data?.role?.label,
            },
            process.env.REFRESH_JWT_SECRET!
          );

          const finalToken = `${accessToken} ${refreshToken}`;

          // //current date
          // var currentDate = new Date();

          // // Get the current month and year
          // let currentMonth = currentDate.getMonth();
          // let currentYear = currentDate.getFullYear();

          // // Calculate the new month and year
          // let newMonth = currentMonth + 1;
          // let newYear = currentYear;

          // if (newMonth > 11) { // Month index is 0-based, so 11 is December
          //     newMonth = 0; // January of the next year
          //     newYear++;
          // }

          // // after one month's date
          // let expire_date = new Date(currentDate);
          // expire_date.setFullYear(newYear, newMonth);

          // console.log("newDate: ", expire_date);

          // let differenceInMilliseconds = expire_date.getTime() - currentDate.getTime();

          // // Convert milliseconds to seconds
          // var differenceInSeconds = differenceInMilliseconds / 1000;

          // // id: userData.data?.id.toString(),
          // let userTokenCount = await prisma.userToken.count({
          //     where: {
          //         user_id: userData?.data?.id
          //     }
          // })

          // if (userTokenCount) {
          //     let updateUserToken = await prisma.userToken.update({
          //         where: {
          //             user_id: userData?.data?.id
          //         },
          //         data: {
          //             token: finalToken,
          //             ex_date: expire_date
          //         }
          //     })

          //     res.set(
          //         "Set-Cookie",
          //         cookie.serialize("token", finalToken, {
          //             httpOnly: true,
          //             secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
          //             // secure: true,
          //             sameSite: "strict",
          //             // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
          //             maxAge: parseInt(`${differenceInSeconds}`, 10),
          //             path: "/", //cookie valid for whole site
          //         })
          //     );
          // } else {
          //     let addUserToken = await prisma.userToken.create({
          //         data: {
          //             user_id: userData.data?.id,
          //             token: finalToken,
          //             ex_date: expire_date
          //         }
          //     })

          //     res.set(
          //         "Set-Cookie",
          //         cookie.serialize("token", finalToken, {
          //             httpOnly: true,
          //             secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
          //             // secure: true,
          //             sameSite: "strict",
          //             // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
          //             maxAge: parseInt(`${differenceInSeconds}`, 10),
          //             path: "/", //cookie valid for whole site
          //         })
          //     );
          // }

          res.set(
            "Set-Cookie",
            cookie.serialize("token", finalToken, {
              httpOnly: true,
              secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
              // secure: true,
              sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
              maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
              path: "/", //cookie valid for whole site
              domain: process.env.COOKIE_DOMAIN,
            })
          );
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });

        __success(
          "Account Details is updated!",
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        __error("please provide required data", res);
      }
    } catch (error) {
      // console.log('er:: ', error)
      __error("Internal Server Error", res);
    }
  }

  // async updateProfilePicture(req: Request, res: Response) {
  //     try {
  //         const userId: number = res?.locals?.userData?.id;
  //         const serviceRes: any = await updateProfilePictureService({ userId, ...req?.body, ...req?.file });
  //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
  //             return typeof value === 'bigint' ? value = value.toString() : value
  //         })

  //         if (serviceRes?.success) {
  //             const fileRes = file_move(`${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_TEMP_PATH}`,
  //                                       `${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${userId}`,
  //                                        { ...req?.file });

  //             if (fileRes?.success) {
  //                 if (req?.body?.old_profile_picture) {
  //                     file_delete(`${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${userId}`, { deleteImage: req?.body?.old_profile_picture });
  //                 }
  //                 __success("Profile picture updated", JSON.parse(updatedData), res, false);
  //             }
  //         } else {
  //             __error(serviceRes.error, res);
  //         }
  //     } catch (error: any) {
  //         __error(error?.message, res);
  //     }
  // }

  async updateProfilePicture(req: Request, res: Response) {
    try {
      if (req.file?.path) {
        const isValid = await isValidImage(req.file.path);
        console.log("isValid+++++++++>>>>>>>>", isValid);

        if (!isValid) {
          return __error(`Invalid image file: ${req.file.originalname}`, res);
        }
      }

      const userId = req?.body?.user_id
        ? req?.body?.user_id
        : res?.locals?.userData?.id;
      let uniqueFileName: string | null = null;
      let finalPath = `${process.env.IMAGE_PATH}/${process.env.PROFILE_IMAGE_PATH}/${userId}`;

      if (!fs.existsSync(finalPath)) {
        fs.mkdirSync(finalPath, { recursive: true });
      }

      const currentProfilePicResponse = await getCurrentProfilePicture(userId);

      if (
        "data" in currentProfilePicResponse &&
        currentProfilePicResponse.success
      ) {
        const currentProfilePicPath = currentProfilePicResponse.data;
        const oldImagePath = `${finalPath}/${currentProfilePicPath}`;

        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      if (req.file) {
        uniqueFileName = req.file.filename;
        file_move(
          `${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`,
          finalPath,
          { filename: uniqueFileName }
        );
      } else if (req.body.image) {
        if (req.body.image === "" || req.body.image == null) {
          uniqueFileName = null;
        } else {
          const image = `data:image/webp;base64,${req.body.image}`;
          const mimeType = "image/webp";
          const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
          const buffer = Buffer.from(base64Data, "base64");
          uniqueFileName = `${uuidv4()}.webp`;
          const imagePath = `${finalPath}/${uniqueFileName}`;
          fs.writeFileSync(imagePath, buffer);
        }
      }

      const serviceRes: any = await updateProfilePictureService({
        userId,
        filename: uniqueFileName,
      });

      // console.log('serviceRes is ---------------------------------->', serviceRes)

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      // console.log('updated data is ----------------------------->', updatedData)
      if (serviceRes.success) {
        const profilePictureUrl = uniqueFileName
          ? `${process.env.BASE_PATH}/uploads/${process.env.PROFILE_IMAGE_PATH}/${userId}/${uniqueFileName}`
          : null;
        // console.log(
        //   "profilePictureUrl is ---------------------------------------->",
        //   profilePictureUrl
        // );
        const updatedResponse = {
          ...JSON.parse(updatedData),
          profilePictureUrl, // Add the profilePictureUrl to the response
        };
        __success("Profile picture updated", updatedResponse, res, false);
      }
    } catch (error: any) {
      console.error("Error in updateProfilePicture:", error);
      // let er = JSON.stringify(error);
      // return __error(`${er}`, res);
      __error("Internal Server Error", res);
    }
  }

  async userLogout(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;

      if (userId) {
        let userTokenDelete = await prisma.userToken.deleteMany({
          where: {
            user_id: userId,
            token: req?.cookies?.token,
          },
        });
      }
      const user = await prisma.user.findFirst({
        where: {
          id: userId
        },
        select: {
          role_id: true
        }
      })
      if (user?.role_id === BigInt(2)) {
        await prisma.adminLog.create({
          data: {
            note: `Admin logged out.`,
            field: "Admin",
            status: "login"
          }
        })
      }
      res.cookie("token", "", {
        domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // Only secure in production
        sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
        expires: new Date(0), // Expire immediately
      });

      res.clearCookie('token');
      __success("Logout Successfull", null, res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async userLogoutAll(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;

      if (userId) {
        let userTokenDelete = await prisma.userToken.deleteMany({
          where: {
            user_id: userId,
          },
        });
      }

      res.cookie("token", "", {
        domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // Only secure in production
        sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
        expires: new Date(0), // Expire immediately
      });

      res.clearCookie('token');
      __success(
        "Logout is Successfully done from all devices",
        null,
        res,
        false
      );
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async userOrderList(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: userResponseSchema = await getUserOrderListService(
        req?.body,
        userId
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("User Order List", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async sendRequest(req: Request, res: Response) {
    try {
      // const phone_number = req?.body?.phone_number;
      // const email_id: string = req?.body?.email_id;
      const decryptedData = decryptData(req?.body?.data);
      const { phone_number, email_id } = decryptedData;
      const serviceRes: userResponseSchema = await sendRequestService(
        phone_number,
        email_id
      );

      // if (!serviceRes.success) {
      //     return __error("Request already exists.", res);
      // }
      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Request send successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }
  async getRequest(req: Request, res: Response) {
    try {
      const searchTerm = req.body?.search || req.query?.search || "";
      const serviceRes: userResponseSchema = await getRequestService({
        search: searchTerm,
      });

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? value.toString() : value;
      });

      __success("All request:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("Something went wrong", res);
    }
  }

  async updateRequest(req: Request, res: Response) {
    try {
      const { id, status } = req?.body;

      const serviceRes: any = await updateRequestService(id, status);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      if (serviceRes?.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "Request status updated successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  // wish list
  async createWishList(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await createWishListService({
        ...req?.body,
        user_id: userId,
      });

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "User Wish List is created successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async deleteWishList(req: Request, res: Response) {
    try {
      const wish_list_id = req?.body?.wish_list_id;
      const serviceRes: serviceResponse = await deleteWishListService(
        wish_list_id
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "User Wish List is deleted successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async getWishList(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await getWishListService({
        ...req?.body,
        user_id: userId,
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("All User Wish List", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async getWishListIds(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await getWishListIdsService({
        ...req?.body,
        user_id: userId,
      });

      if (serviceRes?.error) {
        return __error(serviceRes.error, res);
      }

      const updateData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("All user wish list ids", JSON.parse(updateData), res, false);
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  // user review
  async createUserReview(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await createUserReviewService({
        ...req?.body,
        user_id: userId,
      });

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "User Review is created successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async getAppReview(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await getAppReviewService(userId);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success("App review eligibility:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async createAppReview(req: Request, res: Response) {
    try {
      const userId = res?.locals?.userData?.id;
      const review_given = req?.body?.review_given
      const isClosed = req?.body?.isClosed

      const serviceRes: serviceResponse = await createAppReviewService(userId, review_given, isClosed);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success("App Review is created successfully", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async updateUserReviewImage(req: Request, res: Response) {
    // console.log('eee: ', req?.body?.old_product_image[0]['id']);
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await updateUserReviewImageService({
        ...req?.body,
        ...req?.files,
      });
      console.log("ser: ", req?.files);
      if (serviceRes?.success) {
        const fileRes = user_review_file_move(
          `${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH}`,
          `${process.env.IMAGE_PATH}/${process.env.USER_REVIEW_IMAGE_PATH}`,
          { ...req?.files }
        );
        console.log("--file: ", fileRes);
        if (fileRes?.success) {
          const deleteFileRes = await deleteUserReviewImageService({
            ...req?.body,
          });
          if (deleteFileRes?.success) {
            __success("Review Image Updated", serviceRes?.data, res, false);
          }
        }
      } else {
        __error(serviceRes.error, res);
      }
    } catch (error) {
      // console.log('img:: ', error);
      __error("something went to wrong", res);
    }
  }

  async updateUserReview(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const user_review_id: number = +req?.params?.id;
      const serviceRes: serviceResponse = await updateUserReviewService({
        ...req?.body,
        user_review_id,
      });

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "User Review is updated successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async updateReview(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await updateReviewService({
        ...req?.body,
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success(
        "User Review is updated successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async deleteUserReview(req: Request, res: Response) {
    try {
      const user_review_id = req?.body?.user_review_id;
      const serviceRes: serviceResponse = await deleteUserReviewService(
        user_review_id
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }
      __success(
        "User Review is deleted successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async deleteMultipleReviews(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await deleteMultipleReviewsService(
        req?.body
      );

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success(
        "User Review is deleted successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }
  async getAdminLogs(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await getAdminLogsService(req?.body);

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success(
        "Admin logs fetched successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }
  async userToken(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await userTokenService(req?.body);

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      return __success("User token saved suceessfully.", JSON.parse(updatedData), res, false);

    } catch (error: any) {
      return __error(error?.message, res);
    }
  }


  async getUserByCredentials(req: Request, res: Response) {
    try {
      const { email, phone_number, id } = req.body;

      const userData: any = await getUserByCredentialsService(email, phone_number, id);
      if (userData?.error) {
        return __error(userData?.error, res);
      }
      const updatedData = JSON.stringify(userData?.data, (_key, value) => {
        return typeof value === 'bigint' ? value = value.toString() : value
      })
      return __success("User fetched!", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      return __error(error, res);
    }
  }

  async getUsersCredentials(req: Request, res: Response) {
    try {
      const { email, phone_number, id } = req.body;

      const userData: any = await getUsersCredentialsService(phone_number, id);
      if (userData?.error) {
        return __error(userData?.error, res);
      }
      const updatedData = JSON.stringify(userData?.data, (_key, value) => {
        return typeof value === 'bigint' ? value = value.toString() : value
      })
      return __success("User fetched!", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      return __error(error, res);
    }
  }

  async updateMultipleReviewsStatus(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse =
        await updateMultipleReviewsStatusService(req?.body);

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success(
        "User Review is updated successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async updateReviewPermission(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await updateReviewPermissionService(
        req?.body
      );

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success(
        "Update review permission is successfull",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async getUserReviewPermission(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await getReviewPermissionService();

      if (serviceRes.error) {
        return __error(serviceRes.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("Get review permission", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async getUserReview(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await getUserReviewService(
        req.body,
        userId
      );

      if (serviceRes?.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success("All User Reviews", JSON.parse(updatedData), res, false);
      } else {
        __error(serviceRes?.error, res);
      }
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async getAllUserReview(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await getAllUserReviewService(
        req.body
      );

      if (serviceRes?.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success("All User Reviews", JSON.parse(updatedData), res, false);
      } else {
        __error(serviceRes?.error, res);
      }
    } catch (error: any) {
      __error("something went to wrong", res);
    }
  }

  async getUserReviewById(req: Request, res: Response) {
    try {
      const user_review_id: number = +req?.params?.id;
      // const testimonail_id: number = +(req?.body?.testimonail_id);
      const serviceRes: serviceResponse = await getUserReviewByIdService(
        user_review_id
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("User Review Details", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async userFind(req: Request, res: Response) {
    try {
      const serviceRes: userResponseSchema = await userFind(req.body);

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("User Details", JSON.parse(updatedData), res, false);
    } catch (error) {
      console.log("ddd: ", error);
      __error("something went to wrong", res);
    }
  }

  async createWalletOrderId(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;

      var instance = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID!,
        key_secret: process.env.RAZORPAY_KEY_SECRET!,
      });

      const currency = req?.body?.currency;
      // const receipt = req?.body?.receipt;
      const amount = req?.body?.amount;

      var options = {
        amount,
        currency,
        notes: {
          userId: String(userId),
          purpose: "WALLET"
        },
        // receipt
      };


      const order = await new Promise<any>((resolve, reject) => {
        instance.orders.create(options, (err, order) => {
          if (err) return reject(err);
          resolve(order);
        });
      });

      const orderId = order?.id;
      console.log(order, "walletdetails")
      return __success("Order Id", { orderId, amount, currency }, res, false);


      // let orderId = null;
      // instance.orders.create(options, function (err, order) {
      //   orderId = order?.id;
      //   return __success("Order Id", { orderId, amount, currency }, res, false);
      // });
    } catch (error: any) {
      return __error(error?.message, res);
    }
  }

  async createWalletTransaction(req: Request, res: Response) {
    try {
      const decryptedData = decryptData(req?.body?.data);
      // console.log("decryptedData------->>>>>>>>>>>", decryptedData);
      if (decryptedData) {
        const userId: number = res?.locals?.userData?.id;
        const user_label = res?.locals?.userData?.role?.label;
        const paymentStatus = req?.body?.status;
        const serviceRes: userResponseSchema =
          await createWalletTransactionService(
            { ...decryptedData },
            userId,
            paymentStatus
          );

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success(
          "Transaction is successfull",
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        __error("send data carefully", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }



  async getTotalWalletAmount(req: Request, res: Response) {
    try {
      const userId = req.params.id
        ? BigInt(req?.params?.id)
        : BigInt(res?.locals?.userData?.id);
      const serviceRes: serviceResponse = await getTotalWalletAmountService(
        userId
      );

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Total Wallet Amount", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async walletTransactionDetails(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;

      const serviceRes: serviceResponse = await walletTransactionDetailService(
        req?.body,
        userId
      );

      if (serviceRes?.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success("Transaction Details", JSON.parse(updatedData), res, false);
      } else {
        __error(serviceRes?.error, res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  async getArchiveWalletTransaction(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await archiveOldWalletTransactions();

      if (serviceRes?.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        })
        return __success("wallet transation data added to archivewalletTransaction", JSON.parse(updatedData), res, false)
      } else {
        return __error(serviceRes?.error, res)
      }

    } catch (error: any) {
      return __error(error, res)
    }
  }

  // async getArchiveData(req: Request, res: Response){
  //   try {
  //     const archivedData = await prisma.archivedWalletTransaction.findMany({
  //       orderBy:{
  //         created_at:'asc'
  //       }
  //     });
  //     console.log("archivedData is -------->>>>>>>>>>",archivedData)
  //     const formattedData = archivedData.map(t => ({
  //       ...t,
  //       id: t.id,
  //       user_id: t.user_id,
  //       amount: t.amount,
  //       current_amount: t.current_amount,
  //       order_id:t.order_id,
  //       payment_id:t.payment_id,
  //       remarks:t.remarks,
  //       order_wallet_id:t.order_wallet_id,
  //       transaction_id:t.transaction_id,
  //       transaction_type:t.transaction_type,
  //       created_at:t.created_at
  //     }));
  //     const xml = create({ version: '1.0' })
  //     .ele('ArchivedWalletTransactions')
  //     .ele(formattedData.map(tx => ({ Transaction: tx })))
  //     .end({ prettyPrint: true });

  //   // Set headers for download
  //   res.setHeader('Content-Type', 'application/xml');
  //   res.setHeader('Content-Disposition', 'attachment; filename=archived-wallet-transactions.xml');

  //   return res.send(xml);


  //     const updatedData = JSON.stringify(formattedData,(_key,value)=>{
  //       return typeof value === "bigint" ? (value = value.toString()) : value;
  //     })
  //     return __success("archived data fetch successfully",JSON.parse(updatedData),res,false)


  //     return __success("archived data fetch successfully",formattedData,res)

  //   } catch (error:any) {
  //     console.log('Error in generate archivedWalletData',error);
  //     return __error(error,res)
  //   }
  // }

  async getArchiveData(req: Request, res: Response) {
    try {

      const result: any = await getArchivedWalletDataService()

      if (!result.success) {
        return __error(result.error || "Failed to fetch wallet transaction", res, null, 500);
      }

      const archivedWalletData = result.data;
      console.log('archivedWalletData is ---------------------->', archivedWalletData)

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("archivedWalletData");

      worksheet.columns = [
        { header: "ID", key: "id", width: 15 },
        { header: "Pink ID", key: "pink_id", width: 15 },
        { header: "Order ID", key: "order_id", width: 30 },
        { header: "Payment ID", key: "payment_id", width: 30 },
        { header: "Amount", key: "amount", width: 15 },
        { header: "Remarks", key: "remarks", width: 20 },
        { header: "Order Wallet ID", key: "order_wallet_id", width: 20 },
        { header: "Transaction Type", key: "transaction_type", width: 20 },
        { header: "Current Amount", key: "current_amount", width: 20 },
        { header: "Transaction ID", key: "transaction_id", width: 30 },
        { header: "User ID", key: "user_id", width: 15 },
        { header: "Created At", key: "created_at", width: 25 }
      ];


      archivedWalletData.forEach((t: any) => {
        worksheet.addRow({
          id: t.id?.toString() || "",
          pink_id: t.pink_id?.toString() || "",
          order_id: t.order_id || "",
          payment_id: t.payment_id || "",
          amount: t.amount || 0,
          remarks: t.remarks || "",
          order_wallet_id: t.order_wallet_id?.toString() || "",
          transaction_type: t.transaction_type || "",
          current_amount: t.current_amount || 0,
          transaction_id: t.transaction_id || "",
          user_id: t.user_id?.toString() || "",
          created_at: t.created_at?.toISOString() || ""
        });
      });


      const outputDir = path.join(__dirname, '../../archived_wallet_transaction');
      console.log('outputDir---------------------->', outputDir)
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }


      // Generate a unique filename using the current timestamp and a random number
      const timestamp = new Date().toISOString().replace(/[-:.]/g, "");
      const randomNum = Math.floor(Math.random() * 10000);
      const fileName = `Archived_transaction_${timestamp}_${randomNum}.xlsx`;
      const filePath = path.join(outputDir, fileName);
      const downloadLink = `${process.env.BASE_PATH}/archived_wallet_transaction/${fileName}`

      await workbook.xlsx.writeFile(filePath);

      __success("Archived Wallet transaction saved  successfully", { filePath, downloadLink }, res, false);
    } catch (error) {
      console.error("Error in archived wallet transaction controller:", error);
      return __error("An unexpected error occurred", res, null, 500);
    }
  }

  async giftWalletAmount(req: Request, res: Response) {
    try {
      // let email_id = req.body.email_id;
      let phone_number_id = req.body.phone_number_id;

      // const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
      const phoneRegex = /^[6-9]\d{9}$/;

      // function isEmail(value: string) {
      //   return emailRegex.test(value);
      // }
      function isPhoneNumber(value: string) {
        return phoneRegex.test(value);
      }

      let user_id;
      if (isPhoneNumber(phone_number_id)) {
        const userData = await prisma.user.findFirst({
          where: {
            phone_no: phone_number_id,
            account_deleted: false,
          },
          select: {
            id: true,
          },
        });
        user_id = userData?.id ? BigInt(userData.id) : null;
        if (user_id === null) {
          return __error("User not found!", res);
        }
      } else {
        user_id = BigInt(phone_number_id);
        const find_user = await prisma.user.findFirst({
          where: {
            id: user_id,
            account_deleted: false,
          },
        });
        if (find_user === null) {
          return __error("User not found!", res);
        }
      }
      console.log("user_id----->>>>>>>>", user_id);

      const amount = req.body.amount;
      const transaction_id = req?.body?.transaction_id;
      const transaction_type = req?.body?.transaction_type;

      const serviceRes: serviceResponse = await giftWalletAmountService(
        user_id,
        amount,
        transaction_id,
        transaction_type
      );

      if (serviceRes?.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success("Amount gifted", JSON.parse(updatedData), res, false);
      } else {
        __error(serviceRes?.error, res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  async allWalletTransactionDetails(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse =
        await allWalletTransactionDetailService(req?.body);
      if (serviceRes?.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success(
          "All users wallet transaction details:",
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

  async getProductReviews(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await getProductReviewsService(
        req?.body,
        userId
      );

      if (serviceRes?.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });

        __success("Product reviews", JSON.parse(updatedData), res, false);

        // console.log('dd: ', serviceRes?.data?.length);
        // if(serviceRes?.data)
      } else {
        __error(serviceRes?.error, res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  async getSearchHistory(req: Request, res: Response) {
    try {
      const userId: number = res?.locals?.userData?.id;
      const serviceRes: serviceResponse = await getSearchHistoryService({
        ...req?.body,
        user_id: userId,
      });

      if (serviceRes?.success) {
        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });

        __success("User Search History", JSON.parse(updatedData), res, false);

        // console.log('dd: ', serviceRes?.data?.length);
        // if(serviceRes?.data)
      } else {
        __error(serviceRes?.error, res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  // ################# Admin side ####################

  // Email & Phone With Password Login
  async singInAdminv1(req: Request, res: Response, next: NextFunction) {
    try {
      const decryptedData = decryptData(req?.body?.data);
      const { credential, password, visitor_id } = decryptedData;
      // const { credential, password, visitor_id } = req?.body;

      // if(visitor_id == '' || visitor_id == null || visitor_id == undefined) {
      //     __error("Invalid credentials", res);
      // }

      /* Check if there is any user exists in database */
      const user: any = await checkAdminCredentialService(credential);

      if (!user?.data?.id) {
        return __error("Invalid credentials", res);
      } else if (user?.data?.role?.label !== "admin") {
        return __error("Invalid credentials", res);
      } else {
        let matchPassword = false;
        const isPHPassHashd = await isPHPassHash(`${user?.data?.password}`);

        if (isPHPassHashd) {
          matchPassword = CheckPassword(password, user?.data?.password);
        } else {
          matchPassword = await bcrypt.compare(password, user?.data?.password);
        }

        // const matchPassword = await bcrypt.compare(password, user?.data?.password);

        delete user.data.password;

        if (matchPassword) {
          await prisma.adminLog.create({
            data: {
              note: `Admin logged in.`,
              field: "Admin",
              status: "login"
            }
          })
          user.data.visitor_id = visitor_id;
          res.locals.userData = user;
          next();
        } else {
          // bcrypt.hash('12345678', 10, function(err, hash) {
          //     console.log('dd: ', hash);
          //     // Store hash in your password DB.
          // });
          return __error("Invalid credentials", res);
        }
      }
    } catch (error: any) {
      return __error(error?.message, res);
    }
  }

  async singInAdminv12(req: Request, res: Response, next: NextFunction) {
    try {
      const { credential, password, visitor_id } = req?.body;

      if (visitor_id == "" || visitor_id == null || visitor_id == undefined) {
        return __error("Invalid credentials", res);
      }

      /* Check if there is any user exists in database */
      const user: any = await checkAdminCredentialService(credential);

      if (!user?.data?.id) {
        return __error("Invalid credentials", res);
      } else if (user?.data?.role?.label !== "admin") {
        return __error("Invalid credentials", res);
      } else {
        let matchPassword = false;
        const isPHPassHashd = await isPHPassHash(`${user?.data?.password}`);

        if (isPHPassHashd) {
          matchPassword = CheckPassword(password, user?.data?.password);
        } else {
          matchPassword = await bcrypt.compare(password, user?.data?.password);
        }

        // const matchPassword = await bcrypt.compare(password, user?.data?.password);
        if (matchPassword) {
          user.data.visitor_id = visitor_id;
          res.locals.userData = user;
          next();
        } else {
          // bcrypt.hash('12345678', 10, function(err, hash) {
          //     console.log('dd: ', hash);
          //     // Store hash in your password DB.
          // });
          return __error("Invalid credentials", res);
        }
      }
    } catch (error: any) {
      return __error(error?.message, res);
    }
  }

  // quick verify phone number & email
  async quickVerifyPhOrEmail(req: Request, res: Response) {
    try {
      const serviceRes: serviceResponse = await quickverifyService(req?.body);
      if (serviceRes?.success) {
        __success("User Search History", serviceRes?.data, res, false);
      } else {
        __error(serviceRes?.error, res);
      }
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async deleteCookies(req: Request, res: Response) {
    try {
      res.cookie("token", "", {
        domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // Only secure in production
        sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
        expires: new Date(0), // Expire immediately
      });

      return __success("Cookies is successfully deleted!", "", res, false);
    } catch (error: any) {
      return __error(error?.message, res);
    }
  }
}

export default new UserController();
