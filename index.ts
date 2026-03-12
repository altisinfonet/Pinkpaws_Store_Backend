import express, { Express, Request, Response } from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import compression from 'compression';
import session from 'express-session';
import rateLimit from "express-rate-limit";
import './cron/cronJob'
import mongoDB from './config/mongodb.config';
import "./archived_wallet_corn"
import bodyParser from 'body-parser';
import helmet from "helmet";
dotenv.config();

const port = process.env.PORT || 8080;

const app: Express = express();

// // Apply to all requests
// const limiter = rateLimit({
//   windowMs: 5 * 60 * 1000, // 5 minutes
//   max: (req, res) => req.path === '/api/v1/products/manage' ? 10000 : 1000,
//   message: {
//     status: 429,
//     message: 'Too many requests. Please try again later.'
//   },
//   standardHeaders: true,    // Return rate limit info in the `RateLimit-*` headers
//   legacyHeaders: false,     // Disable `X-RateLimit-*` headers
// });

// app.use(limiter); // Apply rate limiter to all routes

// Use compression middleware
app.use(compression());
// app.use(express.json({ limit: "50mb" }));
app.use((req, res, next) => {
  if (req.url === "/api/v1/razorpay-webhook") {
    bodyParser.raw({ type: "application/json" })(req, res, next);
  } else {
    express.json({ limit: "50mb" })(req, res, next);
  }
});
app.use(cookieParser());
app.use((req, res, next) => {
  console.log("req-url", req.url, req.body);
  console.log("================================");
  next();
})

// cross origin
app.use(cors({
  // origin: ['http://localhost:*'],
  origin: true,
  credentials: true
}));

app.use(session({
  secret: 'your_secret_key', // replace with a strong secret key
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // set to true if using HTTPS
}));

import 'express-session';

declare module 'express-session' {
  interface SessionData {
    views: number;
  }
}
// app.disable('x-powered-by');

// app.use(
//   helmet({
//     contentSecurityPolicy: false,
//   })
// );
// helmet.contentSecurityPolicy({
//   directives: {
//     defaultSrc: ["'self'"],
//     scriptSrc: [
//       "'self'",
//       "'unsafe-inline'",
//       "https://www.googletagmanager.com",
//       "https://checkout.razorpay.com"
//     ],

//     styleSrc: ["'self'", "'unsafe-inline'"],
//     connectSrc: ["'self'", "https://api.razorpay.com"],
//     frameSrc: ["'self'", "https://checkout.razorpay.com"],
//     imgSrc: ["'self'", "data:", "blob:", "https://www.pinkpaws.co.in", "http://192.168.1.101:4567", "https://*.razorpay.com"],
//     fontSrc: ["'self'", "https:", "data:"],
//     objectSrc: ["'self'"],
//     baseUri: ["'self'"],
//     upgradeInsecureRequests: [],
//   },
// });
// app.use(
//   helmet.contentSecurityPolicy({
//     directives: {
//       defaultSrc: ["'self'"],
//       scriptSrc: [
//         "'self'",
//         "'unsafe-inline'",
//         "https://www.googletagmanager.com",
//         "https://checkout.razorpay.com"
//       ],

//       styleSrc: ["'self'", "'unsafe-inline'"],
//       connectSrc: ["'self'", "https://api.razorpay.com"],
//       frameSrc: ["'self'", "https://checkout.razorpay.com"],
//       imgSrc: ["'self'", "data:", "blob:", "https://www.pinkpaws.co.in", "https://*.razorpay.com"],
//       fontSrc: ["'self'", "https:", "data:"],
//       objectSrc: ["'self'"],
//       baseUri: ["'self'"],
//       upgradeInsecureRequests: [],
//     },
//   })
// );


// app.use((req, res, next) => {
//   res.setHeader('X-Frame-Options', 'DENY');
//   res.setHeader('X-Content-Type-Options', 'nosniff');
//   res.setHeader('Referrer-Policy', 'no-referrer');
//   res.setHeader(
//     'Permissions-Policy',
//     'geolocation=(self), microphone=(self), camera=()'
//   );

