-- CreateTable
CREATE TABLE "tbl_product_term_images" (
    "id" BIGSERIAL NOT NULL,
    "image" TEXT NOT NULL,
    "term_id" BIGINT,

    CONSTRAINT "tbl_product_term_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_term_images_term_id_key" ON "tbl_product_term_images"("term_id");

-- AddForeignKey
ALTER TABLE "tbl_product_term_images" ADD CONSTRAINT "tbl_product_term_images_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "tbl_product_attribute_terms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
