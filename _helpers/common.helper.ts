import fs from 'fs-extra';
import { __error, service_error, service_success } from './response.helper';
import sharp from 'sharp';
import crypto from 'crypto';
import path from 'path';
import CryptoJS from "crypto-js";
import prisma from '../util/prisma_client';
import { Request, Response, NextFunction } from "express";
import multer from "multer";
var itoa64 = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
import handlebars from "handlebars";

const logDir = path.join(__dirname, 'logs');
/**
 * Move file functionality
 */

export const fileMove = (sourceDirectory: string, destinationDirectory: string) => {
    // if (!fs.existsSync(`./uploads/${folder_name}`)) {
    //     fs.mkdirSync(`./uploads/${folder_name}`, { recursive: true });
    // }

    fs.readdir(sourceDirectory, (err, files) => {
        if (err) {
            console.error('Error reading source directory:', err);
            // throw new Error(err);
        }


        files.forEach(file => {
            const sourcePath = `${sourceDirectory}/${file}`;
            const destinationPath = `${destinationDirectory}/${file}`;

            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${file}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });
        });
    });
}

export const fileMoveDirectly = (sourceDirectory: string, destinationDirectory: string, newfolder?: string) => {
    if (newfolder && !fs.existsSync(`./uploads/${newfolder}`)) {
        fs.mkdirSync(`./uploads/${newfolder}`, { recursive: true });
    }
    fs.move(sourceDirectory, destinationDirectory, err => {
        if (err) {
            console.error(`Error moving file ${sourceDirectory}:`, err);
        } else {
            console.log(`File moved successfully`);
        }
    });
}

/**
 * Copy file functionality
 */

