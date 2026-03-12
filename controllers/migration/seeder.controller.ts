import { Request, Response } from "express";
import SeedMigrationService from "../../services/migration/seeder.service"
import { __error, __success } from "../../_helpers/response.helper";
import { serviceResponse } from "../../type/common.type";

class SeederController {
    constructor() { }

    async seedInitialData(req: Request, res: Response) {
        try {

            console.log('######### Seeder is started ########');
            console.log('## Initail Data ##');

            //seedStatusTable
            const seedStatusTableRes: serviceResponse = await SeedMigrationService.seedStatusTable();

            if (seedStatusTableRes?.success) {
                console.log('> Status Table (success)');
            }
            if (seedStatusTableRes?.error) {
                console.log('> Status Table (fail)');
            }

            //seedRoleTable
            const seedRoleTableRes: serviceResponse = await SeedMigrationService.seedRoleTable();

            if (seedRoleTableRes?.success) {
                console.log('> Role Table (success)');
            }
            if (seedRoleTableRes?.error) {
                console.log('> Role Table (fail)');
            }

            //seedProductTypeTable
            const seedProductTypeTableRes: serviceResponse = await SeedMigrationService.seedProductTypeTable();

            if (seedProductTypeTableRes?.success) {
                console.log('> Product Type Table (success)');
            }
            if (seedProductTypeTableRes?.error) {
                console.log('> Product Type Table (fail)');
            }

            //seedProductStockStatusTable
            const seedProductStockStatusTableRes: serviceResponse = await SeedMigrationService.seedProductStockStatusTable();

            if (seedProductStockStatusTableRes?.success) {
                console.log('> Product Stock Table (success)');
            }
            if (seedProductStockStatusTableRes?.error) {
                console.log('> Product Stock Table (fail)');
            }

            //seedProductVideoTypeTable
            const seedProductVideoTypeTableRes: serviceResponse = await SeedMigrationService.seedProductVideoTypeTable();

            if (seedProductVideoTypeTableRes?.success) {
                console.log('> Product Video Type Table (success)');
            }
            if (seedProductVideoTypeTableRes?.error) {
                console.log('> Product Video Type Table (fail)');
            }

            //seedOrderStateTable
            const seedOrderStateTableRes: serviceResponse = await SeedMigrationService.seedOrderStateTable();

            if (seedOrderStateTableRes?.success) {
                console.log('> Order State Table (success)');
            }
            if (seedOrderStateTableRes?.error) {
                console.log('> Order State Table (fail)');
            }


            //seedMenuTypeTable
            const seedMenuTypeTableRes: serviceResponse = await SeedMigrationService.seedMenuTypeTable();

            if (seedMenuTypeTableRes?.success) {
                console.log('> Menu Type Table (success)');
            }
            if (seedMenuTypeTableRes?.error) {
                console.log('> Menu Type Table (fail)');
            }

            //seedDiscountTypeTable
            const seedDiscountTypeTableRes: serviceResponse = await SeedMigrationService.seedDiscountTypeTable();

            if (seedDiscountTypeTableRes?.success) {
                console.log('> Discount Type Table (success)');
            }
            if (seedDiscountTypeTableRes?.error) {
                console.log('> Discount Type Table (fail)');
            }

            //seedDiscountFilterTypeTable
            const seedDiscountFilterTypeTableRes: serviceResponse = await SeedMigrationService.seedDiscountFilterTypeTable();

            if (seedDiscountFilterTypeTableRes?.success) {
                console.log('> Discount Filter Type Table (success)');
            }
            if (seedDiscountFilterTypeTableRes?.error) {
                console.log('> Discount Filter Type Table (fail)');
            }

            //seedCatalogVisibilitiesTable
            const seedCatalogVisibilitiesTableRes: serviceResponse = await SeedMigrationService.seedCatalogVisibilitiesTable();

            if (seedCatalogVisibilitiesTableRes?.success) {
                console.log('> Catelog Visibilities Table (success)');
            }
            if (seedCatalogVisibilitiesTableRes?.error) {
                console.log('> Catelog Visibilities Table (fail)');
            }

            //seedUserSettingCategoriesTable
            const seedUserSettingCategoriesTableRes: serviceResponse = await SeedMigrationService.seedUserSettingCategoriesTable();

            if (seedUserSettingCategoriesTableRes?.success) {
                console.log('> User Setting Categories Table (success)');
            }
            if (seedUserSettingCategoriesTableRes?.error) {
                console.log('> User Setting Categories Table (fail)');
            }

            //seedAdminSettingTable
            const seedAdminSettingTableRes: serviceResponse = await SeedMigrationService.seedAdminSettingTable();

            if (seedAdminSettingTableRes?.success) {
                console.log('> Admin Setting Table (success)');
            }
            if (seedAdminSettingTableRes?.error) {
                console.log('> Admin Setting Table (fail)');
            }

            return __success("Seeder is done.", "", res, false);
        } catch (error) {
            console.log("error: ", error);
        }
    }
}

export default new SeederController;