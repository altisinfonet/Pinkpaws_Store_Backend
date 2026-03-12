import { service_error, service_success } from "../../_helpers/response.helper";
import { Prisma, PrismaClient, BackorderEnum } from "@prisma/client";
import {
  createProductAttributeSchema,
  createProductAttributeTermSchema,
  createProductSchema,
  createProductTagSchema,
} from "../../type/product.type";
import axios from "axios";
import fs from "fs-extra";
import path from "path";

import {
  fileMove,
  fileCopy,
  file_delete,
  product_category_file_delete,
} from "../../_helpers/common.helper";
import prisma from "../../util/prisma_client";
import {
  getProductCatalogVisibilityId,
  getProductTypeId,
  getStatusId,
  getStockStatusId,
} from "../../util/common";

enum ReviewStatus {
  ACTIVATED = "ACTIVATED",
  PENDING = "PENDING",
}

class ProductService {
  constructor() { }

  // ################# Product Service #################

  // For Migration
  async migrationGetProductService(page: number) {
    try {
      // const { data } = await axios.get(`https://pinktest.altisinfonet.in/wp-json/wc/v3/products?page=${page}`, {
      //     auth: {
      //         username: process.env.CUSTOMER_KEY!,
      //         password: process.env.CUSTOMER_SECRET!
      //     }
      // });

      // const { data } = await axios.get(`https://pinkpaws.co.in/wp-json/wc/v3/products/61041`, {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v3/products?page=${page}`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );

      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  async getLocalProductData(page: number) {
    try {
      let rowsPerPage = 50;
      let getLocalData = await prisma.product.findMany({
        skip: (page - 1) * rowsPerPage,
        take: rowsPerPage,
        select: {
          pink_id: true,
          id: true,
          status: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });

      return service_success(getLocalData);
    } catch (error) {
      return service_error(error);
    }
  }

  // For Migration
  async migrationGetCategoryWithIdService(pinkId: number) {
    try {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v3/products/categories/${pinkId}`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );
      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  async migrationGetProductWithPinkIdService(pinkId = 69176) {
    try {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v3/products/${pinkId}`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );
      return service_success([data]);
    } catch (error) {
      return service_error(error);
    }
  }

  async getAllProductCount() {
    try {
      const count = await prisma.product.count();
      console.log("all products count ", count);

      return service_success(count);
    } catch (error) { }
  }

  async getAllProductCategoryCount() {
    try {
      const count = await prisma.productCategory.count();
      console.log("all product category count ", count);

      return service_success(count);
    } catch (error) { }
  }

  async getAllProductTagsCount() {
    try {
      const count = await prisma.productTags.count();
      console.log("all product tags count ", count);

      return service_success(count);
    } catch (error) { }
  }

  // For Migration
  async migrationGetProductVariationService(productId: number) {
    try {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v3/products/${productId}/variations`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );
      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  // For Migration
  async migrationGetProductDetailsService() {
    try {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v3/products/345328`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );
      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  // For Migration
  async migrationCreateProductService(payload: createProductSchema) {
    let updated = false;
    let created = false;
    let res = null;
    try {
      const slug = (payload?.name)
        .trim()
        .toLowerCase()
        .replace(/[\W_]+/g, "-")
        .replace(/^-+|-+$/g, "");

      let publishedStatusData = await getStatusId("Published");
      let publishedStatusId = publishedStatusData?.id;

      let stockStatusData = await getStockStatusId("Out of stock");
      let stockStatusId = stockStatusData?.id;

      if (payload?.stock_status) {
        if (payload?.stock_status === "instock") {
          stockStatusData = await getStockStatusId("In stock");
          stockStatusId = stockStatusData?.id;
        } else if (payload?.stock_status === "outofstock") {
          stockStatusData = await getStockStatusId("Out of stock");
          stockStatusId = stockStatusData?.id;
        } else if (payload?.stock_status === "onbackorder") {
          stockStatusData = await getStockStatusId("On backorder");
          stockStatusId = stockStatusData?.id;
        }
      }

      let productTypeData = await getProductTypeId("Simple Product");
      let productTypeId = productTypeData?.id;

      if (payload?.type) {
        if (payload?.type === "variable") {
          productTypeData = await getProductTypeId("Variable Product");
          productTypeId = productTypeData?.id;
        }
      }

      let productCatalogVisibilityData = await getProductCatalogVisibilityId(
        "visible"
      );
      let productCatalogVisibilityId = productCatalogVisibilityData?.id;

      if (payload?.catalog_visibility) {
        if (payload?.catalog_visibility === "catalog") {
          productCatalogVisibilityData = await getProductCatalogVisibilityId(
            "catalog"
          );
        } else if (payload?.catalog_visibility === "search") {
          productCatalogVisibilityData = await getProductCatalogVisibilityId(
            "search"
          );
        } else if (payload?.catalog_visibility === "hidden") {
          productCatalogVisibilityData = await getProductCatalogVisibilityId(
            "hidden"
          );
        }
      }

      const checkProduct = await prisma.product.findFirst({
        where: {
          pink_id: payload?.id,
        },
        select: {
          id: true,
          pink_id: true,
          slug: true,
          sku: true,
        },
      });

      if (
        (checkProduct && checkProduct?.id) ||
        (checkProduct && checkProduct?.sku === payload?.sku)
      ) {
        // console.log('---------> update: ', payload);

        let data = {
          pink_id: payload?.id,
          name: payload?.name,
          description: payload?.description,
          short_description: payload?.short_description,
          price: +payload?.price,
          regular_price: +payload?.regular_price,
          status_id: publishedStatusId,
          // permalink: payload?.permalink,
          featured: payload?.featured,
          sku: payload?.sku != "" && payload?.sku != null ? payload?.sku : null,
          sale_price: payload?.sale_price,
          date_created:
            payload?.date_created != ""
              ? new Date(payload?.date_created)
              : new Date(),
          date_created_gmt:
            payload?.date_created_gmt != ""
              ? new Date(payload?.date_created_gmt)
              : new Date(),
          date_on_sale_from:
            payload?.date_on_sale_from != ""
              ? new Date(payload?.date_on_sale_from)
              : null,
          date_on_sale_from_gmt:
            payload?.date_on_sale_from_gmt != ""
              ? new Date(payload?.date_on_sale_from_gmt)
              : null,
          date_on_sale_to:
            payload?.date_on_sale_to != ""
              ? new Date(payload?.date_on_sale_to)
              : null,
          date_on_sale_to_gmt:
            payload?.date_on_sale_from_gmt != ""
              ? new Date(payload?.date_on_sale_from_gmt)
              : null,
          price_html: payload?.price_html,
          on_sale: payload?.on_sale,
          purchasable: payload?.purchasable,
          total_sales: +payload?.total_sales,
          virtual: payload?.virtual,
          downloadable: payload?.downloadable,
          download_limit: payload?.download_limit,
          download_expiry: payload?.download_expiry,
          external_url: payload?.external_url,
          button_text: payload?.button_text,
          tax_status: payload?.tax_status,
          tax_class: payload?.tax_class,
          manage_stock: payload?.manage_stock,
          stock_quantity: payload?.stock_quantity,
          sold_individually: payload?.sold_individually,
          weight: `${payload?.weight}`,
          // dimensions: {
          //     connect: {
          //         // dimension_unit: payload?.dimension_unit ? payload?.dimension_unit : "",
          //         height: payload?.height ? payload?.height : "",
          //         length: payload?.length ? payload?.length : "",
          //         width: payload?.width ? payload?.width : "",
          //         product_id: checkProduct?.id
          //     }
          // },
          shipping_required: payload?.shipping_required,
          shipping_taxable: payload?.shipping_taxable,
          reviews_allowed: payload?.reviews_allowed,
          average_rating: payload?.average_rating,
          rating_count: payload?.rating_count,
          purchase_note: payload?.purchase_note,
          menu_order: payload?.menu_order,

          stock_status_id: stockStatusId,
          catalog_visibility_id: productCatalogVisibilityId,
          type_id: productTypeId,
          backorders:
            payload?.backorders == "no" ? BackorderEnum.NO : BackorderEnum.YES,
          backorders_allowed: payload?.backorders_allowed,
          backordered: payload?.backordered,
          // categories: {
          //     connect: payload?.category_ids
          // }
        };

        let customDate =
          payload?.slug && checkProduct.slug !== payload?.slug
            ? { ...data, slug: payload?.slug }
            : data;

        res = await prisma.product.update({
          where: {
            id: checkProduct?.id,
          },
          data: customDate,
        });

        if (res && res?.id) {
          // manage dimensions
          let checkProductDimension = await prisma.productDimension.findFirst({
            where: {
              product_id: res?.id,
            },
          });

          if (checkProductDimension && checkProductDimension?.id) {
            await prisma.productDimension.update({
              where: {
                product_id: res?.id,
              },
              data: {
                // dimension_unit: payload?.dimensions?.dimension_unit ? payload?.dimensions?.dimension_unit : "",
                height: payload?.height ? payload?.height : "",
                length: payload?.length ? payload?.length : "",
                width: payload?.width ? payload?.width : "",
              },
            });
          } else {
            await prisma.productDimension.create({
              data: {
                // dimension_unit: payload?.dimensions?.dimension_unit ? payload?.dimensions?.dimension_unit : "",
                height: payload?.height ? payload?.height : "",
                length: payload?.length ? payload?.length : "",
                width: payload?.width ? payload?.width : "",
                // productVariationId: res?.id,
                product_id: res?.id,
              },
            });
          }
        }

        await prisma.metaData.updateMany({
          where: {
            table_id: res.id,
          },
          data: {
            key: `_pinkpaws_woo_product_metaData_${res.id}`,
            table_id: res.id,
            table_name: "tbl_products",
            value: JSON.stringify(payload.meta_data),
          },
        });

        updated = true;
      } else {
        // console.log('---------> create: ', slug);

        res = await prisma.product.create({
          data: {
            pink_id: payload?.id,
            name: payload?.name,
            slug: payload?.slug ? payload?.slug : slug,
            description: payload?.description,
            short_description: payload?.short_description,
            price: +payload?.price,
            regular_price: +payload?.regular_price,
            status_id: publishedStatusId,
            // permalink: payload?.permalink,
            featured: payload?.featured,
            sku:
              payload?.sku != "" && payload?.sku != null ? payload?.sku : null,
            sale_price: payload?.sale_price,
            date_created:
              payload?.date_created != ""
                ? new Date(payload?.date_created)
                : new Date(),
            date_created_gmt:
              payload?.date_created_gmt != ""
                ? new Date(payload?.date_created_gmt)
                : new Date(),
            date_on_sale_from:
              payload?.date_on_sale_from != ""
                ? new Date(payload?.date_on_sale_from)
                : null,
            date_on_sale_from_gmt:
              payload?.date_on_sale_from_gmt != ""
                ? new Date(payload?.date_on_sale_from_gmt)
                : null,
            date_on_sale_to:
              payload?.date_on_sale_to != ""
                ? new Date(payload?.date_on_sale_to)
                : null,
            date_on_sale_to_gmt:
              payload?.date_on_sale_from_gmt != ""
                ? new Date(payload?.date_on_sale_from_gmt)
                : null,
            price_html: payload?.price_html,
            on_sale: payload?.on_sale,
            purchasable: payload?.purchasable,
            total_sales: +payload?.total_sales,
            virtual: payload?.virtual,
            downloadable: payload?.downloadable,
            download_limit: payload?.download_limit,
            download_expiry: payload?.download_expiry,
            external_url: payload?.external_url,
            button_text: payload?.button_text,
            tax_status: payload?.tax_status,
            tax_class: payload?.tax_class,
            manage_stock: payload?.manage_stock,
            stock_quantity: payload?.stock_quantity,
            sold_individually: payload?.sold_individually,
            weight: `${payload?.weight}`,
            // dimensions: {
            //     create: {
            //         // dimension_unit: payload?.dimension_unit ? payload?.dimension_unit : "",
            //         height: payload?.height ? payload?.height : "",
            //         length: payload?.length ? payload?.length : "",
            //         width: payload?.width ? payload?.width : "",
            //     }
            // },
            shipping_required: payload?.shipping_required,
            shipping_taxable: payload?.shipping_taxable,
            reviews_allowed: payload?.reviews_allowed,
            average_rating: payload?.average_rating,
            rating_count: payload?.rating_count,
            purchase_note: payload?.purchase_note,
            menu_order: payload?.menu_order,

            stock_status_id: stockStatusId,
            catalog_visibility_id: productCatalogVisibilityId,
            type_id: productTypeId,
            backorders:
              payload?.backorders == "no"
                ? BackorderEnum.NO
                : BackorderEnum.YES,
            backorders_allowed: payload?.backorders_allowed,
            backordered: payload?.backordered,
            // stock_status_id:
            // categories: {
            //     connect: payload?.category_ids
            // }
          },
        });

        if (res && res?.id) {
          // manage dimensions
          let checkProductDimension = await prisma.productDimension.findFirst({
            where: {
              product_id: res?.id,
            },
          });

          if (checkProductDimension && checkProductDimension?.id) {
            await prisma.productDimension.update({
              where: {
                product_id: res?.id,
              },
              data: {
                // dimension_unit: payload?.dimensions?.dimension_unit ? payload?.dimensions?.dimension_unit : "",
                height: payload?.height ? payload?.height : "",
                length: payload?.length ? payload?.length : "",
                width: payload?.width ? payload?.width : "",
              },
            });
          } else {
            await prisma.productDimension.create({
              data: {
                // dimension_unit: payload?.dimensions?.dimension_unit ? payload?.dimensions?.dimension_unit : "",
                height: payload?.height ? payload?.height : "",
                length: payload?.length ? payload?.length : "",
                width: payload?.width ? payload?.width : "",
                // productVariationId: res?.id,
                product_id: res?.id,
              },
            });
          }
        }

        await prisma.metaData.create({
          data: {
            key: `_product_pinkpaws_metaData_${res.id}`,
            table_id: res.id,
            table_name: "tbl_products",
            value: JSON.stringify(payload.meta_data),
          },
        });

        created = true;
      }

      // File migration work
      // for (let image of payload?.images) {
      //     const src = image?.src;

      // }

      return service_success({
        ...payload,
        pps_actions_updated: updated,
        pps_action_created: created,
        local_id: res?.id,
      });
    } catch (error) {
      return service_error({
        ...payload,
        pps_actions_updated: updated,
        pps_action_created: created,
        local_id: res?.id,
        error,
      });
    }
  }

  async deleteManyProducts(payload: any[]) {
    try {
      const d = await prisma.product.deleteMany({
        where: {
          pink_id: {
            in: payload,
          },
        },
      });
      return service_success(d);
    } catch (error: any) {
      return service_error(error);
    }
  }

  async deleteManyProductCategory(payload: any[]) {
    try {
      const d = await prisma.productCategory.deleteMany({
        where: {
          pink_id: {
            in: payload,
          },
        },
      });
      return service_success(d);
    } catch (error: any) {
      return service_error(error);
    }
  }

  async getLocalIdsFormPinKId() {
    try {
      const res = await prisma.productCategory.findMany({
        select: {
          parent_one: true,
        },
      });
      return service_success(res);
    } catch (error: any) {
      return service_error(error);
    }
  }

  async getActualProductCategoryIds(uniqueProductCategoryIds: any[]) {
    try {
      let getActualIds: any[] = [];
      if (uniqueProductCategoryIds && uniqueProductCategoryIds?.length) {
        for (const id of uniqueProductCategoryIds) {
          let getId = await prisma.productCategory.findFirst({
            where: {
              pink_id: id,
            },
            select: {
              pink_id: true,
              id: true,
            },
          });

          console.log("getIds : ", getId);
          if (getId && getId?.id) {
            getActualIds.push({ ...getId });
          }

          console.log("in::::: ", getActualIds);
        }

        console.log("out: ", getActualIds);
      }

      return service_success(getActualIds);
    } catch (error: any) {
      return service_error(error);
    }
  }

  async migrationCreateProductCategoryIdAndParentRelationService(
    parent_ex: number,
    parent_actual: number
  ) {
    try {
      const res = await prisma.productCategory.updateMany({
        where: {
          parent_one: parent_ex,
        },
        data: {
          parent: parent_actual,
        },
      });
      // let res = null;
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async migrationGetLocalProductData(pinkId: number) {
    try {
      const res = await prisma.product.findFirst({
        where: {
          pink_id: pinkId,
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

  async migrationGetLocalProductVariationData(pinkId: number) {
    try {
      const res = await prisma.productVariation.findFirst({
        where: {
          pink_id: pinkId,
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

  // For Migration
  async migrationCreateProductVariationService(
    payload: createProductSchema,
    parentId: number
  ) {
    try {
      let publishedStatusData = await getStatusId("Published");
      let publishedStatusId = publishedStatusData?.id;

      let stockStatusData = await getStockStatusId("Out of stock");
      let stockStatusId = stockStatusData?.id;

      if (payload?.stock_status) {
        if (payload?.stock_status === "instock") {
          stockStatusData = await getStockStatusId("In stock");
          stockStatusId = stockStatusData?.id;
        } else if (payload?.stock_status === "outofstock") {
          stockStatusData = await getStockStatusId("Out of stock");
          stockStatusId = stockStatusData?.id;
        } else if (payload?.stock_status === "onbackorder") {
          stockStatusData = await getStockStatusId("On backorder");
          stockStatusId = stockStatusData?.id;
        }
      }

      const checkProduct = await prisma.productVariation.findFirst({
        where: {
          pink_id: payload?.id,
        },
        select: {
          id: true,
          pink_id: true,
          sku: true,
        },
      });

      let res = null;
      if (
        (checkProduct && checkProduct?.id) ||
        (checkProduct && checkProduct?.sku === payload?.sku)
      ) {
        // console.log('---------> update: ', payload);
        res = await prisma.productVariation.update({
          where: {
            id: checkProduct?.id,
          },
          data: {
            pink_id: payload?.id,
            description: payload?.description,
            price: payload?.price,
            regular_price: payload?.regular_price,
            status_id: publishedStatusId,
            permalink: payload?.permalink,
            featured: payload?.featured,
            sku:
              payload?.sku != "" && payload?.sku != null ? payload?.sku : null,
            sale_price: payload?.sale_price,
            date_created:
              payload?.date_created != ""
                ? new Date(payload?.date_created)
                : new Date(),
            date_created_gmt:
              payload?.date_created_gmt != ""
                ? new Date(payload?.date_created_gmt)
                : new Date(),
            date_on_sale_from:
              payload?.date_on_sale_from != ""
                ? new Date(payload?.date_on_sale_from)
                : null,
            date_on_sale_from_gmt:
              payload?.date_on_sale_from_gmt != ""
                ? new Date(payload?.date_on_sale_from_gmt)
                : null,
            date_on_sale_to:
              payload?.date_on_sale_to != ""
                ? new Date(payload?.date_on_sale_to)
                : null,
            date_on_sale_to_gmt:
              payload?.date_on_sale_from_gmt != ""
                ? new Date(payload?.date_on_sale_from_gmt)
                : null,
            price_html: payload?.price_html,
            on_sale: payload?.on_sale,
            purchasable: payload?.purchasable,
            total_sales: +payload?.total_sales,
            virtual: payload?.virtual,
            downloadable: payload?.downloadable,
            download_limit: payload?.download_limit,
            download_expiry: payload?.download_expiry,
            external_url: payload?.external_url,
            button_text: payload?.button_text,
            tax_status: payload?.tax_status,
            tax_class: payload?.tax_class,
            manage_stock: payload?.manage_stock,
            stock_quantity: payload?.stock_quantity,
            sold_individually: payload?.sold_individually,
            weight: `${payload?.weight}`,
            // dimensions: {
            //     connect: {
            //         // dimension_unit: payload?.dimension_unit ? payload?.dimension_unit : "",
            //         height: payload?.height ? payload?.height : "",
            //         length: payload?.length ? payload?.length : "",
            //         width: payload?.width ? payload?.width : "",
            //         product_id: checkProduct?.id
            //     }
            // },
            shipping_required: payload?.shipping_required,
            shipping_taxable: payload?.shipping_taxable,
            reviews_allowed: payload?.reviews_allowed,
            average_rating: payload?.average_rating,
            rating_count: payload?.rating_count,
            purchase_note: payload?.purchase_note,
            menu_order: payload?.menu_order,
            product_id: parentId,

            stock_status_id: stockStatusId,
            backorders:
              payload?.backorders == "no"
                ? BackorderEnum.NO
                : BackorderEnum.YES,
            backorders_allowed: payload?.backorders_allowed,
            backordered: payload?.backordered,
            // parent_one: parentId

            // categories: {
            //     connect: payload?.category_ids
            // }
          },
        });

        // manage dimensions
        let checkProductDimension = await prisma.productDimension.findFirst({
          where: {
            productVariationId: checkProduct?.id,
          },
        });

        if (checkProductDimension && checkProductDimension?.id) {
          await prisma.productDimension.update({
            where: {
              productVariationId: checkProduct?.id,
            },
            data: {
              // dimension_unit: payload?.dimension_unit ? payload?.dimension_unit : "",
              height: payload?.height ? payload?.height : "",
              length: payload?.length ? payload?.length : "",
              width: payload?.width ? payload?.width : "",
            },
          });
        } else {
          await prisma.productDimension.create({
            data: {
              // dimension_unit: payload?.dimension_unit ? payload?.dimension_unit : "",
              height: payload?.height ? payload?.height : "",
              length: payload?.length ? payload?.length : "",
              width: payload?.width ? payload?.width : "",
              productVariationId: checkProduct?.id,
              // product_id: parentId
            },
          });
        }
      } else {
        // console.log('---------> create: ', slug);

        res = await prisma.productVariation.create({
          data: {
            pink_id: payload?.id,
            description: payload?.description,
            price: payload?.price,
            regular_price: payload?.regular_price,
            status_id: publishedStatusId,
            permalink: payload?.permalink,
            featured: payload?.featured,
            sku:
              payload?.sku != "" && payload?.sku != null ? payload?.sku : null,
            sale_price: payload?.sale_price,
            date_created:
              payload?.date_created != ""
                ? new Date(payload?.date_created)
                : new Date(),
            date_created_gmt:
              payload?.date_created_gmt != ""
                ? new Date(payload?.date_created_gmt)
                : new Date(),
            date_on_sale_from:
              payload?.date_on_sale_from != ""
                ? new Date(payload?.date_on_sale_from)
                : null,
            date_on_sale_from_gmt:
              payload?.date_on_sale_from_gmt != ""
                ? new Date(payload?.date_on_sale_from_gmt)
                : null,
            date_on_sale_to:
              payload?.date_on_sale_to != ""
                ? new Date(payload?.date_on_sale_to)
                : null,
            date_on_sale_to_gmt:
              payload?.date_on_sale_from_gmt != ""
                ? new Date(payload?.date_on_sale_from_gmt)
                : null,
            price_html: payload?.price_html,
            on_sale: payload?.on_sale,
            purchasable: payload?.purchasable,
            total_sales: +payload?.total_sales,
            virtual: payload?.virtual,
            downloadable: payload?.downloadable,
            download_limit: payload?.download_limit,
            download_expiry: payload?.download_expiry,
            external_url: payload?.external_url,
            button_text: payload?.button_text,
            tax_status: payload?.tax_status,
            tax_class: payload?.tax_class,
            manage_stock: payload?.manage_stock,
            stock_quantity: payload?.stock_quantity,
            sold_individually: payload?.sold_individually,
            weight: payload?.weight ? payload?.weight : "",
            // dimensions: {
            //     create: {
            //         // dimension_unit: payload?.dimension_unit ? payload?.dimension_unit : "",
            //         height: payload?.height ? payload?.height : "",
            //         length: payload?.length ? payload?.length : "",
            //         width: payload?.width ? payload?.width : "",
            //     }
            // },
            shipping_required: payload?.shipping_required,
            shipping_taxable: payload?.shipping_taxable,
            reviews_allowed: payload?.reviews_allowed,
            average_rating: payload?.average_rating,
            rating_count: payload?.rating_count,
            purchase_note: payload?.purchase_note,
            menu_order: payload?.menu_order,
            product_id: parentId,

            stock_status_id: stockStatusId,
            backorders:
              payload?.backorders == "no"
                ? BackorderEnum.NO
                : BackorderEnum.YES,
            backorders_allowed: payload?.backorders_allowed,
            backordered: payload?.backordered,

            // parent_one: parentId

            // categories: {
            //     connect: payload?.category_ids
            // }
          },
        });

        if (res && res?.id) {
          // manage dimensions
          if (payload && payload?.dimensions) {
            let checkProductDimension = await prisma.productDimension.findFirst(
              {
                where: {
                  productVariationId: res?.id,
                },
              }
            );

            if (checkProductDimension && checkProductDimension?.id) {
              await prisma.productDimension.update({
                where: {
                  productVariationId: res?.id,
                },
                data: {
                  // dimension_unit: payload?.dimensions?.dimension_unit ? payload?.dimensions?.dimension_unit : "",
                  height: payload?.height ? payload?.height : "",
                  length: payload?.length ? payload?.length : "",
                  width: payload?.width ? payload?.width : "",
                },
              });
            } else {
              await prisma.productDimension.create({
                data: {
                  // dimension_unit: payload?.dimensions?.dimension_unit ? payload?.dimensions?.dimension_unit : "",
                  height: payload?.height ? payload?.height : "",
                  length: payload?.length ? payload?.length : "",
                  width: payload?.width ? payload?.width : "",
                  productVariationId: res?.id,
                  // product_id: parentId
                },
              });
            }
          }
        }
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getProductIdByPinkId(pinkId: number) {
    try {
      const res = await prisma.product.findFirst({
        where: {
          pink_id: pinkId,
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

  async getProductCategoryIdByPinkId(pinkId: number) {
    try {
      const res = await prisma.productCategory.findFirst({
        where: {
          pink_id: pinkId,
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

  async getProductImage(page: number) {
    try {
      const res = await prisma.productImage.findMany({
        skip: (page - 1) * 100,
        take: 100,
        select: {
          id: true,
          product_id: true,
          src: true,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // Delete product image relations
  async deleteManyProductImageService(product_id: any) {
    try {
      const Deleteres = await prisma.productImage.deleteMany({
        where: {
          product_id,
        },
      });
      return service_success(Deleteres);
    } catch (error) {
      return service_error(error);
    }
  }

  async checkExistingProductImages(pinkId: number) {
    try {
      let checkImage = await prisma.productImage.findMany({
        where: {
          pink_id: pinkId,
        },
        select: {
          id: true,
          product_id: true,
          src: true,
        },
      });

      if (checkImage && checkImage?.length) {
        for (let image_details of checkImage) {
          if (image_details && image_details?.id) {
            file_delete(
              `${process.env.PRODUCT_IMAGE_PATH}/${image_details?.product_id}`,
              { deleteImage: `${image_details?.src}` }
            );
          }
        }

        await prisma.productImage.deleteMany({
          where: {
            pink_id: pinkId,
          },
        });
      }

      return service_success(true);
    } catch (error) {
      return service_error(error);
    }
  }

  async checkExistingProductVariationImages(pinkId: number) {
    try {
      let checkImage = await prisma.productVariationImage.findMany({
        where: {
          pink_id: pinkId,
        },
        select: {
          id: true,
          src: true,
          product_variation_id: true,
        },
      });

      if (checkImage && checkImage?.length) {
        for (let image_details of checkImage) {
          if (image_details && image_details?.id) {
            file_delete(
              `${process.env.PRODUCT_VARIATION_IMAGE_PATH}/${image_details?.product_variation_id}`,
              { deleteImage: `${image_details?.src}` }
            );
          }
        }

        await prisma.productImage.deleteMany({
          where: {
            pink_id: pinkId,
          },
        });
      }

      return service_success(true);
    } catch (error) {
      return service_error(error);
    }
  }

  async checkExistingProductAttributeTermImages(termId: number) {
    try {
      let checkImage = await prisma.productTermImage.findMany({
        where: {
          term_id: termId,
        },
        select: {
          id: true,
          term_id: true,
          image: true,
        },
      });

      if (checkImage && checkImage?.length) {
        for (let image_details of checkImage) {
          if (image_details && image_details?.id) {
            //  file_delete(`${process.env.IMAGE_PATH}/${process.env.TERM_IMAGE_PATH}`, { deleteImage: `${image_details?.image}` })
          }
        }

        await prisma.productTermImage.deleteMany({
          where: {
            term_id: termId,
          },
        });
      }

      return service_success(true);
    } catch (error) {
      return service_error(error);
    }
  }

  async migrationCreateProductImage(
    payload: any,
    productId: number,
    pinkId: any
  ) {
    try {
      // await prisma.productImage.deleteMany({
      //     where: {
      //         product_id: productId
      //     }
      // });
      //https://www.pinkpaws.co.in/wp-content/uploads/2025/02/PINK-PAWS-PANCAKE-PREMIX-VEG-STRAWBERRY-250GM.1.jpg
      const portionToRemove = "https://www.pinkpaws.co.in/wp-content/uploads";
      const portionToRemove2 = "/wp-content/uploads";
      let link = payload?.src;
      const split = link?.split("/");
      if (link && split && split[0] === "https:") {
        link = link.replace(portionToRemove, "./uploads_core");
        // link = link.replace(portionToRemove, "./live_uploads_wp");
      } else {
        if (link) {
          link = link.replace(portionToRemove2, "./uploads_core");
          // link = link.replace(portionToRemove2, "./live_uploads_wp");
        }
      }

      let picName = split[split.length - 1];

      const res = await prisma.productImage.create({
        data: {
          pink_id: pinkId,
          // pink_id: payload?.id,
          name: payload?.name,
          alt: payload?.alt,
          src: picName,
          product_id: productId,
        },
      });

      return {
        link,
        picName,
      };
    } catch (error) {
      console.log("error migrationCreateProductImage: ", error);
    }
  }

  async migrationCreateProductVariationImage(
    payload: any,
    productVariationId: number,
    pinkId: any
  ) {
    try {
      // await prisma.productVariationImage.deleteMany({
      //     where: {
      //         product_variation_id: productVariationId
      //     }
      // });

      const portionToRemove = "https://www.pinkpaws.co.in/wp-content/uploads";
      const portionToRemove2 = "/wp-content/uploads";
      let link = payload?.src;
      const split = link?.split("/");
      if (link && split && split[0] === "https:") {
        link = link.replace(portionToRemove, "./uploads_core");
        // link = link.replace(portionToRemove, "./live_uploads_wp");
      } else {
        if (link) {
          link = link.replace(portionToRemove2, "./uploads_core");
          // link = link.replace(portionToRemove2, "./live_uploads_wp");
        }
      }

      let picName = split[split.length - 1];

      // let src = `${payload?.src}`.split("/");
      // let path = src[src.length - 1];

      const res = await prisma.productVariationImage.create({
        data: {
          pink_id: pinkId,
          name: payload?.name,
          alt: payload?.alt,
          src: picName,
          product_variation_id: productVariationId,
        },
      });

      return {
        link,
        picName,
      };
    } catch (error) {
      console.log("error: ", error);
    }
  }

  async migrationCreateProductCategoryImage(
    payload: any,
    productCategoryId: number
  ) {
    try {
      // await prisma.productImage.deleteMany({
      //     where: {
      //         product_id: productId
      //     }
      // });
      if (payload && payload?.id) {
        //https://www.pinkpaws.co.in/wp-content/uploads/2025/02/PINK-PAWS-PANCAKE-PREMIX-VEG-STRAWBERRY-250GM.1.jpg
        const portionToRemove = "https://www.pinkpaws.co.in/wp-content/uploads";
        const portionToRemove2 = "/wp-content/uploads";
        let link = payload?.src;
        const split = link?.split("/");
        if (link && split && split[0] === "https:") {
          link = link.replace(portionToRemove, "./uploads_core");
          // link = link.replace(portionToRemove, "./live_uploads_wp");
        } else {
          if (link) {
            link = link.replace(portionToRemove2, "./uploads_core");
            // link = link.replace(portionToRemove2, "./live_uploads_wp");
          }
        }

        let picName = split[split.length - 1];

        let getOldImg = await prisma.productCategory.findFirst({
          where: {
            id: productCategoryId,
          },
          select: {
            image: true,
          },
        });

        if (getOldImg && getOldImg?.image != "" && getOldImg != null) {
          product_category_file_delete(
            `${process.env.IMAGE_PATH}/${process.env.PRODUCT_CATEGORY_IMAGE_PATH}`,
            { deleteImage: `${getOldImg?.image}` }
          );
        }

        const res = await prisma.productCategory.update({
          where: {
            id: productCategoryId,
          },
          data: {
            image: `${picName}`,
          },
        });

        return {
          link,
          picName,
        };
      } else {
        return {
          link: null,
          picName: null,
        };
      }
    } catch (error) {
      console.log("error migrationCreateProductImage: ", error);
    }
  }

  async getProductCategorIdByPinkId(pink_id: number) {
    try {
      const res = await prisma.productCategory.findFirst({
        where: {
          pink_id,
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

  async updateProductCategoryById(slug: string, categoryIds: any) {
    if (slug) {
      try {
        const productCheck = await prisma.product.findFirst({
          where: {
            slug,
          },
          select: {
            id: true,
          },
        });
        if (productCheck && productCheck?.id) {
          const res = await prisma.product.update({
            where: {
              slug,
            },
            data: {
              categories: {
                set: categoryIds,
                // connect: categoryIds
              },
            },
          });
          return service_success(res);
        } else {
          return service_error(
            "========PRODUCT NOT FOUND WITH SLUG: " + slug + "========"
          );
        }
      } catch (error) {
        return service_error(error);
      }
    } else {
      return service_error("PRODUCT SLUG NOT FOUND");
    }
  }

  async getProductTagIdByPinkId(pink_id: number) {
    try {
      const res = await prisma.productTags.findFirst({
        where: {
          pink_id,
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

  async updateProductTagById(slug: string, tagIds: any) {
    try {
      const res = await prisma.product.update({
        where: {
          slug,
        },
        data: {
          tags: {
            set: tagIds,
          },
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getProductAttributeIdByPinkId(pink_id: number) {
    try {
      const res = await prisma.productAttribute.findFirst({
        where: {
          pink_id,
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

  async updateProductAttributeById(
    slug: string,
    attributeIds: any,
    attributesWithDetails: any[]
  ) {
    try {
      const res = await prisma.product.update({
        where: {
          slug,
        },
        data: {
          attributes: {
            set: attributeIds,
          },
        },
      });

      if (res && res?.id) {
        for (let attribute of attributesWithDetails) {
          await prisma.productAttributeItem.create({
            data: {
              product_id: res?.id,
              attribute_id: attribute?.id,
              variation: attribute?.variation ? attribute?.variation : false,
              visible: attribute?.visible ? attribute?.visible : false,
            },
          });
        }
      }
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async updateProductVariationAttributeById(pinkId: number, attributeIds: any) {
    try {
      const res = await prisma.productVariation.update({
        where: {
          pink_id: pinkId,
        },
        data: {
          attributes: {
            set: attributeIds,
          },
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getTermIdByName(termName: string) {
    try {
      const res = await prisma.productAttributeTerm.findFirst({
        where: {
          name: termName,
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

  async getProductByPinkId(pink_id: number) {
    try {
      const res = await prisma.product.findFirst({
        where: {
          pink_id,
        },
        select: {
          id: true,
          attributes: {
            select: {
              pink_id: true,
              id: true,
              name: true,
            },
          },
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getProductVariationByPinkId(pink_id: number) {
    try {
      const res = await prisma.productVariation.findFirst({
        where: {
          pink_id,
        },
        select: {
          id: true,
          attributes: {
            select: {
              pink_id: true,
              id: true,
              name: true,
            },
          },
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // async updateProductService(payload: updateProductCategorySchema) {
  //     try {
  //         const res = await prisma.product.update({
  //             where: {
  //                 id: payload?.id
  //             },
  //             data: payload
  //         })
  //     }catch(error) {

  //     }
  // }

  // async deleteProductService() {

  // }

  // ########### Product Category Service ################

  // For Migration
  async migrationGetProductCategoryService(page: number) {
    try {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v2/products/categories?page=${page}`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );
      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  // For Migration
  async migrationCreateProductCategoryService(payload: any) {
    // const slug = (payload?.slug).trim()
    //     .toLowerCase()
    //     .replace(/[\W_]+/g, '-')
    //     .replace(/^-+|-+$/g, '');
    // const image =

    try {
      let publishedStatusData = await getStatusId("Published");
      let publishedStatusId = publishedStatusData?.id;

      const checkCategory = await prisma.productCategory.findFirst({
        where: {
          pink_id: payload?.id,
        },
        select: {
          id: true,
          pink_id: true,
          slug: true,
        },
      });

      // console.log('---------> ck: ', checkCategory);

      let res = null;
      let path = "";

      if (payload?.image && payload?.image?.src) {
        let src = `${payload?.image?.src}`.split("/");
        path = src[src.length - 1];
      }

      if (path == undefined) {
        path = "";
      }

      if (checkCategory && checkCategory?.id) {
        // console.log('---------> update: ', payload);

        let data = {
          name: payload?.name,
          parent_one: payload?.parent,
          description: payload?.description,
          display: payload?.display,
          image: path,
          count: payload?.count,
        };

        let customDate =
          checkCategory.slug !== payload?.slug
            ? { ...data, slug: payload?.slug }
            : data;

        res = await prisma.productCategory.update({
          where: {
            id: checkCategory?.id,
          },
          data: customDate,
        });
      } else {
        // console.log('---------> create: ', slug);

        res = await prisma.productCategory.create({
          data: {
            pink_id: payload?.id,
            name: payload?.name,
            slug: payload?.slug,
            parent_one: payload?.parent,
            description: payload?.description,
            display: payload?.display,
            image: path,
            count: payload?.count,
            status_id: publishedStatusId,
          },
        });
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // ########### Product Tag Service ################

  // For Migration
  async migrationGetProductTagService(page: number) {
    try {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v2/products/tags?page=${page}`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );
      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  // For Migration
  async migrationCreateProductTagService(payload: any) {
    // const slug = (payload?.slug).trim()
    //     .toLowerCase()
    //     .replace(/[\W_]+/g, '-')
    //     .replace(/^-+|-+$/g, '');

    try {
      const checkTag = await prisma.productTags.findFirst({
        where: {
          pink_id: payload?.id,
        },
        select: {
          id: true,
          pink_id: true,
          slug: true,
        },
      });

      let res = null;
      if (checkTag && checkTag?.id) {
        // console.log('---------> update: ', payload);

        let data = {
          name: payload?.name,
          description: payload?.description,
          count: payload?.count,
        };

        let customDate =
          checkTag.slug !== payload?.slug
            ? { ...data, slug: payload?.slug }
            : data;

        res = await prisma.productTags.update({
          where: {
            id: checkTag?.id,
          },
          data: customDate,
        });
      } else {
        // console.log('---------> create: ', slug);

        res = await prisma.productTags.create({
          data: {
            pink_id: payload?.id,
            name: payload?.name,
            slug: payload?.slug,
            description: payload?.description,
            count: payload?.count,
          },
        });
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // ########### Product Attribute Service ################

  // For Migration
  async migrationGetProductAttributeService() {
    try {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wc-api/v3/products/attributes`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );
      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  // For Migration
  async migrationCreateProductAttributeService(
    payload: createProductAttributeSchema
  ) {
    try {
      const checkAttribute = await prisma.productAttribute.findFirst({
        where: {
          pink_id: payload?.id,
        },
        select: {
          id: true,
          pink_id: true,
          slug: true,
        },
      });

      let res = null;
      if (checkAttribute) {
        // console.log('---------> update: ', payload);

        let data = {
          name: payload?.name,
          type: payload?.type,
          order_by: payload?.order_by,
          has_archives: payload?.has_archives,
          // position: payload?.position,
          // variation: payload?.variation,
          // visible: payload?.visible
        };

        let customDate =
          checkAttribute.slug !== payload?.slug
            ? { ...data, slug: payload?.slug }
            : data;

        res = await prisma.productAttribute.update({
          where: {
            id: checkAttribute?.id,
          },
          data: customDate,
        });
      } else {
        // console.log('---------> create: ', slug);

        res = await prisma.productAttribute.create({
          data: {
            pink_id: payload?.id,
            name: payload?.name,
            slug: payload?.slug,
            type: payload?.type,
            order_by: payload?.order_by,
            has_archives: payload?.has_archives,
            // position: payload?.position,
            // variation: payload?.variation,
            // visible: payload?.visible
          },
        });
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // ########### Product Attribute Term Service ################

  // for migration
  async migratedGetProductAttribute() {
    try {
      const res = await prisma.productAttribute.findMany({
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

  // for migration
  async migrationGetProductAttributeTermService(pinkId: number, page: number) {
    try {
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v3/products/attributes/${pinkId}/terms?page=${page}`,
        {
          auth: {
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );

      // console.log('dt: ', data);
      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  // for migration
  async migrationCreateProductAttributeTermService(
    payload: {
      id: number;
      name: string;
      description: string;
      menu_order: any;
      slug: any;
    },
    attributeId: number
  ) {
    try {
      const slug = (payload?.slug)
        .trim()
        .toLowerCase()
        .replace(/[\W_]+/g, "-")
        .replace(/^-+|-+$/g, "");

      // const res = await prisma.productAttributeTerm.update({
      //     where: {
      //         slug: slug,
      //         product_attribute_id: attributeId
      //     },
      //     data: {
      //         pink_id: payload?.id,
      //     }
      // });

      const res = await prisma.productAttributeTerm.create({
        data: {
          name: payload?.name,
          slug,
          product_attribute_id: Number(attributeId),
          description: payload?.description,
          menu_order: payload?.menu_order,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // for migration
  async migrationCreateProductAttributeTermRelationService(payload: {
    productId: number;
    attrId: number;
    termId: number;
  }) {
    try {
      const res = await prisma.productToProductTerm.create({
        data: {
          product_id: payload?.productId,
          attribute_id: payload?.attrId,
          term_id: payload?.termId,
        },
      });
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  // for migration
  async migrationCreateProductVariationAttributeTermService(payload: {
    variationId: number;
    attrId: number;
    termId: number;
  }) {
    try {
      let checkIsAvailable = await prisma.productVariationToProductTerm.count({
        where: {
          product_variation_id: payload?.variationId,
          attribute_variation_id: payload?.attrId,
          term_variation_id: payload?.termId,
        },
      });

      let res = null;
      if (checkIsAvailable == 0) {
        res = await prisma.productVariationToProductTerm.create({
          data: {
            product_variation_id: payload?.variationId,
            attribute_variation_id: payload?.attrId,
            term_variation_id: payload?.termId,
          },
        });
      } else {
        console.log(`Variation ID: ${payload?.variationId} is already exist!`);
      }
      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async deleteProductAttributeTermServiceById() {
    try {
      const res = await prisma.productAttributeTerm.deleteMany({
        // where: {
        //     product_attribute_id: attributeId
        // }
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async fileTransferService(payload: {
    sourceDirectory: string;
    destinationDirectory: string;
  }) {
    try {
      let sourceDirectory = payload?.sourceDirectory;
      let destinationDirectory = payload?.destinationDirectory;

      fileTransfer(sourceDirectory, destinationDirectory);

      const res = "";

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async transferProductImageService(payload: {
    sourceDirectory: string;
    destinationDirectory: string;
  }) {
    try {
      let sourceDirectory = payload?.sourceDirectory;
      let destinationDirectory = payload?.destinationDirectory;

      const resFileMove: any = await fileTransferForProductImageAsync(
        sourceDirectory,
        destinationDirectory
      );

      const res = "";

      if (resFileMove?.success) {
        return service_success(true);
      } else {
        return service_error(resFileMove?.error);
      }
    } catch (error) {
      return service_error(error);
    }
  }

  //########## brand Image Migration ############

  async getProductAttribute() {
    try {
      const res = await prisma.productAttribute.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
        },
      });

      // let str = "Hello, world!";
      // let portionToRemove = ", ";
      // str = str.replace(portionToRemove, "");
      // console.log(str); // Output: "Hello world!"

      // const split = res?.description?.split("/");
      // console.log("loggg:: ", split![0])
      // console.log('res:: ', res?.description?.split("/"));

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getBrandDataService() {
    // async getBrandDataService(attrId: any) {
    try {
      const prisma1 = prisma.$extends({
        result: {
          productAttributeTerm: {
            description: {
              needs: { description: true },
              compute(term) {
                const portionToRemove =
                  "https://www.pinkpaws.co.in/wp-content/uploads";
                const portionToRemove2 = "/wp-content/uploads";
                let link = term?.description;
                const split = link?.split("/");
                if (link && split && split[0] === "https:") {
                  link = link.replace(portionToRemove, "./uploads_core");
                  // link = link.replace(portionToRemove, ".");
                  return link;
                } else {
                  if (link) {
                    link = link.replace(portionToRemove2, "./uploads_core");
                    // link = link.replace(portionToRemove2, ".");
                    return link;
                    // return `.${link}`;
                  } else {
                    return link;
                  }
                }
              },
            },
          },
        },
      });
      //  1231njj

      const res = await prisma1.productAttributeTerm.findMany({
        where: {
          product_attribute_id: 1,
          // product_attribute_id: attrId
        },
        select: {
          id: true,
          slug: true,
          description: true,
        },
      });

      // let str = "Hello, world!";
      // let portionToRemove = ", ";
      // str = str.replace(portionToRemove, "");
      // console.log(str); // Output: "Hello world!"

      // const split = res?.description?.split("/");
      // console.log("loggg:: ", split![0])
      // console.log('res:: ', res?.description?.split("/"));

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async productAttributeTermImageService(payload: any) {
    try {
      let sourceDirectory = payload?.description;
      let destinationDirectory = "./uploads/attributes/terms";

      const split = sourceDirectory?.split("/");
      console.log("s: ", split);
      const picName = split[split.length - 1];

      console.log("so: ", sourceDirectory);
      console.log("di:: ", destinationDirectory);
      console.log("pic:: ", picName);
      console.log("termId: ", payload?.id);

      const res = await prisma.productTermImage.create({
        data: {
          image: picName,
          term_id: payload?.id,
        },
      });

      fileTransferForAttributeTerm(
        sourceDirectory,
        destinationDirectory,
        picName
      );

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async productCategoryShowHomePageService(pinkId: number) {
    try {
      const res = await prisma.productCategory.updateMany({
        where: {
          pink_id: pinkId,
        },
        data: {
          show_home_page: true,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async productBrandTermShowHomePageService(pinkId: number) {
    try {
      const res = await prisma.productAttributeTerm.updateMany({
        where: {
          pink_id: pinkId,
        },
        data: {
          show_home_page: true,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async productAttributeTermPageService(pinkId: number) {
    try {
      const res = await prisma.productCategory.updateMany({
        where: {
          pink_id: pinkId,
        },
        data: {
          show_home_page: true,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getProductDataByPinkId(pinkId: number) {
    try {
      const res = await prisma.product.findFirst({
        where: {
          pink_id: pinkId,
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

  async createProductOffer(payload: {
    productId: number;
    pinkId: number;
    rank: number;
  }) {
    try {
      const res = await prisma.offer.create({
        data: {
          pink_id: payload?.pinkId,
          product_id: payload?.productId,
          offer_rank: payload?.rank,
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async getLocalProductIdService() {
    try {
      const res = await prisma.product.findMany({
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

  async migrationGetProductReviewService(pinkProductId: number) {
    try {
      // https://pinktest.altisinfonet.in/wp-json/wc/v3/orders?page=${page}
      const { data } = await axios.get(
        `https://pinkpaws.co.in/wp-json/wc/v3/products/reviews/${pinkProductId}`,
        {
          auth: {
            // username: 'ck_7718e3a262f5b9ebaa486bd9cb3f35578a47bf82',
            // password: 'cs_0cff865ee81b8618f2bf13bf0cf94c03cfe99eda'
            username: process.env.CUSTOMER_KEY!,
            password: process.env.CUSTOMER_SECRET!,
          },
        }
      );

      return service_success(data);
    } catch (error) {
      return service_error(error);
    }
  }

  async deleteOldProductReviewsIfExist(payload: { productId: number }) {
    try {
      let product_review_exist = await prisma.userReview.findFirst({
        where: {
          product_id: payload?.productId,
        },
      });

      console.log("==================>>>>>>>  ", payload?.productId);

      if (product_review_exist && product_review_exist?.id) {
        await prisma.userReview.deleteMany({
          where: {
            product_id: payload?.productId,
          },
        });
      }

      return service_success("done");
    } catch (error) {
      return service_error(error);
    }
  }

  async getUserDetails(payload: { user_email: string }) {
    try {
      let res = null;
      let user_exist = await prisma.user.findFirst({
        where: {
          account_deleted: false,
          email: payload?.user_email,
        },
      });

      if (user_exist && user_exist?.id) {
        res = user_exist;
      }

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async createMigrationProductReviewService(payload: {
    userId: any;
    rating: number;
    review: string;
    product_id: any;
    created_at: any;
    isActivated: ReviewStatus;
  }) {
    try {
      let res = await prisma.userReview.create({
        data: {
          product_id: payload?.product_id,
          item_rating: payload?.rating,
          description: payload?.review,
          user_id: payload?.userId,
          created_at: payload?.created_at,
          review_status:
            payload?.isActivated == ReviewStatus.ACTIVATED
              ? "ACTIVATED"
              : "PENDING",
        },
      });

      return service_success(res);
    } catch (error) {
      return service_error(error);
    }
  }

  async productStockGanesysService(payload: any) {
    try {
      // const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : payload?.resource;
      const siteCode = +payload.SITECODE;
      const itemCode: string = `${payload.ICODE}`;
      const stockQty = +payload.CLOSINGSTOCKQTY;
      const lastModifiedOn = null;
      const min_expiry_date = null;
      const max_expiry_date = null;

      if (isNaN(stockQty)) {
        return service_error({
          message:
            "Invalid Input. Please provide numeric values for stock quantity.",
        });
      }

      const product = await prisma.product.findFirst({
        where: {
          itemCode: itemCode,
        },
      });
      const productVariation = await prisma.productVariation.findFirst({
        where: {
          itemCode: itemCode,
        },
      });
      if (product == null && productVariation == null) {
        return service_error({
          message: "Product with the given item code not found.",
        });
      }

      const tansactionSiteCode = await prisma.storeLocation.findFirst({
        where: {
          site_code: siteCode,
        },
      });
      if (tansactionSiteCode == null) {
        return service_error({
          message: "Invalid site_code",
        });
      }

      const dataExists = await prisma.productStocks.findFirst({
        where: {
          item_code: itemCode,
          site_code: siteCode,
        },
      });
      let manageProductStock: any = null;
      if (dataExists) {
        manageProductStock = await prisma.productStocks.update({
          where: {
            id: dataExists.id,
          },
          data: {
            closing_stock_qty: stockQty,
            lastmodifiedon: new Date(),
            max_expiry_date: max_expiry_date ? new Date(max_expiry_date) : null,
            min_expiry_date: min_expiry_date ? new Date(min_expiry_date) : null,
            genesys_stock_update_paylaod: JSON.stringify(payload),
          },
        });
      } else {
        manageProductStock = await prisma.productStocks.create({
          data: {
            item_code: itemCode,
            site_code: siteCode,
            closing_stock_qty: stockQty,
            lastmodifiedon: new Date(),
            max_expiry_date: max_expiry_date ? new Date(max_expiry_date) : null,
            min_expiry_date: min_expiry_date ? new Date(min_expiry_date) : null,
            genesys_stock_update_paylaod: JSON.stringify(payload),
          },
        });
      }
      const Stock = await prisma.productStocks.aggregate({
        where: {
          item_code: itemCode,
        },
        _sum: {
          closing_stock_qty: true,
        },
      });
      const totalStock = Stock?._sum?.closing_stock_qty ?? 0;
      console.log("totalStock+++++++>>>>>>", totalStock);
      let getStockStatusIdForProductOutOfStock =
        await prisma.productStockStatus.findFirst({
          where: {
            title: "Out of stock",
          },
        });
      let getStockStatusIdForProductInStock =
        await prisma.productStockStatus.findFirst({
          where: {
            title: "In stock",
          },
        });

      let updateProductStock;
      if (productVariation?.id) {
        updateProductStock = await prisma.productVariation.update({
          where: {
            itemCode: itemCode,
          },
          data: {
            stock_status_id:
              totalStock > 0
                ? getStockStatusIdForProductInStock?.id
                : getStockStatusIdForProductOutOfStock?.id,
            stock_quantity: totalStock,
            genesys_stock_update_paylaod: `${payload?.resource}`,
          },
        });
      } else {
        updateProductStock = await prisma.product.update({
          where: {
            itemCode: itemCode,
          },
          data: {
            stock_status_id:
              totalStock > 0
                ? getStockStatusIdForProductInStock?.id
                : getStockStatusIdForProductOutOfStock?.id,
            stock_quantity: totalStock,
            genesys_stock_update_paylaod: `${payload?.resource}`,
          },
        });
      }
      // console.log("updateProductStock+++++++>>>>>>", updateProductStock);

      const result = [];
      if (manageProductStock) {
        result.push({
          itemCode: manageProductStock.itemCode,
          siteCode: manageProductStock.site_code,
          closing_stock_qty: manageProductStock.closing_stock_qty,
          lastModifiedOn: manageProductStock.lastmodifiedon,
          max_expiry_date: manageProductStock.max_expiry_date,
          min_expiry_date: manageProductStock.min_expiry_date,
        });
      }
      return service_success(result);
    } catch (error) {
      return service_error(error);
    }
  }

  async productArticleService(payload: any) {
    try {
      // const resource = typeof payload?.resource === 'string' ? JSON.parse(payload?.resource) : payload?.resource;
      // d
      const articleCode = payload?.record?.article_code;
      const articleName = payload?.record?.article_name;

      if (articleCode == null || articleCode == "" || isNaN(articleCode)) {
        return service_error({
          message: `Invalid Input. Please provide numeric values for article code. ( article_code: ${articleCode} )`,
          payload: payload,
        });
      }

      if (articleName == null || articleName == "") {
        return service_error({
          message: `Invalid Input. Please provide string values for article name. ( article_name: ${articleName} )`,
          payload: payload,
        });
      }

      let articleCodeCheck = await prisma.productArticlesGenesys.count({
        where: {
          article_code: articleCode,
        },
      });

      let res = null;

      if (articleCodeCheck > 0) {
        return service_error({
          message: `Article is already exist! ( article_code: ${articleCode} )`,
          payload,
        });
        // res = await prisma.productArticlesGenesys.update({
        //     where: {
        //         article_code: articleCode
        //     },
        //     data: {
        //         article_name: articleName
        //     }
        // });
      } else {
        res = await prisma.productArticlesGenesys.create({
          data: {
            article_name: articleName,
            article_code: articleCode,
          },
        });
      }

      const result = [];
      if (res && res?.id) {
        // let checkProductArtileCode = await prisma.product.findFirst({
        //   where: {
        //     sku: `${articleCode}`,
        //   },
        // });

        // let checkProductVeriantArticleCode =
        //   await prisma.productVariation.findFirst({
        //     where: {
        //       sku: `${articleCode}`,
        //     },
        //   });

        // if (
        //   (checkProductArtileCode && checkProductArtileCode?.id) ||
        //   (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)
        // ) {
        //   if (checkProductArtileCode && checkProductArtileCode?.id) {
        //     await prisma.productArticlesGenesys.update({
        //       where: {
        //         article_code: articleCode,
        //       },
        //       data: {
        //         product_id: checkProductArtileCode?.id,
        //       },
        //     });
        //   } else if (
        //     checkProductVeriantArticleCode &&
        //     checkProductVeriantArticleCode?.id
        //   ) {
        //     await prisma.productArticlesGenesys.update({
        //       where: {
        //         article_code: articleCode,
        //       },
        //       data: {
        //         product_id: checkProductVeriantArticleCode?.product_id,
        //       },
        //     });
        //   }
        // }

        result.push({
          article_code: res?.article_code,
          article_name: res?.article_name,
          last_modified_on: res?.date_modified,
        });

        return service_success(result);
      } else {
        return service_error({
          message: "Something went wrong! Please try again.",
          payload,
        });
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async productInventoryGroupService(payload: any) {
    try {
      const groupCode = payload?.record?.group_code;
      const groupName = payload?.record?.group_name
        ? `${payload?.record?.group_name}`.replace(/\s+/g, " ").trim()
        : "";
      const parentCode = payload?.record?.parent_code;
      const level = payload?.record?.level; // [Division / Section / Department]

      if (groupCode == null || groupCode == "" || isNaN(groupCode)) {
        return service_error({
          message: `Invalid Input. Please provide numeric value for group code. ( group_code: ${groupCode} )`,
          payload: payload,
        });
      }

      if (groupName == null || groupName == "") {
        return service_error({
          message: `Invalid Input. Please provide string value for group name. ( group_name: ${groupName} )`,
          payload: payload,
        });
      }

      if (level == null || level == "") {
        return service_error({
          message: `Invalid Input. Please provide valid string value for level. ( level: ${level} )`,
          payload: payload,
        });
      }

      if (
        (level === "Section" || level === "Department") &&
        (parentCode == null || parentCode == "" || isNaN(parentCode))
      ) {
        return service_error({
          message: `Invalid Input. Please provide valid numeric value for parent code. ( parent_code: ${parentCode} )`,
          payload: payload,
        });
      }

      let res = null;

      if (level === "Division") {
        let groupCodeCheck = await prisma.productCategory.count({
          where: {
            group_code_genesys: groupCode,
          },
        });

        if (groupCodeCheck > 0) {
          return service_error({
            message: `Group Code is already exist! ( group_code: ${groupCode} )`,
            payload: payload,
          });
          // res = await prisma.productArticlesGenesys.update({
          //     where: {
          //         article_code: articleCode
          //     },
          //     data: {
          //         article_name: articleName
          //     }
          // });
        } else {
          let checkGroupName = await prisma.productCategory.findFirst({
            where: {
              name: groupName,
            },
          });

          if (checkGroupName && checkGroupName?.id) {
            res = await prisma.productCategory.update({
              where: {
                id: checkGroupName?.id,
              },
              data: {
                group_code_genesys: groupCode,
              },
            });
          } else {
            const newSlug = groupName
              .trim()
              .toLowerCase()
              .replace(/[\W_]+/g, "-")
              .replace(/^-+|-+$/g, "");

            let loop = 1;
            let count = 1;
            let tempSlug = newSlug;

            do {
              const slugCheck = await prisma.productCategory.count({
                where: {
                  slug: tempSlug,
                },
              });

              if (!slugCheck) {
                loop = 0;
              } else {
                tempSlug = `${newSlug}-${count}`;
                count++;
              }
            } while (loop);

            res = await prisma.productCategory.create({
              data: {
                group_code_genesys: groupCode,
                name: groupName,
                slug: tempSlug,
              },
            });
          }
        }
      } else if (level === "Section" || level === "Department") {
        let groupCodeCheck = await prisma.productCategory.count({
          where: {
            group_code_genesys: groupCode,
          },
        });

        if (groupCodeCheck > 0) {
          return service_error({
            message: `Group Code is already exist! ( group_code: ${groupCode} )`,
            payload: payload,
          });
          // res = await prisma.productArticlesGenesys.update({
          //     where: {
          //         article_code: articleCode
          //     },
          //     data: {
          //         article_name: articleName
          //     }
          // });
        } else {
          let checkParentCode = await prisma.productCategory.findFirst({
            where: {
              group_code_genesys: parentCode,
            },
          });

          if (!(checkParentCode && checkParentCode?.id)) {
            return service_error({
              message: `Parent Code doesn't exist! ( parent_code: ${parentCode} ) `,
              payload: payload,
            });
          }

          let checkGroupName = await prisma.productCategory.findFirst({
            where: {
              name: groupName,
            },
          });

          if (checkGroupName && checkGroupName?.id) {
            res = await prisma.productCategory.update({
              where: {
                id: checkGroupName?.id,
              },
              data: {
                group_code_genesys: groupCode,
              },
            });
          } else {
            const newSlug = groupName
              .trim()
              .toLowerCase()
              .replace(/[\W_]+/g, "-")
              .replace(/^-+|-+$/g, "");

            let loop = 1;
            let count = 1;
            let tempSlug = newSlug;

            do {
              const slugCheck = await prisma.productCategory.count({
                where: {
                  slug: tempSlug,
                },
              });

              if (!slugCheck) {
                loop = 0;
              } else {
                tempSlug = `${newSlug}-${count}`;
                count++;
              }
            } while (loop);

            res = await prisma.productCategory.create({
              data: {
                group_code_genesys: groupCode,
                name: groupName,
                slug: tempSlug,
                parent: checkParentCode?.id,
              },
            });
          }
        }
      } else {
        return service_error({
          message: `Invalid Input. Please provide valid string value for level. ( level:  ${level} )`,
          payload: payload,
        });
      }

      const result = [];
      if (res && res?.id) {
        result.push({
          group_code: res?.group_code_genesys,
          group_name: res?.name,
        });

        return service_success(result);
      } else {
        return service_error({
          message: "Something went wrong! Please try again.",
          payload: payload,
        });
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async productGanesysItemService(payload: any) {
    try {
      const itemCode = payload?.record?.icode
        ? `${payload?.record?.icode}`.replace(/\s+/g, " ").trim()
        : "";
      const articleCode = payload?.record?.article_code
        ? `${payload?.record?.article_code}`.replace(/\s+/g, " ").trim()
        : "";

      const itemName = payload?.record?.item_name && Object.keys(payload?.record?.item_name).length > 0
        ? `${payload?.record?.item_name}`.replace(/\s+/g, " ").trim()
        : "";
      const mrp = payload?.record?.mrp ? +payload.record?.mrp : 0;
      const departmentCode = payload?.record?.department_code;
      const brandName = payload?.record?.description2
        ? `${payload.record?.description2}`.replace(/\s+/g, " ").trim()
        : "";
      const packsize = payload?.record?.category6_name
        ? `${payload?.record?.category6_name}`.replace(/\s+/g, " ").trim()
        : "";

      if (itemCode == null || itemCode == "") {
        return service_error({
          message: `Invalid Input. Please provide valid string value for item code. ( item_code: ${itemCode})`,
          payload: payload,
        });
      }

      //   let item = "";

      //         const iame = item  && Object.keys(item).length > 0
      //     ? `${item}`.replace(/\s+/g, " ").trim()
      //     : "";

      //   console.log("itemCode", iame, "kkk");
      //   return service_success(true);

      // if (itemName == null || itemName == '') {
      //     return service_error({
      //         message: `Invalid Input. Please provide valid string value for item name. ( item_name: ${itemName})`,
      //         payload: payload
      //     });
      // }

      // if (typeof mrp == "number") {
      //     return service_error({
      //         message: "Invalid Input. Please provide valid decimal value for mrp.",
      //     });
      // }

      if (articleCode == null || articleCode == "") {
        // if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
        return service_error({
          message: `Invalid Input. Please provide article code. ( article_code: ${articleCode})`,
          payload: payload,
          // message: "Invalid Input. Please provide numeric value for article code.",
        });
      }

      // ######################################## temporary comment #########################################
      // if (departmentCode == null || departmentCode == '' || isNaN(departmentCode)) {
      //     return service_error({
      //         message: "Invalid Input. Please provide numeric value for department code.",
      //     });
      // }

      // let checkDepartmentCode = await prisma.productCategory.findFirst({
      //     where: {
      //         group_code_genesys: departmentCode
      //     }
      // });

      // if (!(checkDepartmentCode && checkDepartmentCode?.id)) {
      //     return service_error({
      //         message: "Department code doesn't exist in our record!",
      //     });
      // }

      // ##########################################################################################

      let res = null;

      let checkProductItemCode = await prisma.product.findFirst({
        where: {
          itemCode: `${itemCode}`,
        },
      });

      let checkProductVariationItemCode =
        await prisma.productVariation.findFirst({
          where: {
            itemCode: `${itemCode}`,
          },
        });

      if (
        (checkProductItemCode && checkProductItemCode?.id) ||
        (checkProductVariationItemCode && checkProductVariationItemCode?.id)
      ) {
        if (checkProductItemCode && checkProductItemCode?.id) {
          let dbSku = `${checkProductItemCode?.sku}`;

          if (dbSku !== `${articleCode}`) {
            return service_error({
              message: `Item Code is already exist! ( item_code: ${itemCode} )`,
              payload: payload,
            });
          }
        } else if (
          checkProductVariationItemCode &&
          checkProductVariationItemCode?.id
        ) {
          let dbSku = `${checkProductVariationItemCode?.sku}`;

          if (dbSku !== `${articleCode}`) {
            return service_error({
              message: `Item Code is already exist!  ( item_code: ${itemCode} )`,
              payload: payload,
            });
          }
        }
      }

      let checkProductArtileCode = await prisma.product.findFirst({
        where: {
          sku: `${articleCode}`,
        },
      });

      // if (!(checkProductArtileCode && checkProductArtileCode?.id)) {
      //     return service_error({
      //         message: "Article code is already exist in our record. please provide another one!",
      //     });
      // }

      let checkProductVeriantArticleCode =
        await prisma.productVariation.findFirst({
          where: {
            sku: `${articleCode}`,
          },
        });

      // if (!(checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
      //     return service_error({
      //         message: "Item code is already exist in our record. please provide another one!",
      //     });
      // }

      // if (false) {
      if (
        (checkProductArtileCode && checkProductArtileCode?.id) ||
        (checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)
      ) {
        // return service_error({ message: 'You have provided dublicate article code!' });

        if (checkProductArtileCode && checkProductArtileCode?.id) {
          let isItValid = await prisma.product.findFirst({
            where: {
              sku: `${articleCode}`,
              itemCode: `${itemCode}`,
            },
          });

          if (isItValid && isItValid?.id) {
            const newSlug = itemName
              .trim()
              .toLowerCase()
              .replace(/[\W_]+/g, "-")
              .replace(/^-+|-+$/g, "");

            let loop = 1;
            let count = 1;
            let tempSlug = newSlug;

            do {
              const slugCheck = await prisma.product.count({
                where: {
                  slug: tempSlug,
                },
              });

              if (!slugCheck) {
                loop = 0;
              } else {
                tempSlug = `${newSlug}-${count}`;
                count++;
              }
            } while (loop);

            res = await prisma.product.update({
              where: {
                id: checkProductArtileCode?.id,
              },
              data: {
                name: itemName,
                slug: tempSlug,
                regular_price: mrp,
                price: mrp,
                date_modified: new Date(),
              },
            });

            if (res && res?.id) {
              // ############################################# temporary comment #################################
              if (departmentCode != null && departmentCode != "") {
                let getProductIdByDapartmentCode =
                  await prisma.productCategory.findFirst({
                    where: {
                      group_code_genesys: departmentCode,
                    },
                  });

                if (
                  getProductIdByDapartmentCode &&
                  getProductIdByDapartmentCode?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: res.id,
                    },
                    data: {
                      categories: {
                        connect: {
                          id: getProductIdByDapartmentCode?.id,
                        },
                      },
                    },
                  });
                }
              }
              // #################################################################################################

              // if (brandName != '') {
              //     let getBrandId = await prisma.productAttribute.findFirst({
              //         where: {
              //             name: "BRAND"
              //         }
              //     });

              //     if (!(getBrandId && getBrandId?.id)) {
              //         return service_error({
              //             message: "Something went wrong. please try again!",
              //         });
              //     }

              //     let checkBrandName = await prisma.productAttributeTerm.findFirst({
              //         where: {
              //             name: brandName ? brandName.trim() : "",
              //             product_attribute_id: getBrandId?.id
              //         }
              //     });

              //     if (checkBrandName && checkBrandName?.id) {
              //         await prisma.product.update({
              //             where: {
              //                 id: res?.id
              //             },
              //             data: {
              //                 attributes: {
              //                     connect: {
              //                         id: getBrandId?.id
              //                     }
              //                 }
              //             }
              //         });

              //         await prisma.productAttributeItem.create({
              //             data: {
              //                 product_id: res?.id,
              //                 attribute_id: getBrandId?.id,
              //                 visible: false,
              //                 variation: false
              //             }
              //         });

              //         await prisma.productToProductTerm.create({
              //             data: {
              //                 attribute_id: getBrandId?.id,
              //                 product_id: res?.id,
              //                 term_id: checkBrandName?.id
              //             }
              //         });
              //     } else {
              //         const termNewSlug = (brandName).trim()
              //             .toLowerCase()
              //             .replace(/[\W_]+/g, '-')
              //             .replace(/^-+|-+$/g, '');

              //         let loop = 1;
              //         let count = 1;
              //         let tempTermSlug = termNewSlug;

              //         do {
              //             const slugCheck = await prisma.productAttributeTerm.count({
              //                 where: {
              //                     slug: tempTermSlug
              //                 }
              //             });

              //             if (!slugCheck) {
              //                 loop = 0;
              //             } else {
              //                 tempTermSlug = `${termNewSlug}-${count}`;
              //                 count++;
              //             }
              //         } while (loop);

              //         let getStatusIdForTerm = await prisma.status.findFirst({
              //             where: {
              //                 title: 'Published'
              //             }
              //         });

              //         let createProductAttributeTerm = await prisma.productAttributeTerm.create({
              //             data: {
              //                 name: brandName,
              //                 slug: tempTermSlug,
              //                 product_attribute_id: getBrandId?.id,
              //                 status_id: getStatusIdForTerm?.id
              //             }
              //         });

              //         if (createProductAttributeTerm && createProductAttributeTerm?.id) {
              //             await prisma.product.update({
              //                 where: {
              //                     id: res?.id
              //                 },
              //                 data: {
              //                     attributes: {
              //                         connect: {
              //                             id: getBrandId?.id
              //                         }
              //                     }
              //                 }
              //             });

              //             await prisma.productAttributeItem.create({
              //                 data: {
              //                     product_id: res?.id,
              //                     attribute_id: getBrandId?.id,
              //                     visible: false,
              //                     variation: false
              //                 }
              //             });

              //             await prisma.productToProductTerm.create({
              //                 data: {
              //                     attribute_id: getBrandId?.id,
              //                     product_id: res?.id,
              //                     term_id: createProductAttributeTerm?.id
              //                 }
              //             });
              //         }

              //     }
              // }
            }
          } else {
            return service_error({
              message: `Article Code and item Code haven't matched! Please provide valid info! ( article_code: ${articleCode} & item_code: ${itemCode} )`,
              payload: payload,
            });
          }
        } else if (
          checkProductVeriantArticleCode &&
          checkProductVeriantArticleCode?.id
        ) {
          let isItValid = await prisma.product.findFirst({
            where: {
              sku: `${articleCode}`,
              itemCode: `${itemCode}`,
            },
          });

          if (isItValid && isItValid?.id) {
            res = await prisma.productVariation.update({
              where: {
                id: checkProductVeriantArticleCode?.id,
              },
              data: {
                regular_price: `${mrp}`,
                price: `${mrp}`,
                date_modified: new Date(),
                manage_stock: true,
              },
            });

            // if (res && res?.id) {

            // }
          } else {
            return service_error({
              message: `Article Code and item Code haven't matched! Please provide valid info! ( article_code: ${articleCode} & item_code: ${itemCode} )`,
              payload: payload,
            });
          }
        }
      } else {
        // connect with article code
        if (packsize != "") {
          let packSizeStr = packsize.replace(/\s+/g, " ").trim();
          let itemNameStr = itemName
            .replace(`${packSizeStr}`, "")
            .replace(/\s+/g, " ")
            .trim();

          let checkProductName = await prisma.product.findFirst({
            where: {
              name: itemNameStr,
            },
          });

          if (checkProductName && checkProductName?.id) {
            let typeId = await prisma.productType.findFirst({
              where: {
                title: "Variable Product",
              },
            });

            if (!(typeId && typeId?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getStatusIdForProduct = await prisma.status.findFirst({
              where: {
                title: "Pending",
                // title: 'Published'
              },
            });

            if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getCatalogVisibilityIdForProduct =
              await prisma.productCatalogVisibility.findFirst({
                where: {
                  title: "visible",
                },
              });

            if (
              !(
                getCatalogVisibilityIdForProduct &&
                getCatalogVisibilityIdForProduct?.id
              )
            ) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getStockStatusIdForProduct =
              await prisma.productStockStatus.findFirst({
                where: {
                  title: "Out of stock",
                },
              });

            if (
              !(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)
            ) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            // ############################################# temporary comment #################################
            if (departmentCode != null && departmentCode != "") {
              let getProductIdByDapartmentCode =
                await prisma.productCategory.findFirst({
                  where: {
                    group_code_genesys: departmentCode,
                  },
                });

              if (
                getProductIdByDapartmentCode &&
                getProductIdByDapartmentCode?.id
              ) {
                await prisma.product.update({
                  where: {
                    id: checkProductName?.id,
                  },
                  data: {
                    categories: {
                      connect: {
                        id: getProductIdByDapartmentCode?.id,
                      },
                    },
                  },
                });
              }
            }
            // ####################################################################################################

            if (brandName != "") {
              let getBrandId = await prisma.productAttribute.findFirst({
                where: {
                  name: "BRAND",
                },
              });

              if (!(getBrandId && getBrandId?.id)) {
                return service_error({
                  message: "Something went wrong. please try again!",
                  payload: payload,
                });
              }

              let checkBrandName = await prisma.productAttributeTerm.findFirst({
                where: {
                  name: brandName ? brandName.trim() : "",
                  product_attribute_id: getBrandId?.id,
                },
              });

              if (checkBrandName && checkBrandName?.id) {
                await prisma.product.update({
                  where: {
                    id: checkProductName?.id,
                  },
                  data: {
                    attributes: {
                      connect: {
                        id: getBrandId?.id,
                      },
                    },
                  },
                });

                await prisma.productAttributeItem.create({
                  data: {
                    product_id: checkProductName?.id,
                    attribute_id: getBrandId?.id,
                    visible: false,
                    variation: false,
                  },
                });

                await prisma.productToProductTerm.create({
                  data: {
                    attribute_id: getBrandId?.id,
                    product_id: checkProductName?.id,
                    term_id: checkBrandName?.id,
                  },
                });
              } else {
                const termNewSlug = brandName
                  .trim()
                  .toLowerCase()
                  .replace(/[\W_]+/g, "-")
                  .replace(/^-+|-+$/g, "");

                let loop = 1;
                let count = 1;
                let tempTermSlug = termNewSlug;

                do {
                  const slugCheck = await prisma.productAttributeTerm.count({
                    where: {
                      slug: tempTermSlug,
                    },
                  });

                  if (!slugCheck) {
                    loop = 0;
                  } else {
                    tempTermSlug = `${termNewSlug}-${count}`;
                    count++;
                  }
                } while (loop);

                let getStatusIdForTerm = await prisma.status.findFirst({
                  where: {
                    title: "Published",
                  },
                });

                let createProductAttributeTerm =
                  await prisma.productAttributeTerm.create({
                    data: {
                      name: brandName,
                      slug: tempTermSlug,
                      product_attribute_id: getBrandId?.id,
                      status_id: getStatusIdForTerm?.id,
                    },
                  });

                if (
                  createProductAttributeTerm &&
                  createProductAttributeTerm?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: checkProductName?.id,
                    },
                    data: {
                      attributes: {
                        connect: {
                          id: getBrandId?.id,
                        },
                      },
                    },
                  });

                  await prisma.productAttributeItem.create({
                    data: {
                      product_id: checkProductName?.id,
                      attribute_id: getBrandId?.id,
                      visible: false,
                      variation: false,
                    },
                  });

                  await prisma.productToProductTerm.create({
                    data: {
                      attribute_id: getBrandId?.id,
                      product_id: checkProductName?.id,
                      term_id: createProductAttributeTerm?.id,
                    },
                  });
                }
              }
            }

            res = await prisma.productVariation.create({
              data: {
                product_id: checkProductName?.id,
                sku: `${articleCode}`,
                itemCode: `${itemCode}`,
                type_id: typeId?.id,
                regular_price: `${mrp}`,
                price: `${mrp}`,
                status_id: getStatusIdForProduct?.id,
                stock_quantity: 0,
                stock_status_id: getStockStatusIdForProduct?.id,
                date_created: new Date(),
                date_modified: new Date(),
              },
            });

            // packsize work
            let getPackSizeId = await prisma.productAttribute.findFirst({
              where: {
                name: "PACKSIZE",
              },
            });

            if (!(getPackSizeId && getPackSizeId?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let checkPackSizeName = await prisma.productAttributeTerm.findFirst(
              {
                where: {
                  name: packSizeStr ? packSizeStr : "",
                  product_attribute_id: getPackSizeId?.id,
                },
              }
            );

            if (checkPackSizeName && checkPackSizeName?.id) {
              await prisma.product.update({
                where: {
                  id: checkProductName?.id,
                },
                data: {
                  attributes: {
                    connect: {
                      id: getPackSizeId?.id,
                    },
                  },
                },
              });

              await prisma.productAttributeItem.create({
                data: {
                  product_id: checkProductName?.id,
                  attribute_id: getPackSizeId?.id,
                  visible: true,
                  variation: true,
                },
              });

              await prisma.productToProductTerm.create({
                data: {
                  attribute_id: getPackSizeId?.id,
                  product_id: checkProductName?.id,
                  term_id: checkPackSizeName?.id,
                },
              });
            } else {
              const termNewSlug = packSizeStr
                .trim()
                .toLowerCase()
                .replace(/[\W_]+/g, "-")
                .replace(/^-+|-+$/g, "");

              let loop = 1;
              let count = 1;
              let tempTermSlug = termNewSlug;

              do {
                const slugCheck = await prisma.productAttributeTerm.count({
                  where: {
                    slug: tempTermSlug,
                  },
                });

                if (!slugCheck) {
                  loop = 0;
                } else {
                  tempTermSlug = `${termNewSlug}-${count}`;
                  count++;
                }
              } while (loop);

              let getStatusIdForTerm = await prisma.status.findFirst({
                where: {
                  title: "Published",
                },
              });

              let createProductAttributeTerm =
                await prisma.productAttributeTerm.create({
                  data: {
                    name: packSizeStr,
                    slug: tempTermSlug,
                    product_attribute_id: getPackSizeId?.id,
                    status_id: getStatusIdForTerm?.id,
                  },
                });

              if (
                createProductAttributeTerm &&
                createProductAttributeTerm?.id
              ) {
                await prisma.product.update({
                  where: {
                    id: checkProductName?.id,
                  },
                  data: {
                    attributes: {
                      connect: {
                        id: getPackSizeId?.id,
                      },
                    },
                  },
                });

                await prisma.productAttributeItem.create({
                  data: {
                    product_id: checkProductName?.id,
                    attribute_id: getPackSizeId?.id,
                    visible: true,
                    variation: true,
                  },
                });

                await prisma.productToProductTerm.create({
                  data: {
                    attribute_id: getPackSizeId?.id,
                    product_id: checkProductName?.id,
                    term_id: createProductAttributeTerm?.id,
                  },
                });
              }
            }

            // packsize work end

            if (res && res?.id) {
              let variationCheck = await prisma.productAttributeItem.findFirst({
                where: {
                  product_id: checkProductName?.id,
                  attribute_id: getPackSizeId?.id,
                },
                select: {
                  visible: true,
                  variation: true,
                },
              });

              if (variationCheck?.variation) {
                await prisma.productVariation.update({
                  where: {
                    id: res?.id,
                  },
                  data: {
                    attributes: {
                      connect: [
                        {
                          id: getPackSizeId?.id,
                        },
                      ],
                    },
                  },
                });

                let termCount =
                  await prisma.productVariationToProductTerm.count({
                    where: {
                      attribute_variation_id: getPackSizeId?.id,
                      product_variation_id: res?.id,
                    },
                  });

                if (termCount) {
                  let termDelete =
                    await prisma.productVariationToProductTerm.deleteMany({
                      where: {
                        attribute_variation_id: getPackSizeId?.id,
                        product_variation_id: res?.id,
                      },
                    });

                  if (termDelete?.count) {
                    let checkPackSizeName =
                      await prisma.productAttributeTerm.findFirst({
                        where: {
                          name: packSizeStr ? packSizeStr : "",
                          product_attribute_id: getPackSizeId?.id,
                        },
                      });

                    if (checkPackSizeName && checkPackSizeName?.id) {
                      await prisma.productVariationToProductTerm.create({
                        data: {
                          attribute_variation_id: getPackSizeId?.id,
                          product_variation_id: res?.id,
                          term_variation_id: checkPackSizeName?.id,
                        },
                      });
                    }
                  }
                } else {
                  let checkPackSizeName =
                    await prisma.productAttributeTerm.findFirst({
                      where: {
                        name: packSizeStr ? packSizeStr : "",
                        product_attribute_id: getPackSizeId?.id,
                      },
                    });

                  if (checkPackSizeName && checkPackSizeName?.id) {
                    await prisma.productVariationToProductTerm.create({
                      data: {
                        attribute_variation_id: getPackSizeId?.id,
                        product_variation_id: res?.id,
                        term_variation_id: checkPackSizeName?.id,
                      },
                    });
                  }
                }
              }
            }

            //################# article code connection.........
            // let articleCodeCheck =
            //   await prisma.productArticlesGenesys.findFirst({
            //     where: {
            //       article_code: Number(articleCode),
            //     },
            //   });

            // if (articleCodeCheck && articleCodeCheck?.id) {
            //   await prisma.productArticlesGenesys.update({
            //     where: {
            //       article_code: Number(articleCode),
            //     },
            //     data: {
            //       article_name: itemNameStr,
            //       product_id: checkProductName?.id,
            //     },
            //   });
            // } else {
            //   await prisma.productArticlesGenesys.create({
            //     data: {
            //       article_code: Number(articleCode),
            //       article_name: itemNameStr,
            //       product_id: checkProductName?.id,
            //     },
            //   });
            // }
            // ########################
          } else {
            const newSlug = itemNameStr
              .trim()
              .toLowerCase()
              .replace(/[\W_]+/g, "-")
              .replace(/^-+|-+$/g, "");

            let loop = 1;
            let count = 1;
            let tempSlug = newSlug;

            do {
              const slugCheck = await prisma.product.count({
                where: {
                  slug: tempSlug,
                },
              });

              if (!slugCheck) {
                loop = 0;
              } else {
                tempSlug = `${newSlug}-${count}`;
                count++;
              }
            } while (loop);

            let typeId = await prisma.productType.findFirst({
              where: {
                title: "Variable Product",
              },
            });

            if (!(typeId && typeId?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getStatusIdForProduct = await prisma.status.findFirst({
              where: {
                title: "Pending",
                // title: 'Published'
              },
            });

            if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getCatalogVisibilityIdForProduct =
              await prisma.productCatalogVisibility.findFirst({
                where: {
                  title: "visible",
                },
              });

            if (
              !(
                getCatalogVisibilityIdForProduct &&
                getCatalogVisibilityIdForProduct?.id
              )
            ) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getStockStatusIdForProduct =
              await prisma.productStockStatus.findFirst({
                where: {
                  title: "Out of stock",
                },
              });

            if (
              !(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)
            ) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            res = await prisma.product.create({
              data: {
                name: itemNameStr,
                slug: tempSlug,
                type_id: typeId?.id,
                // sku: `${articleCode}`,
                // itemCode: `${itemCode}`,
                regular_price: 0,
                price: 0,
                status_id: getStatusIdForProduct?.id,
                catalog_visibility_id: getCatalogVisibilityIdForProduct?.id,
                stock_quantity: 0,
                manage_stock: true,
                stock_status_id: getStockStatusIdForProduct?.id,
                date_created: new Date(),
                date_modified: new Date(),
              },
            });

            if (res && res?.id) {
              // ############################################# temporary comment #################################
              if (departmentCode != null && departmentCode != "") {
                let getProductIdByDapartmentCode =
                  await prisma.productCategory.findFirst({
                    where: {
                      group_code_genesys: departmentCode,
                    },
                  });

                if (
                  getProductIdByDapartmentCode &&
                  getProductIdByDapartmentCode?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: res.id,
                    },
                    data: {
                      categories: {
                        connect: {
                          id: getProductIdByDapartmentCode?.id,
                        },
                      },
                    },
                  });
                }
              }

              // ################################################################################################

              if (brandName != "") {
                let getBrandId = await prisma.productAttribute.findFirst({
                  where: {
                    name: "BRAND",
                  },
                });

                if (!(getBrandId && getBrandId?.id)) {
                  return service_error({
                    message: "Something went wrong. please try again!",
                    payload: payload,
                  });
                }

                let checkBrandName =
                  await prisma.productAttributeTerm.findFirst({
                    where: {
                      name: brandName ? brandName.trim() : "",
                      product_attribute_id: getBrandId?.id,
                    },
                  });

                if (checkBrandName && checkBrandName?.id) {
                  await prisma.product.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      attributes: {
                        connect: {
                          id: getBrandId?.id,
                        },
                      },
                    },
                  });

                  await prisma.productAttributeItem.create({
                    data: {
                      product_id: res?.id,
                      attribute_id: getBrandId?.id,
                      visible: false,
                      variation: false,
                    },
                  });

                  await prisma.productToProductTerm.create({
                    data: {
                      attribute_id: getBrandId?.id,
                      product_id: res?.id,
                      term_id: checkBrandName?.id,
                    },
                  });
                } else {
                  const termNewSlug = brandName
                    .trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, "-")
                    .replace(/^-+|-+$/g, "");

                  let loop = 1;
                  let count = 1;
                  let tempTermSlug = termNewSlug;

                  do {
                    const slugCheck = await prisma.productAttributeTerm.count({
                      where: {
                        slug: tempTermSlug,
                      },
                    });

                    if (!slugCheck) {
                      loop = 0;
                    } else {
                      tempTermSlug = `${termNewSlug}-${count}`;
                      count++;
                    }
                  } while (loop);

                  let getStatusIdForTerm = await prisma.status.findFirst({
                    where: {
                      title: "Published",
                    },
                  });

                  let createProductAttributeTerm =
                    await prisma.productAttributeTerm.create({
                      data: {
                        name: brandName,
                        slug: tempTermSlug,
                        product_attribute_id: getBrandId?.id,
                        status_id: getStatusIdForTerm?.id,
                      },
                    });

                  if (
                    createProductAttributeTerm &&
                    createProductAttributeTerm?.id
                  ) {
                    await prisma.product.update({
                      where: {
                        id: res?.id,
                      },
                      data: {
                        attributes: {
                          connect: {
                            id: getBrandId?.id,
                          },
                        },
                      },
                    });

                    await prisma.productAttributeItem.create({
                      data: {
                        product_id: res?.id,
                        attribute_id: getBrandId?.id,
                        visible: false,
                        variation: false,
                      },
                    });

                    await prisma.productToProductTerm.create({
                      data: {
                        attribute_id: getBrandId?.id,
                        product_id: res?.id,
                        term_id: createProductAttributeTerm?.id,
                      },
                    });
                  }
                }
              }

              let productVariation = await prisma.productVariation.create({
                data: {
                  product_id: res.id,
                  sku: `${articleCode}`,
                  itemCode: `${itemCode}`,
                  type_id: typeId?.id,
                  regular_price: `${mrp}`,
                  price: `${mrp}`,
                  status_id: getStatusIdForProduct?.id,
                  stock_quantity: 0,
                  stock_status_id: getStockStatusIdForProduct?.id,
                  date_created: new Date(),
                  date_modified: new Date(),
                },
              });

              // packsize work
              let getPackSizeId = await prisma.productAttribute.findFirst({
                where: {
                  name: "PACKSIZE",
                },
              });

              if (!(getPackSizeId && getPackSizeId?.id)) {
                return service_error({
                  message: "Something went wrong. please try again!",
                  payload: payload,
                });
              }

              let checkPackSizeName =
                await prisma.productAttributeTerm.findFirst({
                  where: {
                    name: packSizeStr ? packSizeStr : "",
                    product_attribute_id: getPackSizeId?.id,
                  },
                });

              if (checkPackSizeName && checkPackSizeName?.id) {
                await prisma.product.update({
                  where: {
                    id: res?.id,
                  },
                  data: {
                    attributes: {
                      connect: {
                        id: getPackSizeId?.id,
                      },
                    },
                  },
                });

                await prisma.productAttributeItem.create({
                  data: {
                    product_id: res?.id,
                    attribute_id: getPackSizeId?.id,
                    visible: true,
                    variation: true,
                  },
                });

                await prisma.productToProductTerm.create({
                  data: {
                    attribute_id: getPackSizeId?.id,
                    product_id: res?.id,
                    term_id: checkPackSizeName?.id,
                  },
                });
              } else {
                const termNewSlug = packSizeStr
                  .trim()
                  .toLowerCase()
                  .replace(/[\W_]+/g, "-")
                  .replace(/^-+|-+$/g, "");

                let loop = 1;
                let count = 1;
                let tempTermSlug = termNewSlug;

                do {
                  const slugCheck = await prisma.productAttributeTerm.count({
                    where: {
                      slug: tempTermSlug,
                    },
                  });

                  if (!slugCheck) {
                    loop = 0;
                  } else {
                    tempTermSlug = `${termNewSlug}-${count}`;
                    count++;
                  }
                } while (loop);

                let getStatusIdForTerm = await prisma.status.findFirst({
                  where: {
                    title: "Published",
                  },
                });

                let createProductAttributeTerm =
                  await prisma.productAttributeTerm.create({
                    data: {
                      name: packSizeStr,
                      slug: tempTermSlug,
                      product_attribute_id: getPackSizeId?.id,
                      status_id: getStatusIdForTerm?.id,
                    },
                  });

                if (
                  createProductAttributeTerm &&
                  createProductAttributeTerm?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      attributes: {
                        connect: {
                          id: getPackSizeId?.id,
                        },
                      },
                    },
                  });

                  await prisma.productAttributeItem.create({
                    data: {
                      product_id: res?.id,
                      attribute_id: getPackSizeId?.id,
                      visible: true,
                      variation: true,
                    },
                  });

                  await prisma.productToProductTerm.create({
                    data: {
                      attribute_id: getPackSizeId?.id,
                      product_id: res?.id,
                      term_id: createProductAttributeTerm?.id,
                    },
                  });
                }
              }

              // packsize work end

              if (productVariation && productVariation?.id) {
                let variationCheck =
                  await prisma.productAttributeItem.findFirst({
                    where: {
                      product_id: res?.id,
                      attribute_id: getPackSizeId?.id,
                    },
                    select: {
                      visible: true,
                      variation: true,
                    },
                  });

                if (variationCheck?.variation) {
                  await prisma.productVariation.update({
                    where: {
                      id: productVariation?.id,
                    },
                    data: {
                      attributes: {
                        connect: [
                          {
                            id: getPackSizeId?.id,
                          },
                        ],
                      },
                    },
                  });

                  let termCount =
                    await prisma.productVariationToProductTerm.count({
                      where: {
                        attribute_variation_id: getPackSizeId?.id,
                        product_variation_id: productVariation?.id,
                      },
                    });

                  if (termCount) {
                    let termDelete =
                      await prisma.productVariationToProductTerm.deleteMany({
                        where: {
                          attribute_variation_id: getPackSizeId?.id,
                          product_variation_id: productVariation?.id,
                        },
                      });

                    if (termDelete?.count) {
                      let checkPackSizeName =
                        await prisma.productAttributeTerm.findFirst({
                          where: {
                            name: packSizeStr ? packSizeStr : "",
                            product_attribute_id: getPackSizeId?.id,
                          },
                        });

                      if (checkPackSizeName && checkPackSizeName?.id) {
                        await prisma.productVariationToProductTerm.create({
                          data: {
                            attribute_variation_id: getPackSizeId?.id,
                            product_variation_id: productVariation?.id,
                            term_variation_id: checkPackSizeName?.id,
                          },
                        });
                      }
                    }
                  } else {
                    let checkPackSizeName =
                      await prisma.productAttributeTerm.findFirst({
                        where: {
                          name: packSizeStr ? packSizeStr : "",
                          product_attribute_id: getPackSizeId?.id,
                        },
                      });

                    if (checkPackSizeName && checkPackSizeName?.id) {
                      await prisma.productVariationToProductTerm.create({
                        data: {
                          attribute_variation_id: getPackSizeId?.id,
                          product_variation_id: productVariation?.id,
                          term_variation_id: checkPackSizeName?.id,
                        },
                      });
                    }
                  }
                }
              }

              //################# article code connection.........
              // let articleCodeCheck =
              //   await prisma.productArticlesGenesys.findFirst({
              //     where: {
              //       article_code: Number(articleCode),
              //     },
              //   });

              // if (articleCodeCheck && articleCodeCheck?.id) {
              //   await prisma.productArticlesGenesys.update({
              //     where: {
              //       article_code: Number(articleCode),
              //     },
              //     data: {
              //       article_name: itemNameStr,
              //       product_id: res?.id,
              //     },
              //   });
              // } else {
              //   await prisma.productArticlesGenesys.create({
              //     data: {
              //       article_code: Number(articleCode),
              //       article_name: itemNameStr,
              //       product_id: res?.id,
              //     },
              //   });
              // }
              // ########################
            }
          }
        } else {
          const newSlug = itemName
            .trim()
            .toLowerCase()
            .replace(/[\W_]+/g, "-")
            .replace(/^-+|-+$/g, "");

          let loop = 1;
          let count = 1;
          let tempSlug = newSlug;

          do {
            const slugCheck = await prisma.product.count({
              where: {
                slug: tempSlug,
              },
            });

            if (!slugCheck) {
              loop = 0;
            } else {
              tempSlug = `${newSlug}-${count}`;
              count++;
            }
          } while (loop);

          let typeId = await prisma.productType.findFirst({
            where: {
              title: "Simple Product",
            },
          });

          if (!(typeId && typeId?.id)) {
            return service_error({
              message: "Something went wrong. please try again!",
              payload: payload,
            });
          }

          let getStatusIdForProduct = await prisma.status.findFirst({
            where: {
              title: "Pending",
              // title: 'Published'
            },
          });

          if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
            return service_error({
              message: "Something went wrong. please try again!",
              payload: payload,
            });
          }

          let getCatalogVisibilityIdForProduct =
            await prisma.productCatalogVisibility.findFirst({
              where: {
                title: "visible",
              },
            });

          if (
            !(
              getCatalogVisibilityIdForProduct &&
              getCatalogVisibilityIdForProduct?.id
            )
          ) {
            return service_error({
              message: "Something went wrong. please try again!",
              payload: payload,
            });
          }

          let getStockStatusIdForProduct =
            await prisma.productStockStatus.findFirst({
              where: {
                title: "Out of stock",
              },
            });

          if (!(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)) {
            return service_error({
              message: "Something went wrong. please try again!",
              payload: payload,
            });
          }

          res = await prisma.product.create({
            data: {
              name: itemName,
              slug: tempSlug,
              type_id: typeId?.id,
              sku: `${articleCode}`,
              itemCode: `${itemCode}`,
              regular_price: mrp,
              price: mrp,
              status_id: getStatusIdForProduct?.id,
              catalog_visibility_id: getCatalogVisibilityIdForProduct?.id,
              stock_quantity: 0,
              manage_stock: true,
              stock_status_id: getStockStatusIdForProduct?.id,
              date_created: new Date(),
              date_modified: new Date(),
            },
          });

          if (res && res?.id) {
            // ############################################# temporary comment #################################
            if (departmentCode != null && departmentCode != "") {
              let getProductIdByDapartmentCode =
                await prisma.productCategory.findFirst({
                  where: {
                    group_code_genesys: departmentCode,
                  },
                });

              if (
                getProductIdByDapartmentCode &&
                getProductIdByDapartmentCode?.id
              ) {
                await prisma.product.update({
                  where: {
                    id: res.id,
                  },
                  data: {
                    categories: {
                      connect: {
                        id: getProductIdByDapartmentCode?.id,
                      },
                    },
                  },
                });
              }
            }
            // ##########################################################################################

            if (brandName != "") {
              let getBrandId = await prisma.productAttribute.findFirst({
                where: {
                  name: "BRAND",
                },
              });

              if (!(getBrandId && getBrandId?.id)) {
                return service_error({
                  message: "Something went wrong. please try again!",
                  payload: payload,
                });
              }

              let checkBrandName = await prisma.productAttributeTerm.findFirst({
                where: {
                  name: brandName ? brandName.trim() : "",
                  product_attribute_id: getBrandId?.id,
                },
              });

              if (checkBrandName && checkBrandName?.id) {
                await prisma.product.update({
                  where: {
                    id: res?.id,
                  },
                  data: {
                    attributes: {
                      connect: {
                        id: getBrandId?.id,
                      },
                    },
                  },
                });

                await prisma.productAttributeItem.create({
                  data: {
                    product_id: res?.id,
                    attribute_id: getBrandId?.id,
                    visible: false,
                    variation: false,
                  },
                });

                await prisma.productToProductTerm.create({
                  data: {
                    attribute_id: getBrandId?.id,
                    product_id: res?.id,
                    term_id: checkBrandName?.id,
                  },
                });
              } else {
                const termNewSlug = brandName
                  .trim()
                  .toLowerCase()
                  .replace(/[\W_]+/g, "-")
                  .replace(/^-+|-+$/g, "");

                let loop = 1;
                let count = 1;
                let tempTermSlug = termNewSlug;

                do {
                  const slugCheck = await prisma.productAttributeTerm.count({
                    where: {
                      slug: tempTermSlug,
                    },
                  });

                  if (!slugCheck) {
                    loop = 0;
                  } else {
                    tempTermSlug = `${termNewSlug}-${count}`;
                    count++;
                  }
                } while (loop);

                let getStatusIdForTerm = await prisma.status.findFirst({
                  where: {
                    title: "Published",
                  },
                });

                let createProductAttributeTerm =
                  await prisma.productAttributeTerm.create({
                    data: {
                      name: brandName,
                      slug: tempTermSlug,
                      product_attribute_id: getBrandId?.id,
                      status_id: getStatusIdForTerm?.id,
                    },
                  });

                if (
                  createProductAttributeTerm &&
                  createProductAttributeTerm?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      attributes: {
                        connect: {
                          id: getBrandId?.id,
                        },
                      },
                    },
                  });

                  await prisma.productAttributeItem.create({
                    data: {
                      product_id: res?.id,
                      attribute_id: getBrandId?.id,
                      visible: false,
                      variation: false,
                    },
                  });

                  await prisma.productToProductTerm.create({
                    data: {
                      attribute_id: getBrandId?.id,
                      product_id: res?.id,
                      term_id: createProductAttributeTerm?.id,
                    },
                  });
                }
              }
            }

            //################# article code connection.........
            // let articleCodeCheck =
            //   await prisma.productArticlesGenesys.findFirst({
            //     where: {
            //       article_code: Number(articleCode),
            //     },
            //   });

            // if (articleCodeCheck && articleCodeCheck?.id) {
            //   await prisma.productArticlesGenesys.update({
            //     where: {
            //       article_code: Number(articleCode),
            //     },
            //     data: {
            //       article_name: itemName,
            //       product_id: res?.id,
            //     },
            //   });
            // } else {
            //   await prisma.productArticlesGenesys.create({
            //     data: {
            //       article_code: Number(articleCode),
            //       article_name: itemName,
            //       product_id: res?.id,
            //     },
            //   });
            // }
            // ########################
          }
        }
      }

      const result = [];
      if (res && res?.id) {
        result.push({
          item_code: itemCode,
          article_code: articleCode,
          item_name: itemName,
          mrp: mrp,
          department_code: departmentCode,
          brand_name: brandName,
          pack_size: packsize,
        });

        return service_success(result);
      } else {
        return service_error({
          message: "Something went wrong! Please try again.",
          payload: payload,
        });
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async productGanesysItemServiceWithDuplicateSKU(payload: any) {
    try {
      const itemCode = payload?.icode
        ? `${payload?.icode}`.replace(/\s+/g, " ").trim()
        : "";
      const articleCode = payload?.article_code
        ? `${payload?.article_code}`.replace(/\s+/g, " ").trim()
        : "";

      let itemName = payload?.item_name && Object.keys(payload?.item_name).length > 0
        ? `${payload?.item_name}`.replace(/\s+/g, " ").trim()
        : "";
      const mrp = payload?.mrp ? +payload?.mrp : 0;
      const departmentCode = payload?.department_code;
      const brandName = payload?.description2
        ? `${payload?.description2}`.replace(/\s+/g, " ").trim()
        : "";
      const packsize = payload?.category6_name
        ? `${payload?.category6_name}`.replace(/\s+/g, " ").trim()
        : "";

      if (itemCode == null || itemCode == "") {
        return service_error({
          message: `Invalid Input. Please provide valid string value for item code. ( item_code: ${itemCode})`,
          payload: payload,
        });
      }

      //   let item = "";

      //         const iame = item  && Object.keys(item).length > 0
      //     ? `${item}`.replace(/\s+/g, " ").trim()
      //     : "";

      //   console.log("itemCode", iame, "kkk");
      //   return service_success(true);

      if (itemName == null || itemName == '') {
        return service_error({
          message: `Invalid Input. Please provide valid string value for item name. ( item_name: ${itemName})`,
          payload: payload
        });
      }

      if (packsize != '') {
        let packSizeStr = packsize.replace(/\s+/g, ' ').trim();
        let itemNameStr = itemName.replace(` - ${packSizeStr}`, '').replace(/\s+/g, ' ').trim();
        itemName = itemNameStr;
      }

      // if (typeof mrp == "number") {
      //     return service_error({
      //         message: "Invalid Input. Please provide valid decimal value for mrp.",
      //     });
      // }

      // if (articleCode == null || articleCode == "") {
      //   // if (articleCode == null || articleCode == '' || isNaN(articleCode)) {
      //   return service_error({
      //     message: `Invalid Input. Please provide article code. ( article_code: ${articleCode})`,
      //     payload: payload,
      //     // message: "Invalid Input. Please provide numeric value for article code.",
      //   });
      // }

      // ######################################## temporary comment #########################################
      // if (departmentCode == null || departmentCode == '' || isNaN(departmentCode)) {
      //     return service_error({
      //         message: "Invalid Input. Please provide numeric value for department code.",
      //     });
      // }

      // let checkDepartmentCode = await prisma.productCategory.findFirst({
      //     where: {
      //         group_code_genesys: departmentCode
      //     }
      // });

      // if (!(checkDepartmentCode && checkDepartmentCode?.id)) {
      //     return service_error({
      //         message: "Department code doesn't exist in our record!",
      //     });
      // }

      // ##########################################################################################

      let res = null;

      // let checkProductItemCode = await prisma.product.findFirst({
      //   where: {
      //     itemCode: `${itemCode}`,
      //   },
      // });

      // let checkProductVariationItemCode =
      //   await prisma.productVariation.findFirst({
      //     where: {
      //       itemCode: `${itemCode}`,
      //     },
      //   });

      // if (
      //   (checkProductItemCode && checkProductItemCode?.id) ||
      //   (checkProductVariationItemCode && checkProductVariationItemCode?.id)
      // ) {
      //   if (checkProductItemCode && checkProductItemCode?.id) {
      //     // let dbSku = `${checkProductItemCode?.sku}`;

      //     // if (dbSku !== `${articleCode}`) {
      //     return service_error({
      //       message: `Item Code is already exist! ( item_code: ${itemCode} )`,
      //       payload: payload,
      //     });
      //     // }
      //   } else if (
      //     checkProductVariationItemCode &&
      //     checkProductVariationItemCode?.id
      //   ) {
      //     // let dbSku = `${checkProductVariationItemCode?.sku}`;

      //     // if (dbSku !== `${articleCode}`) {
      //     return service_error({
      //       message: `Item Code is already exist!  ( item_code: ${itemCode} )`,
      //       payload: payload,
      //     });
      //     // }
      //   }
      // }

      let checkProductItemCode = await prisma.product.findFirst({
        where: {
          itemCode: `${itemCode}`,
        },
      });

      // if (!(checkProductArtileCode && checkProductArtileCode?.id)) {
      //     return service_error({
      //         message: "Article code is already exist in our record. please provide another one!",
      //     });
      // }

      let checkProductVeriantItemCode =
        await prisma.productVariation.findFirst({
          where: {
            itemCode: `${itemCode}`,
          },
        });

      // if (!(checkProductVeriantArticleCode && checkProductVeriantArticleCode?.id)) {
      //     return service_error({
      //         message: "Item code is already exist in our record. please provide another one!",
      //     });
      // }

      // if (false) {
      if (
        (checkProductItemCode && checkProductItemCode?.id) ||
        (checkProductVeriantItemCode && checkProductVeriantItemCode?.id)
      ) {
        // return service_error({ message: 'You have provided dublicate article code!' });

        if (checkProductItemCode && checkProductItemCode?.id) {
          // let isItValid = await prisma.product.findFirst({
          //   where: {
          //     sku: `${articleCode}`,
          //     itemCode: `${itemCode}`,
          //   },
          // });

          // if (isItValid && isItValid?.id) {
          const newSlug = itemName
            .trim()
            .toLowerCase()
            .replace(/[\W_]+/g, "-")
            .replace(/^-+|-+$/g, "");

          let loop = 1;
          let count = 1;
          let tempSlug = newSlug;

          do {
            const slugCheck = await prisma.product.count({
              where: {
                slug: tempSlug,
              },
            });

            if (!slugCheck) {
              loop = 0;
            } else {
              tempSlug = `${newSlug}-${count}`;
              count++;
            }
          } while (loop);

          res = await prisma.product.update({
            where: {
              id: checkProductItemCode?.id,
            },
            data: {
              name: itemName,
              slug: tempSlug,
              regular_price: mrp,
              price: mrp,
              date_modified: new Date(),
            },
          });

          if (res && res?.id) {
            // ############################################# temporary comment #################################
            if (departmentCode != null && departmentCode != "") {
              let getProductIdByDapartmentCode =
                await prisma.productCategory.findFirst({
                  where: {
                    group_code_genesys: departmentCode,
                  },
                });

              if (
                getProductIdByDapartmentCode &&
                getProductIdByDapartmentCode?.id
              ) {
                await prisma.product.update({
                  where: {
                    id: res.id,
                  },
                  data: {
                    categories: {
                      connect: {
                        id: getProductIdByDapartmentCode?.id,
                      },
                    },
                  },
                });
              }
            }
            // #################################################################################################

            // if (brandName != '') {
            //     let getBrandId = await prisma.productAttribute.findFirst({
            //         where: {
            //             name: "BRAND"
            //         }
            //     });

            //     if (!(getBrandId && getBrandId?.id)) {
            //         return service_error({
            //             message: "Something went wrong. please try again!",
            //         });
            //     }

            //     let checkBrandName = await prisma.productAttributeTerm.findFirst({
            //         where: {
            //             name: brandName ? brandName.trim() : "",
            //             product_attribute_id: getBrandId?.id
            //         }
            //     });

            //     if (checkBrandName && checkBrandName?.id) {
            //         await prisma.product.update({
            //             where: {
            //                 id: res?.id
            //             },
            //             data: {
            //                 attributes: {
            //                     connect: {
            //                         id: getBrandId?.id
            //                     }
            //                 }
            //             }
            //         });

            //         await prisma.productAttributeItem.create({
            //             data: {
            //                 product_id: res?.id,
            //                 attribute_id: getBrandId?.id,
            //                 visible: false,
            //                 variation: false
            //             }
            //         });

            //         await prisma.productToProductTerm.create({
            //             data: {
            //                 attribute_id: getBrandId?.id,
            //                 product_id: res?.id,
            //                 term_id: checkBrandName?.id
            //             }
            //         });
            //     } else {
            //         const termNewSlug = (brandName).trim()
            //             .toLowerCase()
            //             .replace(/[\W_]+/g, '-')
            //             .replace(/^-+|-+$/g, '');

            //         let loop = 1;
            //         let count = 1;
            //         let tempTermSlug = termNewSlug;

            //         do {
            //             const slugCheck = await prisma.productAttributeTerm.count({
            //                 where: {
            //                     slug: tempTermSlug
            //                 }
            //             });

            //             if (!slugCheck) {
            //                 loop = 0;
            //             } else {
            //                 tempTermSlug = `${termNewSlug}-${count}`;
            //                 count++;
            //             }
            //         } while (loop);

            //         let getStatusIdForTerm = await prisma.status.findFirst({
            //             where: {
            //                 title: 'Published'
            //             }
            //         });

            //         let createProductAttributeTerm = await prisma.productAttributeTerm.create({
            //             data: {
            //                 name: brandName,
            //                 slug: tempTermSlug,
            //                 product_attribute_id: getBrandId?.id,
            //                 status_id: getStatusIdForTerm?.id
            //             }
            //         });

            //         if (createProductAttributeTerm && createProductAttributeTerm?.id) {
            //             await prisma.product.update({
            //                 where: {
            //                     id: res?.id
            //                 },
            //                 data: {
            //                     attributes: {
            //                         connect: {
            //                             id: getBrandId?.id
            //                         }
            //                     }
            //                 }
            //             });

            //             await prisma.productAttributeItem.create({
            //                 data: {
            //                     product_id: res?.id,
            //                     attribute_id: getBrandId?.id,
            //                     visible: false,
            //                     variation: false
            //                 }
            //             });

            //             await prisma.productToProductTerm.create({
            //                 data: {
            //                     attribute_id: getBrandId?.id,
            //                     product_id: res?.id,
            //                     term_id: createProductAttributeTerm?.id
            //                 }
            //             });
            //         }

            //     }
            // }
          }
          // } else {
          //   return service_error({
          //     message: `Article Code and item Code haven't matched! Please provide valid info! ( article_code: ${articleCode} & item_code: ${itemCode} )`,
          //     payload: payload,
          //   });
          // }
        } else if (
          checkProductVeriantItemCode &&
          checkProductVeriantItemCode?.id
        ) {
          // let isItValid = await prisma.product.findFirst({
          //   where: {
          //     sku: `${articleCode}`,
          //     itemCode: `${itemCode}`,
          //   },
          // });

          // if (isItValid && isItValid?.id) {
          res = await prisma.productVariation.update({
            where: {
              id: checkProductVeriantItemCode?.id,
            },
            data: {
              regular_price: `${mrp}`,
              price: `${mrp}`,
              date_modified: new Date(),
              manage_stock: true,
            },
          });

          // if (res && res?.id) {

          // }
          // } else {
          //   return service_error({
          //     message: `Article Code and item Code haven't matched! Please provide valid info! ( article_code: ${articleCode} & item_code: ${itemCode} )`,
          //     payload: payload,
          //   });
          // }
        }
      } else {
        // connect with article code
        if (packsize != "") {
          let packSizeStr = packsize.replace(/\s+/g, " ").trim();
          let itemNameStr = itemName
            .replace(` - ${packSizeStr}`, "")
            .replace(/\s+/g, " ")
            .trim();

          let checkProductName = await prisma.product.findFirst({
            where: {
              name: itemNameStr,
            },
          });

          if (checkProductName && checkProductName?.id) {
            let typeId = await prisma.productType.findFirst({
              where: {
                title: "Variable Product",
              },
            });

            if (!(typeId && typeId?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getStatusIdForProduct = await prisma.status.findFirst({
              where: {
                title: "Pending",
                // title: 'Published'
              },
            });

            if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getCatalogVisibilityIdForProduct =
              await prisma.productCatalogVisibility.findFirst({
                where: {
                  title: "visible",
                },
              });

            if (
              !(
                getCatalogVisibilityIdForProduct &&
                getCatalogVisibilityIdForProduct?.id
              )
            ) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getStockStatusIdForProduct =
              await prisma.productStockStatus.findFirst({
                where: {
                  title: "Out of stock",
                },
              });

            if (
              !(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)
            ) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            // ############################################# temporary comment #################################
            if (departmentCode != null && departmentCode != "") {
              let getProductIdByDapartmentCode =
                await prisma.productCategory.findFirst({
                  where: {
                    group_code_genesys: departmentCode,
                  },
                });

              if (
                getProductIdByDapartmentCode &&
                getProductIdByDapartmentCode?.id
              ) {
                await prisma.product.update({
                  where: {
                    id: checkProductName?.id,
                  },
                  data: {
                    categories: {
                      connect: {
                        id: getProductIdByDapartmentCode?.id,
                      },
                    },
                  },
                });
              }
            }
            // ####################################################################################################

            if (brandName != "") {
              let getBrandId = await prisma.productAttribute.findFirst({
                where: {
                  name: "BRAND",
                },
              });

              if (!(getBrandId && getBrandId?.id)) {
                return service_error({
                  message: "Something went wrong. please try again!",
                  payload: payload,
                });
              }

              let checkBrandName = await prisma.productAttributeTerm.findFirst({
                where: {
                  name: brandName ? brandName.trim() : "",
                  product_attribute_id: getBrandId?.id,
                },
              });

              if (checkBrandName && checkBrandName?.id) {
                await prisma.product.update({
                  where: {
                    id: checkProductName?.id,
                  },
                  data: {
                    attributes: {
                      connect: {
                        id: getBrandId?.id,
                      },
                    },
                  },
                });

                await prisma.productAttributeItem.create({
                  data: {
                    product_id: checkProductName?.id,
                    attribute_id: getBrandId?.id,
                    visible: false,
                    variation: false,
                  },
                });

                await prisma.productToProductTerm.create({
                  data: {
                    attribute_id: getBrandId?.id,
                    product_id: checkProductName?.id,
                    term_id: checkBrandName?.id,
                  },
                });
              } else {
                const termNewSlug = brandName
                  .trim()
                  .toLowerCase()
                  .replace(/[\W_]+/g, "-")
                  .replace(/^-+|-+$/g, "");

                let loop = 1;
                let count = 1;
                let tempTermSlug = termNewSlug;

                do {
                  const slugCheck = await prisma.productAttributeTerm.count({
                    where: {
                      slug: tempTermSlug,
                    },
                  });

                  if (!slugCheck) {
                    loop = 0;
                  } else {
                    tempTermSlug = `${termNewSlug}-${count}`;
                    count++;
                  }
                } while (loop);

                let getStatusIdForTerm = await prisma.status.findFirst({
                  where: {
                    title: "Published",
                  },
                });

                let createProductAttributeTerm =
                  await prisma.productAttributeTerm.create({
                    data: {
                      name: brandName,
                      slug: tempTermSlug,
                      product_attribute_id: getBrandId?.id,
                      status_id: getStatusIdForTerm?.id,
                    },
                  });

                if (
                  createProductAttributeTerm &&
                  createProductAttributeTerm?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: checkProductName?.id,
                    },
                    data: {
                      attributes: {
                        connect: {
                          id: getBrandId?.id,
                        },
                      },
                    },
                  });

                  await prisma.productAttributeItem.create({
                    data: {
                      product_id: checkProductName?.id,
                      attribute_id: getBrandId?.id,
                      visible: false,
                      variation: false,
                    },
                  });

                  await prisma.productToProductTerm.create({
                    data: {
                      attribute_id: getBrandId?.id,
                      product_id: checkProductName?.id,
                      term_id: createProductAttributeTerm?.id,
                    },
                  });
                }
              }
            }

            res = await prisma.productVariation.create({
              data: {
                product_id: checkProductName?.id,
                sku: `${articleCode}`,
                itemCode: `${itemCode}`,
                type_id: typeId?.id,
                regular_price: `${mrp}`,
                price: `${mrp}`,
                status_id: getStatusIdForProduct?.id,
                stock_quantity: 0,
                stock_status_id: getStockStatusIdForProduct?.id,
                date_created: new Date(),
                date_modified: new Date(),
              },
            });

            // packsize work
            let getPackSizeId = await prisma.productAttribute.findFirst({
              where: {
                name: "PACKSIZE",
              },
            });

            if (!(getPackSizeId && getPackSizeId?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let checkPackSizeName = await prisma.productAttributeTerm.findFirst(
              {
                where: {
                  name: packSizeStr ? packSizeStr : "",
                  product_attribute_id: getPackSizeId?.id,
                },
              }
            );

            if (checkPackSizeName && checkPackSizeName?.id) {
              await prisma.product.update({
                where: {
                  id: checkProductName?.id,
                },
                data: {
                  attributes: {
                    connect: {
                      id: getPackSizeId?.id,
                    },
                  },
                },
              });

              await prisma.productAttributeItem.create({
                data: {
                  product_id: checkProductName?.id,
                  attribute_id: getPackSizeId?.id,
                  visible: true,
                  variation: true,
                },
              });

              await prisma.productToProductTerm.create({
                data: {
                  attribute_id: getPackSizeId?.id,
                  product_id: checkProductName?.id,
                  term_id: checkPackSizeName?.id,
                },
              });
            } else {
              const termNewSlug = packSizeStr
                .trim()
                .toLowerCase()
                .replace(/[\W_]+/g, "-")
                .replace(/^-+|-+$/g, "");

              let loop = 1;
              let count = 1;
              let tempTermSlug = termNewSlug;

              do {
                const slugCheck = await prisma.productAttributeTerm.count({
                  where: {
                    slug: tempTermSlug,
                  },
                });

                if (!slugCheck) {
                  loop = 0;
                } else {
                  tempTermSlug = `${termNewSlug}-${count}`;
                  count++;
                }
              } while (loop);

              let getStatusIdForTerm = await prisma.status.findFirst({
                where: {
                  title: "Published",
                },
              });

              let createProductAttributeTerm =
                await prisma.productAttributeTerm.create({
                  data: {
                    name: packSizeStr,
                    slug: tempTermSlug,
                    product_attribute_id: getPackSizeId?.id,
                    status_id: getStatusIdForTerm?.id,
                  },
                });

              if (
                createProductAttributeTerm &&
                createProductAttributeTerm?.id
              ) {
                await prisma.product.update({
                  where: {
                    id: checkProductName?.id,
                  },
                  data: {
                    attributes: {
                      connect: {
                        id: getPackSizeId?.id,
                      },
                    },
                  },
                });

                await prisma.productAttributeItem.create({
                  data: {
                    product_id: checkProductName?.id,
                    attribute_id: getPackSizeId?.id,
                    visible: true,
                    variation: true,
                  },
                });

                await prisma.productToProductTerm.create({
                  data: {
                    attribute_id: getPackSizeId?.id,
                    product_id: checkProductName?.id,
                    term_id: createProductAttributeTerm?.id,
                  },
                });
              }
            }

            // packsize work end

            if (res && res?.id) {
              let variationCheck = await prisma.productAttributeItem.findFirst({
                where: {
                  product_id: checkProductName?.id,
                  attribute_id: getPackSizeId?.id,
                },
                select: {
                  visible: true,
                  variation: true,
                },
              });

              if (variationCheck?.variation) {
                await prisma.productVariation.update({
                  where: {
                    id: res?.id,
                  },
                  data: {
                    attributes: {
                      connect: [
                        {
                          id: getPackSizeId?.id,
                        },
                      ],
                    },
                  },
                });

                let termCount =
                  await prisma.productVariationToProductTerm.count({
                    where: {
                      attribute_variation_id: getPackSizeId?.id,
                      product_variation_id: res?.id,
                    },
                  });

                if (termCount) {
                  let termDelete =
                    await prisma.productVariationToProductTerm.deleteMany({
                      where: {
                        attribute_variation_id: getPackSizeId?.id,
                        product_variation_id: res?.id,
                      },
                    });

                  if (termDelete?.count) {
                    let checkPackSizeName =
                      await prisma.productAttributeTerm.findFirst({
                        where: {
                          name: packSizeStr ? packSizeStr : "",
                          product_attribute_id: getPackSizeId?.id,
                        },
                      });

                    if (checkPackSizeName && checkPackSizeName?.id) {
                      await prisma.productVariationToProductTerm.create({
                        data: {
                          attribute_variation_id: getPackSizeId?.id,
                          product_variation_id: res?.id,
                          term_variation_id: checkPackSizeName?.id,
                        },
                      });
                    }
                  }
                } else {
                  let checkPackSizeName =
                    await prisma.productAttributeTerm.findFirst({
                      where: {
                        name: packSizeStr ? packSizeStr : "",
                        product_attribute_id: getPackSizeId?.id,
                      },
                    });

                  if (checkPackSizeName && checkPackSizeName?.id) {
                    await prisma.productVariationToProductTerm.create({
                      data: {
                        attribute_variation_id: getPackSizeId?.id,
                        product_variation_id: res?.id,
                        term_variation_id: checkPackSizeName?.id,
                      },
                    });
                  }
                }
              }
            }

            //################# article code connection.........
            // let articleCodeCheck =
            //   await prisma.productArticlesGenesys.findFirst({
            //     where: {
            //       article_code: Number(articleCode),
            //     },
            //   });

            // if (articleCodeCheck && articleCodeCheck?.id) {
            //   await prisma.productArticlesGenesys.update({
            //     where: {
            //       article_code: Number(articleCode),
            //     },
            //     data: {
            //       article_name: itemNameStr,
            //       product_id: checkProductName?.id,
            //     },
            //   });
            // } else {
            //   await prisma.productArticlesGenesys.create({
            //     data: {
            //       article_code: Number(articleCode),
            //       article_name: itemNameStr,
            //       product_id: checkProductName?.id,
            //     },
            //   });
            // }
            // ########################
          } else {
            const newSlug = itemNameStr
              .trim()
              .toLowerCase()
              .replace(/[\W_]+/g, "-")
              .replace(/^-+|-+$/g, "");

            let loop = 1;
            let count = 1;
            let tempSlug = newSlug;

            do {
              const slugCheck = await prisma.product.count({
                where: {
                  slug: tempSlug,
                },
              });

              if (!slugCheck) {
                loop = 0;
              } else {
                tempSlug = `${newSlug}-${count}`;
                count++;
              }
            } while (loop);

            let typeId = await prisma.productType.findFirst({
              where: {
                title: "Variable Product",
              },
            });

            if (!(typeId && typeId?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getStatusIdForProduct = await prisma.status.findFirst({
              where: {
                title: "Pending",
                // title: 'Published'
              },
            });

            if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getCatalogVisibilityIdForProduct =
              await prisma.productCatalogVisibility.findFirst({
                where: {
                  title: "visible",
                },
              });

            if (
              !(
                getCatalogVisibilityIdForProduct &&
                getCatalogVisibilityIdForProduct?.id
              )
            ) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            let getStockStatusIdForProduct =
              await prisma.productStockStatus.findFirst({
                where: {
                  title: "Out of stock",
                },
              });

            if (
              !(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)
            ) {
              return service_error({
                message: "Something went wrong. please try again!",
                payload: payload,
              });
            }

            res = await prisma.product.create({
              data: {
                name: itemNameStr,
                slug: tempSlug,
                type_id: typeId?.id,
                // sku: `${articleCode}`,
                // itemCode: `${itemCode}`,
                regular_price: 0,
                price: 0,
                status_id: getStatusIdForProduct?.id,
                catalog_visibility_id: getCatalogVisibilityIdForProduct?.id,
                stock_quantity: 0,
                manage_stock: true,
                stock_status_id: getStockStatusIdForProduct?.id,
                date_created: new Date(),
                date_modified: new Date(),
              },
            });

            if (res && res?.id) {
              // ############################################# temporary comment #################################
              if (departmentCode != null && departmentCode != "") {
                let getProductIdByDapartmentCode =
                  await prisma.productCategory.findFirst({
                    where: {
                      group_code_genesys: departmentCode,
                    },
                  });

                if (
                  getProductIdByDapartmentCode &&
                  getProductIdByDapartmentCode?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: res.id,
                    },
                    data: {
                      categories: {
                        connect: {
                          id: getProductIdByDapartmentCode?.id,
                        },
                      },
                    },
                  });
                }
              }

              // ################################################################################################

              if (brandName != "") {
                let getBrandId = await prisma.productAttribute.findFirst({
                  where: {
                    name: "BRAND",
                  },
                });

                if (!(getBrandId && getBrandId?.id)) {
                  return service_error({
                    message: "Something went wrong. please try again!",
                    payload: payload,
                  });
                }

                let checkBrandName =
                  await prisma.productAttributeTerm.findFirst({
                    where: {
                      name: brandName ? brandName.trim() : "",
                      product_attribute_id: getBrandId?.id,
                    },
                  });

                if (checkBrandName && checkBrandName?.id) {
                  await prisma.product.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      attributes: {
                        connect: {
                          id: getBrandId?.id,
                        },
                      },
                    },
                  });

                  await prisma.productAttributeItem.create({
                    data: {
                      product_id: res?.id,
                      attribute_id: getBrandId?.id,
                      visible: false,
                      variation: false,
                    },
                  });

                  await prisma.productToProductTerm.create({
                    data: {
                      attribute_id: getBrandId?.id,
                      product_id: res?.id,
                      term_id: checkBrandName?.id,
                    },
                  });
                } else {
                  const termNewSlug = brandName
                    .trim()
                    .toLowerCase()
                    .replace(/[\W_]+/g, "-")
                    .replace(/^-+|-+$/g, "");

                  let loop = 1;
                  let count = 1;
                  let tempTermSlug = termNewSlug;

                  do {
                    const slugCheck = await prisma.productAttributeTerm.count({
                      where: {
                        slug: tempTermSlug,
                      },
                    });

                    if (!slugCheck) {
                      loop = 0;
                    } else {
                      tempTermSlug = `${termNewSlug}-${count}`;
                      count++;
                    }
                  } while (loop);

                  let getStatusIdForTerm = await prisma.status.findFirst({
                    where: {
                      title: "Published",
                    },
                  });

                  let createProductAttributeTerm =
                    await prisma.productAttributeTerm.create({
                      data: {
                        name: brandName,
                        slug: tempTermSlug,
                        product_attribute_id: getBrandId?.id,
                        status_id: getStatusIdForTerm?.id,
                      },
                    });

                  if (
                    createProductAttributeTerm &&
                    createProductAttributeTerm?.id
                  ) {
                    await prisma.product.update({
                      where: {
                        id: res?.id,
                      },
                      data: {
                        attributes: {
                          connect: {
                            id: getBrandId?.id,
                          },
                        },
                      },
                    });

                    await prisma.productAttributeItem.create({
                      data: {
                        product_id: res?.id,
                        attribute_id: getBrandId?.id,
                        visible: false,
                        variation: false,
                      },
                    });

                    await prisma.productToProductTerm.create({
                      data: {
                        attribute_id: getBrandId?.id,
                        product_id: res?.id,
                        term_id: createProductAttributeTerm?.id,
                      },
                    });
                  }
                }
              }

              let productVariation = await prisma.productVariation.create({
                data: {
                  product_id: res.id,
                  sku: `${articleCode}`,
                  itemCode: `${itemCode}`,
                  type_id: typeId?.id,
                  regular_price: `${mrp}`,
                  price: `${mrp}`,
                  status_id: getStatusIdForProduct?.id,
                  stock_quantity: 0,
                  stock_status_id: getStockStatusIdForProduct?.id,
                  date_created: new Date(),
                  date_modified: new Date(),
                },
              });

              // packsize work
              let getPackSizeId = await prisma.productAttribute.findFirst({
                where: {
                  name: "PACKSIZE",
                },
              });

              if (!(getPackSizeId && getPackSizeId?.id)) {
                return service_error({
                  message: "Something went wrong. please try again!",
                  payload: payload,
                });
              }

              let checkPackSizeName =
                await prisma.productAttributeTerm.findFirst({
                  where: {
                    name: packSizeStr ? packSizeStr : "",
                    product_attribute_id: getPackSizeId?.id,
                  },
                });

              if (checkPackSizeName && checkPackSizeName?.id) {
                await prisma.product.update({
                  where: {
                    id: res?.id,
                  },
                  data: {
                    attributes: {
                      connect: {
                        id: getPackSizeId?.id,
                      },
                    },
                  },
                });

                await prisma.productAttributeItem.create({
                  data: {
                    product_id: res?.id,
                    attribute_id: getPackSizeId?.id,
                    visible: true,
                    variation: true,
                  },
                });

                await prisma.productToProductTerm.create({
                  data: {
                    attribute_id: getPackSizeId?.id,
                    product_id: res?.id,
                    term_id: checkPackSizeName?.id,
                  },
                });
              } else {
                const termNewSlug = packSizeStr
                  .trim()
                  .toLowerCase()
                  .replace(/[\W_]+/g, "-")
                  .replace(/^-+|-+$/g, "");

                let loop = 1;
                let count = 1;
                let tempTermSlug = termNewSlug;

                do {
                  const slugCheck = await prisma.productAttributeTerm.count({
                    where: {
                      slug: tempTermSlug,
                    },
                  });

                  if (!slugCheck) {
                    loop = 0;
                  } else {
                    tempTermSlug = `${termNewSlug}-${count}`;
                    count++;
                  }
                } while (loop);

                let getStatusIdForTerm = await prisma.status.findFirst({
                  where: {
                    title: "Published",
                  },
                });

                let createProductAttributeTerm =
                  await prisma.productAttributeTerm.create({
                    data: {
                      name: packSizeStr,
                      slug: tempTermSlug,
                      product_attribute_id: getPackSizeId?.id,
                      status_id: getStatusIdForTerm?.id,
                    },
                  });

                if (
                  createProductAttributeTerm &&
                  createProductAttributeTerm?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      attributes: {
                        connect: {
                          id: getPackSizeId?.id,
                        },
                      },
                    },
                  });

                  await prisma.productAttributeItem.create({
                    data: {
                      product_id: res?.id,
                      attribute_id: getPackSizeId?.id,
                      visible: true,
                      variation: true,
                    },
                  });

                  await prisma.productToProductTerm.create({
                    data: {
                      attribute_id: getPackSizeId?.id,
                      product_id: res?.id,
                      term_id: createProductAttributeTerm?.id,
                    },
                  });
                }
              }

              // packsize work end

              if (productVariation && productVariation?.id) {
                let variationCheck =
                  await prisma.productAttributeItem.findFirst({
                    where: {
                      product_id: res?.id,
                      attribute_id: getPackSizeId?.id,
                    },
                    select: {
                      visible: true,
                      variation: true,
                    },
                  });

                if (variationCheck?.variation) {
                  await prisma.productVariation.update({
                    where: {
                      id: productVariation?.id,
                    },
                    data: {
                      attributes: {
                        connect: [
                          {
                            id: getPackSizeId?.id,
                          },
                        ],
                      },
                    },
                  });

                  let termCount =
                    await prisma.productVariationToProductTerm.count({
                      where: {
                        attribute_variation_id: getPackSizeId?.id,
                        product_variation_id: productVariation?.id,
                      },
                    });

                  if (termCount) {
                    let termDelete =
                      await prisma.productVariationToProductTerm.deleteMany({
                        where: {
                          attribute_variation_id: getPackSizeId?.id,
                          product_variation_id: productVariation?.id,
                        },
                      });

                    if (termDelete?.count) {
                      let checkPackSizeName =
                        await prisma.productAttributeTerm.findFirst({
                          where: {
                            name: packSizeStr ? packSizeStr : "",
                            product_attribute_id: getPackSizeId?.id,
                          },
                        });

                      if (checkPackSizeName && checkPackSizeName?.id) {
                        await prisma.productVariationToProductTerm.create({
                          data: {
                            attribute_variation_id: getPackSizeId?.id,
                            product_variation_id: productVariation?.id,
                            term_variation_id: checkPackSizeName?.id,
                          },
                        });
                      }
                    }
                  } else {
                    let checkPackSizeName =
                      await prisma.productAttributeTerm.findFirst({
                        where: {
                          name: packSizeStr ? packSizeStr : "",
                          product_attribute_id: getPackSizeId?.id,
                        },
                      });

                    if (checkPackSizeName && checkPackSizeName?.id) {
                      await prisma.productVariationToProductTerm.create({
                        data: {
                          attribute_variation_id: getPackSizeId?.id,
                          product_variation_id: productVariation?.id,
                          term_variation_id: checkPackSizeName?.id,
                        },
                      });
                    }
                  }
                }
              }

              //################# article code connection.........
              // let articleCodeCheck =
              //   await prisma.productArticlesGenesys.findFirst({
              //     where: {
              //       article_code: Number(articleCode),
              //     },
              //   });

              // if (articleCodeCheck && articleCodeCheck?.id) {
              //   await prisma.productArticlesGenesys.update({
              //     where: {
              //       article_code: Number(articleCode),
              //     },
              //     data: {
              //       article_name: itemNameStr,
              //       product_id: res?.id,
              //     },
              //   });
              // } else {
              //   await prisma.productArticlesGenesys.create({
              //     data: {
              //       article_code: Number(articleCode),
              //       article_name: itemNameStr,
              //       product_id: res?.id,
              //     },
              //   });
              // }
              // ########################
            }
          }
        } else {
          const newSlug = itemName
            .trim()
            .toLowerCase()
            .replace(/[\W_]+/g, "-")
            .replace(/^-+|-+$/g, "");

          let loop = 1;
          let count = 1;
          let tempSlug = newSlug;

          do {
            const slugCheck = await prisma.product.count({
              where: {
                slug: tempSlug,
              },
            });

            if (!slugCheck) {
              loop = 0;
            } else {
              tempSlug = `${newSlug}-${count}`;
              count++;
            }
          } while (loop);

          let typeId = await prisma.productType.findFirst({
            where: {
              title: "Simple Product",
            },
          });

          if (!(typeId && typeId?.id)) {
            return service_error({
              message: "Something went wrong. please try again!",
              payload: payload,
            });
          }

          let getStatusIdForProduct = await prisma.status.findFirst({
            where: {
              title: "Pending",
              // title: 'Published'
            },
          });

          if (!(getStatusIdForProduct && getStatusIdForProduct?.id)) {
            return service_error({
              message: "Something went wrong. please try again!",
              payload: payload,
            });
          }

          let getCatalogVisibilityIdForProduct =
            await prisma.productCatalogVisibility.findFirst({
              where: {
                title: "visible",
              },
            });

          if (
            !(
              getCatalogVisibilityIdForProduct &&
              getCatalogVisibilityIdForProduct?.id
            )
          ) {
            return service_error({
              message: "Something went wrong. please try again!",
              payload: payload,
            });
          }

          let getStockStatusIdForProduct =
            await prisma.productStockStatus.findFirst({
              where: {
                title: "Out of stock",
              },
            });

          if (!(getStockStatusIdForProduct && getStockStatusIdForProduct?.id)) {
            return service_error({
              message: "Something went wrong. please try again!",
              payload: payload,
            });
          }

          res = await prisma.product.create({
            data: {
              name: itemName,
              slug: tempSlug,
              type_id: typeId?.id,
              sku: `${articleCode}`,
              itemCode: `${itemCode}`,
              regular_price: mrp,
              price: mrp,
              status_id: getStatusIdForProduct?.id,
              catalog_visibility_id: getCatalogVisibilityIdForProduct?.id,
              stock_quantity: 0,
              manage_stock: true,
              stock_status_id: getStockStatusIdForProduct?.id,
              date_created: new Date(),
              date_modified: new Date(),
            },
          });

          if (res && res?.id) {
            // ############################################# temporary comment #################################
            if (departmentCode != null && departmentCode != "") {
              let getProductIdByDapartmentCode =
                await prisma.productCategory.findFirst({
                  where: {
                    group_code_genesys: departmentCode,
                  },
                });

              if (
                getProductIdByDapartmentCode &&
                getProductIdByDapartmentCode?.id
              ) {
                await prisma.product.update({
                  where: {
                    id: res.id,
                  },
                  data: {
                    categories: {
                      connect: {
                        id: getProductIdByDapartmentCode?.id,
                      },
                    },
                  },
                });
              }
            }
            // ##########################################################################################

            if (brandName != "") {
              let getBrandId = await prisma.productAttribute.findFirst({
                where: {
                  name: "BRAND",
                },
              });

              if (!(getBrandId && getBrandId?.id)) {
                return service_error({
                  message: "Something went wrong. please try again!",
                  payload: payload,
                });
              }

              let checkBrandName = await prisma.productAttributeTerm.findFirst({
                where: {
                  name: brandName ? brandName.trim() : "",
                  product_attribute_id: getBrandId?.id,
                },
              });

              if (checkBrandName && checkBrandName?.id) {
                await prisma.product.update({
                  where: {
                    id: res?.id,
                  },
                  data: {
                    attributes: {
                      connect: {
                        id: getBrandId?.id,
                      },
                    },
                  },
                });

                await prisma.productAttributeItem.create({
                  data: {
                    product_id: res?.id,
                    attribute_id: getBrandId?.id,
                    visible: false,
                    variation: false,
                  },
                });

                await prisma.productToProductTerm.create({
                  data: {
                    attribute_id: getBrandId?.id,
                    product_id: res?.id,
                    term_id: checkBrandName?.id,
                  },
                });
              } else {
                const termNewSlug = brandName
                  .trim()
                  .toLowerCase()
                  .replace(/[\W_]+/g, "-")
                  .replace(/^-+|-+$/g, "");

                let loop = 1;
                let count = 1;
                let tempTermSlug = termNewSlug;

                do {
                  const slugCheck = await prisma.productAttributeTerm.count({
                    where: {
                      slug: tempTermSlug,
                    },
                  });

                  if (!slugCheck) {
                    loop = 0;
                  } else {
                    tempTermSlug = `${termNewSlug}-${count}`;
                    count++;
                  }
                } while (loop);

                let getStatusIdForTerm = await prisma.status.findFirst({
                  where: {
                    title: "Published",
                  },
                });

                let createProductAttributeTerm =
                  await prisma.productAttributeTerm.create({
                    data: {
                      name: brandName,
                      slug: tempTermSlug,
                      product_attribute_id: getBrandId?.id,
                      status_id: getStatusIdForTerm?.id,
                    },
                  });

                if (
                  createProductAttributeTerm &&
                  createProductAttributeTerm?.id
                ) {
                  await prisma.product.update({
                    where: {
                      id: res?.id,
                    },
                    data: {
                      attributes: {
                        connect: {
                          id: getBrandId?.id,
                        },
                      },
                    },
                  });

                  await prisma.productAttributeItem.create({
                    data: {
                      product_id: res?.id,
                      attribute_id: getBrandId?.id,
                      visible: false,
                      variation: false,
                    },
                  });

                  await prisma.productToProductTerm.create({
                    data: {
                      attribute_id: getBrandId?.id,
                      product_id: res?.id,
                      term_id: createProductAttributeTerm?.id,
                    },
                  });
                }
              }
            }

            //################# article code connection.........
            // let articleCodeCheck =
            //   await prisma.productArticlesGenesys.findFirst({
            //     where: {
            //       article_code: Number(articleCode),
            //     },
            //   });

            // if (articleCodeCheck && articleCodeCheck?.id) {
            //   await prisma.productArticlesGenesys.update({
            //     where: {
            //       article_code: Number(articleCode),
            //     },
            //     data: {
            //       article_name: itemName,
            //       product_id: res?.id,
            //     },
            //   });
            // } else {
            //   await prisma.productArticlesGenesys.create({
            //     data: {
            //       article_code: Number(articleCode),
            //       article_name: itemName,
            //       product_id: res?.id,
            //     },
            //   });
            // }
            // ########################
          }
        }
      }

      const result = [];
      if (res && res?.id) {
        result.push({
          item_code: itemCode,
          article_code: articleCode,
          item_name: itemName,
          mrp: mrp,
          department_code: departmentCode,
          brand_name: brandName,
          pack_size: packsize,
        });

        return service_success(result);
      } else {
        return service_error({
          message: "Something went wrong! Please try again.",
          payload: payload,
        });
      }
    } catch (error) {
      return service_error(error);
    }
  }

  async productItemCodeCountGinesysService(payload: any) {
    try {
      const itemCode = payload?.icode
        ? `${payload?.icode}`.replace(/\s+/g, " ").trim()
        : "";

      const checkProductTable = await prisma.product.count({
        where: {
          itemCode: itemCode
        }
      });

      const checkProductVariationTable = await prisma.productVariation.count({
        where: {
          itemCode: itemCode
        }
      });

      if (checkProductTable || checkProductVariationTable) {
        return true;
      } else {
        return false;
      }

    } catch (error) {
      return service_error(error);
    }
  }


  async totalProductCountService() {
    try {

      const checkProductTable = await prisma.product.count();
      const checkProductVariationTable = await prisma.productVariation.count();
      const totalProductMinus = await prisma.productVariation.findMany({
        select: {
          product_id: true
        }
      });

      let productIds = [];
      let uniqueProductIds = [];

      for (let productsId of totalProductMinus) {
        productIds.push(productsId?.product_id);
      }

      uniqueProductIds = [...new Set(productIds)]
      console.log('totoa: ', productIds.length);

      console.log('checkProductTable: ', checkProductTable);
      console.log(' unique totoa: ', uniqueProductIds.length);
      console.log(' checkProductVariationTable: ', checkProductVariationTable);

      let finalProductcount = checkProductTable - uniqueProductIds.length;
      let finalProductVariantCount = checkProductVariationTable;


      let total = finalProductVariantCount + finalProductcount;

      console.log('total: ', total);
      return {
        total_product: total
      }


    } catch (error) {
      return service_error(error);
    }
  }
}

export default new ProductService();

function fileTransferForProductImage(
  sourceDirectory: string,
  destinationDirectory: string
) {
  // fs.readFile(`${sourceDirectory}`, function (err, list) {
  //     if (err) {
  //         console.error('Error reading source directory:', err);
  //         // throw new Error(err);
  //     }

  let sourcePath = path.resolve(sourceDirectory);
  // console.log('file:: ', sourcePath);

  const destinationPath = destinationDirectory;
  // console.log('destination:: ', destinationPath);

  fs.copy(`${sourcePath}`, destinationPath, async (err) => {
    // console.log('test')
    if (err) {
      console.error(`Error moving file ${sourcePath}:`, err);
    } else {
      console.log(`File copied successfully`);
    }
  });
  // });
}

async function fileTransferForProductImageAsync(
  sourceDirectory: string,
  destinationDirectory: string
) {
  // Resolve the source directory path
  let sourcePath = path.resolve(sourceDirectory);

  // Resolve the destination directory path
  const destinationPath = destinationDirectory;

  try {
    // Use fs.copy with promise-based async/await
    await fs.copy(sourcePath, destinationPath);
    console.log(
      `File copied successfully from ${sourcePath} to ${destinationPath}`
    );

    return {
      success: true,
      error: null,
    };
  } catch (err) {
    console.error(
      `Error moving file ${sourcePath} to ${destinationPath}:`,
      err
    );
    return {
      success: false,
      error: err,
    };
  }

  // // fs.readFile(`${sourceDirectory}`, function (err, list) {
  // //     if (err) {
  // //         console.error('Error reading source directory:', err);
  // //         // throw new Error(err);
  // //     }

  // let sourcePath = path.resolve(sourceDirectory);
  // // console.log('file:: ', sourcePath);

  // const destinationPath = destinationDirectory;
  // // console.log('destination:: ', destinationPath);

  // return fs.copy(`${sourcePath}`, destinationPath, async (err) => {
  //     // console.log('test')
  //     if (err) {
  //         console.error(`Error moving file ${sourcePath}:`, err);
  //         return {
  //             success: false,
  //             error: err
  //         };
  //     } else {
  //         console.log(`File copied successfully`);
  //         return {
  //             success: true,
  //             error: false
  //         };
  //     }
  // });
  // // });
}

// ########################################  Check Item is corrupted or not #########################
// const sharp = require('sharp');
// const fs = require('fs');
// const path = require('path');

// function checkImageCorruption(imagePath) {
//     return new Promise((resolve, reject) => {
//         sharp(imagePath)
//             .metadata()  // Try to read the image metadata
//             .then((metadata) => {
//                 // If the metadata is successfully retrieved, it's a valid image
//                 console.log('Image metadata:', metadata);
//                 resolve(true);
//             })
//             .catch((err) => {
//                 // If an error occurs, the image is corrupted or invalid
//                 console.error('Error reading image:', err);
//                 resolve(false);
//             });
//     });
// }

// // Usage example:
// const imagePath = path.resolve('path/to/your/image.jpg');
// checkImageCorruption(imagePath).then((isValid) => {
//     if (isValid) {
//         console.log('The image is valid.');
//     } else {
//         console.log('The image is corrupted or invalid.');
//     }
// });

// ########################################  Check Item is corrupted or not #########################

function fileTransferForAttributeTerm(
  sourceDirectory: string,
  destinationDirectory: string,
  picName: string
) {
  // fs.readdir(`./${sourceDirectory}`, function (err, list) {
  fs.readFile(`./${sourceDirectory}`, async function (err, list) {
    if (err) {
      console.error("Error reading source directory:", err);
      // throw new Error(err);
    }

    let file = path.resolve(`${sourceDirectory}`);
    // let file = path.resolve(`./`, sourceDirectory);
    console.log("file:: ", file);

    const destinationPath = `${destinationDirectory}/${picName}`;

    try {
      // Use fs.copy with promise-based async/await
      await fs.copy(`${file}`, destinationPath);
      console.log(
        `File copied successfully from ${file} to ${destinationPath}`
      );

      // return {
      //     success: true,
      //     error: null
      // };
    } catch (err) {
      console.error(`Error moving file ${file} to ${destinationPath}:`, err);
      // return {
      //     success: false,
      //     error: err
      // };
    }

    // fs.copy(`${file}`, destinationPath, err => {
    //     if (err) {
    //         console.error(`Error moving file ${file}:`, err);
    //     } else {
    //         console.log(`File copied successfully`);
    //     }
    // });
  });
}

function fileTransfer(sourceDirectory: string, destinationDirectory: string) {
  fs.readdir(sourceDirectory, function (err, list) {
    if (err) {
      console.error("Error reading source directory:", err);
      // throw new Error(err);
    }

    // var pending = list.length;
    // if (!pending) return done(null, results);

    list.forEach(function (file) {
      file = path.resolve(sourceDirectory, file);
      console.log("file:: ", file);
      fs.stat(file, function (err, stat) {
        if (stat && stat.isDirectory()) {
          fileTransfer(file, destinationDirectory);
        } else {
          fileMove(sourceDirectory, destinationDirectory);
        }
      });
    });
  });

  // fs.readdir(sourceDirectory, (err, paths) => {
  //     if (err) {
  //         console.error('Error reading source directory:', err);
  //         // throw new Error(err);
  //     }

  //     console.log('path: ', paths);

  //     paths.forEach(async (path) => {
  //         let check = await checkDirectoryOrNot(sourceDirectory);
  //         console.log("check: ", check);
  //         if (check) {
  //             sourceDirectory = sourceDirectory + `/${path}`
  //             console.log('dir:: ', sourceDirectory);
  //         }
  //     })

  //     // path.forEach(file => {
  //     //     const sourcePath = `${sourceDirectory}/${file}`;
  //     //     const destinationPath = `${destinationDirectory}/${file}`;

  //     //     fs.move(sourcePath, destinationPath, err => {
  //     //         if (err) {
  //     //             console.error(`Error moving file ${file}:`, err);
  //     //         } else {
  //     //             console.log(`File moved successfully`);
  //     //         }
  //     //     });
  //     // });
  // });
  // // results.push(file);
  // // if (!--pending) done(null, results);
}
