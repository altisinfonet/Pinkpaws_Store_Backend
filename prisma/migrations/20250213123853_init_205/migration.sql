-- CreateTable
CREATE TABLE "tbl_order_refunds" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "order_id" BIGINT NOT NULL,
    "amount" TEXT,
    "reason" TEXT,
    "refunded_user_id" BIGINT,
    "refunded_payment" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_order_refunds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_order_refunds_order_id_id_idx" ON "tbl_order_refunds"("order_id", "id");

-- AddForeignKey
ALTER TABLE "tbl_order_refunds" ADD CONSTRAINT "tbl_order_refunds_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_refunds" ADD CONSTRAINT "tbl_order_refunds_refunded_user_id_fkey" FOREIGN KEY ("refunded_user_id") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
