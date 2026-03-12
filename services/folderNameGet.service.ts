import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the current file URL and then derive the directory path
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// Set the path to the prs-front/pages directory
const pagesDir = path.join(__dirname, '../../pps-front-end/src/templates');

function getAllFolders(dir: string, allFolders: string[] = []): string[] {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            allFolders.push(fullPath);
            getAllFolders(fullPath, allFolders);
        }
    });

    return allFolders;
}

function filterFolders(folders: string[], excludePatterns: RegExp[]): string[] {
    return folders.filter(folder =>
        !excludePatterns.some(pattern => pattern.test(path.relative(pagesDir, folder)))
    );
}

// Generate the display name from folder name
function generateDisplayName(folderName: string): string {
    return folderName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

const extractTemplateName = (filePath: any) => {
    const content = fs.readFileSync(filePath, 'utf-8');
    const match = content.match(/\/\* template name:\s*(.+?)\s*\*\//i);
    return match ? match[1].trim() : null;
};

function getFolderName(): { value: string; name: string }[] {
    const allFolders: string[] = getAllFolders(pagesDir);

    // Define exclusion patterns
    const excludePatterns = [/^admin/, /^api$/];

    const filteredFolders = filterFolders(allFolders, excludePatterns);

    // Create the actionArray
    // const actionArray = filteredFolders.map(folder => {
    //     const relativePath = path.relative(pagesDir, folder);
    //     return { value: relativePath.toLowerCase(), name: `${generateDisplayName(relativePath)} Template` };
    // });

    const actionArray = filteredFolders.map(folder => {
        const files = fs.readdirSync(folder);
        let templateName = 'Unknown Template';

        for (const file of files) {
            const filePath = path.join(folder, file);
            if (fs.statSync(filePath).isFile()) {
                const extractedName = extractTemplateName(filePath);
                if (extractedName) {
                    templateName = extractedName;
                    break;
                }
            }
        }

        const relativePath = path.relative(pagesDir, folder);
        return { value: relativePath.toLowerCase(), name: `${templateName}` };
    });

    // Add the default entry
    actionArray.unshift({ value: "default", name: "Full Width" });
    actionArray.unshift({ value: "home_page", name: "Home Page" });

    return actionArray;
}

// Export the service function
export { getFolderName };
