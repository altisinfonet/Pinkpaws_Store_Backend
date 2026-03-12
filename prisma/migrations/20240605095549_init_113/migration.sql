-- DropForeignKey
ALTER TABLE "tbl_order_notes" DROP CONSTRAINT "tbl_order_notes_user_id_fkey";

-- DropIndex
DROP INDEX "tbl_order_notes_order_id_user_id_id_idx";

-- AlterTable
ALTER TABLE "tbl_order_notes" ALTER COLUMN "user_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "tbl_order_notes_order_id_id_idx" ON "tbl_order_notes"("order_id", "id");

-- AddForeignKey
ALTER TABLE "tbl_order_notes" ADD CONSTRAINT "tbl_order_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
