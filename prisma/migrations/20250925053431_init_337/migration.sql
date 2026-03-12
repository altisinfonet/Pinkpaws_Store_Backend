/*
  Warnings:

  - You are about to drop the `tbl_coupon` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_coupon" DROP CONSTRAINT "tbl_coupon_status_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_rule" DROP CONSTRAINT "tbl_coupon_rule_coupon_id_fkey";

-- DropTable
DROP TABLE "tbl_coupon";

-- CreateTable
CREATE TABLE "tbl_new_coupon" (
    "id" BIGSERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "descriptions" TEXT,
    "type" "CouponSchema" NOT NULL,
    "amount" TEXT NOT NULL,
    "min_order_value" DECIMAL(10,2) DEFAULT 0,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expire_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_new_coupon_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_new_coupon_code_key" ON "tbl_new_coupon"("code");

-- CreateIndex
CREATE INDEX "tbl_new_coupon_id_code_descriptions_type_amount_min_order_v_idx" ON "tbl_new_coupon"("id", "code", "descriptions", "type", "amount", "min_order_value");

-- AddForeignKey
ALTER TABLE "tbl_new_coupon" ADD CONSTRAINT "tbl_new_coupon_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_activity_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_rule" ADD CONSTRAINT "tbl_coupon_rule_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "tbl_new_coupon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
