-- CreateTable
CREATE TABLE "APICLIENT" (
    "id" BIGSERIAL NOT NULL,
    "api_key" TEXT NOT NULL,
    "api_secret" TEXT NOT NULL,

    CONSTRAINT "APICLIENT_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "APICLIENT_api_key_idx" ON "APICLIENT"("api_key");

-- CreateIndex
CREATE UNIQUE INDEX "APICLIENT_api_key_api_secret_key" ON "APICLIENT"("api_key", "api_secret");
