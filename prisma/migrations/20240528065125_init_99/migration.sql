/*
  Warnings:

  - You are about to drop the column `name` on the `tbl_blogs` table. All the data in the column will be lost.
  - Added the required column `title` to the `tbl_blogs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_blogs" DROP COLUMN "name",
ADD COLUMN     "title" VARCHAR(150) NOT NULL;
