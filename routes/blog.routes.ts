import express from "express";
const router = express.Router();
import Blog from "../controllers/blog.controller";
import { upload } from "../config/multer.config";
import { verifyAdminToken } from "../middlewares/admin_auth";

const uploadFields = [
    { name: "blog_image" },
];

// ################ Blog #################
router.post("/create-blog", verifyAdminToken, Blog.createBlog);
router.post("/update-blog-image", upload.fields(uploadFields), Blog.updateBlogImage); //blog image update
router.put("/get-blog", Blog.getBlog); // read
router.get("/get-blog/:id", Blog.getBlogById); // read by blog id
router.post('/update-blog', verifyAdminToken, Blog.updateBlog); // update
router.post("/delete-multiple-blog", verifyAdminToken, Blog.deleteMultipleBlog);

// ############### Blog Category ############
router.post("/create-blog-category", Blog.createBlogCategory); //create
router.put("/get-blog-category", Blog.getBlogCatgory); // read
router.get("/get-blog-category/:id", Blog.getBlogCategoryById); //read by id
router.post('/update-blog-category', Blog.updateBlogCategory); // update
router.post("/delete-multiple-blog-category", Blog.deleteMultipleBlogCategory); //delete

// ############### Blog Tags ###############
router.post("/create-blog-tag", Blog.createBlogTag); // create
router.put("/get-blog-tag", Blog.getBlogTag); // read
router.get("/get-blog-tag/:id", Blog.getBlogTagById); // read by id
router.post('/update-blog-tag', Blog.updateBlogTag); // update
router.post("/delete-multiple-blog-tag", Blog.deleteMultipleBlogTag);

// client side
router.get("/get-client-blog/:slug", Blog.getBlogBySlug);
router.get('/get-resent-blog', Blog.getResentBlogs);

export default router;