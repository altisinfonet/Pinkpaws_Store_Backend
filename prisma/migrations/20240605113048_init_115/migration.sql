-- CreateTable
CREATE TABLE "tbl_nofity_mes" (
    "id" BIGSERIAL NOT NULL,
    "email_id" TEXT,
    "product_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_nofity_mes_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_nofity_mes" ADD CONSTRAINT "tbl_nofity_mes_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
