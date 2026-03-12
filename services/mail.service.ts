// mail.service.js

// Import file
import { service_error, service_success } from "../_helpers/response.helper";
import { sendEmail } from "../config/nodemailer.config";


interface MailInfo {
    // Define the structure of mail information if needed
    // This depends on what data nodemailer's sendMail returns
}

/**
 * mail tester service
 */
export const testMailService = async () => {
    try {
        const email = "supratimneogi1997@gmail.com";
        const info = await sendEmail(email, "Sending Email To Check Add Customer ", '<h1>You are Successfully Added</h1>');
        console.log(info);
        return info;
    } catch (error) {
        return error;
    }
}

export const sendEmailToCustomer = async (to: string, subject: string, html: string, attachment?: Buffer, pdfAttachment?: Buffer, cc?: any, bcc?: any): Promise<any> => {
    try {
        const info: MailInfo = await sendEmail(to, subject, html, attachment, pdfAttachment, cc, bcc);
        if (info) {
            return service_success(info);
        } else {
            return service_error("Email not sent successfully.");
        }
    } catch (error) {
        return service_error(error);
    }
};


// export const sendEmailToUser = async (to: string, subject: string, html: string, pdfAttachment?: Buffer, cc?:any, bcc?:any): Promise<any> => {

//     const info: MailInfo = await sendMail(mailOptions, (error: any, info: any) => {
//     if (error) {
//         console.error("Error sending email:", error);
//     } else {
//         console.log("Email sent:", info.response);
//     }
// });
// }