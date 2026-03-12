type userBillSchema = {
    id: number;
    user_id: number;
    meta_data: string;
}

type userShippingSchema = {
    id: number;
    user_id: number;
    meta_data: string;
}


export interface createUserSchema {
    pink_id: number;
    id: number;
    username: string;
    role_ids: Array<string>;
    first_name: string;
    last_name: string;
    display_name: string;
    nick_name: string;
    email: string;
    avatar_url: string;
    date_created: any;
    date_created_gmt: any;
    date_modified: any;
    date_modified_gmt: any;
    deleted_at: boolean;
    billing: userBillSchema;
    shipping: userShippingSchema;
    status_id: number;
}

export type DataMigrationCreateInput = {
    pink_id: number,
    date_created: string,
    date_created_gmt: string,
    email: string
    first_name: string,
    last_name: string,
    role: {
        connect: {
            id: number
        }
    },
    username: string
}

export interface userResponseSchema {
    data?: [];
    success: boolean;
    error?: any;
}

export interface userServiceResponse {
    data?: [];
    success: boolean;
    error?: any;
}

export enum reviewStatus {
    PENDING = "PENDING",
    ACTIVATED = "ACTIVATED",
    DEACTIVATED = "DEACTIVATED"
}