import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import OrderService from "../services/order.service";
import PinCodeService from "../services/DTDC/pincode.service";
import { orderResponseSchema } from "../type/order.type";
import { serviceResponse } from "../type/common.type";
import Razorpay from "razorpay";
import { isEmptyObject } from "../util/common";
import cookie from "cookie";
import PDFDocument from "pdfkit";
import * as htmlPdf from "html-pdf-chrome";
import bwipjs from "bwip-js";
import path from "path";
import fs from "fs";
import UserService from "../services/user.service";
import { orderInvoice, orderPackageSlip } from "../services/emailSettingService";
import prisma from "../util/prisma_client";
import whatsappService from "../services/whatsapp.service";
import { sendOrderSMS } from "../services/SMS/service";
import firebaseService from "../services/firebase.service";
import { decryptData, validateLineItems } from "../_helpers/common.helper";
import { UAParser } from 'ua-parser-js';
import crypto from 'crypto';
import { CreateOrderDto } from "../Dto/Order/create-order.dto";
import { Decimal } from "@prisma/client/runtime/library";
class OrderController {
  constructor() { }

  // async createStatus(req: Request, res: Response) {
  //     try {
  //         const serviceRes: statusResponseSchema = await StatusService.createStatusService(req?.body);

  //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
  //             return typeof value === 'bigint' ? value = value.toString() : value
  //         })

  //         __success("Status created successfully", JSON.parse(updatedData), res, false);
  //     } catch (error) {
  //         __error("something went to wrong", res);
  //     }
  // }

  async createOrderId(req: Request, res: Response) {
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

  async rozorPayment(req: Request, res: Response) {
    try {
      const userAgent = req.headers['user-agent'];
      const parser = new UAParser(userAgent);
      const os = parser.getOS().name;
      const device = parser.getDevice().type;
      const deviceType = device || 'desktop';
      const browser = parser.getBrowser().name
      const browser_version = parser.getBrowser().version

      const deviceInfo = {
        os_name: os,
        device_type: deviceType,
        browser_name: browser,
        browser_version: browser_version,
        user_agent: userAgent,
      };

      const userId: number = res?.locals?.userData?.id;
      const paymentStatus = req?.body?.status;
      const shipping_id = req?.body?.shipping_id

      // const payment_method = req?.body?.orderDetails?.payment_method;
      // const orderId = req?.body?.orderDetails?.order_id;
      // const amount = req?.body?.orderDetails?.amount;
      // const razorpayOrderId = req?.body?.orderDetails?.razorpay_order_id;
      // const paymentId = req?.body?.orderDetails?.payment_id;

      const decryptedData = decryptData(req?.body?.data);
      const { payment_method, razorpay_order_id, payment_id, signature, amount } = decryptedData;
      const orderId = decryptedData?.order_id;
      const razorpayOrderId = decryptedData?.razorpay_order_id;
      const paymentId = decryptedData?.payment_id;
      const deduct_from_giftcard = Number(decryptedData?.deduct_from_giftcard);
      const deduct_from_wellet = Number(decryptedData?.deduct_from_wellet);
      let resData = {};

      const hmac = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!);
      hmac.update(razorpay_order_id + '|' + payment_id);
      const generatedSignature = hmac.digest('hex');

      if (generatedSignature !== signature) {
        const serviceRes: any = await OrderService.updateOrderPaymentStatus({
          amount,
          paymentStatus: 'failed',
          payment_method,
          orderId,
          razorpayOrderId,
          paymentId,
          userId,
          deviceInfo
        });

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        console.log('signature mached=============> ', generatedSignature, signature);
        return __success("payment failed", { paymentStatus: 'failed' }, res, false);

        // return res.status(200).json({ success: true });
      } else {
        const serviceRes: any = await OrderService.updateOrderPaymentStatus({
          amount,
          paymentStatus,
          payment_method,
          orderId,
          razorpayOrderId,
          paymentId,
          userId,
          deviceInfo
        });
        // console.log("serviceRes---->>>>>>>>>", serviceRes);

        if (deduct_from_giftcard > 0) {
          let getGiftCardWalletData: any = await OrderService.getGiftcardData(BigInt(userId));
          let giftcardWalletBalance = new Decimal(0)
          if (getGiftCardWalletData?.success && getGiftCardWalletData?.data) {
            if (getGiftCardWalletData?.data?.amount > 0) {
              giftcardWalletBalance = getGiftCardWalletData?.data?.amount;
            }
          }
          const updatedGiftCardBalance = giftcardWalletBalance.minus(deduct_from_giftcard);

          await prisma.giftCardWallet.update({
            where: {
              user_id: userId,
            },
            data: {
              amount: updatedGiftCardBalance,
            }
          });

          await prisma.giftcardTransaction.create({
            data: {
              amount: deduct_from_giftcard,
              card: "",
              order_id: orderId,
              user_id: userId,
              current_amount: updatedGiftCardBalance,
              remarks: `Debited (#${orderId})`
            },
          });
        }

        if (deduct_from_wellet > 0) {
          let getWalletData: any = await OrderService.getWallerData(Number(userId));
          let walletBalance = 0
          if (getWalletData?.success && getWalletData?.data) {
            if (getWalletData?.data?.total_amount > 0) {
              walletBalance = getWalletData?.data?.total_amount;
            }
          }

          const createOrderWallet = await prisma.orderWallet.create({
            data: {
              order_id: orderId,
              amount: deduct_from_wellet,
            },
          });

          if (createOrderWallet?.id) {
            await prisma.wallet.updateMany({
              where: {
                user_id: userId,
              },
              data: {
                total_amount: (walletBalance) - (+deduct_from_wellet),
              },
            });

            const orderWallet = await prisma.orderWallet.findFirst({
              where: {
                order_id: orderId,
              },
              select: {
                id: true,
              },
            });

            await prisma.walletTransaction.create({
              data: {
                amount: deduct_from_wellet,
                current_amount: (walletBalance) - (+deduct_from_wellet),
                user_id: userId,
                created_at: new Date(),
                transaction_type: "DEBIT",
                remarks: `Debited (#${orderId})`,
                platform_order_id: `${orderId}`,
                platform: `store`,
                order_wallet_id: orderWallet?.id,
              },
            });
          }
        }

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        if (serviceRes?.success && serviceRes?.data) {
          if (
            serviceRes.data?.finalToken &&
            serviceRes?.data?.finalToken != null
          ) {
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
            let userTokenData: any = await UserService.userTokenCount(userId);

            let userTokenCount = 0;
            if (userTokenData?.success && userTokenData?.data) {
              userTokenCount = +userTokenData?.data;
            }

            if (userTokenCount) {
              let updateUserToken: any = await UserService.updateUserToken(
                userId,
                req?.cookies?.token,
                serviceRes.data?.finalToken,
                expire_date
              );

              if (updateUserToken?.success && updateUserToken?.data) {
                res.set(
                  "Set-Cookie",
                  cookie.serialize("token", serviceRes.data?.finalToken, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
                    // secure: true,
                    sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                    // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
                    maxAge: parseInt(`${differenceInSeconds}`, 10),
                    path: "/", //cookie valid for whole site
                    domain: process.env.COOKIE_DOMAIN
                  })
                );
              }
            } else {
              let addUserToken: any = await UserService.addUserToken(
                userId,
                serviceRes.data?.finalToken,
                expire_date
              );

              if (addUserToken?.success && addUserToken?.data) {
                res.set(
                  "Set-Cookie",
                  cookie.serialize("token", serviceRes.data?.finalToken, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
                    // secure: true,
                    sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                    // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
                    maxAge: parseInt(`${differenceInSeconds}`, 10),
                    path: "/", //cookie valid for whole site
                    domain: process.env.COOKIE_DOMAIN
                  })
                );
              }
            }
          }
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });

