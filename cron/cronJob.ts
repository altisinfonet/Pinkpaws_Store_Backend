import cron from 'node-cron';
import productService from "../services/product.service";
import userService from '../services/user.service';
import orderService from '../services/order.service';
import whatsappService from '../services/whatsapp.service';
import { implementDiscountsService } from '../services/wooDiscount.service';
import gift_cartService from '../services/gift_cart.service';
import notifyMeService from '../services/notify.me.service';
import { indexAllProducts, indexCategoryBrandRanking } from '../services/elasticsearch/elasticsearch.service';

const TIMEZONE = process.env.TIMEZONE || "Asia/Kolkata";

cron.schedule('1 0 * * *', async () => {
    console.log("Update all discounts at 12:01 AM");
    await implementDiscountsService();
}, { timezone: TIMEZONE })

cron.schedule('5 0 * * *', async () => {
    console.log("Running gift card expiry at 12:05 AM");
    await gift_cartService.expireGiftCard();
}, { timezone: TIMEZONE });

cron.schedule('0 5 * * *', async () => {
    console.log("Running product status update at 5 AM");
    await productService.updateProductStatusManuallyService();
}, { timezone: TIMEZONE });

cron.schedule('0 */6 * * *', async () => {
    console.log("Updates cumulative product stock by branch at 6 AM");
    await productService.updateProductStockService();
}, { timezone: TIMEZONE });

cron.schedule('0 */6 * * *', async () => {
    console.log("Running product stock status update every 6 hours");
    await productService.updateProductStockStatusService();
}, { timezone: TIMEZONE });

cron.schedule('0 8 * * *', async () => {
    console.log('Updates users billing-shipping address at 8 PM');
    await userService.updateAddressService();
}, { timezone: TIMEZONE });

cron.schedule('0 9 * * *', async () => {
    console.log("Send notify me Whatsapp messages at 9 AM");
    await whatsappService.sendNotifyWp();
    await notifyMeService.sendNotifyMeNotificationService();
}, { timezone: TIMEZONE });

cron.schedule('0 10 * * *', async () => {
    console.log("Create product feed xml file at 10 AM");
    await productService.getProductFeedsService();
}, { timezone: TIMEZONE });

cron.schedule('0 11 * * *', async () => {
    console.log('Send abandoned cart whatsapp messages at 11 AM');
    await whatsappService.sendWpAbandonedCart();
}, { timezone: TIMEZONE });

cron.schedule('0 12 * * *', async () => {
    console.log('Elastic search indexing at 12 PM');
    await indexAllProducts();
    await indexCategoryBrandRanking();
}, { timezone: TIMEZONE });

cron.schedule('*/30 * * * *', async () => {
    console.log("Pending order status updated every 30 mins");
    await orderService.updateOrderStatus();
}, { timezone: TIMEZONE });

cron.schedule('*/15 * * * *', async () => {
    console.log("Payment Failed order status updated every 15 mins");
    await orderService.razorpayPaymentFailedOrderCheck();
}, { timezone: TIMEZONE });

// cron.schedule("*/10 * * * *", async () => {
//     console.log("Running guest user cleanup in every 10 mins");
//     const BATCH_SIZE = 500;
//     let deleted: any;
//     do {
//         deleted = await userService.deleteInactiveUsersService(BATCH_SIZE);
//         console.log("deleted+++++", deleted);

//         console.log(`Deleted ${deleted.data?.deletedUserIds.length} users in this batch.`);
//     } while (deleted && deleted.data?.deletedUserIds.length > 0);
// });