export const fileCopy = (sourceDirectory: string, destinationDirectory: string) => {
    // if (!fs.existsSync(`./uploads/${folder_name}`)) {
    //     fs.mkdirSync(`./uploads/${folder_name}`, { recursive: true });
    // }

    fs.readdir(sourceDirectory, (err, files) => {
        if (err) {
            console.error('Error reading source directory:', err);
            // throw new Error(err);
        }


        files.forEach(file => {
            const sourcePath = `${sourceDirectory}/${file}`;
            const destinationPath = `${destinationDirectory}/${file}`;

            fs.copy(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${file}:`, err);
                } else {
                    console.log(`File copied successfully`);
                }
            });
        });
    });
}

export const product_image_move = (sourceDirectory: string, destinationDirectory: string, files: any, product_id: number) => {
    try {
        let res = false;

        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        if (files?.product_image?.length) {
            const fileName = files?.product_image[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${product_id}/${fileName}`;
            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });
        }

        if (files?.product_gallery_image?.length) {
            for (let file of files?.product_gallery_image) {
                const fileName = file.filename;
                const sourcePath = `${sourceDirectory}/${fileName}`;
                const destinationPath = `${destinationDirectory}/${product_id}/${fileName}`;
                fs.move(sourcePath, destinationPath, err => {
                    if (err) {
                        console.error(`Error moving file ${fileName}:`, err);
                        res = false;
                    } else {
                        console.log(`File moved successfully`);
                        res = true;
                    }
                });
            }
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }

    // fs.readdir(sourceDirectory, (err, files) => {
    //     if (err) {
    //         console.error('Error reading source directory:', err);
    //         // throw new Error(err);
    //     }


    //     files.forEach(file => {
    //         const sourcePath = `${sourceDirectory}/${file}`;
    //         const destinationPath = `${destinationDirectory}/${file}`;

    //         fs.move(sourcePath, destinationPath, err => {
    //             if (err) {
    //                 console.error(`Error moving file ${file}:`, err);
    //             } else {
    //                 console.log(`File moved successfully`);
    //             }
    //         });
    //     });
    // });
}

export const product_downloadable_file_move = (sourceDirectory: string, destinationDirectory: string, files: any, product_id: number) => {
    try {
        let res = false;

        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        if (files?.downloadable_files?.length) {
            for (let file of files?.downloadable_files) {
                const fileName = file.filename;
                const sourcePath = `${sourceDirectory}/${fileName}`;
                const destinationPath = `${destinationDirectory}/${product_id}/${fileName}`;
                fs.move(sourcePath, destinationPath, err => {
                    if (err) {
                        console.error(`Error moving file ${fileName}:`, err);
                        res = false;
                    } else {
                        console.log(`File moved successfully`);
                        res = true;
                    }
                });
            }
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }

    // fs.readdir(sourceDirectory, (err, files) => {
    //     if (err) {
    //         console.error('Error reading source directory:', err);
    //         // throw new Error(err);
    //     }


    //     files.forEach(file => {
    //         const sourcePath = `${sourceDirectory}/${file}`;
    //         const destinationPath = `${destinationDirectory}/${file}`;

    //         fs.move(sourcePath, destinationPath, err => {
    //             if (err) {
    //                 console.error(`Error moving file ${file}:`, err);
    //             } else {
    //                 console.log(`File moved successfully`);
    //             }
    //         });
    //     });
    // });
}

export const product_file_move = (sourceDirectory: string, destinationDirectory: string, files: any) => {
    try {
        let res = false;

        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        if (files?.product_image?.length) {
            const fileName = files?.product_image[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;
            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });
        }

        if (files?.product_gallery_image?.length) {
            for (let file of files?.product_gallery_image) {
                const fileName = file.filename;
                const sourcePath = `${sourceDirectory}/${fileName}`;
                const destinationPath = `${destinationDirectory}/${fileName}`;
                fs.move(sourcePath, destinationPath, err => {
                    if (err) {
                        console.error(`Error moving file ${fileName}:`, err);
                        res = false;
                    } else {
                        console.log(`File moved successfully`);
                        res = true;
                    }
                });
            }
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }

    // fs.readdir(sourceDirectory, (err, files) => {
    //     if (err) {
    //         console.error('Error reading source directory:', err);
    //         // throw new Error(err);
    //     }


    //     files.forEach(file => {
    //         const sourcePath = `${sourceDirectory}/${file}`;
    //         const destinationPath = `${destinationDirectory}/${file}`;

    //         fs.move(sourcePath, destinationPath, err => {
    //             if (err) {
    //                 console.error(`Error moving file ${file}:`, err);
    //             } else {
    //                 console.log(`File moved successfully`);
    //             }
    //         });
    //     });
    // });
}

export const user_review_file_move = (sourceDirectory: string, destinationDirectory: string, files: any) => {
    try {
        let res = false;

        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        if (files?.review_images?.length) {
            const fileName = files?.review_images[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;
            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }
}



export const remove_product_image = (folderPath: string, fileName: string) => {
    try {
        const filePath = path.join(folderPath, fileName);

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`Image Deleted: ${filePath}`);
        } else {
            console.log(`File not found: ${filePath}`);
        }
    } catch (error) {
        console.error('Error deleting image:', error);
    }
}

export const product_file_delete = (destinationDirectory: string, file: { deleteImage: string }) => {
    // old_product_image_name: 'uploads/products/fd3e09c8-b570-49c8-a9f9-f039cbe52099-.png',
    // old_product_gallery_image_names: [
    //   'uploads/products/614ea7da-9828-4ab7-a35a-92f86d7f7099-.png',
    //   'uploads/products/2fe6f97f-bdbe-45a5-933e-4a1ae2df0d2a-.png'
    // ],

    try {
        const directory = `${destinationDirectory}/${file?.deleteImage}`
        fs.remove(directory, (err) => {
            if (err) {
                console.error('Error deleting file:', err);
            } else {
                console.log('File deleted successfully', file);
            }
        });
    } catch (error) {
        console.log('error: ', error)
    }


    // if (files?.old_product_gallery_image_names?.length) {
    //     for (let file of files?.old_product_gallery_image_names) {
    //         const fileName = file;
    //         const directory = `${destinationDirectory}/${fileName}`
    //         fs.remove(directory, (err) => {
    //             if (err) {
    //                 console.error('Error deleting file:', err);
    //             } else {
    //                 console.log('File deleted successfully', fileName);
    //             }
    //         });
    //     }
    // }

}

export const product_downloadable_file_delete = (destinationDirectory: string, file: { deleteDownloadableFile: string }) => {
    // old_product_image_name: 'uploads/products/fd3e09c8-b570-49c8-a9f9-f039cbe52099-.png',
    // old_product_gallery_image_names: [
    //   'uploads/products/614ea7da-9828-4ab7-a35a-92f86d7f7099-.png',
    //   'uploads/products/2fe6f97f-bdbe-45a5-933e-4a1ae2df0d2a-.png'
    // ],

    try {
        const directory = `${destinationDirectory}/${file?.deleteDownloadableFile}`
        fs.remove(directory, (err) => {
            if (err) {
                console.error('Error deleting file:', err);
            } else {
                console.log('File deleted successfully', file);
            }
        });
    } catch (error) {
        console.log('error: ', error)
    }


    // if (files?.old_product_gallery_image_names?.length) {
    //     for (let file of files?.old_product_gallery_image_names) {
    //         const fileName = file;
    //         const directory = `${destinationDirectory}/${fileName}`
    //         fs.remove(directory, (err) => {
    //             if (err) {
    //                 console.error('Error deleting file:', err);
    //             } else {
    //                 console.log('File deleted successfully', fileName);
    //             }
    //         });
    //     }
    // }

}
// fs.readdir(sourceDirectory, (err, files) => {
//     if (err) {
//         console.error('Error reading source directory:', err);
//         // throw new Error(err);
//     }


//     files.forEach(file => {
//         const sourcePath = `${sourceDirectory}/${file}`;
//         const destinationPath = `${destinationDirectory}/${file}`;

//         fs.move(sourcePath, destinationPath, err => {
//             if (err) {
//                 console.error(`Error moving file ${file}:`, err);
//             } else {
//                 console.log(`File moved successfully`);
//             }
//         });
//     });
// });

export const product_category_file_move = (sourceDirectory: string, destinationDirectory: string, file: any) => {
    try {
        let res = false;

        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        if (file?.filename != '') {
            const fileName = file?.filename;
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;
            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }
}

export const product_category_file_delete = (destinationDirectory: string, file: { deleteImage: string }) => {
    const directory = `${destinationDirectory}/${file?.deleteImage}`
    fs.remove(directory, (err) => {
        if (err) {
            console.error('Error deleting file:', err);
        } else {
            console.log('File deleted successfully', file);
        }
    });
}

export const file_move = (sourceDirectory: string, destinationDirectory: string, file: any) => {
    try {
        let res = false;

        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        if (file?.filename != '') {
            const fileName = file?.filename;
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;
            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }
}

export const file_delete = (destinationDirectory: string, file: { deleteImage: string }) => {
    const directory = `${destinationDirectory}/${file?.deleteImage}`

    console.log('dirrrrrrrrrrrrrrrr:: ', directory)
    fs.remove(directory, (err) => {
        if (err) {
            console.error('Error deleting file:', err);
        } else {
            console.log('File deleted successfully', file);
        }
    });
}

export const crop_image = async (left: number, top: number, width: number, height: number, sourcePath: string, destinationPath: string) => {
    try {
        // Perform cropping using sharp
        const response = await sharp(sourcePath)
            .extract({ left, top, width, height })
            .toFile(destinationPath);

        return response;
    } catch (error) {
        console.error('Error cropping image:', error);
    }
}

export const cropMiddleOfImage = async (inputPath: string, outputPath: string, cropWidth: number, cropHeight: number) => {
    try {
        // Read image metadata to get dimensions
        const metadata = await sharp(inputPath).metadata();
        const originalWidth = metadata.width;
        const originalHeight = metadata.height;

        // Calculate crop dimensions centered in the image
        let left = Math.max(0, Math.floor((originalWidth! - cropWidth) / 2));
        let top = Math.max(0, Math.floor((originalHeight! - cropHeight) / 2));

        // Adjust crop dimensions if they exceed original image size
        if (cropWidth > originalWidth!) {
            cropWidth = originalWidth!;
            left = 0; // Reset left position if width is adjusted
        }
        if (cropHeight > originalHeight!) {
            cropHeight = originalHeight!;
            top = 0; // Reset top position if height is adjusted
        }

        // Perform cropping using sharp
        const response = await sharp(inputPath)
            .extract({ left, top, width: cropWidth, height: cropHeight })
            .toFile(outputPath);

        console.log('Image cropped and saved successfully');
        return response;

    } catch (error) {
        console.error('Error cropping image:', error);
    }
}

export const cropImageWithAspectRatio = async (inputPath: string, outputPath: string, targetWidth: number, targetHeight: number) => {
    try {
        // Read image metadata to get dimensions
        const metadata = await sharp(inputPath).metadata();
        const originalWidth = metadata.width;
        const originalHeight = metadata.height;

        // Calculate aspect ratios
        const aspectRatio = originalWidth! / originalHeight!;
        let cropWidth, cropHeight;

        // Determine crop dimensions based on target width or height
        if (targetWidth) {
            cropWidth = Math.min(originalWidth!, targetWidth);
            cropHeight = Math.round(cropWidth / aspectRatio);
        } else if (targetHeight) {
            cropHeight = Math.min(originalHeight!, targetHeight);
            cropWidth = Math.round(cropHeight * aspectRatio);
        } else {
            throw new Error('Either targetWidth or targetHeight must be provided');
        }

        // Calculate position to center crop area
        const left = Math.max(0, Math.floor((originalWidth! - cropWidth) / 2));
        const top = Math.max(0, Math.floor((originalHeight! - cropHeight) / 2));


        // Perform cropping using sharp
        const res = await sharp(inputPath)
            .extract({ left, top, width: cropWidth, height: cropHeight })
            .toFile(outputPath);

        console.log('Image cropped and saved successfully');
        return res;
    } catch (error) {
        console.error('Error cropping image:', error);
    }
}

export const image_delete = (destinationDirectory: string, file: { deleteImage: string }) => {
    // old_product_image_name: 'uploads/products/fd3e09c8-b570-49c8-a9f9-f039cbe52099-.png',
    // old_product_gallery_image_names: [
    //   'uploads/products/614ea7da-9828-4ab7-a35a-92f86d7f7099-.png',
    //   'uploads/products/2fe6f97f-bdbe-45a5-933e-4a1ae2df0d2a-.png'
    // ],

    try {
        const directory = `${destinationDirectory}/${file?.deleteImage}`
        fs.remove(directory, (err) => {
            if (err) {
                console.error('Error deleting file:', err);
            } else {
                console.log('File deleted successfully', file);
            }
        });
    } catch (error) {
        console.log('error: ', error)
    }


    // if (files?.old_product_gallery_image_names?.length) {
    //     for (let file of files?.old_product_gallery_image_names) {
    //         const fileName = file;
    //         const directory = `${destinationDirectory}/${fileName}`
    //         fs.remove(directory, (err) => {
    //             if (err) {
    //                 console.error('Error deleting file:', err);
    //             } else {
    //                 console.log('File deleted successfully', fileName);
    //             }
    //         });
    //     }
    // }

}

// export const home_banner_file_move = async (sourceDirectory: string, destinationDirectory: string, files: any) => {
//     try {
//         let res = false;
//         if (!fs.existsSync(`${sourceDirectory}`)) {
//             fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
//         }

//         // Define crop dimensions and other options


//         if (files?.large_image_device?.length) {
//             const fileName = files?.large_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;


//             // Get the path to the uploaded file
//             const imagePath = files?.large_image_device[0].path;

//             const left = 0;
//             const top = 0;
//             const width = 1920;
//             const height = 600;

//             // const rs = await crop_image(left, top, width, height, imagePath, destinationPath);
//             // const rs = await cropMiddleOfImage(imagePath, destinationPath, width, height);
//             const rs = await cropMiddleOfImage(imagePath, destinationPath, width, height);


//             if (rs && rs?.size) {
//                 // Delete the original image after cropping
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }
//             // fs.move(sourcePath, destinationPath, err => {
//             //     if (err) {
//             //         console.error(`Error moving file ${fileName}:`, err);
//             //     } else {
//             //         console.log(`File moved successfully`);
//             //     }
//             // });
//         }

//         if (files?.medium_image_device?.length) {
//             const fileName = files?.medium_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;

//             const left = 0;
//             const top = 0;
//             const width = 820;
//             const height = 708;

//             const rs = await cropMiddleOfImage(sourcePath, destinationPath, width, height);

//             if (rs && rs?.size) {
//                 // Delete the original image after cropping
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }
//             // fs.move(sourcePath, destinationPath, err => {
//             //     if (err) {
//             //         console.error(`Error moving file ${fileName}:`, err);
//             //     } else {
//             //         console.log(`File moved successfully`);
//             //     }
//             // });
//         }

//         if (files?.small_image_device?.length) {
//             const fileName = files?.small_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;

//             const left = 0;
//             const top = 0;
//             const width = 532;
//             const height = 720;

//             const rs = await cropMiddleOfImage(sourcePath, destinationPath, width, height);

//             if (rs && rs?.size) {
//                 // Delete the original image after cropping
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }
//             // fs.move(sourcePath, destinationPath, err => {
//             //     if (err) {
//             //         console.error(`Error moving file ${fileName}:`, err);
//             //     } else {
//             //         console.log(`File moved successfully`);
//             //     }
//             // });
//         }

//         return service_success(res);
//     } catch (error) {
//         return service_error(error)
//     }
// }

export const home_banner_file_delete = (destinationDirectory: string, file: { deleteImage: string }) => {
    try {
        const directory = `${destinationDirectory}/${file?.deleteImage}`
        fs.remove(directory, (err) => {
            if (err) {
                console.error('Error deleting file:', err);
            } else {
                console.log('File deleted successfully', file);
            }
        });
    } catch (error) {
        console.log('error: ', error)
    }
}

// export const seller_banner_file_move = async (sourceDirectory: string, destinationDirectory: string, files: any) => {
//     try {
//         let res = false;

//         if (!fs.existsSync(`${sourceDirectory}`)) {
//             fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
//         }

//         if (files?.large_image_device?.length) {
//             const fileName = files?.large_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;

//             // Get the path to the uploaded file
//             const imagePath = files?.large_image_device[0].path;

//             const left = 0;
//             const top = 0;
//             const width = 1920;
//             const height = 600;


//             const rs = await cropMiddleOfImage(imagePath, destinationPath, width, height);


//             if (rs && rs?.size) {
//                 // Delete the original image after cropping
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }
//             // fs.move(sourcePath, destinationPath, err => {
//             //     if (err) {
//             //         console.error(`Error moving file ${fileName}:`, err);
//             //     } else {
//             //         console.log(`File moved successfully`);
//             //     }
//             // });
//         }

//         if (files?.medium_image_device?.length) {
//             const fileName = files?.medium_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;

//             const left = 0;
//             const top = 0;
//             const width = 820;
//             const height = 708;

//             const rs = await cropMiddleOfImage(sourcePath, destinationPath, width, height);

//             if (rs && rs?.size) {
//                 // Delete the original image after cropping
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }

