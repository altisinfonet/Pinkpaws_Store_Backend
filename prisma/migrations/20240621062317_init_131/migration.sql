-- CreateEnum
CREATE TYPE "WishListType" AS ENUM ('WISHLIST', 'SAVEFORLATER');

-- AlterTable
ALTER TABLE "tbl_user_wish_lists" ADD COLUMN     "list_type" "WishListType" NOT NULL DEFAULT 'WISHLIST';
