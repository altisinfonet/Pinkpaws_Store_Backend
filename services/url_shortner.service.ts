import { service_error, service_success } from "../_helpers/response.helper";
import crypto from 'crypto';
import prisma from "../util/prisma_client";

class urlShortnerService {
    constructor() { }

    async getShortUrlService(longUrl?: string) {
        try {
            if (!longUrl) {
                return service_error('Missing longUrl');
            }
            let shortCode = crypto.randomBytes(4).toString('base64url');
            let exists = await prisma.urlShortener.findUnique({ where: { shortCode } });

            while (exists) {
                shortCode = crypto.randomBytes(4).toString('base64url');
                exists = await prisma.urlShortener.findUnique({ where: { shortCode } });
            }

            const urlEntry = await prisma.urlShortener.create({
                data: {
                    shortCode,
                    longUrl
                }
            });

            return service_success({ shortUrl: `${process.env.WEB_BASE_PATH}/${urlEntry.shortCode}` });

        } catch (error) {
            return service_error(error);
        }
    }


}

export default new urlShortnerService;