//   if (req.secure) {
//     res.setHeader(
//       'Strict-Transport-Security',
//       'max-age=31536000; includeSubDomains'
//     );
//   }
//   next();
// });

// app.use((req, res, next) => {
//   res.setHeader('X-Frame-Options', 'SAMEORIGIN');
//   res.setHeader('X-Content-Type-Options', 'nosniff');
//   res.setHeader('Referrer-Policy', 'no-referrer');
//   res.setHeader(
//     'Permissions-Policy',
//     'geolocation=self; microphone=self; camera=()'
//   );

//   if (req.secure) {
//     res.setHeader(
//       'Strict-Transport-Security',
//       'max-age=31536000; includeSubDomains'
//     );
//   }
//   next();
// });

app.get('/', (req: Request, res: Response) => {
  if (req.session.views) {
    req.session.views++;
    res.send(`<h1>Number of views: ${req.session.views} id: ${req.session.id}</h1>`);
  } else {
    req.session.views = 1;
    res.send('Welcome to the session demo. Refresh the page!');
  }
});


// Routes for Migration
import SeederRouter from "./routes/migration/seeder.routes";
import RazorpayRouter from "./routes/razorpay.routes";
import ProductMigrationRouter from "./routes/migration/product_migration.routes";
import OrderMigrationRouter from "./routes/migration/order_migration.routes";
import UserMigrationRouter from "./routes/migration/user_migration.routes";
import CouponMigrationRouter from "./routes/migration/coupon_migration.routes";

// Routes
import ProductFeedRouter from "./routes/product_feed.routes"
import ProductRouter from "./routes/product.routes";
import StatusRouter from "./routes/status.routes";
import RoleRouter from "./routes/role.routes";
import CommonRouter from "./routes/common.routes";
import UserRouter from "./routes/user.routes";
import HomePageRouter from "./routes/home_page.routes";
import PageRouter from "./routes/page.routes";
import OrderPageRouter from "./routes/order.routes";
import MenuRouter from "./routes/menu.routes";
import CartRouter from "./routes/cart.routes";
import TestimonialRouter from "./routes/testimonial.routes";
import StoreLocationRouter from "./routes/store_location.routes";
import StoreAddressRouter from "./routes/store_address.routes";
import HomeCategorySection from "./routes/home_category_section.routes";
import PopularBrands from "./routes/popular_attributes.routes";
import NewArrival from "./routes/new_arrival.routes";
import BestSelling from "./routes/best_selling.routes";
import Coupon from "./routes/coupon.routes";
import DTDCRoute from "./routes/DTDC/pincode.routes";
import ContactUS from "./routes/contactUs.routes";
import NewsLetter from "./routes/leaveEmail.routes";
import TheamOptions from "./routes/teamOptions.routes";
import Discount from "./routes/discount.routes";
import Blog from "./routes/blog.routes";
import NotifyMe from "./routes/notify.me.routes";
import AdminSetting from "./routes/admin_setting.routes";
import OfferRouter from "./routes/offer.routes";
import FeatureSectionRouter from "./routes/feature_seation.routes";
import DashboardRouter from "./routes/dashboard.routes";
import GroomingRouter from "./routes/grooming_routes/grooming.routes";
import GstRouter from "./routes/gst.routes";
import SMSRoutes from "./routes/sms.routes";
import WhatsappRoutes from "./routes/whatsapp.routes";
import MetaDataRoutes from "./routes/GLOBAL/metadata.routes";
import GoogleMapsRoutes from "./routes/GLOBAL/google.map.routes";
import FAQRouter from "./routes/faq.routes";
import FireBase from "./routes/firebase.routes"
import GiftCard from "./routes/gift_card.routes"
import verifyApiSecretMiddleware from "./middlewares/apiKay_auth";
import LocationAndCity from "./routes/locationAndCity.routes";
import ProductsAndCategoryListsForSiteMap from "./routes/productcategory.route";

