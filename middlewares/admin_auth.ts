import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import "dotenv/config";
import cookie from "cookie";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/*
FOR VARIFYING IF THE USER HAS VALID JWT TOKEN 
*/

export const verifyAdminToken = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (req.cookies?.token) {
            const accessToken = req.cookies.token.split(" ")[0];
            if (!accessToken) {
                return res.status(401).json({ message: "Unauthenticated" });
            }
            jwt.verify(
                accessToken,
                process.env.JWT_SECRET!,
                async (err: any, value: any) => {
                    if (err) {
                        console.log("access Token Expired");

                        res.cookie('token', '', {
                            domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
                            path: '/',
                            httpOnly: true,
                            secure: process.env.NODE_ENV === 'production', // Only secure in production
                            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                            expires: new Date(0), // Expire immediately
                        });

                        return res.status(401).json({ error: "Unauthenticated" });

                        // if (err?.name === "TokenExpiredError") {
                        //     const refresh_token = req.cookies.token.split(" ")[1];
                        //     if (!refresh_token) {
                        //         return res.status(401).json({ message: "Unauthenticated" });
                        //     }
                        //     jwt.verify(
                        //         refresh_token,
                        //         process.env.REFRESH_JWT_SECRET!,
                        //         async (err1: any, value1: any) => {
                        //             if (err1) {
                        //                 // res.clearCookie("token");

                        //                 res.cookie('token', '', {
                        //                     domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
                        //                     path: '/',
                        //                     httpOnly: true,
                        //                     secure: process.env.NODE_ENV === 'production', // Only secure in production
                        //                     sameSite: 'none', // For cross-subdomain compatibility
                        //                     expires: new Date(0), // Expire immediately
                        //                 });

                        //                 return res.status(401).json({ error: "Unauthenticated" });
                        //             } else {
                        //                 const user = await prisma.user.findFirst({
                        //                     where: { username: value1.username, account_deleted: false },
                        //                     include: {
                        //                         role: true,
                        //                         user_token: {
                        //                             where: {
                        //                                 token: req?.cookies?.token
                        //                             },
                        //                             select: {
                        //                                 id: true,
                        //                                 token: true,
                        //                                 ex_date: true,
                        //                             }
                        //                         },
                        //                     }
                        //                 });

                        //                 if (!user) {
                        //                     return res
                        //                         .status(404)
                        //                         .json({ message: "No User Present" });
                        //                 }

                        //                 // token check from db
                        //                 if (user?.user_token == null) {
                        //                     return res.status(401).json({ error: "Unauthenticated" });
                        //                 }


                        //                 const rToken = user?.user_token[0]?.token.split(" ")[1];

                        //                 jwt.verify(
                        //                     rToken,
                        //                     process.env.REFRESH_JWT_SECRET!,
                        //                     async (err: any, value: any) => {
                        //                         if (err) {
                        //                             return res.status(401).json({ error: "Unauthenticated" });
                        //                         }
                        //                     }
                        //                 )

                        //                 if (!(user?.role?.label === "admin")) {
                        //                     return res.status(401).json({ message: "Unauthenticated" });
                        //                 }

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
                        //                         expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME_FOR_ADMIN,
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
                        //     return res.status(401).json({ error: "Unauthenticated" });
                        // }
                    } else {
                        const user = await prisma.user.findFirst({
                            where: { username: value.username, account_deleted: false },
                            include: {
                                role: true,
                                user_token: {
                                    where: {
                                        token: req?.cookies?.token,
                                    },
                                    select: {
                                        id: true,
                                        token: true,
                                        ex_date: true
                                    }
                                }
                            }
                        });
                        // if (!user) throw new Error("No User!");
                        if (!user) return res.status(401).json({ error: "Unauthenticated" });

                        // token check from db
                        // console.log("usertoken: ", user)
                        if (user?.user_token == null) {
                            return res.status(401).json({ error: "Unauthenticated" });
                        }

                        const aToken = user?.user_token[0]?.token.split(" ")[0];
                        let errVeifyJwt = false;

                        jwt.verify(
                            aToken,
                            process.env.JWT_SECRET!,
                            async (err: any, value: any) => {
                                if (err) {
                                    errVeifyJwt = true;
                                    // return res.status(401).json({ error: "Unauthenticated" });
                                }
                            }
                        )

                        if (errVeifyJwt) {
                            return res.status(401).json({ error: "Unauthenticated" });
                        }

                        if (!(user?.role?.label === "admin")) {
                            return res.status(401).json({ message: "Unauthenticated" });
                        }

                        res.locals.userData = user;
                        return next();
                    }
                }
            );
        } else {
            return res.status(401).json({ error: "Unauthenticated" });
        }
    } catch (error) {
        console.log(error);
        return res.status(401).json({ error: "Unauthenticated" });
    }
};