//             // fs.move(sourcePath, destinationPath, err => {
//             //     if (err) {
//             //         console.error(`Error moving file ${fileName}:`, err);
//             //     } else {
//             //         console.log(`File moved successfully`);
//             //     }
//             // });
//         }

//         if (files?.small_image_device?.length) {
//             const fileName = files?.small_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;

//             const left = 0;
//             const top = 0;
//             const width = 532;
//             const height = 720;

//             const rs = await cropMiddleOfImage(sourcePath, destinationPath, width, height);

//             if (rs && rs?.size) {
//                 // Delete the original image after cropping
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }
//             // fs.move(sourcePath, destinationPath, err => {
//             //     if (err) {
//             //         console.error(`Error moving file ${fileName}:`, err);
//             //     } else {
//             //         console.log(`File moved successfully`);
//             //     }
//             // });
//         }

//         return service_success(res);
//     } catch (error) {
//         return service_error(error)
//     }
// }

export const checkDirectoryOrNot = async (path: string) => {
    const stat = await fs.stat(path);
    if (stat.isDirectory()) {
        return {
            status: true,
            title: 'directory'
        }
    } else {
        return {
            status: false,
            title: 'file'
        }
    }

}

// Function to save buffer image to a file
export function saveBufferImageToFolder(imageBuffer: any, folderPath: string, fileName: string) {
    // Construct the full path where the image will be saved
    const fullPath = `${folderPath}/${fileName}`;

    // Write the buffer to the file
    fs.writeFile(fullPath, imageBuffer, (err: any) => {
        if (err) {
            console.error('Error saving image:', err);
        } else {
            console.log('Image saved successfully:', fullPath);
        }
    });
}

