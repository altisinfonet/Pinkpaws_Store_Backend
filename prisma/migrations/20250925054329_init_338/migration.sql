/*
  Warnings:

  - Changed the type of `amount` on the `tbl_new_coupon` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "tbl_new_coupon" DROP COLUMN "amount",
ADD COLUMN     "amount" INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX "tbl_new_coupon_id_code_descriptions_type_amount_min_order_v_idx" ON "tbl_new_coupon"("id", "code", "descriptions", "type", "amount", "min_order_value");
