-- DropForeignKey
ALTER TABLE "tbl_giftcard_transactions" DROP CONSTRAINT "tbl_giftcard_transactions_order_id_fkey";

-- AlterTable
ALTER TABLE "tbl_giftcard_transactions" ALTER COLUMN "order_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_giftcard_transactions" ADD CONSTRAINT "tbl_giftcard_transactions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
