import { NextFunction, Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import urlShortnerService from "../services/url_shortner.service";


class urlShortnerController {
    constructor() { }
    async getShortUrl(req: Request, res: Response) {
        try {
            const short: any = await urlShortnerService.getShortUrlService(req?.body)
            if (short?.error) {
                return __error(short?.error, res);
            }
            const updatedData = JSON.stringify(short?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            return __success("Short url created successfully.", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            return __error(error, res);
        }
    }

}

export default new urlShortnerController;