/**
 * 
 * @param {String} massage 
 * @param {ExpressResponse} res 
 * @returns response
 */
export const __error = (massage = "server side error", res: any, code: any = false, statusCode = 400) => {
    console.error("Response through error: ", massage, code, statusCode);
    const returnObject: any = {
        success: false,
        massage: massage,
    }
    code ? returnObject['code'] = code : null;
    return res.status(statusCode).send(
        returnObject
    )
}

/**
 * 
 * @param {String} massage 
 * @param {ExpressResponse} res 
 * @returns response
 */
export const __handelError = (error: any, res: any) => {
    const { code, keyPattern, keyValue } = error;
    if (code && code == 11000) {
        const key = Object.keys(keyPattern);
        const valueKey = Object.keys(keyValue);
        return res.status(400).send(
            {
                success: false,
                massage: `${key[0]} should be unique, value ${keyValue[valueKey[0]]} already in our recode.`,
                error_type: "validation"
            }
        )
    } else {
        return res.status(400).send(
            {
                success: false,
                massage: "",
                error_type: false
            }
        )
    }
}

/**
 * 
 * @param {String} massage 
 * @param {Object} data 
 * @param {ExpressResponse} res 
 * @returns response
 */
export const __success = (massage = "server side error", data: any, res: any, pagination = true, meta = null, statusCode = 200) => {
    const returnObject = {
        success: true,
        massage: massage,
        data: data,
        // metadata: {
        //     "totalItems": meta?.totalItems,
        // }res.status
    }
    // !pagination ? delete returnObject.metadata : null;
    return res.status(statusCode).send(returnObject);
}

/**
 * Success response for services
 * @param {Object} data 
 * @returns object
 */
export const service_success = (data: any) => {
    return {
        data: data,
        success: true
    }
}

export const service_faulty = (error: any) => {
    console.error("Service through faulty: ", error);
    return {
        data: error,
        success: true
    }
}

/**
 * Error response for services
 * @param {error} error 
 * @returns object
 */
export const service_error = (error: any, code = false) => {
    console.error("Service through error: ", error);
    return {
        success: false,
        error: error
    }
}

// export default {
//     __error: errorResponse,
//     __handelError: errorHandelResponse,
//     __success: successResponse,
//     service_success: successService,
//     service_error: errorService
// }