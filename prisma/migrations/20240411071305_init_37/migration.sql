-- CreateTable
CREATE TABLE "tbl_user_wish_list" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_user_wish_list_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_user_wish_list_id_product_id_idx" ON "tbl_user_wish_list"("id", "product_id");

-- AddForeignKey
ALTER TABLE "tbl_user_wish_list" ADD CONSTRAINT "tbl_user_wish_list_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_user_wish_list" ADD CONSTRAINT "tbl_user_wish_list_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
