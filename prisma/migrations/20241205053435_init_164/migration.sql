-- CreateTable
CREATE TABLE "tbl_faqs" (
    "id" BIGSERIAL NOT NULL,
    "question" TEXT NOT NULL,
    "anwser" TEXT NOT NULL,
    "module_id" BIGINT NOT NULL DEFAULT 1,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_faqs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_faq_module" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "tbl_faq_module_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_faqs_id_idx" ON "tbl_faqs"("id");

-- CreateIndex
CREATE INDEX "tbl_faq_module_id_idx" ON "tbl_faq_module"("id");

-- AddForeignKey
ALTER TABLE "tbl_faqs" ADD CONSTRAINT "tbl_faqs_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "tbl_faq_module"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_faqs" ADD CONSTRAINT "tbl_faqs_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
