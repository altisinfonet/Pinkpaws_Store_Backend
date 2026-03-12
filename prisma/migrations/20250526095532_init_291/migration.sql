/*
  Warnings:

  - You are about to drop the column `pincodes` on the `tbl_biker_delivery_pincode` table. All the data in the column will be lost.
  - You are about to drop the `tbl_non_delivery_pincode` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `pincode` to the `tbl_biker_delivery_pincode` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "tbl_non_delivery_pincode" DROP CONSTRAINT "tbl_non_delivery_pincode_store_location_id_fkey";

-- AlterTable
ALTER TABLE "tbl_biker_delivery_pincode" DROP COLUMN "pincodes",
ADD COLUMN     "pincode" TEXT NOT NULL;

-- DropTable
DROP TABLE "tbl_non_delivery_pincode";
