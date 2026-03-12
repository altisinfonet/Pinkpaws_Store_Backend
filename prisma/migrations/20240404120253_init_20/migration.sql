-- DropIndex
DROP INDEX "tbe_carts_id_idx";

-- CreateIndex
CREATE INDEX "tbe_carts_id_customer_id_product_id_idx" ON "tbe_carts"("id", "customer_id", "product_id");
