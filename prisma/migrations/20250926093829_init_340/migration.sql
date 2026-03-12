-- AlterTable
ALTER TABLE "tbl_order_status" ADD COLUMN     "couponId" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_order_status" ADD CONSTRAINT "tbl_order_status_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "tbl_new_coupon"("id") ON DELETE SET NULL ON UPDATE CASCADE;
