import { serviceResponse } from "../../type/common.type";
import { Request, Response } from "express";
import { __error, __success } from "../../_helpers/response.helper";
import axios from "axios";


class GoogleMap {
    constructor() { }

    async getLocations(req: Request, res: Response) {
        try {
            const { latlng, address } = req?.body;
            let url = `https://maps.googleapis.com/maps/api/geocode/json?`
            if (latlng) {
                url += `latlng=${latlng}&`
            } else if (address) {
                url += `address=${address}&`
            }
            url += `key=AIzaSyCnp8T1z8Jv9o5E3QfIhs25crKoiUZxlVU`;
            const { data } = await axios.get(url);
            __success("Maps data", data, res);
        } catch (error: any) {
            __error(error, res);
        }
    }
}

export default new GoogleMap;