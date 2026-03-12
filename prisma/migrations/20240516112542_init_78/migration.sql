/*
  Warnings:

  - Made the column `latitude` on table `tbl_store_locations` required. This step will fail if there are existing NULL values in that column.
  - Made the column `longitude` on table `tbl_store_locations` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "tbl_store_locations" ALTER COLUMN "latitude" SET NOT NULL,
ALTER COLUMN "longitude" SET NOT NULL;
