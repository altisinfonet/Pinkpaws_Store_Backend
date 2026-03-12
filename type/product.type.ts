// ############# product ###############
// DELETE FROM public.tbl_products
// WHERE id IN(SELECT id from public.tbl_products);

export interface createProductSchema {
    id: number;
    name: string;
    slug: string;
    description: string;
    short_description: string;
    price: string;
    regular_price: string;
    status_id: number; //
    category_ids: [];
    attribute_ids: {
        id: number,
        value_ids: []
    }[];
    new_attributes: any;
    new_categories: {
        name: string,
        slug: string,
        parent_id?: number
    }[];
    new_tags: any;
    tag_ids: [];
    permalink: string;
    type_id: number; //
    hsn_id: number;
    featured: boolean;
    catalog_visibility: string; //
    sku: string;
    sale_price: string;
    date_created: any;
    date_created_gmt: any;
    date_modified: any;
    date_modified_gmt: any;
    date_on_sale_from: any;
    date_on_sale_from_gmt: any;
    date_on_sale_to: any;
    date_on_sale_to_gmt: any
    price_html: string;
    on_sale: boolean;
    purchasable: boolean;
    total_sales: number;
    virtual: boolean;
    downloadable: boolean;
    downloads: []; //
    download_limit: number;
    download_expiry: number;
    external_url: string;
    button_text: string;
    tax_status: string;
    tax_class: string;
    manage_stock: boolean;
    stock_quantity: number;
    stock_status_id: number; //
    backorders: string;
    backorders_allowed: boolean;
    backordered: boolean;
    sold_individually: boolean;
    weight: string;
    stock_status: string;
    type: string;
    dimensions: any;
    shipping_required: boolean;
    shipping_taxable: boolean;
    shipping_class_id: number; //
    reviews_allowed: boolean;
    average_rating: string;
    rating_count: number;
    // related_ids           array
    // upsell_ids            array
    // cross_sell_ids        array
    parent_id: number; //
    purchase_note: string;
    categories: []
    tags: [] //
    images: any //
    attributes: []
    default_attributes: []  //
    // variations            array
    // grouped_products      array
    menu_order: number;
    meta_data: [] //
    length: string;
    width: string;
    height: string;
    dimension_unit: string,
    weight_unit: string,
    product_image: [];
    product_gallery_image: object[];
    product_variations: any[];
    product_videos: any[];
    low_stock_threshold: number;
    returnable: boolean;
    importer_name: string;
    country_of_origin: string;
    meta_title: string;
    meta_description: string;
    meta_key: any;
}

export interface updateProductSchema {
    id: number;
    name: string;
    slug: string;
    permalink: string;
    type_id: number;
    status_id: number;
    featured: boolean;
    catalog_visibility_id: number;
    description: string;
    short_description: string;
    sku: string;
    price: string;
    regular_price: string;
    sale_price: string;
    date_on_sale_from: any;
    date_on_sale_from_gmt: any;
    date_on_sale_to: any;
    date_on_sale_to_gmt: any
    price_html: string;
    on_sale: boolean;
    purchasable: boolean;
    total_sales: number;
    virtual: boolean;
    downloadable: boolean;
    downloads: [];
    download_limit: number;
    download_expiry: number;
    external_url: string;
    button_text: string;
    tax_status: string;
    tax_class: string;
    manage_stock: boolean;
    stock_quantity: number;
    stock_status_id: number;
    backorder_id: number;
    backorders_allowed: boolean;
    backordered: boolean;
    sold_individually: boolean;
    weight: string;
    dimensions: []
    shipping_required: boolean;
    shipping_taxable: boolean;
    shipping_class_id: number;
    reviews_allowed: boolean;
    average_rating: string;
    rating_count: number;
    // related_ids           array
    // upsell_ids            array
    // cross_sell_ids        array
    parent_id: number;
    purchase_note: string;
    categories: []
    tags: []
    images: []
    attributes: []
    default_attributes: []
    // variations            array
    // grouped_products      array
    menu_order: number;
    meta_data: []
}

export interface deleteProductSchema {
    //
}

//############# product category ##############

export interface createProductCategorySchema {
    id: number;
    name: string;
    slug: string;
    parent_id: number;
    description: string;
    display: any;
    image: string;
    show_home_page: boolean;
    status_id: number;
}

export interface updateProductCategorySchema {
    //
}

export interface deleteProductCategorySchema {
    //
}

// ############## product tag #################
export interface createProductTagSchema {
    id: number;
    name: string;
    slug: string;
    description?: string;
    status_id: number;
}

export interface updateProductTagSchema {
    //
}

export interface deleteProductTagSchema {
    //
}

// ############## product attribute ############
export interface createProductAttributeSchema {
    id: number;
    name: string;
    slug: string;
    type?: string;
    order_by?: string;
    has_archives?: boolean;
    values: {
        name: string;
        slug: string;
        show_home_page?: boolean;
    }[];
    // position: number;
    // visible?: boolean;
    // variation?: boolean;
}


export interface updateProductAttributeSchema {
    //
}

export interface deleteProductAttributeSchema {
    //
}

// ############# product attribute term #########
export interface createProductAttributeTermSchema {
    name: string;
    slug: string;
    description?: string;
    menu_order?: number;
    product_attribute_id: number;
    show_home_page?: boolean;
}

export interface updateProductAttributeTermSchema {
    //
}

export interface deleteProductAttributeTermSchema {
    //
}

export interface productResponseSchema {
    data?: [];
    success: boolean;
    error?: any;
}

export interface responseSchema {
    data?: [];
    success: boolean;
    error?: any;
}


export interface productPaginationSchema {
    page: number;
    rowsPerPage: number;
    status_id?: number;
    deleted_at?: boolean;
    dropdown?: boolean;
    search: any;
    itemCode?: any
    stock_id?: number;
    type_id?: number;
    category_id?: bigint
    attribute_id?: bigint
}

