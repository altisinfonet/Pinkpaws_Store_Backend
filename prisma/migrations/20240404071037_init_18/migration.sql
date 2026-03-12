-- CreateTable
CREATE TABLE "tbl_testimonials" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "rating" TEXT NOT NULL,
    "customer_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_testimonials_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_testimonials_id_customer_id_idx" ON "tbl_testimonials"("id", "customer_id");

-- AddForeignKey
ALTER TABLE "tbl_testimonials" ADD CONSTRAINT "tbl_testimonials_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
