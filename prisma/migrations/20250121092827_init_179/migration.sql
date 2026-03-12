/*
  Warnings:

  - You are about to drop the column `metadata` on the `tbl_user_settings` table. All the data in the column will be lost.
  - Added the required column `user_setting_category_id` to the `tbl_user_settings` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "tbl_user_settings_user_id_key";

-- AlterTable
ALTER TABLE "tbl_user_settings" DROP COLUMN "metadata",
ADD COLUMN     "user_setting_category_id" BIGINT NOT NULL;

-- CreateTable
CREATE TABLE "tbl_user_setting_categories" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "parent" BIGINT,

    CONSTRAINT "tbl_user_setting_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_user_setting_categories_key_key" ON "tbl_user_setting_categories"("key");

-- AddForeignKey
ALTER TABLE "tbl_user_setting_categories" ADD CONSTRAINT "tbl_user_setting_categories_parent_fkey" FOREIGN KEY ("parent") REFERENCES "tbl_user_setting_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_user_settings" ADD CONSTRAINT "tbl_user_settings_user_setting_category_id_fkey" FOREIGN KEY ("user_setting_category_id") REFERENCES "tbl_user_setting_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
