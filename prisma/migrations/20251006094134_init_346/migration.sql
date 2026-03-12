-- CreateTable
CREATE TABLE "tbl_payment_methods" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_payment_methods_pkey" PRIMARY KEY ("id")
);
