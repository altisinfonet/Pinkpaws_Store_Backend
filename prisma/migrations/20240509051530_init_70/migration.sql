/*
  Warnings:

  - Added the required column `user_id` to the `tbl_wallet_transactions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_wallet_transactions" ADD COLUMN     "user_id" BIGINT NOT NULL;
