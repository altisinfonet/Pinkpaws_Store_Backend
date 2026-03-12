/*
  Warnings:

  - You are about to drop the `Cart` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Cart" DROP CONSTRAINT "Cart_customer_id_fkey";

-- DropForeignKey
ALTER TABLE "Cart" DROP CONSTRAINT "Cart_product_id_fkey";

-- DropForeignKey
ALTER TABLE "Cart" DROP CONSTRAINT "Cart_variation_id_fkey";

-- DropTable
DROP TABLE "Cart";

-- CreateTable
CREATE TABLE "tbe_carts" (
    "id" BIGSERIAL NOT NULL,
    "quantity" INTEGER NOT NULL,
    "product_id" BIGINT NOT NULL,
    "variation_id" BIGINT,
    "customer_id" BIGINT NOT NULL,

    CONSTRAINT "tbe_carts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbe_carts_id_idx" ON "tbe_carts"("id");

-- AddForeignKey
ALTER TABLE "tbe_carts" ADD CONSTRAINT "tbe_carts_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbe_carts" ADD CONSTRAINT "tbe_carts_variation_id_fkey" FOREIGN KEY ("variation_id") REFERENCES "tbl_product_variations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbe_carts" ADD CONSTRAINT "tbe_carts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
