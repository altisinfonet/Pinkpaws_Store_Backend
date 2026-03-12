import { Prisma, PrismaClient } from "@prisma/client";
import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";
import { serviceResponse } from "../type/common.type";
import { isEmptyObject } from "../util/common";
import { endOfDay, startOfDay } from "date-fns";
import { toZonedTime, fromZonedTime } from 'date-fns-tz';
/**
 * Create Discount Service Function
 * @param payload Prisma.DiscountCreateInput
 * @returns serviceResponse
 */
async function CDService(
  payload: Prisma.DiscountCreateInput
): Promise<serviceResponse> {
  try {
    if (!payload.id) {
      const create = await prisma.discount.create({
        data: payload,
      });
      if (create.id) {
        // await fetchDiscountData();
        return service_success({ id: create.id });
      } else {
        return service_error(
          "Data Not Created Successfully!, Please Try Again Later."
        );
      }
    } else {
      let dataSet: any = { ...payload };
      delete dataSet.id;

      const create = await prisma.discount.update({
        where: {
          id: payload.id,
        },
        data: dataSet,
      });
      if (create.id) {
        // await fetchDiscountData();
        return service_success({ id: create.id });
      } else {
        return service_error(
          "Data Not Created Successfully!, Please Try Again Later."
        );
      }
    }
  } catch (error) {
    return service_error(error);
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */

async function CBDFService(payload: any[]): Promise<serviceResponse> {
  if (payload.length) {
    let count = 0;
    try {
      for (let p = 0; p < payload.length; p++) {
        const item = payload[p];

        const buy_q = item?.buy_q;
        const get_q = item?.get_q;
        // const isBuyQValid =
        //   buy_q !== undefined &&
        //   buy_q !== null &&
        //   buy_q !== "" &&
        //   !isNaN(+buy_q);
        // const isGetQValid =
        //   get_q !== undefined &&
        //   get_q !== null &&
        //   get_q !== "" &&
        //   !isNaN(+get_q);

        // if (!isBuyQValid) {
        //     return service_error("Enter a valid product buy quantity");
        // }
        // if (!isGetQValid) {
        //     return service_error("Enter a valid product get quantity");
        // }
        if (!payload[p]["id"]) {
          await prisma.discountFilter.create({
            data: {
              condition: payload[p].condition,
              discountId: payload[p].discountId,
              discountFiltertypeId: payload[p].discountFiltertypeId,
              DiscountFilterMetaData: {
                create: {
                  metadata: payload[p].metadata,
                  buy_q: payload[p]?.buy_q ? +payload[p]?.buy_q : 1,
                  get_q: payload[p]?.get_q ? +payload[p]?.get_q : 1,
                },
              },
            },
          });
        } else {
          let updateData: any = {};
          for (let key in payload[p]) {
            if (key == "condition" && payload[p][key]) {
              updateData["condition"] = payload[p][key];
            } else if (key == "discountId" && payload[p][key]) {
              updateData["discountId"] = payload[p][key];
            } else if (key == "discountFiltertypeId" && payload[p][key]) {
              updateData["discountFiltertypeId"] = payload[p][key];
            } else if (key == "metadata" && payload[p][key]) {
              if (payload[p]["DiscountFilterMetaData"]) {
                updateData["DiscountFilterMetaData"] = {
                  update: {
                    where: {
                      id: payload[p]["DiscountFilterMetaData"]["id"],
                    },
                    data: {
                      metadata: payload[p]["metadata"],
                      getQmetadata: payload[p]["getQtymetadata"],
                    },
                  },
                };
              }
            } else if (key == "buy_q" && payload[p][key]) {
              if (payload[p]["DiscountFilterMetaData"]) {
                updateData["DiscountFilterMetaData"] = {
                  update: {
                    where: {
                      id: payload[p]["DiscountFilterMetaData"]["id"],
                    },
                    data: {
                      ...updateData["DiscountFilterMetaData"]["update"]["data"],
                      buy_q: payload[p]["buy_q"] ? +payload[p]["buy_q"] : 1,
                    },
                  },
                };
              }
            } else if (key == "get_q" && payload[p][key]) {
              if (payload[p]["DiscountFilterMetaData"]) {
                updateData["DiscountFilterMetaData"] = {
                  update: {
                    where: {
                      id: payload[p]["DiscountFilterMetaData"]["id"],
                    },
                    data: {
                      ...updateData["DiscountFilterMetaData"]["update"]["data"],
                      get_q: payload[p]["get_q"] ? +payload[p]["get_q"] : 1,
                    },
                  },
                };
              }
            }
          }
          if (updateData) {
            console.log("updateData: ", JSON.stringify(updateData));
            await prisma.discountFilter.update({
              where: {
                id: payload[p]["id"],
              },
              data: updateData,
            });
          }
        }
        count++;
      }

      // await fetchDiscountData();
      return service_success({ count });
    } catch (error) {
      return service_error(error);
    }
  } else {
    return service_success("Please Provide Array Of Object Payload");
  }
}
// async function CBGDFService(payload: any[]): Promise<serviceResponse> {
//   if (!payload.length) {
//     return service_success("Please Provide Array Of Object Payload");
//   }

//   try {
//     const discountId = payload[0]?.discountId;
//     console.log("Processing discount ID:", discountId);

//     const existingFilters = await prisma.discountFilter.findMany({
//       where: { discountId: Number(discountId) },
//       include: { DiscountFilterMetaData: true }
//     });

//     for (const item of payload) {
//       const { preFilter = [], getProduct = [], id, discountFiltertypeId } = item;

//       if (id && discountFiltertypeId) {
//         const type = discountFiltertypeId.toString();
//         const existingFilter = existingFilters.find(f => f.id === BigInt(id));
//         if (!existingFilter) continue;

//         let ids: string[] = [];
//         if (type === '1') {
//           ids = preFilter
//             .filter((f: any) => f?.type?.toLowerCase() === 'product')
//             .map((f: any) => f.id);
//         } else {
//           const variationIds = preFilter
//             .filter((f: any) => f?.type?.toLowerCase() === 'variation')
//             .map((f: any) => f.id);
//           const getProductIds = getProduct.map((p: any) => p.id).filter(Boolean);
//           ids = [...new Set([...variationIds, ...getProductIds])];
//         }

//         if (ids.length > 0) {
//           await handleFilterUpdate({
//             item,
//             type,
//             newIds: ids,
//             existingFilters,
//             discountId,
//             isUpdate: true
//           });
//         }
//       } else {
//         const productIds = preFilter
//           .filter((f: any) => f?.type?.toLowerCase() === 'product')
//           .map((f: any) => f.id);

//         const variationIds = [
//           ...preFilter
//             .filter((f: any) => f?.type?.toLowerCase() === 'variation')
//             .map((f: any) => f.id),
//           ...getProduct.map((p: any) => p.id).filter(Boolean)
//         ].filter((v, i, a) => a.indexOf(v) === i);

//         if (productIds.length > 0) {
//           await handleFilterUpdate({
//             item: { ...item, getQmetadata: item.getQmetadata },
//             type: '1',
//             newIds: productIds,
//             existingFilters,
//             discountId
//           });
//         }

//         if (variationIds.length > 0) {
//           await handleFilterUpdate({
//             item,
//             type: '4',
//             newIds: variationIds,
//             existingFilters,
//             discountId
//           });
//         }
//       }
//     }

//     return service_success({ message: "Discount filters updated successfully" });
//   } catch (error) {
//     console.error('Error in CDFService:', error);
//     return service_error(error);
//   }
// }


function safeStringify(obj: any, space?: number): string {
  return JSON.stringify(obj, (key, value) =>
    typeof value === 'bigint'
      ? value.toString()
      : value,
    space
  );
}

// Helper function to safely parse JSON that might contain BigInt values
function safeParseJson(str: string): any {
  if (typeof str !== 'string') return str;
  try {
    // Remove any surrounding quotes
    let clean = str.trim();
    if (clean.startsWith('"') && clean.endsWith('"')) {
      clean = clean.slice(1, -1);
    }
    // If it's a JSON string, parse it
    if ((clean.startsWith('[') && clean.endsWith(']')) ||
      (clean.startsWith('{') && clean.endsWith('}'))) {
      return JSON.parse(clean);
    }
    return clean;
  } catch (e) {
    console.error('Error parsing JSON:', e);
    return str;
  }
}

/*
async function CBGDFService(payload: any[]): Promise<serviceResponse> {
  if (!payload.length) {
    return service_success("Please Provide Array Of Object Payload");
  }

  try {
    const discountId = payload[0]?.discountId;
    console.log("Processing discount ID:", discountId);

    // Get all existing filters for this discount
    let existingFilters = await prisma.discountFilter.findMany({
      where: { discountId: Number(discountId) },
      include: { DiscountFilterMetaData: true }
    });

    // Process all items that have an ID (updates)
    for (const item of payload) {
      const { id, discountFiltertypeId } = item;
      if (!id || !discountFiltertypeId) continue;

      const type = discountFiltertypeId.toString();
      const existingFilter = existingFilters.find(f => f.id === BigInt(id));
      if (!existingFilter) continue;

      let ids: string[] = [];
      if (type === '1') {
        ids = (item.preFilter || [])
          .filter((f: any) => f?.type?.toLowerCase() === 'product')
          .map((f: any) => f.id);
      } else {
        const variationIds = (item.preFilter || [])
          .filter((f: any) => f?.type?.toLowerCase() === 'variation')
          .map((f: any) => f.id);
        const getProductIds = (item.getProduct || []).map((p: any) => p.id).filter(Boolean);
        ids = [...new Set([...variationIds, ...getProductIds])];
      }

      // Check if we have changes to process
      const hasQuantityChanges = item.buy_q !== undefined || item.get_q !== undefined;
      const hasIdChanges = ids.length > 0;

      if (hasIdChanges || hasQuantityChanges) {
        await handleFilterUpdate({
          item: {
            ...item,
            ...(item.buy_q !== undefined && { buy_q: item.buy_q }),
            ...(item.get_q !== undefined && { get_q: item.get_q })
          },
          type,
          newIds: ids,
          existingFilters,
          discountId,
          isUpdate: true
        });

        // Refresh the existing filters after each update
        existingFilters = await prisma.discountFilter.findMany({
          where: { discountId: Number(discountId) },
          include: { DiscountFilterMetaData: true }
        });
      }
    }

    // Process items without IDs (new filters)
    for (const item of payload) {
      const { id, discountFiltertypeId } = item;
      if (id) continue; // Skip items with IDs (already processed)

      const type = discountFiltertypeId.toString();

      // Check if we already have a filter of this type that wasn't updated
      const existingFilter = existingFilters.find(f =>
        String(f.discountFiltertypeId) === type &&
        !payload.some(p => p.id && BigInt(p.id) === f.id)
      );

      if (existingFilter) {
        // Update existing filter
        let ids: string[] = [];
        if (type === '1') {
          ids = (item.preFilter || [])
            .filter((f: any) => f?.type?.toLowerCase() === 'product')
            .map((f: any) => f.id);
        } else {
          const variationIds = (item.preFilter || [])
            .filter((f: any) => f?.type?.toLowerCase() === 'variation')
            .map((f: any) => f.id);
          const getProductIds = (item.getProduct || []).map((p: any) => p.id).filter(Boolean);
          ids = [...new Set([...variationIds, ...getProductIds])];
        }

        const hasQuantityChanges = item.buy_q !== undefined || item.get_q !== undefined;
        const hasIdChanges = ids.length > 0;

        if (hasIdChanges || hasQuantityChanges) {
          await handleFilterUpdate({
            item: {
              ...item,
              id: existingFilter.id.toString(),
              ...(item.buy_q !== undefined && { buy_q: item.buy_q }),
              ...(item.get_q !== undefined && { get_q: item.get_q })
            },
            type,
            newIds: ids,
            existingFilters,
            discountId,
            isUpdate: true
          });
        }
      } else {
        // Create new filter
        if (type === '1') { // Products
          const productIds = (item.preFilter || [])
            .filter((f: any) => f?.type?.toLowerCase() === 'product')
            .map((f: any) => f.id);

          if (productIds.length > 0) {
            await handleFilterUpdate({
              item: { ...item, getQmetadata: item.getQmetadata },
              type: '1',
              newIds: productIds,
              existingFilters,
              discountId
            });
          }
        } else { // Variations
          const variationIds = [
            ...(item.preFilter || [])
              .filter((f: any) => f?.type?.toLowerCase() === 'variation')
              .map((f: any) => f.id),
            ...(item.getProduct || []).map((p: any) => p.id).filter(Boolean)
          ].filter((v, i, a) => a.indexOf(v) === i);

          if (variationIds.length > 0) {
            await handleFilterUpdate({
              item,
              type: '4',
              newIds: variationIds,
              existingFilters,
              discountId
            });
          }
        }
      }

      // Refresh the existing filters after each operation
      existingFilters = await prisma.discountFilter.findMany({
        where: { discountId: Number(discountId) },
        include: { DiscountFilterMetaData: true }
      });
    }

    return service_success({ message: "Discount filters updated successfully" });
  } catch (error) {
    console.error('Error in CBGDFService:', error);
    return service_error(error);
  }
}

async function handleFilterUpdate({
  item,
  type,
  newIds,
  existingFilters,
  discountId,
  isUpdate = false
}: {
  item: any;
  type: string;
  newIds: string[];
  existingFilters: any[];
  discountId: string;
  isUpdate?: boolean;
}) {
  // Extract values from the item object
  const {
    condition,
    getQmetadata,
    id,
    metadata: itemMetadata,
    buy_q,
    get_q,
    preFilter = [],
    getProduct = []
  } = item;

  const typeName = type === '1' ? 'products' : 'variations';

  // Find existing filter by ID first, then by type
  const existingFilter = existingFilters.find(f =>
    (id && String(f.id) === String(id)) ||
    String(f.discountFiltertypeId) === String(type)
  );

  // Process metadata - use existing metadata if no new IDs are provided
  let finalMetadata: string[] = [];
  if (newIds?.length > 0) {
    finalMetadata = newIds.map(String);
  } else if (existingFilter?.DiscountFilterMetaData?.metadata) {
    try {
      const parsed = safeParseJson(existingFilter.DiscountFilterMetaData.metadata);
      finalMetadata = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (e) {
      console.error('Error parsing existing metadata:', e);
      finalMetadata = [];
    }
  }

  // Handle getQmetadata - preserve existing if not provided
  let finalGetQmetadata: string[] = [];
  if (getQmetadata !== undefined) {
    try {
      const parsed = typeof getQmetadata === 'string' ? safeParseJson(getQmetadata) : getQmetadata;
      finalGetQmetadata = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (e) {
      console.error('Error parsing getQmetadata:', e);
      if (existingFilter?.DiscountFilterMetaData?.getQmetadata) {
        try {
          const existing = safeParseJson(existingFilter.DiscountFilterMetaData.getQmetadata);
          finalGetQmetadata = Array.isArray(existing) ? existing.map(String) : [];
        } catch (parseError) {
          console.error('Error parsing existing getQmetadata:', parseError);
        }
      }
    }
  } else if (existingFilter?.DiscountFilterMetaData?.getQmetadata) {
    try {
      const existing = safeParseJson(existingFilter.DiscountFilterMetaData.getQmetadata);
      finalGetQmetadata = Array.isArray(existing) ? existing.map(String) : [];
    } catch (e) {
      console.error('Error parsing existing getQmetadata:', e);
    }
  }

  // Prepare the update data
  const updateData = {
    condition: condition || existingFilter?.condition || 'INLIST',
    discountId: Number(discountId),
    discountFiltertypeId: Number(type),
    DiscountFilterMetaData: {
      [existingFilter ? 'update' : 'create']: {
        ...(existingFilter ? { where: { id: existingFilter.DiscountFilterMetaData.id } } : {}),
        data: {
          metadata: finalMetadata.length > 0 ? JSON.stringify(finalMetadata) :
            (existingFilter?.DiscountFilterMetaData?.metadata || '[]'),
          buy_q: buy_q !== undefined ? Number(buy_q) :
            (existingFilter?.DiscountFilterMetaData?.buy_q ?? 1),
          get_q: get_q !== undefined ? Number(get_q) :
            (existingFilter?.DiscountFilterMetaData?.get_q ?? 1),
          getQmetadata: finalGetQmetadata.length > 0 ? JSON.stringify(finalGetQmetadata) :
            (existingFilter?.DiscountFilterMetaData?.getQmetadata || '[]')
        }
      }
    }
  };

  try {
    if (existingFilter) {
      return await prisma.discountFilter.update({
        where: { id: existingFilter.id },
        data: updateData,
        include: { DiscountFilterMetaData: true }
      });
    } else {
      return await prisma.discountFilter.create({
        data: {
          condition: updateData.condition,
          discountId: updateData.discountId,
          discountFiltertypeId: updateData.discountFiltertypeId,
          DiscountFilterMetaData: {
            create: {
              metadata: updateData.DiscountFilterMetaData.create.data.metadata,
              buy_q: updateData.DiscountFilterMetaData.create.data.buy_q,
              get_q: updateData.DiscountFilterMetaData.create.data.get_q,
              getQmetadata: updateData.DiscountFilterMetaData.create.data.getQmetadata
            }
          }
        },
        include: { DiscountFilterMetaData: true }
      });
    }
  } catch (error) {
    console.error(`Error ${existingFilter ? 'updating' : 'creating'} ${typeName} filter:`, error);
    throw error;
  }
}
*/

async function CBGDFService(payload: any[]): Promise<serviceResponse> {
  if (!payload.length) {
    return service_success("Please Provide Array Of Object Payload");
  }

  try {
    const discountId = payload[0]?.discountId;
    if (!discountId) {
      return service_error("Missing discountId in payload");
    }

    console.log("Processing discount ID:", discountId);

    // Process each item independently
    for (const item of payload) {
      let { discountFiltertypeId } = item;
      discountFiltertypeId =
        discountFiltertypeId === 0 || discountFiltertypeId === "0"
          ? "1"
          : discountFiltertypeId
            ? String(discountFiltertypeId)
            : null;

      if (!discountFiltertypeId) continue;

      const currentFilters = await prisma.discountFilter.findMany({
        where: { discountId: Number(discountId) },
        include: { DiscountFilterMetaData: true }
      });

      // Extract IDs based on type
      const type = discountFiltertypeId.toString();
      let ids: string[] = [];
      if (type === '1') { // Products
        ids = (item.preFilter || [])
          .filter((f: any) => f?.type?.toLowerCase() === 'product')
          .map((f: any) => f.id);
      } else { // Variations
        const variationIds = (item.preFilter || [])
          .filter((f: any) => f?.type?.toLowerCase() === 'variation')
          .map((f: any) => f.id);
        const getProductIds = (item.getProduct || []).map((p: any) => p.id).filter(Boolean);
        ids = [...new Set([...variationIds, ...getProductIds])];
      }

      // Process getQmetadata from either root or DiscountFilterMetaData
      let getQmetadataValue = item.getQmetadata;
      if (getQmetadataValue === undefined && item.DiscountFilterMetaData?.getQmetadata) {
        getQmetadataValue = item.DiscountFilterMetaData.getQmetadata;
      }

      // Process the update
      const hasChanges = ids.length > 0 ||
        item.buy_q !== undefined ||
        item.get_q !== undefined ||
        getQmetadataValue !== undefined;

      if (hasChanges) {
        await handleFilterUpdate({
          item: {
            ...item,
            getQmetadata: getQmetadataValue, // Use the extracted getQmetadata
            ...(item.buy_q !== undefined && { buy_q: item.buy_q }),
            ...(item.get_q !== undefined && { get_q: item.get_q })
          },
          type,
          newIds: ids,
          existingFilters: currentFilters,
          discountId,
          isUpdate: !!item.id
        });
      }
    }

    return service_success({ message: "Discount filters updated successfully" });
  } catch (error) {
    console.error('Error in CBGDFService:', error);
    return service_error(error);
  }
}

async function handleFilterUpdate({
  item,
  type,
  newIds,
  existingFilters,
  discountId,
  isUpdate = false
}: {
  item: any;
  type: string;
  newIds: string[];
  existingFilters: any[];
  discountId: string;
  isUpdate?: boolean;
}) {
  const {
    id,
    condition,
    getQmetadata,
    buy_q,
    get_q,
    preFilter = [],
    getProduct = []
  } = item;

  // Find existing filter by ID
  let existingFilter = id
    ? existingFilters.find(f => String(f.id) === String(id))
    : null;

  // Or find by metadata match
  if (!existingFilter && newIds.length > 0) {
    existingFilter = existingFilters.find(f => {
      if (String(f.discountFiltertypeId) !== String(type)) return false;

      try {
        const existingMetadata = f.DiscountFilterMetaData?.metadata
          ? JSON.parse(f.DiscountFilterMetaData.metadata)
          : [];
        return newIds.every(id => existingMetadata.includes(id));
      } catch (e) {
        console.error("Error comparing metadata:", e);
        return false;
      }
    });
  }

  // ---------------------------
  // FIX 1 - CLEAN METADATA
  // ---------------------------
  let finalMetadata: string[] = [];
  let rawMetadata: any[] = [];

  if (newIds.length > 0) {
    rawMetadata = newIds;
  } else if (existingFilter?.DiscountFilterMetaData?.metadata) {
    try {
      rawMetadata = JSON.parse(existingFilter.DiscountFilterMetaData.metadata);
    } catch {
      rawMetadata = [];
    }
  }

  // Allow ONLY numeric strings
  finalMetadata = rawMetadata
    .map(v => String(v))
    .filter(v => /^[0-9]+$/.test(v));

  // Fallback: if metadata invalid, use preFilter IDs
  if (finalMetadata.length === 0 && preFilter.length > 0) {
    finalMetadata = preFilter
      .map(p => String(p.id))
      .filter(v => /^[0-9]+$/.test(v));
  }

  // If still empty, allow empty metadata (BUY X only scenario)
  if (!finalMetadata.length) {
    finalMetadata = [];
  }

  // ---------------------------
  // FIX 2 - ALLOW EMPTY getQmetadata
  // ---------------------------
  let finalGetQmetadata: string[] = [];

  if (getQmetadata !== undefined) {
    try {
      const parsed =
        typeof getQmetadata === "string"
          ? JSON.parse(getQmetadata || "[]")
          : getQmetadata;

      finalGetQmetadata = Array.isArray(parsed)
        ? parsed.map(String)
        : [];
    } catch (e) {
      console.error("Error parsing getQmetadata:", e);
      finalGetQmetadata = [];
    }
  } else if (existingFilter?.DiscountFilterMetaData?.getQmetadata) {
    try {
      const existing = JSON.parse(existingFilter.DiscountFilterMetaData.getQmetadata);
      finalGetQmetadata = Array.isArray(existing)
        ? existing.map(String)
        : [];
    } catch {
      finalGetQmetadata = [];
    }
  }

  // Ensure getQmetadata is allowed empty
  if (!finalGetQmetadata.length) {
    finalGetQmetadata = [];
  }

  // ---------------------------
  // Prepare Update Data
  // ---------------------------
  const updateData = {
    condition: condition || existingFilter?.condition || "INLIST",
    discountId: Number(discountId),
    discountFiltertypeId: Number(type),
    DiscountFilterMetaData: {
      [existingFilter ? "update" : "create"]: {
        ...(existingFilter ? { where: { id: existingFilter.DiscountFilterMetaData.id } } : {}),
        data: {
          metadata: JSON.stringify(finalMetadata),
          buy_q:
            buy_q !== undefined
              ? Number(buy_q)
              : existingFilter?.DiscountFilterMetaData?.buy_q ?? 1,
          get_q:
            get_q !== undefined
              ? Number(get_q)
              : existingFilter?.DiscountFilterMetaData?.get_q ?? 1,
          getQmetadata: JSON.stringify(finalGetQmetadata)
        }
      }
    }
  };

  // ---------------------------
  // DB CREATE or UPDATE
  // ---------------------------
  try {
    if (existingFilter) {
      return await prisma.discountFilter.update({
        where: { id: existingFilter.id },
        data: updateData,
        include: { DiscountFilterMetaData: true }
      });
    } else {
      return await prisma.discountFilter.create({
        data: {
          condition: updateData.condition,
          discountId: updateData.discountId,
          discountFiltertypeId: updateData.discountFiltertypeId,
          DiscountFilterMetaData: {
            create: updateData.DiscountFilterMetaData.create.data
          }
        },
        include: { DiscountFilterMetaData: true }
      });
    }
  } catch (error) {
    console.error(
      `Error ${existingFilter ? "updating" : "creating"} filter:`,
      error
    );
    throw error;
  }
}


// async function handleFilterUpdate({
//   item,
//   type,
//   newIds,
//   existingFilters,
//   discountId,
//   isUpdate = false
// }: {
//   item: any;
//   type: string;
//   newIds: string[];
//   existingFilters: any[];
//   discountId: string;
//   isUpdate?: boolean;
// }) {
//   // Extract all necessary values
//   const {
//     id,
//     condition,
//     getQmetadata,
//     buy_q,
//     get_q,
//     preFilter = [],
//     getProduct = []
//   } = item;

//   // Find existing filter by ID first
//   let existingFilter = id ? existingFilters.find(f => String(f.id) === String(id)) : null;

//   // If not found by ID, try to find by metadata
//   if (!existingFilter && newIds.length > 0) {
//     existingFilter = existingFilters.find(f => {
//       if (String(f.discountFiltertypeId) !== String(type)) return false;

//       try {
//         const existingMetadata = f.DiscountFilterMetaData?.metadata
//           ? JSON.parse(f.DiscountFilterMetaData.metadata)
//           : [];
//         return newIds.every(id => existingMetadata.includes(id));
//       } catch (e) {
//         console.error('Error comparing metadata:', e);
//         return false;
//       }
//     });
//   }

//   // Process metadata
//   let finalMetadata: string[] = [];
//   if (newIds.length > 0) {
//     finalMetadata = [...new Set(newIds.map(String))];
//   } else if (existingFilter?.DiscountFilterMetaData?.metadata) {
//     try {
//       const parsed = JSON.parse(existingFilter.DiscountFilterMetaData.metadata);
//       finalMetadata = Array.isArray(parsed) ? parsed.map(String) : [];
//     } catch (e) {
//       console.error('Error parsing existing metadata:', e);
//     }
//   }

//   // Process getQmetadata
//   let finalGetQmetadata: string[] = [];
//   if (getQmetadata !== undefined) {
//     try {
//       const parsed = typeof getQmetadata === 'string' ? JSON.parse(getQmetadata) : getQmetadata;
//       finalGetQmetadata = Array.isArray(parsed) ? parsed.map(String) : [];
//     } catch (e) {
//       console.error('Error parsing getQmetadata:', e);
//       if (existingFilter?.DiscountFilterMetaData?.getQmetadata) {
//         try {
//           const existing = JSON.parse(existingFilter.DiscountFilterMetaData.getQmetadata);
//           finalGetQmetadata = Array.isArray(existing) ? existing.map(String) : [];
//         } catch (parseError) {
//           console.error('Error parsing existing getQmetadata:', parseError);
//         }
//       }
//     }
//   } else if (existingFilter?.DiscountFilterMetaData?.getQmetadata) {
//     try {
//       const existing = JSON.parse(existingFilter.DiscountFilterMetaData.getQmetadata);
//       finalGetQmetadata = Array.isArray(existing) ? existing.map(String) : [];
//     } catch (e) {
//       console.error('Error parsing existing getQmetadata:', e);
//     }
//   }

//   // Prepare the update data
//   const updateData = {
//     condition: condition || existingFilter?.condition || 'INLIST',
//     discountId: Number(discountId),
//     discountFiltertypeId: Number(type),
//     DiscountFilterMetaData: {
//       [existingFilter ? 'update' : 'create']: {
//         ...(existingFilter ? { where: { id: existingFilter.DiscountFilterMetaData.id } } : {}),
//         data: {
//           metadata: JSON.stringify(finalMetadata),
//           buy_q: buy_q !== undefined ? Number(buy_q) :
//             (existingFilter?.DiscountFilterMetaData?.buy_q ?? 1),
//           get_q: get_q !== undefined ? Number(get_q) :
//             (existingFilter?.DiscountFilterMetaData?.get_q ?? 1),
//           getQmetadata: JSON.stringify(finalGetQmetadata)
//         }
//       }
//     }
//   };

//   try {
//     if (existingFilter) {
//       return await prisma.discountFilter.update({
//         where: { id: existingFilter.id },
//         data: updateData,
//         include: { DiscountFilterMetaData: true }
//       });
//     } else {
//       return await prisma.discountFilter.create({
//         data: {
//           condition: updateData.condition,
//           discountId: updateData.discountId,
//           discountFiltertypeId: updateData.discountFiltertypeId,
//           DiscountFilterMetaData: {
//             create: updateData.DiscountFilterMetaData.create.data
//           }
//         },
//         include: { DiscountFilterMetaData: true }
//       });
//     }
//   } catch (error) {
//     console.error(`Error ${existingFilter ? 'updating' : 'creating'} filter:`, error);
//     throw error;
//   }
// }

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function CDRService(payload: any[]): Promise<serviceResponse> {
  if (payload.length) {
    let count = 0;
    for (let p = 0; p < payload.length; p++) {
      if (!payload[p]["type"]) {
        return service_success("type missing!");
      }
      if (!payload[p]["id"]) {
        try {
          const create = await prisma.discountRange.create({
            data: payload[p],
          });
        } catch (error) {
          return service_error(error);
        }
      } else {
        const dataSet: any = { ...payload[p] };
        delete dataSet?.id;
        try {
          const create = await prisma.discountRange.update({
            where: {
              id: payload[p]["id"],
            },
            data: dataSet,
          });
        } catch (error) {
          return service_error(error);
        }
      }
      count++;
    }

    // await fetchDiscountData();
    return service_success({ count });
  } else {
    return service_success("Please Provide Array Of Object Payload");
  }
}

async function implementDiscountsService() {
  try {
    const timeZone = process.env.TIMEZONE;

    const all_discount_id = await prisma.discount.findMany({
      orderBy: {
        updated_at: "asc",
      },
      where: {
        discountType: {
          lable: "Bulk Discount",
        },
      },
      select: {
        id: true,
      },
    });
    const allDiscountIds = all_discount_id.map((d) => d.id);
    // console.log("allDiscountIds--->>>>>>", allDiscountIds);
    if (allDiscountIds && allDiscountIds.length) {
      for (const discount_id of allDiscountIds) {
        console.log("Discount rules updated for", discount_id);
        const prisma1 = prisma.$extends({
          result: {
            discountFilterMetaData: {
              metadata: {
                needs: { metadata: true },
                compute(info) {
                  return JSON.parse(info.metadata);
                },
              },
            },
          },
        });
        await prisma.product.updateMany({
          where: {
            discount_id: discount_id,
          },
          data: {
            discount_amount: 0,
            discount_id: null,
          },
        });

        await prisma.productVariation.updateMany({
          where: {
            discount_id: discount_id,
          },
          data: {
            discount_amount: 0,
            discount_id: null,
          },
        });

        let discountData = await prisma1.discount.findFirst({
          where: {
            id: discount_id,
            enable: true,
          },
          select: {
            id: true,
            enable: true,
            discountType: {
              select: {
                id: true,
                lable: true,
              },
            },
            DiscountFilter: {
              select: {
                id: true,
                condition: true,
                discountFiltertype: {
                  select: {
                    id: true,
                    lable: true,
                  },
                },
                DiscountFilterMetaData: {
                  select: {
                    id: true,
                    metadata: true,
                  },
                },
              },
            },
            DiscountRange: {
              select: {
                id: true,
                type: true,
                value: true,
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

        let in_list_product_ids: any[] = [];
        let unique_in_list_product_ids: any[] = [];

        let in_list_variation_ids: any[] = [];
        let not_in_list_variation_ids: any[] = [];
        let unique_in_list_variation_ids: any[] = [];
        let unique_not_in_list_variation_ids: any[] = [];
        let filteredInlistVariationIds: any[] = [];

        let discount_type = "";
        let discount_value = 0;

        if (discountData?.discountType?.lable === "Bulk Discount") {
          if (
            discountData?.DiscountRange &&
            discountData?.DiscountRange?.length
          ) {
            // let valid_from = toZonedTime(new Date(discountData?.DiscountRuleLimit?.valid_from), timeZone)
            // let valid_to = toZonedTime(new Date(discountData?.DiscountRuleLimit?.valid_to), timeZone)

            // discount_type = discountData?.DiscountRange[0].type;
            // discount_value =
            //   discountData?.DiscountRange[0].value == null ||
            //     discountData?.DiscountRange[0].value == undefined
            //     ? 0
            //     : +discountData?.DiscountRange[0].value;

            // let isExpired = true;

            // // Convert input dates → IST → UTC
            // const startDate = valid_from
            //   ? toZonedTime(valid_from, timeZone)
            //   : null;
            // const endDate = valid_to
            //   ? toZonedTime(valid_to, timeZone)
            //   : null;
            // const todayDate = toZonedTime(new Date(), timeZone);
            // if (valid_from != null && valid_to != null) {
            //   // var startDate = new Date(valid_from);
            //   // var endDate = new Date(valid_to);
            //   // let todayDate = new Date();
            //   if (todayDate >= startDate && todayDate <= endDate) {
            //     isExpired = false;
            //   } else {
            //     isExpired = true;
            //   }
            // } else if (valid_from != null && valid_to == null) {
            //   // var startDate = new Date(valid_from);
            //   // let todayDate = new Date();

            //   if (todayDate >= startDate) {
            //     isExpired = false;
            //   } else {
            //     isExpired = true;
            //   }
            // } else if (valid_from == null && valid_to != null) {
            //   // var endDate = new Date(valid_to);
            //   // let todayDate = new Date();

            //   if (todayDate <= endDate) {
            //     isExpired = false;
            //   } else {
            //     isExpired = true;
            //   }
            // } else {
            //   isExpired = false;
            // }

            const valid_from = discountData?.DiscountRuleLimit?.valid_from
              ? toZonedTime(new Date(discountData.DiscountRuleLimit.valid_from), timeZone)
              : null;

            const valid_to = discountData?.DiscountRuleLimit?.valid_to
              ? toZonedTime(new Date(discountData.DiscountRuleLimit.valid_to), timeZone)
              : null;

            discount_type = discountData?.DiscountRange[0].type;
            discount_value =
              discountData?.DiscountRange[0].value != null
                ? +discountData.DiscountRange[0].value
                : 0;

            const todayDate = toZonedTime(new Date(), timeZone);
            let isExpired = true;

            if (valid_from && valid_to) {
              isExpired = !(todayDate >= valid_from && todayDate <= valid_to);
            } else if (valid_from && !valid_to) {
              isExpired = todayDate < valid_from;
            } else if (!valid_from && valid_to) {
              isExpired = todayDate > valid_to;
            } else {
              isExpired = false;
            }

            if (isExpired === false) {
              for (let filter of discountData.DiscountFilter) {
                if (filter?.condition === "INLIST") {
                  if (filter?.discountFiltertype?.lable === "products") {
                    in_list_product_ids = [
                      ...in_list_product_ids,
                      ...filter?.DiscountFilterMetaData?.metadata,
                    ];
                  }
                  if (filter?.discountFiltertype?.lable === "variations") {
                    in_list_variation_ids = [
                      ...in_list_variation_ids,
                      ...filter?.DiscountFilterMetaData?.metadata,
                    ];
                  }
                  if (filter?.discountFiltertype?.lable === "category") {
                    let categoryIds = filter?.DiscountFilterMetaData?.metadata;

                    if (categoryIds && categoryIds?.length) {
                      for (let categoryId of categoryIds) {
                        let catDate = await prisma.productCategory.findFirst({
                          where: {
                            id: categoryId,
                          },
                          select: {
                            products: {
                              select: {
                                id: true,
                              },
                            },
                          },
                        });

                        if (catDate) {
                          for (let product of catDate?.products)
                            in_list_product_ids.push((product?.id).toString());
                        }
                      }
                    }
                  }
                  if (filter?.discountFiltertype?.lable === "brand") {
                    let brandIds = filter?.DiscountFilterMetaData?.metadata;
                    if (brandIds && brandIds?.length) {
                      for (let brandId of brandIds) {
                        let brandData =
                          await prisma.productToProductTerm.findMany({
                            where: {
                              term_id: brandId,
                            },
                            select: {
                              product: {
                                select: {
                                  id: true,
                                },
                              },
                            },
                          });

                        if (brandData) {
                          for (let data of brandData) {
                            if (data.product?.id) {
                              in_list_product_ids.push(
                                data.product.id.toString()
                              );
                            }
                          }
                        }
                      }
                    }
                  }
                }
                if (filter?.condition === "NOTINLIST") {
                  if (filter?.discountFiltertype?.lable === "products") {
                    let product_ids = filter?.DiscountFilterMetaData?.metadata;
                    let products = await prisma.product.findMany({
                      where: {
                        id: {
                          notIn: product_ids,
                        },
                      },
                    });
                    if (products) {
                      for (let product of products)
                        in_list_product_ids.push((product?.id).toString());
                    }
                  }

                  if (filter?.discountFiltertype?.lable === "variations") {
                    let variation_ids =
                      filter?.DiscountFilterMetaData?.metadata;
                    let variaiotns = await prisma.productVariation.findMany({
                      where: {
                        id: {
                          notIn: variation_ids,
                        },
                      },
                    });
                    if (variaiotns) {
                      for (let variaiotn of variaiotns)
                        in_list_variation_ids.push((variaiotn?.id).toString());
                    }
                  }

                  if (filter?.discountFiltertype?.lable === "category") {
                    let categoryIds = filter?.DiscountFilterMetaData?.metadata;
                    let exlcude_product_ids = [];
                    if (categoryIds && categoryIds?.length) {
                      let excludeCatData =
                        await prisma.productCategory.findFirst({
                          where: {
                            id: {
                              in: categoryIds,
                            },
                          },
                          select: {
                            products: {
                              select: {
                                id: true,
                              },
                            },
                          },
                        });
                      for (let product of excludeCatData?.products) {
                        if (product?.id) {
                          exlcude_product_ids.push(product.id.toString());
                        }
                      }

                      let catData = await prisma.product.findMany({
                        where: {
                          id: {
                            notIn: exlcude_product_ids,
                          },
                        },
                        select: {
                          id: true,
                        },
                      });
                      if (catData) {
                        for (let product of catData)
                          in_list_product_ids.push((product?.id).toString());
                      }
                    }
                  }

                  if (filter?.discountFiltertype?.lable === "brand") {
                    let brandIds = filter?.DiscountFilterMetaData?.metadata;
                    brandIds = brandIds.map((id) => Number(id));

                    if (brandIds && brandIds?.length) {
                      let brandData =
                        await prisma.productToProductTerm.findMany({
                          where: {
                            attribute: {
                              slug: {
                                equals: "brand",
                              },
                            },
                            term_id: {
                              notIn: brandIds,
                            },
                          },
                          select: {
                            product: {
                              select: {
                                id: true,
                              },
                            },
                          },
                        });
                      if (brandData) {
                        for (let data of brandData) {
                          if (data.product?.id) {
                            in_list_product_ids.push(
                              data.product.id.toString()
                            );
                          }
                        }
                      }
                    }
                  }
                }
              }
              let inlistProducts = in_list_product_ids.map((numStr) => +numStr);
              unique_in_list_product_ids = [...new Set(inlistProducts)];

              for (let productId of unique_in_list_product_ids) {
                let productData = await prisma.product.findFirst({
                  where: {
                    id: productId,
                  },
                  select: {
                    id: true,
                    regular_price: true,
                    sale_price: true,
                    type: {
                      select: {
                        title: true,
                      },
                    },
                    variations: {
                      select: {
                        id: true,
                        regular_price: true,
                        sale_price: true,
                      },
                    },
                  },
                });

                if (productData && productData?.id) {
                  let isVariation =
                    productData?.variations.length > 0 &&
                      productData?.type?.title == "Variable Product"
                      ? true
                      : false;

                  const calculateDiscount = (
                    regular_price: number,
                    discount_type: string,
                    discount_value: number
                  ) => {
                    let afterDiscountPrice = 0;

                    if (discount_type === "parsentage") {
                      let discountAmount =
                        (regular_price * discount_value) / 100;
                      afterDiscountPrice = regular_price - discountAmount;
                    }

                    if (discount_type === "fixed") {
                      afterDiscountPrice = regular_price - discount_value;
                    }

                    return afterDiscountPrice <= 0
                      ? regular_price
                      : afterDiscountPrice;
                  };
                  if (isVariation) {
                    for (let variation of productData?.variations) {
                      const regular_price = variation?.regular_price
                        ? +variation.regular_price
                        : 0;

                      const afterDiscountPrice = calculateDiscount(
                        regular_price,
                        discount_type,
                        discount_value
                      );

                      const updateVariation =
                        await prisma.productVariation.update({
                          where: { id: variation.id },
                          data: {
                            discount_amount: afterDiscountPrice,
                            discount_id: discountData?.id,
                          },
                        });
                      await prisma.product.update({
                        where: {
                          id: updateVariation.product_id,
                        },
                        data: {
                          discount_value: discount_value,
                        },
                      });
                    }
                  } else {
                    const regular_price = productData?.regular_price
                      ? +productData.regular_price
                      : 0;

                    const afterDiscountPrice = calculateDiscount(
                      regular_price,
                      discount_type,
                      discount_value
                    );
                    await prisma.product.update({
                      where: { id: productId },
                      data: {
                        discount_amount: afterDiscountPrice,
                        discount_id: discountData?.id,
                        discount_value: discount_value,
                      },
                    });
                  }
                }
                // checkDiscountByProductId(productId, discountData?.id);
              }

              let inlistVariation = in_list_variation_ids.map(
                (numStr) => +numStr
              );
              unique_in_list_variation_ids = [...new Set(inlistVariation)];

              for (let variationId of unique_in_list_variation_ids) {
                let variationData = await prisma.productVariation.findFirst({
                  where: {
                    id: variationId,
                  },
                  select: {
                    id: true,
                    regular_price: true,
                    sale_price: true,
                    type: {
                      select: {
                        title: true,
                      },
                    },
                  },
                });
                if (variationData && variationData?.id) {
                  let regular_price =
                    variationData?.regular_price == null ||
                      variationData?.regular_price == undefined
                      ? 0
                      : +variationData?.regular_price;
                  let sale_price =
                    variationData?.sale_price == null ||
                      variationData?.sale_price == undefined ||
                      variationData?.sale_price == ""
                      ? 0
                      : +variationData?.sale_price;

                  if (discount_type === "parsentage") {
                    let discountAmount = (regular_price * discount_value) / 100;
                    let afterDiscountPrice = regular_price - discountAmount;

                    if (afterDiscountPrice < 0) {
                      afterDiscountPrice = 0;
                    }

                    let updateVariation = await prisma.productVariation.update({
                      where: {
                        id: variationData?.id,
                      },
                      data: {
                        discount_amount: afterDiscountPrice,
                        discount_id: discountData?.id,
                      },
                    });
                    await prisma.product.update({
                      where: {
                        id: updateVariation.product_id,
                      },
                      data: {
                        discount_value: discount_value,
                      },
                    });
                  }

                  if (discount_type === "fixed") {
                    let afterDiscountPrice = regular_price - discount_value;

                    if (afterDiscountPrice < 0) {
                      afterDiscountPrice = 0;
                    }

                    let updateVariation = await prisma.productVariation.update({
                      where: {
                        id: variationData?.id,
                      },
                      data: {
                        discount_amount: afterDiscountPrice,
                        discount_id: discountData?.id,
                      },
                    });
                    await prisma.product.update({
                      where: {
                        id: updateVariation.product_id,
                      },
                      data: {
                        discount_value: discount_value,
                      },
                    });
                  }
                }
                // checkDiscountByVariationProductId(variationData?.id, discountData?.id);
              }
            }
          }
        }
      }
    } else {
      await prisma.product.updateMany({
        data: {
          discount_amount: 0,
          discount_id: null,
        },
      });
      await prisma.productVariation.updateMany({
        data: {
          discount_amount: 0,
          discount_id: null,
        },
      });
    }

    return service_success("");
  } catch (error) {
    return service_success(error);
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
// async function CDRLService(payload: Prisma.DiscountRuleLimitCreateInput): Promise<serviceResponse> {
//     if (payload) {
//         if (!payload?.id) {
//             try {
//                 const create = await prisma.discountRuleLimit.create({
//                     data: payload
//                 });
//                 return service_success({ count: 1 });
//             } catch (error) {
//                 return service_error(error);
//             }
//         } else {
//             const dataSet: any = { ...payload };
//             delete dataSet?.id;
//             try {
//                 const update = await prisma.discountRuleLimit.update({
//                     where: {
//                         id: payload?.id
//                     },
//                     data: dataSet
//                 });

//                 // await fetchDiscountData();
//                 return service_success({ count: 1 });
//             } catch (error) {
//                 return service_error(error);
//             }
//         }

//     } else {
//         return service_error("Please Provide Array Of Object Payload");
//     }
// }

async function CDRLService(
  payload: Prisma.DiscountRuleLimitCreateInput
): Promise<serviceResponse> {
  if (!payload) {
    return service_error("Please Provide Array Of Object Payload");
  }
  const defaultValidFrom = startOfDay(new Date());
  const defaultValidTo = endOfDay(new Date("9999-12-31T00:00:00Z"));

  payload.valid_from = payload.valid_from
    ? startOfDay(new Date(payload.valid_from))
    : defaultValidFrom;

  payload.valid_to = payload.valid_to
    ? endOfDay(new Date(payload.valid_to))
    : defaultValidTo;

  if (!payload?.id) {
    try {
      await prisma.discountRuleLimit.create({
        data: payload,
      });
      return service_success({ count: 1 });
    } catch (error) {
      return service_error(error);
    }
  } else {
    const dataSet: any = { ...payload };
    delete dataSet.id;

    dataSet.valid_from = dataSet.valid_from
      ? startOfDay(new Date(dataSet.valid_from))
      : defaultValidFrom;

    dataSet.valid_to = dataSet.valid_to
      ? endOfDay(new Date(dataSet.valid_to))
      : defaultValidTo;

    try {
      await prisma.discountRuleLimit.update({
        where: { id: payload.id },
        data: dataSet,
      });
      return service_success({ count: 1 });
    } catch (error) {
      return service_error(error);
    }
  }
}

/**
 * Create Discount Item Quantity Service Fuction
 * @param payload: Prisma.DiscountItemQuantityCreateInput[]
 * @returns Promise<serviceResponse>
 *
 */
async function CDIQService(
  payload: Prisma.DiscountItemQuantityUncheckedCreateInput
): Promise<serviceResponse> {
  if (payload) {
    try {
      if (payload?.discount_id && payload?.buy_q && payload?.get_q) {
        let checkDiscountItem = await prisma.discountItemQuantity.count({
          where: {
            discount_id: payload?.discount_id,
          },
        });

        let res = null;
        if (checkDiscountItem) {
          res = await prisma.discountItemQuantity.updateMany({
            where: {
              discount_id: payload?.discount_id,
            },
            data: {
              buy_q: payload?.buy_q,
              get_q: payload?.get_q,
            },
          });
        } else {
          res = await prisma.discountItemQuantity.create({
            data: payload,
          });
        }

        // await fetchDiscountData();
        return service_success({ count: 1, response: res });
      } else {
        return service_error("please give necessary fields!");
      }
    } catch (error) {
      return service_error(error);
    }
  } else {
    return service_error("Please Provide Array Of Object Payload");
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function GDRLService(payload: any): Promise<serviceResponse> {
  try {
    if (payload?.search) {
      var str = (payload?.search).trim();
      var newStr = str.split(" ");
      var searchWord = newStr.join(" & ");
      searchWord = str.replace(/:/g, "");
      const get = await prisma.discount.findMany({
        where: {
          OR: [
            {
              title: {
                contains: searchWord,
                mode: "insensitive",
              },
            },
            {
              discountType: {
                lable: {
                  contains: searchWord,
                  mode: "insensitive",
                },
              },
            },
          ],
        },
        orderBy: {
          created_at: "desc",
        },
        include: {
          discountType: true,
          DiscountFilter: {
            include: {
              discountFiltertype: true,
              DiscountFilterMetaData: true,
            },
          },
          DiscountRange: true,
          DiscountRuleLimit: true,
        },
      });
      return service_success(get);
    } else {
      const get = await prisma.discount.findMany({
        skip: (payload?.page - 1) * payload?.rowsPerPage,
        take: payload?.rowsPerPage,
        orderBy: {
          created_at: "desc",
        },
        include: {
          discountType: true,
          DiscountFilter: {
            include: {
              discountFiltertype: true,
              DiscountFilterMetaData: true,
            },
          },
          DiscountRange: true,
          DiscountRuleLimit: true,
        },
      });
      return service_success(get);
    }
  } catch (error) {
    return service_error(error);
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function GDRLBIService(id: number): Promise<serviceResponse> {
  if (id) {
    try {
      const prisma1 = prisma.$extends({
        result: {
          discountFiltertype: {
            name: {
              needs: { lable: true },
              compute(data) {
                return data.lable;
              },
            },
            value: {
              needs: { id: true },
              compute(data) {
                return data.id;
              },
            },
          },
        },
      });
      const get = await prisma1.discount.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
          discountTypeId: true,
          discountType: {
            select: {
              id: true,
              lable: true,
            },
          },
          ignore_all_rules: true,
          title: true,
          enable: true,
          DiscountFilter: {
            include: {
              discountFiltertype: {
                select: {
                  name: true,
                  value: true,
                },
              },
              DiscountFilterMetaData: true,
            },
          },
          DiscountRange: true,
          DiscountRuleLimit: true,
          DiscountItemQuantity: true,
        },
      });

      let discountData: any = { ...get };
      console.log("discountData+++++++++", discountData);

      if (discountData && discountData?.DiscountFilter) {
        for (let filter of discountData?.DiscountFilter) {
          let discountFilterMetaData = filter?.DiscountFilterMetaData;
          let discountFiltertypeId = filter?.discountFiltertypeId;
          let preFilter = [];
          let getProduct = [];
          if (
            filter?.discountFiltertype &&
            filter?.discountFiltertype?.name == "products"
          ) {
            if (
              discountFilterMetaData &&
              discountFilterMetaData?.metadata &&
              discountFilterMetaData?.metadata?.length
            ) {
              const prisma1 = prisma.$extends({
                result: {
                  product: {
                    label: {
                      needs: {
                        id: true,
                        name: true,
                        itemCode: true,
                        variations: {
                          select: {
                            itemCode: true,
                          },
                        },
                      } as any,
                      compute(pro: {
                        id: bigint;
                        name: string;
                        itemCode?: string | null;
                        variations?: { itemCode?: string | null }[];
                      }) {
                        // Prefer variation itemCode, else product itemCode
                        const code =
                          pro.variations?.[0]?.itemCode ||
                          pro.itemCode ||
                          '';

                        return `#${code} ${pro.name}`;
                      },
                    },
                  },
                },
              });

              for (let product_id of JSON.parse(
                discountFilterMetaData?.metadata
              )) {
                let checkProduct = await prisma.product.count({
                  where: {
                    id: +product_id,
                  },
                });

                if (checkProduct) {
                  let productData = await prisma1.product.findUnique({
                    where: {
                      id: +product_id,
                    },
                    select: {
                      id: true,
                      label: true,
                      itemCode: true,
                    },
                  });

                  preFilter.push({
                    id: productData?.id,
                    label: productData?.label,
                  });
                }
              }
              // if (
              //   discountData?.discountTypeId == 2 &&
              //   discountFiltertypeId == 1 &&
              //   discountFilterMetaData?.getQmetadata
              // ) {
              //   let parsed = discountFilterMetaData?.getQmetadata;
              //   try {
              //     while (typeof parsed === "string") parsed = JSON.parse(parsed);
              //   } catch (e) {
              //     console.error("Failed to parse JSON:", e);
              //   }

              //   if (Array.isArray(parsed[0])) parsed = parsed[0];
              //   const itemCode = parsed[0];

              //   let getProductData = null;

              //   getProductData = await prisma1.product.findFirst({
              //     where: {
              //       variations: {
              //         some: {
              //           itemCode: itemCode,
              //         },
              //       },
              //     },
              //     select: {
              //       id: true,
              //       label: true,
              //     },
              //   });
              //   if (!getProductData) {
              //     getProductData = await prisma1.product.findFirst({
              //       where: {
              //         itemCode: itemCode,
              //       },
              //       select: {
              //         id: true,
              //         label: true,
              //       },
              //     });
              //   }

              //   if (getProductData) {
              //     getProduct.push({
              //       id: getProductData.id,
              //       label: getProductData.label,
              //     });
              //   }
              // }

              if (
                discountData?.discountTypeId == 2 &&
                discountFiltertypeId == 1 &&
                discountFilterMetaData?.getQmetadata &&
                discountFilterMetaData?.getQmetadata !== "[]" &&
                JSON.parse(discountFilterMetaData?.getQmetadata)?.length > 0
              ) {
                let parsed = discountFilterMetaData?.getQmetadata;
                try {
                  while (typeof parsed === "string") parsed = JSON.parse(parsed);
                } catch (e) {
                  console.error("Failed to parse JSON:", e);
                }

                if (Array.isArray(parsed[0])) parsed = parsed[0];
                const itemCode = parsed[0];

                let getProductData = null;

                getProductData = await prisma1.product.findFirst({
                  where: {
                    variations: {
                      some: {
                        itemCode: itemCode,
                      },
                    },
                  },
                  select: {
                    id: true,
                    label: true,
                  },
                });
                if (!getProductData) {
                  getProductData = await prisma1.product.findFirst({
                    where: { itemCode },
                    select: { id: true, label: true },
                  });
                }

                if (getProductData) {
                  getProduct.push({
                    id: getProductData.id,
                    label: getProductData.label,
                  });
                }
              }
            }
          }

          if (
            filter?.discountFiltertype &&
            filter?.discountFiltertype?.name == "category"
          ) {
            if (
              discountFilterMetaData &&
              discountFilterMetaData?.metadata &&
              discountFilterMetaData?.metadata?.length
            ) {
              for (let cat_id of JSON.parse(discountFilterMetaData?.metadata)) {
                let checkCat = await prisma.productCategory.count({
                  where: {
                    id: +cat_id,
                  },
                });

                if (checkCat) {
                  const prisma1 = prisma.$extends({
                    result: {
                      productCategory: {
                        label: {
                          needs: { id: true, name: true },
                          compute(pro) {
                            let label = `#${pro.id} ${pro.name}`;
                            return label;
                          },
                        },
                      },
                    },
                  });

                  let catData = await prisma1.productCategory.findUnique({
                    where: {
                      id: +cat_id,
                    },
                    select: {
                      id: true,
                      label: true,
                    },
                  });

                  preFilter.push({
                    id: catData?.id,
                    label: catData?.label,
                  });
                }
              }
            }
          }

          if (
            filter?.discountFiltertype &&
            filter?.discountFiltertype?.name == "brand"
          ) {
            if (
              discountFilterMetaData &&
              discountFilterMetaData?.metadata &&
              discountFilterMetaData?.metadata?.length
            ) {
              for (let brandId of JSON.parse(
                discountFilterMetaData?.metadata
              )) {
                let checkCat = await prisma.productAttributeTerm.count({
                  where: {
                    id: +brandId,
                  },
                });

                if (checkCat) {
                  const prisma1 = prisma.$extends({
                    result: {
                      productAttributeTerm: {
                        label: {
                          needs: { id: true, name: true },
                          compute(pro) {
                            let label = `#${pro.id} ${pro.name}`;
                            return label;
                          },
                        },
                      },
                    },
                  });

                  let catData = await prisma1.productAttributeTerm.findUnique({
                    where: {
                      id: +brandId,
                    },
                    select: {
                      id: true,
                      label: true,
                    },
                  });

                  preFilter.push({
                    id: catData?.id,
                    label: catData?.label,
                  });
                }
              }
            }
          }

          // if (
          //   filter?.discountFiltertype &&
          //   filter?.discountFiltertype?.name == "variations"
          // ) {
          //   if (
          //     discountFilterMetaData &&
          //     discountFilterMetaData?.metadata &&
          //     discountFilterMetaData?.metadata?.length
          //   ) {
          //     const prisma1 = prisma.$extends({
          //       result: {
          //         product: {
          //           label: {
          //             needs: {
          //               id: true,
          //               name: true,
          //               itemCode: true,
          //               variations: {
          //                 select: {
          //                   itemCode: true,
          //                 },
          //               },
          //             } as any,
          //             compute(pro: {
          //               id: bigint;
          //               name: string;
          //               itemCode?: string | null;
          //               variations?: { itemCode?: string | null }[];
          //             }) {
          //               const code =
          //                 pro.variations?.[0]?.itemCode ||
          //                 pro.itemCode ||
          //                 '';

          //               return `#${code} ${pro.name}`;
          //             },
          //           },
          //         },
          //       },
          //     });


          //     const variationIds = JSON.parse(discountFilterMetaData?.metadata).map((id: string) => BigInt(id));

          //     console.log("variationIds:", variationIds);

          //     let variationDataList = await prisma1.product.findMany({
          //       where: {
          //         variations: {
          //           some: {
          //             id: {
          //               in: variationIds,
          //             },
          //           },
          //         },
          //       },
          //       select: {
          //         id: true,
          //         label: true,
          //         variations: {
          //           select: {
          //             id: true,
          //           },
          //         },
          //       },
          //     });
          //     console.log("variationDataList++++++:", variationDataList);

          //     for (const variationId of variationIds) {
          //       const matchedProduct = variationDataList.find(p =>
          //         p.variations.some(v => v.id === variationId)
          //       );
          //       console.log("matchedProduct:", matchedProduct);

          //       if (matchedProduct) {
          //         preFilter.push({
          //           id: matchedProduct.id,
          //           label: matchedProduct.label,
          //         });
          //       }
          //     }

          //     if (
          //       discountData?.discountTypeId == 2 &&
          //       discountFiltertypeId == 4 &&
          //       discountFilterMetaData?.getQmetadata
          //     ) {
          //       let parsed = discountFilterMetaData?.getQmetadata;
          //       try {
          //         while (typeof parsed === "string") parsed = JSON.parse(parsed);
          //       } catch (e) {
          //         console.error("Failed to parse JSON:", e);
          //       }

          //       if (Array.isArray(parsed[0])) parsed = parsed[0];
          //       const itemCode = parsed[0];

          //       let getProductData = null;

          //       getProductData = await prisma1.product.findFirst({
          //         where: {
          //           variations: {
          //             some: {
          //               itemCode: itemCode,
          //             },
          //           },
          //         },
          //         select: {
          //           id: true,
          //           label: true,
          //         },
          //       });
          //       if (!getProductData) {
          //         getProductData = await prisma1.product.findFirst({
          //           where: {
          //             itemCode: itemCode,
          //           },
          //           select: {
          //             id: true,
          //             label: true,
          //           },
          //         });
          //       }

          //       if (getProductData) {
          //         getProduct.push({
          //           id: getProductData.id,
          //           label: getProductData.label,
          //         });
          //       }
          //     }
          //   }
          // }
          if (
            filter?.discountFiltertype &&
            filter?.discountFiltertype?.name === "variations"
          ) {
            if (
              discountFilterMetaData &&
              discountFilterMetaData?.metadata &&
              discountFilterMetaData?.metadata?.length
            ) {
              // 🔹 Parse variation IDs
              const variationIds = JSON.parse(discountFilterMetaData?.metadata).map(
                (id: string) => BigInt(id)
              );

              console.log("variationIds:", variationIds);

              // 🔹 Fetch variations with product + attribute term names
              const variationDataList = await prisma.productVariation.findMany({
                where: {
                  id: { in: variationIds },
                },
                select: {
                  id: true,
                  itemCode: true,
                  product: {
                    select: {
                      name: true,
                    },
                  },
                  productVariationTerms: {
                    select: {
                      term: {
                        select: { name: true },
                      },
                    },
                  },
                },
              });

              console.log("variationDataList++++++:", variationDataList);

              // 🔹 Format like searchProductsService output
              for (const variation of variationDataList) {
                const attrTerm = variation.productVariationTerms?.[0]?.term?.name ?? "";
                const label = `#${variation.itemCode ?? "null"} ${variation.product?.name ?? ""
                  }${attrTerm ? ` - ${attrTerm}` : ""}`;

                preFilter.push({
                  id: variation.id.toString(),
                  label,
                });
              }

              if (
                discountData?.discountTypeId == 2 &&
                discountFiltertypeId == 4 &&
                discountFilterMetaData?.getQmetadata
              ) {
                let parsed = discountFilterMetaData?.getQmetadata;
                try {
                  while (typeof parsed === "string") parsed = JSON.parse(parsed);
                } catch (e) {
                  console.error("Failed to parse JSON:", e);
                }

                if (Array.isArray(parsed[0])) parsed = parsed[0];
                const itemCode = parsed[0];
                console.log("itemCode----------", itemCode);

                let getProductData = await prisma.productVariation.findFirst({
                  where: {
                    itemCode,
                  },
                  select: {
                    id: true,
                    itemCode: true,
                    product: {
                      select: {
                        name: true,
                      },
                    },
                    productVariationTerms: {
                      select: {
                        term: {
                          select: { name: true },
                        },
                      },
                    },
                  },
                });

                if (!getProductData) {
                  const product = await prisma.product.findFirst({
                    where: { itemCode },
                    select: { id: true, name: true, itemCode: true },
                  });
                  if (product) {
                    getProductData = {
                      id: product.id,
                      itemCode: product.itemCode,
                      product: { name: product.name },
                      productVariationTerms: [],
                    } as any;
                  }
                }
                console.log("getProductData----------", getProductData);

                if (getProductData) {
                  const attrTerm =
                    getProductData.productVariationTerms?.[0]?.term?.name ?? "";
                  const label = `#${getProductData.itemCode ?? "null"} ${getProductData.product?.name ?? ""
                    }${attrTerm ? ` - ${attrTerm}` : ""}`;

                  getProduct.push({
                    id: getProductData.id.toString(),
                    label,
                  });
                }
              }
            }
          }

          filter.DiscountFilterMetaData.preFilter = preFilter;
          filter.DiscountFilterMetaData.getProduct = getProduct;

          // console.log('DiscountFilterMetaData: ', DiscountFilterMetaData?.metadata)
        }
      }

      return service_success(get);
    } catch (error) {
      return service_error(error);
    }
  } else {
    return service_error("Id Is Required");
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function GDTService(): Promise<serviceResponse> {
  try {
    const prisma1 = prisma.$extends({
      result: {
        discountType: {
          name: {
            needs: { lable: true },
            compute(data) {
              return data.lable;
            },
          },
          value: {
            needs: { id: true },
            compute(data) {
              return data.id;
            },
          },
        },
      },
    });
    const get = await prisma1.discountType.findMany({
      select: {
        value: true,
        name: true,
      },
    });
    return service_success(get);
  } catch (error) {
    return service_error(error);
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function GDFTService(): Promise<serviceResponse> {
  try {
    const prisma1 = prisma.$extends({
      result: {
        discountFiltertype: {
          name: {
            needs: { lable: true },
            compute(data) {
              return data.lable;
            },
          },
          value: {
            needs: { id: true },
            compute(data) {
              return data.id;
            },
          },
        },
      },
    });
    const get = await prisma1.discountFiltertype.findMany({
      select: {
        value: true,
        name: true,
      },
    });
    return service_success(get);
  } catch (error) {
    return service_error(error);
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function DDFService(id: any): Promise<serviceResponse> {
  try {
    if (id) {
      const _deleteChild = await prisma.discountFilter.update({
        where: {
          id,
        },
        data: {
          DiscountFilterMetaData: {
            delete: {
              discountFilterID: id,
            },
          },
        },
      });
      const _delete = await prisma.discountFilter.delete({
        where: {
          id,
        },
      });

      // await fetchDiscountData();
      return service_success({ _delete });
    } else {
      return service_error("Deleted Id Is Undefined");
    }
  } catch (error) {
    return service_error(error);
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function DDRService(id: any): Promise<serviceResponse> {
  try {
    if (id) {
      const _delete = await prisma.discountRange.delete({
        where: {
          id,
        },
      });

      // await fetchDiscountData();
      return service_success({ _delete });
    } else {
      return service_error("Deleted Id Is Undefined");
    }
  } catch (error) {
    return service_error(error);
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function DDService(ids: any[]): Promise<serviceResponse> {
  try {
    if (ids?.length) {
      let count = 0;
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];

        const prisma1 = prisma.$extends({
          result: {
            discountFilterMetaData: {
              metadata: {
                needs: { metadata: true },
                compute(info) {
                  return JSON.parse(info.metadata);
                },
              },
            },
          },
        });

        const getDiscount = await prisma1.discount.findFirst({
          where: {
            id,
          },
          include: {
            DiscountFilter: {
              include: {
                discountFiltertype: true,
                DiscountFilterMetaData: true,
              },
            },
            DiscountRange: true,
            DiscountRuleLimit: true,
            DiscountItemQuantity: true,
          },
        });
        // Delete filter with meta data
        if (
          getDiscount &&
          getDiscount?.DiscountFilter &&
          getDiscount.DiscountFilter.length
        ) {
          for (let df = 0; df < getDiscount.DiscountFilter.length; df++) {
            const df_data = getDiscount.DiscountFilter[df];

            // // delete product by id
            // let filterType = df_data?.condition === "INLIST" ? true : false;
            // if (filterType) {
            //     if (df_data?.DiscountFilterMetaData && df_data?.DiscountFilterMetaData?.metadata) {
            //         for (let productId of df_data?.DiscountFilterMetaData?.metadata) {
            //             let checkProduct = await prisma.product.count({
            //                 where: {
            //                     id: productId
            //                 }
            //             });

            //             if (checkProduct) {
            //                 await prisma.product.update({
            //                     where: {
            //                         id: productId
            //                     },
            //                     data: {
            //                         discount_amount: 0
            //                     }
            //                 });

            //                 let getProductData = await prisma.product.findFirst({
            //                     where: {
            //                         id: productId
            //                     },
            //                     select: {
            //                         variations: true
            //                     }
            //                 });

            //                 if (getProductData?.variations && getProductData?.variations?.length) {
            //                     await prisma.productVariation.updateMany({
            //                         where: {
            //                             product_id: productId
            //                         },
            //                         data: {
            //                             discount_amount: 0
            //                         }
            //                     })
            //                 }

            //             }
            //         }
            //     }
            // }

            await prisma.discountFilter.update({
              where: {
                id: df_data["id"],
              },
              data: {
                DiscountFilterMetaData: {
                  delete: {
                    discountFilterID: df_data["id"],
                  },
                },
              },
            });
            await prisma.discountFilter.delete({
              where: {
                id: df_data["id"],
              },
            });
          }
        }

        // Delete range & rule limit
        let updateData: any = {};
        if (getDiscount?.DiscountRange.length) {
          updateData["DiscountRange"] = {
            deleteMany: {
              discountId: id,
            },
          };
        }
        if (getDiscount?.DiscountRuleLimit?.id) {
          updateData["DiscountRuleLimit"] = {
            delete: {
              discountId: id,
            },
          };
        }

        if (getDiscount?.DiscountItemQuantity) {
          // updateData['DiscountItemQuantity'] = {
          //     delete: {
          //         discount_id: id
          //     }
          // }
          await prisma.discountItemQuantity.deleteMany({
            where: {
              discount_id: id,
            },
          });
        }

        if (!isEmptyObject(updateData)) {
          await prisma.discount.update({
            where: {
              id,
            },
            data: updateData,
          });
        }

        // Delete discount data
        await prisma.discount.delete({
          where: {
            id,
          },
        });
        count++;
      }

      // await fetchDiscountData();
      return service_success({ deleted: count });
    } else {
      return service_error("Deleted Ids Is Undefined");
    }
  } catch (error) {
    return service_error(error);
  }
}

/**
 * Create Discount Filter Service Function
 * @param payload  Prisma.DiscountFilterCreateManyInput[]
 * @returns Promise<serviceResponse>
 */
async function USDService(payload: any): Promise<serviceResponse> {
  try {
    if (payload?.id) {
      await prisma.discount.update({
        where: {
          id: payload?.id,
        },
        data: {
          enable: payload?.enable,
        },
      });

      // await fetchDiscountData();      //
      return service_success(true);
    } else {
      return service_error("Discount Id Is Required For Update Status");
    }
  } catch (error) {
    return service_error(error);
  }
}

/**
 * Get Discount Data
 */
async function fetchDiscountData() {
  try {
    const prisma1 = prisma.$extends({
      result: {
        discountFilterMetaData: {
          metadata: {
            needs: { metadata: true },
            compute(info) {
              return JSON.parse(info.metadata);
            },
          },
        },
      },
    });

    let in_list_product_ids: any[] = [];
    let not_in_list_product_ids: any[] = [];
    let unique_in_list_product_ids: any[] = [];
    let unique_not_in_list_product_ids: any[] = [];
    let filteredInlistProductIds: any[] = [];

    let in_list_variation_product_ids: any[] = [];
    let not_in_list_variation_product_ids: any[] = [];
    let unique_in_list_variation_product_ids: any[] = [];
    let unique_not_in_list_variation_product_ids: any[] = [];
    let filteredInlistVariationProductIds: any[] = [];

    let discount_type = "";
    let discount_value = 0;

    //clear previous discount amount
    await prisma.product.updateMany({
      data: {
        discount_amount: 0,
      },
    });

    await prisma.productVariation.updateMany({
      data: {
        discount_amount: 0,
      },
    });

    let allDiscountData = await prisma1.discount.findMany({
      where: {
        enable: true,
      },
      select: {
        id: true,
        enable: true,
        discountType: {
          select: {
            id: true,
            lable: true,
          },
        },
        DiscountFilter: {
          select: {
            id: true,
            condition: true,
            discountFiltertype: {
              select: {
                id: true,
                lable: true,
              },
            },
            DiscountFilterMetaData: {
              select: {
                id: true,
                metadata: true,
              },
            },
          },
        },
        DiscountRange: {
          select: {
            id: true,
            type: true,
            value: true,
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

    if (allDiscountData && allDiscountData?.length) {
      for (let discountData of allDiscountData) {
        if (discountData && discountData?.id) {
          if (discountData?.discountType?.lable === "Bulk Discount") {
            if (
              discountData?.DiscountRange &&
              discountData?.DiscountRange?.length
            ) {
              let valid_from = discountData?.DiscountRuleLimit?.valid_from;
              let valid_to = discountData?.DiscountRuleLimit?.valid_to;

              discount_type = discountData?.DiscountRange[0].type;
              discount_value =
                discountData?.DiscountRange[0].value == null ||
                  discountData?.DiscountRange[0].value == undefined
                  ? 0
                  : +discountData?.DiscountRange[0].value;

              let isExpired = true;

              if (valid_from != null && valid_to != null) {
                var startDate = new Date(valid_from);
                var endDate = new Date(valid_to);
                let todayDate = new Date();

                if (todayDate >= startDate && todayDate <= endDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else if (valid_from != null && valid_to == null) {
                var startDate = new Date(valid_from);
                let todayDate = new Date();

                if (todayDate >= startDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else if (valid_from == null && valid_to != null) {
                var endDate = new Date(valid_to);
                let todayDate = new Date();

                if (todayDate <= endDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else {
                isExpired = false;
              }

              if (isExpired === false) {
                if (
                  discountData?.DiscountFilter &&
                  discountData?.DiscountFilter?.length
                ) {
                  for (let filter of discountData.DiscountFilter) {
                    if (filter?.condition === "INLIST") {
                      if (filter?.discountFiltertype?.lable === "products") {
                        in_list_product_ids = [
                          ...in_list_product_ids,
                          ...filter?.DiscountFilterMetaData?.metadata,
                        ];
                      }

                      if (filter?.discountFiltertype?.lable === "variations") {
                        in_list_variation_product_ids = [
                          ...in_list_variation_product_ids,
                          ...filter?.DiscountFilterMetaData?.metadata,
                        ];
                      }

                      if (filter?.discountFiltertype?.lable === "category") {
                        let categoryIds =
                          filter?.DiscountFilterMetaData?.metadata;

                        if (categoryIds && categoryIds?.length) {
                          for (let categoryId of categoryIds) {
                            let catDate =
                              await prisma.productCategory.findFirst({
                                where: {
                                  id: categoryId,
                                },
                                select: {
                                  products: {
                                    select: {
                                      id: true,
                                    },
                                  },
                                },
                              });

                            if (catDate) {
                              for (let product of catDate?.products)
                                in_list_product_ids.push(
                                  (product?.id).toString()
                                );
                            }
                          }
                        }
                      }
                      if (filter?.discountFiltertype?.lable === "brand") {
                        let brandIds = filter?.DiscountFilterMetaData?.metadata;
                        // console.log("brandIds++++", brandIds);

                        if (brandIds && brandIds?.length) {
                          for (let brandId of brandIds) {
                            let brandData =
                              await prisma.productToProductTerm.findMany({
                                where: {
                                  term_id: brandId,
                                },
                                select: {
                                  product: {
                                    select: {
                                      id: true,
                                    },
                                  },
                                },
                              });

                            if (brandData) {
                              for (let data of brandData) {
                                if (data.product?.id) {
                                  in_list_product_ids.push(
                                    data.product.id.toString()
                                  );
                                  // console.log("in_list_product_ids+++++>>", in_list_product_ids);
                                }
                              }
                            }
                          }
                        }
                      }
                    }

                    if (filter?.condition === "NOTINLIST") {
                      if (filter?.discountFiltertype?.lable === "products") {
                        not_in_list_product_ids = [
                          ...not_in_list_product_ids,
                          ...filter?.DiscountFilterMetaData?.metadata,
                        ];
                      }

                      // if (filter?.discountFiltertype?.lable === "variations") {
                      //     in_list_variation_product_ids = [...in_list_variation_product_ids, ...filter?.DiscountFilterMetaData?.metadata];
                      // }

                      if (filter?.discountFiltertype?.lable === "category") {
                        let categoryIds =
                          filter?.DiscountFilterMetaData?.metadata;

                        if (categoryIds && categoryIds?.length) {
                          for (let categoryId of categoryIds) {
                            let catDate =
                              await prisma.productCategory.findFirst({
                                where: {
                                  id: categoryId,
                                },
                                select: {
                                  products: {
                                    select: {
                                      id: true,
                                    },
                                  },
                                },
                              });

                            if (catDate) {
                              for (let product of catDate?.products)
                                not_in_list_product_ids.push(
                                  (product?.id).toString()
                                );
                            }
                          }
                        }
                      }
                      if (filter?.discountFiltertype?.lable === "brand") {
                        let brandIds = filter?.DiscountFilterMetaData?.metadata;
                        // console.log("brandIds++++", brandIds);

                        if (brandIds && brandIds?.length) {
                          for (let brandId of brandIds) {
                            let brandData =
                              await prisma.productToProductTerm.findMany({
                                where: {
                                  term_id: brandId,
                                },
                                select: {
                                  product: {
                                    select: {
                                      id: true,
                                    },
                                  },
                                },
                              });

                            if (brandData) {
                              for (let data of brandData) {
                                if (data.product?.id) {
                                  in_list_product_ids.push(
                                    data.product.id.toString()
                                  );
                                  // console.log("in_list_product_ids+++++>>", in_list_product_ids);
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }

                let inlistProducts = in_list_product_ids.map(
                  (numStr) => +numStr
                );
                unique_in_list_product_ids = [...new Set(inlistProducts)];

                let inlistVariationProducts = in_list_variation_product_ids.map(
                  (numStr) => +numStr
                );
                unique_in_list_variation_product_ids = [
                  ...new Set(inlistVariationProducts),
                ];

                let outlistProducts = not_in_list_product_ids.map(
                  (numStr) => +numStr
                );
                unique_not_in_list_product_ids = [...new Set(outlistProducts)];

                let outlistVariationProducts =
                  not_in_list_variation_product_ids.map((numStr) => +numStr);
                unique_not_in_list_variation_product_ids = [
                  ...new Set(outlistVariationProducts),
                ];

                filteredInlistProductIds = unique_in_list_product_ids.filter(
                  (num) => !unique_not_in_list_product_ids.includes(num)
                );

                filteredInlistVariationProductIds =
                  unique_in_list_variation_product_ids.filter(
                    (num) =>
                      !unique_not_in_list_variation_product_ids.includes(num)
                  );
                // console.log('filteredArr', filteredInlistVariationProductIds);

                for (let productId of filteredInlistProductIds) {
                  let productData = await prisma.product.findFirst({
                    where: {
                      id: productId,
                    },
                    select: {
                      id: true,
                      regular_price: true,
                      sale_price: true,
                      type: {
                        select: {
                          title: true,
                        },
                      },
                      variations: {
                        select: {
                          id: true,
                          regular_price: true,
                          sale_price: true,
                        },
                      },
                    },
                  });

                  if (productData && productData?.id) {
                    let isVariation =
                      productData?.variations.length > 0 &&
                        productData?.type?.title == "Variable Product"
                        ? true
                        : false;

                    if (isVariation) {
                      for (let variation of productData?.variations) {
                        let regular_price =
                          variation?.regular_price == null ||
                            variation?.regular_price == undefined
                            ? 0
                            : +variation?.regular_price;
                        let sale_price =
                          variation?.sale_price == null ||
                            variation?.sale_price == undefined ||
                            variation?.sale_price == ""
                            ? 0
                            : +variation?.sale_price;

                        if (discount_type === "parsentage") {
                          let discountAmount =
                            (regular_price * discount_value) / 100;
                          let afterDiscountPrice =
                            regular_price - discountAmount;

                          if (afterDiscountPrice < 0) {
                            afterDiscountPrice = 0;
                          }

                          // if (sale_price < afterDiscountPrice) {
                          //     sale_price = afterDiscountPrice;
                          // }

                          let updateProduct =
                            await prisma.productVariation.update({
                              where: {
                                id: variation?.id,
                              },
                              data: {
                                discount_amount: afterDiscountPrice,
                                discount_id: discountData?.id,
                              },
                            });
                        }

                        if (discount_type === "fixed") {
                          let afterDiscountPrice =
                            regular_price - discount_value;

                          if (afterDiscountPrice < 0) {
                            afterDiscountPrice = 0;
                          }

                          // if (sale_price < afterDiscountPrice) {
                          //     sale_price = afterDiscountPrice;
                          // }

                          let updateProduct =
                            await prisma.productVariation.update({
                              where: {
                                id: variation?.id,
                              },
                              data: {
                                discount_amount: afterDiscountPrice,
                                discount_id: discountData?.id,
                              },
                            });
                        }
                      }
                    } else {
                      let regular_price =
                        productData?.regular_price == null ||
                          productData?.regular_price == undefined
                          ? 0
                          : +productData?.regular_price;
                      let sale_price =
                        productData?.sale_price == null ||
                          productData?.sale_price == undefined ||
                          productData?.sale_price == ""
                          ? 0
                          : +productData?.sale_price;

                      if (discount_type === "parsentage") {
                        let discountAmount =
                          (regular_price * discount_value) / 100;
                        let afterDiscountPrice = regular_price - discountAmount;

                        if (afterDiscountPrice < 0) {
                          afterDiscountPrice = 0;
                        }

                        // if (sale_price < afterDiscountPrice) {
                        //     sale_price = afterDiscountPrice;
                        // }

                        let updateProduct = await prisma.product.update({
                          where: {
                            id: productId,
                          },
                          data: {
                            discount_amount: afterDiscountPrice,
                            discount_id: discountData?.id,
                          },
                        });
                      }

                      if (discount_type === "fixed") {
                        let afterDiscountPrice = regular_price - discount_value;

                        if (afterDiscountPrice < 0) {
                          afterDiscountPrice = 0;
                        }

                        // if (sale_price < afterDiscountPrice) {
                        //     sale_price = afterDiscountPrice;
                        // }

                        let updateProduct = await prisma.product.update({
                          where: {
                            id: productId,
                          },
                          data: {
                            discount_amount: afterDiscountPrice,
                            discount_id: discountData?.id,
                          },
                        });
                      }
                    }
                  }

                  checkDiscountByProductId(productId, discountData?.id);
                }

                for (let variationId of filteredInlistVariationProductIds) {
                  let variationData = await prisma.productVariation.findFirst({
                    where: {
                      id: variationId,
                    },
                    select: {
                      id: true,
                      regular_price: true,
                      sale_price: true,
                      type: {
                        select: {
                          title: true,
                        },
                      },
                    },
                  });
                  if (variationData && variationData?.id) {
                    let regular_price =
                      variationData?.regular_price == null ||
                        variationData?.regular_price == undefined
                        ? 0
                        : +variationData?.regular_price;
                    let sale_price =
                      variationData?.sale_price == null ||
                        variationData?.sale_price == undefined ||
                        variationData?.sale_price == ""
                        ? 0
                        : +variationData?.sale_price;

                    if (discount_type === "parsentage") {
                      let discountAmount =
                        (regular_price * discount_value) / 100;
                      let afterDiscountPrice = regular_price - discountAmount;

                      if (afterDiscountPrice < 0) {
                        afterDiscountPrice = 0;
                      }

                      let updateVariation =
                        await prisma.productVariation.update({
                          where: {
                            id: variationData?.id,
                          },
                          data: {
                            discount_amount: afterDiscountPrice,
                            discount_id: discountData?.id,
                          },
                        });
                    }

                    if (discount_type === "fixed") {
                      let afterDiscountPrice = regular_price - discount_value;

                      if (afterDiscountPrice < 0) {
                        afterDiscountPrice = 0;
                      }

                      let updateVariation =
                        await prisma.productVariation.update({
                          where: {
                            id: variationData?.id,
                          },
                          data: {
                            discount_amount: afterDiscountPrice,
                            discount_id: discountData?.id,
                          },
                        });
                    }
                    checkDiscountByVariationProductId(
                      variationData?.id,
                      discountData?.id
                    );
                  }
                }
              }
            }
          }

          // let listType = discountData?.DiscountFilter
        }
      }
    }

    // return service_success({
    //     in_list_product_ids: unique_in_list_product_ids,
    //     not_in_list_product_ids: unique_not_in_list_product_ids,
    //     discount_type,
    //     discount_value
    // });

    return service_success("");
  } catch (error: any) {
    return service_error(error);
  }
}

// check other discounts with product id
async function checkDiscountByProductId(
  currentProductId: any,
  currentDiscountId: any
) {
  try {
    const prisma1 = prisma.$extends({
      result: {
        discountFilterMetaData: {
          metadata: {
            needs: { metadata: true },
            compute(info) {
              return JSON.parse(info.metadata);
            },
          },
        },
      },
    });

    let in_list_product_ids: any[] = [];
    let not_in_list_product_ids: any[] = [];
    let unique_in_list_product_ids: any[] = [];
    let unique_not_in_list_product_ids: any[] = [];
    let filteredInlistProductIds: any[] = [];

    let discount_type = "";
    let discount_value = 0;

    let allDiscountData = await prisma1.discount.findMany({
      where: {
        enable: true,
      },
      select: {
        id: true,
        enable: true,
        discountType: {
          select: {
            id: true,
            lable: true,
          },
        },
        DiscountFilter: {
          select: {
            id: true,
            condition: true,
            discountFiltertype: {
              select: {
                id: true,
                lable: true,
              },
            },
            DiscountFilterMetaData: {
              select: {
                id: true,
                metadata: true,
              },
            },
          },
        },
        DiscountRange: {
          select: {
            id: true,
            type: true,
            value: true,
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

    if (allDiscountData && allDiscountData?.length) {
      for (let discountData of allDiscountData) {
        if (
          discountData &&
          discountData?.id &&
          currentDiscountId != discountData?.id
        ) {
          if (discountData?.discountType?.lable === "Bulk Discount") {
            if (
              discountData?.DiscountRange &&
              discountData?.DiscountRange?.length
            ) {
              let valid_from = discountData?.DiscountRuleLimit?.valid_from;
              let valid_to = discountData?.DiscountRuleLimit?.valid_to;

              discount_type = discountData?.DiscountRange[0].type;
              discount_value =
                discountData?.DiscountRange[0].value == null ||
                  discountData?.DiscountRange[0].value == undefined
                  ? 0
                  : +discountData?.DiscountRange[0].value;

              let isExpired = true;

              if (valid_from != null && valid_to != null) {
                var startDate = new Date(valid_from);
                var endDate = new Date(valid_to);
                let todayDate = new Date();

                if (todayDate >= startDate && todayDate <= endDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else if (valid_from != null && valid_to == null) {
                var startDate = new Date(valid_from);
                let todayDate = new Date();

                if (todayDate >= startDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else if (valid_from == null && valid_to != null) {
                var endDate = new Date(valid_to);
                let todayDate = new Date();

                if (todayDate <= endDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else {
                isExpired = false;
              }

              if (isExpired === false) {
                if (
                  discountData?.DiscountFilter &&
                  discountData?.DiscountFilter?.length
                ) {
                  for (let filter of discountData.DiscountFilter) {
                    // if (filter?.condition === "INLIST") {
                    if (filter?.discountFiltertype?.lable === "products") {
                      in_list_product_ids = [
                        ...in_list_product_ids,
                        ...filter?.DiscountFilterMetaData?.metadata,
                      ];
                    }
                    // console.log("in_list_product_ids+++", in_list_product_ids);

                    if (filter?.discountFiltertype?.lable === "category") {
                      let categoryIds =
                        filter?.DiscountFilterMetaData?.metadata;

                      if (categoryIds && categoryIds?.length) {
                        for (let categoryId of categoryIds) {
                          let catDate = await prisma.productCategory.findFirst({
                            where: {
                              id: categoryId,
                            },
                            select: {
                              products: {
                                select: {
                                  id: true,
                                },
                              },
                            },
                          });

                          if (catDate) {
                            for (let product of catDate?.products)
                              in_list_product_ids.push(
                                (product?.id).toString()
                              );
                          }
                        }
                      }
                    }
                    if (filter?.discountFiltertype?.lable === "brand") {
                      let brandIds = filter?.DiscountFilterMetaData?.metadata;
                      // console.log("brandIds++++", brandIds);

                      if (brandIds && brandIds?.length) {
                        for (let brandId of brandIds) {
                          let brandData =
                            await prisma.productToProductTerm.findMany({
                              where: {
                                term_id: brandId,
                              },
                              select: {
                                product: {
                                  select: {
                                    id: true,
                                  },
                                },
                              },
                            });

                          if (brandData) {
                            for (let data of brandData) {
                              if (data.product?.id) {
                                in_list_product_ids.push(
                                  data.product.id.toString()
                                );
                                // console.log("in_list_product_ids+++++>>", in_list_product_ids);
                              }
                            }
                          }
                        }
                      }
                    }
                    // }

                    // if (filter?.condition === "NOTINLIST") {
                    if (filter?.discountFiltertype?.lable === "products") {
                      not_in_list_product_ids = [
                        ...not_in_list_product_ids,
                        ...filter?.DiscountFilterMetaData?.metadata,
                      ];
                    }

                    if (filter?.discountFiltertype?.lable === "category") {
                      let categoryIds =
                        filter?.DiscountFilterMetaData?.metadata;

                      if (categoryIds && categoryIds?.length) {
                        for (let categoryId of categoryIds) {
                          let catDate = await prisma.productCategory.findFirst({
                            where: {
                              id: categoryId,
                            },
                            select: {
                              products: {
                                select: {
                                  id: true,
                                },
                              },
                            },
                          });

                          if (catDate) {
                            for (let product of catDate?.products)
                              not_in_list_product_ids.push(
                                (product?.id).toString()
                              );
                          }
                        }
                      }
                    }

                    if (filter?.discountFiltertype?.lable === "brand") {
                      let brandIds = filter?.DiscountFilterMetaData?.metadata;
                      // console.log("brandIds++++", brandIds);

                      if (brandIds && brandIds?.length) {
                        for (let brandId of brandIds) {
                          let brandData =
                            await prisma.productToProductTerm.findMany({
                              where: {
                                term_id: brandId,
                              },
                              select: {
                                product: {
                                  select: {
                                    id: true,
                                  },
                                },
                              },
                            });

                          if (brandData) {
                            for (let data of brandData) {
                              if (data.product?.id) {
                                in_list_product_ids.push(
                                  data.product.id.toString()
                                );
                                // console.log("in_list_product_ids+++++>>", in_list_product_ids);
                              }
                            }
                          }
                        }
                      }
                    }
                    // }
                  }
                }

                let inlist = in_list_product_ids.map((numStr) => +numStr);
                unique_in_list_product_ids = [...new Set(inlist)];

                // let outlist = not_in_list_product_ids.map(numStr => +numStr);
                // unique_not_in_list_product_ids = [...new Set(outlist)];

                // filteredInlistProductIds = unique_in_list_product_ids.filter(num => !unique_not_in_list_product_ids.includes(num));
                // console.log('filteredArr', filteredInlistProductIds);

                for (let productId of unique_in_list_product_ids) {
                  if (productId == currentProductId) {
                    let productData = await prisma.product.findFirst({
                      where: {
                        id: productId,
                      },
                      select: {
                        id: true,
                        regular_price: true,
                        sale_price: true,
                        type: {
                          select: {
                            title: true,
                          },
                        },
                        variations: {
                          select: {
                            id: true,
                            regular_price: true,
                            sale_price: true,
                          },
                        },
                      },
                    });

                    if (productData && productData?.id) {
                      let isVariation =
                        productData?.variations.length > 0 &&
                          productData?.type?.title == "Variable Product"
                          ? true
                          : false;

                      if (isVariation) {
                        for (let variation of productData?.variations) {
                          let regular_price =
                            variation?.regular_price == null ||
                              variation?.regular_price == undefined
                              ? 0
                              : +variation?.regular_price;
                          let sale_price =
                            variation?.sale_price == null ||
                              variation?.sale_price == undefined ||
                              variation?.sale_price == ""
                              ? 0
                              : +variation?.sale_price;

                          if (discount_type === "parsentage") {
                            let discountAmount =
                              (regular_price * discount_value) / 100;
                            let afterDiscountPrice =
                              regular_price - discountAmount;

                            if (afterDiscountPrice < 0) {
                              afterDiscountPrice = 0;
                            }

                            // if (sale_price < afterDiscountPrice) {
                            //     sale_price = afterDiscountPrice;
                            // }
                            let currentDiscountData =
                              await prisma.productVariation.findFirst({
                                where: {
                                  id: variation?.id,
                                },
                                select: {
                                  discount_amount: true,
                                },
                              });

                            if (
                              currentDiscountData &&
                              currentDiscountData?.discount_amount
                            ) {
                              if (
                                Number(currentDiscountData?.discount_amount) <
                                afterDiscountPrice
                              ) {
                                afterDiscountPrice = Number(
                                  currentDiscountData?.discount_amount
                                );
                              }
                            }

                            let updateProduct =
                              await prisma.productVariation.update({
                                where: {
                                  id: variation?.id,
                                },
                                data: {
                                  discount_amount: afterDiscountPrice,
                                  discount_id: currentDiscountId,
                                },
                              });
                          }

                          if (discount_type === "fixed") {
                            let afterDiscountPrice =
                              regular_price - discount_value;

                            if (afterDiscountPrice < 0) {
                              afterDiscountPrice = 0;
                            }

                            // if (sale_price < afterDiscountPrice) {
                            //     sale_price = afterDiscountPrice;
                            // }

                            let updateProduct =
                              await prisma.productVariation.update({
                                where: {
                                  id: variation?.id,
                                },
                                data: {
                                  discount_amount: afterDiscountPrice,
                                  discount_id: currentDiscountId,
                                },
                              });
                          }
                        }
                      } else {
                        let regular_price =
                          productData?.regular_price == null ||
                            productData?.regular_price == undefined
                            ? 0
                            : +productData?.regular_price;
                        let sale_price =
                          productData?.sale_price == null ||
                            productData?.sale_price == undefined ||
                            productData?.sale_price == ""
                            ? 0
                            : +productData?.sale_price;

                        if (discount_type === "parsentage") {
                          let discountAmount =
                            (regular_price * discount_value) / 100;
                          let afterDiscountPrice =
                            regular_price - discountAmount;

                          if (afterDiscountPrice < 0) {
                            afterDiscountPrice = 0;
                          }

                          // if (sale_price < afterDiscountPrice) {
                          //     sale_price = afterDiscountPrice;
                          // }

                          let updateProduct = await prisma.product.update({
                            where: {
                              id: productId,
                            },
                            data: {
                              discount_amount: afterDiscountPrice,
                              discount_id: currentDiscountId,
                            },
                          });
                        }

                        if (discount_type === "fixed") {
                          let afterDiscountPrice =
                            regular_price - discount_value;

                          if (afterDiscountPrice < 0) {
                            afterDiscountPrice = 0;
                          }

                          // if (sale_price < afterDiscountPrice) {
                          //     sale_price = afterDiscountPrice;
                          // }

                          let updateProduct = await prisma.product.update({
                            where: {
                              id: productId,
                            },
                            data: {
                              discount_amount: afterDiscountPrice,
                              discount_id: currentDiscountId,
                            },
                          });
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    // return service_success({
    //     in_list_product_ids: unique_in_list_product_ids,
    //     not_in_list_product_ids: unique_not_in_list_product_ids,
    //     discount_type,
    //     discount_value
    // });

    return service_success("");
  } catch (error: any) {
    return service_error(error);
  }
}

async function checkDiscountByVariationProductId(
  currentVariationId: any,
  currentDiscountId: any
) {
  try {
    const prisma1 = prisma.$extends({
      result: {
        discountFilterMetaData: {
          metadata: {
            needs: { metadata: true },
            compute(info) {
              return JSON.parse(info.metadata);
            },
          },
        },
      },
    });

    let in_list_product_ids: any[] = [];
    let not_in_list_product_ids: any[] = [];
    let unique_in_list_product_ids: any[] = [];
    let unique_not_in_list_product_ids: any[] = [];
    let filteredInlistProductIds: any[] = [];

    let in_list_variation_product_ids: any[] = [];
    let not_in_list_variation_product_ids: any[] = [];
    let unique_in_list_variation_product_ids: any[] = [];
    let unique_not_in_list_variation_product_ids: any[] = [];
    let filteredInlistVariationProductIds: any[] = [];

    let discount_type = "";
    let discount_value = 0;

    let allDiscountData = await prisma1.discount.findMany({
      where: {
        enable: true,
      },
      select: {
        id: true,
        enable: true,
        discountType: {
          select: {
            id: true,
            lable: true,
          },
        },
        DiscountFilter: {
          select: {
            id: true,
            condition: true,
            discountFiltertype: {
              select: {
                id: true,
                lable: true,
              },
            },
            DiscountFilterMetaData: {
              select: {
                id: true,
                metadata: true,
              },
            },
          },
        },
        DiscountRange: {
          select: {
            id: true,
            type: true,
            value: true,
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

    if (allDiscountData && allDiscountData?.length) {
      for (let discountData of allDiscountData) {
        if (
          discountData &&
          discountData?.id &&
          currentDiscountId != discountData?.id
        ) {
          if (discountData?.discountType?.lable === "Bulk Discount") {
            if (
              discountData?.DiscountRange &&
              discountData?.DiscountRange?.length
            ) {
              let valid_from = discountData?.DiscountRuleLimit?.valid_from;
              let valid_to = discountData?.DiscountRuleLimit?.valid_to;

              discount_type = discountData?.DiscountRange[0].type;
              discount_value =
                discountData?.DiscountRange[0].value == null ||
                  discountData?.DiscountRange[0].value == undefined
                  ? 0
                  : +discountData?.DiscountRange[0].value;

              let isExpired = true;

              if (valid_from != null && valid_to != null) {
                var startDate = new Date(valid_from);
                var endDate = new Date(valid_to);
                let todayDate = new Date();

                if (todayDate >= startDate && todayDate <= endDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else if (valid_from != null && valid_to == null) {
                var startDate = new Date(valid_from);
                let todayDate = new Date();

                if (todayDate >= startDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else if (valid_from == null && valid_to != null) {
                var endDate = new Date(valid_to);
                let todayDate = new Date();

                if (todayDate <= endDate) {
                  isExpired = false;
                } else {
                  isExpired = true;
                }
              } else {
                isExpired = false;
              }

              if (isExpired === false) {
                if (
                  discountData?.DiscountFilter &&
                  discountData?.DiscountFilter?.length
                ) {
                  for (let filter of discountData.DiscountFilter) {
                    if (filter?.condition === "INLIST") {
                      if (filter?.discountFiltertype?.lable === "products") {
                        in_list_product_ids = [
                          ...in_list_product_ids,
                          ...filter?.DiscountFilterMetaData?.metadata,
                        ];
                      }
                      if (filter?.discountFiltertype?.lable === "variations") {
                        in_list_variation_product_ids = [
                          ...in_list_variation_product_ids,
                          ...filter?.DiscountFilterMetaData?.metadata,
                        ];
                      }

                      if (filter?.discountFiltertype?.lable === "category") {
                        let categoryIds =
                          filter?.DiscountFilterMetaData?.metadata;

                        if (categoryIds && categoryIds?.length) {
                          for (let categoryId of categoryIds) {
                            let catDate =
                              await prisma.productCategory.findFirst({
                                where: {
                                  id: categoryId,
                                },
                                select: {
                                  products: {
                                    select: {
                                      id: true,
                                    },
                                  },
                                },
                              });

                            if (catDate) {
                              for (let product of catDate?.products)
                                in_list_product_ids.push(
                                  (product?.id).toString()
                                );
                            }
                          }
                        }
                      }
                    }

                    if (filter?.condition === "NOTINLIST") {
                      if (filter?.discountFiltertype?.lable === "products") {
                        not_in_list_product_ids = [
                          ...not_in_list_product_ids,
                          ...filter?.DiscountFilterMetaData?.metadata,
                        ];
                      }

                      if (filter?.discountFiltertype?.lable === "variations") {
                        in_list_variation_product_ids = [
                          ...in_list_variation_product_ids,
                          ...filter?.DiscountFilterMetaData?.metadata,
                        ];
                      }

                      if (filter?.discountFiltertype?.lable === "category") {
                        let categoryIds =
                          filter?.DiscountFilterMetaData?.metadata;

                        if (categoryIds && categoryIds?.length) {
                          for (let categoryId of categoryIds) {
                            let catDate =
                              await prisma.productCategory.findFirst({
                                where: {
                                  id: categoryId,
                                },
                                select: {
                                  products: {
                                    select: {
                                      id: true,
                                    },
                                  },
                                },
                              });

                            if (catDate) {
                              for (let product of catDate?.products)
                                not_in_list_product_ids.push(
                                  (product?.id).toString()
                                );
                            }
                          }
                        }
                      }
                      if (filter?.discountFiltertype?.lable === "brand") {
                        let brandIds = filter?.DiscountFilterMetaData?.metadata;
                        // console.log("brandIds++++", brandIds);

                        if (brandIds && brandIds?.length) {
                          for (let brandId of brandIds) {
                            let brandData =
                              await prisma.productToProductTerm.findMany({
                                where: {
                                  term_id: brandId,
                                },
                                select: {
                                  product: {
                                    select: {
                                      id: true,
                                    },
                                  },
                                },
                              });

                            if (brandData) {
                              for (let data of brandData) {
                                if (data.product?.id) {
                                  in_list_product_ids.push(
                                    data.product.id.toString()
                                  );
                                  // console.log("in_list_product_ids+++++>>", in_list_product_ids);
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }

                let inlistProducts = in_list_product_ids.map(
                  (numStr) => +numStr
                );
                unique_in_list_product_ids = [...new Set(inlistProducts)];

                let inlistVariationProducts = in_list_variation_product_ids.map(
                  (numStr) => +numStr
                );
                unique_in_list_variation_product_ids = [
                  ...new Set(inlistVariationProducts),
                ];

                let outlistProducts = not_in_list_product_ids.map(
                  (numStr) => +numStr
                );
                unique_not_in_list_product_ids = [...new Set(outlistProducts)];

                let outlistVariationProducts =
                  not_in_list_variation_product_ids.map((numStr) => +numStr);
                unique_not_in_list_variation_product_ids = [
                  ...new Set(outlistVariationProducts),
                ];

                filteredInlistProductIds = unique_in_list_product_ids.filter(
                  (num) => !unique_not_in_list_product_ids.includes(num)
                );
                // console.log('filteredArr', filteredInlistProductIds);

                filteredInlistVariationProductIds =
                  unique_in_list_variation_product_ids.filter(
                    (num) =>
                      !unique_not_in_list_variation_product_ids.includes(num)
                  );
                // console.log('filteredArr', filteredInlistVariationProductIds);

                // for (let productId of filteredInlistProductIds) {
                //     if (productId == currentVariationId) {
                //         console.log('check other discounts with product id');
                //         let productData = await prisma.product.findFirst({
                //             where: {
                //                 id: productId
                //             },
                //             select: {
                //                 id: true,
                //                 regular_price: true,
                //                 sale_price: true,
                //                 type: {
                //                     select: {
                //                         title: true
                //                     }
                //                 },
                //                 variations: {
                //                     select: {
                //                         id: true,
                //                         regular_price: true,
                //                         sale_price: true
                //                     }
                //                 }
                //             }
                //         });

                //         if (productData && productData?.id) {
                //             let isVariation = (productData?.variations.length > 0 && productData?.type?.title == "Variable Product") ? true : false;

                //             if (isVariation) {
                //                 for (let variation of productData?.variations) {
                //                     let regular_price = (variation?.regular_price == null || variation?.regular_price == undefined) ? 0 : +variation?.regular_price;
                //                     let sale_price = (variation?.sale_price == null || variation?.sale_price == undefined || variation?.sale_price == "") ? 0 : +variation?.sale_price;

                //                     if (discount_type === "parsentage") {
                //                         let discountAmount = (regular_price * discount_value) / 100;
                //                         let afterDiscountPrice = regular_price - discountAmount;

                //                         if (afterDiscountPrice < 0) {
                //                             afterDiscountPrice = 0;
                //                         }

                //                         // if (sale_price < afterDiscountPrice) {
                //                         //     sale_price = afterDiscountPrice;
                //                         // }
                //                         let currentDiscountData = await prisma.productVariation.findFirst({
                //                             where: {
                //                                 id: variation?.id
                //                             },
                //                             select: {
                //                                 discount_amount: true
                //                             }
                //                         });

                //                         if (currentDiscountData && currentDiscountData?.discount_amount) {
                //                             if (Number(currentDiscountData?.discount_amount) < afterDiscountPrice) {
                //                                 afterDiscountPrice = Number(currentDiscountData?.discount_amount);
                //                             }
                //                         }

                //                         let updateProduct = await prisma.productVariation.update({
                //                             where: {
                //                                 id: variation?.id
                //                             },
                //                             data: {
                //                                 discount_amount: afterDiscountPrice
                //                             }
                //                         })
                //                     }

                //                     if (discount_type === "fixed") {
                //                         let afterDiscountPrice = regular_price - discount_value;

                //                         if (afterDiscountPrice < 0) {
                //                             afterDiscountPrice = 0;
                //                         }

                //                         // if (sale_price < afterDiscountPrice) {
                //                         //     sale_price = afterDiscountPrice;
                //                         // }

                //                         let updateProduct = await prisma.productVariation.update({
                //                             where: {
                //                                 id: variation?.id
                //                             },
                //                             data: {
                //                                 discount_amount: afterDiscountPrice
                //                             }
                //                         })
                //                     }
                //                 }

                //             } else {
                //                 let regular_price = (productData?.regular_price == null || productData?.regular_price == undefined) ? 0 : +productData?.regular_price;
                //                 let sale_price = (productData?.sale_price == null || productData?.sale_price == undefined || productData?.sale_price == "") ? 0 : +productData?.sale_price;

                //                 if (discount_type === "parsentage") {
                //                     let discountAmount = (regular_price * discount_value) / 100;
                //                     let afterDiscountPrice = regular_price - discountAmount;

                //                     if (afterDiscountPrice < 0) {
                //                         afterDiscountPrice = 0;
                //                     }

                //                     // if (sale_price < afterDiscountPrice) {
                //                     //     sale_price = afterDiscountPrice;
                //                     // }

                //                     let updateProduct = await prisma.product.update({
                //                         where: {
                //                             id: productId
                //                         },
                //                         data: {
                //                             discount_amount: afterDiscountPrice
                //                         }
                //                     })
                //                 }

                //                 if (discount_type === "fixed") {
                //                     let afterDiscountPrice = regular_price - discount_value;

                //                     if (afterDiscountPrice < 0) {
                //                         afterDiscountPrice = 0;
                //                     }

                //                     // if (sale_price < afterDiscountPrice) {
                //                     //     sale_price = afterDiscountPrice;
                //                     // }

                //                     let updateProduct = await prisma.product.update({
                //                         where: {
                //                             id: productId
                //                         },
                //                         data: {
                //                             discount_amount: afterDiscountPrice
                //                         }
                //                     })
                //                 }

                //             }
                //         }
                //     }
                // }

                for (let variationId of filteredInlistVariationProductIds) {
                  if (variationId == currentVariationId) {
                    let variationData = await prisma.productVariation.findFirst(
                      {
                        where: {
                          id: variationId,
                        },
                        select: {
                          id: true,
                          regular_price: true,
                          sale_price: true,
                          type: {
                            select: {
                              title: true,
                            },
                          },
                        },
                      }
                    );
                    if (variationData && variationData?.id) {
                      let regular_price =
                        variationData?.regular_price == null ||
                          variationData?.regular_price == undefined
                          ? 0
                          : +variationData?.regular_price;
                      let sale_price =
                        variationData?.sale_price == null ||
                          variationData?.sale_price == undefined ||
                          variationData?.sale_price == ""
                          ? 0
                          : +variationData?.sale_price;

                      if (discount_type === "parsentage") {
                        let discountAmount =
                          (regular_price * discount_value) / 100;
                        let afterDiscountPrice = regular_price - discountAmount;

                        if (afterDiscountPrice < 0) {
                          afterDiscountPrice = 0;
                        }

                        let updateVariation =
                          await prisma.productVariation.update({
                            where: {
                              id: variationData?.id,
                            },
                            data: {
                              discount_amount: afterDiscountPrice,
                              discount_id: currentDiscountId,
                            },
                          });
                      }

                      if (discount_type === "fixed") {
                        let afterDiscountPrice = regular_price - discount_value;

                        if (afterDiscountPrice < 0) {
                          afterDiscountPrice = 0;
                        }

                        let updateVariation =
                          await prisma.productVariation.update({
                            where: {
                              id: variationData?.id,
                            },
                            data: {
                              discount_amount: afterDiscountPrice,
                              discount_id: currentDiscountId,
                            },
                          });
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    // return service_success({
    //     in_list_product_ids: unique_in_list_product_ids,
    //     not_in_list_product_ids: unique_not_in_list_product_ids,
    //     discount_type,
    //     discount_value
    // });

    return service_success("");
  } catch (error: any) {
    return service_error(error);
  }
}

export {
  CDService,
  CBDFService,
  CBGDFService,
  CDRService,
  CDIQService,
  CDRLService,
  GDRLService,
  GDTService,
  GDFTService,
  GDRLBIService,
  DDFService,
  DDRService,
  DDService,
  USDService,
  fetchDiscountData,
  implementDiscountsService,
};