export const blog_image_move = (sourceDirectory: string, destinationDirectory: string, files: any, blog_id: number) => {
    try {
        let res = false;

        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        if (files?.blog_image?.length) {
            for (let file of files?.blog_image) {
                const fileName = file.filename;
                const sourcePath = `${sourceDirectory}/${fileName}`;
                const destinationPath = `${destinationDirectory}/${blog_id}/${fileName}`;
                fs.move(sourcePath, destinationPath, err => {
                    if (err) {
                        console.error(`Error moving file ${fileName}:`, err);
                        res = false;
                    } else {
                        console.log(`File moved successfully`);
                        res = true;
                    }
                });
            }
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }

    // fs.readdir(sourceDirectory, (err, files) => {
    //     if (err) {
    //         console.error('Error reading source directory:', err);
    //         // throw new Error(err);
    //     }


    //     files.forEach(file => {
    //         const sourcePath = `${sourceDirectory}/${file}`;
    //         const destinationPath = `${destinationDirectory}/${file}`;

    //         fs.move(sourcePath, destinationPath, err => {
    //             if (err) {
    //                 console.error(`Error moving file ${file}:`, err);
    //             } else {
    //                 console.log(`File moved successfully`);
    //             }
    //         });
    //     });
    // });
}

export const testimonial_image_move = (sourceDirectory: string, destinationDirectory: string, files: any, testimonialId: number) => {
    try {
        let res = false;

        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        if (files?.image_url?.length) {
            for (let file of files?.image_url) {
                const fileName = file.filename;
                const sourcePath = `${sourceDirectory}/${fileName}`;
                const destinationPath = `${destinationDirectory}/${testimonialId}/${fileName}`;
                fs.move(sourcePath, destinationPath, err => {
                    if (err) {
                        console.error(`Error moving file ${fileName}:`, err);
                        res = false;
                    } else {
                        console.log(`File moved successfully`);
                        res = true;
                    }
                });
            }
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }
}

export const blog_file_delete = (destinationDirectory: string, file: { deleteImage: string }) => {
    try {
        const directory = `${destinationDirectory}/${file?.deleteImage}`
        fs.remove(directory, (err) => {
            if (err) {
                console.error('Error deleting file:', err);
            } else {
                console.log('File deleted successfully', file);
            }
        });
    } catch (error) {
        console.log('error: ', error)
    }
}

// Example usage
const imageBuffer = ""; /* Your image buffer */
const folderPath = '/path/to/your/folder'; // Specify the folder path where you want to save the image
const fileName = 'image.jpg'; // Specify the file name

// saveBufferImageToFolder(imageBuffer, folderPath, fileName);

export function paginateArray(array: any, pageNumber: number, pageSize: number) {
    --pageNumber;
    const startIndex = pageNumber * pageSize;
    const endIndex = startIndex + pageSize;
    return array.slice(startIndex, endIndex);
}



// const sharp = require('sharp');

// async function cropMiddleOfImage(inputPath, outputPath, cropWidth, cropHeight) {
//     try {
//         // Read image metadata to get dimensions
//         const metadata = await sharp(inputPath).metadata();
//         const originalWidth = metadata.width;
//         const originalHeight = metadata.height;

//         // Adjust crop dimensions if they exceed original image size
//         if (cropWidth > originalWidth) {
//             cropWidth = originalWidth;
//         }
//         if (cropHeight > originalHeight) {
//             cropHeight = originalHeight;
//         }

//         // Calculate crop area centered in the image
//         const left = Math.max(0, Math.floor((originalWidth - cropWidth) / 2));
//         const top = Math.max(0, Math.floor((originalHeight - cropHeight) / 2));

//         // Perform cropping using sharp
//         await sharp(inputPath)
//             .extract({ left, top, width: cropWidth, height: cropHeight })
//             .toFile(outputPath);

//         console.log('Image cropped and saved successfully');
//     } catch (error) {
//         console.error('Error cropping image:', error);
//     }
// }


// Function to save a Base64 image
export function saveBase64Image(base64String: string, outputDir: string) {
    const matches = base64String.match(/^data:(image\/\w+);base64,/);

    if (!matches) {
        return service_error('Invalid Base64 image string.');
        // throw new Error('Invalid Base64 image string.');
    }

    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    const mimeType = matches[1];
    const extension = mimeType.split('/')[1];

    const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');

    const binaryData: any = Buffer.from(base64Data, 'base64');

    const uniqueName = crypto.randomUUID();
    const fileName = `${uniqueName}.${extension}`;
    const filePath = path.join(outputDir, fileName);

    const fullPath = `${filePath}`;

    // Write the binary data to a file
    fs.writeFile(fullPath, binaryData, (err: any) => {
        if (err) {
            console.error('Error saving the image:', err);
            // return service_error("Error saving the image");
        } else {
            console.log('Image saved successfully:', fullPath);
            // let filename = fullPath.split('/').pop();
            // return service_success({
            //     filename
            // });
        }
    });
}

export async function updateAbandonedCart(customerId: any, addedQuantity: number) {
    try {
        const abandonedCart = await prisma.abandonedCart.findFirst({
            where: {
                customer_id: customerId
            }
        });

        if (abandonedCart) {
            const newQuantity = Math.max(0, abandonedCart.quantity + addedQuantity);

            await prisma.abandonedCart.update({
                where: {
                    id: abandonedCart.id
                },
                data: {
                    quantity: newQuantity
                }
            });
        } else {
            if (addedQuantity > 0) {
                await prisma.abandonedCart.create({
                    data: {
                        customer_id: customerId,
                        quantity: addedQuantity,
                        notification_count: 0
                    }
                });
            }
        }
    } catch (error) {
        return service_error(error);
    }
}

export function convertBigInts(obj: any): any {
    if (Array.isArray(obj)) {
        return obj.map(convertBigInts);
    } else if (obj !== null && typeof obj === 'object') {
        const newObj: any = {};
        for (const key in obj) {
            const val = obj[key];
            newObj[key] = typeof val === 'bigint' ? Number(val) : convertBigInts(val);
        }
        return newObj;
    }
    return obj;
}

export function orderUpdateMessage(order_status: string): string {
    switch (order_status.toLowerCase()) {
        case "pending":
            return "Your order is in awaiting processing.";
        case "processing":
            return "Your order has been successfully placed. You'll receive updates as we process your order.";
        case "on hold":
            return "Your order is temporarily on hold. Our team will review it and update you shortly.";
        case "completed":
            return "Your order has been shipped and is on its way to you!";
        case "cancelled":
            return "Your order has been cancelled. A refund will be processed if applicable.";
        case "return":
            return "Your return request has been received. We'll process it soon.";
        case "payment failed":
            return "Payment for your order is failed. Please check your payment method or try again.";
        case "draft":
            return "Your order is saved as a draft. Complete the checkout process to place your order.";
        case "cancelled without refund":
            return "Your order has been cancelled. No refund will be issued as per our policy.";
        case "return without refund":
            return "Your return has been processed, but no refund will be issued as per our policy.";
        default:
            return "We've received your request. You'll receive updates as we process your order.";
    }
}
export const checkSize = (err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            // File too large error
            return __error("File too large. Max size is 1MB.", res);
        }
        // Other Multer errors
        return __error(`Upload error: ${err.message}`, res);
    }
    next(err);
};

