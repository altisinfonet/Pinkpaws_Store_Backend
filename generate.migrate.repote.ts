import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';

// Interface for the migration data
export interface MigrationData {
    dataToMigrate: string;
    potentialIssues: string;
}

// Function to generate migration report
export default function generateMigrationReport(data: MigrationData): void {
    let reportText: string = '';

    // Add headers and sections
    reportText += 'Migration Report\n\n';
    reportText += 'Data to be Migrated:\n';
    reportText += '---------------------\n';
    reportText += data.dataToMigrate + '\n\n';

    reportText += 'Potential Issues:\n';
    reportText += '-----------------\n';
    reportText += data.potentialIssues + '\n\n';

    // Generate a unique filename using UUID
    const filename = `products-migration-${uuidv4()}.json`;

    // Get the directory name of the current script
    // const currentDir = path.dirname(new URL(import.meta.url).pathname);
    const currentDir = __dirname;

    // Define the path to the log folder
    const folder = 'log';

    const logFolder_live = path.join(currentDir, '..', folder);
    // local config
    const logFolder = process.env.PRODUCTION ? logFolder_live : path.join('..', folder);

    // Ensure the log folder exists, if not create it
    if (!fs.existsSync(logFolder)) {
        fs.mkdirSync(logFolder);
    }

    // Full path to the log file
    const filePath = path.join(logFolder, filename);

    // Write report to a file
    fs.writeFile(filePath, reportText, (err: NodeJS.ErrnoException | null) => {
        if (err) throw err;
        console.log('>>>>>>>>>Migration report generated successfully!<<<<<<<<<<');
    });
}
