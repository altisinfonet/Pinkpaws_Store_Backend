/*
  Warnings:

  - You are about to drop the `GiftAmount` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "GiftAmount" DROP CONSTRAINT "GiftAmount_user_id_fkey";

-- DropTable
DROP TABLE "GiftAmount";

-- CreateTable
CREATE TABLE "tbl_gift_amount" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tansaction_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_gift_amount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_gift_amount_id_idx" ON "tbl_gift_amount"("id");

-- AddForeignKey
ALTER TABLE "tbl_gift_amount" ADD CONSTRAINT "tbl_gift_amount_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
