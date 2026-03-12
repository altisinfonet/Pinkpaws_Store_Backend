-- AlterTable
ALTER TABLE "tbl_product_variations" ADD COLUMN     "enable" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "tbl_product_attribute_items" (
    "id" BIGSERIAL NOT NULL,
    "attribute_id" BIGINT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT false,
    "variation" BOOLEAN NOT NULL DEFAULT false,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_product_attribute_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_product_attribute_items" ADD CONSTRAINT "tbl_product_attribute_items_attribute_id_fkey" FOREIGN KEY ("attribute_id") REFERENCES "tbl_product_attributes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_attribute_items" ADD CONSTRAINT "tbl_product_attribute_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
