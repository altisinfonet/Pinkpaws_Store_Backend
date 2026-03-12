import prisma from "../util/prisma_client";
import { sendEmailToCustomer } from "./mail.service";
import * as htmlPdf from 'html-pdf-chrome';
// import { promises as fs } from 'fs';
import puppeteer, { Page } from "puppeteer";
import puppeteerCore from "puppeteer-core";
import * as fs from 'fs/promises';

// @ts-ignore
import * as pdf from 'html-pdf-node';
import orderController from "../controllers/order.controller";
import orderService from "./order.service";
import gift_cartService from "./gift_cart.service";
import { sendEmail } from "../config/nodemailer.config";
import { compileTemplate } from "../_helpers/common.helper";

interface EmailObject {
    code: string;
    name: string;
    otp_type: string;
    status?: string;
}

interface NotifyMeObject {
    product_name: string;
}

interface Address {
    first_name: string;
    last_name: string;
    address_1: string;
    city: string;
    state: string;
    postcode: string;
    phone?: string;
    email?: string;
    locality?: string;
    landmark?: string;
    address_type?: string;
    default?: boolean;
    id?: string | number;
}

interface OrderEmailObject {
    user_name: string;
    order_update_message: string,
    order_id: string;
    order_date: string,
    order_status: string;
    order_items: string;
    payment_method: string;
    item_subtotal: string;
    shipping_total: string;
    wallet_total: string;
    giftcardAmount?: string;
    total: string;
    billing_address: Address;
    shipping_address: Address;
}

interface ContactUsPostObject {
    name: string;
    subject: string;
    message: string;
    email: string;
}

const regex = /\[([^[\]]+)]/g;

// const fs = require('fs').promises;

