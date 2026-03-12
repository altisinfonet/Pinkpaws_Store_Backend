import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';

// Define log data interface
interface LogData {
    page: any;
    loop_no: any;
    pink_id: any;
    categoriesIds: any[];
    slug: any;
    metadata: any;
    filter: {
        success: boolean;
        error: boolean;
        no_relation_found: boolean;
    };
    _id: any;
    __v: any;
}

// Function to generate a log file
const generateLogFile = (logData: any[], sub_folder_name?: string, file_name?: string) => {
    // Generate a unique filename using UUID
    const filename = `${file_name ? file_name : uuidv4()}.json`;

    // Get the directory name of the current script
    // const currentDir = path.dirname(new URL(import.meta.url).pathname);
    const currentDir = __dirname;

    // Define the path to the log folder
    const folder = sub_folder_name ? `log/${sub_folder_name}` : 'log';
    // live config
    const logFolder_live = path.join(currentDir, '..', folder);
    // local config
    const logFolder = process.env.PRODUCTION ? logFolder_live : path.join('..', folder);

    // Ensure the log folder exists, if not create it
    if (!fs.existsSync(logFolder)) {
        fs.mkdirSync(logFolder);
    }

    // Full path to the log file
    const filePath = path.join(logFolder, filename);

    // Convert log data to JSON format
    const jsonData = JSON.stringify(logData, null, 2); // Indent with 2 spaces for readability

    // Write JSON data to the log file
    fs.writeFile(filePath, jsonData, (err) => {
        if (err) {
            // console.error('Error writing log file:', err);
        } else {
            // console.log(`Log file "${filename}" created successfully in log folder.`);
        }
    });

    return logFolder+"/"+filename;
};

export default generateLogFile
