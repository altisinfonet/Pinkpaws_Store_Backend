/*
  Warnings:

  - The `backorders` column on the `tbl_products` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "BackorderEnum" AS ENUM ('YES', 'NO');

-- AlterTable
ALTER TABLE "tbl_products" DROP COLUMN "backorders",
ADD COLUMN     "backorders" "BackorderEnum" NOT NULL DEFAULT 'NO';
