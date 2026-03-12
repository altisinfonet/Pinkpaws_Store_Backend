/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `tbl_menu_types` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "tbl_menu_types" ADD COLUMN     "code" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_menu_types_code_key" ON "tbl_menu_types"("code");
