/*
  Warnings:

  - Added the required column `status_id` to the `tbl_giftcards` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_giftcards" ADD COLUMN     "status_id" BIGINT NOT NULL;

-- CreateTable
CREATE TABLE "tbl_activity_sstatus" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_activity_sstatus_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_giftcards" ADD CONSTRAINT "tbl_giftcards_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_activity_sstatus"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
