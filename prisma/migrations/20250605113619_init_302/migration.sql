/*
  Warnings:

  - You are about to drop the `DeliveryInfo` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "DeliveryInfo" DROP CONSTRAINT "DeliveryInfo_order_id_fkey";

-- DropTable
DROP TABLE "DeliveryInfo";

-- CreateTable
CREATE TABLE "tbl_delivery_info" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "order_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "update" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_delivery_info_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_delivery_info_id_idx" ON "tbl_delivery_info"("id");

-- AddForeignKey
ALTER TABLE "tbl_delivery_info" ADD CONSTRAINT "tbl_delivery_info_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
