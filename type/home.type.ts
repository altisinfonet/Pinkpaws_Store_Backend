export interface homeServiceRespose {
    data?: any;
    success: boolean;
    error?: any;
}

// export type createDiffLeaseSchema = Omit<Prisma.DiffLeaseCreateInput, "category_ids">

export interface createDiffLeaseSchema {
    title: string,
    sub_title: string,
    description: string,
    category_ids: []
}

export interface createPopularBrandSchema {
    title: string,
    sub_title: string,
    description: string,
    terms_ids: []
}

export interface createFeatureSectionSchema {
    title: string,
    sub_title: string,
    description: string,
    product_ids: []
}

export interface updateDiffLeaseSchema {
    diff_lease_id: number;
    page_id: number;
    title: string,
    sub_title: string,
    description: string,
    category_ids: []
}

export interface updatePopularBrandSchema {
    popular_brand_id: number;
    page_id: number;
    title: string;
    sub_title: string;
    description: string;
    terms_ids: [];
}

export interface updateFeatureSectionSchema {
    feature_section_id: number;
    page_id: number;
    title: string;
    sub_title: string;
    description: string;
    product_ids: [];
}

export interface pageUpdateSchema {
    title: string;
    slug: string;
    description: string;
    page_id: number;
    status_id: number
}

export interface pageMetaUpdateSchema {
    key: string;
    value: string;
    description: string;
    page_id: number;
    page_meta_id: number;
}

export interface homeBannerSchema {
    home_banner_id?: number;
    // page_id?: any;
    large_image_device: any;
    medium_image_device: any;
    small_image_device: any;
    // title?: string;
    // sub_title?: string;
}

export interface sellerBannerSchema {
    best_seller_banner_id?: number;
    page_id?: any;
    large_image_device: any;
    medium_image_device: any;
    small_image_device: any;
    status_id: number;
    finalPath: any;
}