// export const home_banner_file_move = async (sourceDirectory: string, destinationDirectory: string, files: any) => {
//     try {
//         let res = false;
//         if (!fs.existsSync(`${sourceDirectory}`)) {
//             fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
//         }

//         if (files?.large_image_device?.length) {
//             const fileName = files?.large_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;

//             const width = 1920;
//             const height = 600;

//             const rs = await resizeImage(sourcePath, destinationPath, width, height);

//             if (rs) {
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }
//         }

//         if (files?.medium_image_device?.length) {
//             const fileName = files?.medium_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;

//             const width = 991;
//             const height = 619;
//             // const width = 820;
//             // const height = 708;

//             const rs = await resizeImage(sourcePath, destinationPath, width, height);

//             if (rs) {
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }
//         }

//         if (files?.small_image_device?.length) {
//             const fileName = files?.small_image_device[0]['filename'];
//             const sourcePath = `${sourceDirectory}/${fileName}`;
//             const destinationPath = `${destinationDirectory}/${fileName}`;

//             const width = 576;
//             const height = 180;
//             // const width = 532;
//             // const height = 720;


//             const rs = await resizeImage(sourcePath, destinationPath, width, height);

//             if (rs) {
//                 fs.unlink(sourcePath, (err) => {
//                     if (err) {
//                         console.error('Error deleting original image:', err);
//                     } else {
//                         console.log('Original image deleted');
//                     }
//                 });
//             }
//         }

