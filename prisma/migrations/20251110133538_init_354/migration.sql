-- CreateTable
CREATE TABLE "tbl_url_shortner" (
    "id" BIGSERIAL NOT NULL,
    "shortCode" TEXT NOT NULL,
    "longUrl" TEXT NOT NULL,
    "clickCount" BIGINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_url_shortner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_url_shortner_shortCode_key" ON "tbl_url_shortner"("shortCode");

-- CreateIndex
CREATE INDEX "tbl_url_shortner_id_shortCode_idx" ON "tbl_url_shortner"("id", "shortCode");
