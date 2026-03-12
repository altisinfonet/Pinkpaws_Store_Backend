-- CreateTable
CREATE TABLE "tbl_order_device" (
    "id" BIGSERIAL NOT NULL,
    "order_id" BIGINT NOT NULL,
    "device_type" TEXT NOT NULL,
    "os_name" TEXT NOT NULL,
    "browser_name" TEXT NOT NULL,
    "browser_version" TEXT NOT NULL,
    "user_agent" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_order_device_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_order_device_id_idx" ON "tbl_order_device"("id");

-- AddForeignKey
ALTER TABLE "tbl_order_device" ADD CONSTRAINT "tbl_order_device_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
