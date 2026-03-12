import { service_error, service_success } from "../_helpers/response.helper";
import crypto from 'crypto';
import prisma from "../util/prisma_client";

class RazorpayService {
  constructor() { }

  async razorpayWebhookService(signature: string, body: any) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET!;

    // console.log('signature: ', signature);
    // console.log('body: ', body);
    // console.log('secret: ', secret);

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(body)
      .digest('hex');

    // console.log('expectedSignature: ', expectedSignature);

    if (expectedSignature !== signature) {
      return service_error("Invalid signature");
      // return res.status(400).send('Invalid signature');
    }

    const event = JSON.parse(body.toString());

    if (event.event === 'payment.captured') {
      const payment = event.payload.payment.entity;
      const amount = payment.amount / 100;
      const userId = payment.notes?.userId;
      const purpose = payment.notes?.purpose;
      const orderId = payment.order_id;
      const paymentId = payment.id;
      const timestamp = payment.created_at;
      const date = new Date(timestamp * 1000);



      if (!userId) return service_error("Missing userId in payment notes");

      // if (!userId) return res.status(400).json({ error: 'Missing userId in payment notes' });

      if (purpose === "WALLET") {
        try {
          const res = await prisma.walletTransaction.create({
            data: {
              order_id: orderId,
              payment_id: paymentId,
              amount: amount,
              user_id: userId,
              created_at: date.toISOString(),
              transaction_type: "CREDIT",
              remarks: "Credited"
            }
          });

          if (res?.id) {
            const walletCheck = await prisma.wallet.count({
              where: {
                user_id: userId
              }
            });

            if (walletCheck) {
              const getWalletData = await prisma.wallet.findFirst({
                where: {
                  user_id: userId
                },
                select: {
                  id: true,
                  total_amount: true
                }
              });
              const WalletTotalAmount = getWalletData?.total_amount ? getWalletData?.total_amount : 0
              let totalAmount = WalletTotalAmount + res?.amount;

              const updateAmount = await prisma.wallet.updateMany({
                where: {
                  user_id: userId
                },
                data: {
                  total_amount: totalAmount
                }
              });

              const updateCurrentAmount = await prisma.walletTransaction.update({
                where: {
                  id: res?.id
                },
                data: {
                  current_amount: totalAmount
                }
              });

            } else {
              const addAmount = await prisma.wallet.create({
                data: {
                  user_id: userId,
                  total_amount: res?.amount
                }
              });
            }
          }

          return service_success('success');
        } catch (err) {
          console.error('DB Error:', err);
          return service_error("Internal server error");
          // return res.status(500).json({ error: 'Internal server error' });
        }
      } else if (purpose === "PINKPAWS_ORDER") {
        let pinkpawsOrderId = payment.notes.orderId;
        try {
          let orderDetails = await prisma.order.findUnique({
            where: {
              id: pinkpawsOrderId
            },
            select: {
              id: true,
              razorpay_amount: true,
              razorpay_amount_checked: true
            }
          });

          if (orderDetails && orderDetails?.id) {
            let dbAmount = +(orderDetails.razorpay_amount);
            let razorpayAmount = +amount;

            if (dbAmount !== razorpayAmount) {
              await prisma.order_status.update({
                where: {
                  order_id: pinkpawsOrderId
                },
                data: {
                  order_status_id: 7 // payment_failed
                }
              })
            } else {
              let checkOrderStatus = await prisma.order_status.findUnique({
                where: {
                  order_id: pinkpawsOrderId
                }
              });

              if (checkOrderStatus?.id) {
                if (+(checkOrderStatus.order_status_id.toString()) == 1) { // pending
                  await prisma.order_status.update({
                    where: {
                      order_id: pinkpawsOrderId
                    },
                    data: {
                      order_status_id: 2 // processing
                    }
                  })
                }
              }
            }

            await prisma.order.update({
              where: {
                id: pinkpawsOrderId
              },
              data: {
                razorpay_amount_checked: true
              }
            });

          }

          return service_success('success');
        } catch (err) {
          console.error('DB Error:', err);
          return service_error("Internal server error");
          // return res.status(500).json({ error: 'Internal server error' });
        }
      } else if (purpose === "GROOMING_ORDER") {

      }
    }

    return service_success('ignored');
    // return res.status(200).json({ status: 'ignored' });
  }

}

export default new RazorpayService;