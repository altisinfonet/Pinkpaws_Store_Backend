-- DropForeignKey
ALTER TABLE "tbl_coupon_data" DROP CONSTRAINT "tbl_coupon_data_coupon_id_fkey";

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "tbl_coupons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