//         return service_success(res);
//     } catch (error) {
//         return service_error(error);
//     }
// };

export const home_banner_file_move = async (sourceDirectory: string, destinationDirectory: string, files: any) => {
    try {
        let res = false;
        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }

        fs.move(sourceDirectory, destinationDirectory, err => {
            if (err) {
                console.error(`Error moving file ${fileName}:`, err);
            } else {
                console.log(`File moved successfully`);
            }
        });

        if (files?.large_image_device?.length) {
            const fileName = files?.large_image_device[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;

            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            })

            // const width = 1920;
            // const height = 600;

            // const rs = await resizeImage(sourcePath, destinationPath, width, height);

            // if (rs) {
            //     fs.unlink(sourcePath, (err) => {
            //         if (err) {
            //             console.error('Error deleting original image:', err);
            //         } else {
            //             console.log('Original image deleted');
            //         }
            //     });
            // }
        }

        if (files?.medium_image_device?.length) {
            const fileName = files?.medium_image_device[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;

            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });

            //const width = 991;
            //const height = 619;
            // const width = 820;
            // const height = 708;

            // const rs = await resizeImage(sourcePath, destinationPath, width, height);

            // if (rs) {
            //     fs.unlink(sourcePath, (err) => {
            //         if (err) {
            //             console.error('Error deleting original image:', err);
            //         } else {
            //             console.log('Original image deleted');
            //         }
            //     });
            // }
        }

        if (files?.small_image_device?.length) {
            const fileName = files?.small_image_device[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;

            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });

            //const width = 576;
            //const height = 180;
            // const width = 532;
            // const height = 720;


            // const rs = await resizeImage(sourcePath, destinationPath, width, height);

            // if (rs) {
            //     fs.unlink(sourcePath, (err) => {
            //         if (err) {
            //             console.error('Error deleting original image:', err);
            //         } else {
            //             console.log('Original image deleted');
            //         }
            //     });
            // }
        }

        return service_success(res);
    } catch (error) {
        return service_error(error);
    }
};

