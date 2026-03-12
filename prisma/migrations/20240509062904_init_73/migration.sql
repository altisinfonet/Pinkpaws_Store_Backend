-- CreateTable
CREATE TABLE "pp_wopl_saved_search" (
    "id" BIGSERIAL NOT NULL,
    "searchterm" TEXT,
    "searchcount" INTEGER NOT NULL DEFAULT 1,
    "reg_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ses_id" TEXT,
    "userid" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "pp_wopl_saved_search_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pp_wopl_saved_search_reg_date_userid_ses_id_idx" ON "pp_wopl_saved_search"("reg_date", "userid", "ses_id");
