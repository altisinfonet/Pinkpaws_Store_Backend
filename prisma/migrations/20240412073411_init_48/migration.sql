-- AlterTable
ALTER TABLE "tbl_order_status" ADD COLUMN     "coupon_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_order_status" ADD CONSTRAINT "tbl_order_status_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "tbl_coupons"("id") ON DELETE SET NULL ON UPDATE CASCADE;
