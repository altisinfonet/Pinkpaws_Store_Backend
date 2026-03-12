-- CreateTable
CREATE TABLE "tbl_invoice_tracker" (
    "id" BIGSERIAL NOT NULL,
    "invoice_no" TEXT NOT NULL,
    "FY" TEXT NOT NULL,
    "order_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_invoice_tracker_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_invoice_tracker_order_id_key" ON "tbl_invoice_tracker"("order_id");

-- CreateIndex
CREATE INDEX "tbl_invoice_tracker_id_idx" ON "tbl_invoice_tracker"("id");

-- AddForeignKey
ALTER TABLE "tbl_invoice_tracker" ADD CONSTRAINT "tbl_invoice_tracker_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
