/*
  Warnings:

  - Changed the type of `regular_price` on the `tbl_products` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE tbl_products
ALTER COLUMN regular_price TYPE DOUBLE PRECISION USING regular_price::DOUBLE PRECISION,
ALTER COLUMN regular_price SET NOT NULL;
