-- DropForeignKey
ALTER TABLE "tbl_coupon_data" DROP CONSTRAINT "tbl_coupon_data_coupon_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_data" DROP CONSTRAINT "tbl_coupon_data_general_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_data" DROP CONSTRAINT "tbl_coupon_data_usage_res_id_fkey";

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "tbl_coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_general_id_fkey" FOREIGN KEY ("general_id") REFERENCES "tbl_coupon_general"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_usage_res_id_fkey" FOREIGN KEY ("usage_res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
