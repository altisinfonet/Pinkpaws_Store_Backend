-- CreateTable
CREATE TABLE "tbl_blogs" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "slug" VARCHAR(150) NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "tbl_blogs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_blog_images" (
    "id" BIGSERIAL NOT NULL,
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "src" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "alt" TEXT,
    "blog_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_blog_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_blog_categories" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "parent" BIGINT,
    "description" TEXT,
    "image" TEXT,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_blog_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_blog_tags" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_blog_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_blogToblogCategory" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateTable
CREATE TABLE "_blogToblogTags" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_blogs_slug_key" ON "tbl_blogs"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_blog_categories_slug_key" ON "tbl_blog_categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_blog_tags_slug_key" ON "tbl_blog_tags"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "_blogToblogCategory_AB_unique" ON "_blogToblogCategory"("A", "B");

-- CreateIndex
CREATE INDEX "_blogToblogCategory_B_index" ON "_blogToblogCategory"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_blogToblogTags_AB_unique" ON "_blogToblogTags"("A", "B");

-- CreateIndex
CREATE INDEX "_blogToblogTags_B_index" ON "_blogToblogTags"("B");

-- AddForeignKey
ALTER TABLE "tbl_blog_images" ADD CONSTRAINT "tbl_blog_images_blog_id_fkey" FOREIGN KEY ("blog_id") REFERENCES "tbl_blogs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_blog_categories" ADD CONSTRAINT "tbl_blog_categories_parent_fkey" FOREIGN KEY ("parent") REFERENCES "tbl_blog_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_blog_categories" ADD CONSTRAINT "tbl_blog_categories_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_blog_tags" ADD CONSTRAINT "tbl_blog_tags_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_blogToblogCategory" ADD CONSTRAINT "_blogToblogCategory_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_blogToblogCategory" ADD CONSTRAINT "_blogToblogCategory_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_blog_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_blogToblogTags" ADD CONSTRAINT "_blogToblogTags_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_blogToblogTags" ADD CONSTRAINT "_blogToblogTags_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_blog_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;
