import { NextFunction, Request, Response } from "express";
import "dotenv/config";

import { randomBytes, createHmac } from 'crypto';
import { v4 as uuidv4 } from 'uuid';

import prisma from "../util/prisma_client";
import { hashData } from "../util/common";

/*
FOR VARIFYING IF THE USER HAS VALID JWT TOKEN 
*/

/**
 * Middleware to verify the X-API-SECRET header
 */
async function verifyApiSecretMiddleware(req: Request, res: Response, next: NextFunction) {
    try {
        const apiKey: string | undefined = req.headers['x-api-key'] as string;
        const apiSecretHash: string | undefined = req.headers['x-api-secret'] as string;

        if (!apiKey || !apiSecretHash) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // Retrieve the stored API secret from the database based on the provided API key
        // const result = await pool.query('SELECT api_secret FROM api_clients WHERE api_key = $1', [apiKey]);
        const result: any = await prisma.adminSetting.findFirst({
            where: {
                setting_id: "_APICLIENT"
            },
            select: {
                metadata: true
            }
        });

        
        if (!result && !result?.metadata) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const storedSecret: string = JSON.parse(result.metadata)['apiSecret'];

        // Generate the expected hash using the stored secret
        const expectedHash: string = hashData(apiKey, storedSecret);

        // Compare the provided hash with the expected hash
        if (apiSecretHash === expectedHash) {
            return next(); // Hash matches, proceed to the next middleware or route handler
        } else {
            return res.status(401).json({ error: 'Unauthorized' });
        }
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Internal server error' });
    }
}

export default verifyApiSecretMiddleware
