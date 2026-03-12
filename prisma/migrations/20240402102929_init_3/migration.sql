-- AlterTable
ALTER TABLE "tbl_order_product_lookups" ALTER COLUMN "tax_amount" DROP NOT NULL,
ALTER COLUMN "shipping_tax_amount" DROP NOT NULL;
