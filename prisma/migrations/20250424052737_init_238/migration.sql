-- CreateTable
CREATE TABLE "tbl_order_awb_numbers" (
    "id" BIGSERIAL NOT NULL,
    "order_id" BIGINT NOT NULL,
    "dimension_unit" TEXT NOT NULL,
    "length" DOUBLE PRECISION NOT NULL,
    "height" DOUBLE PRECISION NOT NULL,
    "width" DOUBLE PRECISION NOT NULL,
    "weight_unit" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,
    "service_type" TEXT,
    "awb_number" TEXT,
    "num_pieces" INTEGER,
    "price" TEXT,
    "customer_code" TEXT,
    "load_type" TEXT,
    "consignment_type" TEXT,
    "commodity_id" TEXT,
    "reference_number" TEXT,

    CONSTRAINT "tbl_order_awb_numbers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_order_awb_numbers_id_idx" ON "tbl_order_awb_numbers"("id");

-- AddForeignKey
ALTER TABLE "tbl_order_awb_numbers" ADD CONSTRAINT "tbl_order_awb_numbers_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