        if (updatedData) {
          const getOrderedItems: any =
            await OrderService.getOrderedItemsByOrderId(orderId);

          const getCouponData: any = await OrderService.getCouponDataByOrderId(
            orderId
          );

          let parseData = JSON.parse(updatedData);
          const shipping = await prisma.userShippingAddress.findFirst({
            where: {
              id: shipping_id
            },
            select: {
              meta_data: true
            }
          })
          const shipping_address = JSON.parse(shipping?.meta_data ? shipping?.meta_data : "");

          resData = {
            ...parseData,
            ...getOrderedItems?.data,
            ...getCouponData?.data,
            // shipping_address: shipping_address
            // apiResponse
          };
          __success("Order Status is updated", resData, res, false);

          await OrderService.sendOnlinePaymentOrderMailWithWA({
            orderId: +orderId,
          });

        } else {
          return __success("Order Status is updated", resData, res, false);
        }
      }
      // res.status(400).json({ success: false });

    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async Order(req: Request, res: Response) {
    try {
      const dto = req?.body as CreateOrderDto;
      const userId: number = res?.locals?.userData?.id;

      let os = "";
      let deviceType = "";
      let browser = ""
      let browser_version = ""
      let userAgent = "";

      const device_info = dto?.device_info
      if (device_info) {
        os = device_info?.os;
        deviceType = device_info?.device_type;
        browser = device_info?.browser;
        userAgent = device_info?.userAgent
      } else {
        userAgent = req.headers['user-agent'] ?? "";
        const parser = new UAParser(userAgent);
        os = parser.getOS().name ?? "";
        let device = parser.getDevice().type ?? "";
        deviceType = device || 'desktop';
        browser = parser.getBrowser().name ?? ""
        browser_version = parser.getBrowser().version ?? ""
      }

      const deviceInfo = {
        os_name: os,
        device_type: deviceType,
        browser_name: browser,
        browser_version: browser_version,
        user_agent: userAgent,
      };

      const serviceRes: any = await OrderService.OrderService(BigInt(userId), dto, deviceInfo);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("Order placed successfully.", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async createOrder(req: Request, res: Response) {
    // JSON.parse(req?.body?.new_categories)
    // console.log("req:: ",req.body , req?.files);return;
    try {
      const userId: number = res?.locals?.userData?.id;
      // console.log('userId: ', res?.locals?.userData)

      const checkCartHoldingItems: any =
        await OrderService.checkCartHoldingItems(BigInt(userId));

      // console.log('check: ', checkCartHoldingItems);
      // data: { productIds: [ 133 ], productVariationIds: [ 30, 31 ] },

      if (
        (checkCartHoldingItems?.success &&
          checkCartHoldingItems?.data?.productIds &&
          checkCartHoldingItems?.data?.productIds?.length) ||
        (checkCartHoldingItems?.success &&
          checkCartHoldingItems?.data?.productVariationIds &&
          checkCartHoldingItems?.data?.productVariationIds?.length)
      ) {
        if (isEmptyObject(req?.body?.shipping)) {
          __error("Order is failed. Please provide shipping address!", res);
        } else {
          // let usermanage = await OrderService.manageUser(userId, req?.body?.shipping)

          const payment_method = req?.body?.payment_method.toLowerCase();
          const wallet_balance = req?.body?.wallet_balance
            ? req?.body?.wallet_balance
            : false;
          let walletBalance = 0;
          if (wallet_balance) {
            let getWalletData: serviceResponse =
              await OrderService.getWallerData(userId);

            if (getWalletData?.success && getWalletData?.data) {
              if (getWalletData?.data?.total_amount > 0) {
                walletBalance = getWalletData?.data?.total_amount;
              }
            }
          }

          if (payment_method) {
            if (payment_method === "cod") {
              const serviceRes: any = await OrderService.createOrderService({
                ...req?.body,
                userId,
              });

              if (serviceRes?.success === true) {
                let orderId = serviceRes?.data?.id;
                let data = req?.body;
                console.log("data:", req?.body?.shipping);
                let items = req?.body?.line_items;
                let totalItem = items.length;
                let shipping_total = 0;
                let net_total = 0;
                let resItems = [];
                let insertedOrderItems = [];

                for (let item of items) {
                  if (item?.variation_id) {
                    if (
                      checkCartHoldingItems?.success &&
                      checkCartHoldingItems?.data?.productVariationIds &&
                      checkCartHoldingItems?.data?.productVariationIds.includes(
                        +item?.variation_id
                      )
                    ) {
                      let productData: any =
                        await OrderService.getProVariationData(
                          item?.variation_id
                        );

                      // let sale_price = productData?.data?.sale_price;
                      // let discount_amount = +productData?.data?.discount_amount;

                      let itemData: any = await OrderService.addOrderItem({
                        ...item,
                        productName: productData?.data?.product?.name,
                        orderId,
                      });

                      let order_item_id = itemData?.data?.order_item_id;
                      let variation_id = item?.variation_id
                        ? item?.variation_id
                        : null;

                      insertedOrderItems.push({
                        order_item_id,
                        product_id: item?.product_id,
                        variation_id,
                        p_qty: item?.quantity,
                      });
                      // let gross_revenue = +productData?.data?.price;

                      // if (
                      //   sale_price != null &&
                      //   sale_price != "" &&
                      //   sale_price != undefined
                      // ) {
                      //   if (+sale_price > +discount_amount) {
                      //     gross_revenue = +sale_price;
                      //   } else if (+sale_price < +discount_amount) {
                      //     gross_revenue = +discount_amount;
                      //   }
                      // } else {
                      //   if (discount_amount > 0) {
                      //     gross_revenue = +discount_amount;
                      //   }
                      // }

                      // net_total += gross_revenue * +item?.quantity;
                      net_total += +((productData?.data?.price) * +(item?.quantity)).toFixed(2);

                      // if (productData?.data?.price < 500) {
                      //     gross_revenue += 50;
                      //     shipping_total += 50;
                      // }

                      const lookupData = {
                        order_item_id,
                        product_id: item?.product_id,
                        variation_id,
                        p_qty: item?.quantity,
                        // p_net_revenue: productData?.data?.price,

                        // p_net_revenue: `${gross_revenue}`,
                        // p_gross_revenue: `${gross_revenue}`,

                        p_net_revenue: `${productData?.data?.price}`,
                        p_gross_revenue: `${productData?.data?.price}`,
                        coupon_amount: `0`,
                        // shipping_amount: `50`,
                        shipping_amount: `0`,
                      };

                      resItems.push({
                        name: productData?.data?.product?.name,
                        quantity: item?.quantity,
                        slug: productData?.data?.product?.slug,
                        product_id: productData?.data?.product?.id,
                        order_item_id,
                        image:
                          productData?.data?.product?.images &&
                            productData?.data?.product?.images.length
                            ? productData?.data?.product?.images[0]
                            : null,
                        price: productData?.data?.price,
                        // price: gross_revenue,
                        sale_price: productData.data.sale_price,
                        discount_amount: productData.data.discount_amount,
                        // total_product_amount: gross_revenue * +item?.quantity,
                        total_product_amount: productData?.data?.price * +item?.quantity,
                      });

                      await OrderService.addProductLookup(lookupData);
                    } else {
                      totalItem = totalItem - 1;
                    }
                  } else {
                    if (
                      checkCartHoldingItems?.success &&
                      checkCartHoldingItems?.data?.productIds &&
                      checkCartHoldingItems?.data?.productIds.includes(
                        +item?.product_id
                      )
                    ) {
                      let productData: any = await OrderService.getProductData(
                        item?.product_id
                      );

                      // let sale_price = productData?.data?.sale_price;
                      // let discount_amount = +productData?.data?.discount_amount;

                      let itemData: any = await OrderService.addOrderItem({
                        ...item,
                        productName: productData?.data?.name,
                        orderId,
                      });

                      let order_item_id = itemData?.data?.order_item_id;
                      let variation_id = item?.variation_id
                        ? item?.variation_id
                        : null;

                      insertedOrderItems.push({
                        order_item_id,
                        product_id: item?.product_id,
                        variation_id,
                        p_qty: item?.quantity,
                      });


                      // let gross_revenue = +productData?.data?.price;

                      // if (
                      //   sale_price != null &&
                      //   sale_price != "" &&
                      //   sale_price != undefined
                      // ) {
                      //   if (+sale_price > +discount_amount) {
                      //     gross_revenue = +sale_price;
                      //   } else if (+sale_price < +discount_amount) {
                      //     gross_revenue = +discount_amount;
                      //   }
                      // } else {
                      //   if (discount_amount > 0) {
                      //     gross_revenue = +discount_amount;
                      //   }
                      // }

                      // net_total += gross_revenue * +item?.quantity;
                      net_total += +((productData?.data?.price) * +(item?.quantity)).toFixed(2);

                      // if (productData?.data?.price < 500) {
                      //     gross_revenue += 50;
                      //     shipping_total += 50;
                      // }

                      const lookupData = {
                        order_item_id,
                        product_id: item?.product_id,
                        variation_id,
                        p_qty: item?.quantity,
                        // p_net_revenue: productData?.data?.price,

                        // p_net_revenue: `${gross_revenue}`,
                        // p_gross_revenue: `${gross_revenue}`,

                        p_net_revenue: `${productData?.data?.price}`,
                        p_gross_revenue: `${productData?.data?.price}`,

                        coupon_amount: `0`,
                        // shipping_amount: `50`,
                        shipping_amount: `0`,
                      };

                      resItems.push({
                        name: productData?.data?.name,
                        product_id: productData?.data?.id,
                        order_item_id,
                        slug: productData?.data?.slug,
                        image:
                          productData?.data?.images &&
                            productData?.data?.images.length
                            ? productData?.data?.images[0]
                            : null,
                        quantity: item?.quantity,
                        price: productData?.data?.price,
                        // price: gross_revenue,
                        sale_price: productData.data.sale_price,
                        discount_amount: productData.data.discount_amount,
                        // total_product_amount: gross_revenue * +item?.quantity,
                        total_product_amount: productData?.data?.price * +item?.quantity,
                      });

                      await OrderService.addProductLookup(lookupData);
                    } else {
                      totalItem = totalItem - 1;
                    }
                  }
                }
                // for (let item of items) {
                //   if (item?.variation_id) {
                //     if (
                //       checkCartHoldingItems?.success &&
                //       checkCartHoldingItems?.data?.productVariationIds &&
                //       checkCartHoldingItems?.data?.productVariationIds.includes(
                //         +item?.variation_id
                //       )
                //     ) {
                //       let productData: any =
                //         await OrderService.getProVariationData(
                //           item?.variation_id
                //         );

                //       let sale_price = productData?.data?.sale_price;
                //       let discount_amount = +productData?.data?.discount_amount;

                //       let itemData: any = await OrderService.addOrderItem({
                //         ...item,
                //         productName: productData?.data?.product?.name,
                //         orderId,
                //       });

                //       let order_item_id = itemData?.data?.order_item_id;
                //       let variation_id = item?.variation_id
                //         ? item?.variation_id
                //         : null;
                //       let gross_revenue = +productData?.data?.price;

                //       if (
                //         sale_price != null &&
                //         sale_price != "" &&
                //         sale_price != undefined
                //       ) {
                //         if (+sale_price > +discount_amount) {
                //           gross_revenue = +sale_price;
                //         } else if (+sale_price < +discount_amount) {
                //           gross_revenue = +discount_amount;
                //         }
                //       } else {
                //         if (discount_amount > 0) {
                //           gross_revenue = +discount_amount;
                //         }
                //       }

                //       net_total += gross_revenue * +item?.quantity;
                //       // net_total += +(productData?.data?.price) * +(item?.quantity);

                //       // if (productData?.data?.price < 500) {
                //       //     gross_revenue += 50;
                //       //     shipping_total += 50;
                //       // }

                //       const lookupData = {
                //         order_item_id,
                //         product_id: item?.product_id,
                //         variation_id,
                //         p_qty: item?.quantity,
                //         // p_net_revenue: productData?.data?.price,
                //         p_net_revenue: `${gross_revenue}`,
                //         p_gross_revenue: `${gross_revenue}`,
                //         coupon_amount: `0`,
                //         // shipping_amount: `50`,
                //         shipping_amount: `0`,
                //       };

                //       resItems.push({
                //         name: productData?.data?.product?.name,
                //         slug: productData?.data?.product?.slug,
                //         image:
                //           productData?.data?.product?.images &&
                //             productData?.data?.product?.images.length
                //             ? productData?.data?.product?.images[0]
                //             : null,
                //         quantity: item?.quantity,
                //         // price: productData?.data?.price
                //         price: gross_revenue,
                //         total_product_amount: gross_revenue * +item?.quantity,
                //       });

                //       await OrderService.addProductLookup(lookupData);
                //     } else {
                //       totalItem = totalItem - 1;
                //     }
                //   } else {
                //     if (
                //       checkCartHoldingItems?.success &&
                //       checkCartHoldingItems?.data?.productIds &&
                //       checkCartHoldingItems?.data?.productIds.includes(
                //         +item?.product_id
                //       )
                //     ) {
                //       let productData: any = await OrderService.getProductData(
                //         item?.product_id
                //       );

                //       let sale_price = productData?.data?.sale_price;
                //       let discount_amount = +productData?.data?.discount_amount;

                //       let itemData: any = await OrderService.addOrderItem({
                //         ...item,
                //         productName: productData?.data?.name,
                //         orderId,
                //       });

                //       let order_item_id = itemData?.data?.order_item_id;
                //       let variation_id = item?.variation_id
                //         ? item?.variation_id
                //         : null;
                //       let gross_revenue = +productData?.data?.price;

                //       if (
                //         sale_price != null &&
                //         sale_price != "" &&
                //         sale_price != undefined
                //       ) {
                //         if (+sale_price > +discount_amount) {
                //           gross_revenue = +sale_price;
                //         } else if (+sale_price < +discount_amount) {
                //           gross_revenue = +discount_amount;
                //         }
                //       } else {
                //         if (discount_amount > 0) {
                //           gross_revenue = +discount_amount;
                //         }
                //       }

                //       net_total += gross_revenue * +item?.quantity;

                //       // net_total += +(productData?.data?.price) * +(item?.quantity);

                //       // if (productData?.data?.price < 500) {
                //       //     gross_revenue += 50;
                //       //     shipping_total += 50;
                //       // }

                //       const lookupData = {
                //         order_item_id,
                //         product_id: item?.product_id,
                //         variation_id,
                //         p_qty: item?.quantity,
                //         // p_net_revenue: productData?.data?.price,
                //         p_net_revenue: `${gross_revenue}`,
                //         p_gross_revenue: `${gross_revenue}`,
                //         coupon_amount: `0`,
                //         // shipping_amount: `50`,
                //         shipping_amount: `0`,
                //       };

                //       resItems.push({
                //         name: productData?.data?.name,
                //         quantity: item?.quantity,
                //         slug: productData?.data?.slug,
                //         image:
                //           productData?.data?.images &&
                //             productData?.data?.images.length
                //             ? productData?.data?.images[0]
                //             : null,
                //         // price: productData?.data?.price
                //         price: gross_revenue,
                //         total_product_amount: gross_revenue * +item?.quantity,
                //       });

                //       await OrderService.addProductLookup(lookupData);
                //     } else {
                //       totalItem = totalItem - 1;
                //     }
                //   }
                // }

                console.log('resItems::===========> ', resItems);
                console.log('insertedOrderItems::===========> ', insertedOrderItems);


                // #################################### Buy x & Get y ###########################################

                let buy_get_qtys = await OrderService.fetchBuyGetQtysList();
                // discount with buy x get y
                // let buy_get_qtys = [
                //     { buy_qty: 3, get_qty: 1, inList: [105, 126, 1168], outList: [1168] },
                //     { buy_qty: 6, get_qty: 2, inList: [105, 126, 1168], outList: [105, 126] }
                // ];
                console.log('buy -----create 2 ==============> ', buy_get_qtys);

                let buyGetTotalPrice = 0;
                let total_product_qty = 0;
                let total_applicable_buy_product = 0;
                let total_applicable_get_product = 0;
                let total_buy_qty = 0;
                let isBuyGet = 0;

                if (buy_get_qtys && buy_get_qtys?.length) {
                  for (let buyGet of buy_get_qtys) {
                    // buy x get y .............

                    total_buy_qty = buyGet?.buy_qty;
                    total_applicable_buy_product = 0;
                    total_product_qty = 0;
                    total_applicable_get_product = buyGet?.get_qty;

                    // let inList = [105, 126, 1168];
                    // let outList = [1168];

                    // Convert outList and inList to arrays of integers
                    let outListInts =
                      buyGet?.outList.map((element: any) => Number(element)) || [];
                    let inListInts =
                      buyGet?.inList.map((element: any) => Number(element)) || [];

                    // Filter inList to exclude elements present in outList
                    let filterInList = inListInts.filter(
                      (element: any) => !outListInts.includes(element)
                    );

                    // let filterInList = buyGet?.inList.filter((element: any) => !buyGet?.outList.includes(+element));
                    console.log("filterInList", filterInList, buyGet);
                    console.log('resItems ==========> COD =: ', resItems)

                    let filteredProductList = resItems.filter((element: any) =>
                      filterInList.includes(+element?.product_id.toString())
                    );

                    // total product quantity...
                    for (let productQty of filteredProductList) {
                      total_product_qty += +productQty?.quantity;
                    }

                    // let filteredProductIds = inList.filter((element: any) => !outList.includes(element));
                    console.log("filteredProductList ", filteredProductList);

                    while (total_product_qty > total_buy_qty) {
                      total_applicable_buy_product++;
                      isBuyGet++;
                      total_buy_qty += buyGet?.buy_qty;
                    }

                    total_applicable_get_product *=
                      total_applicable_buy_product;

                    console.log(
                      "total_applicable_discount:",
                      total_applicable_buy_product,
                      total_applicable_get_product,
                      filteredProductList?.length
                    );

                    filteredProductList.sort(
                      (a: any, b: any) => +a.price - +b.price
                    );
                    console.log("productLIst: ", filteredProductList);

                    let count = 1;
                    let buyGetPrice = 0;
                    let temp_total_applicable_get_product =
                      total_applicable_get_product;

                    if (total_applicable_get_product > 0) {
                      for (let item of filteredProductList) {
                        buyGetPrice = 0;

                        if (count <= total_applicable_get_product) {
                          console.log(
                            " p q: ",
                            item?.quantity,
                            "count: ",
                            count
                          );

                          let total_item_discount =
                            item?.quantity - temp_total_applicable_get_product;
                          if (total_item_discount <= 0) {
                            //calculate sales amount.....
                            let sale_price = item?.sale_price;
                            let discount_amount = item?.discount_amount
                              ? +item?.discount_amount
                              : 0;
                            let final_sale_price = 0;

                            console.log("sale_price ", sale_price);
                            console.log("discount_amount ", discount_amount);

                            if (
                              sale_price != null &&
                              sale_price != "" &&
                              sale_price != undefined
                            ) {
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

                            console.log("final_sale_price ", final_sale_price);
                            buyGetPrice =
                              +final_sale_price == 0
                                ? +item?.price
                                : +final_sale_price;
                            console.log("sale---1");
                            item.sale_price = "";
                            console.log("buuuuuuuuuuu: 5", buyGetPrice);
                            // buyGetPrice = 0;


                            // ############ update Lookup data ##############
                            let updated_gross_revenue =
                              +final_sale_price == 0
                                ? +item?.price
                                : +final_sale_price;


                            resItems.forEach((product: any) => {
                              if (product.product_id == item.product_id) {
                                product.price = updated_gross_revenue;
                                // sale_price: productData.data.sale_price,
                                // discount_amount: productData.data.discount_amount,
                                product.total_product_amount = updated_gross_revenue * +item?.quantity;
                                product.promotional_discount_applicable_qty = +item?.quantity;
                                product.promotional_discount_amount = +buyGetPrice;
                              }
                            });

                            const updateLookupData = {
                              order_item_id: item?.order_item_id,
                              product_id: item?.product_id,
                              p_net_revenue: `${updated_gross_revenue}`,
                              p_gross_revenue: `${updated_gross_revenue}`,
                              promotional_discount_applicable_qty: +item?.quantity,
                              promotional_discount_amount: +buyGetPrice
                            };
                            console.log('updateLookupData 3=======> ', updateLookupData);
                            await OrderService.updateProductLookup(updateLookupData);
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
                            let final_sale_price = 0;

                            if (
                              sale_price != null &&
                              sale_price != "" &&
                              sale_price != undefined
                            ) {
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

                            buyGetPrice =
                              +final_sale_price == 0
                                ? +item?.price *
                                (+item?.quantity - +not_applicable_qty)
                                : +final_sale_price *
                                (+item?.quantity - +not_applicable_qty);
                            console.log("buuuuuuuuuuu: 88", buyGetPrice);

                            console.log("item?.quantity: ", item?.quantity);
                            console.log(
                              "total_applicable_get_product: ",
                              temp_total_applicable_get_product
                            );
                            console.log(
                              "not_applicable_qty: ",
                              not_applicable_qty
                            );

                            console.log("sale---2");
                            item.sale_price = "";


                            // ############ update Lookup data ##############
                            let updated_gross_revenue =
                              +final_sale_price == 0
                                ? +item?.price
                                : +final_sale_price;

                            resItems.forEach((product: any) => {
                              if (product.product_id == item.product_id) {
                                product.price = updated_gross_revenue;
                                // sale_price: productData.data.sale_price,
                                // discount_amount: productData.data.discount_amount,
                                product.total_product_amount = updated_gross_revenue * +item?.quantity;
                                product.promotional_discount_applicable_qty = +item?.quantity - +not_applicable_qty;
                                product.promotional_discount_amount = +buyGetPrice;
                              }
                            });

                            const updateLookupData = {
                              order_item_id: item?.order_item_id,
                              product_id: item?.product_id,
                              p_net_revenue: `${updated_gross_revenue}`,
                              p_gross_revenue: `${updated_gross_revenue}`,
                              promotional_discount_applicable_qty: +item?.quantity - +not_applicable_qty,
                              promotional_discount_amount: +buyGetPrice
                            };
                            console.log('updateLookupData 4=======> ', updateLookupData);
                            await OrderService.updateProductLookup(updateLookupData);
                          }

                          temp_total_applicable_get_product -= +item?.quantity;
                          count += +item?.quantity;
                        } else {
                          console.log("sale---3");
                          item.sale_price = "";
                          console.log("other->>>>>>>777", item?.quantity);
                        }

                        buyGetTotalPrice += +buyGetPrice;
                      }

                      for (let item of resItems) {
                        if (
                          !filterInList.includes(+item?.product_id.toString())
                        ) {
                          item.sale_price = "";
                        }
                      }
                    }
                  }
                }

                // #################################### Buy x & Get y End ###########################################

                if (isBuyGet > 0) {
                  if (+(+net_total - +buyGetTotalPrice) < 500) {
                    shipping_total += 50;
                  }
                } else {
                  net_total = 0;
                  for (let item of insertedOrderItems) {
                    if (item?.variation_id) {
                      let productData: any =
                        await OrderService.getProVariationData(
                          item?.variation_id
                        );

                      let sale_price = productData?.data?.sale_price;
                      let discount_amount = +productData?.data?.discount_amount;

                      // let itemData: any = await OrderService.addOrderItem({
                      //   ...item,
                      //   productName: productData?.data?.product?.name,
                      //   orderId,
                      // });

                      let order_item_id = item?.order_item_id;
                      let variation_id = item?.variation_id
                        ? item?.variation_id
                        : null;
                      let gross_revenue = +productData?.data?.price;

                      if (
                        sale_price != null &&
                        sale_price != "" &&
                        sale_price != undefined
                      ) {
                        if (+sale_price > +discount_amount) {
                          gross_revenue = +sale_price;
                        } else if (+sale_price < +discount_amount) {
                          gross_revenue = +discount_amount;
                        }
                      } else {
                        if (discount_amount > 0) {
                          gross_revenue = +discount_amount;
                        }
                      }

                      net_total += gross_revenue * +item?.p_qty;
                      // net_total += +(productData?.data?.price) * +(item?.quantity);

                      // if (productData?.data?.price < 500) {
                      //     gross_revenue += 50;
                      //     shipping_total += 50;
                      // }

                      resItems.forEach((product: any) => {
                        if (product.product_id == item.product_id) {
                          product.price = gross_revenue;
                          // sale_price: productData.data.sale_price,
                          // discount_amount: productData.data.discount_amount,
                          product.total_product_amount = gross_revenue * +item?.p_qty;
                        }
                      });

                      const updateLookupData = {
                        order_item_id,
                        product_id: item?.product_id,
                        variation_id,
                        p_net_revenue: `${gross_revenue}`,
                        p_gross_revenue: `${gross_revenue}`,
                      };
                      console.log('updateLookupData discount variation 4 cod =======> ', updateLookupData);
                      await OrderService.updateProductDiscountVariationLookup(updateLookupData);

                    } else {
                      // console.log("checkCartHoldingItems?.data", checkCartHoldingItems?.data, "item?.product_id", +(item?.product_id));
                      let productData: any = await OrderService.getProductData(
                        item?.product_id
                      );

                      let sale_price = productData?.data?.sale_price;
                      let discount_amount = +productData?.data?.discount_amount;


                      let order_item_id = item?.order_item_id;
                      let variation_id = item?.variation_id
                        ? item?.variation_id
                        : null;
                      let gross_revenue = +productData?.data?.price;

                      if (
                        sale_price != null &&
                        sale_price != "" &&
                        sale_price != undefined
                      ) {
                        if (+sale_price > +discount_amount) {
                          gross_revenue = +sale_price;
                        } else if (+sale_price < +discount_amount) {
                          gross_revenue = +discount_amount;
                        }
                      } else {
                        if (discount_amount > 0) {
                          gross_revenue = +discount_amount;
                        }
                      }

                      net_total += gross_revenue * +item?.p_qty;
                      // net_total += +(productData?.data?.price) * +(item?.quantity);

                      // if (productData?.data?.price < 500) {
                      //     gross_revenue += 50;
                      //     shipping_total += 50;
                      // }

                      resItems.forEach((product: any) => {
                        if (product.product_id == item.product_id) {
                          product.price = gross_revenue;
                          // sale_price: productData.data.sale_price,
                          // discount_amount: productData.data.discount_amount,
                          product.total_product_amount = gross_revenue * +item?.p_qty;
                        }
                      });

                      const updateLookupData = {
                        order_item_id,
                        product_id: item?.product_id,
                        variation_id,
                        p_net_revenue: `${gross_revenue}`,
                        p_gross_revenue: `${gross_revenue}`,
                      };
                      console.log('updateLookupData discount 5 cod =======> ', updateLookupData);
                      await OrderService.updateProductDiscountLookup(updateLookupData);
                    }
                  }

                  if (net_total < 500) {
                    shipping_total += 50;
                  }
                }

                const orderRes: any = await OrderService.addOrderStatus({
                  ...data,
                  resItems,
                  orderId,
                  coupon_id: +req?.body?.coupon_id,
                  num_items_slod: totalItem,
                  net_total: (isBuyGet > 0) ? +(+net_total - +buyGetTotalPrice) : net_total,
                  walletBalance,
                  isWallet: wallet_balance,
                  shipping_total,
                  // total_sales: +(+(net_total) + +(shipping_total)),
                  total_sales: (isBuyGet > 0) ? +(+net_total - +buyGetTotalPrice) : +net_total,
                  userId,
                });
                // serviceRes.data['id'] = serviceRes.data['id'].toString();

                if (orderRes?.error) {
                  __error(orderRes?.error, res);
                }

                if (orderRes?.success && orderRes?.data) {
                  if (
                    orderRes.data?.finalToken &&
                    orderRes?.data?.finalToken != null
                  ) {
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
                    let userTokenData: any = await UserService.userTokenCount(
                      userId
                    );

                    let userTokenCount = 0;
                    if (userTokenData?.success && userTokenData?.data) {
                      userTokenCount = +userTokenData?.data;
                    }

                    if (userTokenCount) {
                      let updateUserToken: any =
                        await UserService.updateUserToken(
                          userId,
                          req?.cookies?.token,
                          orderRes.data?.finalToken,
                          expire_date
                        );

                      if (updateUserToken?.success && updateUserToken?.data) {
                        res.set(
                          "Set-Cookie",
                          cookie.serialize("token", orderRes.data?.finalToken, {
                            httpOnly: true,
                            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
                            // secure: true,
                            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                            // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
                            maxAge: parseInt(`${differenceInSeconds}`, 10),
                            path: "/", //cookie valid for whole site
                            domain: process.env.COOKIE_DOMAIN
                          })
                        );
                      }
                    } else {
                      let addUserToken: any = await UserService.addUserToken(
                        userId,
                        orderRes.data?.finalToken,
                        expire_date
                      );

                      if (addUserToken?.success && addUserToken?.data) {
                        res.set(
                          "Set-Cookie",
                          cookie.serialize("token", orderRes.data?.finalToken, {
                            httpOnly: true,
                            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
                            // secure: true,
                            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                            // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
                            maxAge: parseInt(`${differenceInSeconds}`, 10),
                            path: "/", //cookie valid for whole site
                            domain: process.env.COOKIE_DOMAIN
                          })
                        );
                      }
                    }
                  }
                }

                const updatedData = JSON.stringify(
                  orderRes?.data,
                  (_key, value) => {
                    return typeof value === "bigint"
                      ? (value = value.toString())
                      : value;
                  }
                );

                __success(
                  "Order Response",
                  JSON.parse(updatedData),
                  res,
                  false
                );
              } else {
                __error("something went to wrong", res);
              }
            } else if (payment_method === "razorpay") {
              const serviceRes: any = await OrderService.createOrderService({
                ...req?.body,
                userId,
              });

              if (serviceRes?.success === true) {
                let orderId = serviceRes?.data?.id;
                let data = req?.body;
                let items = req?.body?.line_items;
                let totalItem = items.length;
                let shipping_total = 0;
                let net_total = 0;
                let resItems = [];

                for (let item of items) {
                  if (item?.variation_id) {
                    if (
                      checkCartHoldingItems?.success &&
                      checkCartHoldingItems?.data?.productVariationIds &&
                      checkCartHoldingItems?.data?.productVariationIds.includes(
                        +item?.variation_id
                      )
                    ) {
                      let productData: any =
                        await OrderService.getProVariationData(
                          item?.variation_id
                        );

                      let sale_price = productData?.data?.sale_price;
                      let discount_amount = +productData?.data?.discount_amount;

                      let itemData: any = await OrderService.addOrderItem({
                        ...item,
                        productName: productData?.data?.product?.name,
                        orderId,
                      });

                      let order_item_id = itemData?.data?.order_item_id;
                      let variation_id = item?.variation_id
                        ? item?.variation_id
                        : null;
                      let gross_revenue = +productData?.data?.price;

                      if (
                        sale_price != null &&
                        sale_price != "" &&
                        sale_price != undefined
                      ) {
                        if (+sale_price > +discount_amount) {
                          gross_revenue = +sale_price;
                        } else if (+sale_price < +discount_amount) {
                          gross_revenue = +discount_amount;
                        }
                      } else {
                        if (discount_amount > 0) {
                          gross_revenue = +discount_amount;
                        }
                      }

                      net_total += gross_revenue * +item?.quantity;
                      // net_total += +(productData?.data?.price) * +(item?.quantity);

                      // if (productData?.data?.price < 500) {
                      //     gross_revenue += 50;
                      //     shipping_total += 50;
                      // }

                      const lookupData = {
                        order_item_id,
                        product_id: item?.product_id,
                        variation_id,
                        p_qty: item?.quantity,
                        // p_net_revenue: productData?.data?.price,
                        p_net_revenue: `${gross_revenue}`,
                        p_gross_revenue: `${gross_revenue}`,
                        coupon_amount: `0`,
                        // shipping_amount: `50`,
                        shipping_amount: `0`,
                      };

                      resItems.push({
                        name: productData?.data?.product?.name,
                        quantity: item?.quantity,
                        slug: productData?.data?.product?.slug,
                        image:
                          productData?.data?.product?.images &&
                            productData?.data?.product?.images.length
                            ? productData?.data?.product?.images[0]
                            : null,
                        // price: productData?.data?.price
                        price: gross_revenue,
                        total_product_amount: gross_revenue * +item?.quantity,
                      });

                      await OrderService.addProductLookup(lookupData);
                    } else {
                      totalItem = totalItem - 1;
                    }
                  } else {
                    // console.log("checkCartHoldingItems?.data", checkCartHoldingItems?.data, "item?.product_id", +(item?.product_id));
                    if (
                      checkCartHoldingItems?.success &&
                      checkCartHoldingItems?.data?.productIds &&
                      checkCartHoldingItems?.data?.productIds?.includes(
                        +item?.product_id
                      )
                    ) {
                      let productData: any = await OrderService.getProductData(
                        item?.product_id
                      );

                      let sale_price = productData?.data?.sale_price;
                      let discount_amount = +productData?.data?.discount_amount;

                      let itemData: any = await OrderService.addOrderItem({
                        ...item,
                        productName: productData?.data?.name,
                        orderId,
                      });

                      let order_item_id = itemData?.data?.order_item_id;
                      let variation_id = item?.variation_id
                        ? item?.variation_id
                        : null;
                      let gross_revenue = +productData?.data?.price;

                      if (
                        sale_price != null &&
                        sale_price != "" &&
                        sale_price != undefined
                      ) {
                        if (+sale_price > +discount_amount) {
                          gross_revenue = +sale_price;
                        } else if (+sale_price < +discount_amount) {
                          gross_revenue = +discount_amount;
                        }
                      } else {
                        if (discount_amount > 0) {
                          gross_revenue = +discount_amount;
                        }
                      }

                      net_total += gross_revenue * +item?.quantity;
                      // net_total += +(productData?.data?.price) * +(item?.quantity);

                      // if (productData?.data?.price < 500) {
                      //     gross_revenue += 50;
                      //     shipping_total += 50;
                      // }

                      const lookupData = {
                        order_item_id,
                        product_id: item?.product_id,
                        variation_id,
                        p_qty: item?.quantity,
                        // p_net_revenue: productData?.data?.price,
                        p_net_revenue: `${gross_revenue}`,
                        p_gross_revenue: `${gross_revenue}`,
                        coupon_amount: `0`,
                        // shipping_amount: `50`,
                        shipping_amount: `0`,
                      };

                      resItems.push({
                        name: productData?.data?.name,
                        slug: productData?.data?.slug,
                        image:
                          productData?.data?.images &&
                            productData?.data?.images.length
                            ? productData?.data?.images[0]
                            : null,
                        quantity: item?.quantity,
                        // price: productData?.data?.price
                        price: gross_revenue,
                        total_product_amount: gross_revenue * +item?.quantity,
                      });

                      await OrderService.addProductLookup(lookupData);
                    } else {
                      totalItem = totalItem - 1;
                    }
                  }
                }

                if (net_total < 500) {
                  shipping_total += 50;
                }

                const orderRes: any = await OrderService.addOrderStatus({
                  ...data,
                  resItems,
                  orderId,
                  coupon_id: +req?.body?.coupon_id,
                  num_items_slod: totalItem,
                  net_total,
                  walletBalance,
                  isWallet: wallet_balance,
                  shipping_total,
                  // total_sales: +(+(net_total) + +(shipping_total)),
                  total_sales: +net_total,
                  userId,
                });
                // serviceRes.data['id'] = serviceRes.data['id'].toString();
                const updatedData = JSON.stringify(
                  orderRes?.data,
                  (_key, value) => {
                    return typeof value === "bigint"
                      ? (value = value.toString())
                      : value;
                  }
                );
                // console.log('up: ', updatedData);

                var instance = new Razorpay({
                  key_id: process.env.RAZORPAY_KEY_ID!,
                  key_secret: process.env.RAZORPAY_KEY_SECRET!,
                });

                let razorpayOrderId = null;
                let options = JSON.parse(updatedData);
                console.log("options-pay: ", options);

                if (!isEmptyObject(options)) {
                  if (options?.amount == 0) {
                    __success("Order Res", options, res, false);
                  } else {
                    instance.orders.create(options, async (err, order) => {
                      // console.log(order);
                      razorpayOrderId = order?.id;
                      let stringOrderId = orderId.toString();

                      const addRazorpayOrderId: any =
                        await OrderService.addRezorpayOrderIdService(
                          razorpayOrderId,
                          orderId
                        );

                      if (addRazorpayOrderId?.success === true) {
                        __success(
                          "Order Id",
                          {
                            payment_method,
                            orderId: JSON.parse(stringOrderId),
                            razorpayOrderId: razorpayOrderId,
                            amount: options?.amount,
                            currency: options?.currency,
                          },
                          res,
                          false
                        );
                      } else {
                        __error("something went to wrong", res);
                      }
                    });
                  }
                } else {
                  __error("Sorry, order won't complete!", res);
                }

                // __success("Order Created Successfully", JSON.parse(updatedData), res, false);
              } else {
                __error("something went to wrong", res);
              }
            } else {
              __error("something went to wrong", res);
            }
          } else {
            __error("something went to wrong", res);
          }
        }
      } else {
        __error("Order is failed. Something went to be wrong.", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  async createOrderOp(req: Request, res: Response) {
    try {
      const options: any = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };
      let os = "";
      let deviceType = "";
      let browser = ""
      let browser_version = ""
      let userAgent = "";

      const device_info = req?.body?.device_info
      if (device_info) {
        os = device_info?.os;
        deviceType = device_info?.device_type;
        browser = device_info?.browser;
        userAgent = device_info?.userAgent
      } else {
        userAgent = req.headers['user-agent'] ?? "";
        const parser = new UAParser(userAgent);
        os = parser.getOS().name ?? "";
        let device = parser.getDevice().type ?? "";
        deviceType = device || 'desktop';
        browser = parser.getBrowser().name ?? ""
        browser_version = parser.getBrowser().version ?? ""
      }

      const deviceInfo = {
        os_name: os,
        device_type: deviceType,
        browser_name: browser,
        browser_version: browser_version,
        user_agent: userAgent,
      };

      const userId: number = res?.locals?.userData?.id;

      const checkCartHoldingItems: any =
        await OrderService.checkCartHoldingItems(BigInt(userId));

      if (
        (checkCartHoldingItems?.success &&
          checkCartHoldingItems?.data?.productIds &&
          checkCartHoldingItems?.data?.productIds?.length) ||
        (checkCartHoldingItems?.success &&
          checkCartHoldingItems?.data?.productVariationIds &&
          checkCartHoldingItems?.data?.productVariationIds?.length)
      ) {
        const shipping_id = req?.body?.shipping_id
        if (!shipping_id) {
          return __error("Order is failed. Please provide shipping address!", res);
        } else {
          // let usermanage = await OrderService.manageUser(userId, req?.body?.shipping)

          const payment_method = req?.body?.payment_method.toLowerCase();
          const wallet_balance = req?.body?.wallet_balance
            ? req?.body?.wallet_balance
            : false;
          let walletBalance = 0;
          if (wallet_balance) {
            let getWalletData: serviceResponse =
              await OrderService.getWallerData(userId);

            if (getWalletData?.success && getWalletData?.data) {
              if (getWalletData?.data?.total_amount > 0) {
                walletBalance = getWalletData?.data?.total_amount;
              }
            }
          }

          if (payment_method) {

            let items = req?.body?.line_items;
            let totalItem = items?.length;

            if (totalItem == null || totalItem == '') {
              return __error("something went to wrong. please try again", res);
            } else if (+(totalItem) <= 0) {
              return __error("something went to wrong. please try again", res);
            }
            else if (!validateLineItems(items)) {
              return __error("something went to wrong. please try again", res);
            }
            else {
              if (payment_method === "cod") {
                const serviceRes: any = await OrderService.createOrderService({
                  ...req?.body,
                  userId,
                });

                if (serviceRes?.success === true) {
                  let orderId = serviceRes?.data?.id;
                  let data = req?.body;
                  // console.log("data:", req?.body?.shipping);
                  let items = req?.body?.line_items;
                  let totalItem = items.length;
                  let shipping_total = 0;
                  let net_total = 0;
                  let resItems: any = [];
                  let insertedOrderItems = [];

                  for (let item of items) {
                    if (item?.variation_id) {
                      if (
                        checkCartHoldingItems?.success &&
                        checkCartHoldingItems?.data?.productVariationIds &&
                        checkCartHoldingItems?.data?.productVariationIds.includes(+item?.variation_id)) {
                        let productData: any =
                          await OrderService.getProVariationData(
                            item?.variation_id
                          );

                        // let sale_price = productData?.data?.sale_price;
                        // let discount_amount = +productData?.data?.discount_amount;

                        let itemData: any = await OrderService.addOrderItem({
                          ...item,
                          productName: productData?.data?.product?.name,
                          orderId,
                        });

                        let order_item_id = itemData?.data?.order_item_id;
                        let variation_id = item?.variation_id
                          ? item?.variation_id
                          : null;


                        insertedOrderItems.push({
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_qty: item?.quantity,
                        });

                        // let gross_revenue = +productData?.data?.price;

                        // if (
                        //   sale_price != null &&
                        //   sale_price != "" &&
                        //   sale_price != undefined
                        // ) {
                        //   if (+sale_price > +discount_amount) {
                        //     gross_revenue = +sale_price;
                        //   } else if (+sale_price < +discount_amount) {
                        //     gross_revenue = +discount_amount;
                        //   }
                        // } else {
                        //   if (discount_amount > 0) {
                        //     gross_revenue = +discount_amount;
                        //   }
                        // }

                        // net_total += gross_revenue * +item?.quantity;
                        net_total += +((+productData?.data?.price) * (+item?.quantity)).toFixed(2);

                        // if (productData?.data?.price < 500) {
                        //     gross_revenue += 50;
                        //     shipping_total += 50;
                        // }

                        const lookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_qty: item?.quantity,
                          // p_net_revenue: productData?.data?.price,

                          // p_net_revenue: `${gross_revenue}`,
                          // p_gross_revenue: `${gross_revenue}`,

                          p_net_revenue: `${productData?.data?.price}`,
                          p_gross_revenue: `${productData?.data?.price}`,
                          coupon_amount: `0`,
                          // shipping_amount: `50`,
                          shipping_amount: `0`,
                        };

                        resItems.push({
                          name: productData?.data?.product?.name,
                          quantity: item?.quantity,
                          slug: productData?.data?.product?.slug,
                          product_id: productData?.data?.product?.id,
                          order_item_id,
                          image:
                            productData?.data?.product?.images &&
                              productData?.data?.product?.images.length
                              ? productData?.data?.product?.images[0]
                              : null,
                          price: productData?.data?.price,
                          // price: gross_revenue,
                          sale_price: productData.data.sale_price,
                          discount_amount: productData.data.discount_amount,
                          // total_product_amount: gross_revenue * +item?.quantity,
                          total_product_amount: +(productData?.data?.price * +item?.quantity).toFixed(2),

                        });

                        await OrderService.addProductLookup(lookupData);
                      } else {
                        totalItem = totalItem - 1;
                      }
                    }
                    else if (item?.bundle_id) {
                      if (
                        checkCartHoldingItems?.success &&
                        checkCartHoldingItems?.data?.bundleIds &&
                        checkCartHoldingItems?.data?.bundleIds.includes(+item?.bundle_id)) {
                        let productData: any =
                          await OrderService.getBundleData(
                            item?.bundle_id
                          );

                        let itemData: any = await OrderService.addOrderItem({
                          ...item,
                          productName: productData?.data?.Product?.name,
                          orderId,
                        });

                        let order_item_id = itemData?.data?.order_item_id;
                        let bundle_id = item?.bundle_id
                          ? item?.bundle_id
                          : null;
                        insertedOrderItems.push({
                          order_item_id,
                          product_id: item?.product_id,
                          bundle_id: bundle_id,
                          p_qty: item?.quantity,
                        });
                        net_total += +((+productData?.data?.Product?.price) * (+item?.quantity)).toFixed(2);
                        const lookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          bundle_id: bundle_id,
                          p_qty: item?.quantity,
                          p_net_revenue: `${productData?.data?.Product?.sale_price}`,
                          p_gross_revenue: `${productData?.data?.Product?.price}`,
                          coupon_amount: `0`,
                          shipping_amount: `0`,
                        };

                        resItems.push({
                          name: productData?.data?.Product?.name,
                          quantity: item?.quantity,
                          slug: productData?.data?.Product?.slug,
                          product_id: productData?.data?.Product?.id,
                          order_item_id,
                          image:
                            productData?.data?.Product?.images &&
                              productData?.data?.Product?.images.length
                              ? productData?.data?.Product?.images[0]
                              : null,
                          price: productData?.data?.Product?.price,
                          sale_price: productData.data.Product?.sale_price,
                          discount_amount: productData.data.Product?.discount_amount,
                          total_product_amount: +(productData?.data?.Product?.price * +item?.quantity).toFixed(2),
                        })
                        await OrderService.addProductLookup(lookupData);
                      } else {
                        totalItem = totalItem - 1;
                      }
                    }
                    else {
                      if (
                        checkCartHoldingItems?.success &&
                        checkCartHoldingItems?.data?.productIds &&
                        checkCartHoldingItems?.data?.productIds.includes(
                          +item?.product_id)) {
                        let productData: any = await OrderService.getProductData(
                          item?.product_id
                        );

                        // let sale_price = productData?.data?.sale_price;
                        // let discount_amount = +productData?.data?.discount_amount;

                        let itemData: any = await OrderService.addOrderItem({
                          ...item,
                          productName: productData?.data?.name,
                          orderId,
                        });

                        let order_item_id = itemData?.data?.order_item_id;
                        let variation_id = item?.variation_id
                          ? item?.variation_id
                          : null;

                        insertedOrderItems.push({
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_qty: item?.quantity,
                        });

                        // let gross_revenue = +productData?.data?.price;

                        // if (
                        //   sale_price != null &&
                        //   sale_price != "" &&
                        //   sale_price != undefined
                        // ) {
                        //   if (+sale_price > +discount_amount) {
                        //     gross_revenue = +sale_price;
                        //   } else if (+sale_price < +discount_amount) {
                        //     gross_revenue = +discount_amount;
                        //   }
                        // } else {
                        //   if (discount_amount > 0) {
                        //     gross_revenue = +discount_amount;
                        //   }
                        // }

                        // net_total += gross_revenue * +item?.quantity;
                        net_total += +((+productData?.data?.price) * (+item?.quantity)).toFixed(2);

                        // if (productData?.data?.price < 500) {
                        //     gross_revenue += 50;
                        //     shipping_total += 50;
                        // }

                        const lookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_qty: item?.quantity,
                          // p_net_revenue: productData?.data?.price,

                          // p_net_revenue: `${gross_revenue}`,
                          // p_gross_revenue: `${gross_revenue}`,

                          p_net_revenue: `${productData?.data?.price}`,
                          p_gross_revenue: `${productData?.data?.price}`,
                          coupon_amount: `0`,
                          // shipping_amount: `50`,
                          shipping_amount: `0`,
                        };

                        resItems.push({
                          name: productData?.data?.name,
                          product_id: productData?.data?.id,
                          order_item_id,
                          quantity: item?.quantity,
                          slug: productData?.data?.slug,
                          image:
                            productData?.data?.images &&
                              productData?.data?.images.length
                              ? productData?.data?.images[0]
                              : null,
                          price: productData?.data?.price,
                          // price: gross_revenue,
                          sale_price: productData.data.sale_price,
                          discount_amount: productData.data.discount_amount,
                          // total_product_amount: gross_revenue * +item?.quantity,
                          total_product_amount: +(productData?.data?.price * +item?.quantity).toFixed(2),

                        });

                        await OrderService.addProductLookup(lookupData);
                      } else {
                        totalItem = totalItem - 1;
                      }
                    }
                  }

                  console.log('resItems::===========> COD ', resItems);
                  console.log('insertedOrderItems::===========> COD ', insertedOrderItems);

                  // #################################### Buy x & Get y ###########################################

                  let buy_get_qtys = await OrderService.fetchBuyGetQtysList();
                  // discount with buy x get y
                  // let buy_get_qtys = [
                  //     { buy_qty: 3, get_qty: 1, inList: [105, 126, 1168], outList: [1168] },
                  //     { buy_qty: 6, get_qty: 2, inList: [105, 126, 1168], outList: [105, 126] }
                  // ];

                  let buyGetTotalPrice = 0;
                  let total_product_qty = 0;
                  let total_applicable_buy_product = 0;
                  let total_applicable_get_product = 0;
                  let total_buy_qty = 0;
                  let isBuyGet = 0;
                  let tempCount = 0;

                  console.log('buy -----create ==============> ', buy_get_qtys);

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
                      let outListInts =
                        buyGet?.outList.map((element: any) => Number(element)) || [];
                      let inListInts =
                        buyGet?.inList.map((element: any) => Number(element)) || [];

                      // Filter inList to exclude elements present in outList
                      let filterInList = inListInts.filter(
                        (element: any) => !outListInts.includes(element)
                      );

                      // let filterInList = buyGet?.inList.filter((element: any) => !buyGet?.outList.includes(+element));
                      console.log("filterInList", filterInList, buyGet);

                      let filteredProductList = resItems.filter((element: any) =>
                        filterInList.includes(+element?.product_id.toString())
                      );

                      // total product quantity...
                      for (let productQty of filteredProductList) {
                        total_product_qty += +productQty?.quantity;
                      }

                      // let filteredProductIds = inList.filter((element: any) => !outList.includes(element));
                      console.log("filteredProductList ", filteredProductList);

                      // while (total_product_qty > total_buy_qty) {
                      tempCount = total_buy_qty;
                      while (total_product_qty >= total_buy_qty) {
                        total_applicable_buy_product++;
                        isBuyGet++;
                        // total_buy_qty += buyGet?.buy_qty;
                        total_buy_qty = total_buy_qty + tempCount;
                        // total_buy_qty = total_buy_qty * 2;
                      }

                      total_applicable_get_product *=
                        total_applicable_buy_product;

                      console.log(
                        "total_applicable_discount: COD ",
                        total_applicable_buy_product,
                        total_applicable_get_product,
                        filteredProductList?.length
                      );

                      filteredProductList.sort(
                        (a: any, b: any) => +a.price - +b.price
                      );
                      console.log("productLIst: ", filteredProductList);

                      let count = 1;
                      let buyGetPrice = 0;
                      let temp_total_applicable_get_product =
                        total_applicable_get_product;

                      if (total_applicable_get_product > 0) {
                        for (let item of filteredProductList) {
                          buyGetPrice = 0;

                          if (count <= total_applicable_get_product) {
                            console.log(
                              " p q: ",
                              item?.quantity,
                              "count: ",
                              count
                            );

                            let total_item_discount =
                              item?.quantity - temp_total_applicable_get_product;
                            if (total_item_discount <= 0) {
                              //calculate sales amount.....
                              let sale_price = item?.sale_price;
                              let discount_amount = item?.discount_amount
                                ? +item?.discount_amount
                                : 0;
                              let final_sale_price = 0;

                              console.log("sale_price ", sale_price);
                              console.log("discount_amount ", discount_amount);

                              if (
                                sale_price != null &&
                                sale_price != "" &&
                                sale_price != undefined
                              ) {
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

                              console.log("final_sale_price ", final_sale_price);
                              // buyGetPrice = +final_sale_price == 0 ? +item?.product?.price : +final_sale_price;
                              buyGetPrice = +final_sale_price == 0 ? +item?.product?.price * +item?.quantity : +final_sale_price * +item?.quantity;
                              console.log("sale---1");
                              item.sale_price = "";
                              console.log("buuuuuuuuuuu: 5", buyGetPrice);
                              // buyGetPrice = 0;


                              // ############ update Lookup data ##############
                              let updated_gross_revenue =
                                +final_sale_price == 0
                                  ? +item?.price
                                  : +final_sale_price;


                              resItems.forEach((product: any) => {
                                if (product.product_id == item.product_id) {
                                  product.price = updated_gross_revenue;
                                  // sale_price: productData.data.sale_price,
                                  // discount_amount: productData.data.discount_amount,
                                  product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
                                  product.promotional_discount_applicable_qty = +item?.quantity;
                                  product.promotional_discount_amount = +buyGetPrice;
                                }
                              });

                              const updateLookupData = {
                                order_item_id: item?.order_item_id,
                                product_id: item?.product_id,
                                p_net_revenue: `${updated_gross_revenue}`,
                                // p_gross_revenue: `${updated_gross_revenue}`,
                                promotional_discount_applicable_qty: +item?.quantity,
                                promotional_discount_amount: +buyGetPrice
                              };

                              console.log('updateLookupData =======> ', updateLookupData);
                              await OrderService.updateProductLookup(updateLookupData);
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
                              let final_sale_price = 0;

                              if (
                                sale_price != null &&
                                sale_price != "" &&
                                sale_price != undefined
                              ) {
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

                              buyGetPrice =
                                +final_sale_price == 0
                                  ? +item?.price *
                                  (+item?.quantity - +not_applicable_qty)
                                  : +final_sale_price *
                                  (+item?.quantity - +not_applicable_qty);
                              console.log("buuuuuuuuuuu: 88", buyGetPrice);

                              console.log("item?.quantity: ", item?.quantity);
                              console.log(
                                "total_applicable_get_product: ",
                                temp_total_applicable_get_product
                              );
                              console.log(
                                "not_applicable_qty: ",
                                not_applicable_qty
                              );

                              console.log("sale---2");
                              item.sale_price = "";


                              // ############ update Lookup data ##############
                              let updated_gross_revenue =
                                +final_sale_price == 0
                                  ? +item?.price
                                  : +final_sale_price;

                              resItems.forEach((product: any) => {
                                if (product.product_id == item.product_id) {
                                  product.price = updated_gross_revenue;
                                  // sale_price: productData.data.sale_price,
                                  // discount_amount: productData.data.discount_amount,
                                  product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
                                  product.promotional_discount_applicable_qty = +item?.quantity - +not_applicable_qty;
                                  product.promotional_discount_amount = +buyGetPrice;
                                }
                              });

                              const updateLookupData = {
                                order_item_id: item?.order_item_id,
                                product_id: item?.product_id,
                                p_net_revenue: `${updated_gross_revenue}`,
                                // p_gross_revenue: `${updated_gross_revenue}`,
                                promotional_discount_applicable_qty: +item?.quantity - +not_applicable_qty,
                                promotional_discount_amount: +buyGetPrice
                              };
                              console.log('updateLookupData 2=======> ', updateLookupData);
                              await OrderService.updateProductLookup(updateLookupData);
                            }

                            temp_total_applicable_get_product -= +item?.quantity;
                            count += +item?.quantity;
                          } else {
                            console.log("sale---3");
                            item.sale_price = "";
                            console.log("other->>>>>>>777", item?.quantity);
                          }

                          buyGetTotalPrice += +buyGetPrice;
                        }

                        for (let item of resItems) {
                          if (
                            !filterInList.includes(+item?.product_id.toString())
                          ) {
                            item.sale_price = "";
                          }
                        }
                      }
                    }
                  }

                  // #################################### Buy x & Get y End ###########################################


                  if (isBuyGet > 0) {
                    if (+(+net_total - (+buyGetTotalPrice)) < 500) {
                      shipping_total += 50;
                    }
                  } else {
                    net_total = 0;
                    for (let item of insertedOrderItems) {
                      if (item?.variation_id) {
                        let productData: any =
                          await OrderService.getProVariationData(
                            item?.variation_id
                          );

                        let sale_price = productData?.data?.sale_price;
                        let discount_amount = +productData?.data?.discount_amount;

                        // let itemData: any = await OrderService.addOrderItem({
                        //   ...item,
                        //   productName: productData?.data?.product?.name,
                        //   orderId,
                        // });

                        let order_item_id = item?.order_item_id;
                        let variation_id = item?.variation_id
                          ? item?.variation_id
                          : null;
                        let gross_revenue = +productData?.data?.price;

                        if (
                          sale_price != null &&
                          sale_price != "" &&
                          sale_price != undefined
                        ) {
                          if (+sale_price > +discount_amount) {
                            gross_revenue = +sale_price;
                          } else if (+sale_price < +discount_amount) {
                            gross_revenue = +discount_amount;
                          }
                        } else {
                          if (discount_amount > 0) {
                            gross_revenue = +discount_amount;
                          }
                        }

                        net_total += +((gross_revenue) * (+item?.p_qty)).toFixed(2);
                        // net_total += +(productData?.data?.price) * +(item?.quantity);

                        // if (productData?.data?.price < 500) {
                        //     gross_revenue += 50;
                        //     shipping_total += 50;
                        // }

                        resItems.forEach((product: any) => {
                          if (product.product_id == item.product_id) {
                            product.price = gross_revenue;
                            // sale_price: productData.data.sale_price,
                            // discount_amount: productData.data.discount_amount,
                            product.total_product_amount = +(gross_revenue * +item?.p_qty).toFixed(2);
                          }
                        });

                        const updateLookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_net_revenue: `${gross_revenue}`,
                          // p_gross_revenue: `${gross_revenue}`,
                        };
                        console.log('updateLookupData discount variation 4 =======> ', updateLookupData);
                        await OrderService.updateProductDiscountVariationLookup(updateLookupData);

                      }
                      else if (item?.bundle_id) {
                        let productData: any =
                          await OrderService.getBundleData(
                            item?.bundle_id
                          );
                        let sale_price = productData?.data?.Product?.sale_price;
                        let discount_amount = +productData?.data?.Product?.discount_amount;

                        let order_item_id = item?.order_item_id;
                        let bundle_id = item?.bundle_id
                          ? item?.bundle_id
                          : null;
                        let gross_revenue = +productData?.data?.Product?.price;

                        if (
                          sale_price != null &&
                          sale_price != "" &&
                          sale_price != undefined
                        ) {
                          if (+sale_price >= +discount_amount) {
                            gross_revenue = +sale_price;
                          } else if (+sale_price <= +discount_amount) {
                            gross_revenue = +discount_amount;
                          }
                        } else {
                          if (discount_amount > 0) {
                            gross_revenue = +discount_amount;
                          }
                        }

                        net_total += +((gross_revenue) * (+item?.p_qty)).toFixed(2);

                        resItems.forEach((product: any) => {
                          // for (const product of resItems) {
                          if (Number(product.product_id) == (+item.product_id) && product.order_item_id == item.order_item_id) {
                            product.price = gross_revenue;
                            product.total_product_amount = +(gross_revenue * +item?.p_qty).toFixed(2);
                          }
                          // }
                        });
                        const updateLookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          bundle_id: bundle_id,
                          p_net_revenue: `${gross_revenue}`,
                        };
                        await OrderService.updateProductbundleLookup(updateLookupData);
                      }
                      else {
                        // console.log("checkCartHoldingItems?.data", checkCartHoldingItems?.data, "item?.product_id", +(item?.product_id));
                        let productData: any = await OrderService.getProductData(
                          item?.product_id
                        );

                        let sale_price = productData?.data?.sale_price;
                        let discount_amount = +productData?.data?.discount_amount;


                        let order_item_id = item?.order_item_id;
                        let variation_id = item?.variation_id
                          ? item?.variation_id
                          : null;
                        let gross_revenue = +productData?.data?.price;

                        if (
                          sale_price != null &&
                          sale_price != "" &&
                          sale_price != undefined
                        ) {
                          if (+sale_price > +discount_amount) {
                            gross_revenue = +sale_price;
                          } else if (+sale_price < +discount_amount) {
                            gross_revenue = +discount_amount;
                          }
                        } else {
                          if (discount_amount > 0) {
                            gross_revenue = +discount_amount;
                          }
                        }

                        net_total += +((gross_revenue) * (+item?.p_qty)).toFixed(2);
                        // net_total += +(productData?.data?.price) * +(item?.quantity);

                        // if (productData?.data?.price < 500) {
                        //     gross_revenue += 50;
                        //     shipping_total += 50;
                        // }

                        resItems.forEach((product: any) => {
                          if (product.product_id == item.product_id) {
                            product.price = gross_revenue;
                            // sale_price: productData.data.sale_price,
                            // discount_amount: productData.data.discount_amount,
                            product.total_product_amount = +(gross_revenue * +item?.p_qty).toFixed(2);
                          }
                        });

                        const updateLookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_net_revenue: `${gross_revenue}`,
                          // p_gross_revenue: `${gross_revenue}`,
                        };
                        // console.log('updateLookupData discount 5 =======> ', updateLookupData);
                        await OrderService.updateProductDiscountLookup(updateLookupData);
                      }
                    }

                    if (net_total < 500) {
                      shipping_total += 50;
                    }
                  }

                  // if (net_total < 500) {
                  //     shipping_total += 50
                  // }

                  const orderRes: any = await OrderService.addOrderStatus({
                    ...data,
                    resItems,
                    orderId,
                    walletBalance,
                    isWallet: wallet_balance,
                    coupon_id: +req?.body?.coupon_id,
                    num_items_slod: totalItem,
                    net_total: (isBuyGet > 0) ? +((+net_total) - (+buyGetTotalPrice)).toFixed(2) : +(net_total).toFixed(2),
                    shipping_total,
                    // total_sales: +(+(net_total) + +(shipping_total)),
                    total_sales: (isBuyGet > 0) ? +((+net_total) - (+buyGetTotalPrice)).toFixed(2) : +(net_total).toFixed(2),
                    userId,
                    deviceInfo
                  });
                  // serviceRes.data['id'] = serviceRes.data['id'].toString();
                  // console.log("orderRes------->>>>>>>>>>>>", orderRes);

                  if (orderRes?.error) {
                    return __error(orderRes?.error, res);
                  }

                  if (orderRes?.success && orderRes?.data) {
                    if (
                      orderRes.data?.finalToken &&
                      orderRes?.data?.finalToken != null
                    ) {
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
                      let userTokenData: any = await UserService.userTokenCount(
                        userId
                      );

                      let userTokenCount = 0;
                      if (userTokenData?.success && userTokenData?.data) {
                        userTokenCount = +userTokenData?.data;
                      }

                      if (userTokenCount) {
                        let updateUserToken: any =
                          await UserService.updateUserToken(
                            userId,
                            req?.cookies?.token,
                            orderRes.data?.finalToken,
                            expire_date
                          );

                        if (updateUserToken?.success && updateUserToken?.data) {
                          res.set(
                            "Set-Cookie",
                            cookie.serialize("token", orderRes.data?.finalToken, {
                              httpOnly: true,
                              secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
                              // secure: true,
                              sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                              // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
                              maxAge: parseInt(`${differenceInSeconds}`, 10),
                              path: "/", //cookie valid for whole site
                              domain: process.env.COOKIE_DOMAIN
                            })
                          );
                        }
                      } else {
                        let addUserToken: any = await UserService.addUserToken(
                          userId,
                          orderRes.data?.finalToken,
                          expire_date
                        );

                        if (addUserToken?.success && addUserToken?.data) {
                          res.set(
                            "Set-Cookie",
                            cookie.serialize("token", orderRes.data?.finalToken, {
                              httpOnly: true,
                              secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
                              // secure: true,
                              sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                              // maxAge: parseInt(process.env.COOKIE_EXPIRATION_TIME!, 10),
                              maxAge: parseInt(`${differenceInSeconds}`, 10),
                              path: "/", //cookie valid for whole site
                              domain: process.env.COOKIE_DOMAIN
                            })
                          );
                        }
                      }
                    }
                  }
                  const shipping_meta = await prisma.userShippingAddress.findFirst({
                    where: {
                      id: shipping_id
                    },
                    select: {
                      meta_data: true
                    }
                  })
                  const shipping_address = shipping_meta?.meta_data ? JSON.parse(shipping_meta?.meta_data) : "";
                  // console.log("shipping_address------->>>>>>>>>>>>", shipping_address);
                  const zipcode = shipping_address.postcode
                  const estimatedDeliveryDate = await OrderService.DeliveryDate({ zipcode });
                  let estimatedDeliveryDateinDay = estimatedDeliveryDate ? estimatedDeliveryDate?.toLocaleDateString("en-US", options) : "";

                  const updatedData = JSON.stringify(
                    orderRes?.data,
                    (_key, value) => {
                      return typeof value === "bigint"
                        ? (value = value.toString())
                        : value;
                    }
                  );
                  // console.log("updatedData+++++>>>>>>>", updatedData);
                  // const orderDevice = await prisma.orderDevice.create({
                  //   data: {
                  //     order_id: orderId,
                  //     device_type: deviceInfo?.device_type,
                  //     os_name: deviceInfo?.os_name,
                  //     browser_name: deviceInfo?.browser_name,
                  //     browser_version: deviceInfo?.browser_version,
                  //     user_agent: deviceInfo?.user_agent
                  //   }
                  // })
                  await OrderService.sendOnlinePaymentOrderMailWithWA({
                    orderId: orderId,
                  });

                  setImmediate(async () => {
                    try {
                      const send_wp = await whatsappService.sendWpOrderMessage(orderId, estimatedDeliveryDateinDay);
                      const send_push_notification = await firebaseService.orderConfirmationNotificationService(orderId);
                      // console.log("send_wp++++", send_wp);
                      // console.log("send_push_notification++++", send_push_notification);

                      if (process.env.OTP_SMS_SEND === "true") {
                        const send_sms = await sendOrderSMS(orderId)
                      }
                    } catch (error) {
                      return __error("something went to wrong", error);
                    }
                  });

                  // try {
                  //   const send_wp = await whatsappService.sendWpOrderMessage(orderId, estimatedDeliveryDateinDay);
                  //   const send_push_notification = await firebaseService.orderConfirmationNotificationService(orderId);
                  //   if (process.env.OTP_SMS_SEND === "true") {
                  //     const send_sms = await sendOrderSMS(orderId)
                  //   }
                  // } catch (error) {
                  //   return __error("something went to wrong", error);
                  // }

                  return __success(
                    "Order Response",
                    JSON.parse(updatedData),
                    res,
                    false
                  );
                } else {
                  return __error("something went to wrong", res);
                }
              } else if (payment_method === "razorpay") {
                const serviceRes: any = await OrderService.createOrderService({
                  ...req?.body,
                  userId,
                });

                if (serviceRes?.success === true) {
                  let orderId = serviceRes?.data?.id;
                  let data = req?.body;
                  let items = req?.body?.line_items;
                  let totalItem = items.length;
                  let shipping_total = 0;
                  let net_total = 0;
                  let resItems = [];
                  let insertedOrderItems = [];

                  for (let item of items) {
                    if (item?.variation_id) {
                      if (
                        checkCartHoldingItems?.success &&
                        checkCartHoldingItems?.data?.productVariationIds &&
                        checkCartHoldingItems?.data?.productVariationIds.includes(
                          +item?.variation_id
                        )
                      ) {
                        let productData: any =
                          await OrderService.getProVariationData(
                            item?.variation_id
                          );

                        // let sale_price = productData?.data?.sale_price;
                        // let discount_amount = +productData?.data?.discount_amount;

                        let itemData: any = await OrderService.addOrderItem({
                          ...item,
                          productName: productData?.data?.product?.name,
                          orderId,
                        });

                        let order_item_id = itemData?.data?.order_item_id;
                        let variation_id = item?.variation_id
                          ? item?.variation_id
                          : null;


                        insertedOrderItems.push({
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_qty: item?.quantity,
                        });
                        // let gross_revenue = +productData?.data?.price;

                        // if (
                        //   sale_price != null &&
                        //   sale_price != "" &&
                        //   sale_price != undefined
                        // ) {
                        //   if (+sale_price > +discount_amount) {
                        //     gross_revenue = +sale_price;
                        //   } else if (+sale_price < +discount_amount) {
                        //     gross_revenue = +discount_amount;
                        //   }
                        // } else {
                        //   if (discount_amount > 0) {
                        //     gross_revenue = +discount_amount;
                        //   }
                        // }

                        // net_total += gross_revenue * +item?.quantity;
                        net_total += +((productData?.data?.price) * +(item?.quantity)).toFixed(2);

                        // if (productData?.data?.price < 500) {
                        //     gross_revenue += 50;
                        //     shipping_total += 50;
                        // }

                        const lookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_qty: item?.quantity,
                          // p_net_revenue: productData?.data?.price,

                          // p_net_revenue: `${gross_revenue}`,
                          // p_gross_revenue: `${gross_revenue}`,

                          p_net_revenue: `${productData?.data?.price}`,
                          p_gross_revenue: `${productData?.data?.price}`,
                          coupon_amount: `0`,
                          // shipping_amount: `50`,
                          shipping_amount: `0`,
                        };

                        resItems.push({
                          name: productData?.data?.product?.name,
                          quantity: item?.quantity,
                          slug: productData?.data?.product?.slug,
                          product_id: productData?.data?.product?.id,
                          order_item_id,
                          image:
                            productData?.data?.product?.images &&
                              productData?.data?.product?.images.length
                              ? productData?.data?.product?.images[0]
                              : null,
                          price: productData?.data?.price,
                          // price: gross_revenue,
                          sale_price: productData.data.sale_price,
                          discount_amount: productData.data.discount_amount,
                          // total_product_amount: gross_revenue * +item?.quantity,
                          total_product_amount: +(productData?.data?.price * +item?.quantity).toFixed(2),
                        });

                        await OrderService.addProductLookup(lookupData);
                      } else {
                        totalItem = totalItem - 1;
                      }
                    } else if (item?.bundle_id) {
                      if (
                        checkCartHoldingItems?.success &&
                        checkCartHoldingItems?.data?.bundleIds &&
                        checkCartHoldingItems?.data?.bundleIds.includes(+item?.bundle_id)) {
                        let productData: any =
                          await OrderService.getBundleData(
                            item?.bundle_id
                          );
                        let itemData: any = await OrderService.addOrderItem({
                          ...item,
                          productName: productData?.data?.Product?.name,
                          orderId,
                        });

                        let order_item_id = itemData?.data?.order_item_id;
                        let bundle_id = item?.bundle_id
                          ? item?.bundle_id
                          : null;
                        insertedOrderItems.push({
                          order_item_id,
                          product_id: item?.product_id,
                          bundle_id: bundle_id,
                          p_qty: item?.quantity,
                        });
                        net_total += +((+productData?.data?.Product?.price) * (+item?.quantity)).toFixed(2);
                        const lookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          bundle_id: bundle_id,
                          p_qty: item?.quantity,
                          p_net_revenue: `${productData?.data?.Product?.sale_price}`,
                          p_gross_revenue: `${productData?.data?.Product?.price}`,
                          coupon_amount: `0`,
                          shipping_amount: `0`,
                        };

                        resItems.push({
                          name: productData?.data?.Product?.name,
                          quantity: item?.quantity,
                          slug: productData?.data?.Product?.slug,
                          product_id: productData?.data?.Product?.id,
                          order_item_id,
                          image:
                            productData?.data?.Product?.images &&
                              productData?.data?.Product?.images.length
                              ? productData?.data?.Product?.images[0]
                              : null,
                          price: productData?.data?.Product?.price,
                          sale_price: productData.data.Product?.sale_price,
                          discount_amount: productData.data.Product?.discount_amount,
                          total_product_amount: +(productData?.data?.Product?.price * +item?.quantity).toFixed(2),
                        })
                        await OrderService.addProductLookup(lookupData);
                      } else {
                        totalItem = totalItem - 1;
                      }
                    }
                    else {
                      // console.log("checkCartHoldingItems?.data", checkCartHoldingItems?.data, "item?.product_id", +(item?.product_id));
                      if (
                        checkCartHoldingItems?.success &&
                        checkCartHoldingItems?.data?.productIds &&
                        checkCartHoldingItems?.data?.productIds?.includes(
                          +item?.product_id
                        )
                      ) {
                        let productData: any = await OrderService.getProductData(
                          item?.product_id
                        );

                        // let sale_price = productData?.data?.sale_price;
                        // let discount_amount = +productData?.data?.discount_amount;

                        let itemData: any = await OrderService.addOrderItem({
                          ...item,
                          productName: productData?.data?.name,
                          orderId,
                        });

                        let order_item_id = itemData?.data?.order_item_id;
                        let variation_id = item?.variation_id
                          ? item?.variation_id
                          : null;

                        insertedOrderItems.push({
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_qty: item?.quantity,
                        });

                        // let gross_revenue = +productData?.data?.price;

                        // if (
                        //   sale_price != null &&
                        //   sale_price != "" &&
                        //   sale_price != undefined
                        // ) {
                        //   if (+sale_price > +discount_amount) {
                        //     gross_revenue = +sale_price;
                        //   } else if (+sale_price < +discount_amount) {
                        //     gross_revenue = +discount_amount;
                        //   }
                        // } else {
                        //   if (discount_amount > 0) {
                        //     gross_revenue = +discount_amount;
                        //   }
                        // }

                        // net_total += gross_revenue * +item?.quantity;
                        net_total += +((productData?.data?.price) * +(item?.quantity)).toFixed(2);

                        // if (productData?.data?.price < 500) {
                        //     gross_revenue += 50;
                        //     shipping_total += 50;
                        // }

                        const lookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_qty: item?.quantity,
                          // p_net_revenue: productData?.data?.price,

                          // p_net_revenue: `${gross_revenue}`,
                          // p_gross_revenue: `${gross_revenue}`,

                          p_net_revenue: `${productData?.data?.price}`,
                          p_gross_revenue: `${productData?.data?.price}`,

                          coupon_amount: `0`,
                          // shipping_amount: `50`,
                          shipping_amount: `0`,
                        };

                        resItems.push({
                          name: productData?.data?.name,
                          product_id: productData?.data?.id,
                          order_item_id,
                          slug: productData?.data?.slug,
                          image:
                            productData?.data?.images &&
                              productData?.data?.images.length
                              ? productData?.data?.images[0]
                              : null,
                          quantity: item?.quantity,
                          price: productData?.data?.price,
                          // price: gross_revenue,
                          sale_price: productData.data.sale_price,
                          discount_amount: productData.data.discount_amount,
                          // total_product_amount: gross_revenue * +item?.quantity,
                          total_product_amount: +(productData?.data?.price * +item?.quantity).toFixed(2),
                        });

                        await OrderService.addProductLookup(lookupData);
                      } else {
                        totalItem = totalItem - 1;
                      }
                    }
                  }

                  console.log('resItems::===========> ', resItems);
                  console.log('insertedOrderItems::===========> ', insertedOrderItems);


                  // #################################### Buy x & Get y ###########################################

                  let buy_get_qtys = await OrderService.fetchBuyGetQtysList();
                  // discount with buy x get y
                  // let buy_get_qtys = [
                  //     { buy_qty: 3, get_qty: 1, inList: [105, 126, 1168], outList: [1168] },
                  //     { buy_qty: 6, get_qty: 2, inList: [105, 126, 1168], outList: [105, 126] }
                  // ];
                  console.log('buy -----create 2 ==============> ', buy_get_qtys);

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
                      let outListInts =
                        buyGet?.outList.map((element: any) => Number(element)) || [];
                      let inListInts =
                        buyGet?.inList.map((element: any) => Number(element)) || [];

                      // Filter inList to exclude elements present in outList
                      let filterInList = inListInts.filter(
                        (element: any) => !outListInts.includes(element)
                      );

                      // let filterInList = buyGet?.inList.filter((element: any) => !buyGet?.outList.includes(+element));
                      console.log("filterInList", filterInList, buyGet);

                      let filteredProductList = resItems.filter((element: any) =>
                        filterInList.includes(+element?.product_id.toString())
                      );

                      // total product quantity...
                      for (let productQty of filteredProductList) {
                        total_product_qty += +productQty?.quantity;
                      }

                      // let filteredProductIds = inList.filter((element: any) => !outList.includes(element));
                      console.log("filteredProductList ", filteredProductList);
                      // while (total_product_qty > total_buy_qty) {
                      tempCount = total_buy_qty;
                      while (total_product_qty >= total_buy_qty) {
                        total_applicable_buy_product++;
                        isBuyGet++;
                        // total_buy_qty += buyGet?.buy_qty;
                        total_buy_qty = total_buy_qty + tempCount;
                        // total_buy_qty = total_buy_qty * 2;
                      }

                      total_applicable_get_product *=
                        total_applicable_buy_product;

                      console.log(
                        "total_applicable_discount: ",
                        total_applicable_buy_product,
                        total_applicable_get_product,
                        filteredProductList?.length
                      );

                      filteredProductList.sort(
                        (a: any, b: any) => +a.price - +b.price
                      );
                      console.log("productLIst: ", filteredProductList);

                      let count = 1;
                      let buyGetPrice = 0;
                      let temp_total_applicable_get_product =
                        total_applicable_get_product;

                      if (total_applicable_get_product > 0) {
                        for (let item of filteredProductList) {
                          buyGetPrice = 0;

                          if (count <= total_applicable_get_product) {
                            console.log(
                              " p q: ",
                              item?.quantity,
                              "count: ",
                              count
                            );

                            let total_item_discount =
                              item?.quantity - temp_total_applicable_get_product;
                            if (total_item_discount <= 0) {
                              //calculate sales amount.....
                              let sale_price = item?.sale_price;
                              let discount_amount = item?.discount_amount
                                ? +item?.discount_amount
                                : 0;
                              let final_sale_price = 0;

                              console.log("sale_price ", sale_price);
                              console.log("discount_amount ", discount_amount);

                              if (
                                sale_price != null &&
                                sale_price != "" &&
                                sale_price != undefined
                              ) {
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

                              console.log("final_sale_price ", final_sale_price);
                              // buyGetPrice = +final_sale_price == 0 ? +item?.price : +final_sale_price;
                              buyGetPrice = +final_sale_price == 0 ? +item?.price * +item?.quantity : +final_sale_price * +item?.quantity;
                              console.log("sale---1");
                              item.sale_price = "";
                              console.log("buuuuuuuuuuu: 5", buyGetPrice);
                              // buyGetPrice = 0;


                              // ############ update Lookup data ##############
                              let updated_gross_revenue =
                                +final_sale_price == 0
                                  ? +item?.price
                                  : +final_sale_price;


                              resItems.forEach((product: any) => {
                                if (product.product_id == item.product_id) {
                                  product.price = updated_gross_revenue;
                                  // sale_price: productData.data.sale_price,
                                  // discount_amount: productData.data.discount_amount,
                                  product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
                                  product.promotional_discount_applicable_qty = +item?.quantity;
                                  product.promotional_discount_amount = +buyGetPrice;
                                }
                              });

                              const updateLookupData = {
                                order_item_id: item?.order_item_id,
                                product_id: item?.product_id,
                                p_net_revenue: `${updated_gross_revenue}`,
                                // p_gross_revenue: `${updated_gross_revenue}`,
                                promotional_discount_applicable_qty: +item?.quantity,
                                promotional_discount_amount: +buyGetPrice
                              };
                              console.log('updateLookupData 3=======> ', updateLookupData);
                              await OrderService.updateProductLookup(updateLookupData);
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
                              let final_sale_price = 0;

                              if (
                                sale_price != null &&
                                sale_price != "" &&
                                sale_price != undefined
                              ) {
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

                              buyGetPrice =
                                +final_sale_price == 0
                                  ? +item?.price *
                                  (+item?.quantity - +not_applicable_qty)
                                  : +final_sale_price *
                                  (+item?.quantity - +not_applicable_qty);
                              console.log("buuuuuuuuuuu: 88", buyGetPrice);

                              console.log("item?.quantity: ", item?.quantity);
                              console.log(
                                "total_applicable_get_product: ",
                                temp_total_applicable_get_product
                              );
                              console.log(
                                "not_applicable_qty: ",
                                not_applicable_qty
                              );

                              console.log("sale---2");
                              item.sale_price = "";


                              // ############ update Lookup data ##############
                              let updated_gross_revenue =
                                +final_sale_price == 0
                                  ? +item?.price
                                  : +final_sale_price;

                              resItems.forEach((product: any) => {
                                if (product.product_id == item.product_id) {
                                  product.price = updated_gross_revenue;
                                  // sale_price: productData.data.sale_price,
                                  // discount_amount: productData.data.discount_amount,
                                  product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
                                  product.promotional_discount_applicable_qty = +item?.quantity - +not_applicable_qty;
                                  product.promotional_discount_amount = +buyGetPrice;
                                }
                              });

                              const updateLookupData = {
                                order_item_id: item?.order_item_id,
                                product_id: item?.product_id,
                                p_net_revenue: `${updated_gross_revenue}`,
                                // p_gross_revenue: `${updated_gross_revenue}`,
                                promotional_discount_applicable_qty: +item?.quantity - +not_applicable_qty,
                                promotional_discount_amount: +buyGetPrice
                              };
                              console.log('updateLookupData 4=======> ', updateLookupData);
                              await OrderService.updateProductLookup(updateLookupData);
                            }

                            temp_total_applicable_get_product -= +item?.quantity;
                            count += +item?.quantity;
                          } else {
                            console.log("sale---3");
                            item.sale_price = "";
                            console.log("other->>>>>>>777", item?.quantity);
                          }

                          buyGetTotalPrice += +buyGetPrice;
                        }

                        for (let item of resItems) {
                          if (
                            !filterInList.includes(+item?.product_id.toString())
                          ) {
                            item.sale_price = "";
                          }
                        }
                      }
                    }
                  }

                  // #################################### Buy x & Get y End ###########################################

                  if (isBuyGet > 0) {
                    if (+(+net_total - +buyGetTotalPrice) < 500) {
                      shipping_total += 50;
                    }
                  } else {
                    net_total = 0;
                    for (let item of insertedOrderItems) {
                      if (item?.variation_id) {
                        let productData: any =
                          await OrderService.getProVariationData(
                            item?.variation_id
                          );

                        let sale_price = productData?.data?.sale_price;
                        let discount_amount = +productData?.data?.discount_amount;

                        // let itemData: any = await OrderService.addOrderItem({
                        //   ...item,
                        //   productName: productData?.data?.product?.name,
                        //   orderId,
                        // });

                        let order_item_id = item?.order_item_id;
                        let variation_id = item?.variation_id
                          ? item?.variation_id
                          : null;
                        let gross_revenue = +productData?.data?.price;

                        if (
                          sale_price != null &&
                          sale_price != "" &&
                          sale_price != undefined
                        ) {
                          if (+sale_price > +discount_amount) {
                            gross_revenue = +sale_price;
                          } else if (+sale_price < +discount_amount) {
                            gross_revenue = +discount_amount;
                          }
                        } else {
                          if (discount_amount > 0) {
                            gross_revenue = +discount_amount;
                          }
                        }

                        net_total += +((gross_revenue) * (+item?.p_qty)).toFixed(2);
                        // net_total += +(productData?.data?.price) * +(item?.quantity);

                        // if (productData?.data?.price < 500) {
                        //     gross_revenue += 50;
                        //     shipping_total += 50;
                        // }

                        resItems.forEach((product: any) => {
                          if (product.product_id == item.product_id) {
                            product.price = gross_revenue;
                            // sale_price: productData.data.sale_price,
                            // discount_amount: productData.data.discount_amount,
                            product.total_product_amount = +(gross_revenue * +item?.p_qty).toFixed(2);
                          }
                        });

                        const updateLookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_net_revenue: `${gross_revenue}`,
                          // p_gross_revenue: `${gross_revenue}`,
                        };
                        console.log('updateLookupData discount variation 4 =======> ', updateLookupData);
                        await OrderService.updateProductDiscountVariationLookup(updateLookupData);

                      }
                      else if (item?.bundle_id) {
                        let productData: any =
                          await OrderService.getBundleData(
                            item?.bundle_id
                          );
                        let sale_price = productData?.data?.Product?.sale_price;
                        let discount_amount = +productData?.data?.Product?.discount_amount;

                        let order_item_id = item?.order_item_id;
                        let bundle_id = item?.bundle_id
                          ? item?.bundle_id
                          : null;
                        let gross_revenue = +productData?.data?.Product?.price;

                        if (
                          sale_price != null &&
                          sale_price != "" &&
                          sale_price != undefined
                        ) {
                          if (+sale_price >= +discount_amount) {
                            gross_revenue = +sale_price;
                          } else if (+sale_price <= +discount_amount) {
                            gross_revenue = +discount_amount;
                          }
                        } else {
                          if (discount_amount > 0) {
                            gross_revenue = +discount_amount;
                          }
                        }

                        net_total += +((gross_revenue) * (+item?.p_qty)).toFixed(2);

                        resItems.forEach((product: any) => {
                          if (product.product_id == item.product_id && product.order_item_id == item.order_item_id) {
                            product.price = gross_revenue;
                            product.total_product_amount = +(gross_revenue * +item?.p_qty).toFixed(2);
                          }
                        });
                        const updateLookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          bundle_id: bundle_id,
                          p_net_revenue: `${gross_revenue}`,
                        };
                        await OrderService.updateProductbundleLookup(updateLookupData);
                      } else {
                        // console.log("checkCartHoldingItems?.data", checkCartHoldingItems?.data, "item?.product_id", +(item?.product_id));
                        let productData: any = await OrderService.getProductData(
                          item?.product_id
                        );

                        let sale_price = productData?.data?.sale_price;
                        let discount_amount = +productData?.data?.discount_amount;


                        let order_item_id = item?.order_item_id;
                        let variation_id = item?.variation_id
                          ? item?.variation_id
                          : null;
                        let gross_revenue = +productData?.data?.price;

                        if (
                          sale_price != null &&
                          sale_price != "" &&
                          sale_price != undefined
                        ) {
                          if (+sale_price > +discount_amount) {
                            gross_revenue = +sale_price;
                          } else if (+sale_price < +discount_amount) {
                            gross_revenue = +discount_amount;
                          }
                        } else {
                          if (discount_amount > 0) {
                            gross_revenue = +discount_amount;
                          }
                        }

                        net_total += +((gross_revenue) * (+item?.p_qty)).toFixed(2);
                        // net_total += +(productData?.data?.price) * +(item?.quantity);

                        // if (productData?.data?.price < 500) {
                        //     gross_revenue += 50;
                        //     shipping_total += 50;
                        // }

                        resItems.forEach((product: any) => {
                          if (product.product_id == item.product_id) {
                            product.price = gross_revenue;
                            // sale_price: productData.data.sale_price,
                            // discount_amount: productData.data.discount_amount,
                            product.total_product_amount = +(gross_revenue * +item?.p_qty).toFixed(2);
                          }
                        });

                        const updateLookupData = {
                          order_item_id,
                          product_id: item?.product_id,
                          variation_id,
                          p_net_revenue: `${gross_revenue}`,
                          // p_gross_revenue: `${gross_revenue}`,
                        };
                        // console.log('updateLookupData discount 5 =======> ', updateLookupData);
                        await OrderService.updateProductDiscountLookup(updateLookupData);
                      }
                    }

                    if (net_total < 500) {
                      shipping_total += 50;
                    }
                  }

                  // if (net_total < 500) {
                  //   shipping_total += 50;
                  // }

                  const orderRes: any = await OrderService.addOrderStatus({
                    ...data,
                    resItems,
                    orderId,
                    coupon_id: +req?.body?.coupon_id,
                    num_items_slod: totalItem,
                    net_total: (isBuyGet > 0) ? +((+net_total) - (+buyGetTotalPrice)).toFixed(2) : +(net_total).toFixed(2),
                    walletBalance,
                    isWallet: wallet_balance,
                    shipping_total,
                    // total_sales: +(+(net_total) + +(shipping_total)),
                    total_sales: (isBuyGet > 0) ? +((+net_total) - (+buyGetTotalPrice)).toFixed(2) : +(net_total).toFixed(2),
                    userId,
                    deviceInfo
                  });
                  // serviceRes.data['id'] = serviceRes.data['id'].toString();
                  const updatedData = JSON.stringify(
                    orderRes?.data,

                    (_key, value) => {
                      return typeof value === "bigint"
                        ? (value = value.toString())
                        : value;
                    }
                  );
                  // console.log('up: ', updatedData);

                  var instance = new Razorpay({
                    key_id: process.env.RAZORPAY_KEY_ID!,
                    key_secret: process.env.RAZORPAY_KEY_SECRET!,
                  });

                  let razorpayOrderId = null;
                  let options = JSON.parse(updatedData);
                  console.log("options-pay: ", options);

                  if (!isEmptyObject(options)) {
                    if (options?.amount == 0) {
                      __success("Order Res", options, res, false);
                    } else {

                      await OrderService.updateOrderForRazorpayService(orderId, options.amount);

                      options.notes = {
                        userId: String(userId),
                        orderId: String(orderId),
                        purpose: "PINKPAWS_ORDER"
                      }

                      console.log('opppppppppp: ', options)

                      instance.orders.create(options, async (err, order) => {
                        // console.log(order);
                        razorpayOrderId = order?.id;
                        let stringOrderId = orderId.toString();

                        const addRazorpayOrderId: any =
                          await OrderService.addRezorpayOrderIdService(
                            razorpayOrderId,
                            orderId
                          );
                        const shipping_meta = await prisma.userShippingAddress.findFirst({
                          where: {
                            id: shipping_id
                          },
                          select: {
                            meta_data: true
                          }
                        })
                        const shipping_address = JSON.parse(shipping_meta?.meta_data ? shipping_meta?.meta_data : "");
                        // console.log("shipping_address------>>>>>>>>>>>>>>>>>>>", shipping_address);

                        if (addRazorpayOrderId?.success === true) {
                          __success(
                            "Order Id",
                            {
                              payment_method,
                              orderId: JSON.parse(stringOrderId),
                              razorpayOrderId: razorpayOrderId,
                              amount: options?.amount,
                              currency: options?.currency,
                              shipping_address
                            },
                            res,
                            false
                          );
                        } else {
                          __error("something went to wrong", res);
                        }
                      });
                    }
                  } else {
                    __error("Sorry, order won't complete!", res);
                  }

                  // __success("Order Created Successfully", JSON.parse(updatedData), res, false);
                } else {
                  __error("something went to wrong", res);
                }
              } else {
                return __error("something went to wrong", res);
              }
            }
          } else {
            return __error("something went to wrong", res);
          }
        }
      } else {
        return __error("Order is failed. Something went to be wrong.", res);
      }
    } catch (error: any) {
      return __error(error, res);
    }
  }

  async updateOrder(req: Request, res: Response) {
    try {
      if (req?.params?.id && req?.body?.status) {
        const orderId: number = +req?.params?.id;
        const orderStatus: string = req?.body?.status;
        const cancellation_reason_id = req?.body?.cancellation_reason_id
        const update_note = req?.body?.update_note
        let orderStateData: any = await OrderService.getOrderStateId(
          orderStatus
        );
        let order_state_id = orderStateData?.data?.id;

        let currntOrderStatusData = await prisma.order_status.findFirst({
          where: {
            order_id: orderId,
          },
          select: {
            id: true,
            order_status: {
              select: {
                title: true,
              },
            },
          },
        });

        if (currntOrderStatusData && currntOrderStatusData?.id) {
          if (currntOrderStatusData.order_status?.title === "cancelled") {
            return __error("Order already cancelled!", res);
          }
          else if (currntOrderStatusData.order_status?.title === "payment failed") {
            return __error("Cannot be cancelled. Payment Failed!", res);
          }
          else if (currntOrderStatusData.order_status?.title === "cancelled without refund") {
            return __error("Order already cancelled!", res);
          }
          else if (currntOrderStatusData.order_status?.title === "refunded") {
            return __error("Amount already refunded", res)
          }
        }

        const serviceRes: orderResponseSchema =
          await OrderService.updateOrderService(
            order_state_id,
            orderId,
            orderStatus,
            update_note,
            currntOrderStatusData.order_status?.title,
            cancellation_reason_id,
          );

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success(
          "Order Update is Successful",
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        return __error("please give us required informations!", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  async updateOrderDelivery(req: Request, res: Response) {
    try {
      const order_id = req?.body?.orderId
      const isDelivered = req?.body?.isDelivered

      const serviceRes: any = await OrderService.updateOrderDeliveryService(order_id, isDelivered);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("Order marked as delivered", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }


  async customerUpdateOrder(req: Request, res: Response) {
    try {
      if (req?.params?.id && req?.body?.status) {
        const orderId: number = +req?.params?.id;
        const orderStatus: string = req?.body?.status;
        const cancellation_reason_id = req?.body?.cancellation_reason_id
        let orderStateData: any = await OrderService.getOrderStateId(
          orderStatus
        );
        let order_state_id = orderStateData?.data?.id;

        let currntOrderStatusData = await prisma.order_status.findFirst({
          where: {
            order_id: orderId,
          },
          select: {
            id: true,
            order_status: {
              select: {
                title: true,
              },
            },
          },
        });

        if (currntOrderStatusData && currntOrderStatusData?.id) {
          if (currntOrderStatusData.order_status?.title === "cancelled") {
            return __error("Order already cancelled!", res);
          }
          else if (currntOrderStatusData.order_status?.title === "payment failed") {
            return __error("Cannot be cancelled. Payment Failed!", res);
          }
          else if (currntOrderStatusData.order_status?.title === "cancelled without refund") {
            return __error("Order already cancelled!", res);
          }
          else if (currntOrderStatusData.order_status?.title === "refunded") {
            return __error("Amount already refunded", res)
          }
        }

        const serviceRes: orderResponseSchema =
          await OrderService.customerUpdateOrderService(
            order_state_id,
            orderId,
            orderStatus,
            currntOrderStatusData.order_status?.title,
            cancellation_reason_id
          );

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });
        __success(
          "Order Update is Successful",
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        return __error("please give us required informations!", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  // async clientUpdateOrder(req: Request, res: Response) {
  //   try {
  //     if (req?.params?.id && req?.body?.status) {
  //       const orderId: number = +req?.params?.id;
  //       const orderStatus: string = req?.body?.status;
  //       let orderStateData: any = await OrderService.getOrderStateId(
  //         orderStatus
  //       );
  //       let order_state_id = orderStateData?.data?.id;

  //       let currntOrderStatusData = await prisma.order_status.findFirst({
  //         where: {
  //           order_id: orderId,
  //         },
  //         select: {
  //           id: true,
  //           order_status: {
  //             select: {
  //               title: true,
  //             },
  //           },
  //         },
  //       });

  //       if (currntOrderStatusData && currntOrderStatusData?.id) {
  //         if (currntOrderStatusData.order_status?.title === "cancelled") {
  //           return __error("Order already cancelled!", res);
  //         }
  //         else if (currntOrderStatusData.order_status?.title === "payment failed") {
  //           return __error("Cannot be cancelled. Payment Failed!", res);
  //         }
  //         else if (currntOrderStatusData.order_status?.title === "cancelled without refund") {
  //           return __error("Order already cancelled!", res);
  //         }
  //         else if (currntOrderStatusData.order_status?.title === "refunded") {
  //           return __error("Amount already refunded", res)
  //         }
  //       }

  //       const serviceRes: orderResponseSchema =
  //         await OrderService.updateOrderService(
  //           order_state_id,
  //           orderId,
  //           orderStatus,
  //           currntOrderStatusData.order_status?.title,
  //         );

  //       if (serviceRes?.error) {
  //         return __error(serviceRes?.error, res);
  //       }

  //       const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
  //         return typeof value === "bigint" ? (value = value.toString()) : value;
  //       });
  //       __success(
  //         "Order Update is Successful",
  //         JSON.parse(updatedData),
  //         res,
  //         false
  //       );
  //     } else {
  //       return __error("please give us required informations!", res);
  //     }
  //   } catch (error: any) {
  //     __error(error, res);
  //   }
  // }

  async getOrderList(req: Request, res: Response) {
    try {
      const serviceRes: orderResponseSchema =
        await OrderService.getOrderListService(req?.body);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("All Orders", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async getOrderStatusList(req: Request, res: Response) {
    try {
      const serviceRes: orderResponseSchema =
        await OrderService.getOrderStatusCount();

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("All Orders Status List", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }


  async updateWalletTransaction(req: Request, res: Response) {
    try {
      const transaction_type = req?.body?.transaction_type
      const userId = req?.body?.user_id
      const orderId = req?.body?.order_id
      const total_amount = req?.body?.total_amount

      const serviceRes: any = await OrderService.updateWalletTransactionService(transaction_type, userId, orderId, total_amount);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("Update wallet transaction", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async allOrderCancellationReasons(req: Request, res: Response) {
    try {
      const serviceRes: any =
        await OrderService.getAllCancellationReasonsService();

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("All cancellation reasons", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async orderCancellationReason(req: Request, res: Response) {
    try {
      const { type, id: reason_id, reason, rank, status_id } = req.body;
      const serviceRes: any =
        await OrderService.orderCancellationReasonService(type, reason_id, reason, rank, status_id);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? value.toString() : value;
      });
      const parsedData = JSON.parse(updatedData);
      const messageFromService = parsedData?.message || "Success";

      __success(messageFromService, parsedData, res, false);

    } catch (error: any) {
      __error(error, res);
    }
  }

  async getOrderDate(req: Request, res: Response) {
    try {
      const serviceRes: orderResponseSchema =
        await OrderService.getOrderDateService();

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("All Order Dates", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async getOrderById(req: Request, res: Response) {
    try {
      const id: number = +req?.params?.id;
      // console.log('id:: ', id)
      const view: any = req.query?.view;
      const serviceRes: orderResponseSchema =
        await OrderService.getOrderByIdService({ id, view: view ? view : "" });

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Order details", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async addBatch(req: Request, res: Response) {
    try {
      const orderId: number = +req?.params?.orderId;
      const product_id: number = req.body.product_id;
      const variation_id: number = req.body.variation_id;
      const batch: string = req.body.batch

      const serviceRes: any =
        await OrderService.addBatchService(orderId, product_id, variation_id, batch);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("Batch updated successfully:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }
  async addSiteCode(req: Request, res: Response) {
    try {
      const orderId = req.body.order_id
      const locationId = req.body.store_location_id

      const serviceRes: any =
        await OrderService.addSiteCodeService(orderId, locationId);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Site code updated successfully:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async adhocInvoice(req: Request, res: Response) {
    try {
      const orderId = req.body.order_id
      const serviceRes: any =
        await OrderService.adhocInvoiceService(orderId);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Adhoc invoice version2 created successfully:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async addGSTCode(req: Request, res: Response) {
    try {
      const serviceRes: any =
        await OrderService.addGSTCodeService();

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Code added:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async getCurrenctInvoice(req: Request, res: Response) {
    try {
      const serviceRes: any =
        await OrderService.currenctInvoiceService();

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Current invoice number", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async updateCurrenctInvoice(req: Request, res: Response) {
    try {
      const id = req.body.invoice_id
      const code = req.body.invoice_no
      const serviceRes: any =
        await OrderService.updateCurrenctInvoiceService(id, code);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Current invoice number updated successfully", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async adhocInvoicev3(req: Request, res: Response) {
    try {
      const orderId = req.body.order_id
      const invoiceType = req.body.invoiceType

      const serviceRes: any =
        await OrderService.adhocInvoiceServicev3(orderId, invoiceType);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Adhoc invoice created successfully", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }
  async adhocInvoicev4(req: Request, res: Response) {
    try {
      const orderId = req.body.order_id
      const invoiceType = req.body.invoiceType

      const serviceRes: any =
        await OrderService.adhocInvoiceServicev4(orderId, invoiceType);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Adhoc invoice created successfully", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async adhocStorewiseInvoice(req: Request, res: Response) {
    try {
      const orderId = req.body.order_id
      const invoiceType = req.body.invoiceType

      const serviceRes: any =
        await OrderService.adhocStorewiseInvoiceService(orderId, invoiceType);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Adhoc invoice created successfully", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async getAwbServiceType(req: Request, res: Response) {
    try {
      const serviceRes: any =
        await OrderService.getAwbServiceTypeService();

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Awb Service types:", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  // async getAwbNumbers(req: Request, res: Response) {
  //   try {
  //     const orderId = req.body.order_id
  //     const service_type_id = req.body.service_type_id
  //     const serviceRes: any =
  //       await OrderService.getAwbNumberService(orderId, service_type_id);

  //     if (serviceRes?.error) {
  //       return __error(serviceRes?.error, res);
  //     }

  //     const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
  //       return typeof value === "bigint" ? (value = value.toString()) : value;
  //     });
  //     __success("Awb No generated successfully", JSON.parse(updatedData), res, false);
  //   } catch (error: any) {
  //     __error(error, res);
  //   }
  // }

  async getAwbNumbers(req: Request, res: Response) {
    try {
      const orderId = req.body?.order_id
      const service_type_id = req.body?.service_type_id
      const dimension_unit = req.body?.dimension_unit
      const weight_unit = req.body?.weight_unit
      const box_details = req.body?.box_details
      // const serviceRes: any = await OrderService.getAwbNumberService(orderId, service_type_id);

      const serviceRes: any =
        await OrderService.generateAwbNumberService(orderId, service_type_id, dimension_unit, weight_unit, box_details);

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Awb No generated successfully", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async deliveryInfo(req: Request, res: Response) {
    try {
      const serviceRes: any =
        await OrderService.deliveryInfoService({ ...req.body });

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Information saved successfully.", JSON.parse(updatedData), res, false);
    } catch (error) {
      __error(error, res)
    }
  }


  async getOrderState(req: Request, res: Response) {
    try {
      const serviceRes: orderResponseSchema =
        await OrderService.getOrderStateService();

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success("Order States", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async updateMultipleOrderStatus(req: Request, res: Response) {
    try {
      const serviceRes: orderResponseSchema =
        await OrderService.updateMultipleOrderStatusService(req?.body);
      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }
      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success(
        "Orders Status is Updated Successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async deleteMultipleOrderForce(req: Request, res: Response) {
    try {
      const serviceRes: any =
        await OrderService.deleteMultipleOrderServiceForce(req?.body);
      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }
      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success(
        "Orders is Deleted Successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async deleteMultipleOrder(req: Request, res: Response) {
    try {
      const serviceRes: any =
        await OrderService.deleteMultipleOrderService(req?.body);
      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }
      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });
      __success(
        "Orders is Deleted Successfully",
        JSON.parse(updatedData),
        res,
        false
      );
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  async orderBatch(req: Request, res: Response) {
    try {
      // console.log('req:: ', req?.body);
      const createRes = [];
      const updateRes = [];
      const deleteRes = [];

      // if (req?.body?.create && req?.body?.create.length) {
      //     const newProducts = req?.body?.create;
      //     for (let product of newProducts) {
      //         let createResponse: any = await OrderService.createOrderService({ ...product });

      //         let updatedData = JSON.stringify(createResponse?.data, (_key, value) => {
      //             return typeof value === 'bigint' ? value = value.toString() : value
      //         })
      //         createRes.push(JSON.parse(updatedData));
      //     }
      // }

      // if (req?.body?.update && req?.body?.update.length) {
      //     const updateProducts = req?.body?.update;
      //     for (let product of updateProducts) {
      //         let updateResponse: any = await OrderService.updateOrderService({ ...product });

      //         let updatedData = JSON.stringify(updateResponse?.data, (_key, value) => {
      //             return typeof value === 'bigint' ? value = value.toString() : value
      //         })

      //         updateRes.push(JSON.parse(updatedData));
      //     }
      // }

      // if (req?.body?.delete && req?.body?.delete.length) {
      //     const deleteProducts = req?.body?.delete;
      //     for (let product of deleteProducts) {
      //         let deleteResponse: any = await OrderService.deleteProductService({ ...product });

      //         let updatedData = JSON.stringify(deleteResponse?.data, (_key, value) => {
      //             return typeof value === 'bigint' ? value = value.toString() : value
      //         })

      //         deleteRes.push(JSON.parse(updatedData));
      //     }
      // }

      __success(
        "Order Batched",
        {
          // create: createRes,
          // update: updateRes,
          // delete: deleteRes
        },
        res,
        false
      );
    } catch (error) {
      console.log("dd: ", error);
      __error("something went to wrong", res);
    }
  }

  // async getPdf(req: Request, res: Response) {
  //   try {
  //     if (req?.body?.order_id && req?.body?.pdf_type) {
  //       const serviceRes: any = await OrderService.getPdfService({
  //         orderId: req?.body?.order_id,
  //         pdfType: req?.body?.pdf_type,
  //       });

  //       // console.log("serviceRes--:+:-:+:-:+:-:+:-:+:-->", serviceRes);

  //       if (serviceRes?.error) {
  //         return __error(serviceRes?.error, res);
  //       }

  //       if (serviceRes?.success && serviceRes?.data) {
  //         // Generate a barcode
  //         bwipjs.toBuffer(
  //           {
  //             bcid: "code128", // Barcode type
  //             text: `${req?.body?.order_id}`, // Text to encode
  //             scale: 3, // 3x scaling factor
  //             height: 10, // Bar height, in millimeters
  //             includetext: true, // Show human-readable text
  //             textxalign: "center", // Align text to the center
  //           },
  //           function (err, png) {
  //             if (err) {
  //               console.error("Error generating barcode:", err);
  //             } else {
  //               if (
  //                 !fs.existsSync(
  //                   // `./uploads/barcode/order/${req?.body?.order_id}`
  //                   `./uploads/order/${req?.body?.order_id}/barcode`
  //                 )
  //               ) {
  //                 fs.mkdirSync(
  //                   // `./uploads/barcode/order/${req?.body?.order_id}`,
  //                   `./uploads/order/${req?.body?.order_id}/barcode`,
  //                   { recursive: true }
  //                 );
  //               }

  //               // Save the barcode as a PNG file
  //               fs.writeFileSync(
  //                 // `./uploads/barcode/order/${req?.body?.order_id}/${req?.body?.order_id}_barcode.png`,
  //                 `./uploads/order/${req?.body?.order_id}/barcode/${req?.body?.order_id}_barcode.png`,
  //                 png
  //               );

  //               console.log(`1. Barcode saved as barcode.png`);
  //             }
  //           }
  //         );

  //         const awb = await prisma.order.findFirst({
  //           where: {
  //             id: req?.body?.order_id
  //           },
  //           select: {
  //             order_items: {
  //               select: {
  //                 order_product_lookup: {
  //                   select: {
  //                     awb_number: true
  //                   }
  //                 }
  //               }
  //             }
  //           }
  //         })
  //         // const awb_numbers = [...new Set(awb?.order_items.map(a => a.order_product_lookup?.awb_number).filter(Boolean))];
  //         const awb_number = awb?.order_items.map(a => a.order_product_lookup?.awb_number)
  //         console.log("awb_number+++++",awb_number);

  //         // Generate dtdc a barcode
  //         bwipjs.toBuffer(
  //           {
  //             bcid: "code128", // Barcode type
  //             text: `${awb_number}`, // Text to encode
  //             scale: 3, // 3x scaling factor
  //             height: 10, // Bar height, in millimeters
  //             includetext: true, // Show human-readable text
  //             textxalign: "center", // Align text to the center
  //           },
  //           function (err, png) {
  //             if (err) {
  //               console.error("Error generating barcode:", err);
  //             } else {
  //               if (
  //                 !fs.existsSync(
  //                   // `./uploads/barcode/order/${req?.body?.order_id}`
  //                   `./uploads/order/${req?.body?.order_id}/barcode`
  //                 )
  //               ) {
  //                 fs.mkdirSync(
  //                   // `./uploads/barcode/order/${req?.body?.order_id}`,
  //                   `./uploads/order/${req?.body?.order_id}/barcode`,

  //                   { recursive: true }
  //                 );
  //               }

  //               // Save the barcode as a PNG file
  //               fs.writeFileSync(
  //                 // `./uploads/barcode/order/${req?.body?.order_id}/${req?.body?.order_id}_dtdc_barcode.png`,
  //                 `./uploads/order/${req?.body?.order_id}/barcode/${req?.body?.order_id}_dtdc_barcode.png`,
  //                 png
  //               );

  //               console.log(`2. Barcode saved as barcode.png`);
  //             }
  //           }
  //         );

  //         // let order_id_barcode = `${process.env.BASE_PATH}/uploads/barcode/order/${req?.body?.order_id}/${req?.body?.order_id}_barcode.png`;
  //         let order_id_barcode = `${process.env.BASE_PATH}/uploads/order/${req?.body?.order_id}/barcode/${req?.body?.order_id}_barcode.png`;

  //         // let order_dtdc_barcode = `${process.env.BASE_PATH}/uploads/barcode/order/${req?.body?.order_id}/${req?.body?.order_id}_dtdc_barcode.png`;
  //         let order_dtdc_barcode = `${process.env.BASE_PATH}/uploads/order/${req?.body?.order_id}/barcode/${req?.body?.order_id}_dtdc_barcode.png`;

  //         // console.log(
  //         //   "Invoice Details",
  //         //   serviceRes?.data,
  //         //   serviceRes?.data?.orderDetails?.order_items
  //         // );

  //         if (req.body.pdf_type === "invoice") {
  //           console.log("[#] Code of invoice entered here in the If statement [#]")
  //           let fetchOrderInvoice: any = await orderInvoice({
  //             order_id_barcode: order_id_barcode,
  //             order_dtdc_barcode: order_dtdc_barcode,
  //             order_dtdc: awb_number,
  //             ...serviceRes?.data,
  //           });
  //           console.log("fetchOrderInvoice ---> ", fetchOrderInvoice);
  //           if (fetchOrderInvoice && fetchOrderInvoice?.success == true) {
  //             let buffer = fetchOrderInvoice?.buffer;
  //             console.log("[#] Code of invoice entered here in another If statement [#]")

  //             // const html = '<p>Hello, world!</p>';
  //             // const options: htmlPdf.CreateOptions = {
  //             //     // port: 8080, // port Chrome is listening on
  //             // };

  //             // // async
  //             // const pdf = await htmlPdf.create(htmlContent, options);
  //             // await pdf.toFile('test.pdf');

  //             // const buffer = pdf.toBuffer();
  //             // console.log('pdf_buffter:: ', buffer);

  //             // res.setHeader('Content-Disposition', 'attachment; filename=generated.pdf');
  //             // res.setHeader('Content-Type', 'application/pdf');


  //             // ############### Start generate PDF file and remove PDF if it's already exist! #####################
  //             let filePath = `./uploads/order/${req?.body?.order_id}/${req?.body?.order_id}_invoice.pdf`;
  //             if (fs.existsSync(filePath)) {
  //               fs.unlink(filePath, (err) => {
  //                 if (err) {
  //                   console.error('Error removing file:', err);
  //                 } else {
  //                   fs.writeFileSync(filePath, buffer);
  //                   console.log('File removed:', filePath);
  //                 }
  //               });
  //             } else {
  //               fs.writeFileSync(filePath, buffer);
  //               console.log('File does not exist:', filePath);
  //             }
  //             // ############### End generate PDF file and remove PDF if it's already exist! #####################


  //             res.set({
  //               "Content-Disposition": "attachment; filename=invoice.pdf",
  //               "Content-Type": "application/pdf",
  //               "Content-Length": buffer.length,
  //             });
  //             res.send(buffer);

  //             console.log("Invoice generated and sent successfully!");

  //             // const stream = pdf.toStream();
  //             // htmlPdf.create(html, options).then((pdf) => {
  //             //     const writableStream = fs.createWriteStream('output.pdf');
  //             //     pdfStream.pipe(writableStream);
  //             //     pdf.toStream()
  //             // }
  //             // );
  //             // doc.pipe(fs.createWriteStream('output.pdf'));

  //             // Create a new PDF document
  //             // const doc = new PDFDocument();

  //             // // Pipe the PDF output to the response
  //             // res.setHeader('Content-Type', 'application/pdf');
  //             // res.setHeader('Content-Disposition', 'attachment; filename="example.pdf"');
  //             // doc.pipe(res);
  //             // // doc.pipe(stream);

  //             // // Add content to the PDF document
  //             // doc.fontSize(24).text('Hello, PDFrrr!', { align: 'center' });
  //             // doc.moveDown();
  //             // doc.fontSize(16).text('This is an example PDF generated using pdfkit.', { align: 'center' });

  //             // // Finalize the PDF document
  //             // doc.end();

  //             // const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
  //             //     return typeof value === 'bigint' ? value = value.toString() : value
  //             // })
  //             // __success("Order States", JSON.parse(updatedData), res, false);
  //             // res.set('Content-Type', 'application/pdf');
  //             // res.set({
  //             //     'Content-Type': 'application/pdf',
  //             //     'Content-Disposition': 'attachment; filename="example.pdf"'
  //             // });
  //             // __success("Order PDF", "doc.pipe(res)", doc.pipe(res), false);
  //           }
  //         }
  //         else if (req.body.pdf_type === "packing_slip") {
  //           console.log("[#] Code of packing_slip entered here in the If statement [#]")

  //           let fetchOrderPackageSlip: any = await orderPackageSlip({
  //             order_id_barcode: order_id_barcode,
  //             order_dtdc_barcode: order_dtdc_barcode,
  //             order_dtdc: awb_number,
  //             ...serviceRes?.data,
  //           })
  //           console.log("fetchOrderPackageSlip ---> ", fetchOrderPackageSlip);

  //           if (fetchOrderPackageSlip && fetchOrderPackageSlip?.success == true) {
  //             console.log("[#] Code of packing_slip entered here in another If statement [#]")

  //             let buffer = fetchOrderPackageSlip?.buffer;

  //             let filePath = `./uploads/order/${req?.body?.order_id}/${req?.body?.order_id}_packageSlip.pdf`;
  //             // Check if the file exists and remove it if it does
  //             if (fs.existsSync(filePath)) {
  //               fs.unlink(filePath, (err) => {
  //                 if (err) {
  //                   console.error('Error removing file:', err);
  //                 } else {
  //                   fs.writeFileSync(filePath, buffer);
  //                   console.log('File removed:', filePath);
  //                 }
  //               });
  //             } else {
  //               fs.writeFileSync(filePath, buffer);
  //               console.log('File does not exist:', filePath);
  //             }

  //             res.set({
  //               "Content-Disposition": "attachment; filename=invoice.pdf",
  //               "Content-Type": "application/pdf",
  //               "Content-Length": buffer.length,
  //             });
  //             res.send(buffer);
  //             console.log("Packing Slip generated and sent successfully!");
  //           }
  //         }

  //       } else {
  //         __error("something went to be wrong!", res);
  //       }
  //     } else {
  //       __error("Please provice required Information!", res);
  //     }
  //   } catch (error: any) {
  //     __error(error, res);
  //   }
  // }

  async getPdf2(req: Request, res: Response) {
    try {
      if (req?.body?.order_id && req?.body?.pdf_type) {
        const serviceRes: any = await OrderService.getPdfService({
          orderId: req?.body?.order_id,
          pdfType: req?.body?.pdf_type,
        });

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        if (serviceRes?.success && serviceRes?.data) {
          bwipjs.toBuffer(
            {
              bcid: "code128",
              text: `${req?.body?.order_id}`,
              scale: 3,
              height: 10,
              includetext: true,
              textxalign: "center",
            },
            function (err, png) {
              if (err) {
                console.error("Error generating barcode:", err);
              } else {
                const barcodeDir = `./uploads/order/${req?.body?.order_id}/barcode`;
                if (!fs.existsSync(barcodeDir)) {
                  fs.mkdirSync(barcodeDir, { recursive: true });
                }
                const barcodePath = `${barcodeDir}/${req?.body?.order_id}_barcode.png`;
                fs.writeFileSync(barcodePath, png);
                console.log(`1. Barcode saved as ${barcodePath}`);
              }
            }
          );

          const awb = await prisma.order.findFirst({
            where: {
              id: req?.body?.order_id
            },
            select: {
              order_items: {
                select: {
                  order_product_lookup: {
                    select: {
                      awb_number: true
                    }
                  }
                }
              }
            }
          });
          const unique_awb_numbers = [
            ...new Set(
              awb?.order_items.map(a => a.order_product_lookup?.awb_number).filter(Boolean)
            ),
          ];

          let order_dtdc_barcode = '';
          await Promise.all(
            unique_awb_numbers.map(async (awb_number) => {
              await bwipjs.toBuffer(
                {
                  bcid: "code128",
                  text: `${awb_number}`,
                  scale: 3,
                  height: 10,
                  includetext: true,
                  textxalign: "center",
                },
                function (err, png) {
                  if (err) {
                    console.error("Error generating barcode:", err);
                  } else {
                    const barcodeDir = `./uploads/order/${req?.body?.order_id}/barcode`;
                    if (!fs.existsSync(barcodeDir)) {
                      fs.mkdirSync(barcodeDir, { recursive: true });
                    }
                    const barcodePath = `${barcodeDir}/${awb_number}_dtdc_barcode.png`;
                    fs.writeFileSync(barcodePath, png);
                  }
                }
              );
            })
          );

          let order_id_barcode = `${process.env.BASE_PATH}/uploads/order/${req?.body?.order_id}/barcode/${req?.body?.order_id}_barcode.png`;
          order_dtdc_barcode = (`${process.env.BASE_PATH}/uploads/order/${req?.body?.order_id}/barcode/${`7D99025832`}_dtdc_barcode.png`);
          console.log("order_dtdc_barcode+++++++++>>>>", order_dtdc_barcode);

          if (req.body.pdf_type === "invoice") {
            console.log("[#] Code of invoice entered here in the If statement [#]")
            let fetchOrderInvoice: any = await orderInvoice({
              order_id_barcode: order_id_barcode,
              order_dtdc_barcode: order_dtdc_barcode,
              order_dtdc: unique_awb_numbers,
              ...serviceRes?.data,
            });
            console.log("fetchOrderInvoice ---> ", fetchOrderInvoice);
            if (fetchOrderInvoice && fetchOrderInvoice?.success == true) {
              let buffer = fetchOrderInvoice?.buffer;

              let filePath = `./uploads/order/${req?.body?.order_id}/${req?.body?.order_id}_invoice.pdf`;
              if (fs.existsSync(filePath)) {
                fs.unlink(filePath, (err) => {
                  if (err) {
                    console.error('Error removing file:', err);
                  } else {
                    fs.writeFileSync(filePath, buffer);
                    console.log('File removed:', filePath);
                  }
                });
              } else {
                fs.writeFileSync(filePath, buffer);
                console.log('File does not exist:', filePath);
              }

              res.set({
                "Content-Disposition": "attachment; filename=invoice.pdf",
                "Content-Type": "application/pdf",
                "Content-Length": buffer.length,
              });
              res.send(buffer);

              console.log("Invoice generated and sent successfully!");
            }
          } else if (req.body.pdf_type === "packing_slip") {
            console.log("[#] Code of packing_slip entered here in the If statement [#]")

            let fetchOrderPackageSlip: any = await orderPackageSlip({
              order_id_barcode: order_id_barcode,
              order_dtdc_barcode: order_dtdc_barcode,
              order_dtdc: unique_awb_numbers,
              ...serviceRes?.data,
            })
            console.log("fetchOrderPackageSlip ---> ", fetchOrderPackageSlip);

            if (fetchOrderPackageSlip && fetchOrderPackageSlip?.success == true) {
              console.log("[#] Code of packing_slip entered here in another If statement [#]")

              let buffer = fetchOrderPackageSlip?.buffer;

              let filePath = `./uploads/order/${req?.body?.order_id}/${req?.body?.order_id}_packageSlip.pdf`;
              if (fs.existsSync(filePath)) {
                fs.unlink(filePath, (err) => {
                  if (err) {
                    console.error('Error removing file:', err);
                  } else {
                    fs.writeFileSync(filePath, buffer);
                    console.log('File removed:', filePath);
                  }
                });
              } else {
                fs.writeFileSync(filePath, buffer);
                console.log('File does not exist:', filePath);
              }

              res.set({
                "Content-Disposition": "attachment; filename=invoice.pdf",
                "Content-Type": "application/pdf",
                "Content-Length": buffer.length,
              });
              res.send(buffer);
              console.log("Packing Slip generated and sent successfully!");
            }
          }
        } else {
          __error("something went to be wrong!", res);
        }
      } else {
        __error("Please provide required Information!", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  async getPdf(req: Request, res: Response) {
    try {
      res.removeHeader('Content-Security-Policy');
      if (req?.body?.order_id && req?.body?.pdf_type) {
        const serviceRes: any = await OrderService.getPdfService({
          orderId: req?.body?.order_id,
          pdfType: req?.body?.pdf_type,
        });

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        if (serviceRes?.success && serviceRes?.data) {
          const barcodeDir = `./uploads/order/${req?.body?.order_id}/barcode`;
          if (!fs.existsSync(barcodeDir)) {
            fs.mkdirSync(barcodeDir, { recursive: true });
          }

          // ✅ Generate Order ID Barcode
          const order_id_barcode = `${process.env.BASE_PATH}/uploads/order/${req?.body?.order_id}/barcode/${req?.body?.order_id}_barcode.png`;
          // const localPath = path.resolve(`./uploads/order/${req?.body?.order_id}/barcode/${req?.body?.order_id}_barcode.png`);

          await new Promise((resolve, reject) => {
            bwipjs.toBuffer(
              {
                bcid: "code128",
                text: `${req?.body?.order_id}`,
                scale: 3,
                height: 10,
                includetext: true,
                textxalign: "center",
              },
              (err, png) => {
                if (err) reject(err);
                else {
                  fs.writeFileSync(order_id_barcode.replace(process.env.BASE_PATH!, "."), png);
                  console.log(`Order ID barcode saved at: ${order_id_barcode}`);
                  resolve(true);
                }
              }
            );
          });

          // ✅ Fetch unique AWB numbers
          const awb = await prisma.order.findFirst({
            where: { id: req?.body?.order_id },
            select: {
              Order_awb_numbers: {
                select: {
                  awb_number: true
                }
              }
              // order_items: {
              //   select: {
              //     order_product_lookup: { select: { awb_number: true } },
              //   },
              // },
            },
          });

          const unique_awb_numbers = [
            ...new Set(
              awb?.Order_awb_numbers.map((a) => a?.awb_number).filter(Boolean)
            ),
          ];

          let order_dtdc_barcode_urls: string[] = [];

          for (const awb_number of unique_awb_numbers) {
            await new Promise((resolve, reject) => {
              bwipjs.toBuffer(
                {
                  bcid: "code128",
                  text: `${awb_number}`,
                  scale: 3,
                  height: 10,
                  includetext: true,
                  textxalign: "center",
                },
                (err, png) => {
                  if (err) {
                    console.error("Error generating barcode:", err);
                    reject(err);
                  } else {
                    const barcodePath = `${barcodeDir}/${awb_number}_dtdc_barcode.png`;
                    fs.writeFileSync(barcodePath, png);
                    console.log(`Barcode saved: ${barcodePath}`);

                    // ✅ Add each barcode URL to the array
                    order_dtdc_barcode_urls.push(
                      `${process.env.BASE_PATH}/uploads/order/${req?.body?.order_id}/barcode/${awb_number}_dtdc_barcode.png`
                    );

                    resolve(true);
                  }
                }
              );
            });
          }

          console.log("Final order_dtdc_barcode_urls --->", order_dtdc_barcode_urls);

          if (req.body.pdf_type === "invoice") {
            console.log("[#] Generating invoice PDF...");

            let fetchOrderInvoice: any = await orderInvoice({
              order_id_barcode: order_id_barcode,
              order_dtdc_barcode: order_dtdc_barcode_urls, // ✅ Pass as a string, not array
              order_dtdc: unique_awb_numbers,
              ...serviceRes?.data,
            });

            if (fetchOrderInvoice?.success) {
              let buffer = fetchOrderInvoice?.buffer;
              let filePath = `./uploads/order/${req?.body?.order_id}/${req?.body?.order_id}_invoice.pdf`;

              if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
              }
              fs.writeFileSync(filePath, buffer);

              res.set({
                "Content-Disposition": "attachment; filename=invoice.pdf",
                "Content-Type": "application/pdf",
                "Content-Length": buffer.length,
              });
              res.send(buffer);

              console.log("✅ Invoice generated and sent successfully!");
            }
          } else if (req.body.pdf_type === "packing_slip") {
            console.log("[#] Generating packing slip PDF...");

            let fetchOrderPackageSlip: any = await orderPackageSlip({
              order_id_barcode: order_id_barcode,
              order_dtdc_barcode: order_dtdc_barcode_urls, // ✅ Pass as a single string
              order_dtdc: unique_awb_numbers,
              ...serviceRes?.data,
            });

            if (fetchOrderPackageSlip?.success) {
              let buffer = fetchOrderPackageSlip?.buffer;
              let filePath = `./uploads/order/${req?.body?.order_id}/${req?.body?.order_id}_packageSlip.pdf`;

              if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
              }
              fs.writeFileSync(filePath, buffer);

              res.set({
                "Content-Disposition": "attachment; filename=packing_slip.pdf",
                "Content-Type": "application/pdf",
                "Content-Length": buffer.length,
              });
              res.send(buffer);

              console.log("✅ Packing Slip generated and sent successfully!");
            }
          }
        } else {
          __error("Something went wrong!", res);
        }
      } else {
        __error("Please provide required Information!", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  async downloadPdf(req: Request, res: Response) {
    try {
      res.removeHeader('Content-Security-Policy');
      const order_id = req.params.id;
      const uploadsDir = path.join(__dirname, "../../uploads/order", order_id);
      const fileName = `${order_id.toString()}_invoice.pdf`;
      const filePath = path.join(uploadsDir, fileName);


      if (!fs.existsSync(filePath)) {
        return __error("Invoice not found", res);
      }

      res.download(filePath, fileName, (err) => {
        if (err) {
          console.error("Download error:", err);
          if (!res.headersSent) {
            return __error("Error downloading invoice", res);
          }
        }
      });
    } catch (error) {
      __error(error, res);
    }
  }


  // ########### order shipping and billing address
  async updateOrderAddress(req: Request, res: Response) {
    try {
      let address_type = req?.params?.key;

      if (req?.body?.address && req?.body?.order_id) {
        const serviceRes: serviceResponse =
          await OrderService.updateOrderAddressService({
            address: req?.body?.address,
            order_id: req?.body?.order_id,
            address_type: address_type,
          });

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });

        if (serviceRes.error) {
          return __error(serviceRes.error, res);
        }
        __success(
          `Order address is updated successfully`,
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        __error("Please provide data carefully!", res);
      }
    } catch (error: any) {
      __error(error?.message, res);
    }
  }

  // ########### order notes ###########
  async createOrderNote(req: Request, res: Response) {
    try {
      if (req?.body?.note) {
        let orderId = +req?.params?.id;
        const serviceRes: orderResponseSchema =
          await OrderService.createOrderNoteService({
            orderId: orderId,
            customer_note: req?.body?.customer_note,
            note: req?.body?.note,
            created_at: req?.body?.created_at,
          });

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });

        __success(
          "Order note is created!",
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        __error("Please provide required data!", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  async getOrderNotesById(req: Request, res: Response) {
    try {
      let orderId = +req?.params?.id;
      const serviceRes: orderResponseSchema =
        await OrderService.getOrderNotesByIdService({ orderId });

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("All order notes!", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  async deleteOrderNote(req: Request, res: Response) {
    try {
      let orderId = +req?.params?.id;
      let noteId = +req?.params?.note_id;
      const serviceRes: orderResponseSchema =
        await OrderService.deleteOrderNoteService({
          orderId: orderId,
          noteId: noteId,
        });

      if (serviceRes?.error) {
        return __error(serviceRes?.error, res);
      }

      const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
        return typeof value === "bigint" ? (value = value.toString()) : value;
      });

      __success("Order note is deteted!", JSON.parse(updatedData), res, false);
    } catch (error: any) {
      __error(error, res);
    }
  }

  // ##### send email ############
  async sendOrderEmail(req: Request, res: Response) {
    try {
      if (req?.body?.order_id && req?.body?.email_type) {
        const orderId: number = +req?.body?.order_id;
        const emailType: string = req?.body?.email_type;

        let serviceRes: serviceResponse =
          await OrderService.sendOrderEmailService({ orderId, emailType });
        // let order_state_id = orderStateData?.data?.id;

        // const serviceRes: orderResponseSchema = await OrderService.updateOrderService(order_state_id, orderId, orderStatus);

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });

        if (req?.body?.email_type === "customer_invoice") {
          res.set("Content-Type", "application/pdf");
        }

        __success(
          "Email send is Successful",
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        return __error("please give us required informations!", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }

  //####### wallet ########

  // async orderWalletAmountToggle(req: Request, res: Response) {
  //     try {
  //         const serviceRes: serviceResponse = await OrderService.orderWalletAmountToggleService(req?.body);
  //         // serviceRes.data['id'] = serviceRes.data['id'].toString();
  //         if (serviceRes?.error) {
  //             return __error(serviceRes?.error, res);
  //         }
  //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
  //             return typeof value === 'bigint' ? value = value.toString() : value
  //         })
  //         // console.log(updatedData, 'update...');
  //         __success("Product Tag Created Successfully", JSON.parse(updatedData), res, false);
  //     } catch (error: any) {
  //         __error(error?.message, res);
  //     }
  // }

  // ############ customer ###################

  async customerOrderReturn(req: Request, res: Response) {
    try {
      if (req?.body && req?.body?.order_id) {
        const userId: number = res?.locals?.userData?.id;
        // const userId: number = 31;
        const serviceRes: orderResponseSchema =
          await OrderService.customerOrderReturnService({
            userId,
            orderId: +req?.body?.order_id,
          });

        if (serviceRes?.error) {
          return __error(serviceRes?.error, res);
        }

        const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
          return typeof value === "bigint" ? (value = value.toString()) : value;
        });

        __success(
          "Customer Return Request is Successfull!",
          JSON.parse(updatedData),
          res,
          false
        );
      } else {
        __error("Order Id is missing!", res);
      }
    } catch (error: any) {
      __error(error, res);
    }
  }
}

export default new OrderController();
