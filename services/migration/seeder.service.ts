import axios from "axios";
import { service_error, service_success } from "../../_helpers/response.helper";
import { Prisma, PrismaClient } from '@prisma/client'
import prisma from "../../util/prisma_client";

class SeederService {
    constructor() { }

    async seedStatusTable() {
        try {
            const res = await prisma.status.createMany({
                data: [
                    {
                        title: "Published"
                    },
                    {
                        title: "Pending Review"
                    },
                    {
                        title: "Draft"
                    },
                    {
                        title: "Pending"
                    },
                    {
                        title: "Approve"
                    },
                    {
                        title: "Reject"
                    },
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedRoleTable() {
        try {
            const res = await prisma.role.createMany({
                data: [
                    {
                        label: "all"
                    },
                    {
                        label: "administrator"
                    },
                    {
                        label: "editor"
                    },
                    {
                        label: "author"
                    },
                    {
                        label: "contributor"
                    },
                    {
                        label: "subscriber"
                    },
                    {
                        label: "shop_manager"
                    },
                    {
                        label: "customer"
                    },
                    {
                        label: "admin"
                    },
                    {
                        label: "guest"
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedProductVideoTypeTable() {
        try {
            const res = await prisma.productVideoType.createMany({
                data: [
                    {
                        title: "Youtube Video"
                    },
                    {
                        title: "Vimeo Video"
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedProductTypeTable() {
        try {
            const res = await prisma.productType.createMany({
                data: [
                    {
                        title: "Simple Product"
                    },
                    {
                        title: "Variable Product"
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedProductStockStatusTable() {
        try {
            const res = await prisma.productStockStatus.createMany({
                data: [
                    {
                        title: "In stock"
                    },
                    {
                        title: "Out of stock"
                    },
                    {
                        title: "On backorder"
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedOrderStateTable() {
        try {
            const res = await prisma.orderState.createMany({
                data: [
                    {
                        code: 1,
                        title: 'pending'
                    },
                    {
                        code: 2,
                        title: 'processing'
                    },
                    {
                        code: 3,
                        title: 'on hold'
                    },
                    {
                        code: 4,
                        title: 'completed'
                    },
                    {
                        code: 5,
                        title: 'cancelled'
                    },
                    {
                        code: 6,
                        title: 'refunded'
                    },
                    {
                        code: 7,
                        title: 'payment failed'
                    },
                    {
                        code: 8,
                        title: 'draft'
                    },
                    {
                        code: 9,
                        title: 'cancelled without refund'
                    },
                    {
                        code: 10,
                        title: 'return without refund'
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedMenuTypeTable() {
        try {
            const res = await prisma.menuType.createMany({
                data: [
                    {
                        name: 'Header Menu',
                        code: 1
                    },
                    {
                        name: 'Online Shopping',
                        code: 2
                    },
                    {
                        name: 'Quick Links',
                        code: 3
                    },
                    {
                        name: 'Explore',
                        code: 4
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedDiscountFilterTypeTable() {
        try {
            const res = await prisma.discountFiltertype.createMany({
                data: [
                    {
                        lable: 'products',
                    },
                    {
                        lable: 'category',
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedDiscountTypeTable() {
        try {
            const res = await prisma.discountType.createMany({
                data: [
                    {
                        lable: 'Bulk Discount',
                    },
                    {
                        lable: 'Buy x & Get y',
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedCatalogVisibilitiesTable() {
        try {
            const res = await prisma.productCatalogVisibility.createMany({
                data: [
                    {
                        title: 'visible',
                    },
                    {
                        title: 'catalog',
                    },
                    {
                        title: 'search',
                    },
                    {
                        title: 'hidden'
                    }
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedUserSettingCategoriesTable() {
        try {
            const res = await prisma.userSettingCategory.createMany({
                data: [
                    {
                        name: "Push",
                        key: "_push",
                    },
                    {
                        name: 'My Orders',
                        key: "_push_my_orders",
                        parent: 1
                    },
                    {
                        name: 'Abandoned Cart',
                        key: "_push_abandoned_cart",
                        parent: 1
                    },
                    {
                        name: 'Restock Reminders',
                        key: "_push_restock_reminders",
                        parent: 1
                    },
                    {
                        name: 'New Offers',
                        key: "_push_new_offers",
                        parent: 1
                    },
                    {
                        name: 'Announcement',
                        key: "_push_announcement",
                        parent: 1
                    },
                    {
                        name: 'Email',
                        key: "_email"
                    },
                    {
                        name: 'My Orders',
                        key: "_email_my_orders",
                        parent: 7
                    },
                    {
                        name: 'Abandoned Cart',
                        key: "_email_abandoned_cart",
                        parent: 7
                    },
                    {
                        name: 'Restock Reminders',
                        key: "_email_restock_reminders",
                        parent: 7
                    },
                    {
                        name: 'New Offers',
                        key: "_email_new_offers",
                        parent: 7
                    },
                    {
                        name: 'Announcement',
                        key: "_email_announcement",
                        parent: 7
                    },
                    {
                        name: 'SMS',
                        key: "_sms"
                    },
                    {
                        name: 'My Orders',
                        key: "_sms_my_orders",
                        parent: 13
                    },
                    {
                        name: 'Abandoned Cart',
                        key: "_sms_abandoned_cart",
                        parent: 13
                    },
                    {
                        name: 'Restock Reminders',
                        key: "_sms_restock_reminders",
                        parent: 13
                    },
                    {
                        name: 'New Offers',
                        key: "_sms_new_offers",
                        parent: 13
                    },
                    {
                        name: 'Announcement',
                        key: "_sms_announcement",
                        parent: 13
                    },
                    {
                        name: 'WhatsApp',
                        key: "_whatsapp"
                    },
                    {
                        name: 'My Orders',
                        key: "_whatsapp_my_orders",
                        parent: 19
                    },
                    {
                        name: 'Abandoned Cart',
                        key: "_whatsapp_abandoned_cart",
                        parent: 19
                    },
                    {
                        name: 'Restock Reminders',
                        key: "_whatsapp_restock_reminders",
                        parent: 19
                    },
                    {
                        name: 'New Offers',
                        key: "_whatsapp_new_offers",
                        parent: 19
                    },
                    {
                        name: 'Announcement',
                        key: "_whatsapp_announcement",
                        parent: 19
                    },
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }

    async seedAdminSettingTable() {
        try {
            const res = await prisma.adminSetting.createMany({
                data: [
                    {
                        setting_id: '_SMTP',
                        metadata: '{"formEmail":"mail@altisinfonet.com","userName":"Santo Biswas","password":"xsmtpsib-e516bf4777aaeb7bab2200575e4e1763bb2b45e7643fef567ce48451b4307c0d-JDMr2VPZcvyqSTUF","host":"smtp-relay.sendinblue.com","smtpPort":587,"smtpSSL":false}'
                    },
                    {
                        setting_id: '_SMS',
                        metadata: '{"url":"https://api.textlocal.in/send","sender":"PNKPWS","apikey":"NDgzNTQ4NGY3NjM5NzQzNDY1NGE0MjMyNjQ0NjU5NGE="}'
                    },
                    {
                        setting_id: '_WHATSAPP',
                        metadata: '{"apiKey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY3NzM5ZjE3YTc0YjA5MGMwNjQ0NTVjZSIsIm5hbWUiOiJBbHRpcyBJbmZvbmV0IiwiYXBwTmFtZSI6IkFpU2Vuc3kiLCJjbGllbnRJZCI6IjY3NzM5ZjE2YTc0YjA5MGMwNjQ0NTVhMiIsImFjdGl2ZVBsYW4iOiJOT05FIiwiaWF0IjoxNzM1NjMwNjE1fQ.xKlAALeilKDv3HMvYt4mz9fOPRKq2zVgOZD6j9hMCbw","apiSecrect":"","url":"https://backend.api-wa.co/campaign/mds-digital/api/v2"}'
                    },
                    {
                        setting_id: '_OTPTEMPLATE',
                        metadata: '{"send_notification":true,"subject":"Email OTP Validation","content":"<p>Dear Customer,</p><p>You are receiving this email so we can confirm this email address for your account. To finish verifying your email address, enter the provided code.</p><p>Code: <strong>[code]</strong></p><p>if you did not request this email, please contact a support at [support_email]</p>"}'
                    },
                    {
                        setting_id: '_ORDERTEMPLATE',
                        metadata: '{"send_notification":true,"subject":"Order Update","content":"<p>Dear [user_name],</p><p><br></p><p><u>Order Details:</u></p><p><br></p><p>Order number: [order_id]</p><p>Billing Address: [customer_address]</p><p>Order Status: [order_status]</p><p>Payment Method: [payment_method]</p><p>Sub Total: [item_subtotal]</p><p>Shipping Amount: [shipping_total]</p><p>Wallet Amount: [wallet_total]</p><p>Total: [total]</p><p>if you did not request this email, please contact support at [support_email]</p>"}'
                    },
                    {
                        setting_id: '_CONTACTUSADMIN',
                        metadata: '{"send_notification":true,"subject":"Contact Us Submission from [company_name]","content":"<p>The following information has been submitted through the Contact Us form:</p><p><br></p><p>[message_details]</p><p><br></p><p>Sincerely,</p><p>[company_name]</p>","to_email_address":"","cc_email_address":"milan@altisinfonet.in","bcc_email_address":""}'
                    },
                    {
                        setting_id: '_CONTACTUSPOSTER',
                        metadata: '{"send_notification":true,"subject":"Thank you for your interest in [company_name]","content":"<p>Dear [name]</p><p><br></p><p>Your email has been successfully sent to [company_name]. We look forward to contacting you soon!</p><p><br></p><p>Thank you</p><p>[company_name]</p>"}'
                    },
                    {
                        setting_id: '_NOTIFYMEPOSTER',
                        metadata: '{"send_notification":true,"subject":"Notification: Product Availability Update","content":"<p>Dear,</p><p>We are writing to inform you that the product you were interested in, [product_name], is now back in stock!</p><p><br></p><p>Feel free to visit our website and place your order now before it runs out again!</p><p>Thank you for choosing [company_name] for your shopping needs. Should you have any questions or require further assistance, please do not hesitate to contact our customer support team at [support_email].</p>"}'
                    },
                    {
                        setting_id: '_DEFAULT_META_INFO',
                        metadata: '{"meta_title":"meta onefff","meta_description":"test default meta desc","meta_keyword":"keyOne","id":"11"}'
                    },
                    {
                        setting_id: '_APICLIENT',
                        metadata: '{"apiKey":"f96d5163-a28c-443a-bfc5-eaf80afccfbd","apiSecret":"295a689cc7103fa4e29ebccf43476c4d9ae429b03f940e7cbee3daaa19160846","clientApiSecret":"94e7ae0981b61a9f46b94e22f78cbb0e141550ab660db3b2de1070ad6356a50c"}'
                    },
                    {
                        setting_id: '_ORDERINVOICE',
                        metadata: '{"value":"cart_alert_template#en_US"}'
                    },
                    {
                        setting_id: '_WPORDERCAMPAIGN',
                        metadata: '{"value":"confirm_order_campaign"}'
                    },
                    {
                        setting_id: '_ABANDONEDCART',
                        metadata: '{"value":"abandoned_cart_campaign"}'
                    },
                    {
                        setting_id: '_OTPWHATSAPP',
                        metadata: '{"value":"send_otp_campaign"}'
                    },
                    {
                        setting_id: '_NOTIFYME',
                        metadata: '{"value":"notify_me_ed"}'
                    },
                    {
                        setting_id: '_GENESYSINVOICE',
                        metadata: '{"cod_transporterId":"299","online_transporterId":"303","tenderId":"1"}'
                    },
                    {
                        setting_id: '_ORDERPLACED',
                        metadata: '{"value":"order_placed"}'
                    },
                    {
                        setting_id: '_ORDERCANCEL',
                        metadata: '{"value":"order_cancel_o2"}'
                    },
                ]
            });
            return service_success(res);
        } catch (error) {
            return service_error(error);
        }
    }
}

export default new SeederService;