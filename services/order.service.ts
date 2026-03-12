import { DiscountCondition, Order_status, Prisma, PrismaClient } from "@prisma/client";
import { createStatusSchema } from "../type/status.type";
import { Schema, model, Document, Types } from 'mongoose';
import Razorpay from "razorpay";
// import numberToWords from 'number-to-words'
const numberToWords = require("number-to-words");
import { service_error, service_success } from "../_helpers/response.helper";
import {
  addProductLookup,
  createOrderService,
  getServiceParams,
} from "../type/order.type";
import prisma from "../util/prisma_client";
import {
  generateRandomUsername,
  getAdminSettingMeta,
  getAwbNumber,
  getOrderStatusId,
  getRoleId,
  getStatusIdWithName,
  isEmptyObject,
} from "../util/common";
import { sendEmailToCustomer } from "./mail.service";
import { startOfDay, endOfDay, startOfMonth, endOfMonth, format, addDays, differenceInDays } from 'date-fns';
import { toZonedTime, fromZonedTime } from 'date-fns-tz';

import PDFDocument from "pdfkit";
// import fs from 'fs';
// import { promises as fs } from "fs";
import puppeteer from "puppeteer";
import * as htmlPdf from "html-pdf-chrome";
import jwt from "jsonwebtoken";
import {
  guestUserToCustomerEmail,
  orderReturnRequestCustomerSendEmail,
  orderReturnRequestReceiveAdminSendEmail,
  orderSendEmail,
  orderWASendEmail,
} from "./emailSettingService";
import PinCodeService from "./DTDC/pincode.service";
const { DTDCTrackShipment } = PinCodeService;
import bcrypt from "bcrypt";
import whatsappService from "./whatsapp.service";
import axios from "axios";
import { error, log } from "console";
import { sendOrderSMS } from "./SMS/service";
import firebaseService from "./firebase.service";
import { title } from "process";
import fs from "fs";
import path from "path";
import { signToken, StringValue } from "../type/jwt.type";
import { orderUpdateMessage, updateAbandonedCart } from "../_helpers/common.helper";
import { Decimal } from "@prisma/client/runtime/library";
import CustomerMapModel from "../models/customerMap.model";
import { CreateOrderDto } from "../Dto/Order/create-order.dto";
import couponService from "./coupon.service";
import { json } from "body-parser";
import cartService from "./cart.service";

// import puppeteer from 'puppeteer';

type DataObject = {
  year: number;
  month: number;
  month_text: string;
  display_text: string;
};

class OrderService {
  constructor() { }

  // async createStatusService(payload: createStatusSchema) {
  //     try {
  //         const res = await prisma.status.create({
  //             data: {
  //                 title: payload?.title
  //             }
  //         });

  //         return service_success(res);
  //     } catch (error) {
  //         return service_error(error);
  //     }
  // }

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

  async OrderService(user_id: bigint, dto: CreateOrderDto, deviceInfo: any) {
    try {
      const checkCartHoldingItems: any = await this.checkCartHoldingItems(user_id);
      // console.log("checkCartHoldingItems", checkCartHoldingItems?.data?.cartItems);
      const data = checkCartHoldingItems?.data;

      if (!dto?.billing_id) {
        return service_error("Enter a valid billing address.");
      }

      if (!dto?.shipping_id) {
        return service_error("Enter a valid shipping address.");
      }

      const isEmptyArray = (arr?: any[]) => !Array.isArray(arr) || arr.length === 0;
      if (
        isEmptyArray(data?.productIds) &&
        isEmptyArray(data?.bundleIds) &&
        isEmptyArray(data?.productVariationIds) &&
        isEmptyArray(data?.cartItems)
      ) {
        return service_error("No product found in the cart");
      }
      let cartItems = data?.cartItems;

      const paylaod = {
        coupon_id: dto?.coupon_id,
        wallet: dto?.wallet,
        giftcard: dto?.giftcard,
      }
      const cartItemService: any = await cartService?.getCartItemsService(user_id, paylaod)
      const cartItemData = cartItemService?.data?.items
      // console.log("cartItemData+++++++", cartItemService?.data)

      let getWalletData: any = await this.getWallerData(Number(user_id));
      let walletBalance = 0
      if (getWalletData?.success && getWalletData?.data) {
        if (getWalletData?.data?.total_amount > 0) {
          walletBalance = getWalletData?.data?.total_amount;
        }
      }

      let getGiftCardWalletData: any = await this.getGiftcardData(user_id);
      let giftcardWalletBalance = 0
      if (getGiftCardWalletData?.success && getGiftCardWalletData?.data) {
        if (getGiftCardWalletData?.data?.amount > 0) {
          giftcardWalletBalance = getGiftCardWalletData?.data?.amount;
        }
      }

      const createOrder: any = await prisma.order.create({
        data: {
          pink_id: 1,
          migration: false,
          customer_id: user_id,
          order_key: "",
        },
      });
      let order_id = createOrder?.id;
      const orderDevice = await prisma.orderDevice.create({
        data: {
          order_id: order_id,
          device_type: deviceInfo?.device_type ?? "",
          os_name: deviceInfo?.os_name ?? "",
          browser_name: deviceInfo?.browser_name ?? "",
          browser_version: deviceInfo?.browser_version ?? "",
          user_agent: deviceInfo?.user_agent ?? ""
        }
      })
      let resItems: any = [];
      let net_total_with_promo_discount = 0;
      let net_total = 0;
      let gross_revenue = 0;
      let shipping_total = 0;
      let productData: any;

      for (const item of cartItemData) {
        let product: any;
        let itemType: "variation" | "bundle" | "product" = "product";
        console.log("item==++++++++", item);

        const quantity = +item?.quantity || 1;
        const promotional_discount_applicable_qty = +item?.promotional_discount_applicable_qty || 0
        const promotional_discount_amount = +item?.promotional_discount_amount || 0

        let price = 0;
        let sale_price = 0;
        let discount_amount = 0;
        if (item?.variation_id) {
          itemType = "variation";
          // productData = await this.getProVariationData(BigInt(item.variation_id));
          // const product = productData?.data;
          // product = variationData?.product;
          // price = +variationData?.price || 0;
          // sale_price = +variationData?.sale_price ? +variationData?.sale_price : +variationData?.discount_amount || 0;
          // discount_amount = +variationData?.discount_amount ? +variationData?.discount_amount : +variationData?.sale_price || 0;

          product = item?.product;
          price = +item?.variation?.price || 0;
          sale_price = +item?.variation?.sale_price ? +item?.variation?.sale_price : +item?.variation?.discount_amount || 0;
          discount_amount = +item?.variation?.discount_amount ? +item?.variation?.discount_amount : +item?.variation?.sale_price || 0;
        } else if (item?.bundle_id) {
          itemType = "bundle";
          // productData = await this.getBundleData(BigInt(item.bundle_id));
          // product = productData?.data?.Product;

          // price = +product?.price || 0;
          // sale_price = +product?.sale_price ? +product?.sale_price : +product?.discount_amount || 0;
          // discount_amount = +product?.discount_amount ? +product?.discount_amount : +product?.sale_price || 0;
          product = item?.product;
          price = +product?.price || 0;
          sale_price = +product?.sale_price ? +product?.sale_price : +product?.discount_amount || 0;
          discount_amount = +product?.discount_amount ? +product?.discount_amount : +product?.sale_price || 0;

        } else {
          itemType = "product";
          // productData = await this.getProductData(BigInt(item.product_id));
          // product = productData?.data;
          product = item?.product;

          price = +product?.price || 0;
          sale_price = +product?.sale_price ? +product?.sale_price : +product?.discount_amount || 0;
          discount_amount = +product?.discount_amount ? +product?.discount_amount : +product?.sale_price || 0;
        }

        if (!product) continue;

        const image = Array.isArray(product?.images) && product.images.length ? product.images[0] : null;
        const orderItemName = product?.name || "";
        const slug = product?.slug || "";
        const product_id = product?.id || null;

        const itemData = await prisma.order_item.create({
          data: {
            pink_id: 1,
            order_item_name: orderItemName,
            order_item_type: "line_item",
            order_id: order_id,
          },
        });

        const order_item_id = itemData?.order_item_id;

        const lookupData: any = {
          order_item_id: Number(order_item_id),
          product_id: product_id,
          p_qty: quantity,
          coupon_amount: "0",
          shipping_amount: "0",
          promotional_discount_applicable_qty: promotional_discount_applicable_qty,
          promotional_discount_amount: promotional_discount_amount,
        };

        if (itemType === "variation") {
          lookupData.variation_id = item?.variation_id;
        } else if (itemType === "bundle") {
          lookupData.bundle_id = item?.bundle_id;
        } else {
          lookupData.bundle_id = item?.bundle_id || null;
        }

        lookupData.p_net_revenue = price;
        lookupData.p_gross_revenue = price;
        gross_revenue = +price;
        if (sale_price != null && sale_price !== 0 && sale_price !== undefined) {
          if (+sale_price >= +discount_amount) {
            lookupData.gross_revenue = +sale_price;
            gross_revenue = +sale_price;
          } else if (+sale_price <= +discount_amount) {
            lookupData.gross_revenue = +discount_amount;
            gross_revenue = +discount_amount;
          }
        } else {
          if (+discount_amount > 0) {
            lookupData.gross_revenue = +discount_amount;
            gross_revenue = +discount_amount;
          }
        }

        net_total += +((gross_revenue) * (+quantity)).toFixed(2);
        net_total_with_promo_discount += +((price) * (+quantity)).toFixed(2);
        console.log("lookupData==++++++++", lookupData);

        await this.addProductLookup(lookupData);

        resItems.push({
          name: orderItemName,
          quantity,
          slug,
          product_id,
          order_item_id,
          image,
          price,
          sale_price,
          discount_amount,
          total_product_amount: +(price * quantity).toFixed(2),
        });

      }

      // #################################### Buy x & Get y ###########################################

      // let buy_get_qtys = await this.fetchBuyGetQtysList();
      // let buyGetTotalPrice = 0;
      // let total_product_qty = 0;
      // let total_applicable_buy_product = 0;
      // let total_applicable_get_product = 0;
      // let total_buy_qty = 0;
      // let isBuyGet = 0;
      // let tempCount = 0;

      // if (buy_get_qtys && buy_get_qtys?.length) {
      //   for (let buyGet of buy_get_qtys) {

      //     tempCount = 0;
      //     total_buy_qty = buyGet?.buy_qty + buyGet?.get_qty;
      //     total_applicable_buy_product = 0;
      //     total_product_qty = 0;
      //     total_applicable_get_product = buyGet?.get_qty;


      //     // Convert outList and inList to arrays of integers
      //     let outListInts =
      //       buyGet?.outList.map((element: any) => Number(element)) || [];
      //     let inListInts =
      //       buyGet?.inList.map((element: any) => Number(element)) || [];

      //     // Filter inList to exclude elements present in outList
      //     let filterInList = inListInts.filter(
      //       (element: any) => !outListInts.includes(element)
      //     );

      //     let filteredProductList = resItems.filter((element: any) =>
      //       filterInList.includes(+element?.product_id.toString())
      //     );

      //     // for (const element of filteredProductList) {
      //     //   const quantity = +element.quantity || 1;
      //     //   net_total += +((+productData?.data?.price) * quantity).toFixed(2);
      //     // }

      //     // total product quantity...
      //     for (let productQty of filteredProductList) {
      //       total_product_qty += +productQty?.quantity;
      //     }

      //     tempCount = total_buy_qty;
      //     while (total_product_qty >= total_buy_qty) {
      //       total_applicable_buy_product++;
      //       isBuyGet++;
      //       // total_buy_qty += buyGet?.buy_qty;
      //       total_buy_qty = total_buy_qty + tempCount;
      //       // total_buy_qty = total_buy_qty * 2;
      //     }
      //     total_applicable_get_product *=
      //       total_applicable_buy_product;


      //     filteredProductList.sort(
      //       (a: any, b: any) => +a.price - +b.price
      //     );

      //     let count = 1;
      //     let buyGetPrice = 0;
      //     let temp_total_applicable_get_product =
      //       total_applicable_get_product;

      //     if (total_applicable_get_product > 0) {
      //       for (let item of filteredProductList) {

      //         buyGetPrice = 0;

      //         if (count <= total_applicable_get_product) {

      //           let total_item_discount =
      //             item?.quantity - temp_total_applicable_get_product;

      //           if (total_item_discount < 0) {
      //             let sale_price = Number(item?.sale_price) || 0;
      //             let discount_amount = Number(item?.discount_amount) || 0;
      //             let final_sale_price = 0;

      //             if (sale_price > 0 && discount_amount > 0) {
      //               final_sale_price = Math.max(sale_price, discount_amount);
      //             } else if (sale_price > 0) {
      //               final_sale_price = sale_price;
      //             } else if (discount_amount > 0) {
      //               final_sale_price = discount_amount;
      //             }

      //             buyGetPrice = +final_sale_price == 0 ? +item?.product?.price * +item?.quantity : +final_sale_price * +item?.quantity;
      //             item.sale_price = 0;


      //             // ############ update Lookup data ##############
      //             let updated_gross_revenue =
      //               +final_sale_price == 0
      //                 ? +item?.price
      //                 : +final_sale_price;


      //             resItems.forEach((product: any) => {
      //               if (product.product_id == item.product_id) {
      //                 // product.price = updated_gross_revenue;
      //                 // product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
      //                 product.promotional_discount_applicable_qty = +item?.quantity;
      //                 product.promotional_discount_amount = +buyGetPrice;
      //               }
      //             });

      //             const updateLookupData = {
      //               order_item_id: item?.order_item_id,
      //               product_id: item?.product_id,
      //               p_net_revenue: `${updated_gross_revenue}`,
      //               promotional_discount_applicable_qty: +item?.quantity,
      //               promotional_discount_amount: +buyGetPrice
      //             };

      //             await this.updateProductLookup(updateLookupData);
      //           } else {
      //             let not_applicable_qty = +(
      //               +item?.quantity -
      //               +temp_total_applicable_get_product
      //             );

      //             //calculate sales amount.....
      //             let sale_price = Number(item?.sale_price) || 0;
      //             let discount_amount = Number(item?.discount_amount) || 0;
      //             let final_sale_price = 0;

      //             if (sale_price > 0 && discount_amount > 0) {
      //               // Pick the greater (or either if equal)
      //               final_sale_price = Math.max(sale_price, discount_amount);
      //             } else if (sale_price > 0) {
      //               final_sale_price = sale_price;
      //             } else if (discount_amount > 0) {
      //               final_sale_price = discount_amount;
      //             }

      //             buyGetPrice =
      //               +final_sale_price == 0
      //                 ? +item?.price *
      //                 (+item?.quantity - +not_applicable_qty)
      //                 : +final_sale_price *
      //                 (+item?.quantity - +not_applicable_qty);
      //             item.sale_price = 0;


      //             // ############ update Lookup data ##############
      //             let updated_gross_revenue =
      //               +final_sale_price == 0
      //                 ? +item?.price
      //                 : +final_sale_price;

      //             resItems.forEach((product: any) => {
      //               if (product.product_id == item.product_id) {
      //                 // product.price = updated_gross_revenue;
      //                 // product.total_product_amount = +(updated_gross_revenue * +item?.quantity).toFixed(2);
      //                 product.promotional_discount_applicable_qty = +item?.quantity - +not_applicable_qty;
      //                 product.promotional_discount_amount = +buyGetPrice;
      //               }
      //             });

      //             const updateLookupData = {
      //               order_item_id: item?.order_item_id,
      //               product_id: item?.product_id,
      //               p_net_revenue: `${updated_gross_revenue}`,
      //               // p_gross_revenue: `${updated_gross_revenue}`,
      //               promotional_discount_applicable_qty: +item?.quantity - +not_applicable_qty,
      //               promotional_discount_amount: +buyGetPrice
      //             };
      //             await this.updateProductLookup(updateLookupData);
      //           }

      //           temp_total_applicable_get_product -= +item?.quantity;
      //           count += +item?.quantity;
      //         } else {
      //           item.sale_price = 0;
      //         }

      //         buyGetTotalPrice += +buyGetPrice;
      //       }

      //       for (let item of resItems) {
      //         if (
      //           !filterInList.includes(+item?.product_id.toString())
      //         ) {
      //           item.sale_price = 0;
      //         }
      //       }
      //     }
      //   }
      // }

      // #################################### Buy x & Get y End ###########################################
      // if (isBuyGet > 0) {
      //   if (+(+net_total_with_promo_discount - (+buyGetTotalPrice)) < 500) {
      //     shipping_total += 50;
      //   }
      // } else {
      //   if ((+net_total) < 500) {
      //     shipping_total += 50;
      //   }
      // }

      shipping_total = cartItemService?.data?.shippingTotal;
      console.log("resItems++++++", resItems);

      const orderRes: any = await this.orderStatusService({
        ...dto,
        resItems,
        order_id,
        walletBalance,
        isWallet: dto?.wallet,
        giftcardWalletBalance,
        isGiftCard: dto?.giftcard,
        ...(dto.coupon_id != null && { coupon_id: dto?.coupon_id }),
        num_items_slod: cartItems?.length,
        // net_total: (isBuyGet > 0) ? +((+net_total_with_promo_discount) - (+buyGetTotalPrice)).toFixed(2) : +(net_total).toFixed(2),
        net_total: Number(+((+cartItemService?.data?.productPriceTotal) - (+cartItemService?.data?.promotional_discount) - (+cartItemService?.data?.productDiscountAmountTotal)).toFixed(2)),
        shipping_total,
        // total_sales: (isBuyGet > 0) ? +((+net_total_with_promo_discount) - (+buyGetTotalPrice)).toFixed(2) : +(net_total).toFixed(2),
        total_sales: Number(((cartItemService?.data?.allTotalAmount)).toFixed(2)),
        user_id,
      });

      return service_success(orderRes)
    } catch (error) {
      return service_error(error);
    }
  }

  async orderStatusService(payload: any) {
    try {
      let methodParts = [];
      const currency = "INR";
      const currencySymbol = "₹";
      let billing_address: any = null;
      let shipping_address: any = null;
      let couponData = null;
      let estimatedDeliveryDate: any = "";
      const payment_method_title = payload?.payment_method === "cod" ? "Cash on Delivery" : "Direct Bank Transfer";
      let bikerDelivery = false

      const now = new Date();
      const options: any = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };
      const formattedDate = now.toLocaleDateString("en-US", options);

      let getUserDetails = await prisma.user.findUnique({
        where: {
          id: payload?.user_id,
        },
        select: {
          id: true,
          username: true,
          first_name: true,
          last_name: true,
          display_name: true,
          email: true,
          phone_no: true,
        },
      });
      let billing: any;
      let shipping: any
      if (payload?.billing_id && payload?.shipping_id) {
        billing = await prisma.userBillingAddress.findUnique({
          where: {
            id: payload?.billing_id,
          },
        });

        if (!billing) {
          billing = await prisma.userBillingAddress.findFirst({
            where: {
              user_id: payload?.user_id,
            },
          });
        }

        let shipping = await prisma.userShippingAddress.findFirst({
          where: {
            id: payload?.shipping_id,
          },
        });

        if (!shipping) {
          shipping = await prisma.userShippingAddress.findFirst({
            where: {
              user_id: payload?.user_id,
            },
          });
        }

        if (billing) {
          billing_address = JSON.parse(billing.meta_data)
        }

        if (shipping) {
          shipping_address = JSON.parse(shipping.meta_data);
        }
      } else {
        billing = await prisma.userBillingAddress.findFirst({
          where: {
            user_id: payload?.user_id,
          },
        });
        shipping = await prisma.userShippingAddress.findFirst({
          where: {
            user_id: payload?.user_id,
          },
        });
        if (billing) {
          billing_address = JSON.parse(billing.meta_data)
        }

        if (shipping) {
          shipping_address = JSON.parse(shipping.meta_data);
        }
      }
      let email =
        billing_address?.email ||
        shipping_address?.email ||
        "";

      if (email) {
        const user = await prisma.user.findUnique({
          where: { id: payload?.user_id, },
          select: { email: true },
        });

        if (!user?.email || user.email.trim() === "") {
          await prisma.user.update({
            where: { id: payload?.user_id, },
            data: { email },
          });
        }
      }
      let zipcode =
        shipping_address && shipping_address?.postcode
          ? shipping_address.postcode
          : "";
      let deliveryDate = await this.DeliveryDate({ zipcode });

      let check_bike_delivery_zip = await prisma.bikerDeliveryPincode.findFirst({
        where: { pincode: zipcode },
        select: {
          message: true,
          store_location:
            { select: { title: true } }
        }
      });
      if (check_bike_delivery_zip) {
        estimatedDeliveryDate = check_bike_delivery_zip.message
        bikerDelivery = true
      }
      else {
        estimatedDeliveryDate = deliveryDate ? deliveryDate?.toLocaleDateString(
          "en-US",
          options
        ) : "";
      }

      let discountAmount = 0;
      let couponAmount = 0;
      let couponType = null;
      let couponDesc: any = "";
      let couponCode = null;
      let couponDetails: any = "";
      let withDiscount = +payload?.total_sales;
      if (payload?.coupon_id && payload?.coupon_id !== undefined) {
        const couponCodeData: any = await couponService.getNewCouponByIdService(BigInt(payload?.coupon_id));
        couponDetails = couponCodeData?.data;

        if ((+couponDetails?.min_order_value) > (+payload?.total_sales)) {
          return service_error(`This coupon requires a minimum order value of ₹${couponDetails?.min_order_value}.`);
        }

        couponType = couponDetails?.type;
        couponAmount = +couponDetails?.amount || 0;
        couponCode = couponDetails?.code;
        couponDesc = couponDetails?.descriptions;
        if (couponType === "parsentage") {
          discountAmount = +((+payload?.net_total * couponAmount) / 100).toFixed(2);
          // if (!couponDetails?.cashback_to_wallet) {
          //   withDiscount = +(+payload?.total_sales - discountAmount).toFixed(2);
          // }
        } else if (couponType === "fixed") {
          discountAmount = couponAmount;
          // if (!couponDetails?.cashback_to_wallet) {
          //   withDiscount = +payload?.total_sales - discountAmount;
          // }
        }

        if (withDiscount < 0) withDiscount = 0;

        if (withDiscount < 500) {
          payload.shipping_total = 50;
        }
        couponData = {
          code: couponCode,
          desc: couponDesc,
          type: couponType,
          amount: couponAmount,
          discountAmount: discountAmount || 0
        };
      }

      let deductFromWallet = 0;
      let amountDeductFromGiftCard = new Decimal(0);
      const totalAmount = new Decimal(+withDiscount); //+ (+payload?.shipping_total)
      // const totalAmount = new Decimal(+withDiscount + (+payload?.shipping_total));
      let totalPayment = Number(totalAmount);
      let haveToPay = Number(totalAmount);

      // ------------------
      // 1. GIFT CARD
      // ------------------
      if (payload?.isGiftCard && payload?.giftcardWalletBalance) {
        const percentageCap = await getAdminSettingMeta("_GIFTCARD_PERCENTAGE_SETTING");
        const giftCardBalance = new Decimal(payload?.giftcardWalletBalance);
        const percentCap = totalAmount.mul((percentageCap / 100) || 0.10).toDecimalPlaces(2);

        if (giftCardBalance.gte(percentCap)) {
          amountDeductFromGiftCard = percentCap;
          totalPayment = +totalAmount.sub(percentCap).toDecimalPlaces(2);
        } else {
          amountDeductFromGiftCard = giftCardBalance;
          totalPayment = +totalAmount.sub(giftCardBalance).toDecimalPlaces(2);
        }
        if (payload?.payment_method === "cod") {
          const updatedGiftCardBalance = giftCardBalance.minus(amountDeductFromGiftCard);
          await prisma.giftCardWallet.update({
            where: {
              user_id: payload?.user_id,
            },
            data: {
              amount: updatedGiftCardBalance,
            }
          });

          await prisma.giftcardTransaction.create({
            data: {
              amount: amountDeductFromGiftCard,
              card: "",
              order_id: payload?.order_id,
              user_id: payload?.user_id,
              current_amount: updatedGiftCardBalance,
              remarks: `Debited (#${payload?.order_id})`
            },
          });
        }
      } else if (!payload?.isWallet && !payload?.isGiftCard) {
        totalPayment = +totalAmount;
        haveToPay = totalPayment
      }

      // ------------------
      // 2. WALLET
      // ------------------
      if (payload?.isWallet && payload?.walletBalance > 0) {
        const remainingAfterGiftCard = new Decimal(totalPayment);
        const walletBalance = new Decimal(payload?.walletBalance);
        let updatedWalletBalance = walletBalance;

        if (remainingAfterGiftCard.lte(walletBalance)) {
          deductFromWallet = +remainingAfterGiftCard.toDecimalPlaces(2);
          totalPayment = 0;
          haveToPay = 0
          updatedWalletBalance = walletBalance.minus(remainingAfterGiftCard);
        } else {
          deductFromWallet = +walletBalance.toDecimalPlaces(2);
          totalPayment = +(remainingAfterGiftCard.minus(walletBalance)).toDecimalPlaces(2);
          haveToPay = totalPayment
          updatedWalletBalance = new Decimal(0);
        }
        if (payload?.payment_method === "cod" || (haveToPay === 0)) {
          const createOrderWallet = await prisma.orderWallet.create({
            data: {
              order_id: payload?.order_id,
              amount: deductFromWallet,
            },
          });

          if (createOrderWallet?.id) {
            await prisma.wallet.updateMany({
              where: {
                user_id: payload?.user_id,
              },
              data: {
                total_amount: +updatedWalletBalance,
              },
            });

            const orderWallet = await prisma.orderWallet.findFirst({
              where: {
                order_id: payload?.order_id,
              },
              select: {
                id: true,
              },
            });

            await prisma.walletTransaction.create({
              data: {
                amount: deductFromWallet,
                current_amount: +updatedWalletBalance,
                user_id: payload?.user_id,
                created_at: new Date(),
                transaction_type: "DEBIT",
                remarks: `Debited (#${payload?.order_id})`,
                platform_order_id: `${payload?.order_id}`,
                platform: `store`,
                order_wallet_id: orderWallet?.id,
              },
            });
          }
        }
      } else if (!payload?.isWallet && !payload?.isGiftCard) {
        totalPayment = +totalAmount;
        haveToPay = totalPayment
      }

      const usedGiftCard = amountDeductFromGiftCard.gt(0);
      const usedWallet = deductFromWallet > 0;
      const usedExternal = haveToPay > 0;

      if (usedGiftCard) methodParts.push("giftcard");
      if (usedWallet) methodParts.push("wallet");

      const selectedMethod = (payload?.payment_method || "").toLowerCase();

      if (usedExternal) {
        if (selectedMethod.includes("cod")) {
          methodParts.push("cod");
        } else if (selectedMethod.includes("razorpay")) {
          methodParts.push("razorpay");
        } else {
          methodParts.push("");
        }
      }
      const payment_method = methodParts.join(" + ");

      const res = await prisma.order_status.create({
        data: {
          order_id: payload?.order_id,
          total_sales: `${totalPayment}`,
          num_items_slod: +payload?.num_items_slod,
          shipping_total: `${payload?.shipping_total}`,
          net_total: `${payload?.net_total}`,
          payment_method: payment_method.toLowerCase(),
          payment_method_title: payment_method_title,
          currency: currency,
          currency_symbol: currencySymbol,
          billing: JSON.stringify(billing_address) || "",
          shipping: JSON.stringify(shipping_address) || "",
          order_status_id: 2,
          couponId: payload?.coupon_id !== "" ? payload?.coupon_id : null,
          coupon_metadata: JSON.stringify(couponData) || "",
          discount_total: couponDetails?.cashback_to_wallet ? "0" : `${discountAmount.toFixed(2)}`,
          discount_cb_to_wallet: couponDetails?.cashback_to_wallet ? `${discountAmount.toFixed(2)}` : "0"
        },
      });
      let rzp_order_id: any = ""
      if (payload?.payment_method === "cod" || haveToPay === 0) {
        await prisma.cart.deleteMany({
          where: {
            customer_id: payload?.user_id,
          },
        });
        await prisma.abandonedCart.deleteMany({
          where: {
            customer_id: payload?.user_id,
          },
        });

        await prisma.cartItemHolding.delete({
          where: {
            user_id: payload?.user_id,
          },
        });
        await prisma.order_notes.create({
          data: {
            order_id: payload?.order_id,
            user_id: payload?.user_id,
            note: haveToPay === 0 ? `Payment was successfully completed using Wallet. Order status changed from 'Pending payment' to 'Processing'.` : `Payment will be collected upon delivery. Order status changed from 'Pending payment' to 'Processing'.`,
            created_at: new Date(),
          },
        });

        setImmediate(async () => {
          try {
            const to =
              getUserDetails?.email ||
              billing_address?.email ||
              "";

            let orderItems = "";
            if (Array.isArray(payload?.resItems) && payload.resItems.length) {
              orderItems = payload.resItems
                .map(item => `
                            <tr>
                            <td>${item?.name}</td>
                            <td>${item?.quantity}</td>
                            <td>₹${item?.total_product_amount}</td>
                            </tr>
                              `).join("")
            }

            let customerBillingAddress: any = billing_address ? billing_address : "";
            let customerShippingAddress: any = shipping_address ? shipping_address : ""

            const order_update_message = orderUpdateMessage("Processing")
            let orData = {
              order_update_message: order_update_message,
              billing_address: customerBillingAddress,
              shipping_address: customerShippingAddress,
              user_name: `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
              order_id: `#${payload?.order_id}`,
              order_date: formattedDate,
              order_status: `Processing`,
              order_items: orderItems,
              payment_method: payment_method,
              item_subtotal: `₹${(+(payload?.net_total)).toFixed(2)}`,
              shipping_total: `₹${payload?.shipping_total}`,
              wallet_total: `₹${deductFromWallet}`,
              total: `₹${(+totalPayment).toFixed(2)}`,
            };

            const send_email = await orderSendEmail(to, orData, "customer_invoice");
            const send_wp = await whatsappService.sendWpOrderMessage(payload?.order_id, estimatedDeliveryDate);

            if (send_wp?.success) {
              const send_invoice = await whatsappService.sendInvoiceService(payload?.order_id);
            }
            const send_push_notification = await firebaseService.orderConfirmationNotificationService(payload?.order_id,);
            if (process.env.OTP_SMS_SEND === "true") {
              const send_sms = await sendOrderSMS(payload?.order_id,)
            }
          } catch (error) {
            return service_error("something went to wrong", error);
          }
        });

      } else if (payload?.payment_method === "razorpay" && haveToPay !== 0) {

        const res = await prisma.order_status.update({
          where: {
            order_id: payload?.order_id,
          },
          data: {
            order_status_id: 1,
          },
        });
        const razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID!,
          key_secret: process.env.RAZORPAY_KEY_SECRET!,
        });

        const orderAmount = new Decimal(totalPayment)
        const options = {
          amount: +(orderAmount.mul(100)),
          currency: currency || "INR",
          receipt: `order_rcptid_${payload?.order_id}`,
          notes: {
            orderId: (payload?.order_id).toString(),
            userId: (payload?.user_id).toString(),
            purpose: "PINKPAWS_ORDER"
          }
        };

        const razorpayOrder = await razorpay.orders.create(options);
        if (razorpayOrder) {
          const updateOrder = await this.updateOrderPaymentInfo(payload?.order_id, razorpayOrder);
          rzp_order_id = razorpayOrder.id;
        } else {
          return service_error("Order failed. Try again later.")
        }
      }

      let result: any = {
        orderId: payload?.order_id,
        payment_method: payment_method,
        currency: currency,
        currency_symbol: currencySymbol,
        total: +totalPayment,
        ...(payload?.payment_method === "razorpay" && {
          razorpayOrderId: rzp_order_id || "",
        }),
        bikerDelivery: bikerDelivery,
        date: formattedDate,
        estimatedDeliveryDate: estimatedDeliveryDate,
        order_number: payload?.order_id,
        order_items: payload?.resItems,
        couponDetails: couponData,
        deduct_from_giftcard: amountDeductFromGiftCard,
        deduct_from_wellet: deductFromWallet,
        shipping_total: `${payload?.shipping_total}`,
        billing_address,
        shipping_address,
      };

      return service_success(result)
    } catch (error) {
      return service_error(error);
    }
  }

  async updateOrderPaymentInfo(orderId: bigint, razorpayOrder: any) {
    return prisma.order.update({
      where: { id: orderId },
      data: {
        order_key: razorpayOrder.id,
        razorpay_amount: `${razorpayOrder.amount / 100}`,
      }
    });
  }

  async checkCartHoldingItems(userId: bigint) {
    try {
      const checkCart = await prisma.cartItemHolding.count({
        where: {
          user_id: userId,
        },
      });
      const productIds = [];
      const bundleIds = [];
      const productVariationIds = [];
      const cartItems = []
      if (checkCart) {
        const getCartHoldingData = await prisma.cartItemHolding.findFirst({
          where: {
            user_id: userId,
          },
          select: {
            items: true,
            created_at: true,
            expired_at: true,
          },
        });

        // console.log('cu: ', new Date(`${getCartHoldingData?.created_at}`), new Date(`${getCartHoldingData?.expired_at}`));
        // Get the current date
        var currentDate = new Date();
        var updatedDate = new Date(`${getCartHoldingData?.expired_at}`);

        // Calculate the difference in milliseconds
        var differenceInMilliseconds =
          updatedDate.getTime() - currentDate.getTime();

        // Convert milliseconds to minutes
        var differenceInMinutes = differenceInMilliseconds / 60000;

        // Output the difference in minutes
        console.log("Difference in minutes:", differenceInMinutes);
        console.log("Difference in minutes:", differenceInMinutes + 0.15);
        // console.log("Formatted updated date:", formattedUpdatedDate);
        if (differenceInMinutes + 0.15 < 0) {
          return service_error("Order timeout.");
        }

        const items = JSON.parse(getCartHoldingData?.items!);
        console.log("item++++++", items);

        const parsedItems = items.map(item => JSON.parse(item));
        cartItems.push(...parsedItems);

        for (let item of items) {
          const itm = JSON.parse(item);

          if (itm?.variation_id) {
            productVariationIds.push(+itm.variation_id);
          }
          if (itm?.bundle_id) {
            bundleIds.push(+itm?.bundle_id)
          }
          if (itm?.product_id) {
            productIds.push(+itm.product_id);
          }
        }
      } else {
        return service_error("Order is failed. Something went to be wrong!!");
      }

      return service_success({ productIds, bundleIds, productVariationIds, cartItems });
    } catch (error) {
      return service_error(error);
    }
  }

  async fetchCart(user_id: bigint,) {
    try {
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
              itemCode: true,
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
              itemCode: true,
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
      return service_success(cartData)
    } catch (error) {
      return service_error(error)
    }
  }

  async createOrderService(payload: { userId: number }) {
    try {
      const res = await prisma.order.create({
        data: {
          pink_id: 1,
          migration: false,
          customer_id: payload?.userId,
          order_key: "",
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateOrderForRazorpayService(orderId: number, razorpay_amount: string) {
    try {
      const res = await prisma.order.update({
        where: {
          id: orderId
        },
        data: {
          razorpay_amount: `${+(+razorpay_amount / 100)}`
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getOrderStateId(orderStateTitle: string) {
    try {
      const res = await prisma.orderState.findFirst({
        where: {
          title: orderStateTitle,
        },
        select: {
          id: true,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateOrderService(
    order_state_id: number,
    orderId: number,
    orderStatus: string,
    update_note: string,
    currentStatus?: string,
    cancellation_reason_id?: bigint
  ) {
    try {
      const options: any = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };

      let res = null;
      let currntOrderStatusData = await prisma.order_status.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          id: true,
          payment_method: true,
          order_status: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });

      if (currntOrderStatusData && currntOrderStatusData?.id) {
        let paymentMethod = `${currntOrderStatusData?.payment_method?.toLowerCase()}`;

        let orderData = await prisma.order.findFirst({
          where: {
            id: orderId,
          },
          select: {
            id: true,
            customer_id: true,
          },
        });

        let userId = orderData?.customer_id;

        if (orderStatus === "return" || orderStatus === "cancelled") {
          let walletData = await prisma.wallet.findFirst({
            where: {
              user_id: userId,
            },
            select: {
              id: true,
              user_id: true,
              total_amount: true,
            },
          });

          let walletAmount = walletData?.total_amount
            ? +walletData?.total_amount
            : 0;


          let giftCardWalletData = await prisma.giftCardWallet.findFirst({
            where: {
              user_id: userId,
            },
            select: {
              id: true,
              user_id: true,
              amount: true,
            },
          });

          let giftCardWalletAmount = giftCardWalletData?.amount
            ? +giftCardWalletData?.amount
            : 0;

          res = await prisma.order_status.update({
            where: {
              order_id: orderId,
            },
            data: {
              order_status_id: order_state_id,
              cancellation_reason_id: cancellation_reason_id
            },
          });
          // await prisma.adminLog.create({
          //   data: {
          //     note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
          //     field: "order",
          //     status: "updated"
          //   }
          // })
          // await prisma.order_notes.create({
          //   data: {
          //     order_id: orderId,
          //     user_id: userId,
          //     note: update_note,
          //     created_at: new Date(),
          //   }
          // })
          // await prisma.order_notes.create({
          //   data: {
          //     order_id: orderId,
          //     user_id: userId,
          //     note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
          //     created_at: new Date(),
          //   },
          // });

          if (paymentMethod === "wallet + cod" || paymentMethod === "giftcard + cod" || paymentMethod === "giftcard + wallet + cod") {
            const awb = await prisma.order.findFirst({
              where: {
                id: orderId,
              },
              select: {
                Order_awb_numbers: {
                  select: {
                    awb_number: true
                  }
                },
                order_status: {
                  select: {
                    isDelivered: true,
                  },
                },
              },
            });
            const awb_number = awb?.Order_awb_numbers
              ?.map((item) => item.awb_number)
              .filter(Boolean);
            if (awb_number && awb_number.length > 0) {
              const shippingService: any = await DTDCTrackShipment(
                awb_number[0]
              );
              if (shippingService?.data?.status === "SUCCESS") {
                const delivered = (
                  shippingService.data.trackDetails as any[]
                ).find((detail) => detail.strCode === "DLV");

                const isDelivered = awb?.order_status?.isDelivered;
                if (delivered || isDelivered) {
                  let orderStatusData = await prisma.order_status.findFirst({
                    where: {
                      order_id: orderId,
                    },
                    select: {
                      id: true,
                      total_sales: true,
                    },
                  });

                  let saleAmount = orderStatusData?.total_sales
                    ? +orderStatusData?.total_sales
                    : 0;

                  let updateWallet = await prisma.wallet.updateMany({
                    where: {
                      user_id: userId,
                    },
                    data: {
                      total_amount: +(walletAmount + saleAmount).toFixed(2),
                    },
                  });

                  if (updateWallet?.count) {
                    let getCurrentAmount = await prisma.wallet.findFirst({
                      where: {
                        user_id: userId,
                      },
                      select: {
                        id: true,
                        user_id: true,
                        total_amount: true,
                      },
                    });

                    let currentWalletAmount = getCurrentAmount?.total_amount;

                    await prisma.walletTransaction.create({
                      data: {
                        amount: saleAmount,
                        payment_id: "",
                        current_amount: currentWalletAmount,
                        user_id: userId,
                        created_at: new Date(),
                        transaction_type: "CREDIT",
                        remarks: `Refunded (#${orderId})`,
                        platform_order_id: `${orderId}`,
                        platform: `store`,
                      },
                    });
                  }
                }
                else {
                  let orderWalletCheck = await prisma.orderWallet.findFirst({
                    where: {
                      order_id: orderId,
                    },
                  });

                  if (orderWalletCheck) {
                    let getOrderData = await prisma.orderWallet.findFirst({
                      where: {
                        order_id: orderId,
                      },
                      select: {
                        amount: true,
                        id: true,
                      },
                    });

                    let orderWalletAmount = getOrderData?.amount
                      ? +getOrderData?.amount
                      : 0;

                    let updateWallet = await prisma.wallet.updateMany({
                      where: {
                        user_id: userId,
                      },
                      data: {
                        total_amount: walletAmount + orderWalletAmount,
                      },
                    });

                    if (updateWallet?.count) {
                      let getCurrentAmount = await prisma.wallet.findFirst({
                        where: {
                          user_id: userId,
                        },
                        select: {
                          id: true,
                          user_id: true,
                          total_amount: true,
                        },
                      });

                      let currentWalletAmount = getCurrentAmount?.total_amount;

                      await prisma.walletTransaction.create({
                        data: {
                          amount: orderWalletAmount,
                          payment_id: "",
                          current_amount: currentWalletAmount,
                          user_id: userId,
                          created_at: new Date(),
                          transaction_type: "CREDIT",
                          remarks: `Refunded (#${orderId})`,
                          platform_order_id: `${orderId}`,
                          platform: `store`,
                        },
                      });

                      res = await prisma.order_status.update({
                        where: {
                          order_id: orderId,
                        },
                        data: {
                          order_status_id: order_state_id,
                        },
                      });
                      await prisma.adminLog.create({
                        data: {
                          note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                          field: "order",
                          status: "updated"
                        }
                      })
                      await prisma.order_notes.create({
                        data: {
                          order_id: orderId,
                          user_id: userId,
                          note: update_note,
                          created_at: new Date(),
                        }
                      })
                      await prisma.order_notes.create({
                        data: {
                          order_id: orderId,
                          user_id: userId,
                          note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
                          created_at: new Date(),
                        },
                      });
                    }
                  }
                }
              }
            }
            else {
              let orderWalletCheck = await prisma.orderWallet.findFirst({
                where: {
                  order_id: orderId,
                },
              });

              if (orderWalletCheck) {
                let getOrderData = await prisma.orderWallet.findFirst({
                  where: {
                    order_id: orderId,
                  },
                  select: {
                    amount: true,
                    id: true,
                  },
                });

                let orderWalletAmount = getOrderData?.amount
                  ? +getOrderData?.amount
                  : 0;

                let updateWallet = await prisma.wallet.updateMany({
                  where: {
                    user_id: userId,
                  },
                  data: {
                    total_amount: walletAmount + orderWalletAmount,
                  },
                });

                if (updateWallet?.count) {
                  let getCurrentAmount = await prisma.wallet.findFirst({
                    where: {
                      user_id: userId,
                    },
                    select: {
                      id: true,
                      user_id: true,
                      total_amount: true,
                    },
                  });

                  let currentWalletAmount = getCurrentAmount?.total_amount;

                  await prisma.walletTransaction.create({
                    data: {
                      amount: orderWalletAmount,
                      payment_id: "",
                      current_amount: currentWalletAmount,
                      user_id: userId,
                      created_at: new Date(),
                      transaction_type: "CREDIT",
                      remarks: `Refunded (#${orderId})`,
                      platform_order_id: `${orderId}`,
                      platform: `store`,
                    },
                  });
                }
              }

              const giftcardWallet = await prisma.giftCardWallet.findFirst({
                where: {
                  user_id: userId,
                }
              })

              const giftcardTransaction = await prisma.giftcardTransaction.findFirst({
                where: {
                  order_id: orderId,
                  user_id: userId,
                }
              })

              console.log("giftcardTransaction+++++++", giftcardTransaction);


              if (giftcardTransaction) {
                let updateGiftcardWallet = await prisma.giftCardWallet.updateMany({
                  where: {
                    user_id: userId,
                  },
                  data: {
                    amount: Number(giftcardWallet?.amount) + Number(giftcardTransaction?.amount),
                  },
                });

                await prisma.giftcardTransaction.create({
                  data: {
                    amount: Number(giftcardTransaction?.amount),
                    card: "",
                    order_id: orderId,
                    user_id: userId,
                    current_amount: Number(giftcardWallet?.amount) + Number(giftcardTransaction?.amount),
                    remarks: `Refunded (#${orderId})`
                  },
                });
              }

              res = await prisma.order_status.update({
                where: {
                  order_id: orderId,
                },
                data: {
                  order_status_id: order_state_id,
                },
              });
              await prisma.adminLog.create({
                data: {
                  note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                  field: "order",
                  status: "updated"
                }
              })
              await prisma.order_notes.create({
                data: {
                  order_id: orderId,
                  user_id: userId,
                  note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
                  created_at: new Date(),
                },
              });
            }
          }
          else if (paymentMethod === "cod") {
            const awb = await prisma.order.findFirst({
              where: {
                id: orderId,
              },
              select: {
                Order_awb_numbers: {
                  select: {
                    awb_number: true
                  }
                },
                order_status: {
                  select: {
                    isDelivered: true,
                  },
                },
              },
            });
            const awb_number = awb?.Order_awb_numbers
              ?.map((item) => item?.awb_number)
              .filter(Boolean);
            try {
              if (awb_number && awb_number.length > 0) {
                const shippingService: any = await DTDCTrackShipment(
                  awb_number[0]
                );
                // console.log("shippingService++++++++++++++", shippingService);
                if (shippingService?.data?.status === "SUCCESS") {
                  const deliverd_code = shippingService?.data?.trackDetails.map(det => det.strCode)
                  const deliverd_action = shippingService?.data?.trackDetails.map(det => det.strAction)

                  const delivered = deliverd_code.some((code, index) => {
                    return code === "DLV";
                  });
                  const isDelivered = awb?.order_status?.isDelivered;
                  if (delivered || isDelivered) {
                    let orderStatusData = await prisma.order_status.findFirst({
                      where: {
                        order_id: orderId,
                      },
                      select: {
                        id: true,
                        total_sales: true,
                      },
                    });

                    let saleAmount = orderStatusData?.total_sales
                      ? +orderStatusData?.total_sales
                      : 0;

                    let updateWallet = await prisma.wallet.updateMany({
                      where: {
                        user_id: userId,
                      },
                      data: {
                        total_amount: +(walletAmount + saleAmount).toFixed(2),
                      },
                    });

                    if (updateWallet?.count) {
                      let getCurrentAmount = await prisma.wallet.findFirst({
                        where: {
                          user_id: userId,
                        },
                        select: {
                          id: true,
                          user_id: true,
                          total_amount: true,
                        },
                      });

                      let currentWalletAmount = getCurrentAmount?.total_amount;

                      await prisma.walletTransaction.create({
                        data: {
                          amount: saleAmount,
                          payment_id: "",
                          current_amount: currentWalletAmount,
                          user_id: userId,
                          created_at: new Date(),
                          transaction_type: "CREDIT",
                          remarks: `Refunded (#${orderId})`,
                          platform_order_id: `${orderId}`,
                          platform: `store`,
                        },
                      });
                    }
                  }
                }
                //  else {
                //   res = await prisma.order_status.update({
                //     where: {
                //       order_id: orderId,
                //     },
                //     data: {
                //       order_status_id: order_state_id,
                //     },
                //   });
                //   await prisma.adminLog.create({
                //     data: {
                //       note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                //       field: "order",
                //       status: "updated"
                //     }
                //   })
                //   await prisma.order_notes.create({
                //     data: {
                //       order_id: orderId,
                //       user_id: userId,
                //       note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
                //       created_at: new Date(),
                //     },
                //   });
                // }
              }
              else {
                res = await prisma.order_status.update({
                  where: {
                    order_id: orderId,
                  },
                  data: {
                    order_status_id: order_state_id,
                    cancellation_reason_id: cancellation_reason_id
                  },
                });
              }
            } catch (error: any) {
              return service_error(`Error tracking shipment`);
            }
          }
          else {
            if ((paymentMethod === "razorpay" || paymentMethod === "wallet + razorpay" || paymentMethod === "wallet" || paymentMethod === "giftcard + wallet" || paymentMethod === "giftcard + wallet + razorpay") && (currentStatus === "processing" || currentStatus === "completed")) {
              const amount = await prisma.order.findFirst({
                where: {
                  id: orderId,
                },
                select: {
                  razorpay_amount: true,
                }
              })
              let getOrderData = await prisma.orderWallet.findFirst({
                where: {
                  order_id: orderId,
                },
                select: {
                  amount: true,
                  id: true,
                },
              });

              let orderWalletAmount = getOrderData?.amount
                ? +getOrderData?.amount
                : 0;

              let updateWallet = await prisma.wallet.updateMany({
                where: {
                  user_id: userId,
                },
                data: {
                  total_amount: walletAmount + Number(amount?.razorpay_amount) + orderWalletAmount,
                },
              });

              if (updateWallet?.count) {
                let getCurrentAmount = await prisma.wallet.findFirst({
                  where: {
                    user_id: userId,
                  },
                  select: {
                    id: true,
                    user_id: true,
                    total_amount: true,
                  },
                });

                let currentWalletAmount = getCurrentAmount?.total_amount;

                await prisma.walletTransaction.create({
                  data: {
                    amount: Number(amount?.razorpay_amount) + orderWalletAmount,
                    payment_id: "",
                    current_amount: currentWalletAmount,
                    user_id: userId,
                    created_at: new Date(),
                    transaction_type: "CREDIT",
                    remarks: `Refunded (#${orderId})`,
                    platform_order_id: `${orderId}`,
                    platform: `store`,
                  },
                });
              }

              const giftcardWallet = await prisma.giftCardWallet.findFirst({
                where: {
                  user_id: userId,
                }
              })

              const giftcardTransaction = await prisma.giftcardTransaction.findFirst({
                where: {
                  order_id: orderId,
                  user_id: userId,
                }
              })

              console.log("giftcardTransaction2+++++++", giftcardTransaction);

              if (giftcardTransaction) {
                let updateGiftcardWallet = await prisma.giftCardWallet.updateMany({
                  where: {
                    user_id: userId,
                  },
                  data: {
                    amount: Number(giftcardWallet?.amount) + Number(giftcardTransaction?.amount),
                  },
                });

                await prisma.giftcardTransaction.create({
                  data: {
                    amount: Number(giftcardTransaction?.amount),
                    card: "",
                    order_id: orderId,
                    user_id: userId,
                    current_amount: Number(giftcardWallet?.amount) + Number(giftcardTransaction?.amount),
                    remarks: `Refunded (#${orderId})`
                  },
                });
              }

              res = await prisma.order_status.update({
                where: {
                  order_id: orderId,
                },
                data: {
                  order_status_id: order_state_id,
                },
              });
              await prisma.adminLog.create({
                data: {
                  note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                  field: "order",
                  status: "updated"
                }
              })
            }
          }

          await prisma.order_notes.create({
            data: {
              order_id: orderId,
              user_id: userId,
              note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
              created_at: new Date(),
            },
          });
          await prisma.order_notes.create({
            data: {
              order_id: orderId,
              user_id: userId,
              note: update_note,
              created_at: new Date(),
            }
          })
        } else {
          res = await prisma.order_status.update({
            where: {
              order_id: orderId,
            },
            data: {
              order_status_id: order_state_id,
            },
          });
          await prisma.appReview.updateMany({
            where: {
              user_id: userId
            },
            data: {
              isClosed: false
            }
          });
          await prisma.adminLog.create({
            data: {
              note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
              field: "order",
              status: "updated"
            }
          })
          await prisma.order_notes.create({
            data: {
              order_id: orderId,
              user_id: userId,
              note: update_note,
              created_at: new Date(),
            }
          })
          if (currntOrderStatusData?.order_status?.title !== orderStatus) {
            await prisma.order_notes.create({
              data: {
                order_id: orderId,
                user_id: userId,
                note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
                created_at: new Date(),
              },
            });
          }
        }

        if (
          orderStatus === "cancelled" ||
          orderStatus === "cancelled without refund" ||
          orderStatus === "return" ||
          orderStatus === "return without refund"
        ) {
          let getOrderStatusData = await prisma.order.findFirst({
            where: {
              id: orderId,
            },
            select: {
              id: true,
              order_items: {
                select: {
                  order_product_lookup: {
                    select: {
                      product_id: true,
                      variation_id: true,
                      p_qty: true,
                      p_net_revenue: true,
                      product: {
                        select: {
                          id: true,
                          name: true,
                        },
                      },
                    },
                  },
                },
              },
              order_status: {
                select: {
                  order_status: {
                    select: {
                      id: true,
                      title: true,
                    },
                  },
                  shipping_total: true,
                  net_total: true,
                  total_sales: true,
                  payment_method: true,
                  date_created: true,
                  billing: true,
                  shipping: true,
                },
              },
              user: {
                select: {
                  id: true,
                  username: true,
                  first_name: true,
                  last_name: true,
                  display_name: true,
                  email: true,
                },
              },
            },
          });

          let walletData = await prisma.orderWallet.findFirst({
            where: {
              order_id: orderId
            },
            select: {
              id: true,
              amount: true,
            }
          })

          if (getOrderStatusData && getOrderStatusData?.order_items) {
            for (let rollback of getOrderStatusData?.order_items) {
              let product_id = rollback?.order_product_lookup?.product_id;
              let product_quantity =
                rollback?.order_product_lookup?.p_qty != undefined
                  ? rollback?.order_product_lookup?.p_qty
                  : 0;
              let variation_id = rollback?.order_product_lookup?.variation_id;

              if (variation_id != null && variation_id != undefined) {
                let checkVariation = await prisma.productVariation.findFirst({
                  where: {
                    id: variation_id,
                  },
                  select: {
                    id: true,
                    stock_quantity: true,
                  },
                });

                if (checkVariation && checkVariation?.id) {
                  let variationStockQuantity = checkVariation?.stock_quantity
                    ? checkVariation?.stock_quantity
                    : 0;
                  let updateStock = await prisma.productVariation.update({
                    where: {
                      id: variation_id,
                    },
                    data: {
                      stock_quantity: variationStockQuantity + product_quantity,
                    },
                  });
                }
              } else if (product_id != null && product_id != undefined) {
                let checkProduct = await prisma.product.findFirst({
                  where: {
                    id: product_id,
                  },
                  select: {
                    id: true,
                    stock_quantity: true,
                  },
                });

                if (checkProduct && checkProduct?.id) {
                  let variationStockQuantity = checkProduct?.stock_quantity
                    ? checkProduct?.stock_quantity
                    : 0;
                  let updateStock = await prisma.product.update({
                    where: {
                      id: product_id,
                    },
                    data: {
                      stock_quantity: variationStockQuantity + product_quantity,
                    },
                  });
                }
              } else {
              }
            }
          }

          let to: any =
            getOrderStatusData &&
              getOrderStatusData?.id &&
              getOrderStatusData?.user?.email
              ? getOrderStatusData?.user?.email
              : "";

          if (getOrderStatusData != null && getOrderStatusData?.id) {
            if (to === "") {
              // return service_error("User email isn't available!")
            } else {
              let orderItems = ``;
              for (let item of getOrderStatusData?.order_items) {
                orderItems += `<tr>
                            <td>${item?.order_product_lookup?.product?.name}</td>
                            <td>${item?.order_product_lookup?.p_qty}</td>
                            <td>₹${(+(item?.order_product_lookup?.p_net_revenue)).toFixed(2)}</td>
                            </tr>`;
              }

              let customerBillingAddress = getOrderStatusData?.order_status?.billing ? JSON.parse(getOrderStatusData?.order_status?.billing) : "";
              let customerShippingAddress = getOrderStatusData?.order_status?.shipping ? JSON.parse(getOrderStatusData?.order_status?.shipping) : ""
              let orderDateinDay = getOrderStatusData?.order_status?.date_created?.toLocaleDateString("en-US", options);
              const order_update_message = orderUpdateMessage(getOrderStatusData?.order_status?.order_status?.title)
              let orData = {
                order_update_message: order_update_message,
                billing_address: customerBillingAddress,
                shipping_address: customerShippingAddress,
                user_name: `${getOrderStatusData?.user?.first_name} ${getOrderStatusData?.user?.last_name}`,
                order_id: `#${getOrderStatusData?.id}`,
                order_date: orderDateinDay,
                order_status: `${getOrderStatusData?.order_status?.order_status?.title}`,
                order_items: orderItems,
                payment_method: `${getOrderStatusData?.order_status?.payment_method}`,
                item_subtotal: `₹${(+(getOrderStatusData?.order_status?.net_total)).toFixed(2)}`,
                shipping_total: `₹${getOrderStatusData?.order_status?.shipping_total}`,
                wallet_total: `₹${walletData == null
                  ? 0
                  : walletData?.amount
                  }`,
                total: `₹${(+(getOrderStatusData?.order_status?.total_sales)).toFixed(2)}`,
              };
              res = await prisma.order_status.update({
                where: {
                  order_id: orderId,
                },
                data: {
                  order_status_id: order_state_id,
                },
              });
              await prisma.adminLog.create({
                data: {
                  note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                  field: "order",
                  status: "updated"
                }
              })
              orderSendEmail(to, orData, "");
              // console.log("send email 1");
            }
          }
          setImmediate(async () => {
            try {
              const send_wp = await whatsappService.sendWpCancelOrderService(orderId)
              // console.log("send_wp--->>>>", send_wp);

            } catch (error) {
              return service_error(error);
            }
          });
          // const send_wp = await whatsappService.sendWpCancelOrderService(orderId)
        }
      } else {
        service_error("Something went to be wrong!");
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateOrderDeliveryService(order_id: bigint,
    isDelivered: boolean) {
    try {
      const orser_status = await prisma.order_status.findUnique({
        where: {
          order_id
        }
      })
      if (orser_status?.order_status_id === BigInt(5)) {
        return service_error("Order is not completed yet!")
      }
      const update = await prisma.order_status.update({
        where: {
          order_id
        },
        data: {
          isDelivered: isDelivered
        }
      })
      return service_success(update)
    } catch (error) {
      return service_error(error);
    }
  }

  async customerUpdateOrderService(
    order_state_id: number,
    orderId: number,
    orderStatus: string,
    currentStatus?: string,
    cancellation_reason_id?: bigint
  ) {
    try {
      const options: any = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };

      let res = null;
      let currntOrderStatusData = await prisma.order_status.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          id: true,
          payment_method: true,
          order_status: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });

      if (currntOrderStatusData && currntOrderStatusData?.id) {
        let paymentMethod = `${currntOrderStatusData?.payment_method.toLowerCase()}`;

        let orderData = await prisma.order.findFirst({
          where: {
            id: orderId,
          },
          select: {
            id: true,
            customer_id: true,
          },
        });

        let userId = orderData?.customer_id;

        if (orderStatus === "refunded" || orderStatus === "cancelled") {
          let walletData = await prisma.wallet.findFirst({
            where: {
              user_id: userId,
            },
            select: {
              id: true,
              user_id: true,
              total_amount: true,
            },
          });

          let walletAmount = walletData?.total_amount
            ? +walletData?.total_amount
            : 0;

          res = await prisma.order_status.update({
            where: {
              order_id: orderId,
            },
            data: {
              order_status_id: order_state_id,
              cancellation_reason_id: cancellation_reason_id
            },
          });
          await prisma.adminLog.create({
            data: {
              note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}. id: ${orderId},`,
              field: "order",
              status: "updated"
            }
          })
          await prisma.order_notes.create({
            data: {
              order_id: orderId,
              user_id: userId,
              note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
              created_at: new Date(),
            },
          });

          if (paymentMethod === "wallet + cod" || paymentMethod === "giftcard + cod" || paymentMethod === "giftcard + wallet + cod") {
            const awb = await prisma.order.findFirst({
              where: {
                id: orderId,
              },
              select: {
                Order_awb_numbers: {
                  select: {
                    awb_number: true
                  }
                },
                // order_items: {
                //   select: {
                //     order_product_lookup: {
                //       select: {
                //         awb_number: true,
                //       },
                //     },
                //   },
                // },
              },
            });
            const awb_number = awb?.Order_awb_numbers
              ?.map((item) => item.awb_number)
              .filter(Boolean);
            if (awb_number && awb_number.length > 0) {
              const shippingService: any = await DTDCTrackShipment(
                awb_number[0]
              );
              if (shippingService?.data?.status === "SUCCESS") {
                const delivered = (
                  shippingService.data.trackDetails as any[]
                ).find((detail) => detail.strCode === "DLV");
                if (delivered) {
                  let orderStatusData = await prisma.order_status.findFirst({
                    where: {
                      order_id: orderId,
                    },
                    select: {
                      id: true,
                      total_sales: true,
                    },
                  });

                  let saleAmount = orderStatusData?.total_sales
                    ? +orderStatusData?.total_sales
                    : 0;

                  let updateWallet = await prisma.wallet.updateMany({
                    where: {
                      user_id: userId,
                    },
                    data: {
                      total_amount: +(walletAmount + saleAmount).toFixed(2),
                    },
                  });

                  if (updateWallet?.count) {
                    let getCurrentAmount = await prisma.wallet.findFirst({
                      where: {
                        user_id: userId,
                      },
                      select: {
                        id: true,
                        user_id: true,
                        total_amount: true,
                      },
                    });

                    let currentWalletAmount = getCurrentAmount?.total_amount;

                    await prisma.walletTransaction.create({
                      data: {
                        amount: saleAmount,
                        payment_id: "",
                        current_amount: currentWalletAmount,
                        user_id: userId,
                        created_at: new Date(),
                        transaction_type: "CREDIT",
                        remarks: `Refunded (#${orderId})`,
                        platform_order_id: `${orderId}`,
                        platform: `store`,
                      },
                    });
                  }
                }
                else {
                  let orderWalletCheck = await prisma.orderWallet.findFirst({
                    where: {
                      order_id: orderId,
                    },
                  });

                  if (orderWalletCheck) {
                    let getOrderData = await prisma.orderWallet.findFirst({
                      where: {
                        order_id: orderId,
                      },
                      select: {
                        amount: true,
                        id: true,
                      },
                    });

                    let orderWalletAmount = getOrderData?.amount
                      ? +getOrderData?.amount
                      : 0;

                    let updateWallet = await prisma.wallet.updateMany({
                      where: {
                        user_id: userId,
                      },
                      data: {
                        total_amount: walletAmount + orderWalletAmount,
                      },
                    });

                    if (updateWallet?.count) {
                      let getCurrentAmount = await prisma.wallet.findFirst({
                        where: {
                          user_id: userId,
                        },
                        select: {
                          id: true,
                          user_id: true,
                          total_amount: true,
                        },
                      });

                      let currentWalletAmount = getCurrentAmount?.total_amount;

                      await prisma.walletTransaction.create({
                        data: {
                          amount: orderWalletAmount,
                          payment_id: "",
                          current_amount: currentWalletAmount,
                          user_id: userId,
                          created_at: new Date(),
                          transaction_type: "CREDIT",
                          remarks: `Refunded (#${orderId})`,
                          platform_order_id: `${orderId}`,
                          platform: `store`,
                        },
                      });

                      res = await prisma.order_status.update({
                        where: {
                          order_id: orderId,
                        },
                        data: {
                          order_status_id: order_state_id,
                        },
                      });
                      await prisma.adminLog.create({
                        data: {
                          note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                          field: "order",
                          status: "updated"
                        }
                      })
                      await prisma.order_notes.create({
                        data: {
                          order_id: orderId,
                          user_id: userId,
                          note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
                          created_at: new Date(),
                        },
                      });
                    }
                  }
                }
              }
            }
            else {
              let orderWalletCheck = await prisma.orderWallet.findFirst({
                where: {
                  order_id: orderId,
                },
              });

              if (orderWalletCheck) {
                let getOrderData = await prisma.orderWallet.findFirst({
                  where: {
                    order_id: orderId,
                  },
                  select: {
                    amount: true,
                    id: true,
                  },
                });

                let orderWalletAmount = getOrderData?.amount
                  ? +getOrderData?.amount
                  : 0;

                let updateWallet = await prisma.wallet.updateMany({
                  where: {
                    user_id: userId,
                  },
                  data: {
                    total_amount: walletAmount + orderWalletAmount,
                  },
                });

                if (updateWallet?.count) {
                  let getCurrentAmount = await prisma.wallet.findFirst({
                    where: {
                      user_id: userId,
                    },
                    select: {
                      id: true,
                      user_id: true,
                      total_amount: true,
                    },
                  });

                  let currentWalletAmount = getCurrentAmount?.total_amount;

                  await prisma.walletTransaction.create({
                    data: {
                      amount: orderWalletAmount,
                      payment_id: "",
                      current_amount: currentWalletAmount,
                      user_id: userId,
                      created_at: new Date(),
                      transaction_type: "CREDIT",
                      remarks: `Refunded (#${orderId})`,
                      platform_order_id: `${orderId}`,
                      platform: `store`,
                    },
                  });
                }
              }

              const giftcardWallet = await prisma.giftCardWallet.findFirst({
                where: {
                  user_id: userId,
                }
              })

              const giftcardTransaction = await prisma.giftcardTransaction.findFirst({
                where: {
                  order_id: orderId,
                  user_id: userId,
                }
              })

              if (giftcardTransaction) {
                let updateGiftcardWallet = await prisma.giftCardWallet.updateMany({
                  where: {
                    user_id: userId,
                  },
                  data: {
                    amount: Number(giftcardWallet?.amount) + Number(giftcardTransaction?.amount),
                  },
                });

                await prisma.giftcardTransaction.create({
                  data: {
                    amount: Number(giftcardTransaction?.amount),
                    card: "",
                    order_id: orderId,
                    user_id: userId,
                    current_amount: Number(giftcardWallet?.amount) + Number(giftcardTransaction?.amount),
                    remarks: `Credited (#${orderId})`
                  },
                });

              }

              res = await prisma.order_status.update({
                where: {
                  order_id: orderId,
                },
                data: {
                  order_status_id: order_state_id,
                },
              });
              await prisma.adminLog.create({
                data: {
                  note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}. id: ${orderId},`,
                  field: "order",
                  status: "updated"
                }
              })
              await prisma.order_notes.create({
                data: {
                  order_id: orderId,
                  user_id: userId,
                  note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
                  created_at: new Date(),
                },
              });
            }
          }
          else if (paymentMethod === "cod") {
            const awb = await prisma.order.findFirst({
              where: {
                id: orderId,
              },
              select: {
                Order_awb_numbers: {
                  select: {
                    awb_number: true
                  }
                }
                // order_items: {
                //   select: {
                //     order_product_lookup: {
                //       select: {
                //         awb_number: true,
                //       },
                //     },
                //   },
                // },
              },
            });
            const awb_number = awb?.Order_awb_numbers
              ?.map((item) => item?.awb_number)
              .filter(Boolean);
            try {
              if (awb_number && awb_number.length > 0) {
                const shippingService: any = await DTDCTrackShipment(
                  awb_number[0]
                );
                // console.log("shippingService++++++++++++++", shippingService);
                if (shippingService?.data?.status === "SUCCESS") {
                  const deliverd_code = shippingService?.data?.trackDetails.map(det => det.strCode)
                  const deliverd_action = shippingService?.data?.trackDetails.map(det => det.strAction)

                  const delivered = deliverd_code.some((code, index) => {
                    return code === "DLV";
                  });

                  if (delivered) {
                    let orderStatusData = await prisma.order_status.findFirst({
                      where: {
                        order_id: orderId,
                      },
                      select: {
                        id: true,
                        total_sales: true,
                      },
                    });

                    let saleAmount = orderStatusData?.total_sales
                      ? +orderStatusData?.total_sales
                      : 0;

                    let updateWallet = await prisma.wallet.updateMany({
                      where: {
                        user_id: userId,
                      },
                      data: {
                        total_amount: +(walletAmount + saleAmount).toFixed(2),
                      },
                    });

                    if (updateWallet?.count) {
                      let getCurrentAmount = await prisma.wallet.findFirst({
                        where: {
                          user_id: userId,
                        },
                        select: {
                          id: true,
                          user_id: true,
                          total_amount: true,
                        },
                      });

                      let currentWalletAmount = getCurrentAmount?.total_amount;

                      await prisma.walletTransaction.create({
                        data: {
                          amount: saleAmount,
                          payment_id: "",
                          current_amount: currentWalletAmount,
                          user_id: userId,
                          created_at: new Date(),
                          transaction_type: "CREDIT",
                          remarks: `Refunded (#${orderId})`,
                          platform_order_id: `${orderId}`,
                          platform: `store`,
                        },
                      });
                    }
                  }
                }
                //  else {
                //   res = await prisma.order_status.update({
                //     where: {
                //       order_id: orderId,
                //     },
                //     data: {
                //       order_status_id: order_state_id,
                //     },
                //   });
                //   await prisma.adminLog.create({
                //     data: {
                //       note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                //       field: "order",
                //       status: "updated"
                //     }
                //   })
                //   await prisma.order_notes.create({
                //     data: {
                //       order_id: orderId,
                //       user_id: userId,
                //       note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
                //       created_at: new Date(),
                //     },
                //   });
                // }
              }
              else {
                res = await prisma.order_status.update({
                  where: {
                    order_id: orderId,
                  },
                  data: {
                    order_status_id: order_state_id,
                    cancellation_reason_id: cancellation_reason_id
                  },
                });
              }
            } catch (error: any) {
              return service_error(`Error tracking shipment`);
            }
          } else {
            if ((paymentMethod === "razorpay" || paymentMethod === "wallet + razorpay" || paymentMethod === "wallet" || paymentMethod === "giftcard + wallet" || paymentMethod === "giftcard + wallet + razorpay") && (currentStatus === "processing" || currentStatus === "completed")) {
              const amount = await prisma.order.findFirst({
                where: {
                  id: orderId,
                },
                select: {
                  razorpay_amount: true,
                }
              })
              let getOrderData = await prisma.orderWallet.findFirst({
                where: {
                  order_id: orderId,
                },
                select: {
                  amount: true,
                  id: true,
                },
              });

              let orderWalletAmount = getOrderData?.amount
                ? +getOrderData?.amount
                : 0;

              let updateWallet = await prisma.wallet.updateMany({
                where: {
                  user_id: userId,
                },
                data: {
                  total_amount: walletAmount + Number(amount?.razorpay_amount) + orderWalletAmount,
                },
              });

              if (updateWallet?.count) {
                let getCurrentAmount = await prisma.wallet.findFirst({
                  where: {
                    user_id: userId,
                  },
                  select: {
                    id: true,
                    user_id: true,
                    total_amount: true,
                  },
                });

                let currentWalletAmount = getCurrentAmount?.total_amount;

                await prisma.walletTransaction.create({
                  data: {
                    amount: Number(amount?.razorpay_amount) + orderWalletAmount,
                    payment_id: "",
                    current_amount: currentWalletAmount,
                    user_id: userId,
                    created_at: new Date(),
                    transaction_type: "CREDIT",
                    remarks: `Refunded (#${orderId})`,
                    platform_order_id: `${orderId}`,
                    platform: `store`,
                  },
                });
              }

              const giftcardWallet = await prisma.giftCardWallet.findFirst({
                where: {
                  user_id: userId,
                }
              })

              const giftcardTransaction = await prisma.giftcardTransaction.findFirst({
                where: {
                  order_id: orderId,
                  user_id: userId,
                }
              })
              if (giftcardTransaction) {
                let updateGiftcardWallet = await prisma.giftCardWallet.updateMany({
                  where: {
                    user_id: userId,
                  },
                  data: {
                    amount: Number(giftcardWallet?.amount) + Number(giftcardTransaction?.amount),
                  },
                });

                await prisma.giftcardTransaction.create({
                  data: {
                    amount: Number(giftcardTransaction?.amount),
                    card: "",
                    order_id: orderId,
                    user_id: userId,
                    current_amount: Number(giftcardWallet?.amount) + Number(giftcardTransaction?.amount),
                    remarks: `Refunded (#${orderId})`
                  },
                });
              }

              res = await prisma.order_status.update({
                where: {
                  order_id: orderId,
                },
                data: {
                  order_status_id: order_state_id,
                },
              });
              await prisma.adminLog.create({
                data: {
                  note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                  field: "order",
                  status: "updated"
                }
              })
            }
          }

          await prisma.order_notes.create({
            data: {
              order_id: orderId,
              user_id: userId,
              note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
              created_at: new Date(),
            },
          });
        } else {
          res = await prisma.order_status.update({
            where: {
              order_id: orderId,
            },
            data: {
              order_status_id: order_state_id,
            },
          });
          await prisma.appReview.updateMany({
            where: {
              user_id: userId
            },
            data: {
              isClosed: false
            }
          });
          await prisma.adminLog.create({
            data: {
              note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
              field: "order",
              status: "updated"
            }
          })
          if (currntOrderStatusData?.order_status?.title !== orderStatus) {
            await prisma.order_notes.create({
              data: {
                order_id: orderId,
                user_id: userId,
                note: `Order status changed from ${currntOrderStatusData?.order_status?.title} to ${orderStatus}.`,
                created_at: new Date(),
              },
            });
          }
        }

        if (
          orderStatus === "cancelled" ||
          orderStatus === "cancelled without refund"
        ) {
          let getOrderStatusData = await prisma.order.findFirst({
            where: {
              id: orderId,
            },
            select: {
              id: true,
              order_items: {
                select: {
                  order_product_lookup: {
                    select: {
                      product_id: true,
                      variation_id: true,
                      p_qty: true,
                      p_net_revenue: true,
                      product: {
                        select: {
                          id: true,
                          name: true,
                        },
                      },
                    },
                  },
                },
              },
              order_status: {
                select: {
                  order_status: {
                    select: {
                      id: true,
                      title: true,
                    },
                  },
                  shipping_total: true,
                  net_total: true,
                  total_sales: true,
                  payment_method: true,
                  date_created: true,
                  billing: true,
                  shipping: true,
                },
              },
              user: {
                select: {
                  id: true,
                  username: true,
                  first_name: true,
                  last_name: true,
                  display_name: true,
                  email: true,
                },
              },
            },
          });

          let walletData = await prisma.orderWallet.findFirst({
            where: {
              order_id: orderId
            },
            select: {
              id: true,
              amount: true,
            }
          })

          if (getOrderStatusData && getOrderStatusData?.order_items) {
            for (let rollback of getOrderStatusData?.order_items) {
              let product_id = rollback?.order_product_lookup?.product_id;
              let product_quantity =
                rollback?.order_product_lookup?.p_qty != undefined
                  ? rollback?.order_product_lookup?.p_qty
                  : 0;
              let variation_id = rollback?.order_product_lookup?.variation_id;

              if (variation_id != null && variation_id != undefined) {
                let checkVariation = await prisma.productVariation.findFirst({
                  where: {
                    id: variation_id,
                  },
                  select: {
                    id: true,
                    stock_quantity: true,
                  },
                });

                if (checkVariation && checkVariation?.id) {
                  let variationStockQuantity = checkVariation?.stock_quantity
                    ? checkVariation?.stock_quantity
                    : 0;
                  let updateStock = await prisma.productVariation.update({
                    where: {
                      id: variation_id,
                    },
                    data: {
                      stock_quantity: variationStockQuantity + product_quantity,
                    },
                  });
                }
              } else if (product_id != null && product_id != undefined) {
                let checkProduct = await prisma.product.findFirst({
                  where: {
                    id: product_id,
                  },
                  select: {
                    id: true,
                    stock_quantity: true,
                  },
                });

                if (checkProduct && checkProduct?.id) {
                  let variationStockQuantity = checkProduct?.stock_quantity
                    ? checkProduct?.stock_quantity
                    : 0;
                  let updateStock = await prisma.product.update({
                    where: {
                      id: product_id,
                    },
                    data: {
                      stock_quantity: variationStockQuantity + product_quantity,
                    },
                  });
                }
              } else {
              }
            }
          }

          let to: any =
            getOrderStatusData &&
              getOrderStatusData?.id &&
              getOrderStatusData?.user?.email
              ? getOrderStatusData?.user?.email
              : "";

          if (getOrderStatusData != null && getOrderStatusData?.id) {
            if (to === "") {
              // return service_error("User email isn't available!")
            } else {
              let orderItems = ``;
              for (let item of getOrderStatusData?.order_items) {
                orderItems += `<tr>
                            <td>${item?.order_product_lookup?.product?.name}</td>
                            <td>${item?.order_product_lookup?.p_qty}</td>
                            <td>₹${(+(item?.order_product_lookup?.p_net_revenue)).toFixed(2)}</td>
                            </tr>`;
              }

              let customerBillingAddress = getOrderStatusData?.order_status?.billing ? JSON.parse(getOrderStatusData?.order_status?.billing) : "";
              let customerShippingAddress = getOrderStatusData?.order_status?.shipping ? JSON.parse(getOrderStatusData?.order_status?.shipping) : ""
              let orderDateinDay = getOrderStatusData?.order_status?.date_created?.toLocaleDateString("en-US", options);
              const order_update_message = orderUpdateMessage(getOrderStatusData?.order_status?.order_status?.title)
              let orData = {
                order_update_message: order_update_message,
                billing_address: customerBillingAddress,
                shipping_address: customerShippingAddress,
                user_name: `${getOrderStatusData?.user?.first_name} ${getOrderStatusData?.user?.last_name}`,
                order_id: `#${getOrderStatusData?.id}`,
                order_date: orderDateinDay,
                order_status: `${getOrderStatusData?.order_status?.order_status?.title}`,
                order_items: orderItems,
                payment_method: `${getOrderStatusData?.order_status?.payment_method}`,
                item_subtotal: `₹${(+(getOrderStatusData?.order_status?.net_total)).toFixed(2)}`,
                shipping_total: `₹${getOrderStatusData?.order_status?.shipping_total}`,
                wallet_total: `₹${walletData == null
                  ? 0
                  : walletData?.amount
                  }`,
                total: `₹${(+(getOrderStatusData?.order_status?.total_sales)).toFixed(2)}`,
              };
              res = await prisma.order_status.update({
                where: {
                  order_id: orderId,
                },
                data: {
                  order_status_id: order_state_id,
                },
              });
              await prisma.adminLog.create({
                data: {
                  note: `Order status updated from ${currntOrderStatusData?.order_status?.title} to ${orderStatus} by Admin. id: ${orderId},`,
                  field: "order",
                  status: "updated"
                }
              })
              orderSendEmail(to, orData, "");
              // console.log("send email 1");
            }
          }
          setImmediate(async () => {
            try {
              const send_wp = await whatsappService.sendWpCancelOrderService(orderId)
              // console.log("send_wp--->>>>", send_wp);

            } catch (error) {
              return service_error(error);
            }
          });
          // const send_wp = await whatsappService.sendWpCancelOrderService(orderId)
        }
      } else {
        service_error("Something went to be wrong!");
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateOrderStatus() {
    try {
      let orderStateData: any = await this.getOrderStateId(
        "pending"
      );
      let order_state_id = orderStateData?.data?.id;

      let updateOrderStateData: any = await this.getOrderStateId(
        "payment failed"
      );
      let updated_order_state_id = updateOrderStateData?.data?.id;

      const orderData = await prisma.order_status.findMany({
        where: {
          order_status_id: order_state_id
        },
        select: {
          id: true,
          order: {
            select: {
              id: true,
              customer_id: true
            }
          }
        }
      })
      for (const order of orderData) {
        const res = await prisma.order_status.update({
          where: {
            id: order?.id
          },
          data: {
            order_status_id: updated_order_state_id
          }
        })
        await prisma.order_notes.create({
          data: {
            order_id: order?.order?.id,
            user_id: order?.order?.customer_id,
            note: `Order status updated from Pending to Payment failed`,
            created_at: new Date(),
          },
        });
      }
      return service_success("status updated")
    } catch (error) {
      return service_error(error);
    }
  }

  async addOrderItem(payload: any) {
    try {
      const res = await prisma.order_item.create({
        data: {
          pink_id: 1,
          order_item_name: payload?.productName,
          order_item_type: "line_item",
          order_id: payload?.orderId,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async addProductLookup(payload: addProductLookup) {
    try {

      const res = await prisma.order_product_lookup.create({
        data: {
          order_item_id: payload?.order_item_id,
          product_id: payload?.product_id,
          variation_id: payload?.variation_id,
          bundle_id: payload?.bundle_id,
          p_qty: payload?.p_qty,
          p_net_revenue: +(payload?.gross_revenue) ? `${(+(payload?.gross_revenue))}` : `${(+(payload?.p_gross_revenue))}`,
          p_gross_revenue: `${payload?.p_net_revenue}`,
          coupon_amount: `${payload?.coupon_amount}`,
          shipping_amount: `${payload?.shipping_amount}`,
          promotional_discount_amount: `${payload?.promotional_discount_amount}`,
          promotional_discount_applicable_qty: `${payload?.promotional_discount_applicable_qty}`,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateProductLookup(payload: any) {
    try {
      const res = await prisma.order_product_lookup.updateMany({
        where: {
          order_item_id: payload?.order_item_id,
          product_id: payload?.product_id,
        },
        data: {
          p_net_revenue: `${payload?.p_net_revenue}`,
          // p_gross_revenue: `${payload?.p_gross_revenue}`,
          promotional_discount_applicable_qty: `${payload?.promotional_discount_applicable_qty}`,
          promotional_discount_amount: `${payload?.promotional_discount_amount}`,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateProductDiscountLookup(payload: any) {
    try {
      const res = await prisma.order_product_lookup.updateMany({
        where: {
          order_item_id: payload?.order_item_id,
          product_id: payload?.product_id,
        },
        data: {
          p_net_revenue: `${payload?.p_net_revenue}`,
          // p_gross_revenue: `${payload?.p_gross_revenue}`,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateProductDiscountVariationLookup(payload: any) {
    try {
      const res = await prisma.order_product_lookup.updateMany({
        where: {
          order_item_id: payload?.order_item_id,
          product_id: payload?.product_id,
          variation_id: payload?.variation_id,
        },
        data: {
          p_net_revenue: `${payload?.p_net_revenue}`,
          // p_gross_revenue: `${payload?.p_gross_revenue}`,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateProductbundleLookup(payload: any) {
    try {
      const res = await prisma.order_product_lookup.updateMany({
        where: {
          order_item_id: payload?.order_item_id,
          product_id: payload?.product_id,
          bundle_id: payload?.bundle_id,
        },
        data: {
          p_net_revenue: `${payload?.p_net_revenue}`,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async addOrderStatus(payload: any) {
    try {
      const options: any = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };
      const orderDevice = await prisma.orderDevice.create({
        data: {
          order_id: payload?.orderId,
          device_type: payload?.deviceInfo?.device_type ?? "",
          os_name: payload?.deviceInfo?.os_name ?? "",
          browser_name: payload?.deviceInfo?.browser_name ?? "",
          browser_version: payload?.deviceInfo?.browser_version ?? "",
          user_agent: payload?.deviceInfo?.user_agent ?? ""
        }
      })
      let data = null;
      let withDiscount = 0;
      let wallet_balance = +payload?.walletBalance;
      let totalPayment = 0;
      let buyGetTotalPrice = payload?.buyGetTotalPrice
        ? payload?.buyGetTotalPrice
        : 0;
      let isWallet = payload?.isWallet;
      let paymentMethod = payload?.payment_method.toLowerCase();
      let currency = "INR";
      let currencySymbol = "₹";
      let orderStateId = paymentMethod === "cod" ? 2 : 1;
      let customerBilling = "";
      let couponData = null;

      let getUserDetails = await prisma.user.findFirst({
        where: {
          id: payload?.userId,
        },
        select: {
          id: true,
          username: true,
          first_name: true,
          last_name: true,
          display_name: true,
          email: true,
          phone_no: true,
        },
      });

      if (!payload?.billing_id) {
        let userData = await prisma.user.findFirst({
          where: {
            id: payload?.userId,
          },
          select: {
            billing: {
              select: {
                meta_data: true,
              },
            },
          },
        });

        if (userData?.billing && userData?.billing?.length) {
          customerBilling = userData?.billing[0]?.meta_data;
        } else {
          const billing = await prisma.userBillingAddress.findMany({
            where: { user_id: payload?.userId },
            take: 1
          });

          const shipping = await prisma.userShippingAddress.findMany({
            where: { user_id: payload?.userId },
            take: 1
          });

          const hasBilling = userData?.billing.length > 0 && userData?.billing[0]?.meta_data;
          const hasShipping = shipping.length > 0 && shipping[0]?.meta_data;

          if (hasShipping && !hasBilling) {
            if (billing.length === 0) {
              const bill = await prisma.userBillingAddress.create({
                data: {
                  user_id: payload?.userId,
                  meta_data: shipping[0].meta_data
                }
              });
            } else {
              // Billing exists but meta_data is empty
              await prisma.userBillingAddress.update({
                where: { id: billing[0].id },
                data: { meta_data: shipping[0].meta_data }
              });
            }
          }

          customerBilling = shipping[0].meta_data;
        }
        console.log("customerBilling: ", customerBilling);
      }

      const billing_meta = await prisma.userBillingAddress.findFirst({
        where: {
          id: payload?.billing_id,
        },
        select: {
          meta_data: true,
        },
      });
      const billing_address = payload?.billing_id
        ? JSON.parse(billing_meta?.meta_data ? billing_meta?.meta_data : "")
        : JSON.parse(customerBilling)
          ? JSON.parse(customerBilling)
          : "";

      const shipping_meta = await prisma.userShippingAddress.findFirst({
        where: {
          id: payload?.shipping_id,
        },
        select: {
          meta_data: true,
        },
      });
      const shipping_address = JSON.parse(
        shipping_meta?.meta_data ? shipping_meta?.meta_data : ""
      );

      if (payload?.coupon_id) {
        const couponDetails = await prisma.couponMetaData.findFirst({
          where: {
            coupon_id: payload?.coupon_id,
          },
          select: {
            general: {
              select: {
                id: true,
                type: true,
                amount: true,
              },
            },
          },
        });

        let couponCodeData = await prisma.coupon.findFirst({
          where: {
            id: payload?.coupon_id,
          },
          select: {
            id: true,
            code: true,
          },
        });

        const couponType = couponDetails?.general?.type;
        const couponAmount = couponDetails?.general?.amount
          ? +couponDetails?.general?.amount
          : 0;

        let discountAmount = 0;
        if (couponType == "parsentage") {
          discountAmount = +(
            (+payload?.total_sales * couponAmount) /
            100
          ).toFixed(2);
          // console.log('discount amount ----->-------------------->----------------------------->', discountAmount)

          // withDiscount = +(payload?.total_sales) - discountAmount;
          withDiscount =
            +(+payload?.total_sales - discountAmount).toFixed(2) < 0
              ? 0
              : +(+payload?.total_sales - discountAmount).toFixed(2);
          // console.log('withdiscount --------------------------------------------------->', withDiscount)
        } else if (couponType == "fixed") {
          withDiscount = +payload?.total_sales - couponAmount;
          if (withDiscount < 0) {
            withDiscount = 0;
          }
        }

        couponData = {
          // id: payload?.coupon_id,
          code: couponCodeData?.code,
          type: couponType,
          amount: couponAmount,
          discountAmount:
            couponType == "parsentage"
              ? discountAmount
              : couponType == "fixed"
                ? couponAmount
                : null,
        };

        if (withDiscount < 500) {
          payload.shipping_total = 50;
        }
        data = {
          // order_id: payload?.orderId,
          order: {
            connect: {
              id: payload?.orderId,
            },
          },
          coupon: {
            connect: {
              id: payload?.coupon_id,
            },
          },
          total_sales: `${withDiscount + payload?.shipping_total}`,
          num_items_slod: +payload?.num_items_slod,
          shipping_total: `${payload?.shipping_total}`,
          net_total: `${payload?.net_total}`,
          payment_method: payload?.payment_method,
          payment_method_title: payload?.payment_method_title,
          billing: JSON.stringify(billing_address),
          // billing: Object.keys(payload?.billing).length !== 0 ? JSON.stringify(payload?.billing) : JSON.stringify(payload?.shipping),
          shipping: JSON.stringify(shipping_address),
          currency: currency,
          currency_symbol: currencySymbol,
          // order_status_id: payload?.order_state_id
          order_status: {
            connect: {
              id: orderStateId,
            },
          },
        };
      }
      else {
        withDiscount = payload?.total_sales;
        data = {
          // order_id: payload?.orderId,
          order: {
            connect: {
              id: payload?.orderId,
            },
          },
          total_sales: `${withDiscount + payload?.shipping_total}`,
          num_items_slod: +payload?.num_items_slod,
          shipping_total: `${payload?.shipping_total}`,
          net_total: `${payload?.net_total}`,
          payment_method: payload?.payment_method,
          payment_method_title: payload?.payment_method_title,
          billing: JSON.stringify(billing_address),
          // billing: payload?.billing ? JSON.stringify(payload?.billing) : customerBilling,
          // billing: Object.keys(payload?.billing).length !== 0 ? JSON.stringify(payload?.billing) : JSON.stringify(payload?.shipping),
          shipping: JSON.stringify(shipping_address),
          currency: currency,
          currency_symbol: currencySymbol,
          // order_status_id: payload?.order_state_id
          order_status: {
            connect: {
              id: orderStateId,
            },
          },
        };
      }

      console.log("data++++>>>>>2", data);
      const res = await prisma.order_status.create({
        data: data,
      });

      // console.log("res: ", res, payload);
      let result = {};

      if (res?.id) {
        // if (!payload?.billing_id) {
        //   let addAddress = await prisma.userBillingAddress.create({
        //     data: {
        //       user_id: payload?.userId,
        //       meta_data: JSON.stringify(shipping_address),
        //     },
        //   });
        // }

        // wallet work
        let deductFromWallet = 0;
        if (isWallet) {
          if (wallet_balance > 0) {
            let totalAmount = +(+withDiscount + +payload?.shipping_total);
            // let deductFromWallet = 0;
            let balance = totalAmount - wallet_balance;
            // let balance = wallet_balance > totalAmount ? 0 : wallet_balance == totalAmount ? 0 : ;

            if (balance <= 0) {
              totalPayment = 0;
              deductFromWallet = totalAmount;
            } else {
              totalPayment = balance;
              deductFromWallet = wallet_balance;
            }

            let createOrderWallet = await prisma.orderWallet.create({
              data: {
                order_id: payload?.orderId,
                amount: deductFromWallet,
              },
            });

            if (createOrderWallet?.id) {
              await prisma.wallet.updateMany({
                where: {
                  user_id: payload?.userId,
                },
                data: {
                  total_amount:
                    wallet_balance - deductFromWallet <= 0
                      ? 0
                      : wallet_balance - deductFromWallet,
                },
              });
              const order_wallet = await prisma.orderWallet.findFirst({
                where: {
                  order_id: payload?.orderId,
                },
                select: {
                  id: true,
                },
              });
              await prisma.walletTransaction.create({
                data: {
                  amount: deductFromWallet,
                  current_amount:
                    wallet_balance - deductFromWallet <= 0
                      ? 0
                      : wallet_balance - deductFromWallet,
                  user_id: payload?.userId,
                  created_at: new Date(),
                  transaction_type: "DEBIT",
                  remarks: `Debited (#${payload?.orderId})`,
                  platform_order_id: `${payload?.orderId}`,
                  platform: `store`,
                  order_wallet_id: order_wallet?.id,
                },
              });
            }
          } else {
            totalPayment = +(+withDiscount + +payload?.shipping_total).toFixed(2);
          }
        }
        // else if (isGiftCard) {
        //   let totalAmount: number = +(+withDiscount + +payload?.shipping_total);
        //   const totalAmountDecimal = new Decimal(totalAmount);
        //   if (giftCardCode !== "") {
        //     const giftCard = await prisma.giftCard.findUnique({
        //       where: {
        //         code: giftCardCode
        //       }
        //     })
        //     if (!giftCard || giftCard?.status_id === BigInt(2)) {
        //       return service_error("Gift card not found");
        //     }

        //     if (giftCard.redeemed) {
        //       return service_error("Gift card already redeemed");
        //     }

        //     if (giftCard.expire_at && new Date() > new Date(giftCard.expire_at)) {
        //       return service_error("Gift card has expired");
        //     }
        //     const giftCardBalance = giftCard?.balance
        //     const tenPercent = totalAmountDecimal.mul(0.10);
        //     if (giftCardBalance.gte(tenPercent)) {
        //       totalPayment = +(totalAmountDecimal.sub(tenPercent)).toDecimalPlaces(2);
        //       amountDeduct = tenPercent;
        //     } else {
        //       totalPayment = +(totalAmountDecimal.sub(giftCardBalance)).toDecimalPlaces(2);
        //       amountDeduct = giftCardBalance;
        //     }
        //     const updateBalance = await prisma.giftCard.update({
        //       where: {
        //         code: giftCardCode,
        //       },
        //       data: {
        //         balance: giftCard?.balance.minus(amountDeduct),
        //         redeemed: giftCardBalance.gte(tenPercent) ? false : true
        //       },
        //     });
        //     await prisma.giftcardTransaction.create({
        //       data: {
        //         amount: amountDeduct,
        //         card_id: giftCard?.id,
        //         order_id: payload?.orderId,
        //         user_id: payload?.userId,
        //         current_amount: giftCard?.balance.minus(amountDeduct)
        //       },
        //     });
        //   }
        // }
        else {
          totalPayment = +(+withDiscount + +payload?.shipping_total).toFixed(2);
        }

        if (paymentMethod === "cod") {
          let finalToken = null;

          await prisma.cart.deleteMany({
            where: {
              customer_id: payload?.userId,
            },
          });
          await prisma.abandonedCart.deleteMany({
            where: {
              customer_id: payload?.userId,
            },
          });

          await prisma.cartItemHolding.delete({
            where: {
              user_id: payload?.userId,
            },
          });

          const now = new Date();
          const options: any = {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          };

          const formattedDate = now.toLocaleDateString("en-US", options);
          let estimatedDeliveryDate;
          await prisma.order_notes.create({
            data: {
              order_id: payload?.orderId,
              user_id: payload?.userId,
              note: `Payment to be made upon delivery. Order status changed from Pending payment to Processing.`,
              created_at: new Date(),
            },
          });

          // manage guest user
          let checkUser = await prisma.user.findFirst({
            where: {
              id: payload?.userId,
            },
            select: {
              id: true,
              role_id: true,
              role: {
                select: {
                  label: true,
                  id: true,
                },
              },
            },
          });

          if (
            checkUser &&
            checkUser?.role &&
            checkUser?.role?.label == "guest"
          ) {
            let roleId = await getRoleId("customer");
            // console.log("shipping", shipping_address);

            let phoneNo =
              shipping_address && shipping_address?.phone
                ? shipping_address?.phone
                : "";
            let email =
              shipping_address && shipping_address?.email
                ? shipping_address.email
                : "";
            let firstName =
              shipping_address && shipping_address?.first_name
                ? shipping_address.first_name
                : "";
            let lastName =
              shipping_address && shipping_address?.last_name
                ? shipping_address.last_name
                : "";
            let zipcode =
              shipping_address && shipping_address?.postcode
                ? shipping_address.postcode
                : "";

            console.log("zipcode========>>>>>>>>", zipcode);

            estimatedDeliveryDate = await this.DeliveryDate({ zipcode });
            console.log(
              "estimatedDeliveryDate:=+=+=+=+=+=>>",
              estimatedDeliveryDate
            );

            const salt = await bcrypt.genSalt(10); // Generate a salt with 10 rounds

            let generatedPassword = Math.floor(
              10000000 + Math.random() * 90000000
            );
            const hashedPassword = await bcrypt.hash(
              `${generatedPassword}`,
              salt
            );

            if (roleId?.success) {
              let afterUserUpdate = await prisma.user.update({
                where: {
                  id: checkUser?.id,
                },
                data: {
                  role_id: roleId?.id,
                  phone_no: phoneNo,
                  email: email,
                  first_name: firstName,
                  last_name: lastName,
                  username: generateRandomUsername({
                    f: firstName,
                    l: lastName,
                  }),
                  password: hashedPassword,
                },
              });

              if (afterUserUpdate && afterUserUpdate?.id) {
                await CustomerMapModel.insertOne({
                  p_id: +(afterUserUpdate.id.toString()),
                  store_id: new Types.ObjectId('654b1daa0b6e7798197228cb') // change it if it require
                });

                // send email .........................
                let to = afterUserUpdate?.email;
                let message =
                  "Congratulation! Now You are our valuable customer.";
                let name = `${afterUserUpdate?.first_name} ${afterUserUpdate?.last_name}`;
                let currentPassword = generatedPassword;
                let phoneNo = afterUserUpdate?.phone_no;
                let currentemail = afterUserUpdate?.email;

                if (email != "") {
                  guestUserToCustomerEmail(to, {
                    message,
                    name,
                    currentPassword,
                    phoneNo,
                    currentemail,
                  });
                }

                // Generating the Access Token
                // const accessToken = jwt.sign(
                //   {
                //     id: afterUserUpdate.id.toString(),
                //     email: afterUserUpdate?.email,
                //     phone_no: afterUserUpdate?.phone_no,
                //     username: afterUserUpdate?.username,
                //     role: "customer",
                //   },
                //   process.env.JWT_SECRET!,
                //   {
                //     expiresIn:
                //       process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN,
                //   }
                // );

                const accessToken = signToken(
                  {
                    id: afterUserUpdate.id.toString(),
                    email: afterUserUpdate?.email,
                    phone_no: afterUserUpdate?.phone_no,
                    username: afterUserUpdate?.username,
                    role: "customer",
                  },
                  `${process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN}` as StringValue
                );

                // Generating the Refresh Token
                const refreshToken = jwt.sign(
                  {
                    id: afterUserUpdate?.id.toString(),
                    email: afterUserUpdate?.email,
                    phone_no: afterUserUpdate?.phone_no,
                    username: afterUserUpdate?.username,
                    role: "customer",
                  },
                  process.env.REFRESH_JWT_SECRET!
                );

                finalToken = `${accessToken} ${refreshToken}`;
              }
            }
          } else {
            let zipcode =
              shipping_address && shipping_address?.postcode
                ? shipping_address.postcode
                : "";

            estimatedDeliveryDate = await this.DeliveryDate({ zipcode });
            console.log(
              "estimatedDeliveryDate:=+=+=+=+=+=>>2",
              estimatedDeliveryDate
            );
          }

          if (isWallet && +totalPayment == 0) {
            await prisma.order_status.update({
              where: {
                order_id: payload?.orderId,
              },
              data: {
                payment_method: "wallet",
              },
            });

            result = {
              payment_method: "wallet",
              // payment_method: payload?.payment_method,
              total: +deductFromWallet,
              // total: +(totalPayment),
              date: formattedDate,
              estimatedDeliveryDate: estimatedDeliveryDate,
              order_number: payload?.orderId,
              order_items: payload?.resItems,
              couponDetails: couponData,
              deduct_from_wllet: deductFromWallet,
              shipping_total: `${payload?.shipping_total}`,
              finalToken,
              billing_address,
              shipping_address,
            };

            // send Invoice after order successfull........................................
            let to: any =
              getUserDetails && getUserDetails?.id && getUserDetails?.email
                ? getUserDetails?.email
                : "";

            if (to === "") {
              // return service_error("User email isn't available!")
            } else {
              let orderItems = ``;
              if (payload?.resItems && payload?.resItems?.length) {
                for (let item of payload?.resItems) {
                  orderItems += `<tr>
                                        <td>${item?.name}</td>
                                        <td>${item?.quantity}</td>
                                        <td>₹${(+(item?.total_product_amount)).toFixed(2)}</td>
                                        </tr>`;
                }
              }

              let customerAddress: any = "";
              if (payload?.billing_id) {
                customerAddress = billing_address ? billing_address : "";
              }

              let customerBillingAddress = customerAddress ? customerAddress : "";
              let customerShippingAddress = shipping_address ? shipping_address : ""
              // let orderDateinDay = res?.order_status?.date_created?.toLocaleDateString("en-US", options);
              const order_update_message = orderUpdateMessage("Processing")

              let orData = {
                order_update_message: order_update_message,
                billing_address: customerBillingAddress,
                shipping_address: customerShippingAddress,
                user_name: `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
                order_id: `#${payload?.orderId}`,
                order_date: formattedDate,
                order_status: `Processing`,
                order_items: orderItems,
                payment_method: `wallet`,
                item_subtotal: `₹${+(payload?.net_total).toFixed(2)}`,
                shipping_total: `₹${payload?.shipping_total}`,
                wallet_total: `₹${deductFromWallet}`,
                total: `₹${(+totalPayment).toFixed(2)}`,
              };

              // send email
              orderSendEmail(to, orData, "customer_invoice");
              // console.log("send email 2");

              // send whatsapp message
              // let Pnumber: any =
              //   getUserDetails && getUserDetails?.phone_no
              //     ? getUserDetails?.phone_no
              //     : "";

              // if (Pnumber != "") {
              //   let fetchPdf = await orderWASendEmail(orData);
              //   // const _otpWpSeeting = await getAdminSettingMeta(
              //   //   "_ORDERINVOICE"
              //   // );
              //   // if (_otpWpSeeting) {
              //   //   let template = _otpWpSeeting?.value?.split("#")[0];
              //   //   let lang_code = _otpWpSeeting?.value?.split("#")[1];
              //   //   if (template && lang_code) {
              //   //     if (fetchPdf?.success == true) {
              //   //       await sendWpOrderMessage(
              //   //         Pnumber,
              //   //         `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
              //   //         template,
              //   //         lang_code,
              //   //         "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg",
              //   //         fetchPdf?.buffer
              //   //       );
              //   //     } else {
              //   //       await sendWpOrderMessage(
              //   //         Pnumber,
              //   //         `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
              //   //         template,
              //   //         lang_code,
              //   //         "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg",
              //   //         null
              //   //       );
              //   //     }
              //   //   }
              //   // }
              // }
            }
          } else if (isWallet && +totalPayment > 0) {
            await prisma.order_status.update({
              where: {
                order_id: payload?.orderId,
              },
              data: {
                payment_method: "wallet + cod",
              },
            });

            result = {
              payment_method: "wallet + cod",
              // payment_method: payload?.payment_method,
              total: +totalPayment,
              date: formattedDate,
              estimatedDeliveryDate: estimatedDeliveryDate,
              order_number: payload?.orderId,
              order_items: payload?.resItems,
              couponDetails: couponData,
              deduct_from_wllet: deductFromWallet,
              shipping_total: `${payload?.shipping_total}`,
              finalToken,
              billing_address,
              shipping_address,
            };

            // send Invoice after order successfull........................................
            let to: any =
              getUserDetails && getUserDetails?.id && getUserDetails?.email
                ? getUserDetails?.email
                : "";

            if (to === "") {
              // return service_error("User email isn't available!")
            } else {
              let orderItems = ``;
              if (payload?.resItems && payload?.resItems?.length) {
                for (let item of payload?.resItems) {
                  orderItems += `<tr>
                                    <td>${item?.name}</td>
                                    <td>${item?.quantity}</td>
                                    <td>₹${(+(item?.total_product_amount)).toFixed(2)}</td>
                                    </tr>`;
                }
              }

              let customerAddress: any = "";
              if (payload?.billing_id) {
                customerAddress = billing_address ? billing_address : "";
              }

              let customerBillingAddress = customerAddress ? customerAddress : "";
              let customerShippingAddress = shipping_address ? shipping_address : ""
              // let orderDateinDay = res?.order_status?.date_created?.toLocaleDateString("en-US", options);
              const order_update_message = orderUpdateMessage("Processing")
              let orData = {
                order_update_message: order_update_message,
                billing_address: customerBillingAddress,
                shipping_address: customerShippingAddress,
                user_name: `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
                order_id: `#${payload?.orderId}`,
                order_date: formattedDate,
                order_status: `Processing`,
                order_items: orderItems,
                payment_method: `wallet + cod`,
                item_subtotal: `₹${(+(payload?.net_total)).toFixed(2)}`,
                shipping_total: `₹${payload?.shipping_total}`,
                wallet_total: `₹${deductFromWallet}`,
                total: `₹${(+totalPayment).toFixed(2)}`,
              };

              // send email
              orderSendEmail(to, orData, "customer_invoice");
              // console.log("send email 3");

              // send whatsapp message
              // let Pnumber: any =
              //   getUserDetails && getUserDetails?.phone_no
              //     ? getUserDetails?.phone_no
              //     : "";

              // if (Pnumber != "") {
              // let fetchPdf = await orderWASendEmail(orData);
              // const _otpWpSeeting = await getAdminSettingMeta(
              //   "_ORDERINVOICE"
              // );
              // if (_otpWpSeeting) {
              //   let template = _otpWpSeeting?.value?.split("#")[0];
              //   let lang_code = _otpWpSeeting?.value?.split("#")[1];
              //   if (template && lang_code) {
              //     if (fetchPdf?.success == true) {
              //       await sendWpOrderMessage(
              //         Pnumber,
              //         `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
              //         template,
              //         lang_code,
              //         "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg",
              //         fetchPdf?.buffer
              //       );
              //     } else {
              //       await sendWpOrderMessage(
              //         Pnumber,
              //         `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
              //         template,
              //         lang_code,
              //         "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg",
              //         null
              //       );
              //     }
              //   }
              // }
              // }
            }
          }
          // else if (isGiftCard) {
          //   await prisma.order_status.update({
          //     where: {
          //       order_id: payload?.orderId,
          //     },
          //     data: {
          //       payment_method: "Giftcard + Cod",
          //     },
          //   });

          //   result = {
          //     payment_method: "Giftcard + Cod",
          //     total: +totalPayment,
          //     date: formattedDate,
          //     estimatedDeliveryDate: estimatedDeliveryDate,
          //     order_number: payload?.orderId,
          //     order_items: payload?.resItems,
          //     couponDetails: couponData,
          //     giftcardAmount: amountDeduct,
          //     shipping_total: `${payload?.shipping_total}`,
          //     finalToken,
          //     billing_address,
          //     shipping_address,
          //   };

          //   // send Invoice after order successfull........................................
          //   let to: any =
          //     getUserDetails && getUserDetails?.id && getUserDetails?.email
          //       ? getUserDetails?.email
          //       : "";

          //   if (to === "") {
          //     // return service_error("User email isn't available!")
          //   } else {
          //     let orderItems = ``;
          //     if (payload?.resItems && payload?.resItems?.length) {
          //       for (let item of payload?.resItems) {
          //         orderItems += `<tr>
          //                           <td>${item?.name}</td>
          //                           <td>${item?.quantity}</td>
          //                           <td>₹${(+(item?.total_product_amount)).toFixed(2)}</td>
          //                           </tr>`;
          //       }
          //     }

          //     let customerAddress: any = "";
          //     if (payload?.billing_id) {
          //       customerAddress = billing_address ? billing_address : "";
          //     }

          //     let customerBillingAddress = customerAddress ? customerAddress : "";
          //     let customerShippingAddress = shipping_address ? shipping_address : ""
          //     // let orderDateinDay = res?.order_status?.date_created?.toLocaleDateString("en-US", options);
          //     const order_update_message = orderUpdateMessage("Processing")
          //     let orData = {
          //       order_update_message: order_update_message,
          //       billing_address: customerBillingAddress,
          //       shipping_address: customerShippingAddress,
          //       user_name: `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
          //       order_id: `#${payload?.orderId}`,
          //       order_date: formattedDate,
          //       order_status: `Processing`,
          //       order_items: orderItems,
          //       payment_method: `Giftcard + Cod`,
          //       item_subtotal: `₹${(+(payload?.net_total)).toFixed(2)}`,
          //       shipping_total: `₹${payload?.shipping_total}`,
          //       wallet_total: `₹0`,
          //       giftcardAmount: `₹${amountDeduct}`,
          //       total: `₹${(+totalPayment).toFixed(2)}`,
          //     };

          //     // send email
          //     orderSendEmail(to, orData, "customer_invoice");
          //   }
          // }
          else {
            result = {
              payment_method: payload?.payment_method,
              total: +totalPayment,
              date: formattedDate,
              estimatedDeliveryDate: estimatedDeliveryDate,
              order_number: payload?.orderId,
              order_items: payload?.resItems,
              couponDetails: couponData,
              // deduct_from_wllet: deductFromWallet,
              shipping_total: `${payload?.shipping_total}`,
              finalToken,
              billing_address,
              shipping_address,
            };

            // send Invoice after order successfull........................................
            let to: any =
              getUserDetails && getUserDetails?.id && getUserDetails?.email
                ? getUserDetails?.email
                : "";

            if (to === "") {
              // return service_error("User email isn't available!")
            } else {
              let orderItems = ``;
              if (payload?.resItems && payload?.resItems?.length) {
                for (let item of payload?.resItems) {
                  orderItems += `<tr>
                                        <td>${item?.name}</td>
                                        <td>${item?.quantity}</td>
                                        <td>₹${item?.total_product_amount}</td>
                                        </tr>`;
                }
              }

              let customerAddress: any = "";
              if (payload?.billing_id) {
                customerAddress = billing_address ? billing_address : "";
              }
              const order_update_message = orderUpdateMessage("Processing")
              let orData = {
                order_update_message: order_update_message,
                customer_address:
                  customerAddress != ""
                    ? `${customerAddress?.address_1}, ${customerAddress?.city}, ${customerAddress?.state}, ${customerAddress?.postcode}`
                    : "",
                user_name: `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
                order_id: `#${payload?.orderId}`,
                order_status: `Processing`,
                order_items: orderItems,
                payment_method: `${payload?.payment_method}`,
                item_subtotal: `₹${payload?.net_total}`,
                shipping_total: `₹${payload?.shipping_total}`,
                wallet_total: `₹${deductFromWallet}`,
                total: `₹${+totalPayment}`,
              };

              // send email
              // orderSendEmail(to, orData, "customer_invoice");
              // console.log("send email 4");

              // send whatsapp message
              // let Pnumber: any =
              //   getUserDetails && getUserDetails?.phone_no
              //     ? getUserDetails?.phone_no
              //     : "";

              // if (Pnumber != "") {
              // let fetchPdf = await orderWASendEmail(orData);
              // const _otpWpSeeting = await getAdminSettingMeta(
              //   "_ORDERINVOICE"
              // );
              // if (_otpWpSeeting) {
              //   let template = _otpWpSeeting?.value?.split("#")[0];
              //   let lang_code = _otpWpSeeting?.value?.split("#")[1];
              //   if (template && lang_code) {
              //     if (fetchPdf?.success == true) {
              //       // 8777087255
              //       await sendWpOrderMessage(
              //         Pnumber,
              //         `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
              //         template,
              //         lang_code,
              //         "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg",
              //         fetchPdf?.buffer
              //       );
              //     } else {
              //       await sendWpOrderMessage(
              //         Pnumber,
              //         `${getUserDetails?.first_name} ${getUserDetails?.last_name}`,
              //         template,
              //         lang_code,
              //         "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg",
              //         null
              //       );
              //     }
              //   }
              // }
              // }
            }
          }
          // return service_success(result);
        }

        if (paymentMethod === "razorpay") {
          let zipcode =
            shipping_address && shipping_address?.postcode
              ? shipping_address.postcode
              : "";
          const estimatedDeliveryDate = await this.DeliveryDate({ zipcode });
          let estimatedDeliveryDateinDay = estimatedDeliveryDate ? estimatedDeliveryDate?.toLocaleDateString("en-US", options) : "";
          console.log("totalPay: ", totalPayment);
          if (totalPayment === 0) {
            await prisma.cart.deleteMany({
              where: {
                customer_id: payload?.userId,
              },
            });
            await prisma.abandonedCart.deleteMany({
              where: {
                customer_id: payload?.userId,
              },
            });

            await prisma.cartItemHolding.delete({
              where: {
                user_id: payload?.userId,
              },
            });

            await prisma.order_status.update({
              where: {
                order_id: payload?.orderId,
              },
              data: {
                order_status: {
                  connect: {
                    id: 2,
                  },
                },
              },
            });

            const now = new Date();
            const options: any = {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            };

            const formattedDate = now.toLocaleDateString("en-US", options);

            await prisma.order_notes.create({
              data: {
                order_id: payload?.orderId,
                user_id: payload?.userId,
                note: `Payment to be made upon delivery. Order status changed from Pending payment to Processing.`,
                created_at: new Date(),
              },
            });

            if (isWallet) {
              await prisma.order_status.update({
                where: {
                  order_id: payload?.orderId,
                },
                data: {
                  payment_method: "wallet",
                },
              });

              result = {
                payment_method: `wallet`,
                total: +totalPayment,
                amount: 0,
                date: formattedDate,
                estimatedDeliveryDate: estimatedDeliveryDate,
                order_number: payload?.orderId,
                orderId: payload?.orderId,
                order_items: payload?.resItems,
                couponDetails: couponData,
                deduct_from_wllet: deductFromWallet,
                shipping_total: `${payload?.shipping_total}`,
                currency,
                billing_address,
                shipping_address,
              };
              console.log(
                "Wallet.shipping_total----->>>>>>>",
                payload?.shipping_total
              );
              setImmediate(async () => {
                try {
                  const send_wp = await whatsappService.sendWpOrderMessage(
                    payload?.orderId, estimatedDeliveryDateinDay
                  );
                  const send_push_notification =
                    await firebaseService.orderConfirmationNotificationService(
                      payload?.orderId
                    );
                  if (process.env.OTP_SMS_SEND === "true") {
                    const send_sms = await sendOrderSMS(payload?.orderId);
                  }
                } catch (error) {
                  return service_error("Something went to be wrong!");
                }
              });

              // try {
              //   const send_wp = await whatsappService.sendWpOrderMessage(
              //     payload?.orderId, estimatedDeliveryDateinDay
              //   );
              //   const send_push_notification =
              //     await firebaseService.orderConfirmationNotificationService(
              //       payload?.orderId
              //     );
              //   if (process.env.OTP_SMS_SEND === "true") {
              //     const send_sms = await sendOrderSMS(payload?.orderId);
              //   }
              // } catch (error) {
              //   return service_error("Something went to be wrong!");
              // }
            } else {
              result = {
                payment_method: `${payload?.payment_method}`,
                total: +totalPayment,
                amount: 0,
                date: formattedDate,
                order_number: payload?.orderId,
                orderId: payload?.orderId,
                order_items: payload?.resItems,
                couponDetails: couponData,
                // deduct_from_wllet: deductFromWallet,
                shipping_total: `${payload?.shipping_total}`,
                currency,
                billing_address,
                shipping_address,
              };
              console.log(
                "shipping_total----->>>>>>>",
                payload?.shipping_total
              );

              // try {
              //   const send_wp = await whatsappService.sendWpOrderMessage(payload?.orderId);
              //   const send_push_notification = await firebaseService.orderConfirmationNotificationService(payload?.orderId);
              //   if (process.env.OTP_SMS_SEND === "true") {
              //     const send_sms = await sendOrderSMS(payload?.orderId)
              //   }
              // } catch (error) {
              //   return service_error("Something went to be wrong!");
              // }
            }
          }
          else {
            if (isWallet) {
              await prisma.order_status.update({
                where: {
                  order_id: payload?.orderId,
                },
                data: {
                  payment_method: "wallet + razorpay",
                },
              });
            }
            // else if (isGiftCard) {
            //   let totalAmount: number = +(+withDiscount + +payload?.shipping_total);
            //   const totalAmountDecimal = new Decimal(totalAmount);
            //   if (giftCardCode !== "") {
            //     const giftCard = await prisma.giftCard.findUnique({
            //       where: {
            //         code: giftCardCode
            //       }
            //     })
            //     if (!giftCard || giftCard?.status_id === BigInt(2)) {
            //       return service_error("Gift card not found");
            //     }

            //     if (giftCard.redeemed) {
            //       return service_error("Gift card already redeemed");
            //     }

            //     if (giftCard.expire_at && new Date() > new Date(giftCard.expire_at)) {
            //       return service_error("Gift card has expired");
            //     }
            //     const giftCardBalance = giftCard?.balance
            //     const tenPercent = totalAmountDecimal.mul(0.10);
            //     if (giftCardBalance.gte(tenPercent)) {
            //       totalPayment = +(totalAmountDecimal.sub(tenPercent)).toDecimalPlaces(2);
            //       amountDeduct = tenPercent;
            //     } else {
            //       totalPayment = +(totalAmountDecimal.sub(giftCardBalance)).toDecimalPlaces(2);
            //       amountDeduct = giftCardBalance;
            //     }
            //     const updateBalance = await prisma.giftCard.update({
            //       where: {
            //         code: giftCardCode,
            //       },
            //       data: {
            //         balance: giftCard?.balance.minus(amountDeduct),
            //         redeemed: giftCardBalance.gte(tenPercent) ? false : true
            //       },
            //     });
            //     await prisma.giftcardTransaction.create({
            //       data: {
            //         amount: amountDeduct,
            //         card_id: giftCard?.id,
            //         order_id: payload?.orderId,
            //         user_id: payload?.userId,
            //         current_amount: giftCard?.balance.minus(amountDeduct)
            //       },
            //     });
            //     await prisma.order_status.update({
            //       where: {
            //         order_id: payload?.orderId,
            //       },
            //       data: {
            //         payment_method: "Giftcard + Razorpay",
            //       },
            //     });
            //   }
            // }
            result = {
              amount: +(totalPayment * 100).toFixed(2),
              currency,
            };
          }
        }

        // if (paymentMethod === "razorpay") {
        //     var instance = new Razorpay({
        //         key_id: process.env.RAZORPAY_KEY_ID!,
        //         key_secret: process.env.RAZORPAY_KEY_SECRET!,
        //     });

        //     var options = {
        //         amount: +(+withDiscount + +(payload?.shipping_total)),
        //         currency
        //     };

        //     let orderId = null;
        //     instance.orders.create(options, (err, order) => {
        //         console.log(order);
        //         orderId = order?.id;
        //         result = { orderId, amount: options?.amount, currency };
        //         // return service_success({ orderId, amount: options?.amount, currency });
        //     });
        // }
        console.log("result: ", result);
        return service_success(result);
      }
      else {
        return service_error("Failed to process order.");
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async fetchBuyGetQtysList() {
    const prisma1 = prisma.$extends({
      result: {
        product: {
          sale_price: {
            needs: { sale_price: true, discount_amount: true },
            compute(item) {
              let sale_price =
                item?.sale_price == null ||
                  item?.sale_price == undefined ||
                  item?.sale_price == ""
                  ? 0
                  : +item?.sale_price;

              if (sale_price < Number(item.discount_amount)) {
                sale_price = Number(item.discount_amount);
              }

              return sale_price <= 0 ? "" : `${sale_price}`;
            },
          },
        },
        productVariation: {
          sale_price: {
            needs: { sale_price: true, discount_amount: true },
            compute(item) {
              let sale_price =
                item?.sale_price == null ||
                  item?.sale_price == undefined ||
                  item?.sale_price == ""
                  ? 0
                  : +item?.sale_price;

              if (sale_price < Number(item.discount_amount)) {
                sale_price = Number(item.discount_amount);
              }
              return sale_price <= 0 ? "" : `${sale_price}`;
            },
          },
        },
        discountFilterMetaData: {
          metadata: {
            needs: { metadata: true },
            compute(item) {
              return JSON.parse(item.metadata);
            },
          },
          getQmetadata: {
            needs: { getQmetadata: true },
            compute(item) {
              return JSON.parse(item.getQmetadata);
            },
          },
        },
      },
    });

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
              lable: "Buy x & Get y",
            },
          },
        ],
      },
      select: {
        id: true,
        enable: true,
        discountType: {
          select: {
            lable: true,
          }
        },
        DiscountFilter: {
          select: {
            condition: true,
            discountFiltertype: {
              select: {
                lable: true,
              },
            },
            DiscountFilterMetaData: {
              select: {
                buy_q: true,
                get_q: true,
                metadata: true,
                getQmetadata: true,
              },
            },
          },
        },
        DiscountRuleLimit: {
          select: {
            id: true,
            valid_from: true,
            valid_to: true,
          },
        },
      },
    });

    if (buyGetDatas && buyGetDatas?.length) {
      for (let buyGetData of buyGetDatas) {
        let isValid = true;

        if (
          buyGetData &&
          buyGetData?.DiscountRuleLimit &&
          buyGetData?.DiscountRuleLimit?.id
        ) {
          const isValidFrom =
            buyGetData.DiscountRuleLimit.valid_from === null ||
            new Date(buyGetData.DiscountRuleLimit.valid_from) <= today;

          const isValidTo =
            buyGetData.DiscountRuleLimit.valid_to === null ||
            new Date(buyGetData.DiscountRuleLimit.valid_to) >= today;

          isValid = isValidFrom && isValidTo;
        }

        if (isValid) {
          if (
            buyGetData &&
            buyGetData?.DiscountFilter &&
            buyGetData?.DiscountFilter?.length
          ) {
            for (let filterData of buyGetData?.DiscountFilter) {
              if (filterData?.condition && filterData?.DiscountFilterMetaData) {
                if (filterData?.discountFiltertype?.lable == "products") {
                  buy_get_qtys.push({
                    buy_qty: filterData?.DiscountFilterMetaData?.buy_q
                      ? +filterData?.DiscountFilterMetaData?.buy_q
                      : 1,
                    get_qty: filterData?.DiscountFilterMetaData?.get_q
                      ? +filterData?.DiscountFilterMetaData?.get_q
                      : 1,
                    title: buyGetData?.discountType?.lable,
                    enable: buyGetData?.enable,
                    valid_from: buyGetData?.DiscountRuleLimit?.valid_from
                      ? startOfDay(new Date(buyGetData.DiscountRuleLimit.valid_from))
                      : startOfDay(new Date()),
                    valid_to: buyGetData?.DiscountRuleLimit?.valid_to
                      ? endOfDay(new Date(buyGetData.DiscountRuleLimit.valid_to))
                      : endOfDay(new Date("9999-12-31T00:00:00Z")),
                    inList:
                      filterData?.condition === "INLIST"
                        ? filterData?.DiscountFilterMetaData?.metadata
                        : [],
                    outList:
                      filterData?.condition === "NOTINLIST"
                        ? filterData?.DiscountFilterMetaData?.metadata
                        : [],
                    getQtyproductIds: filterData?.DiscountFilterMetaData?.getQmetadata,
                  });
                }
                console.log("filterData?.discountFiltertype?.lable", filterData?.discountFiltertype?.lable);

                if (filterData?.discountFiltertype?.lable == "variations") {
                  let productIds: any = [];
                  let VariationIds: any = [];
                  for (let varId of filterData?.DiscountFilterMetaData
                    ?.metadata) {
                    let variationData =
                      await prisma1.productVariation.findFirst({
                        where: {
                          id: BigInt(varId),
                        },
                        select: {
                          id: true,
                          product_id: true,
                        },
                      });
                    if (variationData?.product_id) {
                      productIds.push(variationData.product_id);
                      VariationIds.push(variationData.id);
                    }
                  }
                  buy_get_qtys.push({
                    buy_qty: filterData?.DiscountFilterMetaData?.buy_q
                      ? +filterData?.DiscountFilterMetaData?.buy_q
                      : 1,
                    get_qty: filterData?.DiscountFilterMetaData?.get_q
                      ? +filterData?.DiscountFilterMetaData?.get_q
                      : 1,
                    title: buyGetData?.discountType?.lable,
                    enable: buyGetData?.enable,
                    valid_from: buyGetData?.DiscountRuleLimit?.valid_from
                      ? startOfDay(new Date(buyGetData.DiscountRuleLimit.valid_from))
                      : startOfDay(new Date()),
                    valid_to: buyGetData?.DiscountRuleLimit?.valid_to
                      ? endOfDay(new Date(buyGetData.DiscountRuleLimit.valid_to))
                      : endOfDay(new Date("9999-12-31T00:00:00Z")),
                    inList:
                      filterData?.condition === "INLIST" ? productIds : [],
                    outList:
                      filterData?.condition === "NOTINLIST" ? productIds : [],
                    inListVariations:
                      filterData?.condition === "INLIST" ? VariationIds : [],
                    outListVariations:
                      filterData?.condition === "NOTINLIST" ? VariationIds : [],

                    getQtyproductIds: filterData?.DiscountFilterMetaData?.getQmetadata,

                  });
                  console.log("buy_get_qtys============", buy_get_qtys);

                }

                if (filterData?.discountFiltertype?.lable == "category") {
                  let productIds: any = [];

                  for (let catId of filterData?.DiscountFilterMetaData
                    ?.metadata) {
                    let category_id = +catId;

                    let productCategoryData =
                      await prisma1.productCategory.findFirst({
                        where: {
                          id: category_id,
                        },
                        select: {
                          products: {
                            select: {
                              id: true,
                            },
                          },
                        },
                      });

                    if (
                      productCategoryData &&
                      productCategoryData?.products &&
                      productCategoryData?.products?.length
                    ) {
                      for (let product of productCategoryData?.products) {
                        productIds.push(product?.id);
                      }
                    }
                  }

                  buy_get_qtys.push({
                    buy_qty: filterData?.DiscountFilterMetaData?.buy_q
                      ? +filterData?.DiscountFilterMetaData?.buy_q
                      : 1,
                    get_qty: filterData?.DiscountFilterMetaData?.get_q
                      ? +filterData?.DiscountFilterMetaData?.get_q
                      : 1,
                    title: buyGetData?.discountType?.lable,
                    enable: buyGetData?.enable,
                    valid_from: buyGetData?.DiscountRuleLimit?.valid_from
                      ? startOfDay(new Date(buyGetData.DiscountRuleLimit.valid_from))
                      : startOfDay(new Date()),
                    valid_to: buyGetData?.DiscountRuleLimit?.valid_to
                      ? endOfDay(new Date(buyGetData.DiscountRuleLimit.valid_to))
                      : endOfDay(new Date("9999-12-31T00:00:00Z")),
                    inList:
                      filterData?.condition === "INLIST" ? productIds : [],
                    outList:
                      filterData?.condition === "NOTINLIST" ? productIds : [],
                    getQtyproductIds: filterData?.DiscountFilterMetaData?.getQmetadata
                  });
                }
              }
            }
          }
        }
      }
    }
    return buy_get_qtys;
  }

  async getOrderedItemsByOrderId(orderId: number) {
    try {
      const prisma1 = prisma.$extends({
        result: {
          productImage: {
            src: {
              needs: { src: true, product_id: true },
              compute(src) {
                if (src.src != null && src.src != "" && src.src != undefined) {
                  // return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;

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
                }
              },
            },
          },
        },
      });

      const res = await prisma1.order_item.findMany({
        where: {
          order_id: orderId,
        },
        select: {
          order_product_lookup: {
            select: {
              p_qty: true,
              p_net_revenue: true,
              p_gross_revenue: true,
              promotional_discount_amount: true,
              promotional_discount_applicable_qty: true,
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  price: true,
                  images: {
                    select: {
                      src: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      let itemArr: any = [];

      res?.map((item) => {
        itemArr.push({
          name: item?.order_product_lookup?.product?.name,
          slug: item?.order_product_lookup?.product?.slug,
          promotional_discount_amount:
            item?.order_product_lookup?.promotional_discount_amount,
          promotional_discount_applicable_qty:
            item?.order_product_lookup?.promotional_discount_applicable_qty,
          image:
            item?.order_product_lookup?.product?.images &&
              item?.order_product_lookup?.product?.images.length
              ? item?.order_product_lookup?.product?.images[0]
              : null,
          quantity: item?.order_product_lookup?.p_qty,
          // price: item?.order_product_lookup?.product?.price
          price: item?.order_product_lookup?.p_gross_revenue,
          sale_price: item?.order_product_lookup?.p_net_revenue,
          discount_amount: item?.order_product_lookup?.p_net_revenue,
          // total_product_amount: item?.order_product_lookup?.p_net_revenue
          //   ? +item?.order_product_lookup?.p_net_revenue
          //   : 0 *
          //   +(item?.order_product_lookup?.p_qty
          //     ? item?.order_product_lookup?.p_qty
          //     : 0),
          total_product_amount:
            item?.order_product_lookup?.p_net_revenue &&
              item?.order_product_lookup?.p_qty
              ? +item.order_product_lookup.p_net_revenue *
              +item.order_product_lookup.p_qty
              : 0,
        });
      });

      return service_success({ order_items: itemArr });
    } catch (error) {
      return service_error(error);
    }
  }

  async getCouponDataByOrderId(orderId: number) {
    try {
      let couponData = null;
      let deductFromWallet = 0;

      let couponCheck = await prisma.order_status.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          coupon_id: true,
        },
      });

      if (couponCheck && couponCheck?.coupon_id) {
        const res = await prisma.order_status.findFirst({
          where: {
            order_id: orderId,
          },
          select: {
            total_sales: true,
            net_total: true,
            coupon: {
              select: {
                id: true,
                code: true,
                couponMetaData: {
                  select: {
                    general: {
                      select: {
                        type: true,
                        amount: true,
                      },
                    },
                  },
                },
              },
            },
          },
        });

        if (res && res?.coupon) {
          const couponType = res?.coupon?.couponMetaData?.general?.type;
          const couponAmount = res?.coupon?.couponMetaData?.general?.amount
            ? +res?.coupon?.couponMetaData?.general?.amount
            : 0;

          let discountAmount = 0;
          if (couponType == "parsentage") {
            discountAmount = (+res?.net_total * couponAmount) / 100;
          }

          couponData = {
            // id: res?.coupon?.id,
            code: res?.coupon?.code,
            type: couponType,
            amount: couponAmount,
            discountAmount:
              couponType == "parsentage"
                ? discountAmount
                : couponType == "fixed"
                  ? couponAmount
                  : null,
          };
        }

        let orderWalletDetails = await prisma.orderWallet.findFirst({
          where: {
            order_id: orderId,
          },
          select: {
            amount: true,
          },
        });

        if (orderWalletDetails && orderWalletDetails?.amount) {
          deductFromWallet = +orderWalletDetails?.amount;
        }
      }
      // let couponData = res
      // id: payload?.coupon_id,
      // code: couponCodeData?.code,
      // type: couponType,
      // amount: couponAmount

      // console.log('itM:: ', itemArr);
      let data: { couponDetails: any; deduct_from_wllet?: string | number } = {
        couponDetails: couponData,
      };

      if (deductFromWallet !== 0) {
        data.deduct_from_wllet = deductFromWallet;
      }

      return service_success({ ...data });
    } catch (error) {
      return service_error(error);
    }
  }

  async getProductVariationData(pink_id: any) {
    try {
      const res = await prisma.productVariation.findFirst({
        where: {
          pink_id,
        },
        select: {
          id: true,
          pink_id: true,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async manageUser(userId: number, shippingAddress: any) {
    try {
      const res = await prisma.user.findFirst({
        where: {
          id: userId,
        },
        select: {
          id: true,
          role_id: true,
          role: {
            select: {
              label: true,
              id: true,
            },
          },
        },
      });

      if (res && res?.role && res?.role?.label == "guest") {
        await prisma.user.update({
          where: {
            id: userId,
          },
          data: {
            phone_no: shippingAddress?.phone,
            email: shippingAddress?.email,
            first_name: shippingAddress?.first_name,
            last_name: shippingAddress?.last_name,
          },
        });
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getProductData(productId: any) {
    try {
      const prisma1 = prisma.$extends({
        result: {
          productImage: {
            src: {
              needs: { src: true, product_id: true },
              compute(src) {
                // if (src.src != null && src.src != "" && src.src != undefined) {
                //   return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                // }

                if (src.src != null && src.src != "" && src.src != undefined) {
                  const localPath = path.join(
                    `${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}`,
                    src.src
                  );
                  if (!fs.existsSync(localPath)) {
                    return ``;
                  }
                  return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                } else {
                  return ``;
                }
              },
            },
          },
        },
      });

      const res = await prisma1.product.findFirst({
        where: {
          id: productId,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          sale_price: true,
          discount_amount: true,
          images: {
            select: {
              name: true,
              src: true,
            },
          },
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getProVariationData(productVariationId: bigint) {
    try {
      const prisma1 = prisma.$extends({
        result: {
          productImage: {
            src: {
              needs: { src: true, product_id: true },
              compute(src) {
                // if (src.src != null && src.src != "" && src.src != undefined) {
                //   return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                // }

                if (src.src != null && src.src != "" && src.src != undefined) {
                  const localPath = path.join(
                    `${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}`,
                    src.src
                  );
                  if (!fs.existsSync(localPath)) {
                    return ``;
                  }
                  return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                } else {
                  return ``;
                }
              },
            },
          },
        },
      });

      const res = await prisma1.productVariation.findFirst({
        where: {
          id: productVariationId,
        },
        select: {
          id: true,
          price: true,
          sale_price: true,
          discount_amount: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              images: {
                select: {
                  name: true,
                  src: true,
                },
              },
            },
          },
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }
  async getBundleData(bundle_id: bigint) {
    try {
      const prisma1 = prisma.$extends({
        result: {
          productImage: {
            src: {
              needs: { src: true, product_id: true },
              compute(src) {
                if (src.src != null && src.src != "" && src.src != undefined) {
                  const localPath = path.join(
                    `${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}`,
                    src.src
                  );
                  if (!fs.existsSync(localPath)) {
                    return ``;
                  }
                  return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                } else {
                  return ``;
                }
              },
            },
          },
        },
      });
      const res = await prisma1.productBundle.findFirst({
        where: {
          id: bundle_id,
        },
        select: {
          bundle_size: true,
          discount_type: true,
          amount: true,
          Product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              sale_price: true,
              discount_amount: true,
              images: {
                select: {
                  name: true,
                  src: true,
                },
              },
            },
          },
        },
      });
      if (res && res.discount_type === 'parsentage' && res.amount && res.Product?.price) {
        const discountAmount = ((res.Product.price * res.amount) / 100);
        const discountPrice = (res.Product.price - discountAmount).toFixed(2);

        res.Product.discount_amount = new Decimal(discountPrice);
        res.Product.sale_price = discountPrice;
      } else if (res && res.discount_type === 'fixed') {
        const discountAmount = res.amount;
        const discountPrice = (res.Product.price - discountAmount).toFixed(2);

        res.Product.discount_amount = new Decimal(discountPrice);
        res.Product.sale_price = discountPrice;
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }
  // async getOrderListService(payload: {
  //   page: number;
  //   rowsPerPage: number;
  //   search: any;
  // }) {
  //   try {
  //     let conditions = [];
  //     // let condition = null;
  //     let searchWord = null;
  //     let res = null;

  //     if (payload?.search) {
  //       // var str = (payload?.search).trim();
  //       // var newStr = str.split(" ");
  //       // searchWord = newStr.join(' & ');
  //       searchWord = +payload?.search;
  //       // console.log('--> ', searchWord)
  //       res = await prisma.order.findMany({
  //         orderBy: {
  //           id: "desc",
  //         },
  //         skip: (payload?.page - 1) * payload?.rowsPerPage,
  //         take: payload?.rowsPerPage,
  //         where: {
  //           // order_status: {
  //           //     // total_sales: {
  //           //     //     search: searchWord
  //           //     // },
  //           //     order_status: {
  //           //         title: {
  //           //             search: searchWord
  //           //         }
  //           //     }
  //           // },
  //           // user: {
  //           //     first_name: {
  //           //         search: searchWord
  //           //     },
  //           //     last_name: {
  //           //         search: searchWord
  //           //     }
  //           // }

  //           // order_status: {
  //           //     total_sales: {
  //           //         search: searchWord
  //           //     }
  //           // },
  //           id: {
  //             in: [searchWord],
  //           },
  //         },
  //         select: {
  //           id: true,
  //           user: {
  //             select: {
  //               first_name: true,
  //               last_name: true,
  //             },
  //           },
  //           order_status: {
  //             select: {
  //               date_created: true,
  //               total_sales: true,
  //               order_status: {
  //                 select: {
  //                   id: true,
  //                   title: true,
  //                 },
  //               },
  //               coupon: {
  //                 select: {
  //                   id: true,
  //                   code: true,
  //                 },
  //               },
  //             },
  //           },
  //         },
  //       });
  //     } else {
  //       res = await prisma.order.findMany({
  //         orderBy: {
  //           id: "desc",
  //         },
  //         skip: (payload?.page - 1) * payload?.rowsPerPage,
  //         take: payload?.rowsPerPage,
  //         select: {
  //           id: true,
  //           user: {
  //             select: {
  //               first_name: true,
  //               last_name: true,
  //             },
  //           },
  //           order_status: {
  //             select: {
  //               date_created: true,
  //               total_sales: true,
  //               order_status: {
  //                 select: {
  //                   id: true,
  //                   title: true,
  //                 },
  //               },
  //               coupon: {
  //                 select: {
  //                   id: true,
  //                   code: true,
  //                 },
  //               },
  //             },
  //           },
  //         },
  //       });
  //     }

  //     return service_success(res);
  //   } catch (error) {
  //     return service_error(error);
  //   }
  // }

  async getOrderListService(payload: {
    page: number;
    rowsPerPage: number;
    search?: string;
    filter?: string;
    device_type?: string;
    dateRange?: {
      startDate?: string;
      endDate?: string;
    };
  }) {
    try {
      let whereCondition: any = {};
      if (payload?.search) {
        const searchWord = payload.search.trim();
        const isNumber = !isNaN(searchWord as any);
        const nameParts = searchWord.split(" ");

        whereCondition = {
          OR: [
            isNumber ? { id: parseInt(searchWord) } : {},
            {
              user: {
                phone_no: {
                  contains: searchWord,
                  mode: "insensitive",
                }
              }
            },
            {
              order_status: {
                order_status: {
                  title: {
                    contains: searchWord,
                    mode: "insensitive",
                  },
                },
              },
            },
            {
              user: {
                first_name: {
                  contains: searchWord,
                  mode: "insensitive",
                },
              },
            },
            {
              user: {
                last_name: {
                  contains: searchWord,
                  mode: "insensitive",
                },
              },
            },
            {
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
                      contains: nameParts[1] ?? "",
                      mode: "insensitive",
                    },
                  },
                ],
              },
            },
          ],
        };
      }

      if (payload?.filter) {
        const filter = payload.filter.toLowerCase();

        if (filter === "deleted") {
          whereCondition.isDeleted = true;
        } else {
          whereCondition.isDeleted = false;
          whereCondition.order_status = {
            order_status: {
              title: {
                equals: payload.filter,
                mode: "insensitive",
              },
            },
          };
        }
      } else {
        whereCondition.isDeleted = false;
      }

      if (payload?.device_type) {
        whereCondition.isDeleted = false;

        let deviceType = payload.device_type;
        let osType = null;

        if (deviceType.toLowerCase().startsWith("handset_")) {
          const parts = deviceType.split("_");
          deviceType = parts[0];
          osType = parts[1];
        }

        whereCondition.OrderDevice = {
          some: {
            device_type: {
              equals: deviceType,
              mode: "insensitive",
            },
            ...(osType && {
              os_name: {
                equals: osType,
                mode: "insensitive",
              },
            }),
          },
        };
      }


      if (payload?.dateRange?.startDate && payload?.dateRange?.endDate) {

        const timeZone = process.env.TIMEZONE;

        // Convert input dates → IST → UTC
        const inputStartIST = payload?.dateRange?.startDate
          ? toZonedTime(new Date(payload?.dateRange?.startDate), timeZone)
          : toZonedTime(new Date(), timeZone);

        const inputEndIST = payload?.dateRange?.endDate
          ? toZonedTime(new Date(payload?.dateRange?.endDate), timeZone)
          : toZonedTime(new Date(), timeZone);

        // Proper IST day boundaries
        const dayStartIST = startOfDay(inputStartIST);
        const dayEndIST = endOfDay(inputEndIST);

        // Convert IST boundaries to UTC for DB
        const dayStartUTC = fromZonedTime(dayStartIST, timeZone);
        const dayEndUTC = fromZonedTime(dayEndIST, timeZone);

        // endDate.setHours(23, 59, 59, 999);

        whereCondition.order_status = {
          ...whereCondition.order_status,
          date_created: {
            gte: dayStartUTC,
            lte: dayEndUTC,
          },
        };
      }

      const res = await prisma.order.findMany({
        orderBy: {
          order_status: {
            date_created: "desc",
          },
        },
        skip: (payload?.page - 1) * payload?.rowsPerPage,
        take: payload?.rowsPerPage,
        where: {
          ...whereCondition,
          // order_status: {
          //   some: {},
          // },
        }, select: {
          id: true,
          user: {
            select: {
              first_name: true,
              last_name: true,
              email: true,
              phone_no: true,
            },
          },
          OrderDevice: true,
          order_status: {
            select: {
              date_created: true,
              total_sales: true,
              genesys_responce: true,
              order_status: {
                select: {
                  id: true,
                  title: true,
                },
              },
              coupon: {
                select: {
                  id: true,
                  code: true,
                },
              },
            },
          },
          Order_awb_numbers: {
            select: {
              awb_number: true,
            }
          }
          // order_items: {
          //   select: {
          //     order_product_lookup: {
          //       select: {
          //         awb_number: true,
          //       },
          //     },
          //   },
          // },
        },
      });
      const updatedRes = res.map((order) => ({
        ...order,
        genesys_invoice_generated: !!order.order_status?.genesys_responce,
      }));

      const total_orders = await prisma.order.count({
        orderBy: {
          order_status: {
            date_created: "desc",
          },
        },
        where: whereCondition
      })

      return service_success({ Total: total_orders, AllOrders: updatedRes });
    } catch (error) {
      return service_error(error);
    }
  }

  async updateWalletTransactionService(transaction_type: string, userId: number, orderId: string, totalAmount: number) {
    try {
      let wallet_balance = 0;
      let totalPayment = 0;
      let getWalletData: any = await this.getWallerData(userId);
      if (transaction_type === "DEBIT") {
        if (getWalletData?.success && getWalletData?.data) {
          if (getWalletData?.data?.total_amount > 0) {
            wallet_balance = getWalletData?.data?.total_amount;
          }
        }
        let deductFromWallet = 0;
        let current_wallet_balance = 0;
        if (wallet_balance > 0) {
          let balance = totalAmount - wallet_balance;

          if (balance <= 0) {
            totalPayment = 0;
            deductFromWallet = totalAmount;
          } else {
            totalPayment = balance;
            deductFromWallet = wallet_balance;
          }

          let createOrderWallet = await prisma.orderWallet.create({
            data: {
              // order_id: null,
              grooming_order_id: orderId,
              amount: deductFromWallet,
            },
          });

          if (createOrderWallet?.id) {
            await prisma.wallet.updateMany({
              where: {
                user_id: userId,
              },
              data: {
                total_amount:
                  wallet_balance - deductFromWallet <= 0
                    ? 0
                    : wallet_balance - deductFromWallet,
              },
            });
            const order_wallet = await prisma.orderWallet.findFirst({
              where: {
                grooming_order_id: orderId,
              },
              select: {
                id: true,
              },
            });
            let getWalletData: any = await this.getWallerData(userId);
            current_wallet_balance = getWalletData?.data?.total_amount
            await prisma.walletTransaction.create({
              data: {
                amount: deductFromWallet,
                current_amount:
                  wallet_balance - deductFromWallet <= 0
                    ? 0
                    : wallet_balance - deductFromWallet,
                user_id: userId,
                created_at: new Date(),
                transaction_type: "DEBIT",
                remarks: `Debited (#${orderId})`,
                platform_order_id: `${orderId}`,
                platform: `store`,
                order_wallet_id: order_wallet?.id,
              },
            });
          }
        }
        return service_success({ payableAmount: totalPayment, deductFromWallet: deductFromWallet, current_wallet_balance: current_wallet_balance })
      }
      else if (transaction_type === "CREDIT") {
        let walletData = await prisma.wallet.findFirst({
          where: {
            user_id: userId,
          },
          select: {
            id: true,
            user_id: true,
            total_amount: true,
          },
        });

        let walletAmount = walletData?.total_amount
          ? +walletData?.total_amount
          : 0;

        let updateWallet = await prisma.wallet.updateMany({
          where: {
            user_id: userId,
          },
          data: {
            total_amount: +(walletAmount + totalAmount).toFixed(2),
          },
        });
        let current_wallet_balance = 0;
        if (updateWallet?.count) {
          let getCurrentAmount = await prisma.wallet.findFirst({
            where: {
              user_id: userId,
            },
            select: {
              id: true,
              user_id: true,
              total_amount: true,
            },
          });

          let currentWalletAmount = getCurrentAmount?.total_amount;
          let getWalletData: any = await this.getWallerData(userId);
          current_wallet_balance = getWalletData?.data?.total_amount
          await prisma.walletTransaction.create({
            data: {
              amount: totalAmount,
              payment_id: "",
              current_amount: currentWalletAmount,
              user_id: userId,
              created_at: new Date(),
              transaction_type: "CREDIT",
              remarks: `Refunded (#${orderId})`,
              platform_order_id: `${orderId}`,
              platform: `store`,
            },
          });
        }
        return service_success({ refundedAmount: totalAmount, current_wallet_balance: current_wallet_balance })
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async getAllCancellationReasonsService() {
    try {
      const reasons = await prisma.orderCancellationReasons.findMany({
        orderBy: {
          rank: 'asc'
        },
        select: {
          id: true,
          reasons: true,
          rank: true,
          status: {
            select: {
              id: true,
              title: true,
            }
          },
          created_at: true
        }
      })
      return service_success(reasons);
    } catch (error) {
      return service_error(error);
    }
  }

  async orderCancellationReasonService(type: string, reason_id: bigint, reason: string, rank: number, status_id: bigint) {
    try {
      const statusId = status_id ?? (await getStatusIdWithName("draft")) as bigint;
      if (type === "update") {
        const currentReason = await prisma.orderCancellationReasons.findUnique({
          where: { id: reason_id },
        });
        const currentRank = currentReason.rank;

        if (rank && currentRank !== rank) {
          if (currentRank < rank) {
            await prisma.orderCancellationReasons.updateMany({
              where: {
                rank: {
                  gt: currentRank,
                  lte: rank,
                },
              },
              data: {
                rank: { decrement: 1 },
              },
            });
          } else {
            await prisma.orderCancellationReasons.updateMany({
              where: {
                rank: {
                  gte: rank,
                  lt: currentRank,
                },
              },
              data: {
                rank: { increment: 1 },
              },
            });
          }
        }
        const update = await prisma.orderCancellationReasons.update({
          where: {
            id: reason_id
          },
          data: {
            reasons: reason,
            rank: rank,
            status_id: statusId
          }
        })
        return service_success({ update, message: "Cancellation reason updated successfully." })
      } else if (type === "add") {
        const lastReason = await prisma.orderCancellationReasons.findFirst({
          orderBy: {
            rank: 'desc',
          },
        });
        const newRank = lastReason ? lastReason.rank + 1 : 1;
        const create = await prisma.orderCancellationReasons.create({
          data: {
            reasons: reason,
            rank: newRank,
            status_id: statusId
          }
        })
        return service_success({ create, message: "Cancellation reason added successfully." });
      } else if (type === "delete") {
        const deleteReasons = await prisma.orderCancellationReasons.delete({
          where: {
            id: reason_id
          }
        })
        return service_success({ deleteReasons, message: "Cancellation reason deleted successfully." });
      } else if (type === "delete_all") {
        const deleteReasons = await prisma.orderCancellationReasons.deleteMany({})
        return service_success({ deleteReasons, message: "All cancellation reason deleted successfully." });
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async getOrderStatusCount() {
    try {
      let res: any = {
        totalItem: {
          _c: 0,
          _id: undefined,
        },
        totalProcessing: {
          _c: 0,
          _id: undefined,
        },
        totalOnHoald: {
          _c: 0,
          _id: undefined,
        },
        totalCompleted: {
          _c: 0,
          _id: undefined,
        },
        totalPending: {
          _c: 0,
          _id: undefined,
        },
        totalCancelled: {
          _c: 0,
          _id: undefined,
        },
        totalRefunded: {
          _c: 0,
          _id: undefined,
        },
        totalFailed: {
          _c: 0,
          _id: undefined,
        },
      };
      res.totalItem._c = await prisma.order.count();
      res.totalProcessing._id = await getOrderStatusId("processing");
      res.totalProcessing._c = await prisma.order.count({
        where: {
          order_status: {
            order_status_id: res.totalProcessing._id,
          },
        },
      });

      res.totalOnHoald._id = await getOrderStatusId("on hold");
      res.totalOnHoald._c = await prisma.order.count({
        where: {
          order_status: {
            order_status_id: res.totalOnHoald._id,
          },
        },
      });

      res.totalCompleted._id = await getOrderStatusId("completed");
      res.totalCompleted._c = await prisma.order.count({
        where: {
          order_status: {
            order_status_id: res.totalCompleted._id,
          },
        },
      });

      res.totalPending._id = await getOrderStatusId("pending");
      res.totalPending._c = await prisma.order.count({
        where: {
          order_status: {
            order_status_id: res.totalPending._id,
          },
        },
      });

      res.totalCancelled._id = await getOrderStatusId("cancelled");
      res.totalCancelled._c = await prisma.order.count({
        where: {
          order_status: {
            order_status_id: res.totalCancelled._id,
          },
        },
      });

      res.totalRefunded._id = await getOrderStatusId("refunded");
      res.totalRefunded._c = await prisma.order.count({
        where: {
          order_status: {
            order_status_id: res.totalRefunded._id,
          },
        },
      });

      res.totalFailed._id = await getOrderStatusId("failed");
      res.totalFailed._c = await prisma.order.count({
        where: {
          order_status: {
            order_status_id: res.totalFailed._id,
          },
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getOrderDateService() {
    try {
      let months = [
        { value: 1, name: "January" },
        { value: 2, name: "February" },
        { value: 3, name: "March" },
        { value: 4, name: "April" },
        { value: 5, name: "May" },
        { value: 6, name: "June" },
        { value: 7, name: "July" },
        { value: 8, name: "August" },
        { value: 9, name: "September" },
        { value: 10, name: "October" },
        { value: 11, name: "November" },
        { value: 12, name: "December" },
      ];

      let dateList: any = [];
      let dateMonth: any = [];

      const orderStatusData = await prisma.order_status.findMany({
        select: {
          date_created: true,
        },
      });

      if (orderStatusData && orderStatusData?.length) {
        for (let orderStatus of orderStatusData) {
          let cretedDate = orderStatus?.date_created;

          const yearD = cretedDate.getFullYear(); // Extracts the year (2024)
          const monthD = ("0" + (cretedDate.getMonth() + 1)).slice(-2); // Extracts the month (03)

          dateMonth.push(`${yearD}-${monthD}`);

          // const filteredMonth: { value: number, name: string }[] = months.filter(month => month.value == +monthD);
          // // console.log('fi: ', filteredMonth)

          // dateList.push({
          //     year: +yearD,
          //     month: +monthD,
          //     month_text: filteredMonth[0]?.name,
          //     display_text: `${filteredMonth[0]?.name} ${yearD}`
          // });
        }

        // console.log("data: ", dateMonth);
        if (dateMonth && dateMonth.length) {
          const uniqueDates = new Set();
          dateMonth.forEach((item: any) => {
            uniqueDates.add(`${item}`);
          });

          // Convert Set back to array (if necessary)
          const uniqueDatesArray: any = [...uniqueDates];

          // console.log("unn: ", uniqueDatesArray);

          for (let yearMonth of uniqueDatesArray) {
            const [yearD, monthD] = yearMonth.split("-");

            const filteredMonth: { value: number; name: string }[] =
              months.filter((month) => month.value == +monthD);
            // console.log('fi: ', filteredMonth)

            dateList.push({
              year: +yearD,
              month: +monthD,
              month_text: filteredMonth[0]?.name,
              value: `${+yearD}-${+monthD}`,
              name: `${filteredMonth[0]?.name} ${yearD}`,
            });
          }
        }
      }

      return service_success(dateList);
    } catch (error) {
      return service_error(error);
    }
  }

  async getOrderByIdService({ id, view }: getServiceParams) {
    try {
      const options: Intl.DateTimeFormatOptions = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };

      const prisma1 = prisma.$extends({
        result: {
          orderWallet: {
            deductFromWallet: {
              needs: { amount: true },
              compute(item) {
                return item?.amount ? +item?.amount : 0;
              },
            },
          },
          productImage: {
            src: {
              needs: { src: true, product_id: true },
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

                // if (src.src != null && src.src != "" && src.src != undefined) {
                //   return `${process.env.BASE_PATH}/${process.env.PRODUCT_IMAGE_PATH}/${src.product_id}/${src.src}`;
                // }
              },
            },
          },
        },
      });

      let query: any = {};
      if (view) {
        query = {
          where: {
            id,
          },
          select: {
            id: true,
            order_status: {
              select: {
                billing: true,
                shipping: true,
                shipping_total: true,
                net_total: true,
                total_sales: true,
                payment_method: true,
                genesys_responce: true,
                couponId: true,
                coupon_metadata: true,
                status: {
                  select: {
                    title: true,
                  },
                },
                store_location: {
                  select: {
                    id: true,
                    title: true,
                    site_code: true,
                  },
                },
                isDelivered: true,
                date_created: true,
              },
            },
            OrderDevice: true,
            Order_awb_numbers: {
              select: {
                num_pieces: true,
                awb_number: true,
                pieces_referance_number: true,
                pieces_height: true,
                pieces_length: true,
                pieces_width: true,
                pieces_weight: true,
                pieces_declared_value: true,
                pieces_desc: true
              },
            },
            DeliveryInfo: {
              select: {
                id: true,
                name: true,
                contact: true,
              }
            },
            order_items: {
              select: {
                order_item_name: true,
                order_product_lookup: {
                  select: {
                    p_qty: true,
                    p_net_revenue: true,
                    batch: true,
                  },
                },
              },
            },
          },
        };
      } else {
        query = {
          where: {
            id,
          },
          select: {
            id: true,
            order_items: {
              select: {
                order_product_lookup: {
                  select: {
                    p_qty: true,
                    p_net_revenue: true,
                    p_gross_revenue: true,
                    batch: true,
                    // awb_number: true,
                    product: {
                      select: {
                        id: true,
                        name: true,
                        slug: true,
                        sku: true,
                        itemCode: true,
                        hsn_id: true,
                        batch_available: true,
                        stock_quantity: true,
                        weight: true,
                        dimensions: {
                          select: {
                            height: true,
                            width: true,
                            length: true
                          }
                        },
                        images: {
                          // where: {
                          //     main_image: true
                          // },
                          select: {
                            id: true,
                            src: true,
                            name: true,
                            main_image: true,
                          },
                        },
                      },
                    },
                    variation: {
                      select: {
                        id: true,
                        sku: true,
                        itemCode: true,
                        price: true,
                        regular_price: true,
                        sale_price: true,
                        productVariationTerms: {
                          select: {
                            attribute: {
                              select: {
                                id: true,
                                name: true,
                                slug: true
                              }
                            },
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
                    bundle: true
                  },
                  // include: {
                  //     product: true,
                  //     variation: true
                  // }
                },
              },
            },
            OrderDevice: true,
            Order_awb_numbers: {
              select: {
                num_pieces: true,
                awb_number: true,
                pieces_referance_number: true,
                pieces_height: true,
                pieces_length: true,
                pieces_width: true,
                pieces_weight: true,
                pieces_declared_value: true,
                pieces_desc: true
              },
            },
            DeliveryInfo: {
              select: {
                id: true,
                name: true,
                contact: true,
              }
            },
            order_status: {
              select: {
                order_status: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
                billing: true,
                shipping: true,
                shipping_total: true,
                net_total: true,
                total_sales: true,
                couponId: true,
                coupon_metadata: true,
                payment_method: true,
                date_created: true,
                genesys_responce: true,
                cancellationReasons: {
                  select: {
                    id: true,
                    reasons: true
                  }
                },
                store_location: {
                  select: {
                    id: true,
                    title: true,
                    site_code: true,
                  },
                },
                coupon: {
                  select: {
                    id: true,
                    code: true,
                    couponMetaData: {
                      select: {
                        general: {
                          select: {
                            type: true,
                            amount: true,
                          },
                        },
                      },
                    },
                  },
                },
                isDelivered: true,
              },
            },
            order_notes: true,
            // order_wallet: {
            //   select: {
            //     deductFromWallet: true,
            //   },
            // },
            user: {
              select: {
                id: true,
                username: true,
                first_name: true,
                last_name: true,
                display_name: true,
                email: true,
                phone_no: true,
                avatar_url: true,
                deleted_at: true,
                date_created: true,
                status: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            },
          },
        };
      }
      const walletData = await prisma1.orderWallet.findFirst({
        where: {
          order_id: id
        },
        select: {
          deductFromWallet: true,
          amount: true
        }
      });

      const giftcardWalletData = await prisma1.giftcardTransaction.findFirst({
        where: {
          order_id: id
        },
        select: {
          amount: true
        }
      });

      const res: any = await prisma1.order.findUnique(query);


      const shipping = res?.order_status?.shipping ? JSON.parse(res?.order_status?.shipping) : ""

      let zipcode = shipping && shipping?.postcode ? shipping?.postcode : "";
      let check_bike_delivery_zip = await prisma.bikerDeliveryPincode.findFirst({
        where: { pincode: zipcode },
        select: {
          message: true,
          store_location:
            { select: { title: true } }
        }
      });
      let deliveryDate = await this.DeliveryDate({ zipcode });
      let bikerDelivery = false

      let estimatedDeliveryDate = ''
      if (check_bike_delivery_zip) {
        estimatedDeliveryDate = check_bike_delivery_zip.message
        bikerDelivery = true
      }
      else {
        estimatedDeliveryDate = deliveryDate ? deliveryDate?.toLocaleDateString(
          "en-US",
          options
        ) : "";
      }

      // console.log("estimatedDeliveryDate+++++++++++>>>>>>>", estimatedDeliveryDate);
      const total_sales = res?.order_status?.total_sales;
      const deductFromWallet = walletData?.deductFromWallet || 0;
      const deductFromGiftCard = giftcardWalletData?.amount || 0;
      let couponMetadata = "";
      // console.log("total_sales+++++++++++>>>>>>>", total_sales);
      // console.log("deductFromWallet+++++++++++>>>>>>>", deductFromWallet);

      let awb = "";
      if (res && res?.id) {
        let itemArr: any = [];
        let couponData = null;

        if (res?.Order_awb_numbers?.length) {
          const updatedAwbs = await Promise.all(
            res.Order_awb_numbers.map(async (awbItem: any) => {
              const tracking: any = await DTDCTrackShipment(awbItem.awb_number);
              let delivered = false;
              if (tracking?.data?.status === "SUCCESS") {
                const deliverd_code = tracking?.data?.trackDetails.map(det => det.strCode)
                const deliverd_action = tracking?.data?.trackDetails.map(det => det.strAction)

                delivered = deliverd_code.some((code, index) => {
                  return code === "DLV";
                });
                if (delivered && res?.order_status?.isDelivered === false) {
                  await prisma.order_status?.update({
                    where: {
                      order_id: id
                    },
                    data: {
                      isDelivered: true,
                    }
                  })
                }
              }
              return {
                ...awbItem,
                dtdc_tracking: tracking,
                isdelivered: delivered,

              };
            })
          );
          res.Order_awb_numbers = updatedAwbs;
          res.order_status.isDelivered = true;
        }

        await Promise.all(
          res?.order_items?.map(async (item: any) => {
            // const awb = item?.awb_number;
            // const trackData: any = await DTDCTrackShipment(awb)

            itemArr.push({
              id: item?.order_product_lookup?.product?.id,
              name: item?.order_product_lookup?.product?.name,
              sku: item?.order_product_lookup?.product?.sku,
              itemCode: item?.order_product_lookup?.product?.itemCode,
              slug: item?.order_product_lookup?.product?.slug,
              hsn_id: item?.order_product_lookup?.product?.hsn_id,
              variation: item?.order_product_lookup?.variation,
              quantity: item?.order_product_lookup?.p_qty,
              batch_available:
                item?.order_product_lookup?.variation?.batch_available ||
                item?.order_product_lookup?.product?.batch_available,
              batch: item?.order_product_lookup?.batch,
              stock_quantity: item?.order_product_lookup?.variation
                ?.stock_quantity
                ? item?.order_product_lookup?.variation?.stock_quantity
                : item?.order_product_lookup?.product?.stock_quantity,
              bundle: item?.order_product_lookup?.bundle,
              weight: item.order_product_lookup?.variation?.weight ? item.order_product_lookup?.variation?.weight
                : item.order_product_lookup?.product?.weight,
              dimensions: item.order_product_lookup?.variation?.dimensions
                ? item.order_product_lookup?.variation?.dimensions
                : item.order_product_lookup?.product?.dimensions,
              num_pieces: item?.num_pieces,
              awb: item?.awb_number,
              pieces_referance_number: item?.pieces_referance_number,
              pieces_height: item?.pieces_height,
              pieces_length: item?.pieces_length,
              pieces_width: item?.pieces_width,
              pieces_weight: item?.pieces_weight,
              pieces_declared_value: item?.pieces_declared_value,
              pieces_desc: item?.pieces_desc,
              OrderDevice: item?.OrderDevice,
              // dtdc_tracking: responseService,
              image:
                item?.order_product_lookup?.product?.images &&
                  item?.order_product_lookup?.product?.images?.length
                  ? item?.order_product_lookup?.product?.images[0]
                  : null,
              price: item?.order_product_lookup?.p_net_revenue,
              total_product_amount: item?.order_product_lookup?.p_net_revenue
                ? +item?.order_product_lookup?.p_net_revenue
                : 0 *
                +(item?.order_product_lookup?.p_qty
                  ? item?.order_product_lookup?.p_qty
                  : 0),
              total_product_with_discount_amount: item?.order_product_lookup?.p_gross_revenue
                ? +item?.order_product_lookup?.p_gross_revenue
                : 0 *
                +(item?.order_product_lookup?.p_qty
                  ? item?.order_product_lookup?.p_qty
                  : 0),
              totalPaid: +(+total_sales - +deductFromWallet).toFixed(2),
            });
          })
        );

        // res?.order_items?.map(async (item: any) => {
        //   awb = item?.order_product_lookup?.awb_number
        //   const resposeService: any = await DTDCTrackShipment(awb);
        //   console.log("resposeService=====>>>>>>>>>",resposeService);

        //   itemArr.push({
        //     id: item?.order_product_lookup?.product?.id,
        //     name: item?.order_product_lookup?.product?.name,
        //     sku: item?.order_product_lookup?.product?.sku,
        //     slug: item?.order_product_lookup?.product?.slug,
        //     hsn_id: item?.order_product_lookup?.product?.hsn_id,
        //     variation_id: item?.order_product_lookup?.variation?.id,
        //     quantity: item?.order_product_lookup?.p_qty,
        //     batch_available: item?.order_product_lookup?.variation?.batch_available || item?.order_product_lookup?.product?.batch_available,
        //     batch: item?.order_product_lookup?.batch,
        //     awb: item?.order_product_lookup?.awb_number,
        //     dtdc_traking : resposeService,
        //     image:
        //       item?.order_product_lookup?.product?.images &&
        //         item?.order_product_lookup?.product?.images?.length
        //         ? item?.order_product_lookup?.product?.images[0]
        //         : null,
        //     // price: item?.order_product_lookup?.product?.price
        //     price: item?.order_product_lookup?.p_net_revenue,
        //     total_product_amount: item?.order_product_lookup?.p_net_revenue
        //       ? +item?.order_product_lookup?.p_net_revenue
        //       : 0 *
        //       +(item?.order_product_lookup?.p_qty
        //         ? item?.order_product_lookup?.p_qty
        //         : 0),
        //   });
        // });

        res.order_items = itemArr;

        if (
          res?.order_status &&
          res?.order_status?.coupon &&
          res?.order_status?.coupon?.id
        ) {
          const couponType =
            res?.order_status?.coupon?.couponMetaData?.general?.type;
          const couponAmount = res?.order_status?.coupon?.couponMetaData
            ?.general?.amount
            ? +res?.order_status?.coupon?.couponMetaData?.general?.amount
            : 0;

          let discountAmount = 0;
          if (couponType == "parsentage") {
            discountAmount =
              (+res?.order_status?.net_total * couponAmount) / 100;
          }

          couponData = {
            // id: res?.coupon?.id,
            code: res?.order_status?.coupon?.code,
            type: couponType,
            amount: couponAmount,
            discountAmount:
              couponType == "parsentage"
                ? discountAmount
                : couponType == "fixed"
                  ? couponAmount
                  : null,
          };

          res.order_status.coupon = couponData;
        }

        if (res?.order_status?.couponId && res?.order_status?.coupon_metadata) {
          couponMetadata = JSON.parse(res?.order_status?.coupon_metadata)
        }

      }
      const discountData = {
        deductFromWallet,
        deductFromGiftCard,
        couponMetadata
      }

      // DTDC traking
      let dtdc_traking = null;
      let pdf_generate_invoice_disabled = true;

      let genesys_invoice_generated = false;
      if (res?.order_status?.genesys_responce !== null) {
        genesys_invoice_generated = true;
      }

      const resposeService: any = await DTDCTrackShipment(awb);
      dtdc_traking = resposeService;
      pdf_generate_invoice_disabled = awb ? false : true;

      return service_success({
        ...res,
        discountData,
        estimatedDeliveryDate,
        pdf_generate_invoice_disabled,
        bikerDelivery,
        genesys_invoice_generated,
      });
    } catch (error) {
      return service_error(error);
    }
  }

  async getOrderStateService() {
    try {
      const res = await prisma.orderState.findMany({
        select: {
          id: true,
          title: true,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async addRezorpayOrderIdService(razorpayOrderId: string, orderId: number) {
    try {
      const res = await prisma.order.update({
        where: {
          id: orderId,
        },
        data: {
          order_key: razorpayOrderId,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateOrderPaymentStatus(payload: {
    payment_method: string;
    paymentStatus: string;
    orderId: number;
    razorpayOrderId: string;
    paymentId: string;
    userId: number;
    amount: string | number;
    deviceInfo
  }) {
    try {
      let paymentMethod = payload?.payment_method;

      const now = new Date();
      const options: any = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };

      const formattedDate = now.toLocaleDateString("en-US", options);
      let finalToken = null;

      let shipping_Address = "";
      let billing_Address = "";

      let shipping_total = 0;
      let estimatedDeliveryDate;
      let bikerDelivery = false
      let orderAmount = 0
      if (payload?.paymentStatus === "succeeded") {
        const getStatus = await prisma.orderState.findFirst({
          where: {
            title: "processing"
          }
        })
        await prisma.cart.deleteMany({
          where: {
            customer_id: payload?.userId,
          },
        });

        await prisma.abandonedCart.deleteMany({
          where: {
            customer_id: payload?.userId,
          },
        });

        await prisma.cartItemHolding.delete({
          where: {
            user_id: payload?.userId,
          },
        });

        await prisma.order.update({
          where: {
            id: payload?.orderId,
          },
          data: {
            order_key: payload?.razorpayOrderId,
          },
        });

        let orderStatusRes = await prisma.order_status.update({
          where: {
            order_id: payload?.orderId,
          },
          data: {
            transaction_id: payload?.paymentId,
            order_status: {
              connect: {
                id: getStatus.id,
              },
            },
          },
        });

        let getOrderStatusData = await prisma.order_status.findFirst({
          where: {
            order_id: payload?.orderId,
          },
          select: {
            id: true,
            order_id: true,
            total_sales: true,
            shipping: true,
            billing: true,
            shipping_total: true,
          },
        });
        orderAmount = Number(getOrderStatusData?.total_sales)
        shipping_total = getOrderStatusData?.shipping_total
          ? +getOrderStatusData?.shipping_total
          : 0;
        (shipping_Address = getOrderStatusData?.shipping
          ? JSON.parse(getOrderStatusData?.shipping)
          : null),
          (billing_Address = getOrderStatusData?.billing
            ? JSON.parse(getOrderStatusData?.billing)
            : null);

        if (orderStatusRes && orderStatusRes?.id) {
          paymentMethod = orderStatusRes?.payment_method;
        }

        await prisma.order_notes.create({
          data: {
            order_id: payload?.orderId,
            user_id: payload?.userId,
            note: `Payment received via Razorpay. Order status changed from 'Pending payment' to 'Processing'.`,
            created_at: new Date(),
          },
        });

        // manage guest user
        let checkUser = await prisma.user.findFirst({
          where: {
            id: payload?.userId,
          },
          select: {
            id: true,
            role_id: true,
            role: {
              select: {
                label: true,
                id: true,
              },
            },
          },
        });

        if (checkUser && checkUser?.role && checkUser?.role?.label == "guest") {
          let roleId = await getRoleId("customer");
          let getOrderStatusData = await prisma.order_status.findFirst({
            where: {
              order_id: payload?.orderId,
            },
            select: {
              id: true,
              order_id: true,
              shipping: true,
              shipping_total: true,
            },
          });

          let shippingAddress = getOrderStatusData?.shipping
            ? JSON.parse(getOrderStatusData?.shipping)
            : null;
          console.log("payload:shipping", shippingAddress);

          let phoneNo =
            shippingAddress && shippingAddress?.phone
              ? shippingAddress.phone
              : "";
          let email =
            shippingAddress && shippingAddress?.email
              ? shippingAddress.email
              : "";
          let firstName =
            shippingAddress && shippingAddress?.first_name
              ? shippingAddress.first_name
              : "";
          let lastName =
            shippingAddress && shippingAddress?.last_name
              ? shippingAddress.last_name
              : "";
          let zipcode =
            shippingAddress && shippingAddress?.postcode
              ? shippingAddress?.postcode
              : "";
          // console.log("zipcode:-:-:-:-:-:-:-:-:-:-->", zipcode)

          let deliveryDate = await this.DeliveryDate({ zipcode });

          // let estimatedDeliveryDate = ''
          let check_bike_delivery_zip = await prisma.bikerDeliveryPincode.findFirst({
            where: { pincode: zipcode },
            select: {
              message: true,
              store_location:
                { select: { title: true } }
            }
          });
          if (check_bike_delivery_zip) {
            estimatedDeliveryDate = check_bike_delivery_zip.message
            bikerDelivery = true
          }
          else {
            estimatedDeliveryDate = deliveryDate ? deliveryDate?.toLocaleDateString(
              "en-US",
              options
            ) : "";
          }
          const salt = await bcrypt.genSalt(10); // Generate a salt with 10 rounds

          let generatedPassword = Math.floor(
            10000000 + Math.random() * 90000000
          );
          const hashedPassword = await bcrypt.hash(
            `${generatedPassword}`,
            salt
          );

          if (roleId?.success) {
            let afterUserUpdate = await prisma.user.update({
              where: {
                id: checkUser?.id,
              },
              data: {
                role_id: roleId?.id,
                phone_no: phoneNo,
                email: email,
                first_name: firstName,
                last_name: lastName,
                username: generateRandomUsername({ f: firstName, l: lastName }),
                password: hashedPassword,
              },
            });

            if (afterUserUpdate && afterUserUpdate?.id) {
              // send email .........................
              let to = afterUserUpdate?.email;
              let message =
                "Congratulation! Now You are our valuable customer.";
              let username = afterUserUpdate?.username;
              let currentPassword = generatedPassword;
              let phoneNo = afterUserUpdate?.phone_no;
              let currentemail = afterUserUpdate?.email;

              if (email != "") {
                guestUserToCustomerEmail(to, {
                  message,
                  username,
                  currentPassword,
                  phoneNo,
                  currentemail,
                });
              }

              // Generating the Access Token
              // const accessToken = jwt.sign(
              //   {
              //     id: afterUserUpdate.id.toString(),
              //     email: afterUserUpdate?.email,
              //     phone_no: afterUserUpdate?.phone_no,
              //     username: afterUserUpdate?.username,
              //     role: "customer",
              //   },
              //   process.env.JWT_SECRET!,
              //   {
              //     expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN,
              //   }
              // );

              const accessToken = signToken(
                {
                  id: afterUserUpdate.id.toString(),
                  email: afterUserUpdate?.email,
                  phone_no: afterUserUpdate?.phone_no,
                  username: afterUserUpdate?.username,
                  role: "customer",
                },
                `${process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN}` as StringValue
              );

              // Generating the Refresh Token
              const refreshToken = jwt.sign(
                {
                  id: afterUserUpdate?.id.toString(),
                  email: afterUserUpdate?.email,
                  phone_no: afterUserUpdate?.phone_no,
                  username: afterUserUpdate?.username,
                  role: "customer",
                },
                process.env.REFRESH_JWT_SECRET!
              );

              finalToken = `${accessToken} ${refreshToken}`;
            }
          }
        } else {
          let getOrderStatusData = await prisma.order_status.findFirst({
            where: {
              order_id: payload?.orderId,
            },
            select: {
              shipping: true,
            },
          });

          let shippingAddress = getOrderStatusData?.shipping
            ? JSON.parse(getOrderStatusData?.shipping)
            : null;

          let zipcode =
            shippingAddress && shippingAddress?.postcode
              ? shippingAddress?.postcode
              : "";
          console.log("zipcode:-:-:-:-:-:-:-:-:-:-->", zipcode);

          estimatedDeliveryDate = await this.DeliveryDate({ zipcode });
        }
        let estimatedDeliveryDateinDay = estimatedDeliveryDate?.toLocaleDateString("en-US", options);

        // try {
        //   const send_wp = await whatsappService.sendWpOrderMessage(
        //     payload?.orderId, estimatedDeliveryDateinDay
        //   );
        //   const send_push_notification =
        //     await firebaseService.orderConfirmationNotificationService(
        //       payload?.orderId
        //     );
        //   if (process.env.OTP_SMS_SEND === "true") {
        //     const send_sms = await sendOrderSMS(payload?.orderId);
        //   }
        // } catch (error) {
        //   console.log("something went to wrong:::", error);
        // }

        setImmediate(async () => {
          try {
            // const orderDevice = await prisma.orderDevice.create({
            //   data: {
            //     order_id: payload?.orderId,
            //     device_type: payload?.deviceInfo?.device_type,
            //     os_name: payload?.deviceInfo?.os_name,
            //     browser_name: payload?.deviceInfo?.browser_name,
            //     browser_version: payload?.deviceInfo?.browser_version,
            //     user_agent: payload?.deviceInfo?.user_agent
            //   }
            // })
            const send_wp = await whatsappService.sendWpOrderMessage(
              payload?.orderId, estimatedDeliveryDateinDay
            );
            const send_push_notification =
              await firebaseService.orderConfirmationNotificationService(
                payload?.orderId
              );
            if (process.env.OTP_SMS_SEND === "true") {
              const send_sms = await sendOrderSMS(payload?.orderId);
            }
          } catch (error) {
            return service_error("Something went wrong when sending notification!");
          }
        });

      } else {
        if (payload?.paymentStatus === "failed") {
          const getStatus = await prisma.orderState.findFirst({
            where: {
              title: "payment failed"
            }
          })
          await prisma.order_status.update({
            where: {
              order_id: payload?.orderId,
            },
            data: {
              order_status: {
                connect: {
                  id: getStatus.id,
                },
              },
            },
          });

          // refund wallet amount if choose payment using wallet
          let useWallet = await prisma.orderWallet.count({
            where: {
              order_id: payload?.orderId,
            },
          });

          if (useWallet) {
            let deduct = await prisma.orderWallet.findFirst({
              where: {
                order_id: payload?.orderId,
              },
              select: {
                amount: true,
              },
            });
            let deductAmount = deduct?.amount;
            const res = await prisma.walletTransaction.create({
              data: {
                order_id: null,
                payment_id: "",
                amount: deductAmount,
                user_id: payload?.userId,
                created_at: now,
                transaction_type: "CREDIT",
                remarks: `Refunded (#${payload?.orderId})`,
                platform_order_id: `${payload?.orderId}`,
                platform: `store`,
              },
            });

            if (res?.id) {
              const walletCheck = await prisma.wallet.count({
                where: {
                  user_id: payload?.userId,
                },
              });

              if (walletCheck) {
                const getWalletData = await prisma.wallet.findFirst({
                  where: {
                    user_id: payload?.userId,
                  },
                  select: {
                    id: true,
                    total_amount: true,
                  },
                });

                let totalAmount = getWalletData!.total_amount + res?.amount;

                const updateAmount = await prisma.wallet.updateMany({
                  where: {
                    user_id: payload?.userId,
                  },
                  data: {
                    total_amount: totalAmount,
                  },
                });

                const updateCurrentAmount =
                  await prisma.walletTransaction.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      current_amount: totalAmount,
                    },
                  });
              } else {
                const addAmount = await prisma.wallet.create({
                  data: {
                    user_id: payload?.userId,
                    total_amount: res?.amount,
                  },
                });
              }
            }
          }

          await prisma.order_notes.create({
            data: {
              order_id: payload?.orderId,
              user_id: payload?.userId,
              note: `Payment to be made upon delivery. Order status changed from Pending payment to Payment failed.`,
              created_at: new Date(),
            },
          });
        } else if (payload?.paymentStatus === "cancelled") {
          const getStatus = await prisma.orderState.findFirst({
            where: {
              title: "payment failed"
            }
          })
          await prisma.order_status.update({
            where: {
              order_id: payload?.orderId,
            },
            data: {
              order_status: {
                connect: {
                  id: getStatus.id,
                },
              },
            },
          });

          // refund wallet amount if choose payment using wallet
          let useWallet = await prisma.orderWallet.count({
            where: {
              order_id: payload?.orderId,
            },
          });

          if (useWallet) {
            let deduct = await prisma.orderWallet.findFirst({
              where: {
                order_id: payload?.orderId,
              },
              select: {
                amount: true,
              },
            });
            let deductAmount = deduct?.amount;
            const res = await prisma.walletTransaction.create({
              data: {
                order_id: null,
                payment_id: "",
                amount: deductAmount,
                user_id: payload?.userId,
                created_at: now,
                transaction_type: "CREDIT",
                remarks: `Refunded (#${payload?.orderId})`,
                platform_order_id: `${payload?.orderId}`,
                platform: `store`,
              },
            });

            if (res?.id) {
              const walletCheck = await prisma.wallet.count({
                where: {
                  user_id: payload?.userId,
                },
              });

              if (walletCheck) {
                const getWalletData = await prisma.wallet.findFirst({
                  where: {
                    user_id: payload?.userId,
                  },
                  select: {
                    id: true,
                    total_amount: true,
                  },
                });

                let totalAmount = getWalletData!.total_amount + res?.amount;

                const updateAmount = await prisma.wallet.updateMany({
                  where: {
                    user_id: payload?.userId,
                  },
                  data: {
                    total_amount: totalAmount,
                  },
                });

                const updateCurrentAmount =
                  await prisma.walletTransaction.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      current_amount: totalAmount,
                    },
                  });
              } else {
                const addAmount = await prisma.wallet.create({
                  data: {
                    user_id: payload?.userId,
                    total_amount: res?.amount,
                  },
                });
              }
            }
          }

          await prisma.order_notes.create({
            data: {
              order_id: payload?.orderId,
              user_id: payload?.userId,
              note: `Payment to be made upon delivery. Order status changed from Pending payment to Payment failed.`,
              created_at: new Date(),
            },
          });
        } else if (payload?.paymentStatus === "timeout") {
          const getStatus = await prisma.orderState.findFirst({
            where: {
              title: "payment failed"
            }
          })
          await prisma.order_status.update({
            where: {
              order_id: payload?.orderId,
            },
            data: {
              order_status: {
                connect: {
                  id: getStatus.id,
                },
              },
            },
          });

          // refund wallet amount if choose payment using wallet
          let useWallet = await prisma.orderWallet.count({
            where: {
              order_id: payload?.orderId,
            },
          });

          if (useWallet) {
            let deduct = await prisma.orderWallet.findFirst({
              where: {
                order_id: payload?.orderId,
              },
              select: {
                amount: true,
              },
            });
            let deductAmount = deduct?.amount;
            const res = await prisma.walletTransaction.create({
              data: {
                order_id: null,
                payment_id: "",
                amount: deductAmount,
                user_id: payload?.userId,
                created_at: now,
                transaction_type: "CREDIT",
                remarks: `Refunded (#${payload?.orderId})`,
                platform_order_id: `${payload?.orderId}`,
                platform: `store`,
              },
            });

            if (res?.id) {
              const walletCheck = await prisma.wallet.count({
                where: {
                  user_id: payload?.userId,
                },
              });

              if (walletCheck) {
                const getWalletData = await prisma.wallet.findFirst({
                  where: {
                    user_id: payload?.userId,
                  },
                  select: {
                    id: true,
                    total_amount: true,
                  },
                });

                let totalAmount = getWalletData!.total_amount + res?.amount;

                const updateAmount = await prisma.wallet.updateMany({
                  where: {
                    user_id: payload?.userId,
                  },
                  data: {
                    total_amount: totalAmount,
                  },
                });

                const updateCurrentAmount =
                  await prisma.walletTransaction.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      current_amount: totalAmount,
                    },
                  });
              } else {
                const addAmount = await prisma.wallet.create({
                  data: {
                    user_id: payload?.userId,
                    total_amount: res?.amount,
                  },
                });
              }
            }
          }

          await prisma.order_notes.create({
            data: {
              order_id: payload?.orderId,
              user_id: payload?.userId,
              note: `Payment to be made upon delivery. Order status changed from Pending payment to Timeout.`,
              created_at: new Date(),
            },
          });
        } else {
        }

        const prisma1 = prisma.$extends({
          result: {
            cartItemHolding: {
              items: {
                needs: { items: true },
                compute(src) {
                  return JSON.parse(src?.items);
                },
              },
            },
          },
        });

        const cartItems = await prisma1.cartItemHolding.findFirst({
          where: {
            user_id: payload?.userId,
          },
          select: {
            items: true,
          },
        });

        cartItems?.items.map(async (item: any) => {
          const itm = JSON.parse(item);

          const itemData = await prisma.product.findFirst({
            where: {
              id: +itm?.product_id,
            },
            select: {
              id: true,
              manage_stock: true,
              stock_quantity: true,
            },
          });

          if (itemData && itemData?.manage_stock) {
            await prisma.product.update({
              where: {
                id: itemData?.id,
              },
              data: {
                stock_quantity: itemData?.stock_quantity! + +itm.quantity,
              },
            });
          }
          // console.log('pp.: ', JSON.parse(item))
        });

        // await prisma.cartItemHolding.delete({
        //   where: {
        //     user_id: payload?.userId,
        //   },
        // });
      }

      const getWalletData = await prisma.orderWallet.findFirst({
        where: {
          order_id: payload?.orderId,
        },
        select: {
          id: true,
          amount: true,
        },
      });

      let walletAmount =
        getWalletData && getWalletData?.id ? getWalletData?.amount : 0;

      return service_success({
        payment_method: paymentMethod,
        total: orderAmount, // || Number((orderAmount + walletAmount).toFixed(2)),
        date: formattedDate,
        estimatedDeliveryDate: estimatedDeliveryDate,
        bikerDelivery,
        order_number: payload?.orderId,
        order_id: payload?.orderId,
        paymentStatus: payload?.paymentStatus,
        deduct_from_wllet: walletAmount,
        shipping_total: +shipping_total,
        finalToken,
        shipping_address: shipping_Address,
        billing_address: billing_Address,

        // order_items: payload?.resItems
      });
    } catch (error) {
      console.log('errrrrrrrrrrrrrrrrrrrrrrrr: ', error);
      return service_error(error);
    }
  }

  async addBatchService(
    order_id: number,
    product_id: number,
    variation_id: number | null,
    batch: string
  ) {
    try {
      const batchArray = batch.split(",").map((b) => b.trim());
      const orderItemIds = await prisma.order_item.findMany({
        where: { order_id: order_id },
        select: { order_item_id: true },
      });

      const itemIds = orderItemIds.map((item) => item.order_item_id);

      const updatePromises = itemIds.map(async (id) => {
        const productData = await prisma.order_product_lookup.findFirst({
          where: {
            order_item_id: id,
            product_id: product_id,
            variation_id: variation_id,
          },
          select: {
            id: true,
            p_qty: true,
          },
        });

        if (productData) {
          const { id: productLookupId, p_qty } = productData;
          const selectedBatches = batchArray.slice(0, p_qty).join(", ");

          const updatedData = await prisma.order_product_lookup.update({
            where: { id: productLookupId },
            data: { batch: selectedBatches },
          });
          return updatedData;
        } else {
          return null;
        }
      });

      const updateResults = await Promise.all(updatePromises);
      const filteredResults = updateResults.filter((result) => result !== null);

      return service_success(filteredResults);
    } catch (error) {
      console.error("Error updating batch: ", error);
      return service_error(error);
    }
  }

  async addSiteCodeService(orderId: number, locationId: number) {
    try {
      const orderStatus = await prisma.order_status.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          id: true,
        },
      });
      const update = await prisma.order_status.update({
        where: {
          id: orderStatus?.id,
        },
        data: {
          store_location_id: locationId,
        },
      });
      return service_success(update);
    } catch (error) {
      return service_error(error);
    }
  }
  async currenctInvoiceService() {
    try {
      const lastInvoice = await prisma.invoiceTracker.findFirst({
        orderBy: { id: "desc" },
      });
      return service_success(lastInvoice);
    } catch (error) {
      return service_error(error);
    }
  }
  async updateCurrenctInvoiceService(id: bigint, code: string) {
    try {
      const lastInvoice = await prisma.invoiceTracker.findFirst({
        where: {
          id: id,
        },
      });
      if (lastInvoice) {
        const update = await prisma.invoiceTracker.update({
          where: {
            id: id,
          },
          data: {
            invoice_no: code,
          },
        });
        return service_success(update);
      }
      // else {
      //   const create = await prisma.invoiceTracker.create({
      //     data: {
      //       FY: "24-25",
      //       invoice_no: code
      //     }
      //   });
      //   return service_success(create);
      // }
    } catch (error) {
      return service_error(error);
    }
  }

  async addGSTCodeService() {
    try {
      const gstData = [
        { gst_code: "01", state_code: "JK", state_name: "Jammu & Kashmir" },
        { gst_code: "02", state_code: "HP", state_name: "Himachal Pradesh" },
        { gst_code: "03", state_code: "PB", state_name: "Punjab" },
        { gst_code: "04", state_code: "CH", state_name: "Chandigarh" },
        { gst_code: "05", state_code: "UK", state_name: "Uttarakhand" },
        { gst_code: "06", state_code: "HR", state_name: "Haryana" },
        { gst_code: "07", state_code: "DL", state_name: "Delhi" },
        { gst_code: "08", state_code: "RJ", state_name: "Rajasthan" },
        { gst_code: "09", state_code: "UP", state_name: "Uttar Pradesh" },
        { gst_code: "10", state_code: "BR", state_name: "Bihar" },
        { gst_code: "11", state_code: "SK", state_name: "Sikkim" },
        { gst_code: "12", state_code: "AR", state_name: "Arunachal Pradesh" },
        { gst_code: "13", state_code: "NL", state_name: "Nagaland" },
        { gst_code: "14", state_code: "MN", state_name: "Manipur" },
        { gst_code: "15", state_code: "MZ", state_name: "Mizoram" },
        { gst_code: "16", state_code: "TR", state_name: "Tripura" },
        { gst_code: "17", state_code: "ML", state_name: "Meghalaya" },
        { gst_code: "18", state_code: "AS", state_name: "Assam" },
        { gst_code: "19", state_code: "WB", state_name: "West Bengal" },
        { gst_code: "20", state_code: "JH", state_name: "Jharkhand" },
        { gst_code: "21", state_code: "OR", state_name: "Odisha" },
        { gst_code: "22", state_code: "CT", state_name: "Chhattisgarh" },
        { gst_code: "23", state_code: "MP", state_name: "Madhya Pradesh" },
        { gst_code: "24", state_code: "GJ", state_name: "Gujarat" },
        { gst_code: "25", state_code: "DD", state_name: "Daman & Diu" },
        {
          gst_code: "26",
          state_code: "DN",
          state_name: "Dadra & Nagar Haveli",
        },
        { gst_code: "27", state_code: "MH", state_name: "Maharashtra" },
        { gst_code: "28", state_code: "AP", state_name: "Andhra Pradesh" },
        { gst_code: "29", state_code: "KA", state_name: "Karnataka" },
        { gst_code: "30", state_code: "GA", state_name: "Goa" },
        { gst_code: "31", state_code: "LD", state_name: "Lakshadweep" },
        { gst_code: "32", state_code: "KL", state_name: "Kerala" },
        { gst_code: "33", state_code: "TN", state_name: "Tamil Nadu" },
        { gst_code: "34", state_code: "PY", state_name: "Puducherry" },
        {
          gst_code: "35",
          state_code: "AN",
          state_name: "Andaman & Nicobar Islands",
        },
        { gst_code: "36", state_code: "TS", state_name: "Telangana" },
        {
          gst_code: "37",
          state_code: "AP",
          state_name: "Andhra Pradesh (New)",
        },
      ];
      for (const gst of gstData) {
        await prisma.gSTstateCode.create({
          data: {
            gst_code: gst.gst_code,
            state_name: gst.state_name,
            state_code: gst.state_code,
          },
        });
      }
      return service_success("res");
    } catch (error) {
      return service_error(error);
    }
  }

  async adhocInvoiceService(orderId: number) {
    try {
      const date = new Date();
      let formattedDate = date.toISOString();

      const productData = await prisma.order_item.findMany({
        where: {
          order_id: orderId,
        },
        select: {
          order_product_lookup: {
            select: {
              order_item: {
                select: {
                  order_item_id: true,
                },
              },
              variation_id: true,
              p_qty: true,
              p_net_revenue: true,
              p_gross_revenue: true,
              promotional_discount_amount: true,
              promotional_discount_applicable_qty: true,
              shipping_amount: true,
              batch: true,
              product: {
                select: {
                  // pink_id,
                  id: true,
                  name: true,
                  sku: true,
                  itemCode: true,
                  price: true,
                  regular_price: true,
                  sale_price: true,
                  hsn: {
                    select: {
                      hsn_no: true,
                      gst_percentage: true,
                    },
                  },
                },
              },
              variation: {
                select: {
                  // pink_id,
                  id: true,
                  sku: true,
                  itemCode: true,
                  price: true,
                  regular_price: true,
                  sale_price: true,
                },
              },
            },
          },
        },
      });

      const orderData = await prisma.order.findFirst({
        where: {
          id: orderId,
        },
        select: {
          order_status: {
            select: {
              total_sales: true,
              net_total: true,
              shipping_total: true,
              num_items_slod: true,
              payment_method: true,
              coupon_id: true,
              billing: true,
              shipping: true,
            },
          },
        },
      });

      const orderWalletData = await prisma.orderWallet.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          amount: true,
        },
      });

      let net_total = orderData?.order_status?.net_total
        ? parseFloat(orderData?.order_status?.net_total).toFixed(2)
        : 0.0;

      const couponId = orderData?.order_status?.coupon_id;
      let couponData = null;
      if (couponId !== null && couponId !== undefined) {
        couponData = await prisma.couponMetaData.findUnique({
          where: {
            coupon_id: couponId,
          },
          select: {
            general: {
              select: {
                type: true,
                amount: true,
              },
            },
            coupon: {
              select: {
                code: true,
              },
            },
          },
        });
      }
      const couponType = couponData?.general?.type;
      let couponCode = couponData?.coupon?.code || "";
      let couponAmount: number = 0;
      let couponDiscountAmount = 0;
      if (couponType == "parsentage") {
        couponAmount = parseFloat(couponData?.general?.amount || "")
          ? +(couponData?.general?.amount || "")
          : 0;
        console.log("couponAmount+++++++++++", couponAmount);

        couponDiscountAmount = (+net_total * couponAmount) / 100;
      } else if (couponType == "fixed") {
        couponAmount = parseFloat(couponData?.general?.amount || "")
          ? +(couponData?.general?.amount || "")
          : 0;
        couponDiscountAmount = couponAmount;
      }
      // console.log("couponDiscountAmount+-+-+-+-+-+-+-+-+-+-+-+-+-->", couponDiscountAmount);

      let total_sales = orderData?.order_status?.total_sales
        ? parseFloat(orderData?.order_status?.total_sales).toFixed(2)
        : 0.0; // Number(net_total) + Number(shipping_amount) + couponDiscountAmount;

      let paidBywallet = orderWalletData?.amount
        ? orderWalletData?.amount
        : 0.0;

      const paymentMethod = orderData?.order_status?.payment_method.toLowerCase();

      let amountPaid = 0;
      let codAmount = 0;
      let tenderDetails = [];

      if (paymentMethod === "razorpay") {
        amountPaid = parseFloat((+total_sales).toFixed(2));
        tenderDetails.push({
          tenderId: 61,
          amount: amountPaid,
          remarks: "razorpay",
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
      } else if (paymentMethod === "wallet") {
        amountPaid = parseFloat((+total_sales).toFixed(2));
        tenderDetails.push({
          tenderId: 1,
          amount: amountPaid,
          remarks: "wallet",
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
      } else if (paymentMethod === "wallet + razorpay") {
        amountPaid = parseFloat((+total_sales - +paidBywallet).toFixed(2));
        tenderDetails.push({
          tenderId: 1,
          amount: paidBywallet,
          remarks: "wallet",
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
        tenderDetails.push({
          tenderId: 61,
          amount: amountPaid,
          remarks: "razorpay",
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
      } else if (paymentMethod === "wallet + cod") {
        codAmount = parseFloat((+total_sales - +paidBywallet).toFixed(2));
        tenderDetails.push({
          tenderId: 1,
          amount: paidBywallet,
          remarks: "wallet",
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
        tenderDetails.push({
          tenderId: 81,
          amount: codAmount,
          remarks: "cod",
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
      } else if (paymentMethod === "cod") {
        codAmount = parseFloat((+total_sales).toFixed(2));
        tenderDetails.push({
          tenderId: 81,
          amount: codAmount,
          remarks: "cod",
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
      }

      let sold_items = orderData?.order_status?.num_items_slod
        ? orderData?.order_status?.num_items_slod
        : 1;
      // const hasPromotionalDiscount = orderData?.order_status?.promotional_discount_amount > 0;

      const orderItems = productData.flatMap((orderItem) =>
        Array.isArray(orderItem.order_product_lookup)
          ? orderItem.order_product_lookup
          : [orderItem.order_product_lookup]
      );
      console.log("orderItems v2 +++++++++++++++++++", orderItems);
      const totalItemCount = orderItems.reduce(
        (sum, item) => sum + (item.p_qty || 0),
        0
      );

      let invoiceCounter = 100001;
      let totalItemsProcessed = 0;

      const itemDetails = productData.flatMap((orderItem) => {
        const orderProducts = Array.isArray(orderItem.order_product_lookup)
          ? orderItem.order_product_lookup
          : [orderItem.order_product_lookup];

        const hasPromotionalDiscount = productData.some((orderItem) =>
          Array.isArray(orderItem.order_product_lookup)
            ? orderItem.order_product_lookup.some(
              (product) => parseFloat(product.promotional_discount_amount) > 0
            )
            : parseFloat(
              orderItem?.order_product_lookup?.promotional_discount_amount ||
              ""
            ) > 0
        );

        return orderProducts.flatMap((item) => {
          const itemQuantity = item?.p_qty || 1;

          const regular_variation_price: number = item.variation?.regular_price
            ? item.variation.regular_price
            : 0.0;
          const regular_product_price: number = item.product?.regular_price
            ? item.product.regular_price
            : 0.0;
          const regularPrice = regular_variation_price
            ? regular_variation_price
            : regular_product_price;
          const sales_variation_price: number = item.variation?.sale_price
            ? item.variation.sale_price
            : 0.0;
          const sales_product_price: number = item.product?.sale_price
            ? parseFloat(item.product.sale_price)
            : 0.0;
          const salePrice = sales_variation_price
            ? sales_variation_price
            : sales_product_price;

          const itemCode = item?.variation?.itemCode
            ? item?.variation?.itemCode
            : item?.product?.itemCode;

          const price = salePrice ? salePrice : regularPrice;
          const shippingAmount = orderData?.order_status?.shipping_total
            ? parseFloat(orderData?.order_status?.shipping_total).toFixed(2)
            : 0.0;
          const remarks = item?.product?.name;
          const hsnSacCode = item?.product?.hsn?.hsn_no || "";
          const taxRate = item?.product?.hsn?.gst_percentage || 0;
          const batchNoList = item?.batch ? item?.batch.split(", ") : [];

          const promotionalDiscountAmt = item?.promotional_discount_amount || 0;
          const promoDiscountQty =
            item?.promotional_discount_applicable_qty || 0;
          const perUnitPromoDiscount =
            promoDiscountQty > 0
              ? (promotionalDiscountAmt / promoDiscountQty).toFixed(2)
              : 0;

          let shippingCharge = (+shippingAmount / totalItemCount).toFixed(2); //- promoDiscount_qty
          let itemDetailsArray = Array.from(
            { length: itemQuantity },
            (_, index) => {
              const batchNo = item?.product?.batch_available ? batchNoList[index] : "";
              let itemDiscountAmt = +salePrice
                ? +(regularPrice - salePrice).toFixed(2)
                : 0; //salePrice ? parseFloat((regularPrice - salePrice).toFixed(2)) : 0;

              let netAmount = +regularPrice - itemDiscountAmt + +shippingCharge; //parseFloat(salePrice) || parseFloat(regularPrice);
              //netAmount = grossAmount - itemDiscount + codCharge + giftWrapCharge + shippingCharge + otherCharges
              if (hasPromotionalDiscount) {
                itemDiscountAmt = 0;
                netAmount = regularPrice - itemDiscountAmt + +shippingCharge;
              }
              // const itemDiscountAmt = ((netAmount * couponAmount) / 100).toFixed(2)

              // const itemDiscountNetAmt = promotionalDiscountAmt > 0 && promoDiscountQty > 0 && index >= (itemQuantity - promoDiscountQty)
              //   ? (((netAmount - promotionalDiscountAmt) * couponAmount) / 100).toFixed(2)
              //   : ((netAmount * couponAmount) / 100).toFixed(2);
              // const itemDiscountGrossAmt = promotionalDiscountAmt > 0 && promoDiscountQty > 0 && index >= (itemQuantity - promoDiscountQty)
              //   ? (((regularPrice - promotionalDiscountAmt) * couponAmount) / 100).toFixed(2)
              //   : ((regularPrice * couponAmount) / 100).toFixed(2);

              let couponDiscountAmt = 0;
              // = shippingCharge ? itemDiscountGrossAmt : itemDiscountNetAmt
              if (hasPromotionalDiscount) {
                if (
                  promotionalDiscountAmt > 0 &&
                  promoDiscountQty > 0 &&
                  index >= itemQuantity - promoDiscountQty
                ) {
                  if (shippingCharge) {
                    couponDiscountAmt = +(
                      ((regularPrice - promotionalDiscountAmt) * couponAmount) /
                      100
                    ).toFixed(2);
                  } else {
                    couponDiscountAmt = +(
                      ((netAmount - promotionalDiscountAmt) * couponAmount) /
                      100
                    ).toFixed(2);
                  }
                } else {
                  couponDiscountAmt = +(
                    (regularPrice * couponAmount) /
                    100
                  ).toFixed(2);
                }
              } else {
                if (shippingCharge) {
                  couponDiscountAmt = +((price * couponAmount) / 100).toFixed(
                    2
                  );
                } else {
                  couponDiscountAmt = +(
                    (netAmount * couponAmount) /
                    100
                  ).toFixed(2);
                }
              }
              let itemDiscount = +(itemDiscountAmt + couponDiscountAmt).toFixed(
                2
              );

              const taxAmount = parseFloat(
                ((netAmount * taxRate) / 100).toFixed(2)
              );
              const taxableAmount = (netAmount - taxAmount).toFixed(2);
              const cgstRate = taxRate / 2;
              const sgstRate = cgstRate;
              const cgstAmount = parseFloat((taxAmount / 2).toFixed(2));
              const sgstAmount = cgstAmount;

              const itemData = {
                netAmount: +netAmount,
                invoiceQuantity: 1,
                mrp: +regularPrice,
                grossAmount: +regularPrice,
                hsnSacCode: `${hsnSacCode}`,
                itemRate: +regularPrice,
                remarks: `${remarks}`,
                batchSerialNo: `${batchNo}`,
                itemCode: `${itemCode}`,
                isDamageItem: false,
                intgInvoiceDetId: `R${invoiceCounter++}`,
                itemTaxDetails: {
                  taxableAmount: +taxableAmount,
                  taxRegime: "G",
                  taxDescription: "GST",
                  cessAmount: 0,
                  cessRate: 0,
                  taxRate: taxRate,
                  taxAmount: taxAmount,
                  isSecondarySupply: false,
                  sgstRate: sgstRate,
                  cgstRate: cgstRate,
                  igstRate: 0,
                  sgstAmount: sgstAmount,
                  cgstAmount: cgstAmount,
                  igstAmount: 0,
                },
                primarySupplyItemCode: null,
                applicableCharges: {
                  otherCharges: 0,
                  giftWrapCharge: 0,
                  codCharge: +codAmount,
                  itemDiscount: +itemDiscount,
                  shippingCharge: +shippingCharge,
                },
                discountBreakUp: {
                  promoAmt: 0,
                  itemDiscountAmt: +itemDiscountAmt,
                  memoDiscountAmt: 0,
                  loyaltyDiscountAmt: +couponDiscountAmt,
                },
                couponDetails: {
                  couponCode: `${couponCode}`,
                  couponOfferCode: 0,
                },
              };
              return itemData;
            }
          );

          totalItemsProcessed += itemQuantity;
          if (promotionalDiscountAmt > 0 && promoDiscountQty > 0) {
            for (
              let i = itemDetailsArray.length - promoDiscountQty;
              i < itemDetailsArray.length;
              i++
            ) {
              itemDetailsArray[i].discountBreakUp.promoAmt =
                +perUnitPromoDiscount;
            }
          }
          return itemDetailsArray;
        });
      });

      console.log("itemDetails v2 +++++++++++++++++++", itemDetails);

      const billing_address = orderData?.order_status?.billing
        ? JSON.parse(orderData.order_status?.billing)
        : {};

      const yearLastTwoDigits = date.getFullYear().toString().slice(-2);

      let channelInvoiceNo = `${orderId}${yearLastTwoDigits}`;

      function generateRandomCode(): string {
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const randomLetters = Array(2)
          .fill("")
          .map(() => letters.charAt(Math.floor(Math.random() * letters.length)))
          .join("");

        const randomNumbers = Math.floor(1000 + Math.random() * 9000);

        return `${randomLetters}${randomNumbers}`;
      }
      let referenceNo = generateRandomCode();

      try {
        const apiPayload: any = {
          tradeGroup: "Inter State",
          referenceNo: referenceNo,
          eInvoiceAppl: false,
          parentIntgInvoiceNo: "",
          parentIntgInvoiceId: null,
          valueDetails: {
            invoicePayableAmount: +total_sales,
            invoiceValue: +total_sales,
            codAmount: +codAmount,
            invoiceRoundOff: "0",
          },
          channelType: "ETL",
          transactionSiteCode: "1",
          channelInvoiceDate: `${formattedDate}`,
          intgInvoiceId: `${orderId}`, // UNIQUE
          ecomChannelCode: "PP01",
          deliveryDetails: {
            billToShipToSame: true,
            itemDetails, // item details
            billingCustomerDetail: {
              firstName: billing_address?.first_name || "",
              lastName: billing_address?.last_name || "",
              gstIdentificationNumber: null,
              gstStateCode: "09",
              middleName: "",
              addressDetails: {
                country: billing_address?.country || "",
                city: billing_address?.city || "",
                postalCode: billing_address?.postcode || "",
                addressLine1: billing_address?.address_1 || "",
                addressLine2: billing_address?.address_2 || "",
                state: billing_address?.state || "",
              },
              isdCode: "91",
              email: billing_address?.email || "",
            },
          },
          invoiceType: "NEW",
          channelInvoiceNo: channelInvoiceNo, // UNIQUE
          eInvoiceDetails: null,
          udfDetails: {
            udfString01: "",
            intgRef1: referenceNo,
          },
          remarks: "PinkPaws Store",
          salesStockPointId: null,
          tenderDetails,
        };

        await prisma.order_status.update({
          where: {
            order_id: orderId,
          },
          data: {
            genesys_request: JSON.stringify(apiPayload),
            // genesys_responce: JSON.stringify(apiResponse?.data)
          },
        });

        try {
          const apiHeaders = {
            "Content-Type": "application/json",
            "Ginesys-Subscription-Key": `${process.env.GENESYS_SUBSCRIPTION_KEY}`,
          };

          const apiResponse = await axios.post(
            "http://gslemrapimprod.azure-api.net/P001/v1/createonlineinvoice",
            apiPayload,
            { headers: apiHeaders }
          );

          if (apiResponse?.data?.status === 0) {
            await prisma.order_status.update({
              where: {
                order_id: orderId,
              },
              data: {
                // genesys_request: JSON.stringify(apiPayload),
                genesys_responce: JSON.stringify(apiResponse?.data),
              },
            });
            console.log(
              "apiResponse?.data <--[:+:]-[:+:]-[:+:]-[:+:]-[:+:]-->",
              apiResponse?.data
            );
          }
        } catch (error) {
          return service_error(error);
        }

        console.log(
          "apiPayload<--[:+:]-[:+:]-[:+:]-[:+:]-[:+:]-->",
          apiPayload
        );
        return service_success("Successfull v2 ...");
      } catch (error) {
        return service_error(error);
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async adhocInvoiceServicev3(orderId: number, invoiceType: string) {
    try {
      const date = new Date();
      let formattedDate = date.toISOString();

      const productData = await prisma.order_item.findMany({
        where: {
          order_id: orderId,
        },
        select: {
          order_product_lookup: {
            select: {
              order_item: {
                select: {
                  order_item_id: true,
                },
              },
              variation_id: true,
              p_qty: true,
              p_net_revenue: true,
              p_gross_revenue: true,
              promotional_discount_amount: true,
              promotional_discount_applicable_qty: true,
              shipping_amount: true,
              batch: true,
              product: {
                select: {
                  // pink_id,
                  id: true,
                  name: true,
                  sku: true,
                  itemCode: true,
                  price: true,
                  regular_price: true,
                  sale_price: true,
                  batch_available: true,
                  hsn: {
                    select: {
                      hsn_no: true,
                      gst_percentage: true,
                    },
                  },
                },
              },
              variation: {
                select: {
                  // pink_id,
                  id: true,
                  sku: true,
                  itemCode: true,
                  price: true,
                  regular_price: true,
                  sale_price: true,
                },
              },
            },
          },
        },
      });

      if (productData && productData?.length > 0) {
        for (let i = 0; i < productData.length; i++) {
          if (
            productData[i] &&
            productData[i]?.order_product_lookup?.product &&
            productData[i]?.order_product_lookup?.product?.hsn
          ) {
            if (
              productData[i].order_product_lookup?.product?.hsn?.hsn_no ==
              null ||
              productData[i].order_product_lookup?.product?.hsn?.hsn_no ==
              undefined
            ) {
              return service_error("Every product's hsn no is mandatory!");
            }
          }
        }
      } else {
        return service_error("Something went to be wrong!");
      }

      const orderData = await prisma.order.findFirst({
        where: {
          id: orderId,
        },
        select: {
          order_status: {
            select: {
              total_sales: true,
              net_total: true,
              shipping_total: true,
              num_items_slod: true,
              payment_method: true,
              order_status: {
                select: {
                  id: true,
                  title: true,
                },
              },
              coupon_id: true,
              billing: true,
              store_location: {
                select: {
                  site_code: true,
                  state: true,
                },
              },
              shipping: true,
            },
          },
          user: {
            select: {
              id: true,
            }
          },
          order_notes: {
            select: {
              note: true,
            },
          },
        },
      });
      const user_id = orderData?.user?.id
      ///////////////////////
      let awb: any = null;
      const orderNote = await prisma.order_notes.findMany({
        where: {
          order_id: orderId,
        },
      });

      if (orderNote.length) {
        for (let on = 0; on < orderNote.length; on++) {
          let awbRes: any = getAwbNumber(orderNote[on].note);
          if (awbRes) {
            awb = awbRes;
          }
        }
      }
      ///////////////////////
      const WPconfiguaration = await prisma.adminSetting.findFirst({
        where: {
          setting_id: "_GENESYSINVOICE",
        },
        select: {
          metadata: true,
        },
      });
      const metaData = WPconfiguaration?.metadata;
      let cod_transportedId = "";
      let online_transportedId = "";
      let walletTenderId = "";
      let codTenderId = "";
      let razorpayTenderId = "";
      if (metaData) {
        const parsedMetadata = JSON.parse(metaData);
        cod_transportedId = parsedMetadata?.cod_transporterId;
        online_transportedId = parsedMetadata?.online_transporterId;

        razorpayTenderId = parsedMetadata?.razorpayTenderId;
        codTenderId = parsedMetadata?.codTenderId;
        walletTenderId = parsedMetadata?.walletTenderId;
      }
      ///////////////////////
      const transactionSiteCode =
        orderData?.order_status?.store_location?.site_code;
      const store_state = orderData?.order_status?.store_location?.state
        ? orderData?.order_status?.store_location?.state
        : "";
      // console.log("store_state-------->>>>>>>>", store_state);

      const orderWalletData = await prisma.orderWallet.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          amount: true,
        },
      });

      let net_total = orderData?.order_status?.net_total
        ? parseFloat(orderData?.order_status?.net_total).toFixed(2)
        : 0.0;

      const couponId = orderData?.order_status?.coupon_id;
      let couponData = null;
      if (couponId !== null && couponId !== undefined) {
        // couponData = await prisma.couponMetaData.findUnique({
        //   where: {
        //     coupon_id: couponId,
        //   },
        //   select: {
        //     general: {
        //       select: {
        //         type: true,
        //         amount: true,
        //       },
        //     },
        //     coupon: {
        //       select: {
        //         code: true,
        //       },
        //     },
        //   },
        // });

        couponData = await prisma.newCoupon.findUnique({
          where: {
            id: couponId
          },
          select: {
            amount: true,
            type: true,
            code: true
          }
        })
      }
      const couponType = couponData?.type;
      // const couponType = couponData?.general?.type;
      let couponCode = couponData?.code || "";
      // let couponCode = couponData?.coupon?.code || "";
      let couponAmount: number = 0;
      let couponDiscountAmount = 0;
      if (couponType == "parsentage") {
        couponAmount = parseFloat(couponData?.amount || "")
          ? +(couponData?.amount || "")
          : 0;
        // console.log("couponAmount+++++++++++", couponAmount);

        couponDiscountAmount = (+net_total * couponAmount) / 100;
      } else if (couponType == "fixed") {
        couponAmount = parseFloat(couponData?.amount || "")
          ? +(couponData?.amount || "")
          : 0;
        couponDiscountAmount = couponAmount;
      }
      // console.log("couponDiscountAmount+-+-+-+-+-+-+-+-+-+-+-+-+-->", couponDiscountAmount);

      let total_sales = orderData?.order_status?.total_sales
        ? parseFloat(orderData?.order_status?.total_sales).toFixed(2)
        : 0.0; // Number(net_total) + Number(shipping_amount) + couponDiscountAmount;

      let paidBywallet = orderWalletData?.amount
        ? +orderWalletData?.amount.toFixed(2)
        : 0.0;

      const giftcardWalletData = await prisma.giftcardTransaction.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          amount: true,
        },
      });

      let paidBygiftcard = giftcardWalletData?.amount
        ? +giftcardWalletData?.amount.toFixed(2)
        : 0.0;


      const paymentMethod = orderData?.order_status?.payment_method.toLowerCase()

      let amountPaid = 0;
      let codAmount = 0;
      let tenderDetails = [];
      let transporterId = 0;
      ////////////////////////////
      // if (invoiceType === "NEW") {
      const addTenderDetail = (tenderId: number, amount: number, remarks: string) => {
        if (amount === 0) return;
        tenderDetails.push({
          tenderId,
          amount,
          remarks,
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
      };

      switch (paymentMethod.toLowerCase()) {
        case "razorpay":
          transporterId = +online_transportedId;
          amountPaid = parseFloat((+total_sales).toFixed(2));
          addTenderDetail(+razorpayTenderId, amountPaid, "razorpay");
          break;

        case "wallet":
        case "giftcard + wallet":
          transporterId = +online_transportedId;
          amountPaid = parseFloat((+total_sales).toFixed(2));

          addTenderDetail(+walletTenderId, ((+paidBywallet) + (+paidBygiftcard)), "wallet");
          break;

        case "wallet + razorpay":
        case "giftcard + razorpay":
        case "giftcard + wallet + razorpay":
          transporterId = +online_transportedId;
          amountPaid = parseFloat((+total_sales).toFixed(2));
          addTenderDetail(+razorpayTenderId, amountPaid, "razorpay");
          addTenderDetail(+walletTenderId, ((+paidBywallet) + (+paidBygiftcard)), "wallet");
          break;

        case "wallet + cod":
        case "giftcard + cod":
        case "giftcard + wallet + cod":
          transporterId = +cod_transportedId;
          codAmount = parseFloat((+total_sales).toFixed(2));
          addTenderDetail(+codTenderId, codAmount, "cod");
          addTenderDetail(+walletTenderId, ((+paidBywallet) + (+paidBygiftcard)), "wallet");
          break;

        case "cod":
          transporterId = +cod_transportedId;
          codAmount = parseFloat((+total_sales).toFixed(2));
          addTenderDetail(+codTenderId, codAmount, "cod");
          // addTenderDetail(+codTenderId, 0, "cod");
          break;
      }
      // }
      ///////////////////////////

      let sold_items = orderData?.order_status?.num_items_slod
        ? orderData?.order_status?.num_items_slod
        : 1;
      // const hasPromotionalDiscount = orderData?.order_status?.promotional_discount_amount > 0;

      const orderItems = productData.flatMap((orderItem) =>
        Array.isArray(orderItem.order_product_lookup)
          ? orderItem.order_product_lookup
          : [orderItem.order_product_lookup]
      );
      const totalItemCount = orderItems.reduce(
        (sum, item) => sum + (item.p_qty || 0),
        0
      );

      let invoiceCounter = 100001;
      let totalItemsProcessed = 0;
      let netTotal = 0;
      const itemDetails = productData.flatMap((orderItem) => {
        const orderProducts = Array.isArray(orderItem.order_product_lookup)
          ? orderItem.order_product_lookup
          : [orderItem.order_product_lookup];

        const hasPromotionalDiscount = productData.some((orderItem) =>
          Array.isArray(orderItem.order_product_lookup)
            ? orderItem.order_product_lookup.some(
              (product) => parseFloat(product.promotional_discount_amount) > 0
            )
            : parseFloat(
              orderItem?.order_product_lookup?.promotional_discount_amount ||
              ""
            ) > 0
        );

        return orderProducts.flatMap((item) => {
          const itemQuantity = item?.p_qty || 1;

          const p_net_revenue = item?.p_net_revenue
          const p_gross_revenue = item?.p_gross_revenue

          const variation_regular_price: number = item.variation?.regular_price
            ? item.variation.regular_price
            : 0.0;
          const product_regular_price: number = item.product?.regular_price
            ? item.product.regular_price
            : 0.0;
          // const regularPrice = variation_regular_price
          //   ? variation_regular_price
          //   : product_regular_price;

          const regularPrice = p_gross_revenue

          const variation_sales_price: number = item.variation?.sale_price
            ? item.variation.sale_price
            : item?.variation?.regular_price;

          const product_sales_price: number = item.product?.sale_price
            ? parseFloat(item.product.sale_price)
            : item?.product?.regular_price;

          // const salePrice = variation_sales_price
          //   ? variation_sales_price
          //   : product_sales_price;

          const salePrice = p_net_revenue

          const itemCode = item?.variation?.itemCode || item?.product?.itemCode;
          const price = salePrice || regularPrice;
          const shippingAmount = orderData?.order_status?.shipping_total
            ? parseFloat(orderData?.order_status?.shipping_total).toFixed(2)
            : 0.0;
          const remarks = item?.product?.name;
          const hsnSacCode = item?.product?.hsn?.hsn_no || "";
          const taxRate = item?.product?.hsn?.gst_percentage || 0;
          const batchNoList = item?.batch ? item?.batch.split(", ") : [];

          const promotionalDiscountAmt = item?.promotional_discount_amount || 0;
          const promoDiscountQty =
            item?.promotional_discount_applicable_qty || 0;
          const perUnitPromoDiscount =
            promoDiscountQty > 0
              ? (promotionalDiscountAmt / promoDiscountQty).toFixed(2)
              : 0;

          let shippingCharge = +(+shippingAmount / totalItemCount).toFixed(2);
          let itemDetailsArray = Array.from(
            { length: itemQuantity },
            (_, index) => {
              const batchNo = item?.product?.batch_available ? batchNoList[index] : "";
              let itemDiscountAmt = salePrice != 0
                ? +Math.abs((+regularPrice) - (+salePrice)).toFixed(2)
                : 0;
              // let itemDiscountAmt = salePrice != 0
              //   ? +(+(regularPrice) - +(salePrice)).toFixed(2)
              //   : 0;
              if (hasPromotionalDiscount) {
                itemDiscountAmt = 0;
              }
              let netAmount =
                +(+regularPrice) - itemDiscountAmt + +shippingCharge;
              let net = +(+regularPrice + +shippingCharge).toFixed(2);
              // console.log("net-->>", net);

              let couponDiscountAmt = 0;
              // = shippingCharge ? itemDiscountGrossAmt : itemDiscountNetAmt
              if (hasPromotionalDiscount) {
                if (
                  promotionalDiscountAmt > 0 &&
                  promoDiscountQty > 0 &&
                  index >= itemQuantity - promoDiscountQty
                ) {
                  if (shippingCharge) {
                    couponDiscountAmt = +(
                      ((regularPrice - promotionalDiscountAmt) * couponAmount) /
                      100
                    ).toFixed(2);
                  } else {
                    couponDiscountAmt = +(
                      ((netAmount - promotionalDiscountAmt) * couponAmount) /
                      100
                    ).toFixed(2);
                  }
                } else {
                  couponDiscountAmt = +(
                    (regularPrice * couponAmount) /
                    100
                  ).toFixed(2);
                }
              } else {
                if (shippingCharge) {
                  couponDiscountAmt = +((price * couponAmount) / 100).toFixed(
                    2
                  );
                } else {
                  couponDiscountAmt = +(
                    (netAmount * couponAmount) /
                    100
                  ).toFixed(2);
                }
              }

              let itemDiscount = +(itemDiscountAmt + couponDiscountAmt).toFixed(
                2
              );

              // const taxAmount = parseFloat(((regularPrice * taxRate) / 100).toFixed(2));
              // const taxableAmount = (regularPrice - taxAmount).toFixed(2);
              const taxableAmount = +(
                (regularPrice * 100) /
                (100 + taxRate)
              ).toFixed(2);
              const taxAmount = parseFloat(
                ((taxableAmount * taxRate) / 100).toFixed(2)
              );

              const cgstRate = taxRate / 2;
              const sgstRate = cgstRate;
              const cgstAmount = parseFloat((taxAmount / 2).toFixed(2));
              const sgstAmount = cgstAmount;

              let discountBreakUp = {
                promoAmt: 0,
                itemDiscountAmt: +itemDiscountAmt,
                memoDiscountAmt: 0,
                loyaltyDiscountAmt: +couponDiscountAmt,
              };
              // let totalDiscount = Object.values(discountBreakUp).reduce((sum, val) => sum + val, 0);

              const itemData = {
                netAmount: +(+net - itemDiscount).toFixed(2),
                invoiceQuantity: 1,
                mrp: +regularPrice,
                grossAmount: +regularPrice,
                hsnSacCode: `${hsnSacCode}`,
                itemRate: +regularPrice,
                remarks: `${remarks}`,
                batchSerialNo: `${batchNo}`,
                itemCode: `${itemCode}`,
                isDamageItem: false,
                intgInvoiceDetId: `R${invoiceCounter++}`,
                itemTaxDetails: {
                  taxableAmount: +taxableAmount,
                  taxRegime: "G",
                  taxDescription: "GST",
                  cessAmount: 0,
                  cessRate: 0,
                  taxRate: taxRate,
                  taxAmount: taxAmount,
                  isSecondarySupply: false,
                  sgstRate: sgstRate,
                  cgstRate: cgstRate,
                  igstRate: 0,
                  sgstAmount: sgstAmount,
                  cgstAmount: cgstAmount,
                  igstAmount: 0,
                },
                primarySupplyItemCode: null,
                discountBreakUp: {
                  promoAmt: 0,
                  itemDiscountAmt: +itemDiscountAmt,
                  memoDiscountAmt: 0,
                  loyaltyDiscountAmt: +couponDiscountAmt,
                },
                applicableCharges: {
                  otherCharges: 0,
                  giftWrapCharge: 0,
                  codCharge: 0,
                  shippingCharge: +shippingCharge,
                  itemDiscount: +(
                    discountBreakUp.promoAmt +
                    discountBreakUp.itemDiscountAmt +
                    discountBreakUp.memoDiscountAmt +
                    discountBreakUp.loyaltyDiscountAmt
                  ).toFixed(2),
                },
                couponDetails: {
                  couponCode: `${couponCode}`,
                  couponOfferCode: 0,
                },
              };
              return itemData;
            }
          );

          totalItemsProcessed += itemQuantity;
          if (promotionalDiscountAmt > 0 && promoDiscountQty > 0) {
            for (
              let i = itemDetailsArray.length - promoDiscountQty;
              i < itemDetailsArray.length;
              i++
            ) {
              itemDetailsArray[i].discountBreakUp.promoAmt =
                +perUnitPromoDiscount;
              itemDetailsArray[i].applicableCharges.itemDiscount = +(
                +itemDetailsArray[i].applicableCharges.itemDiscount +
                +perUnitPromoDiscount
              ).toFixed(2);
              itemDetailsArray[i].netAmount = +(
                itemDetailsArray[i].netAmount - +perUnitPromoDiscount
              ).toFixed(2);
            }
          }
          return itemDetailsArray;
        });
      });
      netTotal = itemDetails.reduce(
        (sum, itemData) => +(sum + (itemData.netAmount || 0)).toFixed(2),
        0
      );
      // console.log("netTotal-->>>>>", (netTotal));
      // console.log("total_sales-->>>>>", (total_sales));
      // console.log("netTotal - total_sales-->>>>>", (netTotal - (+total_sales)).toFixed(2));
      const err = (+(netTotal - (+total_sales)).toFixed(2));
      if (err < 0) {
        tenderDetails[0].amount = +((tenderDetails[0].amount) + (err)).toFixed(2)
      }

      // console.log("itemDetails v2 +++++++++++++++++++", itemDetails);

      const billing_address = orderData?.order_status?.billing
        ? JSON.parse(orderData.order_status?.billing)
        : {};

      const gst_state_code = await prisma.gSTstateCode.findFirst({
        where: {
          state_name: {
            equals: store_state,
            mode: "insensitive",
          },
        },
        select: {
          gst_code: true,
        },
      });
      let gstStateCode = gst_state_code?.gst_code;

      // console.log("store_state +++++++++++++++++++", store_state);
      // console.log("gstStateCode +++++++++++++++++++", gstStateCode);

      let tradeGroup = "Local";
      if (
        store_state?.toLowerCase() !== billing_address?.state?.toLowerCase()
      ) {
        tradeGroup = "Inter State";
      }

      const yearLastTwoDigits = date.getFullYear().toString().slice(-2);
      const monthNumber = (date.getMonth() + 1).toString().padStart(2, "0");

      let channelInvoiceNo = `${orderId}${yearLastTwoDigits}`;
      let returnchannelInvoiceNo = `${orderId}${monthNumber}${yearLastTwoDigits}`;
      function generateRandomCode(): string {
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const randomLetters = Array(2)
          .fill("")
          .map(() => letters.charAt(Math.floor(Math.random() * letters.length)))
          .join("");

        const randomNumbers = Math.floor(1000 + Math.random() * 9000);

        return `${randomLetters}${randomNumbers}`;
      }
      let referenceNo = generateRandomCode();
      let apiPayload: any = "";
      try {
        if (invoiceType === "NEW") {
          apiPayload = {
            tradeGroup: tradeGroup,
            referenceNo: referenceNo,
            eInvoiceAppl: false,
            parentIntgInvoiceNo: "",
            parentIntgInvoiceId: null,
            valueDetails: {
              invoicePayableAmount: +netTotal.toFixed(2),
              invoiceValue: +netTotal.toFixed(2),
              codAmount: 0,
              invoiceRoundOff: 0,
            },
            channelType: "ETL",
            transactionSiteCode: transactionSiteCode,
            channelInvoiceDate: `${formattedDate}`,
            intgInvoiceId: `${orderId}`, // UNIQUE
            ecomChannelCode: "PP01",
            deliveryDetails: {
              billToShipToSame: true,
              transporterId: transporterId,
              itemDetails, // item details
              billingCustomerDetail: {
                firstName: billing_address?.first_name || "",
                lastName: billing_address?.last_name || "",
                gstIdentificationNumber: null,
                gstStateCode: gstStateCode,
                middleName: "",
                addressDetails: {
                  country: billing_address?.country || "",
                  city: billing_address?.city || "",
                  postalCode: billing_address?.postcode || "",
                  addressLine1: billing_address?.address_1 || "",
                  addressLine2: billing_address?.address_2 || "",
                  state: billing_address?.state || "",
                },
                isdCode: "91",
                email: billing_address?.email || "",
              },
            },
            invoiceType: "NEW",
            channelInvoiceNo: channelInvoiceNo, // UNIQUE
            eInvoiceDetails: null,
            udfDetails: {
              udfString01: "",
              intgRef1: referenceNo,
            },
            remarks: "PinkPaws Store",
            salesStockPointId: null,
            tenderDetails,
          };
        } else if (invoiceType === "RETURN") {
          apiPayload = {
            tradeGroup: tradeGroup,
            referenceNo: referenceNo,
            eInvoiceAppl: false,
            parentIntgInvoiceNo: channelInvoiceNo,
            parentIntgInvoiceId: "",
            valueDetails: {
              invoicePayableAmount: +netTotal.toFixed(2),
              invoiceValue: +netTotal.toFixed(2),
              codAmount: 0,
              invoiceRoundOff: 0,
            },
            channelType: "ETL",
            transactionSiteCode: transactionSiteCode,
            channelInvoiceDate: `${formattedDate}`,
            intgInvoiceId: null,
            ecomChannelCode: "PP01",
            deliveryDetails: {
              billToShipToSame: true,
              transporterId: transporterId,
              itemDetails,
              billingCustomerDetail: {
                firstName: billing_address?.first_name || "",
                lastName: billing_address?.last_name || "",
                gstIdentificationNumber: null,
                gstStateCode: gstStateCode,
                middleName: "",
                addressDetails: {
                  country: billing_address?.country || "",
                  city: billing_address?.city || "",
                  postalCode: billing_address?.postcode || "",
                  addressLine1: billing_address?.address_1 || "",
                  addressLine2: billing_address?.address_2 || "",
                  state: billing_address?.state || "",
                },
                isdCode: "91",
                email: billing_address?.email || "",
              },
            },
            invoiceType: "RETURN",
            channelInvoiceNo: returnchannelInvoiceNo, // UNIQUE
            eInvoiceDetails: null,
            udfDetails: {
              udfString01: "",
              intgRef1: referenceNo,
            },
            remarks: "PinkPaws Store",
            salesStockPointId: null,
            // tenderDetails,
          };
        }

        if (transactionSiteCode == null || transactionSiteCode == undefined) {
          console.log("transactionSiteCode should not be empty!!");
          return service_error("transactionSiteCode should not be empty!!");
        } else if (transporterId == null) {
          return service_error("transporterId should not be empty!!");
        } else if (codTenderId == null) {
          return service_error("codTenderId should not be empty!!");
        }
        else if (walletTenderId == null) {
          return service_error("walletTenderId should not be empty!!");
        }
        else if (razorpayTenderId == null) {
          return service_error("razorpayTenderId should not be empty!!");
        }
        // console.log("payload+++++>>>>>>", JSON.stringify(apiPayload));

        if (invoiceType === "NEW") {
          await prisma.order_status.update({
            where: {
              order_id: orderId,
            },
            data: {
              genesys_request: JSON.stringify(apiPayload),
            },
          });
        } else if (invoiceType === "RETURN") {
          await prisma.order_status.update({
            where: {
              order_id: orderId,
            },
            data: {
              genesys_return_request: JSON.stringify(apiPayload),
            },
          });
        }

        try {
          const apiHeaders = {
            "Content-Type": "application/json",
            "Ginesys-Subscription-Key": `${process.env.GENESYS_SUBSCRIPTION_KEY}`,
          };

          const apiResponse = await axios.post(
            `${process.env.GENESYS_API_URL}`,
            apiPayload,
            { headers: apiHeaders }
          );

          if (apiResponse?.data?.status === 0) {
            if (invoiceType === "NEW") {
              const orderStatus = await prisma.orderState.findFirst({
                where: {
                  title: "completed",
                },
              });
              await prisma.adminLog.create({
                data: {
                  note: `Order status updated from ${orderData?.order_status?.order_status?.title} to ${orderStatus?.title} by Admin. id: ${orderId},`,
                  field: "order",
                  status: "updated"
                }
              })
              await prisma.order_status.update({
                where: {
                  order_id: orderId,
                },
                data: {
                  order_status_id: orderStatus?.id,
                  genesys_responce: JSON.stringify(apiResponse?.data),
                },
              });
              await prisma.adminLog.create({
                data: {
                  note: `Genesys invoice created successfully. id: ${orderId},`,
                  field: "order_status",
                  status: "created"
                }
              })

              const getOrderStatus = await prisma.order_status.findFirst({
                where: {
                  order_id: orderId
                },
                select: {
                  discount_cb_to_wallet: true,
                }
              })
              let getWalletData: any = await this.getWallerData(Number(user_id));
              if (getWalletData?.success && getWalletData?.data) {
                if (getOrderStatus?.discount_cb_to_wallet > new Decimal(0)) {
                  const updateWallet = await prisma.wallet.updateMany({
                    where: {
                      user_id: BigInt(user_id)
                    },
                    data: {
                      total_amount: getWalletData?.data?.total_amount + (+getOrderStatus?.discount_cb_to_wallet)
                    }
                  })
                  await prisma.walletTransaction.create({
                    data: {
                      amount: +getOrderStatus?.discount_cb_to_wallet,
                      current_amount: +(getWalletData?.data?.total_amount + (+getOrderStatus?.discount_cb_to_wallet)).toFixed(2),
                      user_id: user_id,
                      created_at: new Date(),
                      transaction_type: "CREDIT",
                      remarks: `Credited cashback to wallet, (#${orderId})`,
                      platform_order_id: `${orderId}`,
                      platform: `store`,
                    },
                  });
                }
              }

              await prisma.order_notes.create({
                data: {
                  order_id: orderId,
                  note: `Order status changed from ${orderData?.order_status?.order_status?.title} to completed.`,
                  created_at: new Date(),
                },
              });

              await prisma.appReview.updateMany({
                where: {
                  user_id: user_id
                },
                data: {
                  isClosed: false
                }
              });

              {
                const existingInvoice = await prisma.invoiceTracker.findUnique({
                  where: { order_id: orderId },
                });

                function getFinancialYear(): string {
                  const now = new Date();
                  const currentYear = now.getFullYear();
                  const currentMonth = now.getMonth() + 1;

                  let startYear: number;
                  let endYear: number;

                  if (currentMonth >= 4) {
                    startYear = currentYear % 100;
                    endYear = (currentYear + 1) % 100;
                  } else {
                    startYear = (currentYear - 1) % 100;
                    endYear = currentYear % 100;
                  }
                  return `${startYear}-${endYear}`;
                }

                let invoiceNumber;
                if (!existingInvoice) {
                  const FY = getFinancialYear();

                  const lastInvoice = await prisma.invoiceTracker.findFirst({
                    where: { FY },
                    orderBy: { id: "desc" },
                  });
                  let nextNumber = 1;
                  if (lastInvoice) {
                    nextNumber = parseInt(lastInvoice.invoice_no) + 1;
                  } else {
                    nextNumber = FY === "24-25" ? 1457 : 1;
                  }

                  invoiceNumber = String(nextNumber).padStart(5, "0");

                  await prisma.invoiceTracker.create({
                    data: {
                      invoice_no: invoiceNumber,
                      FY,
                      order_id: orderId,
                    },
                  });
                } else {
                  invoiceNumber = existingInvoice.invoice_no;
                }
              }
            } else if (invoiceType === "RETURN") {
              await prisma.order_status.update({
                where: {
                  order_id: orderId,
                },
                data: {
                  genesys_return_responce: JSON.stringify(apiResponse?.data),
                },
              });

              const getOrderStatus = await prisma.order_status.findFirst({
                where: {
                  order_id: orderId
                },
                select: {
                  discount_cb_to_wallet: true,
                }
              })
              let getWalletData: any = await this.getWallerData(Number(user_id));
              if (getWalletData?.success && getWalletData?.data) {
                if (getOrderStatus?.discount_cb_to_wallet > new Decimal(0)) {
                  const updateWallet = await prisma.wallet.updateMany({
                    where: {
                      user_id: BigInt(user_id)
                    },
                    data: {
                      total_amount: getWalletData?.data?.total_amount - (+getOrderStatus?.discount_cb_to_wallet)
                    }
                  })
                  await prisma.walletTransaction.create({
                    data: {
                      amount: +getOrderStatus?.discount_cb_to_wallet,
                      current_amount: +(getWalletData?.data?.total_amount - (+getOrderStatus?.discount_cb_to_wallet)).toFixed(2),
                      user_id: user_id,
                      created_at: new Date(),
                      transaction_type: "DEBIT",
                      remarks: `Debited cashback from wallet, (#${orderId})`,
                      platform_order_id: `${orderId}`,
                      platform: `store`,
                    },
                  });
                }
              }

              await prisma.adminLog.create({
                data: {
                  note: `Genesys return invoice created successfully. id: ${orderId},`,
                  field: "order_status",
                  status: "created"
                }
              })
            }
            // console.log("apiResponse?.data <--[:+:]-[:+:]-[:+:]-[:+:]-[:+:]-->", apiResponse?.data);
            return service_success({
              status: apiResponse?.data?.status,
              message: apiResponse?.data?.message,
              success: apiResponse?.data?.success,
            });
          } else {
            return service_error("Somthing went wrong!!");
          }
        } catch (error: any) {
          if (error.response) {
            console.error("API Error Response:", error.response.data);

            return service_error({
              status: error.response.status,
              message: error.response.data?.message || "Unknown error occurred",
              errorDetails: error.response.data?.error || null,
            });
          } else if (error.request) {
            console.error("No response received:", error.request);
            return service_error("No response received from API.");
          } else {
            console.error("Request error:", error.message);
            return service_error(error.message);
          }
        }
        // console.log("apiPayload<--[:+:]-[:+:]-[:+:]-[:+:]-[:+:]-->", apiPayload);
        // console.log("apiPayload+++++++++++>>>>>>>", apiPayload.deliveryDetails.billingCustomerDetail.addressDetails);
        return service_success("null");
      } catch (error) {
        return service_error(error);
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async adhocInvoiceServicev4(orderId: number, invoiceType: string) {
    try {
      const date = new Date();
      let formattedDate = date.toISOString();

      const productData = await prisma.order_item.findMany({
        where: {
          order_id: orderId,
        },
        select: {
          order_product_lookup: {
            select: {
              order_item: {
                select: {
                  order_item_id: true,
                },
              },
              variation_id: true,
              p_qty: true,
              p_net_revenue: true,
              p_gross_revenue: true,
              promotional_discount_amount: true,
              promotional_discount_applicable_qty: true,
              shipping_amount: true,
              batch: true,
              product: {
                select: {
                  // pink_id,
                  id: true,
                  name: true,
                  sku: true,
                  itemCode: true,
                  price: true,
                  regular_price: true,
                  sale_price: true,
                  hsn: {
                    select: {
                      hsn_no: true,
                      gst_percentage: true,
                    },
                  },
                },
              },
              variation: {
                select: {
                  // pink_id,
                  id: true,
                  sku: true,
                  itemCode: true,
                  price: true,
                  regular_price: true,
                  sale_price: true,
                },
              },
            },
          },
        },
      });

      if (productData && productData?.length > 0) {
        for (let i = 0; i < productData.length; i++) {
          if (
            productData[i] &&
            productData[i]?.order_product_lookup?.product &&
            productData[i]?.order_product_lookup?.product?.hsn
          ) {
            if (
              productData[i].order_product_lookup?.product?.hsn?.hsn_no ==
              null ||
              productData[i].order_product_lookup?.product?.hsn?.hsn_no ==
              undefined
            ) {
              return service_error("Every product's hsn no is mandatory!");
            }
          }
        }
      } else {
        return service_error("Something went to be wrong!");
      }

      const orderData = await prisma.order.findFirst({
        where: {
          id: orderId,
        },
        select: {
          order_status: {
            select: {
              total_sales: true,
              net_total: true,
              shipping_total: true,
              num_items_slod: true,
              payment_method: true,
              order_status: {
                select: {
                  id: true,
                  title: true,
                },
              },
              coupon_id: true,
              billing: true,
              store_location: {
                select: {
                  site_code: true,
                  state: true,
                },
              },
              shipping: true,
            },
          },
          order_notes: {
            select: {
              note: true,
            },
          },
        },
      });
      ///////////////////////
      let awb: any = null;
      const orderNote = await prisma.order_notes.findMany({
        where: {
          order_id: orderId,
        },
      });

      if (orderNote.length) {
        for (let on = 0; on < orderNote.length; on++) {
          let awbRes: any = getAwbNumber(orderNote[on].note);
          if (awbRes) {
            awb = awbRes;
          }
        }
      }
      ///////////////////////
      const WPconfiguaration = await prisma.adminSetting.findFirst({
        where: {
          setting_id: "_GENESYSINVOICE",
        },
        select: {
          metadata: true,
        },
      });
      const metaData = WPconfiguaration?.metadata;
      let cod_transportedId = "";
      let online_transportedId = "";
      let walletTenderId = "";
      let codTenderId = "";
      let razorpayTenderId = "";
      if (metaData) {
        const parsedMetadata = JSON.parse(metaData);
        cod_transportedId = parsedMetadata?.cod_transporterId;
        online_transportedId = parsedMetadata?.online_transporterId;

        razorpayTenderId = parsedMetadata?.razorpayTenderId;
        codTenderId = parsedMetadata?.codTenderId;
        walletTenderId = parsedMetadata?.walletTenderId;
      }
      ///////////////////////
      const transactionSiteCode =
        orderData?.order_status?.store_location?.site_code;
      const store_state = orderData?.order_status?.store_location?.state
        ? orderData?.order_status?.store_location?.state
        : "";
      console.log("transactionSiteCode-------->>>>>>>>", transactionSiteCode);

      const orderWalletData = await prisma.orderWallet.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          amount: true,
        },
      });

      let net_total = orderData?.order_status?.net_total
        ? parseFloat(orderData?.order_status?.net_total).toFixed(2)
        : 0.0;

      const couponId = orderData?.order_status?.coupon_id;
      let couponData = null;
      if (couponId !== null && couponId !== undefined) {
        couponData = await prisma.couponMetaData.findUnique({
          where: {
            coupon_id: couponId,
          },
          select: {
            general: {
              select: {
                type: true,
                amount: true,
              },
            },
            coupon: {
              select: {
                code: true,
              },
            },
          },
        });
      }
      const couponType = couponData?.general?.type;
      let couponCode = couponData?.coupon?.code || "";
      let couponAmount: number = 0;
      let couponDiscountAmount = 0;
      if (couponType == "parsentage") {
        couponAmount = parseFloat(couponData?.general?.amount || "")
          ? +(couponData?.general?.amount || "")
          : 0;
        // console.log("couponAmount+++++++++++", couponAmount);

        couponDiscountAmount = (+net_total * couponAmount) / 100;
      } else if (couponType == "fixed") {
        couponAmount = parseFloat(couponData?.general?.amount || "")
          ? +(couponData?.general?.amount || "")
          : 0;
        couponDiscountAmount = couponAmount;
      }
      // console.log("couponDiscountAmount+-+-+-+-+-+-+-+-+-+-+-+-+-->", couponDiscountAmount);

      let total_sales = orderData?.order_status?.total_sales
        ? parseFloat(orderData?.order_status?.total_sales).toFixed(2)
        : 0.0; // Number(net_total) + Number(shipping_amount) + couponDiscountAmount;

      let paidBywallet = orderWalletData?.amount
        ? orderWalletData?.amount
        : 0.0;

      const paymentMethod = orderData?.order_status?.payment_method.toLowerCase();

      let amountPaid = 0;
      let codAmount = 0;
      let tenderDetails = [];
      let transporterId = 0;
      const addTenderDetail = (tenderId: number, amount: number, remarks: string) => {
        tenderDetails.push({
          tenderId,
          amount,
          remarks,
          refNo: null,
          refDateTime: `${formattedDate}`,
          additionalDetails1: null,
          additionalDetails2: null,
          additionalDetails3: null,
          additionalDetails4: null,
        });
      };

      switch (paymentMethod) {
        case "razorpay":
          transporterId = +online_transportedId;
          amountPaid = parseFloat((+total_sales).toFixed(2));
          addTenderDetail(+razorpayTenderId, amountPaid, "razorpay");
          break;

        case "wallet":
          transporterId = +online_transportedId;
          amountPaid = parseFloat((+total_sales).toFixed(2));
          addTenderDetail(+walletTenderId, paidBywallet, "wallet");
          break;

        case "wallet + razorpay":
          transporterId = +online_transportedId;
          amountPaid = parseFloat((+total_sales - +paidBywallet).toFixed(2));
          addTenderDetail(+razorpayTenderId, amountPaid, "razorpay");
          addTenderDetail(+walletTenderId, paidBywallet, "wallet");
          break;

        case "wallet + cod":
          transporterId = +cod_transportedId;
          codAmount = parseFloat((+total_sales - +paidBywallet).toFixed(2));
          addTenderDetail(+codTenderId, codAmount, "cod");
          addTenderDetail(+walletTenderId, paidBywallet, "wallet");
          break;

        case "cod":
          transporterId = +cod_transportedId;
          codAmount = parseFloat((+total_sales).toFixed(2));
          addTenderDetail(+codTenderId, 0, "cod");
          break;
      }
      let sold_items = orderData?.order_status?.num_items_slod
        ? orderData?.order_status?.num_items_slod
        : 1;
      // const hasPromotionalDiscount = orderData?.order_status?.promotional_discount_amount > 0;

      const orderItems = productData.flatMap((orderItem) =>
        Array.isArray(orderItem.order_product_lookup)
          ? orderItem.order_product_lookup
          : [orderItem.order_product_lookup]
      );
      const totalItemCount = orderItems.reduce(
        (sum, item) => sum + (item.p_qty || 0),
        0
      );

      let invoiceCounter = 100001;
      let totalItemsProcessed = 0;
      let netTotal = 0;
      const itemDetails = productData.flatMap((orderItem) => {
        const orderProducts = Array.isArray(orderItem.order_product_lookup)
          ? orderItem.order_product_lookup
          : [orderItem.order_product_lookup];

        const hasPromotionalDiscount = productData.some((orderItem) =>
          Array.isArray(orderItem.order_product_lookup)
            ? orderItem.order_product_lookup.some(
              (product) => parseFloat(product.promotional_discount_amount) > 0
            )
            : parseFloat(
              orderItem?.order_product_lookup?.promotional_discount_amount ||
              ""
            ) > 0
        );

        return orderProducts.flatMap((item) => {
          const itemQuantity = item?.p_qty || 1;

          const p_net_revenue = item?.p_net_revenue
          const p_gross_revenue = item?.p_gross_revenue

          const variation_regular_price: number = item.variation?.regular_price
            ? item.variation.regular_price
            : 0.0;
          const product_regular_price: number = item.product?.regular_price
            ? item.product.regular_price
            : 0.0;
          // const regularPrice = variation_regular_price
          //   ? variation_regular_price
          //   : product_regular_price;
          const regularPrice = p_gross_revenue

          const variation_sales_price: number = item.variation?.sale_price
            ? item.variation.sale_price
            : item?.variation?.regular_price;

          const product_sales_price: number = item.product?.sale_price
            ? parseFloat(item.product.sale_price)
            : item?.product?.regular_price;

          // const salePrice = variation_sales_price
          //   ? variation_sales_price
          //   : product_sales_price;
          const salePrice = p_net_revenue;

          const itemCode = item?.variation?.itemCode || item?.product?.itemCode;
          const price = salePrice || regularPrice;
          const shippingAmount = orderData?.order_status?.shipping_total
            ? parseFloat(orderData?.order_status?.shipping_total).toFixed(2)
            : 0.0;
          const remarks = item?.product?.name;
          const hsnSacCode = item?.product?.hsn?.hsn_no || "";
          const taxRate = item?.product?.hsn?.gst_percentage || 0;
          const batchNoList = item?.batch ? item?.batch.split(", ") : [];

          const promotionalDiscountAmt = item?.promotional_discount_amount || 0;
          const promoDiscountQty =
            item?.promotional_discount_applicable_qty || 0;
          const perUnitPromoDiscount =
            promoDiscountQty > 0
              ? (promotionalDiscountAmt / promoDiscountQty).toFixed(2)
              : 0;

          let shippingCharge = +(+shippingAmount / totalItemCount).toFixed(2);
          let itemDetailsArray = Array.from(
            { length: itemQuantity },
            (_, index) => {
              const batchNo = item?.product?.batch_available ? batchNoList[index] : "";
              let itemDiscountAmt = salePrice
                ? +(regularPrice - salePrice).toFixed(2)
                : 0;
              if (hasPromotionalDiscount) {
                itemDiscountAmt = 0;
              }
              let netAmount =
                +(+regularPrice) - itemDiscountAmt + +shippingCharge;
              let net = +(+regularPrice + +shippingCharge).toFixed(2);
              // console.log("net-->>", net);

              let couponDiscountAmt = 0;
              // = shippingCharge ? itemDiscountGrossAmt : itemDiscountNetAmt
              if (hasPromotionalDiscount) {
                if (
                  promotionalDiscountAmt > 0 &&
                  promoDiscountQty > 0 &&
                  index >= itemQuantity - promoDiscountQty
                ) {
                  if (shippingCharge) {
                    couponDiscountAmt = +(
                      ((regularPrice - promotionalDiscountAmt) * couponAmount) /
                      100
                    ).toFixed(2);
                  } else {
                    couponDiscountAmt = +(
                      ((netAmount - promotionalDiscountAmt) * couponAmount) /
                      100
                    ).toFixed(2);
                  }
                } else {
                  couponDiscountAmt = +(
                    (regularPrice * couponAmount) /
                    100
                  ).toFixed(2);
                }
              } else {
                if (shippingCharge) {
                  couponDiscountAmt = +((price * couponAmount) / 100).toFixed(
                    2
                  );
                } else {
                  couponDiscountAmt = +(
                    (netAmount * couponAmount) /
                    100
                  ).toFixed(2);
                }
              }

              let itemDiscount = +(itemDiscountAmt + couponDiscountAmt).toFixed(
                2
              );

              // const taxAmount = parseFloat(((regularPrice * taxRate) / 100).toFixed(2));
              // const taxableAmount = (regularPrice - taxAmount).toFixed(2);
              const taxableAmount = +(
                (regularPrice * 100) /
                (100 + taxRate)
              ).toFixed(2);
              const taxAmount = parseFloat(
                ((taxableAmount * taxRate) / 100).toFixed(2)
              );

              const cgstRate = taxRate / 2;
              const sgstRate = cgstRate;
              const cgstAmount = parseFloat((taxAmount / 2).toFixed(2));
              const sgstAmount = cgstAmount;

              let discountBreakUp = {
                promoAmt: 0,
                itemDiscountAmt: +itemDiscountAmt,
                memoDiscountAmt: 0,
                loyaltyDiscountAmt: +couponDiscountAmt,
              };
              // let totalDiscount = Object.values(discountBreakUp).reduce((sum, val) => sum + val, 0);

              const itemData = {
                netAmount: +(+net - itemDiscount).toFixed(2),
                invoiceQuantity: 1,
                mrp: +regularPrice,
                grossAmount: +regularPrice,
                hsnSacCode: `${hsnSacCode}`,
                itemRate: +regularPrice,
                remarks: `${remarks}`,
                batchSerialNo: `${batchNo}`,
                itemCode: `${itemCode}`,
                isDamageItem: false,
                intgInvoiceDetId: `R${invoiceCounter++}`,
                itemTaxDetails: {
                  taxableAmount: +taxableAmount,
                  taxRegime: "G",
                  taxDescription: "GST",
                  cessAmount: 0,
                  cessRate: 0,
                  taxRate: taxRate,
                  taxAmount: taxAmount,
                  isSecondarySupply: false,
                  sgstRate: sgstRate,
                  cgstRate: cgstRate,
                  igstRate: 0,
                  sgstAmount: sgstAmount,
                  cgstAmount: cgstAmount,
                  igstAmount: 0,
                },
                primarySupplyItemCode: null,
                discountBreakUp: {
                  promoAmt: 0,
                  itemDiscountAmt: +itemDiscountAmt,
                  memoDiscountAmt: 0,
                  loyaltyDiscountAmt: +couponDiscountAmt,
                },
                applicableCharges: {
                  otherCharges: 0,
                  giftWrapCharge: 0,
                  codCharge: 0,
                  shippingCharge: +shippingCharge,
                  itemDiscount: +(
                    discountBreakUp.promoAmt +
                    discountBreakUp.itemDiscountAmt +
                    discountBreakUp.memoDiscountAmt +
                    discountBreakUp.loyaltyDiscountAmt
                  ).toFixed(2),
                },
                couponDetails: {
                  couponCode: `${couponCode}`,
                  couponOfferCode: 0,
                },
              };
              return itemData;
            }
          );

          totalItemsProcessed += itemQuantity;
          if (promotionalDiscountAmt > 0 && promoDiscountQty > 0) {
            for (
              let i = itemDetailsArray.length - promoDiscountQty;
              i < itemDetailsArray.length;
              i++
            ) {
              itemDetailsArray[i].discountBreakUp.promoAmt =
                +perUnitPromoDiscount;
              itemDetailsArray[i].applicableCharges.itemDiscount = +(
                +itemDetailsArray[i].applicableCharges.itemDiscount +
                +perUnitPromoDiscount
              ).toFixed(2);
              itemDetailsArray[i].netAmount = +(
                itemDetailsArray[i].netAmount - +perUnitPromoDiscount
              ).toFixed(2);
            }
          }
          return itemDetailsArray;
        });
      });
      netTotal = itemDetails.reduce(
        (sum, itemData) => +(sum + (itemData.netAmount || 0)).toFixed(2),
        0
      );
      // console.log("netTotal-->>>>>", (netTotal));
      // console.log("total_sales-->>>>>", (total_sales));
      // console.log("netTotal - total_sales-->>>>>", (netTotal - (+total_sales)).toFixed(2));
      const err = (+(netTotal - (+total_sales)).toFixed(2));
      if (err < 0) {
        tenderDetails[0].amount = +((tenderDetails[0].amount) + (err)).toFixed(2)
      }

      // console.log("itemDetails v2 +++++++++++++++++++", itemDetails);

      const billing_address = orderData?.order_status?.billing
        ? JSON.parse(orderData.order_status?.billing)
        : {};

      const gst_state_code = await prisma.gSTstateCode.findFirst({
        where: {
          state_name: {
            equals: store_state,
            mode: "insensitive",
          },
        },
        select: {
          gst_code: true,
        },
      });
      let gstStateCode = gst_state_code?.gst_code;

      // console.log("store_state +++++++++++++++++++", store_state);
      // console.log("gstStateCode +++++++++++++++++++", gstStateCode);

      let tradeGroup = "Local";
      if (
        store_state?.toLowerCase() !== billing_address?.state?.toLowerCase()
      ) {
        tradeGroup = "Inter State";
      }

      const yearLastTwoDigits = date.getFullYear().toString().slice(-2);
      const monthNumber = (date.getMonth() + 1).toString().padStart(2, "0");

      let channelInvoiceNo = `${orderId}${yearLastTwoDigits}`;
      let returnchannelInvoiceNo = `${orderId}${monthNumber}${yearLastTwoDigits}`;
      function generateRandomCode(): string {
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const randomLetters = Array(2)
          .fill("")
          .map(() => letters.charAt(Math.floor(Math.random() * letters.length)))
          .join("");

        const randomNumbers = Math.floor(1000 + Math.random() * 9000);

        return `${randomLetters}${randomNumbers}`;
      }
      let referenceNo = generateRandomCode();
      let apiPayload: any = "";
      try {
        if (invoiceType === "NEW") {
          apiPayload = {
            tradeGroup: tradeGroup,
            referenceNo: referenceNo,
            eInvoiceAppl: false,
            parentIntgInvoiceNo: "",
            parentIntgInvoiceId: null,
            valueDetails: {
              invoicePayableAmount: +netTotal.toFixed(2),
              invoiceValue: +netTotal.toFixed(2),
              codAmount: +codAmount,
              invoiceRoundOff: 0,
            },
            channelType: "ETL",
            transactionSiteCode: transactionSiteCode,
            channelInvoiceDate: `${formattedDate}`,
            intgInvoiceId: `${orderId}`, // UNIQUE
            ecomChannelCode: "PP01",
            deliveryDetails: {
              billToShipToSame: true,
              transporterId: transporterId,
              itemDetails, // item details
              billingCustomerDetail: {
                firstName: billing_address?.first_name || "",
                lastName: billing_address?.last_name || "",
                gstIdentificationNumber: null,
                gstStateCode: gstStateCode,
                middleName: "",
                addressDetails: {
                  country: billing_address?.country || "",
                  city: billing_address?.city || "",
                  postalCode: billing_address?.postcode || "",
                  addressLine1: billing_address?.address_1 || "",
                  addressLine2: billing_address?.address_2 || "",
                  state: billing_address?.state || "",
                },
                isdCode: "91",
                email: billing_address?.email || "",
              },
            },
            invoiceType: "NEW",
            channelInvoiceNo: channelInvoiceNo, // UNIQUE
            eInvoiceDetails: null,
            udfDetails: {
              udfString01: "",
              intgRef1: referenceNo,
            },
            remarks: "PinkPaws Store",
            salesStockPointId: null,
            tenderDetails,
          };
        } else if (invoiceType === "RETURN") {
          apiPayload = {
            tradeGroup: tradeGroup,
            referenceNo: referenceNo,
            eInvoiceAppl: false,
            parentIntgInvoiceNo: "",
            parentIntgInvoiceId: `${orderId}`,
            valueDetails: {
              invoicePayableAmount: +netTotal.toFixed(2),
              invoiceValue: +netTotal.toFixed(2),
              codAmount: +codAmount,
              invoiceRoundOff: 0,
            },
            channelType: "ETL",
            transactionSiteCode: transactionSiteCode,
            channelInvoiceDate: `${formattedDate}`,
            intgInvoiceId: "", // UNIQUE
            ecomChannelCode: "PP01",
            deliveryDetails: {
              billToShipToSame: true,
              transporterId: transporterId,
              itemDetails,
              billingCustomerDetail: {
                firstName: billing_address?.first_name || "",
                lastName: billing_address?.last_name || "",
                gstIdentificationNumber: null,
                gstStateCode: gstStateCode,
                middleName: "",
                addressDetails: {
                  country: billing_address?.country || "",
                  city: billing_address?.city || "",
                  postalCode: billing_address?.postcode || "",
                  addressLine1: billing_address?.address_1 || "",
                  addressLine2: billing_address?.address_2 || "",
                  state: billing_address?.state || "",
                },
                isdCode: "91",
                email: billing_address?.email || "",
              },
            },
            invoiceType: "RETURN",
            channelInvoiceNo: returnchannelInvoiceNo, // UNIQUE
            eInvoiceDetails: null,
            udfDetails: {
              udfString01: "",
              intgRef1: referenceNo,
            },
            remarks: "PinkPaws Store",
            salesStockPointId: null,
            tenderDetails,
          };
        }

        if (transactionSiteCode == null || transactionSiteCode == undefined) {
          console.log("transactionSiteCode should not be empty!!");
          return service_error("transactionSiteCode should not be empty!!");
        } else if (transporterId == null || transactionSiteCode == undefined) {
          return service_error("transporterId should not be empty!!");
        } else if (codTenderId == null) {
          return service_error("codTenderId should not be empty!!");
        }
        else if (walletTenderId == null) {
          return service_error("walletTenderId should not be empty!!");
        }
        else if (razorpayTenderId == null) {
          return service_error("razorpayTenderId should not be empty!!");
        }
        console.log("payload+++++>>>>>>", JSON.stringify(apiPayload));

        if (invoiceType === "NEW") {
          await prisma.order_status.update({
            where: {
              order_id: orderId,
            },
            data: {
              genesys_request: JSON.stringify(apiPayload),
              genesys_responce: "true",
            },
          });
        } else if (invoiceType === "RETURN") {
          await prisma.order_status.update({
            where: {
              order_id: orderId,
            },
            data: {
              genesys_return_request: JSON.stringify(apiPayload),
              genesys_return_responce: "true",
            },
          });
        }

        try {
          // const apiHeaders = {
          //   "Content-Type": "application/json",
          //   "Ginesys-Subscription-Key": `${process.env.GENESYS_SUBSCRIPTION_KEY}`,
          // };

          // const apiResponse = await axios.post(
          //   `${process.env.GENESYS_API_URL}`,
          //   apiPayload,
          //   { headers: apiHeaders }
          // );

          // if (apiResponse?.data?.status === 0) {
          if (invoiceType === "NEW") {
            const orderStatus = await prisma.orderState.findFirst({
              where: {
                title: "completed",
              },
            });
            await prisma.order_status.update({
              where: {
                order_id: orderId,
              },
              data: {
                order_status_id: orderStatus?.id,
                genesys_responce: "JSON.stringify(apiResponse?.data)",
              },
            });
            await prisma.order_notes.create({
              data: {
                order_id: orderId,
                note: `Order status changed from ${orderData?.order_status?.order_status?.title} to completed.`,
                created_at: new Date(),
              },
            });
            {
              const existingInvoice = await prisma.invoiceTracker.findUnique({
                where: { order_id: orderId },
              });

              function getFinancialYear(): string {
                const now = new Date();
                const currentYear = now.getFullYear();
                const currentMonth = now.getMonth() + 1;

                let startYear: number;
                let endYear: number;

                if (currentMonth >= 4) {
                  startYear = currentYear % 100;
                  endYear = (currentYear + 1) % 100;
                } else {
                  startYear = (currentYear - 1) % 100;
                  endYear = currentYear % 100;
                }
                return `${startYear}-${endYear}`;
              }

              let invoiceNumber;
              if (!existingInvoice) {
                const FY = getFinancialYear();

                const lastInvoice = await prisma.invoiceTracker.findFirst({
                  where: { FY },
                  orderBy: { id: "desc" },
                });
                let nextNumber;
                if (lastInvoice) {
                  nextNumber = parseInt(lastInvoice.invoice_no) + 1;
                } else {
                  nextNumber = FY === "24-25" ? 1457 : 1;
                }

                invoiceNumber = String(nextNumber).padStart(5, "0");
                console.log("invoiceNumber+++++++++>>>>>>", invoiceNumber);

                await prisma.invoiceTracker.create({
                  data: {
                    invoice_no: invoiceNumber,
                    FY,
                    order_id: orderId,
                  },
                });
              } else {
                invoiceNumber = existingInvoice.invoice_no;
              }
            }
          } else if (invoiceType === "RETURN") {
            await prisma.order_status.update({
              where: {
                order_id: orderId,
              },
              data: {
                genesys_return_responce: "JSON.stringify(apiResponse?.data)",
              },
            });
          }
          // console.log("apiResponse?.data <--[:+:]-[:+:]-[:+:]-[:+:]-[:+:]-->", apiResponse?.data);
          // return service_success({
          //   status: apiResponse?.data?.status,
          //   message: apiResponse?.data?.message,
          //   success: apiResponse?.data?.success
          // });
          // } else {
          //   return service_error("Somthing went wrong!!");
          // }
        } catch (error: any) {
          if (error.response) {
            console.error("API Error Response:", error.response.data);

            return service_error({
              status: error.response.status,
              message: error.response.data?.message || "Unknown error occurred",
              errorDetails: error.response.data?.error || null,
            });
          } else if (error.request) {
            console.error("No response received:", error.request);
            return service_error("No response received from API.");
          } else {
            console.error("Request error:", error.message);
            return service_error(error.message);
          }
        }
        // console.log("apiPayload<--[:+:]-[:+:]-[:+:]-[:+:]-[:+:]-->", apiPayload);
        // console.log("apiPayload+++++++++++>>>>>>>", apiPayload.deliveryDetails.billingCustomerDetail.addressDetails);
        return service_success("null");
      } catch (error) {
        return service_error(error);
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async adhocStorewiseInvoiceService(orderId: number, invoiceType: string) {
    try {
      const date = new Date();
      let formattedDate = date.toISOString();

      ///////////////////////
      const WPconfiguaration = await prisma.adminSetting.findFirst({
        where: {
          setting_id: "_GENESYSINVOICE",
        },
        select: {
          metadata: true,
        },
      });
      const metaData = WPconfiguaration?.metadata;
      let cod_transportedId = "";
      let online_transportedId = "";
      let walletTenderId = "";
      let codTenderId = "";
      let razorpayTenderId = "";
      if (metaData) {
        const parsedMetadata = JSON.parse(metaData);
        cod_transportedId = parsedMetadata?.cod_transporterId;
        online_transportedId = parsedMetadata?.online_transporterId;

        razorpayTenderId = parsedMetadata?.razorpayTenderId;
        codTenderId = parsedMetadata?.codTenderId;
        walletTenderId = parsedMetadata?.walletTenderId;
      }
      ///////////////////////

    } catch (error) {
      return service_error(error);
    }
  }


  async getAwbServiceTypeService() {
    try {
      const res = await prisma.awbServiceTypes.findMany();
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getAwbNumberService2(orderId: number, service_type_id: string) {
    try {
      const orderData = await prisma.order.findFirst({
        where: {
          id: orderId,
        },
        select: {
          user: {
            select: {
              id: true,
            },
          },
          order_items: {
            select: {
              order_product_lookup: {
                select: {
                  p_qty: true,
                  product: {
                    select: {
                      dimensions: {
                        select: { length: true, width: true, height: true },
                      },
                      weight: true,
                    },
                  },
                  variation: {
                    select: {
                      dimensions: {
                        select: { length: true, width: true, height: true },
                      },
                      weight: true,
                    },
                  },
                },
              },
            },
          },
          order_status: {
            select: {
              total_sales: true,
              num_items_slod: true,
              shipping: true,
            },
          },
        },
      });

      const user_shipping = orderData?.order_status?.shipping
        ? JSON.parse(orderData?.order_status?.shipping)
        : "";
      const warehouse_address = await prisma.storeAddress.findFirst({
        select: {
          address_line_one: true,
          address_line_two: true,
          city: true,
          state: true,
          country: true,
          post_code: true,
        },
      });

      const site_details = await prisma.theamOptions.findFirst({
        select: {
          site_name: true,
          support_phone: true,
          office_phone: true,
        },
      });

      let totalLength = 0;
      let totalWidth = 0;
      let totalHeight = 0;
      let totalWeight = 0;
      let totalPieces = 0;

      orderData?.order_items.forEach((item) => {
        const lookup = item.order_product_lookup;

        const dimensions: any =
          lookup?.variation?.dimensions || lookup?.product?.dimensions || {};
        const weight =
          lookup?.variation?.weight || lookup?.product?.weight || "";
        const quantity = lookup?.p_qty || 1;

        let itemLength = parseFloat(dimensions?.length || 1);
        let itemWidth = parseFloat(dimensions?.width || 1);
        let itemHeight = parseFloat(dimensions?.height || 1);
        let itemWeight = parseFloat(weight) || 1;

        totalLength += itemLength;
        totalWidth += itemWidth;
        totalHeight += itemHeight;
        totalWeight += itemWeight;
        totalPieces += quantity;
      });

      const payload = {
        consignments: [
          {
            origin_details: {
              address_line_1: warehouse_address?.address_line_one,
              address_line_2: warehouse_address?.address_line_two,
              city: warehouse_address?.city,
              name: site_details?.site_name,
              phone: site_details?.support_phone,
              alternate_phone: site_details?.office_phone,
              pincode: warehouse_address?.post_code,
              state: warehouse_address?.country,
            },
            destination_details: {
              address_line_1: user_shipping?.address_1,
              address_line_2: `${user_shipping?.locality} ${user_shipping?.landmark}`,
              city: user_shipping?.city,
              name: `${user_shipping?.first_name} ${user_shipping?.last_name}`,
              phone: user_shipping?.phone,
              pincode: user_shipping?.postcode,
              state_name: user_shipping?.state,
              alternate_phone: "",
              email: user_shipping?.email,
            },
            pay_basis: "TBB",
            dimension_unit: "cm",
            length: totalLength,
            width: totalWidth,
            height: totalHeight,
            weight_unit: "kg",
            weight: totalWeight,
            declared_value: orderData?.order_status?.total_sales,
            service_type_id: service_type_id,
            is_risk_surcharge_applicable: false,
            commodity_name: "",
            num_pieces: totalPieces,
            reference_number: "",
            customer_reference_number: `#${orderId}`,
            customer_code: "GL6150",
            pieces_detail: [
              {
                weight: 0,
                length: 0,
                height: 0,
                width: 0,
              },
            ],
          },
        ],
      };

      console.log("payload------->>>>>>>>>>", payload);
      console.log(
        "origin_details------->>>>>>>>>>",
        payload.consignments.map((i) => i.origin_details)
      );
      console.log(
        "destination_details------->>>>>>>>>>",
        payload.consignments.map((i) => i.destination_details)
      );
      try {
        const headers = {
          "Content-Type": "application/json",
          "api-key": `${process.env.DTDC_API_KEY}`,
        };

        const response = await axios.post(
          `${process.env.DTDC_API_URL}`,
          payload,
          { headers: headers }
        );
        const reference_number = response?.data?.data[0]?.reference_number;

        if (reference_number) {
          const update = await prisma.order_notes.create({
            data: {
              order_id: orderId,
              note: `Awb No: ${reference_number}`,
              user_id: orderData?.user.id,
            },
          });
        }
        return service_success(response?.data);
      } catch (error) {
        return service_error(error);
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async getAwbNumberService3(orderId: number, service_type_id: string) {
    try {
      const orderData = await prisma.order.findFirst({
        where: { id: orderId },
        select: {
          user: { select: { id: true } },
          order_items: {
            select: {
              order_product_lookup: {
                select: {
                  p_qty: true,
                  p_gross_revenue: true,
                  p_net_revenue: true,
                  product: {
                    select: {
                      dimensions: {
                        select: { length: true, width: true, height: true },
                      },
                      weight: true,
                      name: true,
                    },
                  },
                  variation: {
                    select: {
                      dimensions: {
                        select: { length: true, width: true, height: true },
                      },
                      weight: true,
                    },
                  },
                },
              },
            },
          },
          order_status: {
            select: { total_sales: true, num_items_slod: true, shipping: true },
          },
        },
      });

      const user_shipping = orderData?.order_status?.shipping
        ? JSON.parse(orderData?.order_status?.shipping)
        : "";
      const warehouse_address = await prisma.storeAddress.findFirst({
        select: {
          address_line_one: true,
          address_line_two: true,
          city: true,
          state: true,
          country: true,
          post_code: true,
        },
      });

      const site_details = await prisma.theamOptions.findFirst({
        select: { site_name: true, support_phone: true, office_phone: true },
      });

      let consignments: any = [];

      // **Loop through each item in the order**
      orderData?.order_items.forEach((item) => {
        const lookup = item.order_product_lookup;
        const dimensions: any =
          lookup?.variation?.dimensions || lookup?.product?.dimensions || {};
        const weight =
          lookup?.variation?.weight || lookup?.product?.weight || "";
        const quantity = lookup?.p_qty || 1;

        let itemLength = parseFloat(dimensions?.length || "1");
        let itemWidth = parseFloat(dimensions?.width || "1");
        let itemHeight = parseFloat(dimensions?.height || "1");
        let itemWeight = parseFloat(weight) || 1;

        // **Create a separate object for each product**
        consignments.push({
          origin_details: {
            address_line_1: warehouse_address?.address_line_one,
            address_line_2: warehouse_address?.address_line_two,
            city: warehouse_address?.city,
            name: site_details?.site_name,
            phone: site_details?.support_phone,
            alternate_phone: site_details?.office_phone,
            pincode: warehouse_address?.post_code,
            state: warehouse_address?.state,
          },
          destination_details: {
            address_line_1: user_shipping?.address_1,
            address_line_2: `${user_shipping?.locality} ${user_shipping?.landmark}`,
            city: user_shipping?.city,
            name: `${user_shipping?.first_name} ${user_shipping?.last_name}`,
            phone: user_shipping?.phone,
            pincode: user_shipping?.postcode,
            state_name: user_shipping?.state,
            alternate_phone: "",
            email: user_shipping?.email,
          },
          pay_basis: "TBB",
          dimension_unit: "cm",
          length: itemLength,
          width: itemWidth,
          height: itemHeight,
          weight_unit: "kg",
          weight: itemWeight,
          declared_value: `${lookup?.p_net_revenue}`,
          service_type_id: service_type_id,
          is_risk_surcharge_applicable: false,
          commodity_name: `${lookup?.product?.name}`,
          num_pieces: quantity,
          reference_number: "",
          customer_reference_number: `#${orderId}`,
          customer_code: "GL6150",
          pieces_detail: [
            {
              weight: 0,
              length: 0,
              height: 0,
              width: 0,
            },
          ],
        });
      });

      const payload = { consignments };

      console.log("payload------->>>>>>>>>>", JSON.stringify(payload, null, 2));
      try {
        const headers = {
          "Content-Type": "application/json",
          "api-key": `${process.env.DTDC_API_KEY}`,
        };

        const response = await axios.post(
          `${process.env.DTDC_API_URL}`,
          payload,
          { headers }
        );
        const reference_number = response?.data?.data[0]?.reference_number;

        if (reference_number) {
          await prisma.order_notes.create({
            data: {
              order_id: orderId,
              note: `Awb No: ${reference_number}`,
              user_id: orderData?.user.id,
            },
          });
        }
        return service_success(response?.data);
      } catch (error) {
        return service_error(error);
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async getAwbNumberService(orderId: number, service_type_id: string) {
    try {
      const orderData = await prisma.order.findFirst({
        where: { id: orderId },
        select: {
          user: { select: { id: true } },
          order_items: {
            select: {
              order_product_lookup: {
                select: {
                  id: true,
                  p_qty: true,
                  p_net_revenue: true,
                  awb_number: true,
                  product: {
                    select: {
                      dimensions: {
                        select: { length: true, width: true, height: true, dimension_unit: true },
                      },
                      weight: true,
                      weight_unit: true,
                      name: true,
                    },
                  },
                  variation: {
                    select: {
                      dimensions: {
                        select: { length: true, width: true, height: true, dimension_unit: true },
                      },
                      weight: true,
                      weight_unit: true
                    },
                  },
                },
              },
            },
          },
          order_status: {
            select: {
              total_sales: true,
              num_items_slod: true,
              shipping: true,
              store_location: {
                select: {
                  title: true,
                  address_1: true,
                  address_2: true,
                  city: true,
                  state: true,
                  zip_code: true,
                  country: true,
                  phone_no: true,
                }
              }
            },
          },
        },
      });

      const user_shipping = orderData?.order_status?.shipping
        ? JSON.parse(orderData?.order_status?.shipping)
        : "";
      const billFrom = orderData.order_status.store_location

      const warehouse_address = await prisma.storeAddress.findFirst({
        select: {
          address_line_one: true,
          address_line_two: true,
          city: true,
          state: true,
          country: true,
          post_code: true,
        },
      });

      const site_details = await prisma.theamOptions.findFirst({
        select: { site_name: true, support_phone: true, office_phone: true },
      });

      let awbNumbers: any[] = [];

      for (const item of orderData?.order_items || []) {
        const lookup = item.order_product_lookup;

        if (lookup?.awb_number) {
          console.log(
            `Skipping product ${lookup?.product?.name} as it already has AWB: ${lookup.awb_number}`
          );
          continue;
        }

        const dimensions: any =
          lookup?.variation?.dimensions ? lookup?.variation?.dimensions : lookup?.product?.dimensions;
        const weight =
          lookup?.variation?.weight ? lookup?.variation?.weight : lookup?.product?.weight;
        const weightUnit =
          lookup?.variation?.weight_unit ? lookup?.variation?.weight_unit : lookup?.product?.weight_unit;
        const quantity = lookup?.p_qty;

        let itemLength = parseFloat(dimensions?.length);
        let itemWidth = parseFloat(dimensions?.width);
        let itemHeight = parseFloat(dimensions?.height);
        let itemDimensionUnit = dimensions?.dimension_unit;
        let itemWeight = parseFloat(weight);

        // console.log("itemDimensionUnit+++++", itemDimensionUnit);
        // console.log("itemLength+++++", itemLength);
        // console.log("itemWidth+++++", itemWidth);
        // console.log("itemHeight+++++", itemHeight);
        // console.log("itemWeight+++++", itemWeight);
        // console.log("weightUnit+++++", weightUnit);

        // if (!itemLength) {
        //   return service_error("Invalid item length.")
        // }
        // if (!itemWidth) {
        //   return service_error("Invalid item width.")
        // }
        // if (!itemHeight) {
        //   return service_error("Invalid item height.")
        // }
        // if (!itemWeight) {
        //   return service_error("Invalid item weight.")
        // }
        // if (!itemDimensionUnit) {
        //   return service_error("Invalid item dimension unit.")
        // }
        // if (!weightUnit) {
        //   return service_error("Invalid item weight unit.")
        // }

        const payload = {
          consignments: [
            {
              origin_details: {
                address_line_1: billFrom.address_1, //warehouse_address?.address_line_one,
                address_line_2: billFrom?.address_2, // warehouse_address?.address_line_two,
                city: billFrom.city, //warehouse_address?.city,
                name: billFrom.title, //site_details?.site_name,
                phone: billFrom.phone_no, // site_details?.support_phone,
                alternate_phone: billFrom?.phone_no, // site_details?.office_phone,
                pincode: billFrom.zip_code, // warehouse_address?.post_code,
                state: billFrom.state // warehouse_address?.state,
              },
              destination_details: {
                address_line_1: user_shipping?.address_1,
                address_line_2: `${user_shipping?.locality} ${user_shipping?.landmark}`,
                city: user_shipping?.city,
                name: `${user_shipping?.first_name} ${user_shipping?.last_name}`,
                phone: user_shipping?.phone,
                pincode: user_shipping?.postcode,
                state_name: user_shipping?.state,
                alternate_phone: "",
                email: user_shipping?.email,
              },
              // pay_basis: "TBB",
              // dimension_unit: itemDimensionUnit,
              // length: itemLength * quantity,
              // width: itemWidth * quantity,
              // height: itemHeight * quantity,
              // weight_unit: weightUnit,
              // weight: itemWeight * quantity,
              // dimension_unit: itemDimensionUnit ? itemDimensionUnit : "cm",
              dimension_unit: itemDimensionUnit !== "" && itemDimensionUnit !== null && itemDimensionUnit !== undefined ? itemDimensionUnit : "cm",
              length: itemLength * quantity || "1",
              width: itemWidth * quantity || "1",
              height: itemHeight * quantity || "1",
              weight_unit: weightUnit !== "" && weightUnit !== null && weightUnit !== undefined ? weightUnit : "kg", // weight_unit: weightUnit || "kg",
              weight: itemWeight * quantity || "1",
              declared_value: `${lookup?.p_net_revenue}`,
              service_type_id: service_type_id,
              is_risk_surcharge_applicable: false,
              commodity_name: `${lookup?.product?.name}`,
              num_pieces: quantity,
              reference_number: "",
              customer_reference_number: `#${orderId}`,
              customer_code: "GL6150",
              pieces_detail: [
                {
                  weight: 0,
                  length: 0,
                  height: 0,
                  width: 0,
                },
              ],
            },
          ],
        };

        console.log("Payload for item:", JSON.stringify(payload, null, 2));

        try {
          const headers = {
            "Content-Type": "application/json",
            "api-key": `${process.env.DTDC_API_KEY}`,
          };

          const response = await axios.post(
            `${process.env.DTDC_API_URL}`,
            payload,
            { headers }
          );
          // console.log("++++++++++++++++++++++++++", response);

          const reference_number = response?.data?.data[0]?.reference_number;

          if (reference_number) {
            awbNumbers.push(reference_number);

            await prisma.order_notes.create({
              data: {
                order_id: orderId,
                note: `AWB No: ${reference_number} for ${lookup?.product?.name}`,
                user_id: orderData?.user.id,
              },
            });
            await prisma.order_product_lookup.update({
              where: {
                id: item.order_product_lookup?.id,
              },
              data: {
                awb_number: reference_number,
              },
            });
            // here
            if (awbNumbers.length > 0) {
              const awbList = awbNumbers.join(', ');
              // const send_wp = await whatsappService.sendWpOrderUpdateService(orderId, awbList);
            }
          }
        } catch (error) {
          console.error("Error while sending request for item:", error);
        }
      }

      return service_success({ awbNumbers });
    } catch (error) {
      return service_error(error);
    }
  }

  async generateAwbNumberService(orderId: number, service_type_id: string, dimension_unit: string, weight_unit: string,
    box_details: Array<{
      length: string; width: string; height: string;
      weight: string, declared_value: string, desc: string
    }>) {
    try {
      const orderData = await prisma.order.findFirst({
        where: { id: orderId },
        select: {
          user: { select: { id: true } },
          order_items: {
            select: {
              order_product_lookup: {
                select: {
                  id: true,
                  p_qty: true,
                  p_net_revenue: true,
                  // awb_number: true,
                  product: {
                    select: {
                      dimensions: {
                        select: { length: true, width: true, height: true, dimension_unit: true },
                      },
                      weight: true,
                      weight_unit: true,
                      name: true,
                      price: true,
                      regular_price: true,
                      sale_price: true
                    },
                  },
                  variation: {
                    select: {
                      dimensions: {
                        select: { length: true, width: true, height: true, dimension_unit: true },
                      },
                      weight: true,
                      weight_unit: true,
                      price: true,
                      regular_price: true,
                      sale_price: true
                    },
                  },
                },
              },
            },
          },
          order_status: {
            select: {
              payment_method: true,
              total_sales: true,
              num_items_slod: true,
              shipping: true,
              store_location: {
                select: {
                  title: true,
                  address_1: true,
                  address_2: true,
                  city: true,
                  state: true,
                  zip_code: true,
                  country: true,
                  phone_no: true,
                }
              }
            },
          },
        },
      });

      const orderWalletData = await prisma.orderWallet.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          amount: true,
        },
      });

      let total_sales = orderData?.order_status?.total_sales
        ? parseFloat(orderData?.order_status?.total_sales).toFixed(2)
        : 0.0;
      const payment_method = orderData?.order_status?.payment_method?.toLowerCase()
      let paidBywallet = orderWalletData?.amount
        ? orderWalletData?.amount
        : 0.0;

      const giftcardWalletData = await prisma.giftcardTransaction.findFirst({
        where: {
          order_id: orderId,
        },
        select: {
          amount: true,
        },
      });

      let paidBygiftcard = giftcardWalletData?.amount
        ? +giftcardWalletData?.amount.toFixed(2)
        : 0.0;

      let codAmount = 0;
      if (payment_method === "cod") {
        codAmount = parseFloat((+total_sales).toFixed(2));
      } else if (payment_method === "wallet + cod") {
        codAmount = parseFloat((+total_sales).toFixed(2));
      }
      else if (payment_method === "giftcard + cod") {
        codAmount = parseFloat((+total_sales).toFixed(2));
      }
      else if (payment_method === "giftcard + wallet + cod") {
        codAmount = parseFloat((+total_sales).toFixed(2));
      }
      const cod_collection_mode = codAmount !== 0 ? "Cash" : ""
      // console.log("codAmount+++>>>", codAmount);

      const user_shipping = orderData?.order_status?.shipping
        ? JSON.parse(orderData?.order_status?.shipping)
        : "";
      const billFrom = orderData.order_status.store_location
      const allReferenceNumbers = [];
      // const total_sales = orderData.order_status.total_sales
      const pieces_detail = [];
      const pieces_height: string[] = [];
      const pieces_length: string[] = [];
      const pieces_width: string[] = [];
      const pieces_weight: string[] = [];
      const pieces_declared_value: number[] = [];
      const pieces_desc_map: Record<string, string> = {};
      let totalLength = 0;
      let totalWidth = 0;
      let totalHeight = 0;
      let totalWeight = 0;
      let total_declared_value = 0;
      let total_desc = "";
      let num_pieces = 0;

      // for (const box of box_details) {
      //   let length = parseFloat(box.length);
      //   let width = parseFloat(box.width);
      //   let height = parseFloat(box.height);
      //   let weight = parseFloat(box.weight);

      //   if (dimension_unit.toLowerCase() === 'm') {
      //     length *= 100;
      //     width *= 100;
      //     height *= 100;
      //   }

      //   if (weight_unit.toLowerCase() === 'gm' || weight_unit.toLowerCase() === 'g') {
      //     weight /= 1000;
      //   }

      //   const declared_value = box.declared_value.toString()
      //   const pieces_desc = box.desc

      //   totalLength += (length);
      //   totalWidth += (width);
      //   totalHeight += (height);
      //   totalWeight += (weight);
      //   total_declared_value += parseFloat(declared_value);

      //   total_desc += (total_desc ? ", " : "") + pieces_desc;
      //   num_pieces++;

      //   pieces_length.push(length.toString());
      //   pieces_width.push(width.toString());
      //   pieces_height.push(height.toString());
      //   pieces_weight.push(weight.toString());
      //   pieces_declared_value.push(declared_value);
      //   pieces_desc_map[num_pieces.toString()] = pieces_desc;

      //   pieces_detail.push({
      //     description: box.desc,
      //     declared_value: box.declared_value,
      //     length: box.length,
      //     width: box.width,
      //     height: box.height,
      //     weight: box.weight,
      //   });
      // }
      for (const box of box_details) {
        let length = parseFloat(box.length);
        let width = parseFloat(box.width);
        let height = parseFloat(box.height);
        let weight = parseFloat(box.weight);

        if (dimension_unit.toLowerCase() === 'm') {
          length *= 100;
          width *= 100;
          height *= 100;
        }

        if (weight_unit.toLowerCase() === 'gm' || weight_unit.toLowerCase() === 'g') {
          weight /= 1000;
        }

        const declared_value = +(Number(box.declared_value) + Number(paidBywallet) + Number(paidBygiftcard)).toFixed(2);
        const pieces_desc = box.desc;

        totalLength += length;
        totalWidth += width;
        totalHeight += height;
        totalWeight += weight;
        total_declared_value += (declared_value);

        total_desc += (total_desc ? ", " : "") + pieces_desc;
        num_pieces++;

        pieces_length.push(length.toString());
        pieces_width.push(width.toString());
        pieces_height.push(height.toString());
        pieces_weight.push(weight.toString());
        pieces_declared_value.push(declared_value);
        pieces_desc_map[num_pieces.toString()] = pieces_desc;

        pieces_detail.push({
          description: box.desc,
          declared_value: Number(box.declared_value),
          length: length.toFixed(2),
          width: width.toFixed(2),
          height: height.toFixed(2),
          weight: weight.toFixed(2),
        });
      }

      const customer_code = "GL6150";
      const load_type = "NON-DOCUMENT";
      const consignment_type = "Forward";
      const commodity_id = "";

      const payload = {
        consignments: [
          {
            origin_details: {
              address_line_1: billFrom.address_1,
              address_line_2: billFrom?.address_2,
              city: billFrom.city,
              name: billFrom.title,
              phone: billFrom.phone_no,
              alternate_phone: "",
              pincode: billFrom.zip_code,
              state: billFrom.state
            },
            destination_details: {
              address_line_1: user_shipping?.address_1,
              address_line_2: `${user_shipping?.locality}, ${user_shipping?.landmark}`,
              city: user_shipping?.city,
              name: `${user_shipping?.first_name} ${user_shipping?.last_name}`,
              phone: user_shipping?.phone,
              pincode: user_shipping?.postcode,
              state_name: user_shipping?.state,
              alternate_phone: "",
              email: user_shipping?.email,
            },
            customer_code: customer_code,
            load_type: load_type,
            consignment_type: consignment_type,
            dimension_unit: "cm",
            length: totalLength,
            width: totalWidth,
            height: totalHeight,
            weight_unit: "kg",
            weight: totalWeight,
            num_pieces: num_pieces,
            // commodity_id: commodity_id,
            customer_reference_number: `${orderId}`,
            declared_value: total_declared_value,
            service_type_id: service_type_id,
            description: total_desc !== undefined || null ? total_desc : "",
            reference_number: "",
            cod_favor_of: "",
            cod_collection_mode: `${cod_collection_mode}`,
            // cod_amount: ``,
            cod_amount: `${codAmount}`,
            pieces_detail: pieces_detail
          },
        ],
      };
      console.log("Payload for item:", JSON.stringify(payload, null, 2));

      try {
        const headers = {
          "Content-Type": "application/json",
          "api-key": `${process.env.DTDC_API_KEY}`,
        };

        const response = await axios.post(
          `${process.env.DTDC_API_URL}`,
          payload,
          { headers }
        );
        // console.log("++++++++++++++++++++++++++", response?.data);
        // console.log("++++++++++++++++++++++++++", response?.data.data[0].pieces);

        const reference_number = response?.data?.data[0]?.reference_number;
        const pieces = response?.data?.data[0]?.pieces || [];
        const pieces_referance_number = pieces.map((p: any) => p.reference_number);

        if (response?.data?.data[0]?.success) {
          allReferenceNumbers.push(reference_number)
          await prisma.order_notes.create({
            data: {
              order_id: orderId,
              note: `AWB No: ${reference_number}`,
              user_id: orderData?.user.id,
            },
          });
          await prisma.order_awb_numbers.create({
            data: {
              order_id: orderId,
              dimension_unit: dimension_unit,
              length: totalLength.toString(),
              width: totalWidth.toString(),
              height: totalHeight.toString(),
              weight_unit: weight_unit,
              weight: totalWeight.toString(),
              service_type: service_type_id,
              awb_number: reference_number,
              customer_code: customer_code,
              load_type: load_type,
              consignment_type: consignment_type,
              num_pieces: num_pieces.toString(),
              commodity_id: commodity_id,
              declared_value: total_declared_value.toString(),
              // box_number: box_number.toString()
              pieces_referance_number: pieces_referance_number.join(', '),
              pieces_length: pieces_length.join(', '),
              pieces_height: pieces_height.join(', '),
              pieces_width: pieces_width.join(', '),
              pieces_weight: pieces_weight.join(', '),
              pieces_declared_value: pieces_declared_value.join(', '),
              pieces_desc: JSON.stringify(pieces_desc_map),
            }
          })
          await prisma.adminLog.create({
            data: {
              note: `AWB number generated successfully. id: ${orderId},`,
              field: "order",
              status: "created"
            }
          })
          // here
          if (allReferenceNumbers.length > 0) {
            const uniqueAwbNumbers = [...new Set(allReferenceNumbers)];
            const awbList = uniqueAwbNumbers.join(', ');

            const message = uniqueAwbNumbers.length > 1 ? awbList : uniqueAwbNumbers[0];
            setImmediate(async () => {
              try {
                await whatsappService.sendWpOrderUpdateService(orderId, message);
              } catch (error) {
                return service_error(error);
              }
            });
          }

        } else {
          return service_error(response?.data?.data[0].message)
        }
      } catch (error) {
        return service_error(error);
      }

      return service_success({ reference_numbers: allReferenceNumbers })
      // return service_success({ awbNumbers });
    } catch (error) {
      return service_error(error);
    }
  }

  async deliveryInfoService(payload: any) {
    try {
      const have = await prisma.deliveryInfo.findUnique({
        where: {
          order_id: payload?.order_id
        }
      })
      if (!have) {
        const info = await prisma.deliveryInfo.create({
          data: {
            order_id: payload?.order_id,
            name: payload?.name,
            contact: payload?.contact
          }
        })
        return service_success(info)
      }
      else {
        const info = await prisma.deliveryInfo.update({
          where: {
            order_id: payload?.order_id
          },
          data: {
            name: payload?.name,
            contact: payload?.contact
          }
        })
        return service_success(info)
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async DeliveryDate(payload: { zipcode: any }) {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };

    let estimatedDeliveryDate: Date;

    const body = {
      orgPincode: "700064",
      desPincode: payload.zipcode,
    };

    try {
      if (payload?.zipcode) {
        const dtdcResponse = await axios.post(
          "http://smarttrack.ctbsplus.dtdc.com/ratecalapi/PincodeApiCall",
          body,
          { timeout: 2500 }
        );

        const servListDtls = dtdcResponse.data.SERV_LIST_DTLS;
        let highestTat: any = ""
        // console.log("dtdcResponse++++++", dtdcResponse);

        if (dtdcResponse.data) {
          highestTat = servListDtls.reduce((max: number, item: any) => {
            const tat = parseInt(item.TAT, 10);
            return tat > max ? tat : max;
          }, 0);
        }


        const addDaysToDate = (originalDate: Date, days: number): Date => {
          const newDate = new Date(originalDate);
          newDate.setDate(newDate.getDate() + days);
          return newDate;
        };

        return (estimatedDeliveryDate = new Date(addDaysToDate(now, highestTat)));
        // estimatedDeliveryDate = deliveryDate.toLocaleDateString("en-US", options);
      } else {
        return false
      }
    } catch (error) {
      console.error("Error in DeliveryDate:", error);
      return null;
    }

    // return estimatedDeliveryDate;
  }
  // async DeliveryDay(payload: { zipcode: any }) {
  //   const body = {
  //     orgPincode: "700064",
  //     desPincode: payload.zipcode,
  //   };

  //   try {
  //     const dtdcResponse = await axios.post(
  //       "http://smarttrack.ctbsplus.dtdc.com/ratecalapi/PincodeApiCall",
  //       body
  //     );

  //     const servListDtls = dtdcResponse.data.SERV_LIST_DTLS;
  //     const highestTat = servListDtls.reduce((max: number, item: any) => {
  //       const tat = parseInt(item.TAT, 10);
  //       return tat > max ? tat : max;
  //     }, 0);
  //     return highestTat;
  //   } catch (error) {
  //     console.error("Error in DeliveryDate:", error);
  //   }
  // }

  // order note service
  async createOrderNoteService(payload: {
    orderId: number;
    customer_note: boolean;
    note: string;
    created_at: string;
  }) {
    try {
      let customer_note = payload?.customer_note
        ? payload?.customer_note
        : false;

      let res = null;
      if (customer_note) {
        let orderData = await prisma.order.findFirst({
          where: {
            id: payload?.orderId,
          },
          select: {
            id: true,
            customer_id: true,
          },
        });

        let userId = orderData?.customer_id;

        res = await prisma.order_notes.create({
          data: {
            order_id: payload?.orderId,
            user_id: userId,
            note: `${payload?.note}`,
            created_at: payload?.created_at
              ? new Date(payload?.created_at)
              : new Date(),
          },
        });
      } else {
        res = await prisma.order_notes.create({
          data: {
            order_id: payload?.orderId,
            note: `${payload?.note}`,
            created_at: payload?.created_at
              ? new Date(payload?.created_at)
              : new Date(),
          },
        });
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getOrderNotesByIdService(payload: { orderId: number }) {
    try {
      let res = await prisma.order_notes.findMany({
        where: {
          order_id: payload?.orderId,
        },
        select: {
          id: true,
          note: true,
          created_at: true,
          order_id: true,
          user_id: true,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateMultipleOrderStatusService(payload: {
    order_ids: [];
    status: string;
  }) {
    try {
      let totalOrderUpdated = 0;

      if (payload?.order_ids && payload?.order_ids?.length) {
        for (let order_id of payload?.order_ids) {
          const res = await prisma.orderState.findFirst({
            where: {
              title: payload?.status,
            },
            select: {
              id: true,
            },
          });

          if (res && res?.id) {
            let checkOrder = await prisma.order.count({
              where: {
                id: order_id,
              },
            });

            if (checkOrder) {
              let checkOrderStatus = await prisma.order.findFirst({
                where: {
                  id: order_id,
                },
                select: {
                  order_status: true,
                },
              });

              // if (deleteOrderStatus?.id && deleteOrderItem?.count) {
              if (checkOrderStatus?.order_status != null) {
                let orderUpdate = await prisma.order_status.update({
                  where: {
                    order_id: order_id,
                  },
                  data: {
                    order_status_id: res?.id,
                  },
                });

                if (orderUpdate?.id) {
                  totalOrderUpdated++;
                }
              }
            }
          }
          // }
        }
      }

      return service_success({ total_deleted_item: totalOrderUpdated });
    } catch (error) {
      return service_error(error);
    }
  }

  async deleteMultipleOrderServiceForce(payload: { order_ids: [] }) {
    try {
      let totalOrderDeleted = 0;

      if (payload?.order_ids && payload?.order_ids?.length) {
        for (let order_id of payload?.order_ids) {
          await prisma.adminLog.create({
            data: {
              note: `Order deleted by admin. id: #(${order_id})`,
              field: "order",
              status: "deleted"
            }
          })
          let orderItemData = await prisma.order_item.findMany({
            where: {
              order_id: order_id,
            },
            select: {
              order_item_id: true,
            },
          });

          if (orderItemData && orderItemData?.length) {
            for (let item of orderItemData) {
              let deleteProductLookup =
                await prisma.order_product_lookup.delete({
                  where: {
                    order_item_id: item?.order_item_id,
                  },
                });
            }
          }

          let deleteOrderItem = await prisma.order_item.deleteMany({
            where: {
              order_id: order_id,
            },
          });

          let checkOrderWallet = await prisma.orderWallet.count({
            where: {
              order_id: order_id,
            },
          });

          if (checkOrderWallet) {
            let deleteOrderWallet = await prisma.orderWallet.deleteMany({
              where: {
                order_id: order_id,
              },
            });
          }

          let deleteOrderNotes = await prisma.order_notes.deleteMany({
            where: {
              order_id: order_id,
            },
          });

          let deleteOrderawb = await prisma.order_awb_numbers.deleteMany({
            where: {
              order_id: order_id,
            },
          });
          let deleteinvoiceTracker = await prisma.invoiceTracker.deleteMany({
            where: {
              order_id: order_id,
            },
          });
          let deleorderDevice = await prisma.orderDevice.deleteMany({
            where: {
              order_id: order_id,
            },
          });
          let checkOrderStatus = await prisma.order_status.count({
            where: {
              order_id: order_id,
            },
          });

          if (checkOrderStatus) {
            let deleteOrderStatus = await prisma.order_status.delete({
              where: {
                order_id: order_id,
              },
            });
          }

          // if (deleteOrderStatus?.id && deleteOrderItem?.count) {
          let orderDelete = await prisma.order.delete({
            where: {
              id: order_id,
            },
          });

          if (orderDelete?.id) {
            totalOrderDeleted++;
          }
          // }
        }
      }

      return service_success({ total_deleted_item: totalOrderDeleted });
    } catch (error) {
      return service_error(error);
    }
  }

  async deleteMultipleOrderService(payload: { order_ids: number[] }) {
    try {
      let totalOrderDeleted = 0;
      const skippedOrders: number[] = [];

      if (payload?.order_ids?.length) {
        for (const order_id of payload?.order_ids) {
          const orderPlacedInGenesys = await prisma.order_status.findFirst({
            where: {
              order_id,
              AND: [
                { genesys_responce: { not: null } },
                { genesys_responce: { not: "" } },
              ],
            },
          });

          if (orderPlacedInGenesys) {
            skippedOrders.push(order_id);
            continue;
          }

          await prisma.order.update({
            where: { id: order_id },
            data: { isDeleted: true },
          });

          totalOrderDeleted += 1;
        }
      }
      if (skippedOrders.length > 0) {
        return service_error(`${totalOrderDeleted} orders deleted. ${skippedOrders.length} skipped because they were placed in Genesys.`);
      }

      return service_success({
        total_deleted_item: totalOrderDeleted,
        skipped_orders: skippedOrders,
      });
    } catch (error) {
      return service_error(error);
    }
  }

  async deleteOrderNoteService(payload: { orderId: number; noteId: number }) {
    try {
      let res = await prisma.order_notes.delete({
        where: {
          order_id: payload?.orderId,
          id: payload?.noteId,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // ########### send email #########
  async sendOrderEmailService(payload: { orderId: number; emailType: string }) {
    try {
      const options: any = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };

      let res = null;
      let message =
        payload?.emailType == "processing_order"
          ? "Your Order is processing"
          : payload?.emailType == "completed_order"
            ? "Your Order is completed"
            : payload?.emailType == "cancel_order"
              ? "Your Order is canceled"
              : "";

      if (payload?.emailType === "customer_invoice") {
        // res = await prisma.order_status.findFirst({
        //     where: {
        //         order_id: payload?.orderId
        //     },
        //     select: {
        //         id: true,
        //         order_id: true,
        //         order: {
        //             select: {
        //                 id: true,
        //                 user: {
        //                     select: {
        //                         id: true,
        //                         email: true
        //                     }
        //                 }
        //             }
        //         }
        //     }
        // });

        res = await prisma.order.findUnique({
          where: {
            id: payload?.orderId,
          },
          select: {
            id: true,
            order_items: {
              select: {
                pink_id: false,
                order_product_lookup: {
                  include: {
                    product: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                    // variation: true
                  },
                },
              },
            },
            order_status: {
              select: {
                order_status: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
                shipping_total: true,
                net_total: true,
                total_sales: true,
                payment_method: true,
                date_created: true,
                billing: true,
              },
            },
            // order_wallet: {
            //   select: {
            //     id: true,
            //     amount: true,
            //   },
            // },
            user: {
              select: {
                id: true,
                username: true,
                first_name: true,
                last_name: true,
                display_name: true,
                email: true,
              },
            },
          },
        });

        let walletData = await prisma.orderWallet.findFirst({
          where: {
            order_id: payload?.orderId
          },
          select: {
            id: true,
            amount: true,
          }
        })
        // // Create a new PDF document
        // const doc = new PDFDocument();

        // // Pipe the PDF output to the response
        // // res.setHeader('Content-Type', 'application/pdf');
        // // res.setHeader('Content-Disposition', 'attachment; filename="example.pdf"');
        // // doc.pipe(res);

        // // Add content to the PDF document
        // doc.fontSize(24).text('Order PDF', { align: 'center' });
        // doc.moveDown();
        // // doc.fontSize(16).text('This is an example PDF generated using pdfkit.', { align: 'center' });

        // // Finalize the PDF document
        // doc.end();

        // // Convert the PDFDocument to a Buffer
        // const pdfBuffer = await streamToBuffer(doc);

        // console.log('PDF generated and sent successfully!');

        let to: any =
          res && res?.id && res?.user?.email ? res?.user?.email : "";
        // let to: any = 'supratimneogi1997@gmail.com';
        // let to: any = 'milan@altisinfonet.in';

        if (res != null && res?.id) {
          if (to === "") {
            return service_error("User email isn't available!");
          } else {
            let orderItems = ``;
            for (let item of res?.order_items) {
              orderItems += `<tr>
                            <td>${item?.order_product_lookup?.product?.name}</td>
                            <td>${item?.order_product_lookup?.p_qty}</td>
                            <td>₹${(+(item?.order_product_lookup?.p_net_revenue)).toFixed(2)}</td>
                            </tr>`;
            }

            let customerBillingAddress = res?.order_status?.billing ? JSON.parse(res?.order_status?.billing) : "";
            let customerShippingAddress = res?.order_status?.shipping ? JSON.parse(res?.order_status?.shipping) : ""
            let orderDateinDay = res?.order_status?.date_created?.toLocaleDateString("en-US", options);
            const order_update_message = orderUpdateMessage(res?.order_status?.order_status?.title)
            let orData = {
              order_update_message: order_update_message,
              billing_address: customerBillingAddress,
              shipping_address: customerShippingAddress,
              user_name: `${res?.user?.first_name} ${res?.user?.last_name}`,
              order_id: `#${res?.id}`,
              order_date: orderDateinDay,
              order_status: `${res?.order_status?.order_status?.title}`,
              order_items: orderItems,
              payment_method: `${res?.order_status?.payment_method}`,
              item_subtotal: `₹${(+(res?.order_status?.net_total)).toFixed(2)}`,
              shipping_total: `₹${res?.order_status?.shipping_total}`,
              wallet_total: `₹${res?.order_wallet == null ? 0 : res?.order_wallet?.amount
                }`,
              total: `₹${(+(res?.order_status?.total_sales)).toFixed(2)}`,
            };

            // Example HTML content
            // const templatePath = './services/email_templates/orderEmailTemplate.html';
            // let templateContent = await fs.readFile(templatePath, 'utf-8');

            // const pdf = await htmlPdf.create(templateContent);
            // const buffer = pdf.toBuffer();
            // const pdf = await createPdf(htmlContent);
            // await pdf.toFile(outputPath);
            console.log("User Email:::::::::::::", to);

            orderSendEmail(to, orData, "customer_invoice");
            // console.log("send email 5");

            // orderSendEmail(to, orData, pdfBuffer);

            // sendEmailToCustomer(
            //     to,
            //     subject,
            //     `
            // <div>
            //     <h4>Order Details</h4>
            //     <b>Order Number: </b>${payload?.orderId}<br />
            //     <b> Message: </b> ${message} <br/>
            // </div>
            // <div>
            // `
            // )

            let orderData = await prisma.order.findFirst({
              where: {
                id: payload?.orderId,
              },
              select: {
                id: true,
                customer_id: true,
              },
            });

            let userId = orderData?.customer_id;

            await prisma.order_notes.create({
              data: {
                order_id: payload?.orderId,
                created_at: new Date(),
                user_id: userId,
                note: "Customer Invoice & Order Details manually sent.",
              },
            });

            return service_success(res);
          }
        } else {
          return service_error("something went to be wrong!");
        }
      } else {
        // res = await prisma.order_status.findFirst({
        //     where: {
        //         order_id: payload?.orderId
        //     },
        //     select: {
        //         id: true,
        //         order_id: true,
        //         order: {
        //             select: {
        //                 id: true,
        //                 user: {
        //                     select: {
        //                         id: true,
        //                         email: true
        //                     }
        //                 }
        //             }
        //         }
        //     }
        // });

        res = await prisma.order.findUnique({
          where: {
            id: payload?.orderId,
          },
          select: {
            id: true,
            order_items: {
              select: {
                pink_id: false,
                order_product_lookup: {
                  include: {
                    product: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                    // variation: true
                  },
                },
              },
            },
            order_status: {
              select: {
                order_status: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
                shipping_total: true,
                net_total: true,
                total_sales: true,
                payment_method: true,
                date_created: true,
                billing: true,
                shipping: true
              },
            },
            // order_wallet: {
            //   select: {
            //     id: true,
            //     amount: true,
            //   },
            // },
            user: {
              select: {
                id: true,
                username: true,
                first_name: true,
                last_name: true,
                display_name: true,
                email: true,
              },
            },
          },
        });
        //console.log('res is --------->>>>>>',res)
        let walletData = await prisma.orderWallet.findFirst({
          where: {
            order_id: payload?.orderId
          },
          select: {
            id: true,
            amount: true,
          }
        })
        //console.log('walletdata is --------->>>>>>>',walletData)

        let to: any =
          res && res?.id && res?.user?.email ? res?.user?.email : "";
        // let to: any = 'supratimneogi1997@gmail.com';
        // let to: any = 'milan@altisinfonet.in';
        // let subject = "Order Update";

        if (res != null && res?.id) {
          if (to === "") {
            return service_error("User email isn't available!");
          } else {
            if (payload?.emailType === "completed_order") {
              // Example HTML content
              // const templatePath = './services/email_templates/orderEmailTemplate.html';
              // let templateContent = await fs.readFile(templatePath, 'utf-8');

              // const pdf = await htmlPdf.create(templateContent);
              // const buffer = pdf.toBuffer();
              // const pdf = await createPdf(htmlContent);
              // await pdf.toFile(outputPath);
              let res2 = await prisma.order_status.update({
                where: {
                  order_id: payload?.orderId,
                },
                data: {
                  order_status: {
                    connect: {
                      id: 4,
                    },
                  },
                },
              });
              console.log(
                "order status updated successfully!~!~!~!~!~!~!~!~!-->"
              );

              // let order_status = res?.order_status?.order_status?.title;
              // orData = {
              //   ...orData,
              //   order_status:`${order_status}`
              // } as any;
              let res3 = await prisma.order.findUnique({
                where: {
                  id: payload?.orderId,
                },
                select: {
                  id: true,
                  order_items: {
                    select: {
                      pink_id: false,
                      order_product_lookup: {
                        include: {
                          product: {
                            select: {
                              id: true,
                              name: true,
                            },
                          },
                          // variation: true
                        },
                      },
                    },
                  },
                  order_status: {
                    select: {
                      order_status: {
                        select: {
                          id: true,
                          title: true,
                        },
                      },
                      shipping_total: true,
                      net_total: true,
                      total_sales: true,
                      payment_method: true,
                      date_created: true,
                      billing: true,
                    },
                  },
                  // order_wallet: {
                  //   select: {
                  //     id: true,
                  //     amount: true,
                  //   },
                  // },
                  user: {
                    select: {
                      id: true,
                      username: true,
                      first_name: true,
                      last_name: true,
                      display_name: true,
                      email: true,
                    },
                  },
                },
              });

              let walletData = await prisma.orderWallet.findFirst({
                where: {
                  order_id: payload?.orderId
                },
                select: {
                  id: true,
                  amount: true,
                }
              })

              if (res3?.order_items) {
                let orderItems = ``;
                for (let item of res3?.order_items) {
                  orderItems += `<tr>
                            <td>${item?.order_product_lookup?.product?.name}</td>
                            <td>${item?.order_product_lookup?.p_qty}</td>
                            <td>₹${(+(item?.order_product_lookup?.p_net_revenue)).toFixed(2)}</td>
                            </tr>`;
                }

                let customerBillingAddress = res?.order_status?.billing ? JSON.parse(res?.order_status?.billing) : "";
                let customerShippingAddress = res?.order_status?.shipping ? JSON.parse(res?.order_status?.shipping) : ""
                let orderDateinDay = res?.order_status?.date_created?.toLocaleDateString("en-US", options);
                const order_update_message = orderUpdateMessage(res3?.order_status?.order_status?.title)
                let orData = {
                  order_update_message: order_update_message,
                  billing_address: customerBillingAddress,
                  shipping_address: customerShippingAddress,
                  user_name: `${res3?.user?.first_name} ${res?.user?.last_name}`,
                  order_id: `#${res3?.id}`,
                  order_date: orderDateinDay,
                  order_status: `${res3?.order_status?.order_status?.title}`,
                  order_items: orderItems,
                  payment_method: `${res3?.order_status?.payment_method}`,
                  item_subtotal: `₹${(+(res3?.order_status?.net_total)).toFixed(2)}`,
                  shipping_total: `₹${res3?.order_status?.shipping_total}`,
                  wallet_total: `₹${walletData == null ? 0 : walletData?.amount
                    }`,
                  total: `₹${(+(res3?.order_status?.total_sales)).toFixed(2)}`,
                };
                // console.log("orData----------------", orData);

                orderSendEmail(to, orData, "completed_order");
                // console.log("send email 6");
              }
              // orderSendEmail(to, orData, pdfBuffer);
            } else {
              let orderItems = ``;
              for (let item of res?.order_items) {
                orderItems += `<tr>
                            <td>${item?.order_product_lookup?.product?.name}</td>
                            <td>${item?.order_product_lookup?.p_qty}</td>
                            <td>₹${(+(item?.order_product_lookup?.p_net_revenue)).toFixed(2)}</td>
                            </tr>`;
              }

              let customerBillingAddress = res?.order_status?.billing ? JSON.parse(res?.order_status?.billing) : "";
              let customerShippingAddress = res?.order_status?.shipping ? JSON.parse(res?.order_status?.shipping) : ""
              let orderDateinDay = res?.order_status?.date_created?.toLocaleDateString("en-US", options);
              const order_update_message = orderUpdateMessage(res?.order_status?.order_status?.title)
              let orData = {
                order_update_message: order_update_message,
                billing_address: customerBillingAddress,
                shipping_address: customerShippingAddress,
                user_name: `${res?.user?.first_name} ${res?.user?.last_name}`,
                order_id: `#${res?.id}`,
                order_date: orderDateinDay,
                order_status: `${res?.order_status?.order_status?.title}`,
                order_items: orderItems,
                payment_method: `${res?.order_status?.payment_method}`,
                item_subtotal: `₹${(+(res?.order_status?.net_total)).toFixed(2)}`,
                shipping_total: `₹${res?.order_status?.shipping_total}`,
                wallet_total: `₹${res?.order_wallet == null ? 0 : res?.order_wallet?.amount
                  }`,
                total: `₹${(+(res?.order_status?.total_sales)).toFixed(2)}`,
              };
              orderSendEmail(to, orData, "");
              // console.log("send email 7");
            }

            // sendEmailToCustomer(
            //     to,
            //     subject,
            //     `
            // <div>
            //     <h4>Order Details</h4>
            //     <b>Order Number: </b>${payload?.orderId}<br />
            //     <b> Message: </b> ${message} <br/>
            // </div>
            // <div>
            // `
            // )

            let orderData = await prisma.order.findFirst({
              where: {
                id: payload?.orderId,
              },
              select: {
                id: true,
                customer_id: true,
              },
            });

            let userId = orderData?.customer_id;

            await prisma.order_notes.create({
              data: {
                order_id: payload?.orderId,
                created_at: new Date(),
                user_id: userId,
                note:
                  payload?.emailType == "processing_order"
                    ? "Processing order email notification manually sent."
                    : payload?.emailType == "completed_order"
                      ? "Completed order email notification manually sent."
                      : payload?.emailType == "cancel_order"
                        ? "Cancelled order email notification manually sent."
                        : "",
              },
            });

            return service_success(res);
          }
        } else {
          return service_error("something went to be wrong!");
        }
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async sendOnlinePaymentOrderMailWithWA(payload: { orderId: any }) {
    try {
      const options: any = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };
      let res = await prisma.order.findUnique({
        where: {
          id: payload?.orderId,
        },
        select: {
          id: true,
          order_items: {
            select: {
              pink_id: false,
              order_product_lookup: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                  // variation: true
                },
              },
            },
          },
          order_status: {
            select: {
              order_status: {
                select: {
                  id: true,
                  title: true,
                },
              },
              shipping_total: true,
              net_total: true,
              total_sales: true,
              payment_method: true,
              date_created: true,
              billing: true,
              shipping: true,
            },
          },
          // order_wallet: {
          //   select: {
          //     id: true,
          //     amount: true,
          //   },
          // },
          user: {
            select: {
              id: true,
              username: true,
              first_name: true,
              last_name: true,
              display_name: true,
              email: true,
              phone_no: true,
            },
          },
        },
      });
      let walletData = await prisma.orderWallet.findFirst({
        where: {
          order_id: payload?.orderId
        },
        select: {
          id: true,
          amount: true,
        }
      })

      let to: any = res && res?.id && res?.user?.email ? res?.user?.email : "";
      // let to: any = 'supratimneogi1997@gmail.com';
      // let to: any = 'milan@altisinfonet.in';

      if (res != null && res?.id) {
        if (to === "") {
          return service_error("User email isn't available!");
        } else {
          let orderItems = ``;
          for (let item of res?.order_items) {
            orderItems += `<tr style="border: 1px solid black;">
                            <td style="padding: 2px 4px;">${item?.order_product_lookup?.product?.name}</td>
                            <td style="padding: 2px 4px;">${item?.order_product_lookup?.p_qty}</td>
                            <td style="padding: 2px 4px;">₹${(+(item?.order_product_lookup?.p_net_revenue)).toFixed(2)}</td>
                          </tr>`;
          }

          let customerBillingAddress = res?.order_status?.billing ? JSON.parse(res?.order_status?.billing) : "";
          let customerShippingAddress = res?.order_status?.shipping ? JSON.parse(res?.order_status?.shipping) : ""
          let orderDateinDay = res?.order_status?.date_created?.toLocaleDateString("en-US", options);
          const order_update_message = orderUpdateMessage(res?.order_status?.order_status?.title)
          let orData = {
            order_update_message: order_update_message,
            billing_address: customerBillingAddress,
            shipping_address: customerShippingAddress,
            user_name: `${res?.user?.first_name} ${res?.user?.last_name}`,
            order_id: `#${res?.id}`,
            order_date: orderDateinDay,
            order_status: `${res?.order_status?.order_status?.title}`,
            order_items: orderItems,
            payment_method: `${res?.order_status?.payment_method}`,
            item_subtotal: `₹${(+(res?.order_status?.net_total)).toFixed(2)}`,
            shipping_total: `₹${res?.order_status?.shipping_total}`,
            wallet_total: `₹${walletData == null ? 0 : walletData?.amount
              }`,
            total: `₹${(+(res?.order_status?.total_sales)).toFixed(2)}`,
            // site_logo: `${process.env.BASE_PATH}/${}`
          };
          //console.log('orData is -------------------------------->', orData)

          orderSendEmail(to, orData, "customer_invoice");
          // console.log("send email 8");

          // send whatsapp message
          // let Pnumber: any =
          //   res && res?.id && res?.user?.phone_no ? res?.user?.phone_no : "";

          // if (Pnumber != "") {
          //   let fetchPdf = await orderWASendEmail(orData);
          // const _otpWpSeeting = await getAdminSettingMeta("_ORDERTEMPLATE");
          // if (_otpWpSeeting) {
          //   let template = _otpWpSeeting?.value?.split("#")[0];
          //   let lang_code = _otpWpSeeting?.value?.split("#")[1];
          //   if (template && lang_code) {
          //     // if (fetchPdf?.success == true) {
          //     //   // 8777087255
          //     //   await sendWpOrderMessage(
          //     //     Pnumber,
          //     //     `${res?.user?.first_name} ${res?.user?.last_name}`,
          //     //     template,
          //     //     lang_code,
          //     //     "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg",
          //     //     fetchPdf?.buffer
          //     //   );
          //     // } else {
          //     //   await sendWpOrderMessage(
          //     //     Pnumber,
          //     //     `${res?.user?.first_name} ${res?.user?.last_name}`,
          //     //     template,
          //     //     lang_code,
          //     //     "https://www.pinkpaws.co.in/wp-content/uploads/2023/09/desktop-playtime-banner.jpg",
          //     //     null
          //     //   );
          //     // }
          //   }
          // }
          // }

          return service_success(res);
        }
      }
      // else {
      //     return service_error("something went to be wrong!")
      // }
    } catch (error) {
      return service_error(error);
    }
  }

  async getPdfService(payload: { orderId: number; pdfType: string }) {
    try {
      if (payload.pdfType === "invoice") {
        console.log("pdfType-:+:-:+:-:+:-->", payload.pdfType);

        const prisma1 = prisma.$extends({
          result: {
            theamOptions: {
              site_logo: {
                needs: { site_logo: true },
                compute(data) {
                  if (data.site_logo) {
                    return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`;
                  } else {
                    return ``;
                  }
                },
              },
            },
          },
        });

        let companyAddress = await prisma1.theamOptions.findFirst({
          select: {
            id: true,
            site_logo: true,
            site_name: true,
            support_email: true,
            office_address: true,
            warehouse_address: true,
            office_branch: true,
            office_gstin: true,
            office_pan: true,
          },
        });

        const res = await prisma.order.findUnique({
          where: {
            id: payload?.orderId,
          },
          select: {
            id: true,
            order_items: {
              select: {
                pink_id: false,
                order_product_lookup: {
                  include: {
                    product: {
                      select: {
                        pink_id: true,
                        id: true,
                        name: true,
                        regular_price: true,
                        sale_price: true,
                        itemCode: true,
                        hsn: {
                          select: {
                            id: true,
                            hsn_no: true,
                            gst_percentage: true,
                          },
                        },
                      },
                    },
                    variation: {
                      select: {
                        pink_id: true,
                        id: true,
                        regular_price: true,
                        sale_price: true,
                        itemCode: true,
                      },
                    },
                  },
                },
              },
            },
            order_status: {
              select: {
                order_status: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
                num_items_slod: true,
                shipping_total: true,
                net_total: true,
                total_sales: true,
                payment_method: true,
                coupon_id: true,
                date_created: true,
                billing: true,
                shipping: true,
                genesys_responce: true,
                genesys_return_responce: true,
                coupon_metadata: true,
                store_location: {
                  select: {
                    state: true,
                    GSTIN: true,
                  },
                },
              },
            },
            InvoiceTracker: {
              select: {
                invoice_no: true,
                FY: true,
              },
            },
            DeliveryInfo: {
              select: {
                name: true,
                contact: true,
              }
            },
            // order_wallet: {
            //   select: {
            //     id: true,
            //     amount: true,
            //   },
            // },
            user: {
              select: {
                id: true,
                username: true,
                first_name: true,
                last_name: true,
                display_name: true,
                email: true,
              },
            },
          },
        });

        let orderWalletData = await prisma.orderWallet.findFirst({
          where: {
            order_id: payload?.orderId
          },
          select: {
            id: true,
            amount: true,
          }
        })

        let paidBywallet = orderWalletData?.amount
          ? orderWalletData?.amount
          : 0.0;

        const giftcardWalletData = await prisma.giftcardTransaction.findFirst({
          where: {
            order_id: payload?.orderId,
          },
          select: {
            amount: true,
          },
        });

        let paidBygiftcard = giftcardWalletData?.amount
          ? +giftcardWalletData?.amount.toFixed(2)
          : 0.0;
        let originalDateString: any = res?.order_status?.date_created;
        const dateObject = new Date(originalDateString);
        let couponDiscountAmount: number = 0;

        // Define options for formatting
        const options: any = {
          day: "2-digit",
          month: "short",
          year: "numeric",
        };

        // Format the date
        const formattedDate = dateObject.toLocaleDateString("en-GB", options);
        let orData = null;
        let taxable_amount = 0;
        let totalTax = 0;
        if (res != null && res?.id) {
          let orderItems = ``;
          let count = 1;
          let total_sales = res.order_status?.total_sales
            ? +res.order_status?.total_sales
            : 0;
          let net_total = res.order_status?.net_total
            ? +res.order_status?.net_total
            : 0;
          let payment_method = res.order_status?.payment_method.toLowerCase();
          let item_sold = res.order_status?.num_items_slod
            ? res.order_status?.num_items_slod
            : 1;
          let shipping_total = res?.order_status?.shipping_total
            ? res.order_status?.shipping_total
            : 0;
          let shipping_charges = +(+shipping_total / item_sold).toFixed(2);
          let coupon_metadata = res?.order_status?.coupon_metadata ? JSON.parse(res?.order_status?.coupon_metadata) : "";
          for (let item of res?.order_items) {
            // let itemCode = `PP32193`
            // let Batch = `V41630402H`
            let itemCode = item?.order_product_lookup?.product?.itemCode ?? "";
            let Batch = item?.order_product_lookup?.batch ?? "";
            let pink_id = item?.order_product_lookup?.product?.pink_id;
            let name = item?.order_product_lookup?.product?.name;
            let p_qty = item?.order_product_lookup?.p_qty
              ? item?.order_product_lookup?.p_qty
              : 0;

            let gstRate = item?.order_product_lookup?.product?.hsn
              ?.gst_percentage
              ? item?.order_product_lookup?.product?.hsn?.gst_percentage
              : 0;
            let variation_regular_price = 0;
            let variation_sales_price = 0;
            let product_regular_price = 0;
            let product_sales_price = 0;

            if (item?.order_product_lookup?.variation_id) {
              variation_regular_price = item?.order_product_lookup?.variation
                ?.regular_price
                ? +item?.order_product_lookup?.variation?.regular_price
                : 0;
              variation_sales_price = item?.order_product_lookup?.variation
                ?.sale_price
                ? +item?.order_product_lookup?.variation?.sale_price
                : variation_regular_price;
            } else {
              product_regular_price = item?.order_product_lookup?.product
                ?.regular_price
                ? item?.order_product_lookup?.product?.regular_price
                : 0;
              product_sales_price = item?.order_product_lookup?.product
                ?.sale_price
                ? +item?.order_product_lookup?.product?.sale_price
                : product_regular_price;
            }

            let regular_price = variation_regular_price
              ? variation_regular_price
              : product_regular_price;
            let sale_price = variation_sales_price
              ? variation_sales_price
              : product_sales_price;
            let price = sale_price ? sale_price : regular_price;

            let promoDiscountAmt = item?.order_product_lookup
              ?.promotional_discount_amount
              ? item?.order_product_lookup?.promotional_discount_amount
              : 0;
            let promoDiscountQty = item?.order_product_lookup
              ?.promotional_discount_applicable_qty
              ? item?.order_product_lookup?.promotional_discount_applicable_qty
              : 0;
            let p_net_revenue = item?.order_product_lookup?.p_net_revenue
              ? Number(item?.order_product_lookup?.p_net_revenue)
              : 0;

            let p_gross_revenue = item?.order_product_lookup?.p_gross_revenue
              ? Number(item?.order_product_lookup?.p_gross_revenue)
              : 0;
            let preTaxRate = p_gross_revenue

            let p_gross_revenue2 = +p_gross_revenue;
            const unit_discount = +(Math.abs(p_gross_revenue - p_net_revenue)).toFixed(2)
            const discount = unit_discount + Number(promoDiscountAmt)

            const product_total = preTaxRate - discount
            // console.log("p_gross_revenue2++++++++>>>>", p_gross_revenue2);
            let total = 0;
            //  else if (couponType == "fixed") {
            //   couponAmount = parseFloat(couponData?.general?.amount || '')
            //     ? +(couponData?.general?.amount || '')
            //     : 0;
            //   couponDiscountAmount = couponAmount;
            // }
            // console.log("p_net_revenue=====>>>", p_net_revenue);

            // let preTaxRate = ((+p_net_revenue * 100) / (gstRate + 100)).toFixed(2);
            // console.log("sale_price=====>>>", sale_price);

            console.log("preTaxRate=====>>>", preTaxRate);

            let totalAmount = +(+p_net_revenue * p_qty).toFixed(2);
            // console.log("taxableValue++++++>>>>>", taxableValue);

            // let gstAmount = +((taxableValue * gstRate) / 100);
            let taxableValue = +(totalAmount / (1 + gstRate / 100)).toFixed(2);
            let gstAmount = totalAmount - taxableValue;
            let cgstRate = 0;
            let sgstRate = 0;
            let cgstAmount = 0;
            let sgstAmount = 0;
            let igstRate = 0;
            let igstAmount = 0

            let subtotal = Math.round(taxableValue + gstAmount); //+((+p_net_revenue) * (+p_qty)).toFixed(2)
            // console.log("subtotal++++++>>>>>", subtotal);
            // taxable_amount = taxableValue

            let store_location_state = res?.order_status?.store_location?.state.toLowerCase() || "WEST BENGAL"
            // console.log("store_location_state++++++>>>>>", store_location_state);
            const shipping_address = res?.order_status?.shipping
              ? JSON.parse(res?.order_status?.shipping)
              : null;
            const user_shipping_state = shipping_address?.state.toLowerCase()

            if ((store_location_state.toLocaleLowerCase()) === user_shipping_state.toLocaleLowerCase()) {
              cgstRate = +gstRate / 2;
              sgstRate = cgstRate;
              cgstAmount = +(+gstAmount / 2).toFixed(2);
              sgstAmount = cgstAmount;
              // igstRate = 0;
              // igstAmount = 0
            }
            else {
              // cgstRate = 0;
              // sgstRate = 0;
              // cgstAmount = 0;
              // sgstAmount = 0;
              igstRate = gstRate;
              igstAmount = +gstAmount.toFixed(2)
            }

            if (promoDiscountAmt) {
              p_net_revenue = +p_gross_revenue2;
              // console.log("p_net_revenue=====>>>", p_net_revenue);

              const couponId = res?.order_status?.coupon_id;
              if (couponId !== null) {
                let couponData = await prisma.couponMetaData.findFirst({
                  where: { coupon_id: couponId },
                  select: {
                    general: { select: { amount: true, type: true } },
                  },
                });

                const couponType = couponData?.general?.type;
                let couponAmount: number = 0;
                // if (couponType === "parsentage") {
                //   couponAmount = parseFloat(couponData?.general?.amount || "")
                //     ? +(couponData?.general?.amount || "")
                //     : 0;
                //   for (let i = 0; i < p_qty; i++) {
                //     if (i < +promoDiscountQty) {
                //       let discountOnPromoItem =
                //         ((+p_gross_revenue - +promoDiscountAmt) *
                //           couponAmount) /
                //         100;
                //       couponDiscountAmount += discountOnPromoItem;
                //     } else {
                //       let discountOnNonPromoItem =
                //         (+p_gross_revenue * couponAmount) / 100;
                //       couponDiscountAmount =
                //         couponDiscountAmount + discountOnNonPromoItem;
                //     }
                //   }
                //   couponDiscountAmount += +promoDiscountAmt;
                //   couponDiscountAmount = +couponDiscountAmount.toFixed(2);
                // }
                if (coupon_metadata !== "") {
                  couponDiscountAmount = coupon_metadata?.discountAmount
                }
              }
              // total = +(total_sales).toFixed(2);
              total = +(taxableValue + gstAmount).toFixed(2);
              // console.log("total=======>>>>>",total);
            } else {
              const couponId = res?.order_status?.coupon_id;
              // console.log("couponId=======>>>>>",total);
              if (couponId !== null) {
                // let couponData = await prisma.couponMetaData.findFirst({
                //   where: {
                //     coupon_id: couponId,
                //   },
                //   select: {
                //     general: {
                //       select: {
                //         amount: true,
                //         type: true,
                //       },
                //     },
                //   },
                // });
                let couponData = await prisma.newCoupon.findFirst({
                  where: {
                    id: couponId,
                  },
                  select: {
                    type: true,
                    amount: true,
                  }
                })
                const couponType = couponData?.type;
                // if (couponType == "parsentage") {
                //   couponAmount = couponData?.amount
                //     ? Number(couponData?.amount)
                //     : 0;
                //   couponDiscountAmount = +(
                //     (+p_net_revenue * p_qty * couponAmount) /
                //     100
                //   ).toFixed(2);
                // } else {
                //   couponDiscountAmount = Number(couponData?.amount)
                // }
                if (coupon_metadata !== "") {
                  couponDiscountAmount = coupon_metadata?.discountAmount
                }
              }
              total = +(total_sales).toFixed(2);
              // console.log("couponDiscountAmount------>>>>>",couponDiscountAmount);
              // console.log("total------>>>>>", total);
            }

            let codAmount = 0;
            if (payment_method === "cod") {
              codAmount = parseFloat((+total_sales).toFixed(2));
            } else if (payment_method === "wallet + cod") {
              codAmount = parseFloat((+total_sales).toFixed(2));
            }
            else if (payment_method === "giftcard + cod") {
              codAmount = parseFloat((+total_sales).toFixed(2));
            }
            else if (payment_method === "giftcard + wallet + cod") {
              codAmount = parseFloat((+total_sales).toFixed(2));
            }
            taxable_amount += taxableValue;
            totalTax += +(+gstAmount).toFixed(2);
            let hsn_no = item?.order_product_lookup?.product?.hsn?.hsn_no
              ? item?.order_product_lookup?.product?.hsn?.hsn_no
              : "";
            orderItems += `<tr>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 14px; text-align: center; font-weight: 400; color: #2e2e2e; padding: 4px 5px;">
        ${count++}</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        <p>${name} ${itemCode} /
        ${pink_id}</p>
        <p>Batch: ${Batch}, Qty: ${p_qty}</p>
    </td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${hsn_no}</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${p_qty}</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${preTaxRate}</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
          ${+discount}</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${+product_total}</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${shipping_charges}</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        0</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${taxableValue}</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${sgstAmount} @${sgstRate}%</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${cgstAmount} @${cgstRate}%</td>
        <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${igstAmount} @${igstRate}%</td>
    <td
        style="border: 1px solid rgb(141, 140, 140); font-size: 11px; text-align: left; font-weight: 500; color: #2e2e2e; padding: 4px 5px;">
        ${total}</td>
</tr>`;
          }

          // for (let item of res?.order_items) {
          //     orderItems += `<tr>
          //     <td>${item?.order_product_lookup?.product?.name}</td>
          //     <td>${item?.order_product_lookup?.p_qty}</td>
          //     <td>${item?.order_product_lookup?.p_net_revenue}</td>
          //     </tr>`
          // }

          let customerAddress =
            res &&
              res?.order_status &&
              res?.order_status?.order_status &&
              res?.order_status?.billing
              ? JSON.parse(res?.order_status?.billing)
              : "";
          let additional_discount = Number((Number(couponDiscountAmount) + Number(paidBygiftcard)).toFixed(2))
          let discount_from: string | null = null;
          if (couponDiscountAmount > 0 && paidBygiftcard > 0) {
            discount_from = '(Coupon + Gift Card)';
          } else if (couponDiscountAmount > 0) {
            discount_from = '(Coupon)';
          } else if (paidBygiftcard > 0) {
            discount_from = '(Gift Card)';
          }

          let invoiceTotal = total_sales + paidBywallet
          const inWords = numberToWords.toWords(Math.round(+total_sales));
          const totalInWords: string = inWords
            .split(" ")
            .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");

          // function getFinancialYear(): string {
          //   const now = new Date();
          //   const currentYear = now.getFullYear();
          //   const currentMonth = now.getMonth() + 1;

          //   let startYear: number;
          //   let endYear: number;

          //   if (currentMonth >= 4) {
          //     startYear = currentYear % 100;
          //     endYear = (currentYear + 1) % 100;
          //   } else {
          //     startYear = (currentYear - 1) % 100;
          //     endYear = currentYear % 100;
          //   }
          //   return `${startYear}-${endYear}`;
          // }

          const res1 = res.order_status?.genesys_return_responce;
          // console.log("res1+++++++++++++++", res1);

          let keyword = "";
          if (res1 !== null) {
            keyword = "RI";
          } else {
            keyword = "WC";
          }

          function getFinancialYear(): string {
            const now = new Date();
            const currentYear = now.getFullYear();
            const currentMonth = now.getMonth() + 1;

            let startYear: number;
            let endYear: number;

            if (currentMonth >= 4) {
              startYear = currentYear % 100;
              endYear = (currentYear + 1) % 100;
            } else {
              startYear = (currentYear - 1) % 100;
              endYear = currentYear % 100;
            }
            return `${startYear}-${endYear}`;
          }

          const FY = res.InvoiceTracker?.FY || getFinancialYear();
          const lastInvoice = await prisma.invoiceTracker.findFirst({
            where: { FY },
            orderBy: { id: "desc" },
          });
          let nextNumber;
          if (lastInvoice) {
            nextNumber = parseInt(lastInvoice.invoice_no) + 1;
          } else {
            nextNumber = FY === "24-25" ? 1457 : 1;
          }

          const invoiceNumber = String(nextNumber).padStart(5, "0");
          const invoice_code = res.InvoiceTracker?.invoice_no || invoiceNumber;
          const invoice_no = `${keyword}${FY}-${invoice_code}`;

          const billing_address = res?.order_status?.billing
            ? JSON.parse(res?.order_status?.billing)
            : null;

          const user_name = `${res?.user?.first_name} ${res?.user?.last_name}`.trim();
          const userName = `${billing_address?.first_name} ${billing_address?.last_name}`.trim();
          const name = !user_name ? userName : user_name;
          const contact = res?.DeliveryInfo[0]?.contact;
          const delivery_partner = res?.DeliveryInfo[0]?.name
          // console.log("delivery_info----->>>>", delivery_info);
          const order_update_message = orderUpdateMessage(res?.order_status?.order_status?.title)

          orData = {
            order_update_message: order_update_message,
            customer_address:
              customerAddress != ""
                ? `${customerAddress?.address_1}, ${customerAddress?.city ?? ""}, ${customerAddress?.state ?? ""}, ${customerAddress?.postcode}`
                : "",
            user_name: name,
            order_id: `#${res?.id}`,
            invoice_no: invoice_no,
            order_status: `${res?.order_status?.order_status?.title}`,
            order_items: orderItems,
            channel_invoice_no: "",
            channel_order_no: res?.id,
            customer_gstIn: "",
            Branch: res.order_status?.store_location?.state,
            GSTIN: res.order_status?.store_location?.GSTIN,
            payment_method: `${res?.order_status?.payment_method?.toUpperCase()}`,
            item_subtotal: `₹${res?.order_status?.net_total}`,
            shipping_total: `₹${res?.order_status?.shipping_total}`,
            wallet_total: `₹${paidBywallet || 0}`,
            taxable_amount: `₹${taxable_amount.toFixed(2)}`,
            totalTax: `₹${totalTax.toFixed(2)}`,
            shipping: `₹0`,
            discount_from: discount_from,
            discount: additional_discount != 0 ? `₹${additional_discount}` : `₹0`,
            invoiceTotal: `₹${invoiceTotal}`,
            total_in_words: totalInWords,
            invoiceDate: formattedDate,
            shipping_address: res?.order_status?.shipping
              ? JSON.parse(res?.order_status?.shipping)
              : null,
            billing_address: billing_address,
            delivery_partner: delivery_partner,
            contact: contact
          };
        }

        return service_success({
          companyDetails: companyAddress,
          orderDetails: orData,
        });
      } else if (payload.pdfType === "packing_slip") {
        console.log("pdfType-:+:-:+:-:+:-->", payload.pdfType);

        const prisma1 = prisma.$extends({
          result: {
            theamOptions: {
              site_logo: {
                needs: { site_logo: true },
                compute(data) {
                  if (data.site_logo) {
                    return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`;
                  } else {
                    return ``;
                  }
                },
              },
            },
          },
        });

        let companyAddress = await prisma1.theamOptions.findFirst({
          select: {
            id: true,
            site_logo: true,
            site_name: true,
            support_email: true,
            office_address: true,
            warehouse_address: true,
            office_branch: true,
            office_gstin: true,
          },
        });

        const res = await prisma.order.findUnique({
          where: {
            id: payload?.orderId,
          },
          select: {
            id: true,
            order_items: {
              select: {
                pink_id: false,
                order_product_lookup: {
                  include: {
                    product: {
                      select: {
                        itemCode: true,
                        pink_id: true,
                        id: true,
                        sku: true,
                        name: true,
                        regular_price: true,
                        sale_price: true,
                        hsn: {
                          select: {
                            id: true,
                            hsn_no: true,
                            gst_percentage: true,
                          },
                        },
                      },
                    },
                    variation: {
                      select: {
                        itemCode: true,
                      }
                    }
                  },
                },
              },
            },
            order_status: {
              select: {
                order_status: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
                shipping_total: true,
                net_total: true,
                total_sales: true,
                payment_method: true,
                date_created: true,
                billing: true,
                shipping: true,
              },
            },
            // order_wallet: {
            //   select: {
            //     id: true,
            //     amount: true,
            //   },
            // },
            user: {
              select: {
                id: true,
                username: true,
                first_name: true,
                last_name: true,
                display_name: true,
                email: true,
              },
            },
          },
        });
        let walletData = await prisma.orderWallet.findFirst({
          where: {
            order_id: payload?.orderId
          },
          select: {
            id: true,
            amount: true,
          }
        })
        let originalDateString: any = res?.order_status?.date_created;
        const dateObject = new Date(originalDateString);

        const options: any = {
          day: "2-digit",
          month: "short",
          year: "numeric",
        };

        const formattedDate = dateObject.toLocaleDateString("en-GB", options);
        let orData = null;
        let taxable_amount = 0;
        let totalTax = 0;
        if (res != null && res?.id) {
          let orderItems = ``;
          let count = 1;

          const orderWalletData = await prisma.orderWallet.findFirst({
            where: {
              order_id: payload?.orderId,
            },
            select: {
              amount: true,
            },
          });
          let paidBywallet = orderWalletData?.amount
            ? orderWalletData?.amount
            : 0.0;

          let codAmount = 0;
          let total_sales = res.order_status?.total_sales
            ? +res.order_status?.total_sales
            : 0;

          let paymentMetod = res?.order_status?.payment_method?.toLowerCase();
          if (paymentMetod === "cod") {
            codAmount = parseFloat((+total_sales).toFixed(2));
          } else if (paymentMetod === "wallet + cod") {
            codAmount = parseFloat((+total_sales).toFixed(2));
          }
          else if (paymentMetod === "giftcard + cod") {
            codAmount = parseFloat((+total_sales).toFixed(2));
          }
          else if (paymentMetod === "giftcard + wallet + cod") {
            codAmount = parseFloat((+total_sales).toFixed(2));
          }

          for (let item of res?.order_items) {
            // let itemCode = `PP32193`
            // let Batch = `V41630402H`
            const item_code = item?.order_product_lookup?.variation ? item?.order_product_lookup?.variation?.itemCode : item?.order_product_lookup?.product?.itemCode
            // let name = item?.order_product_lookup?.product?.name
            let p_qty = item?.order_product_lookup?.p_qty
              ? item?.order_product_lookup?.p_qty
              : 0;
            // let p_net_revenue = item?.order_product_lookup?.p_net_revenue ?
            //   item?.order_product_lookup?.p_net_revenue : 0
            // let gstRate = item?.order_product_lookup?.product?.hsn?.gst_percentage ?
            //   item?.order_product_lookup?.product?.hsn?.gst_percentage : 0
            // let preTaxRate = ((+p_net_revenue * 100) / (gstRate + 100)).toFixed(2)
            // let taxableValue = +preTaxRate * +p_qty

            // let gstAmount = ((taxableValue * gstRate) / 100).toFixed(2)
            // let cgstRate = (+gstRate) / 2
            // let sgstRate = cgstRate
            // let cgstAmount = ((+gstAmount) / 2).toFixed(2)
            // let sgstAmount = cgstAmount
            // let total = +p_net_revenue * +p_qty // (taxableValue) + (gstAmount);
            // taxable_amount = taxableValue
            // taxable_amount += taxableValue
            // totalTax += (+gstAmount)
            // let hsn_no = item?.order_product_lookup?.product?.hsn?.hsn_no ?
            // item?.order_product_lookup?.product?.hsn?.hsn_no : ""

            orderItems += ` <tr style="display: table; width: 100%;">
                                <td
                                    style="width: 50%; height: 100%; border-collapse: collapse; border-bottom: 2px solid; border-color: #000; padding: 5px 0 13px 0;">
                                    <div
                                        style="width: 100%; height: 100%; display: flex; flex-direction: column; align-items: start;">
                                        <p
                                            style="margin: 0; font-size: 12px; text-align: center; font-weight: 500; color: #2e2e2e; text-align: start;">
                                            Item code: ${item_code}</p>
                                    </div>
                                </td>
                                <td
                                    style="width: 50%; border-collapse: collapse; border-bottom: 2px solid; border-color: #000; padding: 5px 0 13px 0;">
                                    <div style="width: 100%;">
                                        <p
                                            style="margin: 0; font-size: 12px; text-align: center; font-weight: 500; color: #2e2e2e; text-align: end;">
                                            ${p_qty}</p>
                                    </div>
                                </td>
                            </tr>`;
          }

          // for (let item of res?.order_items) {
          //     orderItems += `<tr>
          //     <td>${item?.order_product_lookup?.product?.name}</td>
          //     <td>${item?.order_product_lookup?.p_qty}</td>
          //     <td>${item?.order_product_lookup?.p_net_revenue}</td>
          //     </tr>`
          // }
          // const customerShip =
          let customerAddress =
            res &&
              res?.order_status &&
              res?.order_status?.order_status &&
              res?.order_status?.billing
              ? JSON.parse(res?.order_status?.billing)
              : "";

          const inWords = numberToWords.toWords(Math.round(+codAmount));
          const totalInWords: string = inWords
            .split(" ")
            .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");

          let customerShipAddress = res?.order_status?.shipping
            ? JSON.parse(res?.order_status?.shipping)
            : null;
          // console.log("customerShipAddress:::::::::::::::::::::::::", customerShipAddress);

          // const zipRegex = /\b\d{6}\b/;
          // const zipMatch = customerShipAddress?.match(zipRegex);
          // const zip = zipMatch ? zipMatch[0] : null;
          // let shipping_address = customerShipAddress?.replace(zipRegex, '') // Remove phone number
          // .replace(/,\s*,/, ',')  // Remove empty comma sequences
          // .trim();
          const order_update_message = orderUpdateMessage(res?.order_status?.order_status?.title)
          orData = {
            order_update_message: order_update_message,
            customer_address:
              customerAddress != ""
                ? `${customerAddress?.address_1}, ${customerAddress?.city ?? ""}, ${customerAddress?.state ?? ""},`
                : "",
            user_name: `${res?.user?.first_name} ${res?.user?.last_name}`,
            order_id: `#${res?.id}`,
            order_status: `${res?.order_status?.order_status?.title}`,
            order_items: orderItems,
            payment_method: `${res?.order_status?.payment_method}`,
            item_subtotal: `₹${res?.order_status?.net_total}`,
            shipping_total: `₹${res?.order_status?.shipping_total}`,
            // wallet_total: `- ${res?.order_wallet == null ? 0 : res?.order_wallet?.amount
            //   }`,
            // taxable_amount: taxable_amount.toFixed(2),
            // totalTax: totalTax.toFixed(2),
            invoiceTotal: `₹${codAmount}`,
            total_in_words: totalInWords,
            invoiceDate: formattedDate,
            zip: customerAddress?.postcode,
            shipping_address: res?.order_status?.shipping
              ? JSON.parse(res?.order_status?.shipping)
              : null,
            billing_address: res?.order_status?.billing
              ? JSON.parse(res?.order_status?.billing)
              : null,
          };
        }

        const zipRegex = /\b\d{6}\b/;
        const phoneRegex = /\b\d{10}\b/;

        const zipMatch = companyAddress?.warehouse_address?.match(zipRegex);
        const zip = zipMatch ? zipMatch[0] : null;

        const phoneMatch = companyAddress?.warehouse_address?.match(phoneRegex);
        const ph = phoneMatch ? phoneMatch[0] : null;
        let address = companyAddress?.warehouse_address
          ?.replace(zipRegex, "")
          .replace(phoneRegex, "")
          .replace(/,\s*,/, ",")
          .trim();
        let comData = {
          site_name: companyAddress?.site_name,
          warehouse_address: address,
          com_zip: zip,
          company_ph: ph,
          office_gstin: companyAddress?.office_gstin,
        };
        return service_success({
          companyDetails: comData,
          orderDetails: orData,
        });
      }
    } catch (error) {
      return service_error(error);
    }
  }

  // ######### order update address ###########
  async updateOrderAddressService(payload: {
    address_type: string;
    order_id: number;
    address: any;
  }) {
    try {
      let res = null;

      if (payload?.address_type === "shipping") {
        res = await prisma.order_status.update({
          where: {
            order_id: payload?.order_id,
          },
          data: {
            shipping: JSON.stringify(payload?.address),
          },
        });
      }

      if (payload?.address_type === "billing") {
        res = await prisma.order_status.update({
          where: {
            order_id: payload?.order_id,
          },
          data: {
            billing: JSON.stringify(payload?.address),
          },
        });
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // ######### wallet service ##########

  async getWallerData(userId: number) {
    try {
      const res = await prisma.wallet.findFirst({
        where: {
          user_id: userId,
        },
        select: {
          id: true,
          total_amount: true,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getGiftcardData(userId: bigint) {
    try {
      const res = await prisma.giftCardWallet.findUnique({
        where: {
          user_id: userId,
        },
        select: {
          id: true,
          amount: true,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // async orderWalletAmountToggleService(payload: { order_id: number }) {
  //     try {
  //         const orderWalletCheck = await prisma.orderWallet.count({
  //             where: {
  //                 order_id: payload?.order_id
  //             }
  //         });

  //         let res = null;
  //         if (orderWalletCheck) {
  //             res = await prisma.orderWallet.delete({
  //                 where: {
  //                     order_id: payload?.order_id
  //                 }
  //             })
  //         } else {
  //             res = await prisma.orderWallet.create({
  //                 data: {
  //                     amount: 2,
  //                     order_id: payload?.order_id
  //                 }
  //             })
  //         }

  //         return service_success(res);
  //     } catch (error) {
  //         return service_error(error);
  //     }
  // }

  // customer service
  async customerOrderReturnService(payload: {
    userId: number;
    orderId: number;
  }) {
    try {
      let updateCustomerStatus = await prisma.order_status.update({
        where: {
          order_id: payload?.orderId,
        },
        data: {
          customer_return: true,
          customer_return_date: new Date(),
        },
      });

      if (updateCustomerStatus && updateCustomerStatus?.id) {
        let orderStatusId = await getOrderStatusId("return processing");
        // console.log('orderStatusId', orderStatusId)

        await prisma.order_status.update({
          where: {
            order_id: payload?.orderId,
          },
          data: {
            order_status_id: orderStatusId,
          },
        });

        await prisma.order_notes.create({
          data: {
            note: "Return request from customer!",
            order_id: payload?.orderId,
            user_id: payload?.userId,
            created_at: new Date(),
          },
        });

        let getUserData = await prisma.user.findFirst({
          where: {
            id: payload?.userId,
          },
          select: {
            email: true,
            id: true,
            first_name: true,
            last_name: true,
          },
        });

        let orderData = {
          order_id: `#${payload?.orderId}`,
          status: `Return Request`,
          customer_name: `${getUserData?.first_name} ${getUserData?.last_name}`,
          customer_email: `${getUserData?.email}`,
        };

        if (getUserData && getUserData?.email) {
          orderReturnRequestReceiveAdminSendEmail(orderData);
          orderReturnRequestCustomerSendEmail(getUserData?.email, orderData);
        }
      }

      return service_success("");
    } catch (error) {
      return service_error(error);
    }
  }


  async razorpayPaymentFailedOrderCheck() {
    try {

      let orderStateData: any = await this.getOrderStateId(
        "payment failed"
      );
      let orderStateId = orderStateData?.data?.id;

      const orderData = await prisma.order_status.findMany({
        orderBy: {
          id: "desc"
        },
        take: 20,
        where: {
          // AND: [
          //   {
          //     order_status_id: orderStateId
          //   },
          //   {
          //     order: {
          //       order_key: {
          //         not: ''
          //       }
          //     }
          //   }
          // ]
          order_status_id: orderStateId,
          order: {
            order_key: {
              not: ''
            }
          }
        },
        select: {
          id: true,
          order: {
            select: {
              id: true,
              customer_id: true,
              order_key: true,
            }
          }
        }
      });


      for (const order of orderData) {

        console.log('or:Details: ', order.order.order_key);
        if (!order?.order?.order_key && order?.order?.order_key != null && order?.order?.order_key != '') {
          continue;
        }

        let razorpayOrderId = order.order.order_key;
        const url = `https://api.razorpay.com/v1/orders/${razorpayOrderId}/payments`;

        const response = await axios.get(url, {
          auth: {
            username: process.env.RAZORPAY_KEY_ID,
            password: process.env.RAZORPAY_KEY_SECRET
          }
        });

        if (response?.data) {
          let data = response.data;

          // if (response.data?.items?.length) {

          for (const payment of data.items) {
            // console.log('for:payment: ', payment);
            if (payment.status === "captured") {

              let pinkpawsOrderId = payment.notes.orderId;
              const amount = payment.amount / 100;

              let orderDetails = await prisma.order.findUnique({
                where: {
                  id: pinkpawsOrderId
                },
                select: {
                  id: true,
                  razorpay_amount: true,
                  razorpay_amount_checked: true
                }
              });

              if (orderDetails && orderDetails?.id) {
                let dbAmount = +(orderDetails.razorpay_amount);
                let razorpayAmount = +amount;

                if (dbAmount !== razorpayAmount) {
                  await prisma.order_status.update({
                    where: {
                      order_id: pinkpawsOrderId
                    },
                    data: {
                      order_status_id: 7 // payment_failed
                    }
                  })
                } else {
                  console.log(`✅ Payment captured: ${payment.id} (Order: ${payment.order_id})`);
                  let shipping_total = 0;
                  let estimatedDeliveryDate: any;
                  let shipping_Address = "";
                  let billing_Address = "";
                  let paymentMethod = 'razorpay';
                  const now = new Date();
                  const options: any = {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  };

                  const getStatus = await prisma.orderState.findFirst({
                    where: {
                      title: "processing"
                    }
                  })
                  // await prisma.cart.deleteMany({
                  //   where: {
                  //     customer_id: order.order.customer_id,
                  //   },
                  // });

                  // await prisma.abandonedCart.deleteMany({
                  //   where: {
                  //     customer_id: order.order.customer_id,
                  //   },
                  // });

                  let orderStatusRes = await prisma.order_status.update({
                    where: {
                      order_id: order.order.id,
                    },
                    data: {
                      transaction_id: payment?.id,
                      order_status: {
                        connect: {
                          id: getStatus.id,
                        },
                      },
                    },
                  });

                  let getOrderStatusData = await prisma.order_status.findFirst({
                    where: {
                      order_id: order.order.id,
                    },
                    select: {
                      id: true,
                      order_id: true,
                      shipping: true,
                      billing: true,
                      shipping_total: true,
                    },
                  });
                  shipping_total = getOrderStatusData?.shipping_total
                    ? +getOrderStatusData?.shipping_total
                    : 0;
                  (shipping_Address = getOrderStatusData?.shipping
                    ? JSON.parse(getOrderStatusData?.shipping)
                    : null),
                    (billing_Address = getOrderStatusData?.billing
                      ? JSON.parse(getOrderStatusData?.billing)
                      : null);

                  if (orderStatusRes && orderStatusRes?.id) {
                    paymentMethod = 'razorpay';
                  }

                  await prisma.order_notes.create({
                    data: {
                      order_id: order.order.id,
                      user_id: order.order.customer_id,
                      note: `Payment to be made upon delivery. Order status changed from Payment Failed to Processing.`,
                      created_at: new Date(),
                    },
                  });

                  // manage guest user
                  let checkUser = await prisma.user.findFirst({
                    where: {
                      id: order.order.customer_id,
                    },
                    select: {
                      id: true,
                      role_id: true,
                      role: {
                        select: {
                          label: true,
                          id: true,
                        },
                      },
                    },
                  });

                  if (checkUser && checkUser?.role && checkUser?.role?.label == "guest") {
                    let roleId = await getRoleId("customer");
                    let getOrderStatusData = await prisma.order_status.findFirst({
                      where: {
                        order_id: order.order.id,
                      },
                      select: {
                        id: true,
                        order_id: true,
                        shipping: true,
                        shipping_total: true,
                      },
                    });

                    let shippingAddress = getOrderStatusData?.shipping
                      ? JSON.parse(getOrderStatusData?.shipping)
                      : null;
                    console.log("payload:shipping", shippingAddress);

                    let phoneNo =
                      shippingAddress && shippingAddress?.phone
                        ? shippingAddress.phone
                        : "";
                    let email =
                      shippingAddress && shippingAddress?.email
                        ? shippingAddress.email
                        : "";
                    let firstName =
                      shippingAddress && shippingAddress?.first_name
                        ? shippingAddress.first_name
                        : "";
                    let lastName =
                      shippingAddress && shippingAddress?.last_name
                        ? shippingAddress.last_name
                        : "";
                    let zipcode =
                      shippingAddress && shippingAddress?.pincode
                        ? shippingAddress?.pincode
                        : "";
                    // console.log("zipcode:-:-:-:-:-:-:-:-:-:-->", zipcode)

                    estimatedDeliveryDate = await this.DeliveryDate({ zipcode });

                    const salt = await bcrypt.genSalt(10); // Generate a salt with 10 rounds

                    let generatedPassword = Math.floor(
                      10000000 + Math.random() * 90000000
                    );
                    const hashedPassword = await bcrypt.hash(
                      `${generatedPassword}`,
                      salt
                    );

                    if (roleId?.success) {
                      let afterUserUpdate = await prisma.user.update({
                        where: {
                          id: checkUser?.id,
                        },
                        data: {
                          role_id: roleId?.id,
                          phone_no: phoneNo,
                          email: email,
                          first_name: firstName,
                          last_name: lastName,
                          username: generateRandomUsername({ f: firstName, l: lastName }),
                          password: hashedPassword,
                        },
                      });

                      if (afterUserUpdate && afterUserUpdate?.id) {
                        // send email .........................
                        let to = afterUserUpdate?.email;
                        let message =
                          "Congratulation! Now You are our valuable customer.";
                        let username = afterUserUpdate?.username;
                        let currentPassword = generatedPassword;
                        let phoneNo = afterUserUpdate?.phone_no;
                        let currentemail = afterUserUpdate?.email;

                        if (email != "") {
                          guestUserToCustomerEmail(to, {
                            message,
                            username,
                            currentPassword,
                            phoneNo,
                            currentemail,
                          });
                        }
                      }
                    }
                  } else {
                    let getOrderStatusData = await prisma.order_status.findFirst({
                      where: {
                        order_id: order.order.id,
                      },
                      select: {
                        shipping: true,
                      },
                    });

                    let shippingAddress = getOrderStatusData?.shipping
                      ? JSON.parse(getOrderStatusData?.shipping)
                      : null;

                    let zipcode =
                      shippingAddress && shippingAddress?.postcode
                        ? shippingAddress?.postcode
                        : "";
                    console.log("zipcode:-:-:-:-:-:-:-:-:-:-->", zipcode);

                    estimatedDeliveryDate = await this.DeliveryDate({ zipcode });
                  }
                  let estimatedDeliveryDateinDay = estimatedDeliveryDate?.toLocaleDateString("en-US", options);

                  // try {
                  //   const send_wp = await whatsappService.sendWpOrderMessage(
                  //     payload?.orderId, estimatedDeliveryDateinDay
                  //   );
                  //   const send_push_notification =
                  //     await firebaseService.orderConfirmationNotificationService(
                  //       payload?.orderId
                  //     );
                  //   if (process.env.OTP_SMS_SEND === "true") {
                  //     const send_sms = await sendOrderSMS(payload?.orderId);
                  //   }
                  // } catch (error) {
                  //   console.log("something went to wrong:::", error);
                  // }

                  setImmediate(async () => {
                    try {
                      // const orderDevice = await prisma.orderDevice.create({
                      //   data: {
                      //     order_id: payload?.orderId,
                      //     device_type: payload?.deviceInfo?.device_type,
                      //     os_name: payload?.deviceInfo?.os_name,
                      //     browser_name: payload?.deviceInfo?.browser_name,
                      //     browser_version: payload?.deviceInfo?.browser_version,
                      //     user_agent: payload?.deviceInfo?.user_agent
                      //   }
                      // })
                      const send_wp = await whatsappService.sendWpOrderMessage(
                        +`${order?.order?.id}`, estimatedDeliveryDateinDay
                      );
                      const send_push_notification =
                        await firebaseService.orderConfirmationNotificationService(
                          +`${order?.order?.id}`
                        );
                      if (process.env.OTP_SMS_SEND === "true") {
                        const send_sms = await sendOrderSMS(+`${order?.order?.id}`);
                      }
                    } catch (error) {
                      return service_error("Something went wrong when sending notification!");
                    }
                  });

                  // await axios.post("https://yourportal.com/api/update-payment-status", {
                  //   order_id: payment.order_id,
                  //   payment_id: payment.id,
                  //   amount: payment.amount / 100,
                  //   status: "success",
                  // });

                }

                await prisma.order.update({
                  where: {
                    id: pinkpawsOrderId
                  },
                  data: {
                    razorpay_amount_checked: true
                  }
                });

              }
            }

          }
          // }
          // return response.data; // contains the list of payments
        }
      }
      return service_success("status updated")
    } catch (error) {
      console.log('payment Failed Cron error: ', error);
      // return service_error(error);
    }
  }

}

// Function to convert a stream to a Buffer
const streamToBuffer = (stream: NodeJS.ReadableStream): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    stream.on("data", (chunk: Uint8Array) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
};

export default new OrderService();
