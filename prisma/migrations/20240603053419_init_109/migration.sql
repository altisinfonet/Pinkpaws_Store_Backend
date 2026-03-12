-- CreateTable
CREATE TABLE "tbl_woo_discount_item_quantities" (
    "id" BIGSERIAL NOT NULL,
    "buy_q" INTEGER NOT NULL,
    "get_q" INTEGER NOT NULL,
    "discount_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_woo_discount_item_quantities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_woo_discount_item_quantities_id_idx" ON "tbl_woo_discount_item_quantities"("id");

-- AddForeignKey
ALTER TABLE "tbl_woo_discount_item_quantities" ADD CONSTRAINT "tbl_woo_discount_item_quantities_discount_id_fkey" FOREIGN KEY ("discount_id") REFERENCES "tbl_woo_discounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
