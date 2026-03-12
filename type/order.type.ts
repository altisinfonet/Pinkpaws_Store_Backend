
export interface orderResponseSchema {
    data?: [];
    success: boolean;
    error?: any;
}

export type getServiceParams = {
    id: number,
    view: string
}

export interface createOrderService {
}

export interface addProductLookup {
    order_item_id: number,
    product_id: number,
    variation_id?: number,
    bundle_id?: number,
    p_qty: number,
    p_net_revenue: string,
    p_gross_revenue: string,
    gross_revenue?: string,
    coupon_amount: string,
    shipping_amount: string,
    promotional_discount_amount?: number,
    promotional_discount_applicable_qty?: number,
}