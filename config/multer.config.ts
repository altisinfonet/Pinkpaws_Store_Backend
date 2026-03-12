import { v4 as uuidv4 } from 'uuid';
import multer, { FileFilterCallback } from 'multer';
import fs from "fs-extra";
import path from "path";
import { service_error } from '../_helpers/response.helper';

// Define type for Express Request with Multer File object
interface MulterRequest extends Request {
    file: Express.Multer.File; // This is important to access file properties later on
}

// // storage config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {

        // Check if the folder exists
        if (!fs.existsSync(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH!}`)) {
            // Create the folder if it doesn't exist
            fs.mkdirSync(`${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH!}`, { recursive: true });
        }
        cb(null, `${process.env.IMAGE_PATH}/${process.env.IMAGE_TEMP_PATH!}`);
    },
    filename: (req, file, cb) => {
        let ext = path.extname(file.originalname);
        if (file.originalname == 'blob') {
            ext = '.' + file.mimetype.split("/")[1];
        }
        cb(null, `${uuidv4()}-${ext}`);
    }
});

// function checkFileType(file: any, cb: any) {
//     // Allowed filetypes
//     const filetypes = /jpeg|jpg|png|webp/;
//     // Check extname
//     const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
//     // Check mime
//     const mimetype = filetypes.test(file.mimetype);

//     if (mimetype && extname) {
//         return cb(null, true);
//     } else {
//         cb('Error: Images only! (jpeg/jpg/png/webp)', false);
//     }
// }

function checkFileType(file: Express.Multer.File, cb: multer.FileFilterCallback) {
    const allowedExts = ['.jpeg', '.jpg', '.png', '.webp'];
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    const extname = allowedExts.includes(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedMimes.includes(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        return cb(new Error('Only JPEG, JPG, PNG, and WEBP images are allowed!'));
    }
}

const upload = multer({
    storage: storage,
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    },
    limits: {
        fileSize: 1 * 1024 * 1024
    }
});

const excelStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = `${process.env.FILE_UPLOAD_PATH}`;
        console.log("uploadPath++++++++", uploadPath);

        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        let ext = path.extname(file.originalname);
        console.log("ext++++++++", ext);

        if (file.originalname == 'blob') {
            ext = '.' + file.mimetype.split("/")[1];
        }
        cb(null, `${uuidv4()}-${ext}`);
    }
    // filename: (req, file, cb) => {
    //     const ext = path.extname(file.originalname);
    //     cb(null, `${uuidv4()}${ext}`);
    // }
});

function checkExcelFileType(file: any, cb: any) {
    try {
        const filetypes = /xlsx|xls|csv/;

        console.log("file.originalname---->>>>", file.originalname);

        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        console.log("extname", extname);

        const mimetype = file.mimetype === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
            file.mimetype === "application/vnd.ms-excel" ||
            file.mimetype === "text/csv";
        // const mimetype = filetypes.test(file.mimetype);
        if (extname && mimetype) {
            return cb(null, true);
        } else {
            cb('Only Excel (.xlsx, .xls) or CSV (.csv) files are allowed!', false);
        }
    } catch (error) {
        return service_error(error)
    }

}

const uploadExcel = multer({
    storage: excelStorage,
    fileFilter: function (req, file, cb) {
        checkExcelFileType(file, cb);
    }
});


export { upload, uploadExcel };