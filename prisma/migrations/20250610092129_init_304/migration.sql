-- CreateTable
CREATE TABLE "tbl_product_bundle" (
    "id" BIGSERIAL NOT NULL,
    "bundle_size" INTEGER NOT NULL,
    "discount" "CouponSchema" NOT NULL,
    "product_id" BIGINT,

    CONSTRAINT "tbl_product_bundle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_product_bundle_id_idx" ON "tbl_product_bundle"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_bundle_id_key" ON "tbl_product_bundle"("id");

-- AddForeignKey
ALTER TABLE "tbl_product_bundle" ADD CONSTRAINT "tbl_product_bundle_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
