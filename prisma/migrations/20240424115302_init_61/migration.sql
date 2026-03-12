-- CreateTable
CREATE TABLE "tbl_popular_searches" (
    "id" BIGSERIAL NOT NULL,
    "search_key" TEXT NOT NULL,
    "user_agent" TEXT NOT NULL,
    "ip_address" TEXT NOT NULL,

    CONSTRAINT "tbl_popular_searches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_popular_searches_id_idx" ON "tbl_popular_searches"("id");
