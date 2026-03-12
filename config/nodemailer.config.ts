

import nodemailer from "nodemailer";
import sharp from "sharp";
import fs from "fs";
import prisma from "../util/prisma_client";

interface MailOptions {
    from: string;
    to: string;
    cc: any,
    bcc: any,
    subject: string;
    html: string;
    context?: {
        [name: string]: any;
    };
    attachments?: {
        filename: string;
        content: Buffer | string;
        contentType: string;
    }[];
}

// export const sendEmail = async (to: string, subject?: string, html?: string, attachment?: Buffer, pdfAttachment?: Buffer, cc?: any, bcc?: any,): Promise<any> => {
//     const transporter = nodemailer.createTransport({
//         host: process.env.HOST,
//         port: Number(process.env.SMTP_PORT),
//         secure: false,
//         requireTLS: process.env.SMTP_SSL === 'true', // Convert to boolean
//         auth: {
//             user: process.env.FORM_EMAIL,
//             pass: process.env.PASSWORD
//         }
//     });

//     const mailOptions: MailOptions = {
//         from: process.env.FORM_EMAIL || '', // You might want to handle the case where these environment variables are undefined
//         to: to,
//         cc: cc,
//         bcc: bcc,
//         subject: subject || 'No Subject',
//         html: html || 'No message'
//     };

//     if (pdfAttachment) {
//         mailOptions.attachments = [{
//             filename: 'example.pdf',
//             content: pdfAttachment,
//             contentType: 'application/pdf'
//         }];
//     }

//     if (attachment) {
//         mailOptions.attachments = [{
//             filename: "data.txt",
//             content: attachment,
//             contentType: "application/txt"
//         }];
//     }

//     try {
//         const info = await transporter.sendMail(mailOptions);
//         console.log("Email sent", info.response);
//         return info;
//     } catch (error) {
//         throw error;
//     }
// };



// export const isValidImage = async (fileBuffer: Buffer): Promise<boolean> => {
//     try {
//       await sharp(fileBuffer).metadata();
//       return true;
//     } catch (error) {
//       return false;
//     }
//   };


export const sendEmail = async (to: string, subject?: string, html?: string,
    attachment?: Buffer, pdfAttachment?: Buffer, cc?: any, bcc?: any, context?: { [key: string]: any },): Promise<any> => {
    const setting = await prisma.adminSetting.findFirst({
        where: {
            setting_id: "_SMTP"
        }
    })
    if (!setting) {
        console.error("SMTP settings not found in the database.");
        throw new Error("SMTP settings not found.");
    }

    const smtpSettings = JSON.parse(setting.metadata || "{}");

    const HOST = smtpSettings.host
    const SMTP_PORT = smtpSettings.smtpPort
    const SMTP_SSL = smtpSettings.smtpSSL
    const FORM_EMAIL = smtpSettings.formEmail
    const PASSWORD = smtpSettings.password

    const transporter = nodemailer.createTransport({
        host: HOST,
        port: Number(SMTP_PORT),
        secure: false,
        requireTLS: SMTP_SSL === 'true', // Convert to boolean
        auth: {
            user: FORM_EMAIL,
            pass: PASSWORD
        }
    });
    const senderName = smtpSettings.userName
    const email = smtpSettings.email

    let parsedHtml = html;
    if (context && html) {
        for (const key in context) {
            const value = context[key];
            parsedHtml = parsedHtml.replace(new RegExp(`{{${key}}}`, 'g'), value);
        }
    }

    const mailOptions: MailOptions = {
        from: `"${senderName}" <${email}>`,
        to: to,
        cc: cc,
        bcc: bcc,
        subject: subject || 'No Subject',
        html: parsedHtml || 'No message',
        context
    };

    if (pdfAttachment) {
        mailOptions.attachments = [{
            filename: 'Order Invoice.pdf',
            content: pdfAttachment,
            contentType: 'application/pdf'
        }];
    }

    if (attachment) {
        mailOptions.attachments = [{
            filename: "data.txt",
            content: attachment,
            contentType: "application/txt"
        }];
    }

    try {
        const info = await transporter.sendMail(mailOptions);
        // console.log("Email sent", info.response);
        return info;
    } catch (error) {
        throw error;
    }
};


export const isValidImage = async (filePath: string): Promise<boolean> => {
    try {
        const fileBuffer = fs.readFileSync(filePath);
        await sharp(fileBuffer).metadata();
        return true;
    } catch (error) {
        // console.error("Invalid image:", error);
        return false;
    }
}

// // nodemailerConfig.js
// // const nodemailer = require('nodemailer');
// import nodemailer from "nodemailer"

// export const sendEmail = (to, subject, html) => {

//     let transporter = nodemailer.createTransport({
//         host: process.env.HOST,
//         port: process.env.SMTP_PORT,
//         secure: false,
//         requireTLS: process.env.SMTP_SSL,
//         auth: {
//             user: process.env.FORM_EMAIL,
//             pass: process.env.PASSWORD
//         }
//     });


//     let mailOptions = {
//         from: process.env.FORM_EMAIL,
//         to: `${to}`,
//         subject: `${subject ? subject : 'No Subject'}`,
//         html: `${html ? html : 'No mesage'}`
//     };

//     try {
//         let info = await transporter.sendMail(mailOptions);
//         console.log("Email sent" + info.response);
//         return info;
//     } catch (error) {
//         throw error;
//     }
// }