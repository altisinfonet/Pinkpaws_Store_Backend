-- CreateTable
CREATE TABLE "tbl_abandoned_cart" (
    "id" BIGSERIAL NOT NULL,
    "customer_id" BIGINT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_abandoned_cart_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_abandoned_cart_id_customer_id_idx" ON "tbl_abandoned_cart"("id", "customer_id");

-- AddForeignKey
ALTER TABLE "tbl_abandoned_cart" ADD CONSTRAINT "tbl_abandoned_cart_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
