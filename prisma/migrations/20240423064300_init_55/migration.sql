/*
  Warnings:

  - Changed the type of `table_id` on the `tbl_meta_datas` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "tbl_meta_datas" DROP COLUMN "table_id",
ADD COLUMN     "table_id" BIGINT NOT NULL;

-- CreateIndex
CREATE INDEX "tbl_meta_datas_id_table_id_idx" ON "tbl_meta_datas"("id", "table_id");
