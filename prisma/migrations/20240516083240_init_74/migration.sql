/*
  Warnings:

  - Changed the type of `price` on the `tbl_products` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE tbl_products
ALTER COLUMN price TYPE DOUBLE PRECISION USING price::DOUBLE PRECISION,
ALTER COLUMN price SET NOT NULL;
