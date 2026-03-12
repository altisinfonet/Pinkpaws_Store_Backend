-- AlterTable
ALTER TABLE "tbl_order_status" ADD COLUMN     "customer_return" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "customer_return_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
