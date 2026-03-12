/*
  Warnings:

  - You are about to drop the `_GiftCardRedeemedBy` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_GiftCardRedeemedBy" DROP CONSTRAINT "_GiftCardRedeemedBy_A_fkey";

-- DropForeignKey
ALTER TABLE "_GiftCardRedeemedBy" DROP CONSTRAINT "_GiftCardRedeemedBy_B_fkey";

-- DropTable
DROP TABLE "_GiftCardRedeemedBy";

-- CreateTable
CREATE TABLE "tbl_giftcards_redeemtions" (
    "id" BIGSERIAL NOT NULL,
    "giftCardId" BIGINT NOT NULL,
    "userId" BIGINT NOT NULL,
    "redeemedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_giftcards_redeemtions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_giftcards_redeemtions_giftCardId_userId_key" ON "tbl_giftcards_redeemtions"("giftCardId", "userId");

-- AddForeignKey
ALTER TABLE "tbl_giftcards_redeemtions" ADD CONSTRAINT "tbl_giftcards_redeemtions_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "tbl_giftcards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_giftcards_redeemtions" ADD CONSTRAINT "tbl_giftcards_redeemtions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
