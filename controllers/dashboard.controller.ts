import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import DashboardService from "../services/dashboard.service";
import { serviceResponse } from "../type/common.type";
import { GraphDto } from "../Dto/Dashboard/dashboard-earnings.dto";
import { PaginationDto } from "../Dto/GiftCard/pagination.dto";

class DashboardController {
    constructor() { }

    async dashboardItemCount(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await DashboardService.dashboardItemCountService();
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard Item Counts", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };


    async dashboardOrderList(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await DashboardService.dashboardOrderListService();
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard Order List", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async dashboardUserList(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await DashboardService.dashboardUserListService();
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("User List", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async dashboardOrders(req: Request, res: Response) {
        try {
            const serviceRes: any = await DashboardService.dashboardOrdersService(req?.body);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard Orders", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };
    async dashboardOrderDevices(req: Request, res: Response) {
        try {
            const serviceRes: any = await DashboardService.dashboardOrderDevicesService(req?.body);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard Order devices", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async dashboardEarnings(req: Request, res: Response) {
        try {
            const dto = req?.body;
            const serviceRes: any = await DashboardService.dashboardEarningsService(dto);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard earnings.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };


    async dashboardItems(req: Request, res: Response) {
        try {
            const serviceRes: any = await DashboardService.dashboardItemsService(req?.body);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard Items count.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async dashboardEarningReports(req: Request, res: Response) {
        try {
            const dto = req?.body as GraphDto;
            const serviceRes: any = await DashboardService.dashboardEarningReportsService(dto);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard earnings reports.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async dashboardTopItems(req: Request, res: Response) {
        try {
            const dto = req?.body as PaginationDto;
            const serviceRes: any = await DashboardService.dashboardTopItemsService(dto);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard Top Items.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async dashboardTopCategories(req: Request, res: Response) {
        try {
            const dto = req?.body as PaginationDto;
            const serviceRes: any = await DashboardService.dashboardTopCategoriesService(dto);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard Top Items.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async dashboardTopBrands(req: Request, res: Response) {
        try {
            const dto = req?.body as PaginationDto;
            const serviceRes: any = await DashboardService.dashboardTopBrandsService(dto);
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Dashboard Top Items.", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };
}

export default new DashboardController;