import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";

export default class BaseController {
    protected __error: Function;
    protected __success: Function;
    protected Request: typeof Request;
    protected Response: typeof Response;

    constructor() {
        this.__error = __error;
        this.__success = __success;
        this.Request = Request;
        this.Response = Response;
    }
}
