-- CreateTable
CREATE TABLE "tbl_contact_us" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,

    CONSTRAINT "tbl_contact_us_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_contact_us_id_idx" ON "tbl_contact_us"("id");