export const seller_banner_file_move = async (sourceDirectory: string, destinationDirectory: string, files: any) => {
    try {
        console.log("sourceDirectory------>>>>>>", sourceDirectory);
        console.log("destinationDirectory------>>>>>>", destinationDirectory);

        let res = false;
        if (!fs.existsSync(`${sourceDirectory}`)) {
            fs.mkdirSync(`${sourceDirectory}`, { recursive: true });
        }


        fs.move(sourceDirectory, destinationDirectory, err => {
            if (err) {
                console.error(`Error moving file ${fileName}:`, err);
            } else {
                console.log(`File moved successfully`);
            }
        });

        if (files?.large_image_device?.length) {
            const fileName = files?.large_image_device[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;

            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });

            // const imagePath = files?.large_image_device[0].path;

            // const left = 0;
            // const top = 0;
            // const width = 1920;
            // const height = 600;


            // const rs = await resizeImage(imagePath, destinationPath, width, height);


            // if (rs) {
            //     fs.unlink(sourcePath, (err) => {
            //         if (err) {
            //             console.error('Error deleting original image:', err);
            //         } else {
            //             console.log('Original image deleted');
            //         }
            //     });
            // }
        }

        if (files?.medium_image_device?.length) {
            const fileName = files?.medium_image_device[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;

            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });

            // const left = 0;
            // const top = 0;
            // const width = 991;
            // const height = 309;

            // const rs = await resizeImage(sourcePath, destinationPath, width, height);

            // if (rs) {
            //     fs.unlink(sourcePath, (err) => {
            //         if (err) {
            //             console.error('Error deleting original image:', err);
            //         } else {
            //             console.log('Original image deleted');
            //         }
            //     });
            // }
        }
        if (files?.small_image_device?.length) {
            const fileName = files?.small_image_device[0]['filename'];
            const sourcePath = `${sourceDirectory}/${fileName}`;
            const destinationPath = `${destinationDirectory}/${fileName}`;

            fs.move(sourcePath, destinationPath, err => {
                if (err) {
                    console.error(`Error moving file ${fileName}:`, err);
                } else {
                    console.log(`File moved successfully`);
                }
            });

            // const left = 0;
            // const top = 0;
            // const width = 576;
            // const height = 180;
            // const rs = await resizeImage(sourcePath, destinationPath, width, height);
            // if (rs) {
            //     fs.unlink(sourcePath, (err) => {
            //         if (err) {
            //             console.error('Error deleting original image:', err);
            //         } else {
            //             console.log('Original image deleted');
            //         }
            //     });
            // }
        }

        return service_success(res);
    } catch (error) {
        return service_error(error)
    }
}




export const resizeImage = async (inputPath: string, outputPath: string, width: number, height: number) => {
    try {
        const response = await sharp(inputPath)
            .resize(width, height, { fit: 'contain' })
            .toFile(outputPath);

        console.log('Image resized and saved successfully');
        console.log(`Resized Image Details:`, response);
        return true;
    } catch (error) {
        console.error('Error resizing image:', error);
        return false;
    }
};

export const isNumber = (value: any) => {
    return typeof value === 'number' && !isNaN(value);
}


// #####################################################

interface LineItem {
    product_id: string;
    quantity: number;
    [key: string]: any;
}

