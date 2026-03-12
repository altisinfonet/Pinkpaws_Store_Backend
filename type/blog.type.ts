export type createBlogSchema = {
    title: string;
    slug: string;
    description: string;
    status_id: number;
    tag_ids: [];
    category_ids: [];
    userId: number;
    created_at: any;
    updated_at: any;
}

export type updateBlogSchema = {
    blog_id: number;
    title: string;
    slug: string;
    description: string;
    status_id: number;
    tag_ids: [];
    category_ids: [];
    userId: number;
}

export type blogResponseSchema = {
    data?: [];
    success: boolean;
    error?: any;
}

export type createBlogCategorySchema = {
    id: number;
    name: string;
    slug: string;
    parent_id: number;
    description: string;
    status_id: number;
}

export type blogPaginationSchema = {
    page: number;
    rowsPerPage: number;
    status_id?: number;
    deleted_at?: boolean;
    dropdown?: boolean;
    search: any;
    blog_id: number;
    categoryslug?: string;
}

export type createBlogTagSchema = {
    id: number;
    name: string;
    slug: string;
    description?: string;
    status_id: number;
}