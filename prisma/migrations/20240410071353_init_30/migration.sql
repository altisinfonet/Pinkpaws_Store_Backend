/*
  Warnings:

  - You are about to drop the column `product_id` on the `tbl_coupon_usage_restictions_with_categories` table. All the data in the column will be lost.
  - You are about to drop the column `product_id` on the `tbl_coupon_usage_restictions_without_categories` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[category_id]` on the table `tbl_coupon_usage_restictions_with_categories` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[category_id]` on the table `tbl_coupon_usage_restictions_without_categories` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `category_id` to the `tbl_coupon_usage_restictions_with_categories` table without a default value. This is not possible if the table is not empty.
  - Added the required column `category_id` to the `tbl_coupon_usage_restictions_without_categories` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" DROP CONSTRAINT "tbl_coupon_usage_restictions_with_categories_product_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" DROP CONSTRAINT "tbl_coupon_usage_restictions_without_categories_product_id_fkey";

-- DropIndex
DROP INDEX "tbl_coupon_usage_restictions_with_categories_product_id_key";

-- DropIndex
DROP INDEX "tbl_coupon_usage_restictions_without_categories_product_id_key";

-- AlterTable
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" DROP COLUMN "product_id",
ADD COLUMN     "category_id" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" DROP COLUMN "product_id",
ADD COLUMN     "category_id" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "tbl_products" ADD COLUMN     "restrictionWithCategoiesId" BIGINT,
ADD COLUMN     "restrictionWithOutCategoiesId" BIGINT;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_usage_restictions_with_categories_category_id_key" ON "tbl_coupon_usage_restictions_with_categories"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_usage_restictions_without_categories_category_id_key" ON "tbl_coupon_usage_restictions_without_categories"("category_id");

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "tbl_product_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_categories_category_i_fkey" FOREIGN KEY ("category_id") REFERENCES "tbl_product_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