export const isValidLineItem = (item: any): item is LineItem => {
    return (
        item &&
        typeof item === 'object' &&
        typeof item.product_id === 'string' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
};

export const validateLineItems = (items: any): items is LineItem[] => {

    console.log('items: ', items, Array.isArray(items));
    return Array.isArray(items) && items.every(isValidLineItem);
};

// ############################################################

// ################################### PHPass Hash ########################################

export const isPHPassHash = async (hash: string) => {
    return hash.startsWith('$P$');
}


function strlen(str: any) {
    return str.length;
}

function strpos(string: any, find: any) {
    return string.indexOf(find);
}

function md5(string: any, raw: any) {
    var hash = crypto.createHash('md5');
    hash.update(string, 'binary');
    if (raw)
        return hash.digest('binary');
    else
        return hash.digest('hex');
}

function substr(string: any, start: any, count: any) {
    return string.substring(start, start + count);
}

function ord(input: any) {
    var r = input.charCodeAt(0);
    return r;
}

function encode64(input: any, count: any) {
    var output = '';
    var i = 0;
    do {
        var value = ord(input[i++]);
        output += itoa64[value & 0x3f];
        if (i < count)
            value |= ord(input[i]) << 8;

        output += itoa64[(value >> 6) & 0x3f];

        if (i++ >= count)
            break;

        if (i < count)
            value |= ord(input[i]) << 16;
        output += itoa64[(value >> 12) & 0x3f];
        if (i++ >= count)
            break;

        output += itoa64[(value >> 18) & 0x3f];
    } while (i < count);

    return output;
}


function crypt_private(password: any, setting: any) {
    var output = '*0';
    if (substr(setting, 0, 2) == output)
        output = '*1';

    if (substr(setting, 0, 3) != '$P$')
        return output;

    var count_log2 = strpos(itoa64, setting[3]);
    if (count_log2 < 7 || count_log2 > 30)
        return output;

    var count = 1 << count_log2;

    var salt = substr(setting, 4, 8);
    if (strlen(salt) != 8)
        return output;

    var hash = md5(salt + "" + password, true);
    do {
        hash = md5(hash + "" + password, true);
    } while (--count);

    output = substr(setting, 0, 12);
    output += encode64(hash, 16);
    return output;
}

export const CheckPassword = (password: any, stored_hash: any) => {
    var hash = crypt_private(password, stored_hash);
    return hash == stored_hash;
}

// ################################### PHPass Hash ########################################


// export const decryptData = (data: any) => {
//     console.log('data:: ', data);
//     const secretKey = process.env.PUBLIC_ENCRYPTION_KEY;
//     if (!secretKey) {
//         console.error("Decryption key is missing!");
//         return null;
//     }

//     var bytes = CryptoJS.AES.decrypt(data, secretKey);

//     console.log('bytes;:: ', bytes)
//     var decryptedData = JSON.parse(bytes.toString(CryptoJS.enc.Utf8));

//     return decryptedData;
// };

export const decryptData = (data: any) => {
    // console.log('data:: ', data);
    const secretKey = process.env.PUBLIC_ENCRYPTION_KEY;
    if (!secretKey) {
        console.error("Decryption key is missing!");
        return null;
    }

    // var bytes = CryptoJS.AES.decrypt(data, secretKey); 

    // console.log('bytes;:: ', bytes) 
    // var decryptedData = JSON.parse(bytes.toString(CryptoJS.enc.Utf8)); 

    // return decryptedData; 
    try {
        const bytes = CryptoJS.AES.decrypt(data, secretKey);
        const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
        return JSON.parse(decryptedData).data;
    } catch (error) {
        console.error("Decryption failed:", error);
        return null;
    }
};

export const getFilteredProductIds = async (prisma1: any, mainAttributeId: any, attributeTermIds?: any[]) => {
    try {
        const mainProductIds = new Set(
            (await prisma1.productToProductTerm.findMany({
                where: { term_id: mainAttributeId },
                select: { product_id: true }
            })).map((p: any) => p.product_id)
        );

        if (!attributeTermIds?.length) {
            return mainProductIds;
        }

        const termProducts = await Promise.all(
            attributeTermIds.map(async (termId: any) => {
                const attribute = await prisma1.productAttributeTerm.findFirst({
                    where: { id: termId },
                    select: {
                        product_attribute: {
                            select: { variation: true, slug: true }
                        }
                    }
                });

                if (attribute?.product_attribute?.variation) {
                    return new Set(
                        (await prisma1.productVariationToProductTerm.findMany({
                            where: { term_variation_id: termId },
                            select: { product_veiration: { select: { product_id: true } } }
                        })).map((p: any) => p.product_veiration?.product_id).filter(Boolean)
                    );
                }

                return new Set(
                    (await prisma1.productToProductTerm.findMany({
                        where: { term_id: termId },
                        select: { product_id: true }
                    })).map((p: any) => p.product_id)
                );
            })
        );

        return new Set(
            [...mainProductIds].filter(id =>
                termProducts.every(set => set.has(id))
            )
        );
    } catch (error) {
        return service_error(error);
    }
}

export const saveLogToTextFile = async (data: any, itemCode: string) => {
    if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `log-item-update-${itemCode}-${timestamp}.txt`;
    const filepath = path.join(logDir, filename);

    const content = `${data}`;

    fs.writeFileSync(filepath, content.trim(), 'utf8');
}

export const compileTemplate = async (fileName: string, context: any) => {
    // const pathName = `${process.env.BASE_PATH}/services`
    const filePath = `./services/email_templates/${fileName}`;
    const source = fs.readFileSync(filePath, "utf8");
    const template = handlebars.compile(source);
    return template(context);
}
