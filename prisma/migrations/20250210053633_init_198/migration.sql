-- DropIndex
DROP INDEX "tbl_product_variations_pink_id_key";

-- AlterTable
ALTER TABLE "tbl_product_variations" ALTER COLUMN "pink_id" DROP NOT NULL;
