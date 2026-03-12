/*
  Warnings:

  - You are about to drop the `tbl_activity_sstatus` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_giftcards" DROP CONSTRAINT "tbl_giftcards_status_id_fkey";

-- DropTable
DROP TABLE "tbl_activity_sstatus";

-- CreateTable
CREATE TABLE "tbl_activity_status" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_activity_status_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_giftcards" ADD CONSTRAINT "tbl_giftcards_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_activity_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
