import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import "dotenv/config";
import cookie from "cookie";
import { PrismaClient } from "@prisma/client";
import { generateRandomUsername } from "../util/common";
import { signToken, StringValue } from "../type/jwt.type";

const prisma = new PrismaClient();

/*
FOR VARIFYING IF THE USER HAS VALID JWT TOKEN 
*/

export const verifyToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (req.cookies?.token) {
      const accessToken = req.cookies.token.split(" ")[0];
      if (!accessToken) {
        // res.clearCookie("token");

        // res.cookie('token', '', {
        //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
        //     path: '/',
        //     httpOnly: true,
        //     secure: process.env.NODE_ENV === 'production', // Only secure in production
        //     sameSite: 'none', // For cross-subdomain compatibility
        //     expires: new Date(0), // Expire immediately
        // });

        return res.status(200).json({
          success: false,
        });
      }
      jwt.verify(
        accessToken,
        process.env.JWT_SECRET!,
        async (err: any, value: any) => {
          console.log("value: ", value);
          if (err) {
            console.log("access Token Expired ( User )");

            res.cookie("token", "", {
              domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
              path: "/",
              httpOnly: true,
              secure: process.env.NODE_ENV === "production", // Only secure in production
              sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
              expires: new Date(0), // Expire immediately
            });

            return res.status(401).json({ error: "Unauthenticated" });

            // if (err.name === "TokenExpiredError") {
            //     const refresh_token = req.cookies.token.split(" ")[1];
            //     if (!refresh_token) {
            //         // res.clearCookie("token");

            //         // res.cookie('token', '', {
            //         //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
            //         //     path: '/',
            //         //     httpOnly: true,
            //         //     secure: process.env.NODE_ENV === 'production', // Only secure in production
            //         //     sameSite: 'none', // For cross-subdomain compatibility
            //         //     expires: new Date(0), // Expire immediately
            //         // });

            //         return res.status(401).json({ message: "access_denied" });
            //     }
            //     jwt.verify(
            //         refresh_token,
            //         process.env.REFRESH_JWT_SECRET!,
            //         async (err1: any, value1: any) => {
            //             if (err1) {

            //                 // res.clearCookie("token");

            //                 // res.cookie('token', '', {
            //                 //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
            //                 //     path: '/',
            //                 //     httpOnly: true,
            //                 //     secure: process.env.NODE_ENV === 'production', // Only secure in production
            //                 //     sameSite: 'none', // For cross-subdomain compatibility
            //                 //     expires: new Date(0), // Expire immediately
            //                 // });

            //                 return res.status(401).json({ error: "access_denied" });
            //             } else {
            //                 const user = await prisma.user.findFirst({
            //                     // where: { email: value1.email },
            //                     where: { username: value1.username,account_deleted:false},

            //                     select: {
            //                         id: true,
            //                         email: true,
            //                         username: true,
            //                         user_token: {
            //                             where: {
            //                                 token: req?.cookies?.token
            //                             },
            //                             select: {
            //                                 id: true,
            //                                 token: true
            //                             }
            //                         },
            //                         role: {
            //                             select: {
            //                                 id: true,
            //                                 label: true
            //                             }
            //                         }
            //                     }
            //                 });

            //                 if (!user) {
            //                     // res.clearCookie("token");

            //                     // res.cookie('token', '', {
            //                     //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
            //                     //     path: '/',
            //                     //     httpOnly: true,
            //                     //     secure: process.env.NODE_ENV === 'production', // Only secure in production
            //                     //     sameSite: 'none', // For cross-subdomain compatibility
            //                     //     expires: new Date(0), // Expire immediately
            //                     // });

            //                     return res
            //                         .status(404)
            //                         .json({ message: "No User Present" });
            //                 }

            //                 // token check from db
            //                 if (user?.user_token == null) {
            //                     // res.clearCookie("token");

            //                     // res.cookie('token', '', {
            //                     //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
            //                     //     path: '/',
            //                     //     httpOnly: true,
            //                     //     secure: process.env.NODE_ENV === 'production', // Only secure in production
            //                     //     sameSite: 'none', // For cross-subdomain compatibility
            //                     //     expires: new Date(0), // Expire immediately
            //                     // });

            //                     return res.status(401).json({ error: "access_denied" });
            //                 }

            //                 if (user?.user_token[0]?.token !== req.cookies.token) {
            //                     // res.clearCookie("token");

            //                     // res.cookie('token', '', {
            //                     //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
            //                     //     path: '/',
            //                     //     httpOnly: true,
            //                     //     secure: process.env.NODE_ENV === 'production', // Only secure in production
            //                     //     sameSite: 'none', // For cross-subdomain compatibility
            //                     //     expires: new Date(0), // Expire immediately
            //                     // });

            //                     return res.status(401).json({ error: "access_denied" });
            //                 }

            //                 const rToken = user?.user_token[0]?.token.split(" ")[1];

            //                 jwt.verify(
            //                     rToken,
            //                     process.env.REFRESH_JWT_SECRET!,
            //                     async (err: any, value: any) => {
            //                         if (err) {
            //                             // res.clearCookie("token");

            //                             // res.cookie('token', '', {
            //                             //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
            //                             //     path: '/',
            //                             //     httpOnly: true,
            //                             //     secure: process.env.NODE_ENV === 'production', // Only secure in production
            //                             //     sameSite: 'none', // For cross-subdomain compatibility
            //                             //     expires: new Date(0), // Expire immediately
            //                             // });

            //                             return res.status(401).json({ error: "access_denied" });
            //                         }
            //                     }
            //                 )

            //                 // console.log('usertoken:', user);

            //                 res.locals.userData = user;
            //                 const newAccessToken = jwt.sign(
            //                     {
            //                         // id: user!.id,
            //                         id: user!.id.toString(),
            //                         email: user!.email,
            //                         username: user!.username,
            //                         role: user?.role?.label
            //                     },
            //                     process.env.JWT_SECRET!,
            //                     {
            //                         expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
            //                     }
            //                 );
            //                 const newRefreshToken = jwt.sign(
            //                     {
            //                         // id: user!.id,
            //                         id: user!.id.toString(),
            //                         email: user!.email,
            //                         username: user!.username,
            //                         role: user?.role?.label
            //                     },
            //                     process.env.REFRESH_JWT_SECRET!
            //                 );

            //                 const finalToken = `${newAccessToken} ${newRefreshToken}`;

            //                 //current date
            //                 var currentDate = new Date();

            //                 // Get the current month and year
            //                 let currentMonth = currentDate.getMonth();
            //                 let currentYear = currentDate.getFullYear();

            //                 // Calculate the new month and year
            //                 let newMonth = currentMonth + 1;
            //                 let newYear = currentYear;

            //                 if (newMonth > 11) { // Month index is 0-based, so 11 is December
            //                     newMonth = 0; // January of the next year
            //                     newYear++;
            //                 }

            //                 // after one month's date
            //                 let expire_date = new Date(currentDate);
            //                 expire_date.setFullYear(newYear, newMonth);

            //                 let userTokenCount = await prisma.userToken.count({
            //                     where: {
            //                         user_id: user?.id,
            //                         token: req?.cookies?.token
            //                     }
            //                 })

            //                 if (userTokenCount) {
            //                     let updateUserToken = await prisma.userToken.updateMany({
            //                         where: {
            //                             user_id: user?.id,
            //                             token: req?.cookies?.token
            //                         },
            //                         data: {
            //                             token: finalToken,
            //                             ex_date: expire_date
            //                         }
            //                     });
            //                 } else {
            //                     let addUserToken = await prisma.userToken.create({
            //                         data: {
            //                             user_id: user?.id,
            //                             token: finalToken,
            //                             ex_date: expire_date
            //                         }
            //                     })
            //                 }

            //                 res.set(
            //                     "Set-Cookie",
            //                     cookie.serialize("token", finalToken, {
            //                         httpOnly: true,
            //                         secure: process.env.NODE_ENV === "production",
            //                         sameSite: "strict",
            //                         maxAge: parseInt(
            //                             process.env.COOKIE_EXPIRATION_TIME!,
            //                             10
            //                         ),
            //                         path: "/",
            //                         domain: process.env.COOKIE_DOMAIN
            //                     })
            //                 );

            //                 return next();
            //             }
            //         }
            //     );
            // } else {
            //     // res.clearCookie("token");

            //     // res.cookie('token', '', {
            //     //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
            //     //     path: '/',
            //     //     httpOnly: true,
            //     //     secure: process.env.NODE_ENV === 'production', // Only secure in production
            //     //     sameSite: 'none', // For cross-subdomain compatibility
            //     //     expires: new Date(0), // Expire immediately
            //     // });

            //     return res.status(401).json({ error: "access_denied" });
            // }
          } else {
            const user = await prisma.user.findFirst({
              where: { username: value.username },
              select: {
                id: true,
                email: true,
                username: true,
                user_token: {
                  where: {
                    user_id: value?.id
                  },
                  orderBy: {
                    created_at: "desc",
                  },
                  select: {
                    id: true,
                    token: true,
                  },
                },
                role: {
                  select: {
                    id: true,
                    label: true,
                  },
                },
              },
            });

            // token check from db
            if (user?.user_token == null) {
              // res.clearCookie("token");

              // res.cookie('token', '', {
              //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
              //     path: '/',
              //     httpOnly: true,
              //     secure: process.env.NODE_ENV === 'production', // Only secure in production
              //     sameSite: 'none', // For cross-subdomain compatibility
              //     expires: new Date(0), // Expire immediately
              // });

              return res.status(401).json({ error: "access_denied" });
            }

            // if (user?.user_token[0]?.token !== req.cookies.token) {
            // res.clearCookie("token");

            // res.cookie('token', '', {
            //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
            //     path: '/',
            //     httpOnly: true,
            //     secure: process.env.NODE_ENV === 'production', // Only secure in production
            //     sameSite: 'none', // For cross-subdomain compatibility
            //     expires: new Date(0), // Expire immediately
            // });

            // return res.status(401).json({ error: "access_denied" });
            // }

            const aToken = user?.user_token[0]?.token.split(" ")[0];
            let errVeifyJwt = false;

            jwt.verify(
              aToken,
              process.env.JWT_SECRET!,
              (err: any, value: any) => {
                if (err) {
                  errVeifyJwt = true;
                  // res.clearCookie("token");
                  // return res.status(401).json({ error: "access_denied" });
                }
              }
            );

            if (errVeifyJwt) {
              // res.clearCookie("token");

              // res.cookie('token', '', {
              //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
              //     path: '/',
              //     httpOnly: true,
              //     secure: process.env.NODE_ENV === 'production', // Only secure in production
              //     sameSite: 'none', // For cross-subdomain compatibility
              //     expires: new Date(0), // Expire immediately
              // });

              return res.status(401).json({ error: "access_denied 9" });
            }

            if (!user) throw new Error("No User!");
            res.locals.userData = user;
            return next();
          }
        }
      );
    } else {
      if (req?.path == "/create-cart") {
        console.log(req?.path);

        let loop = 1;
        let count = 1;
        // let tempUsername = guestUsername;

        // do {
        //     const usernameCheck = await prisma.user.count({
        //         where: {
        //             username: tempUsername
        //         }
        //     });

        //     if (!usernameCheck) {
        //         loop = 0;
        //     } else {
        //         tempUsername = `${guestUsername}-${count}`;
        //         count++;
        //     }
        // } while (loop);

        // create guest User
        let guestUsername = generateRandomUsername({ f: "guest", l: "" });
        const createGuestUser = await prisma.user.create({
          data: {
            username: guestUsername,
            role_id: 3,
            pink_id: 0,
            first_name: "first",
            last_name: "last",
            email: `${guestUsername}.guest.temp`,
          },
        });

        if (createGuestUser && createGuestUser?.id) {
          const createWallet = await prisma.wallet.create({
            data: {
              user_id: createGuestUser?.id,
              total_amount: 0,
            },
          });
        }
        console.log("createGuestUser: ", createGuestUser);
        res.locals.userData = createGuestUser;

        // Generating the Access Token
        // const accessToken = jwt.sign(
        //     {
        //         id: createGuestUser?.id.toString(),
        //         email: createGuestUser?.email,
        //         phone_no: createGuestUser?.phone_no,
        //         username: createGuestUser?.username,
        //         role: 'customer'

        //     },
        //     process.env.JWT_SECRET!,
        //     {
        //         expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
        //     }
        // );

        const accessToken = signToken(
          {
            id: createGuestUser?.id.toString(),
            email: createGuestUser?.email,
            phone_no: createGuestUser?.phone_no,
            username: createGuestUser?.username,
            role: "customer",
          },
          `${process.env.ACCESS_TOKEN_EXPIRATION_TIME}` as StringValue
        );

        // Generating the Refresh Token
        const refreshToken = jwt.sign(
          {
            id: createGuestUser?.id.toString(),
            email: createGuestUser?.email,
            phone_no: createGuestUser?.phone_no,
            username: createGuestUser?.username,
            role: "customer",
          },
          process.env.REFRESH_JWT_SECRET!
        );

        const finalToken = `${accessToken} ${refreshToken}`;

        //current date
        var currentDate = new Date();

        // Get the current month and year
        let currentMonth = currentDate.getMonth();
        let currentYear = currentDate.getFullYear();

        // Calculate the new month and year
        let newMonth = currentMonth + 1;
        let newYear = currentYear;

        if (newMonth > 11) {
          // Month index is 0-based, so 11 is December
          newMonth = 0; // January of the next year
          newYear++;
        }

        // after one month's date
        let expire_date = new Date(currentDate);
        expire_date.setFullYear(newYear, newMonth);

        let userTokenCount = await prisma.userToken.count({
          where: {
            user_id: createGuestUser?.id,
            token: req?.cookies?.token,
          },
        });

        if (userTokenCount) {
          let updateUserToken = await prisma.userToken.updateMany({
            where: {
              user_id: createGuestUser?.id,
              token: req?.cookies?.token,
            },
            data: {
              token: finalToken,
              ex_date: expire_date,
            },
          });
        } else {
          let addUserToken = await prisma.userToken.create({
            data: {
              user_id: createGuestUser?.id,
              token: finalToken,
              ex_date: expire_date,
            },
          });
        }

        // Set the cookie with a far future expiration date
        const infiniteDate = new Date(9999, 0, 1);

        res.set(
          "Set-Cookie",
          cookie.serialize("token", finalToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production", // At developmet Cookie will be insecure as we do not have SSL with us
            // secure: true,
            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
            expires: infiniteDate,
            path: "/", //cookie valid for whole site
            domain: process.env.COOKIE_DOMAIN,
          })
        );

        return next();
        // id: 31n,
        // password: '$2b$10$GREbEMkmKEDvyR0tUZe1e.0Mjs.2O76ZaKKKJg5WfS6yfyJIfeah2',
        // email: 'pinkynag3492@gmail.com',
        // phone_no: '5456545654',
        // username: 'pogo'
      } else {
        // res.clearCookie("token");

        // res.cookie('token', '', {
        //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
        //     path: '/',
        //     httpOnly: true,
        //     secure: process.env.NODE_ENV === 'production', // Only secure in production
        //     sameSite: 'none', // For cross-subdomain compatibility
        //     expires: new Date(0), // Expire immediately
        // });

        return res.status(200).json({
          success: false,
        });
      }
    }
  } catch (error) {
    console.log(error);
    // res.clearCookie("token");

    // res.cookie('token', '', {
    //     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
    //     path: '/',
    //     httpOnly: true,
    //     secure: process.env.NODE_ENV === 'production', // Only secure in production
    //     sameSite: 'none', // For cross-subdomain compatibility
    //     expires: new Date(0), // Expire immediately
    // });

    return res.status(401).json({ error: "access_denied 10" });
  }
};