// app.use(express.static('./uploads'));
app.use("/uploads", express.static('./uploads'));
app.use("/inventory", express.static('./inventory'));
app.use("/google_feed", express.static('./google_feed'));
app.use("/archived_wallet_transaction", express.static('./archived_wallet_transaction'))


app.get('/health', async (req, res) => {
  // responseHandler(res, success({ data: "Premium reseller server side health is well..." }))
  res.send('Pink paws store server side health is well..')
});

// app.use(verifyApiSecretMiddleware);

app.use(`${process.env.API_SLIG}`, SeederRouter);
app.use(`${process.env.API_SLIG}`, RazorpayRouter);
app.use(`${process.env.API_SLIG}`, ProductMigrationRouter);
app.use(`${process.env.API_SLIG}`, OrderMigrationRouter);
app.use(`${process.env.API_SLIG}`, UserMigrationRouter);
app.use(`${process.env.API_SLIG}`, CouponMigrationRouter);

app.use('/', ProductFeedRouter);
app.use(`${process.env.API_SLIG}`, ProductRouter);
app.use(`${process.env.API_SLIG}`, StatusRouter);
app.use(`${process.env.API_SLIG}`, RoleRouter);
app.use(`${process.env.API_SLIG}`, CommonRouter);
app.use(`${process.env.API_SLIG}`, UserRouter);
app.use(`${process.env.API_SLIG}`, HomePageRouter);
app.use(`${process.env.API_SLIG}`, PageRouter);
app.use(`${process.env.API_SLIG}`, OrderPageRouter);
app.use(`${process.env.API_SLIG}`, MenuRouter);
app.use(`${process.env.API_SLIG}`, CartRouter);
app.use(`${process.env.API_SLIG}`, TestimonialRouter);
app.use(`${process.env.API_SLIG}`, StoreLocationRouter);
app.use(`${process.env.API_SLIG}`, StoreAddressRouter);
app.use(`${process.env.API_SLIG}`, HomeCategorySection);
app.use(`${process.env.API_SLIG}`, PopularBrands);
app.use(`${process.env.API_SLIG}`, NewArrival);
app.use(`${process.env.API_SLIG}`, BestSelling);
app.use(`${process.env.API_SLIG}`, OfferRouter);
app.use(`${process.env.API_SLIG}`, FeatureSectionRouter);
app.use(`${process.env.API_SLIG}`, Coupon);
app.use(`${process.env.API_SLIG}`, DTDCRoute);
app.use(`${process.env.API_SLIG}`, ContactUS);
app.use(`${process.env.API_SLIG}`, NewsLetter);
app.use(`${process.env.API_SLIG}`, TheamOptions);
app.use(`${process.env.API_SLIG}`, Discount);
app.use(`${process.env.API_SLIG}`, Blog);
app.use(`${process.env.API_SLIG}`, NotifyMe);
app.use(`${process.env.API_SLIG}`, AdminSetting);
app.use(`${process.env.API_SLIG}`, DashboardRouter);
app.use(`${process.env.API_SLIG}`, GroomingRouter);
app.use(`${process.env.API_SLIG}`, GstRouter);
app.use(`${process.env.API_SLIG}`, SMSRoutes);
app.use(`${process.env.API_SLIG}`, WhatsappRoutes);
app.use(`${process.env.API_SLIG}`, MetaDataRoutes);
app.use(`${process.env.API_SLIG}`, GoogleMapsRoutes);
app.use(`${process.env.API_SLIG}`, FAQRouter);
app.use(`${process.env.API_SLIG}`, FireBase);
app.use(`${process.env.API_SLIG}`, GiftCard);
app.use(`${process.env.API_SLIG}`, LocationAndCity);
app.use(`${process.env.API_SLIG}`, ProductsAndCategoryListsForSiteMap);

// scheduleMessageSending();
mongoDB().then(() => {
  app.listen(port, () => {
    console.log(`http://192.168.1.101:${port}`);
  });
});
