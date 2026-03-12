-- AlterTable
ALTER TABLE "tbl_theam_options" ALTER COLUMN "office_address" DROP NOT NULL,
ALTER COLUMN "office_phone" DROP NOT NULL,
ALTER COLUMN "office_emial" DROP NOT NULL,
ALTER COLUMN "site_logo" DROP NOT NULL,
ALTER COLUMN "site_name" DROP NOT NULL,
ALTER COLUMN "support_days" DROP NOT NULL,
ALTER COLUMN "support_time_start" DROP NOT NULL,
ALTER COLUMN "support_time_end" DROP NOT NULL,
ALTER COLUMN "support_phone" DROP NOT NULL,
ALTER COLUMN "support_email" DROP NOT NULL,
ALTER COLUMN "links" DROP NOT NULL;
