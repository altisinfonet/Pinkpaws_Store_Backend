-- CreateTable
CREATE TABLE "tbl_featured_products" (
    "id" BIGSERIAL NOT NULL,
    "product_id" BIGINT NOT NULL,
    "rank" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_featured_products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_featured_products_product_id_key" ON "tbl_featured_products"("product_id");

-- CreateIndex
CREATE INDEX "tbl_featured_products_id_product_id_idx" ON "tbl_featured_products"("id", "product_id");

-- AddForeignKey
ALTER TABLE "tbl_featured_products" ADD CONSTRAINT "tbl_featured_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
