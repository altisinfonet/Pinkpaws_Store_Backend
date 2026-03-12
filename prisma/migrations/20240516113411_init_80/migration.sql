/*
  Warnings:

  - Changed the type of `longitude` on the `tbl_store_locations` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE tbl_store_locations
ALTER COLUMN longitude TYPE DOUBLE PRECISION USING longitude::DOUBLE PRECISION,
ALTER COLUMN longitude SET NOT NULL;