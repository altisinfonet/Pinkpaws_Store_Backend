-- CreateTable
CREATE TABLE "tbl_newsletter_emails" (
    "id" BIGSERIAL NOT NULL,
    "email" TEXT NOT NULL,

    CONSTRAINT "tbl_newsletter_emails_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_newsletter_emails_email_key" ON "tbl_newsletter_emails"("email");

-- CreateIndex
CREATE INDEX "tbl_newsletter_emails_id_email_idx" ON "tbl_newsletter_emails"("id", "email");
