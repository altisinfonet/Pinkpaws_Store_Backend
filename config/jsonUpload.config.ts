import multer from "multer";
import fs from "fs-extra";
import path from "path";

const firebaseJsonPath = path.join(process.cwd(), "util/firebaseAdminSDK.json");

// Storage Configuration for JSON Upload
const storage2 = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = path.dirname(firebaseJsonPath);
        
        // Ensure 'util' folder exists
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        cb(null, "firebaseAdminSDK.json");
    }
});

// File type filter function (for JSON)
function checkJsonFileType(file: any, cb: any) {
    if (file.mimetype === "application/json") {
        cb(null, true);
    } else {
        cb(new Error("Only JSON files are allowed!"), false);
    }
}

// Multer configuration for JSON file
const json_file_upload = multer({
    storage: storage2,
    fileFilter: (req, file, cb) => {
        checkJsonFileType(file, cb);
    }
});

export default json_file_upload;
