import { getShortUrl } from '../../util/common';
import prisma from '../../util/prisma_client';
import Woplsmsclass from './wopl-sms-class';

const session: any = {}; // Your session data
const woplcommon: any = {}; // Your common utilities

const woplSMS = new Woplsmsclass(session, woplcommon);

const _OTP_SMS_SEND = (otp: number, Pnumber: string, otp_type: string): void => {

    let messageOption;
    switch (otp_type) {
        case "register":
            messageOption = 0;
            break;
        case "login":
            messageOption = 1;
            break;
        case "delete account":
            messageOption = 6;
            break;
        case "data request":
            messageOption = 9;
            break;
        default:
            console.error("Invalid OTP type.");
            return;
    }

    const messageParams = woplSMS.getMessage(messageOption, otp ? otp : '1234');
    console.log("messageParams", messageParams, otp, Pnumber);
    if ('smsMessage' in messageParams) {
        woplSMS.sendSMS({ numbers: Pnumber ? [Pnumber] : [''], smsMessage: messageParams.smsMessage })
            .then(result => console.log('SMS send result:', result))
            .catch(error => console.error('Error:', error));
    } else {
        console.error('Failed to get SMS message.');
    }
}

const sendOrderSMS = async (order_id: number) => {
    const userData = await prisma.order.findFirst({
        where: {
            id: order_id,
        },
        select: {
            user: {
                select: {
                    first_name: true,
                    last_name: true,
                    phone_no: true
                }
            }
        }
    })
    const phone_number = userData?.user.phone_no
    const user_name = `${userData?.user.first_name} ${userData?.user.last_name}`

    const messageParams = woplSMS.getMessage(7, user_name, order_id);
    // const messageParams2 = woplSMS.getMessage(8);

    // console.log("messageParams-------------->>>>>>>>>>>>>>", messageParams);

    if ('smsMessage' in messageParams) {
        woplSMS.sendSMS({ numbers: phone_number ? [phone_number] : [], smsMessage: messageParams.smsMessage })
            .then(result => console.log('SMS send result:::::::::::', result))
            .catch(error => console.error('Error:', error));
    } else {
        console.error('Failed to get SMS message.');
    }
}

const sendNotifyMeSMS = async (product_id: bigint, phone_number: number) => {
    const phone = `${phone_number}`
    const productData = await prisma.product.findFirst({
        where: {
            id: product_id
        },
        select: {
            name: true,
            permalink: true
        }
    })
    const productName = productData?.name
    const productUrl = productData?.permalink ? productData?.permalink : ''
    const shortProductUrl = "https://pinkstore.altisinfonet.in/" //await getShortUrl(productUrl);

    const messageParams = woplSMS.getMessage(4, productName, shortProductUrl);

    // console.log("messageParams-------------->>>>>>>>>>>>>>", messageParams);

    if ('smsMessage' in messageParams) {
        woplSMS.sendSMS({ numbers: phone ? [phone] : [], smsMessage: messageParams.smsMessage })
            .then(result => console.log('SMS send result:::::::::::', result))
            .catch(error => console.error('Error:', error));
    } else {
        console.error('Failed to get SMS message.');
    }
}

export {
    _OTP_SMS_SEND,
    sendOrderSMS,
    sendNotifyMeSMS
}

// woplSMS.get_shorturl('https://example.com')
//     .then(shorturl => {
//         if (shorturl) {
//             console.log('Short URL:', shorturl);
//         } else {
//             console.error('Failed to create short URL.');
//         }
//     })
//     .catch(error => console.error('Error:', error));
