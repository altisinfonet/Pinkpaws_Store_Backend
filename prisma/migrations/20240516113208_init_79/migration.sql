/*
  Warnings:

  - Changed the type of `latitude` on the `tbl_store_locations` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE tbl_store_locations
ALTER COLUMN latitude TYPE DOUBLE PRECISION USING latitude::DOUBLE PRECISION,
ALTER COLUMN latitude SET NOT NULL;