const updateStatusEmailContent = (match: any, group1: string, { status, name }: { status: string, name: string }) => {
    if (group1 === 'status_content') {
        // Replace it with your desired string
        return `${status}`;
    } else if (group1 === 'user') {
        // Replace it with your desired string
        return `${name}`;
    }
    else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const otpEmailContent = (match: any, group1: any, { code, name }: EmailObject) => {
    if (group1 === 'code') {
        // Replace it with your desired string
        return `${code}`;
    } else if (group1 === 'user') {
        // Replace it with your desired string
        return `${name}`;
    }
    else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const orderEmailContent = (match: any, group1: any, { user_name, order_update_message, order_id, order_date, order_status, payment_method, item_subtotal, shipping_total, wallet_total, total, billing, shipping },) => {
    // if (group1 === 'site_logo') {
    //     // Replace it with your desired string
    //     return `${site_logo}`;
    // }
    if (group1 === 'order_id') {
        // Replace it with your desired string
        return `${order_id}`;
    }
    else if (group1 === 'order_date') {
        // Replace it with your desired string
        return `${order_date}`;

    } else if (group1 === 'user_name') {
        // Replace it with your desired string
        return `${user_name}`;

    }
    else if (group1 === 'order_update_message') {
        // Replace it with your desired string
        return `${order_update_message}`;

    } else if (group1 === 'order_status') {
        // Replace it with your desired string
        return `${order_status}`;

    } else if (group1 === 'payment_method') {
        // Replace it with your desired string
        return `${payment_method}`;
    }
    else if (group1 === 'item_subtotal') {
        // Replace it with your desired string
        return `${item_subtotal}`;
    } else if (group1 === 'shipping_total') {
        // Replace it with your desired string
        return `${shipping_total}`;
    } else if (group1 === 'wallet_total') {
        // Replace it with your desired string
        return `${wallet_total}`;
    } else if (group1 === 'billing_address') {
        // Replace it with your desired string
        console.log("billing_address====>>>>", billing);

        return `${billing}`;
    }
    else if (group1 === 'shipping_address') {
        // Replace it with your desired string
        console.log("shipping_address====>>>>", shipping);

        return `${shipping}`;
    } else if (group1 === 'total') {
        // Replace it with your desired string
        return `${total}`;
    }
    // else if (group1 === 'site_logo') {
    //     // Replace it with your desired string
    //     return `${total}`;
    // }
    else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const contactUsPosterEmailContent = (match: any, group1: any, data: ContactUsPostObject) => {
    if (group1 === 'name') {
        // Replace it with your desired string
        return `${data?.name}`;
    } else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const contactUsAdminEmailContent = (match: any, group1: any, data: ContactUsPostObject) => {
    if (group1 === 'message_details') {
        // Replace it with your desired string
        let content = `
            <b>Name: </b> ${data?.name}<br/>
            <b>Email: </b> ${data?.email}<br/>
            <b>Subject: </b> ${data?.subject}<br/>
            <b>Message: </b> ${data?.message}<br/>
        `;

        return `${content}`;
    } else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const notifyMeEmailContent = (match: any, group1: any, data: NotifyMeObject) => {
    if (group1 === 'product_name') {
        // Replace it with your desired string
        return `${data?.product_name}`;

    }

    // else if (group1 === 'product_price') {
    //     // Replace it with your desired string
    //     return `${"order_status"}`;

    // } else if (group1 === 'company_name') {
    //     // Replace it with your desired string
    //     return `${"item_subtotal"}`;
    // } else if (group1 === 'support_email') {
    //     // Replace it with your desired string
    //     return `${"shipping_total"}`;
    // }
    else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const orderRetrunRequestReceiveAdminContent = (match: any, group1: any, data: any) => {
    if (group1 === 'order_number') {
        // Replace it with your desired string
        return `${data?.order_id}`;
    } else if (group1 === 'order_status') {
        // Replace it with your desired string
        return `${data?.status}`;

    } else if (group1 === 'customer_details') {
        // Replace it with your desired string
        return `
        <br/>
        <b>Customer Name: </b> ${data?.customer_name}<br/>
        <b>Customer Email: </b> ${data?.customer_email}<br/>
        `;
    } else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const orderRetrunRequestCustomerContent = (match: any, group1: any, data: any) => {
    if (group1 === 'order_number') {
        // Replace it with your desired string
        return `${data?.order_id}`;
    } else if (group1 === 'order_status') {
        // Replace it with your desired string
        return `${data?.status}`;

    } else if (group1 === 'support_email') {
        // Replace it with your desired string
        return `${data?.support_email}`;
    } else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const orderInvoiceContent = (match: any, group1: any, data: any) => {
    // console.log(`-----#############-------> ${group1} ${match}`, data?.orderDetails);
    if (group1 === 'customer_billing') {
        // Replace it with your desired string
        if (data?.orderDetails?.billing_address != null || data?.orderDetails?.billing_address != '' && data?.orderDetails?.billing_address != undefined) {

            let billingAddress = data?.orderDetails?.billing_address;
            // console.log(`billingAddress---&&&&&&&&------->`, billingAddress);
            let locality = billingAddress?.locality ? `, ${billingAddress?.locality}` : ''
            let landmark = billingAddress?.landmark ? `, ${billingAddress?.landmark}` : ''
            return `${billingAddress?.address_1}, ${billingAddress?.city}, ${billingAddress?.state}, ${billingAddress?.postcode}${locality}${landmark}`;
        } else {
            return '';
        }
    } else if (group1 === 'customer_billing_name') {
        // Replace it with your desired string
        if (data?.orderDetails?.billing_address != null || data?.orderDetails?.billing_address != '' && data?.orderDetails?.billing_address != undefined) {
            let billingAddress = data?.orderDetails?.billing_address;
            return `${billingAddress?.first_name} ${billingAddress?.last_name}`;
        } else {
            return '';
        }

    } else if (group1 === 'customer_shipping') {
        // Replace it with your desired string
        if (data?.orderDetails?.shipping_address != null || data?.orderDetails?.shipping_address != '' && data?.orderDetails?.shipping_address != undefined) {
            let shippingAddress = data?.orderDetails?.shipping_address;
            // console.log(`shippingAddress---#############------->`, shippingAddress);
            let locality = shippingAddress?.locality ? `, ${shippingAddress?.locality}` : ''
            let landmark = shippingAddress?.landmark ? `, ${shippingAddress?.landmark}` : ''

            return `${shippingAddress?.address_1}, ${shippingAddress?.city}, ${shippingAddress?.state}, ${shippingAddress?.postcode}${locality}${landmark}`;
        } else {
            return '';
        }

    } else if (group1 === 'customer_shipping_name') {
        // Replace it with your desired string
        if (data?.orderDetails?.shipping_address != null || data?.orderDetails?.shipping_address != '' && data?.orderDetails?.shipping_address != undefined) {
            let shippingAddress = data?.orderDetails?.shipping_address;
            return `${shippingAddress?.first_name} ${shippingAddress?.last_name}`;
        } else {
            return '';
        }
    }
    else if (group1 === 'customer_shipping_ph') {
        // Replace it with your desired string
        if (data?.orderDetails?.shipping_address != null || data?.orderDetails?.shipping_address != '' && data?.orderDetails?.shipping_address != undefined) {
            let shippingAddress = data?.orderDetails?.shipping_address;
            let billingAddress = data?.orderDetails?.billing_address;

            let phone = shippingAddress?.phone ? shippingAddress?.phone : billingAddress?.phone;
            return `${phone}`;
        } else {
            return '';
        }

    } else if (group1 === 'customer_billing_ph') {
        // Replace it with your desired string
        if (data?.orderDetails?.billing_address != null || data?.orderDetails?.billing_address != '' && data?.orderDetails?.billing_address != undefined) {
            let billingAddress = data?.orderDetails?.billing_address;
            return `${billingAddress?.phone}`;
        } else {
            return '';
        }

    } else if (group1 === 'customer_name') {
        // Replace it with your desired string
        return `${data?.orderDetails?.user_name}`;
    } else if (group1 === 'order_id_barcode') {
        console.log('order_id_barcode------>>>>>>>>>>>>', data?.order_id_barcode)
        // Replace it with your desired string
        if (data?.order_id_barcode != null) {
            return `${data?.order_id_barcode}`;
        } else {
            return ``
        }
    }
    else if (group1 === 'order_dtdc') {
        // console.log('order_id_barcode------>>>>>>>>>>>>', data?.order_id_barcode)
        // Replace it with your desired string

        if (data?.order_dtdc != null && Array.isArray(data?.order_dtdc) && data.order_dtdc.length > 0) {
            return `#${data?.order_dtdc}`;
        } else if (data?.orderDetails?.delivery_partner && data?.orderDetails?.contact) {
            return `Delivery Partner: ${data?.orderDetails?.delivery_partner} </br> Biker contact: ${data?.orderDetails?.contact}`
        }
        else {
            return ""
        }
    }
    // else if (group1 === 'order_dtdc_barcode') {
    //     console.log('order_dtdc_barcode++++++>>>>>>>>>', data?.order_dtdc_barcode)
    //     // Replace it with your desired string
    //     if (data?.order_dtdc_barcode != null) {
    //         return `${data?.order_dtdc_barcode}`;
    //     } else {
    //         return ``
    //     }

    // }

    else if (group1 === 'order_dtdc_barcode') {
        // console.log('order_dtdc_barcode++++++>>>>>>>>>', data?.order_dtdc_barcode);

        if (Array.isArray(data?.order_dtdc_barcode) && data.order_dtdc_barcode.length > 0) {
            console.log("Current URLs:", data.order_dtdc_barcode);

            // Return multiple <img> tags, so all barcodes are rendered
            return data.order_dtdc_barcode.map((url: string) =>
                `<img src="${url}" style="width: 120px;" class="img-fluid" alt="..." />`
            ).join('  ');
        }
        return "";
    }


    // else if (group1 === 'order_dtdc_barcode') {
    //     console.log('order_dtdc_barcode++++++>>>>>>>>>', data?.order_dtdc_barcode);

    //     if (Array.isArray(data?.order_dtdc_barcode) && data.order_dtdc_barcode.length > 0) {
    //         for (const url of data.order_dtdc_barcode) {
    //             console.log("Current URL:", url);
    //             return url;
    //         }
    //     } 
    //     return ``; // Return empty string if no barcodes
    // }

    // else if (group1 === 'order_dtdc_barcode') {
    //     console.log('order_dtdc_barcode++++++>>>>>>>>>', data?.order_dtdc_barcode);

    //     if (Array.isArray(data?.order_dtdc_barcode) && data.order_dtdc_barcode.length > 0) {
    //         console.log("Current URL:", data.order_dtdc_barcode);
    //         return data.order_dtdc_barcode.join('\n'); // Return as a single string separated by new lines
    //     }
    //     return "";
    // }

    else if (group1 === 'payment_method') {
        // Replace it with your desired string
        return `${data?.orderDetails?.payment_method}`;
    }
    else if (group1 === 'invoice_no') {
        return `${data?.orderDetails?.invoice_no}`;
    }
    else if (group1 === 'channel_invoice_no') {
        return `${data?.orderDetails?.channel_invoice_no}`;
    }
    else if (group1 === 'channel_order_no') {
        return `${data?.orderDetails?.channel_order_no}`;
    }
    else if (group1 === 'customer_gstIn') {
        return `${data?.orderDetails?.customer_gstIn}`;
    }
    else if (group1 === 'order_items') {
        // Replace it with your desired string
        return `${data?.orderDetails?.order_items}`;
    } else if (group1 === 'company_name') {
        return `${data?.companyDetails?.site_name}`;
    } else if (group1 === 'company_gstin') {
        if (data?.orderDetails?.GSTIN != null) {
            return `${data?.orderDetails?.GSTIN}`;
        } else {
            return `${data?.companyDetails?.office_gstin}`;
        }
    } else if (group1 === 'company_pan') {
        return data?.companyDetails?.office_pan ? `${data?.companyDetails?.office_pan}` : '';
    } else if (group1 === 'company_branch') {
        if (data?.orderDetails?.Branch != null) {
            return `${data?.orderDetails?.Branch}`;
        } else {
            return `${data?.companyDetails?.office_branch}`;
        }
    } else if (group1 === 'place_of_supply') {
        return `${data?.orderDetails?.shipping_address?.state}`;
    } else if (group1 === 'company_address') {
        return `${data?.companyDetails?.office_address}`;
    }
    else if (group1 === 'company_warehouse_address') {
        return `${data?.companyDetails?.warehouse_address}`;
    }
    else if (group1 === 'Taxable_Amount') {
        return `${data?.orderDetails?.taxable_amount}`;
    }
    else if (group1 === 'totalTax') {
        return `${data?.orderDetails?.totalTax}`;
    }
    else if (group1 === 'shipping_charges') {
        return `${data?.orderDetails?.shipping}`;
    }
    else if (group1 === 'discount') {
        return `${data?.orderDetails?.discount}`;
    }
    else if (group1 === 'discount_from') {
        return data?.orderDetails?.discount_from != null ? `${data?.orderDetails?.discount_from}` : "";
    }
    else if (group1 === 'invoiceTotal') {
        return `${data?.orderDetails?.invoiceTotal}`;
    }
    else if (group1 === 'total_in_words') {
        return `${data?.orderDetails?.total_in_words}`;
    }
    else if (group1 === 'invoice_date') {
        return `${data?.orderDetails?.invoiceDate}`;
    }
    // else if (group1 === 'company_warehouse_address') {
    //     return `${data?.companyDetails?.office_address}`;
    // }
    else {
        // If it's not 'dynamic_content', keep the original content
        return match;
    }
}

const orderPackageSlipContent = (match: any, group1: any, data: any) => {
    if (group1 === 'customer_shipping') {
        // Replace it with your desired string
        if (data?.orderDetails?.shipping_address != null || data?.orderDetails?.shipping_address != '' && data?.orderDetails?.shipping_address != undefined) {
            let shippingAddress = data?.orderDetails?.shipping_address;
            let locality = shippingAddress?.locality ? `, ${shippingAddress?.locality}` : ''
            let landmark = shippingAddress?.landmark ? `, ${shippingAddress?.landmark}` : ''

            return `${shippingAddress?.address_1}, ${shippingAddress?.city}, ${shippingAddress?.state}${locality}${landmark}`;
        } else {
            return '';
        }
    }
    else if (group1 === 'customer_shipping_ph') {
        // Replace it with your desired string
        if (data?.orderDetails?.shipping_address != null || data?.orderDetails?.shipping_address != '' && data?.orderDetails?.shipping_address != undefined) {
            let shippingAddress = data?.orderDetails?.shipping_address;
            let billingAddress = data?.orderDetails?.billing_address;

            let phone = shippingAddress?.phone ? shippingAddress?.phone : billingAddress?.phone;
            return `${phone}`;
        } else {
            return '';
        }
    }
    else if (group1 === 'zip') {
        return `${data?.orderDetails?.zip}`;
    }

    else if (group1 === 'customer_name') {
        // Replace it with your desired string
        return `${data?.orderDetails?.user_name}`;
    }
    else if (group1 === 'order_id_barcode') {
        // console.log('roggg', group1, data?.order_id_barcode)
        // Replace it with your desired string
        console.log("order_id_barcode++++++>>>>>>>>>", data?.order_id_barcode);
        if (data?.order_id_barcode != null) {
            return `${data?.order_id_barcode}`;
        } else {
            return ``
        }
    }
    // else if (group1 === 'order_dtdc_barcode') {
    //     // console.log('roggg', group1, data?.order_dtdc_barcode)
    //     // Replace it with your desired string
    //     if (data?.order_dtdc_barcode != null) {
    //         return `${data?.order_dtdc_barcode}`;
    //     } else {
    //         return ``
    //     }
    // }
    else if (group1 === 'order_dtdc_barcode') {
        console.log('order_dtdc_barcode++++++>>>>>>>>>', data?.order_dtdc_barcode);

        if (Array.isArray(data?.order_dtdc_barcode) && data.order_dtdc_barcode.length > 0) {
            // Return multiple <img> tags, so all barcodes are rendered
            return data.order_dtdc_barcode.map((url: string) =>
                // `<img src="${url}" style="width: 120px;" class="img-fluid" alt="..." />`
                `<img src="${url}" style="width: auto; height: 60px;" class="img-fluid" alt="..." />`).join('');
        }
        return "";
    }
    else if (group1 === 'order_dtdc') {
        if (data?.order_dtdc != null) {
            return `#${data?.order_dtdc}`;
        } else {
            return ``
        }
    }
    else if (group1 === 'order_items') {
        // Replace it with your desired string
        return `${data?.orderDetails?.order_items}`;
    }
    else if (group1 === 'payment_method') {
        // Replace it with your desired string
        return `${data?.orderDetails?.payment_method.trim()}`;
    }
    else if (group1 === 'company_warehouse_address') {
        return `${data?.companyDetails?.warehouse_address}`;
    }
    else if (group1 === 'com_zip') {
        return `${data?.companyDetails?.com_zip}`;
    }
    else if (group1 === 'company_ph') {
        return `${data?.companyDetails?.company_ph}`;
    }
    else if (group1 === 'company_name') {
        return `${data?.companyDetails?.site_name}`;
    }
    else if (group1 === 'invoiceTotal') {
        return `${data?.orderDetails?.invoiceTotal}`;
    }
    else if (group1 === 'total_in_words') {
        return `${data?.orderDetails?.total_in_words}`;
    }
}
const htmlContentReplaced = (html_content: string, object: any, type: number) => {
    html_content = html_content.replace(regex, (match, group1) => {
        // console.log("match, group1", match, group1)
        // Check if the dynamic content is 'dynamic_content'
        // if (type == 1) {
        //     return agentAddEmailContent(match, group1, object);
        // }
        // else if (type == 2) {
        //     return forgotPasswordEmailContent(match, group1, object)
        // }
        // else if (type == 3) {
        //     return otpEmailContent(match, group1, object)
        // }
        if (type == 3) {
            return otpEmailContent(match, group1, object)
        } else if (type == 4) {
            // console.log('orderEmailContent: ', object)
            return orderEmailContent(match, group1, object);
        } else if (type == 5) {
            console.log('contactUsPosterEmailContent: ', object)
            return contactUsPosterEmailContent(match, group1, object);
        } else if (type == 6) {
            console.log('contactUsAdminEmailContent: ', object)
            return contactUsAdminEmailContent(match, group1, object);
        } else if (type == 7) {
            console.log('notifyMeEmailContent: ', object)
            return notifyMeEmailContent(match, group1, object);
        } else if (type == 8) {
            console.log('orderReturnRequestReceiveAdminContent: ', object)
            return orderRetrunRequestReceiveAdminContent(match, group1, object);
        } else if (type == 9) {
            console.log('orderReturnRequestCustomerContent: ', object)
            return orderRetrunRequestCustomerContent(match, group1, object);
        } else if (type == 10) {
            // console.log('orderInvoiceContent: ', object)
            return orderInvoiceContent(match, group1, object);
        }
        else if (type == 11) {
            // console.log('orderInvoiceContent: ', object)
            return orderPackageSlipContent(match, group1, object);
        }
        else {
            return updateStatusEmailContent(match, group1, object)
        }
    });

    return html_content;
}

async function getEmailTemplate(content: string, header: string) {
    try {
        // Load the HTML template
        const templatePath = './services/email_templates/commonTemplate.html';
        let templateContent = await fs.readFile(templatePath, 'utf-8');
        templateContent = templateContent.replace("[content]", content);

        // const { logo, company_name, company_team, support_email, panel_name } = await GENERAL_MODEL.findOne({}).exec();
        // const site_logo = await getImageUrl(logo?.path, logo?.upload_type);

        const prisma1 = prisma.$extends({
            result: {
                theamOptions: {
                    site_logo: {
                        needs: { site_logo: true },
                        compute(data) {
                            if (data.site_logo) {
                                return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                            } else {
                                return ``;
                            }
                        },
                    },
                }
            },
        });

        let optionsData = await prisma1.theamOptions.findFirst({
            select: {
                id: true,
                site_logo: true,
                site_name: true,
                support_email: true,
            }
        })

        console.log('options: ', optionsData);
        templateContent = templateContent.replace(regex, (match: any, group1: any) => {
            console.log("match, group1", match, group1)
            // Check if the dynamic content is 'dynamic_content'
            const checkReplace: any = {
                header,
                site_logo: optionsData?.site_logo,
                company_name: optionsData?.site_name,
                company_team: ` ${optionsData?.site_name} team`,
                support_email: optionsData?.support_email,
                panel_name: optionsData?.site_name
            }

            if (checkReplace[group1]) {
                // Replace it with your desired string
                return checkReplace[group1];
            } else {
                // If it's not 'dynamic_content', keep the original content
                return match;
            }
        });

        return templateContent;
    } catch (error) {
        console.error('Error rendaring template:', error);
    }
}

async function getOrderEmailTemplate(content: string, header: string, order_items: any) {
    try {
        // Load the HTML template
        const templatePath = './services/email_templates/orderEmailTemplate.html';
        let templateContent = await fs.readFile(templatePath, 'utf-8');
        templateContent = templateContent.replace("[content]", content);

        // const { logo, company_name, company_team, support_email, panel_name } = await GENERAL_MODEL.findOne({}).exec();
        // const site_logo = await getImageUrl(logo?.path, logo?.upload_type);

        const prisma1 = prisma.$extends({
            result: {
                theamOptions: {
                    site_logo: {
                        needs: { site_logo: true },
                        compute(data) {
                            if (data.site_logo) {
                                return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                            } else {
                                return ``;
                            }
                        },
                    },
                }
            },
        });

        let optionsData = await prisma1.theamOptions.findFirst({
            select: {
                id: true,
                site_logo: true,
                site_name: true,
                support_email: true,
                office_address: true,
            }
        })

        console.log('options: ', optionsData);
        templateContent = templateContent.replace(regex, (match: any, group1: any) => {
            console.log("match, group1", match, group1)
            // Check if the dynamic content is 'dynamic_content'
            const checkReplace: any = {
                header,
                site_logo: optionsData?.site_logo,
                company_name: optionsData?.site_name,
                company_team: ` ${optionsData?.site_name} team`,
                support_email: optionsData?.support_email,
                panel_name: optionsData?.site_name,
                office_address: optionsData?.office_address,
                order_items: order_items
            }
            // console.log("checkReplace++++++++++++++++++++>>>>>>>>>>>>>>>>>>>>>>", checkReplace);

            if (checkReplace[group1]) {
                // Replace it with your desired string
                console.log("checkReplace[group1]++++++++++++++++++++>>>>>>>>>>>>>>>>>>>>>>", checkReplace[group1]);
                return checkReplace[group1];
            } else {
                // If it's not 'dynamic_content', keep the original content
                return match;
            }
        });

        return templateContent;
    } catch (error) {
        console.error('Error rendaring template:', error);
    }
}

async function getInvoiceTemplate(content: string, header: string, order_items: any) {
    try {
        // Load the HTML template
        const templatePath = './services/email_templates/orderInvoiceTemplate.html';
        let templateContent = await fs.readFile(templatePath, 'utf-8');
        templateContent = templateContent.replace("[content]", content);

        // const { logo, company_name, company_team, support_email, panel_name } = await GENERAL_MODEL.findOne({}).exec();
        // const site_logo = await getImageUrl(logo?.path, logo?.upload_type);

        const prisma1 = prisma.$extends({
            result: {
                theamOptions: {
                    site_logo: {
                        needs: { site_logo: true },
                        compute(data) {
                            if (data.site_logo) {
                                return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                            } else {
                                return ``;
                            }
                        },
                    },
                }
            },
        });

        let optionsData = await prisma1.theamOptions.findFirst({
            select: {
                id: true,
                site_logo: true,
                site_name: true,
                support_email: true,
                office_address: true,
            }
        })

        console.log('options: ', optionsData);
        templateContent = templateContent.replace(regex, (match: any, group1: any) => {
            console.log("match, group1", match, group1)
            // Check if the dynamic content is 'dynamic_content'
            const checkReplace: any = {
                header,
                site_logo: optionsData?.site_logo,
                company_name: optionsData?.site_name,
                company_team: ` ${optionsData?.site_name} team`,
                support_email: optionsData?.support_email,
                panel_name: optionsData?.site_name,
                office_address: optionsData?.office_address,
                order_items: order_items
            }

            if (checkReplace[group1]) {
                // Replace it with your desired string
                return checkReplace[group1];
            } else {
                // If it's not 'dynamic_content', keep the original content
                return match;
            }
        });

        return templateContent;
    } catch (error) {
        console.error('Error rendaring template:', error);
    }
}

async function getContactUsPosterEmailTemplate(content: string, header: string) {
    try {
        // Load the HTML template
        const templatePath = './services/email_templates/contactUsPosterTemplate.html';
        let templateContent = await fs.readFile(templatePath, 'utf-8');
        templateContent = templateContent.replace("[content]", content);

        // const { logo, company_name, company_team, support_email, panel_name } = await GENERAL_MODEL.findOne({}).exec();
        // const site_logo = await getImageUrl(logo?.path, logo?.upload_type);

        const prisma1 = prisma.$extends({
            result: {
                // theamOptions: {
                //     site_logo: {
                //         needs: { site_logo: true },
                //         compute(data) {
                //             if (data.site_logo) {
                //                 return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                //             } else {
                //                 return ``;
                //             }
                //         },
                //     },
                // }
            },
        });

        let optionsData = await prisma1.theamOptions.findFirst({
            select: {
                // id: true,
                // site_logo: true,
                site_name: true,
                // support_email: true,
                // office_address: true,
            }
        })

        console.log('options: ', optionsData);
        templateContent = templateContent.replace(regex, (match: any, group1: any) => {
            console.log("match, group1", match, group1)
            // Check if the dynamic content is 'dynamic_content'
            const checkReplace: any = {
                // header,
                // site_logo: optionsData?.site_logo,
                company_name: optionsData?.site_name,
                // company_team: ` ${optionsData?.site_name} team`,
                // support_email: optionsData?.support_email,
                // panel_name: optionsData?.site_name,
                // office_address: optionsData?.office_address
            }

            if (checkReplace[group1]) {
                // Replace it with your desired string
                return checkReplace[group1];
            } else {
                // If it's not 'dynamic_content', keep the original content
                return match;
            }
        });

        return templateContent;
    } catch (error) {
        console.error('Error rendaring template:', error);
    }
}

async function getNotifyMeEmailTemplate(content: string, header: string) {
    try {
        // Load the HTML template
        const templatePath = './services/email_templates/notifyMeTemplate.html';
        let templateContent = await fs.readFile(templatePath, 'utf-8');
        templateContent = templateContent.replace("[content]", content);

        // const { logo, company_name, company_team, support_email, panel_name } = await GENERAL_MODEL.findOne({}).exec();
        // const site_logo = await getImageUrl(logo?.path, logo?.upload_type);

        const prisma1 = prisma.$extends({
            result: {
                // theamOptions: {
                //     site_logo: {
                //         needs: { site_logo: true },
                //         compute(data) {
                //             if (data.site_logo) {
                //                 return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                //             } else {
                //                 return ``;
                //             }
                //         },
                //     },
                // }
            },
        });

        let optionsData = await prisma1.theamOptions.findFirst({
            select: {
                // id: true,
                // site_logo: true,
                site_name: true,
                support_email: true,
                // office_address: true,
            }
        })

        console.log('options: ', optionsData);
        templateContent = templateContent.replace(regex, (match: any, group1: any) => {
            console.log("match, group1", match, group1)
            // Check if the dynamic content is 'dynamic_content'
            const checkReplace: any = {
                // header,
                // site_logo: optionsData?.site_logo,
                company_name: optionsData?.site_name,
                // company_team: ` ${optionsData?.site_name} team`,
                support_email: optionsData?.support_email,
                // panel_name: optionsData?.site_name,
                // office_address: optionsData?.office_address
            }

            if (checkReplace[group1]) {
                // Replace it with your desired string
                return checkReplace[group1];
            } else {
                // If it's not 'dynamic_content', keep the original content
                return match;
            }
        });

        return templateContent;
    } catch (error) {
        console.error('Error rendaring template:', error);
    }
}

async function getContactUsAdminEmailTemplate(content: string, header: string) {
    try {
        // Load the HTML template
        const templatePath = './services/email_templates/contactUsAdminTemplate.html';
        let templateContent = await fs.readFile(templatePath, 'utf-8');
        templateContent = templateContent.replace("[content]", content);

        // const { logo, company_name, company_team, support_email, panel_name } = await GENERAL_MODEL.findOne({}).exec();
        // const site_logo = await getImageUrl(logo?.path, logo?.upload_type);

        const prisma1 = prisma.$extends({
            result: {
                // theamOptions: {
                //     site_logo: {
                //         needs: { site_logo: true },
                //         compute(data) {
                //             if (data.site_logo) {
                //                 return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                //             } else {
                //                 return ``;
                //             }
                //         },
                //     },
                // }
            },
        });

        let optionsData = await prisma1.theamOptions.findFirst({
            select: {
                // id: true,
                // site_logo: true,
                site_name: true,
                // support_email: true,
                // office_address: true,
            }
        })

        console.log('options: ', optionsData);
        templateContent = templateContent.replace(regex, (match: any, group1: any) => {
            console.log("match, group1", match, group1)
            // Check if the dynamic content is 'dynamic_content'
            const checkReplace: any = {
                // header,
                // site_logo: optionsData?.site_logo,
                company_name: optionsData?.site_name,
                // company_team: ` ${optionsData?.site_name} team`,
                // support_email: optionsData?.support_email,
                // panel_name: optionsData?.site_name,
                // office_address: optionsData?.office_address
            }

            if (checkReplace[group1]) {
                // Replace it with your desired string
                return checkReplace[group1];
            } else {
                // If it's not 'dynamic_content', keep the original content
                return match;
            }
        });

        return templateContent;
    } catch (error) {
        console.error('Error rendaring template:', error);
    }
}

async function getOrderReturnRequestReceiveAdminTemplate(content: string, header: string) {
    try {
        // Load the HTML template
        const templatePath = './services/email_templates/adminOrderReturnRequestReceiveTemplate.html';
        let templateContent = await fs.readFile(templatePath, 'utf-8');
        templateContent = templateContent.replace("[content]", content);

        // const { logo, company_name, company_team, support_email, panel_name } = await GENERAL_MODEL.findOne({}).exec();
        // const site_logo = await getImageUrl(logo?.path, logo?.upload_type);

        const prisma1 = prisma.$extends({
            result: {
                // theamOptions: {
                //     site_logo: {
                //         needs: { site_logo: true },
                //         compute(data) {
                //             if (data.site_logo) {
                //                 return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                //             } else {
                //                 return ``;
                //             }
                //         },
                //     },
                // }
            },
        });

        let optionsData = await prisma1.theamOptions.findFirst({
            select: {
                // id: true,
                // site_logo: true,
                site_name: true,
                // support_email: true,
                // office_address: true,
            }
        })

        console.log('options: ', optionsData);
        templateContent = templateContent.replace(regex, (match: any, group1: any) => {
            console.log("match, group1", match, group1)
            // Check if the dynamic content is 'dynamic_content'
            const checkReplace: any = {
                // header,
                // site_logo: optionsData?.site_logo,
                company_name: optionsData?.site_name,
                // company_team: ` ${optionsData?.site_name} team`,
                // support_email: optionsData?.support_email,
                // panel_name: optionsData?.site_name,
                // office_address: optionsData?.office_address
            }

            if (checkReplace[group1]) {
                // Replace it with your desired string
                return checkReplace[group1];
            } else {
                // If it's not 'dynamic_content', keep the original content
                return match;
            }
        });

        return templateContent;
    } catch (error) {
        console.error('Error rendaring template:', error);
    }
}


async function getOrderReturnRequestCustomerTemplate(content: string, header: string) {
    try {
        // Load the HTML template
        const templatePath = './services/email_templates/customerOrderReturnRequestTemplate.html';
        let templateContent = await fs.readFile(templatePath, 'utf-8');
        templateContent = templateContent.replace("[content]", content);

        // const { logo, company_name, company_team, support_email, panel_name } = await GENERAL_MODEL.findOne({}).exec();
        // const site_logo = await getImageUrl(logo?.path, logo?.upload_type);

        const prisma1 = prisma.$extends({
            result: {
                // theamOptions: {
                //     site_logo: {
                //         needs: { site_logo: true },
                //         compute(data) {
                //             if (data.site_logo) {
                //                 return `${process.env.BASE_PATH}/${process.env.THEAM_IMAGE_PATH}/${data.site_logo}`
                //             } else {
                //                 return ``;
                //             }
                //         },
                //     },
                // }
            },
        });

        let optionsData = await prisma1.theamOptions.findFirst({
            select: {
                // id: true,
                // site_logo: true,
                site_name: true,
                // support_email: true,
                // office_address: true,
            }
        })

        console.log('options: ', optionsData);
        templateContent = templateContent.replace(regex, (match: any, group1: any) => {
            console.log("match, group1", match, group1)
            // Check if the dynamic content is 'dynamic_content'
            const checkReplace: any = {
                // header,
                // site_logo: optionsData?.site_logo,
                company_name: optionsData?.site_name,
                // company_team: ` ${optionsData?.site_name} team`,
                // support_email: optionsData?.support_email,
                // panel_name: optionsData?.site_name,
                // office_address: optionsData?.office_address
            }

            if (checkReplace[group1]) {
                // Replace it with your desired string
                return checkReplace[group1];
            } else {
                // If it's not 'dynamic_content', keep the original content
                return match;
            }
        });

        return templateContent;
    } catch (error) {
        console.error('Error rendaring template:', error);
    }
}

export const otpSendEmail = async (to: string, { code, name, otp_type }: EmailObject) => {
    try {
        // const { email_content, email_send, email_subject } = await EMAIL_SETTING_MODEL.findOne({ email_type: 3 }, { email_content: 1, email_send: 1, email_subject: 1 }).exec();

        let getEmailData = await prisma.adminSetting.findFirst({
            where: {
                setting_id: "_OTPTEMPLATE"
            },
            select: {
                id: true,
                setting_id: true,
                metadata: true
            }
        });

        let emailData = getEmailData && getEmailData?.metadata ? JSON.parse(getEmailData?.metadata) : null;

        if (emailData && emailData?.send_notification == true) {
            console.log('data: ', emailData);
            let html_content: any = htmlContentReplaced(emailData?.content, { code, name }, 3);

            console.log('html_content ', html_content)
            html_content = await getEmailTemplate(html_content, "Email Verification");
            // await EMAIL(to, email_subject, html_content);
            await sendEmailToCustomer(to, emailData?.subject, html_content);
        }

        // if (email_send) {
        //     let html_content = htmlContentReplaced(email_content, { code, name }, 3);
        //     html_content = await getEmailTemplate(html_content, "Email Verification");
        //     await EMAIL(to, email_subject, html_content);
        // }
    } catch (error) {
        return error;
    }
}

export const orderSendEmail = async (to: string, { user_name, order_update_message, order_id, order_date, order_items, order_status, payment_method, item_subtotal, shipping_total, wallet_total, giftcardAmount, total, billing_address, shipping_address }: OrderEmailObject, emailType: string) => {
    try {
        const billing = `${billing_address.address_1}, ${billing_address.state}, ${billing_address.city}, ${billing_address.locality} ${billing_address.landmark}, ${billing_address.postcode}`;
        const shipping = `${shipping_address.address_1}, ${shipping_address.state}, ${shipping_address.city}, ${shipping_address.locality} ${shipping_address.landmark}, ${shipping_address.postcode}`;
        let getEmailData = await prisma.adminSetting.findFirst({
            where: {
                setting_id: "_ORDERTEMPLATE"
            },
            select: {
                id: true,
                setting_id: true,
                metadata: true
            }
        });

        let emailData = getEmailData && getEmailData?.metadata ? JSON.parse(getEmailData?.metadata) : null;

        async function generatePDF(htmlContent: string) {
            const browser = await puppeteer.launch({
                args: ['--no-sandbox', '--disable-setuid-sandbox'],
            });
            const page = await browser.newPage();
            await page.setContent(htmlContent);
            const pdfBuffer = await page.pdf({ format: 'A4' });
            await browser.close();
            return pdfBuffer;
        }

        if (emailData && emailData?.send_notification == true) {
            console.log('data: ', emailData);
            let html_content: any = htmlContentReplaced(emailData?.content, { user_name, order_update_message, order_id, order_date, order_items, order_status, payment_method, item_subtotal, shipping_total, wallet_total, total, billing, shipping }, 4);

            console.log('html_content ', html_content)
            html_content = await getOrderEmailTemplate(html_content, "Order Update", order_items);

            if (emailType === "completed_order" || emailType === "customer_invoice") {
                try {
                    const buffer = await generatePDF(html_content);
                    const orderID = Number((order_id).replace("#", ""));
                    const serviceRes: any = await orderService.getPdfService({
                        orderId: orderID,
                        pdfType: "invoice",
                    });
                    const order_id_barcode = `${process.env.BASE_PATH}/uploads/order/${orderID}/barcode/${orderID}_barcode.png`;
                    const invoicePdf = await orderInvoice({ order_id_barcode, ...serviceRes?.data })
                    const pdfBuffer = invoicePdf?.buffer
                    const send = await sendEmailToCustomer(to, emailData?.subject, html_content, undefined, pdfBuffer);
                    return true;
                } catch (error) {
                    console.error("Error creating PDF with Puppeteer:", error);
                }
            } else {
                await sendEmailToCustomer(to, emailData?.subject, html_content);
            }
        }

        // if (email_send) {
        //     let html_content = htmlContentReplaced(email_content, { code, name }, 3);
        //     html_content = await getEmailTemplate(html_content, "Email Verification");
        //     await EMAIL(to, email_subject, html_content);
        // }
    } catch (error) {
        return error;
    }
}

// export const orderSendEmail = async (to: string, { user_name, order_id, order_items, order_status, payment_method, item_subtotal, shipping_total, wallet_total, total, customer_address }: OrderEmailObject, emailType: string) => {
//     try {
//         // const { email_content, email_send, email_subject } = await EMAIL_SETTING_MODEL.findOne({ email_type: 3 }, { email_content: 1, email_send: 1, email_subject: 1 }).exec(); 

//         let getEmailData = await prisma.adminSetting.findFirst({
//             where: {
//                 setting_id: "_ORDERTEMPLATE"
//             },
//             select: {
//                 id: true,
//                 setting_id: true,
//                 metadata: true
//             }
//         });

//         let emailData = getEmailData && getEmailData?.metadata ? JSON.parse(getEmailData?.metadata) : null;

//         if (emailData && emailData?.send_notification == true) {
//             console.log('data: ', emailData);
//             let html_content: any = htmlContentReplaced(emailData?.content, { user_name, order_id, order_items, order_status, payment_method, item_subtotal, shipping_total, wallet_total, total, customer_address }, 4);

//             console.log('html_content ', html_content)
//             html_content = await getOrderEmailTemplate(html_content, "Order Update", order_items);


//             // await EMAIL(to, email_subject, html_content); 

//             if (emailType === "completed_order" || emailType === "customer_invoice") {
//                 const pdf = await htmlPdf.create(html_content);
//                 const buffer = pdf.toBuffer();

//                 await sendEmailToCustomer(to, emailData?.subject, html_content, buffer);
//             } else {
//                 await sendEmailToCustomer(to, emailData?.subject, html_content);
//             }
//         }

//         // if (email_send) { 
//         //     let html_content = htmlContentReplaced(email_content, { code, name }, 3); 
//         //     html_content = await getEmailTemplate(html_content, "Email Verification"); 
//         //     await EMAIL(to, email_subject, html_content); 
//         // } 
//     } catch (error) {
//         return error;
//     }
// }

export const orderWASendEmail = async ({ user_name, order_id, order_items, order_status, payment_method, item_subtotal, shipping_total, wallet_total, total, billing_address, shipping_address }: OrderEmailObject) => {
    try {

        let getEmailData = await prisma.adminSetting.findFirst({
            where: {
                setting_id: "_ORDERTEMPLATE"
            },
            select: {
                id: true,
                setting_id: true,
                metadata: true
            }
        });

        let emailData = getEmailData && getEmailData?.metadata ? JSON.parse(getEmailData?.metadata) : null;

        if (emailData && emailData?.send_notification == true) {
            console.log('data: ', emailData);
            let html_content: any = htmlContentReplaced(emailData?.content, { user_name, order_id, order_items, order_status, payment_method, item_subtotal, shipping_total, wallet_total, total, billing_address, shipping_address }, 4);

            console.log('html_content ', html_content)
            html_content = await getOrderEmailTemplate(html_content, "Order Update", order_items);

            const pdf = await htmlPdf.create(html_content);
            const buffer = pdf.toBuffer();

            return {
                success: true,
                buffer
            };
        }
    } catch (error) {
        return {
            success: false,
            error
        };
    }
}

export const orderInvoice = async (order_data: any) => {
    try {
        const templatePath = './services/email_templates/orderInvoiceTemplate.html';
        const templateContent = await fs.readFile(templatePath, 'utf8');
        const htmlContent = htmlContentReplaced(templateContent, order_data, 10);

        const file = { content: htmlContent };
        const options = { format: 'A4' };

        const buffer = await pdf.generatePdf(file, options);
        return { success: true, buffer };
    } catch (error) {
        console.error('PDF generation error:', error);
        return { success: false, error };
    }
};

// export const orderInvoice = async (order_data: any) => {
//     try {
//         const templatePath = './services/email_templates/orderInvoiceTemplate.html';

//         let templateContent = await fs.readFile(templatePath, 'utf-8');

//         let html_content: any = htmlContentReplaced(templateContent, order_data, 10);

//         console.log('<-- html_content of invoice replaced Here -->')
//         // html_content = await getInvoiceTemplate(html_content, "Order Update", "order_items");


//         // await EMAIL(to, email_subject, html_content);

//         // if (emailType === "completed_order" || emailType === "customer_invoice") {

//         const options: htmlPdf.CreateOptions = {
//             port: 8082, // port Chrome is listening on,
//             completionTrigger: new htmlPdf.CompletionTrigger.Timer(5000),
//         };

//         const pdf = await htmlPdf.create(html_content, options);
//         console.log("<== Here invoice html to pdf created successfully ==>");
//         const buffer = pdf.toBuffer();
//         console.log("<== Here invoice pdf to buffer created successfully ==>");

//         return {
//             success: true,
//             buffer
//         };

//         // await sendEmailToCustomer(to, emailData?.subject, html_content, buffer);
//         // } else {
//         //     await sendEmailToCustomer(to, emailData?.subject, html_content);
//         // }
//         // }

//         // if (email_send) {
//         //     let html_content = htmlContentReplaced(email_content, { code, name }, 3);
//         //     html_content = await getEmailTemplate(html_content, "Email Verification");
//         //     await EMAIL(to, email_subject, html_content);
//         // }
//     } catch (error) {
//         return {
//             success: false,
//             error
//         };
//     }
// }
/////////////////////////////////////////////////////////////////

///////////////////////////////////////////////////////////
// export const orderInvoice = async (order_data: any) => {
//     try {
//         console.log("order_data+++++++++++++++>>>>>>>>>", order_data);
//         const templatePath = './services/email_templates/orderInvoiceTemplate.html';
//         const templateContent = await fs.readFile(templatePath, 'utf8');
//         const htmlContent = htmlContentReplaced(templateContent, order_data, 10);

//         console.log('<-- HTML content of invoice replaced -->');
//         const browser = await puppeteer.launch({
//             headless: true,
//             // args: ['--no-sandbox', '--disable-setuid-sandbox'],
//             args: [
//                 '--no-sandbox',
//                 '--disable-setuid-sandbox',
//                 '--disable-dev-shm-usage'
//                 // '--no-crash-reporting',  // Disable crash reporting
//                 // '--disable-gpu',         // Disable GPU hardware acceleration
//                 // '--disable-software-rasterizer', // Disable software rasterizer for additional stability
//             ],
//             // ignoreDefaultArgs: ['--disable-extensions'],
//             // dumpio: true
//         });
//         const page = await browser.newPage();
//         await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });
//         const buffer = await page.pdf({
//             format: 'A4',
//             printBackground: true,
//         });

//         console.log('<== Invoice HTML to PDF created successfully ==>');
//         await browser.close();
//         // --------------------------------------------------------
//         // const browser = await puppeteer.launch();
//         // const page = await browser.newPage();
//         // await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });

//         // // Generate PDF
//         // const buffer = await page.pdf({ path: `./uploads/order/${order_data.orderDetails.invoice_no}/${order_data.orderDetails.invoice_no}_invoice.pdf`, format: 'A4' });

//         // await browser.close();
//         return { success: true, buffer };

//     } catch (error) {
//         console.error('Error generating invoice PDF:', error);
//         return { success: false, error };
//     }
// };

////////////////////////////////////////////////////////////////////////
// export const orderInvoice = async (order_data: any) => {
//     try {
//         const templatePath = './services/email_templates/orderInvoiceTemplate.html';
//         let templateContent = await fs.readFile(templatePath, 'utf-8');
//         let html_content: any = htmlContentReplaced(templateContent, order_data, 10);

//         console.log('<-- html_content of invoice replaced Here -->');
//         const browser = await puppeteer.launch({
//             args: ['--no-sandbox', '--disable-setuid-sandbox'],
//         });
//         const page = await browser.newPage();
//         await page.setContent(html_content, { waitUntil: 'load' });

//         const buffer = await page.pdf({ format: 'A4', printBackground: true });

//         console.log("<== Here invoice html to pdf created successfully ==>");
//         await browser.close();

//         return {
//             success: true,
//             buffer,
//         };
//     } catch (error) {
//         console.error("Error generating invoice PDF:", error);
//         return {
//             success: false,
//             error,
//         };
//     }
// };

////////////////////////////////////////////////////////////////
// export const orderPackageSlip = async (order_data: any) => {
//     try {
//         const templatePath = './services/email_templates/orderPackageSlipTemplate.html';
//         let templateContent = await fs.readFile(templatePath, 'utf-8');
//         let html_content: any = htmlContentReplaced(templateContent, order_data, 11);

//         console.log('<-- html_content of packing_slip replaced Here -->');

//         const browser = await puppeteer.launch({
//             args: ['--no-sandbox', '--disable-setuid-sandbox'],
//         });
//         const page = await browser.newPage();
//         await page.setContent(html_content, { waitUntil: 'load' });

//         const buffer = await page.pdf({ format: 'A4', printBackground: true });
//         console.log("<== Here packing_slip pdf to buffer created successfully ==>");

//         await browser.close();
//         return {
//             success: true,
//             buffer,
//         };
//     } catch (error) {
//         console.error("Error generating package slip PDF:", error);
//         return {
//             success: false,
//             error,
//         };
//     }
// };

// Helper function to convert image URL to base64
export const orderPackageSlip2 = async (order_data: any) => {
    try {
        // const templatePath = './services/email_templates/orderPackageSlipTemplate.html';
        // const templateContent = await fs.readFile(templatePath, 'utf8');
        // const htmlContent = htmlContentReplaced(templateContent, order_data, 11);

        const htmlContent = await compileTemplate("packingSlipTemplate.hbs", order_data);

        const file = { content: htmlContent };
        const options = { format: 'A4' };

        const buffer = await pdf.generatePdf(file, options);

        console.log('<== Package slip PDF buffer created successfully ==>');
        return { success: true, buffer };
    } catch (error) {
        console.error('Error generating package slip PDF:', error);
        return { success: false, error };
    }
};

// export const orderPackageSlip = async (order_data: any) => {
//     try {
//         // const templatePath = './services/email_templates/orderPackageSlipTemplate.html';
//         // const templateContent = await fs.readFile(templatePath, 'utf8');
//         // const htmlContent = htmlContentReplaced(templateContent, order_data, 11);
//         const htmlContent = await compileTemplate("packingSlipTemplate.hbs", order_data);

//         console.log('<-- HTML content of package slip replaced -->');
//         const browser = await puppeteer.launch({
//             headless: true,
//             // executablePath: '/usr/bin/chromium',
//             args: [
//                 '--no-sandbox',
//                 '--disable-setuid-sandbox',
//                 '--disable-web-security',
//                 '--allow-running-insecure-content',
//                 '--allow-file-access-from-files',
//                 '--disable-features=IsolateOrigins,site-per-process',
//                 '--disable-site-isolation-trials'
//             ]
//         });

//         const page = await browser.newPage();
//         await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });
//         const buffer = await page.pdf({
//             format: 'A4',
//             printBackground: true,
//         });

//         console.log('<== Package slip PDF buffer created successfully ==>');

//         await browser.close();
//         return { success: true, buffer };
//     } catch (error) {
//         console.error('Error generating package slip PDF:', error);
//         return { success: false, error };
//     }
// };

export const orderPackageSlip = async (order_data: any) => {
    try {
        const htmlContent = await compileTemplate("packingSlipTemplate.hbs", order_data);

        const browser = await puppeteer.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-web-security',
                '--allow-running-insecure-content',
                '--allow-file-access-from-files',
                '--disable-features=IsolateOrigins,site-per-process',
                '--disable-site-isolation-trials'
            ]
        });

        const page = await browser.newPage();

        // ---- IMPORTANT FIX ----
        const dataUrl =
            'data:text/html;charset=utf-8,' + encodeURIComponent(htmlContent);

        await page.goto(dataUrl, {
            waitUntil: 'networkidle2'
        });
        // -----------------------

        const buffer = await page.pdf({
            format: 'A4',
            printBackground: true,
        });

        await browser.close();
        return { success: true, buffer };

    } catch (error) {
        console.error('Error generating package slip PDF:', error);
        return { success: false, error };
    }
};

export const guestUserToCustomerEmail = async (to: any, { message, name, currentPassword, phoneNo, currentemail }: any) => {
    try {
        const html_content = `
        <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta http-equiv="X-UA-Compatible" content="IE=edge">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Customer Details</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        line-height: 1.6;
                        margin: 0;
                        padding: 20px;
                        background-color: #f0f0f0;
                    }
                    .container {
                        max-width: 600px;
                        margin: auto;
                        background-color: #ffffff;
                        padding: 20px;
                        border-radius: 5px;
                        box-shadow: 0 0 10px rgba(0,0,0,0.1);
                    }
                    .header {
                        background-color: #007bff;
                        color: #ffffff;
                        padding: 10px;
                        text-align: center;
                        border-top-left-radius: 5px;
                        border-top-right-radius: 5px;
                    }
                    .content {
                        padding: 20px;
                    }
                    .footer {
                        text-align: center;
                        margin-top: 20px;
                        color: #666666;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h2>Customer Details</h2>
                    </div>
                    <div class="content">
                        <p>Hello, ${message}</p>
                        <p>Thank you for your recent purchase And here are your Account details:</p>
                        <ul>
                            <li><strong>Name:</strong> ${name}</li>
                            <li><strong>Email:</strong> ${currentemail}</li>
                            <li><strong>Phone:</strong> ${phoneNo}</li>
                            <li><strong>Password:</strong> ${currentPassword}</li>
                            <!-- Add more details as needed -->
                        </ul>
                        <p>If you have any questions or need further assistance, please don't hesitate to contact us.</p>
                        <p>Best regards,<br> Pinkpaws</p>
                    </div>
                    <div class="footer">
                        <p>&copy; 2024 Pinkpaws. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>

        `;

        // let getEmailData = await prisma.adminSetting.findFirst({
        //     where: {
        //         setting_id: "_OTPTEMPLATE"
        //     },
        //     select: {
        //         id: true,
        //         setting_id: true,
        //         metadata: true
        //     }
        // });

        // let emailData = getEmailData && getEmailData?.metadata ? JSON.parse(getEmailData?.metadata) : null;

        // if (emailData && emailData?.send_notification == true) {
        //     console.log('data: ', emailData);
        //     let html_content: any = htmlContentReplaced(emailData?.content, { code, name }, 3);

        //     console.log('html_content ', html_content)
        //     html_content = await getEmailTemplate(html_content, "Email Verification");
        // await EMAIL(to, email_subject, html_content);
        await sendEmailToCustomer(to, "Pinkpaws: Customer account created.", html_content);
        // }

        // if (email_send) {
        //     let html_content = htmlContentReplaced(email_content, { code, name }, 3);
        //     html_content = await getEmailTemplate(html_content, "Email Verification");
        //     await EMAIL(to, email_subject, html_content);
        // }
    } catch (error) {
        return error;
    }
}

export const contactUsPosterSendEmail = async (to: string, data: ContactUsPostObject) => {
    try {
        let getEmailData = await prisma.adminSetting.findFirst({
            where: {
                setting_id: "_CONTACTUSPOSTER"
            },
            select: {
                id: true,
                setting_id: true,
                metadata: true
            }
        });

        let emailData = getEmailData && getEmailData?.metadata ? JSON.parse(getEmailData?.metadata) : null;

        if (emailData && emailData?.send_notification == true) {
            console.log('data: ', emailData);
            let html_content: any = htmlContentReplaced(emailData?.content, data, 5);

            console.log('html_content ', html_content)
            html_content = await getContactUsPosterEmailTemplate(html_content, data?.subject);


            let optionsData = await prisma.theamOptions.findFirst({
                select: {
                    // id: true,
                    // site_logo: true,
                    site_name: true,
                    // support_email: true,
                    // office_address: true,
                }
            })

            let subject = emailData?.subject;

            if (optionsData?.site_name) {
                subject = subject.replace(regex, (_: any, group: string) => {
                    if (group == "company_name") {
                        return `${optionsData?.site_name}`
                    }
                })
            }

            await sendEmailToCustomer(to, subject, html_content);

        }
    } catch (error) {
        return error;
    }
}

export const contactUsAdminSendEmail = async (data: ContactUsPostObject) => {
    try {
        let getEmailData = await prisma.adminSetting.findFirst({
            where: {
                setting_id: "_CONTACTUSADMIN"
            },
            select: {
                id: true,
                setting_id: true,
                metadata: true
            }
        });

        let emailData = getEmailData && getEmailData?.metadata ? JSON.parse(getEmailData?.metadata) : null;

        if (emailData && emailData?.send_notification == true) {
            console.log('data: ', emailData);
            let to = (emailData?.to_email_address).trim();
            let ccEmails = emailData?.cc_email_address;
            let ccEmailArray: any = [];

            if (ccEmails != '') {
                // Split the input string by comma to get individual email addresses
                const emails = ccEmails.split(',');

                // Iterate through each email address and validate
                for (let i = 0; i < emails.length; i++) {
                    let email = emails[i].trim();
                    ccEmailArray.push(email);
                }
            }

            let bccEmails = emailData?.bcc_email_address;
            let bccEmailArray = [];

            if (bccEmails != '') {
                // Split the input string by comma to get individual email addresses
                const emails = bccEmails.split(',');

                // Iterate through each email address and validate
                for (let i = 0; i < emails.length; i++) {
                    let email = emails[i].trim();
                    bccEmailArray.push(email);
                }
            }

            let html_content: any = htmlContentReplaced(emailData?.content, data, 6);

            console.log('html_contentd ', html_content)
            html_content = await getContactUsAdminEmailTemplate(html_content, data?.subject);


            let optionsData = await prisma.theamOptions.findFirst({
                select: {
                    // id: true,
                    // site_logo: true,
                    site_name: true,
                    support_email: true,
                    // office_address: true,
                }
            })

            let subject = emailData?.subject;

            if (optionsData?.site_name) {
                subject = subject.replace(regex, (_: any, group: string) => {
                    if (group == "company_name") {
                        return `${optionsData?.site_name}`
                    }
                })
            }

            if (to == '' || to == undefined || to == null) {
                if (optionsData?.support_email != null && optionsData?.support_email != undefined && optionsData?.support_email != '') {
                    to = (optionsData?.support_email).trim()
                    await sendEmailToCustomer(to.trim(), subject, html_content, undefined, ccEmailArray, bccEmailArray);
                }
            } else {
                await sendEmailToCustomer(to.trim(), subject, html_content, undefined, ccEmailArray, bccEmailArray);
            }
        }
    } catch (error) {
        return error;
    }
}

export const orderReturnRequestReceiveAdminSendEmail = async (data: any) => {
    try {
        let default_content = `
        <ul>
        <li><strong>Order Number:</strong> [order_number]</li>
        <li><strong>Order Status:</strong> [order_status]</li>
        <li><strong>Contact Information:</strong> [customer_details]</li>
        </ul>
        `;

        let html_content: any = htmlContentReplaced(default_content, data, 8);

        console.log('html_contentd ', html_content)
        html_content = await getOrderReturnRequestReceiveAdminTemplate(html_content, "");


        let optionsData = await prisma.theamOptions.findFirst({
            select: {
                // id: true,
                // site_logo: true,
                site_name: true,
                support_email: true,
                // office_address: true,
            }
        })

        // let subject = emailData?.subject;

        // if (optionsData?.site_name) {
        //     subject = subject.replace(regex, (_: any, group: string) => {
        //         if (group == "company_name") {
        //             return `${optionsData?.site_name}`
        //         }
        //     })
        // }

        if (optionsData?.support_email != null && optionsData?.support_email != undefined && optionsData?.support_email != '') {
            let to = (optionsData?.support_email).trim()
            await sendEmailToCustomer(to, "Order Return", html_content);
        }

    } catch (error) {
        return error;
    }
}

export const orderReturnRequestCustomerSendEmail = async (to: string, data: any) => {
    try {
        let optionsData = await prisma.theamOptions.findFirst({
            select: {
                // id: true,
                // site_logo: true,
                site_name: true,
                support_email: true,
                // office_address: true,
            }
        })

        let default_content = `
        <ul>
        <li><strong>Order Number:</strong> [order_number]</li>
        <li><strong>Order Status:</strong> [order_status]</li>
        <li><strong>Support Email:</strong> [support_email]</li>
        </ul>
        `;

        let html_content: any = htmlContentReplaced(default_content, { ...data, support_email: optionsData?.support_email }, 9);

        console.log('html_contentd ', html_content)
        html_content = await getOrderReturnRequestCustomerTemplate(html_content, "");

        // let subject = emailData?.subject;

        // if (optionsData?.site_name) {
        //     subject = subject.replace(regex, (_: any, group: string) => {
        //         if (group == "company_name") {
        //             return `${optionsData?.site_name}`
        //         }
        //     })
        // }

        if (to !== '' || to !== undefined || to !== null) {
            await sendEmailToCustomer(to, "Order Return", html_content);
        }
    } catch (error) {
        return error;
    }
}