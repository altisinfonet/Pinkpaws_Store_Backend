import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import "dotenv/config";
import cookie from "cookie";
import { PrismaClient } from "@prisma/client";
import { generateRandomUsername } from "../util/common";

const prisma = new PrismaClient();

/*
FOR VARIFYING IF THE USER HAS VALID JWT TOKEN 
*/

export const optionalVerifyToken = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (req.cookies?.token) {
            const accessToken = req.cookies.token.split(" ")[0];
            // console.log("accessToken++++>>>", accessToken);

            if (!accessToken) {
                // return res.status(401).json({ message: "Unauthenticated" });
                return next();
            }
            jwt.verify(
                accessToken,
                process.env.JWT_SECRET!,
                async (err: any, value: any) => {
                    // console.log("value+++>>>>>>>", value);

                    if (err) {
                        console.log("access Token Expired ( optional )");

                        res.cookie('token', '', {
                            domain: process.env.COOKIE_DOMAIN, // Ensure this matches the parent domain
                            path: '/',
                            httpOnly: true,
                            secure: process.env.NODE_ENV === 'production', // Only secure in production
                            sameSite: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none",
                            expires: new Date(0), // Expire immediately
                        });

                        return res.status(401).json({ error: "Unauthenticated" });

                        // if (err.name === "TokenExpiredError") {
                        //     const refresh_token = req.cookies.token.split(" ")[1];
                        //     if (!refresh_token) {
                        //         // return res.status(401).json({ message: "Unauthenticated" });
                        //         return next();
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

                        //                 // return res.status(401).json({ error: "Unauthenticated" });
                        //                 return next();
                        //             } else {
                        //                 const user = await prisma.user.findFirst({
                        //                     where: { email: value1.email },
                        //                 });
                        //                 if (!user) {
                        //                     return res
                        //                         .status(404)
                        //                         .json({ message: "No User Present" });
                        //                 }
                        //                 res.locals.userData = user;
                        //                 const newAccessToken = jwt.sign(
                        //                     {
                        //                         id: user?.id,
                        //                         email: user?.email,
                        //                     },
                        //                     process.env.JWT_SECRET!,
                        //                     {
                        //                         expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
                        //                     }
                        //                 );
                        //                 const newRefreshToken = jwt.sign(
                        //                     {
                        //                         id: user?.id,
                        //                         email: user?.email,
                        //                     },
                        //                     process.env.REFRESH_JWT_SECRET!
                        //                 );

                        //                 const finalToken = `${newAccessToken} ${newRefreshToken}`;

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
                        //     // return res.status(401).json({ error: "Unauthenticated" });
                        //     return next();
                        // }
                    } else {
                        const user = await prisma.user.findFirst({
                            where: { phone_no: value.phone_no },
                        });
                        // console.log("user+++>>>>>>>", user);

                        // if (!user) throw new Error("No User!");
                        if (!user) {
                            return next();
                        }

                        res.locals.userData = user;
                        return next();
                    }
                }
            );
        } else {
            return next();
        }
    } catch (error) {
        console.log(error);
        return res.status(401).json({ error: "Unauthenticated" });
    }
};
