-- CreateTable
CREATE TABLE "tbl_order_wallets" (
    "id" BIGSERIAL NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "order_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_order_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_order_wallets_order_id_key" ON "tbl_order_wallets"("order_id");

-- CreateIndex
CREATE INDEX "tbl_order_wallets_order_id_idx" ON "tbl_order_wallets"("order_id");

-- AddForeignKey
ALTER TABLE "tbl_order_wallets" ADD CONSTRAINT "tbl_order_wallets_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
