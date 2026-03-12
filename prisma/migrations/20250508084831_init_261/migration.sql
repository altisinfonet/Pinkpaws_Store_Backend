-- AlterTable
ALTER TABLE "tbl_order_notes" ADD COLUMN     "cancellation_reason_id" BIGINT;

-- CreateTable
CREATE TABLE "tbl_order_cancellation_reasons" (
    "id" BIGSERIAL NOT NULL,
    "reasons" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_order_cancellation_reasons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_order_cancellation_reasons_id_idx" ON "tbl_order_cancellation_reasons"("id");

-- AddForeignKey
ALTER TABLE "tbl_order_notes" ADD CONSTRAINT "tbl_order_notes_cancellation_reason_id_fkey" FOREIGN KEY ("cancellation_reason_id") REFERENCES "tbl_order_cancellation_reasons"("id") ON DELETE SET NULL ON UPDATE CASCADE;
