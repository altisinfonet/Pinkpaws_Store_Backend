// generateApiKey.ts
import { randomBytes, createHmac } from 'crypto';
import { v4 as uuidv4 } from 'uuid';

// Function to generate an API key and secret
function generateApiKey(): { apiKey: string; apiSecret: string } {
    const apiKey: string = uuidv4(); // Generate a unique API key (UUID)
    const apiSecret: string = randomBytes(32).toString('hex'); // Generate a 256-bit (32 bytes) secret key

    return { apiKey, apiSecret };
}

// Example usage:
// const { apiKey, apiSecret } = generateApiKey();
// console.log("\n======================================================================================================");
// console.log(` API Key: ${apiKey}`);
// console.log(` API Secret: ${apiSecret}`);

/**
 * Function to hash data using the API secret
 * @param data - The data to hash
 * @returns The hashed data as a string
 */

// function hashData(data: string): string {
//     if (!apiSecret) {
//         throw new Error("API Secret is not defined");
//     }

//     return createHmac('sha256', apiSecret)
//         .update(data)
//         .digest('hex');
// }

// const hashedData: string = hashData(`${apiKey}`);

// console.log(`\n Hashed Data: ${hashedData}`);

/**
 * Function to validate the hash of the given data
 * @param data - The data to hash and compare
 * @param hash - The original hash to compare against
 * @returns True if the hash matches, false otherwise
 */
// function validateHash(data: string, hash: string): boolean {
//     const newHash = hashData(data);
//     return newHash === hash;
// }



// Later on, you can validate the data
// const isValid: boolean = validateHash(`${apiKey}`, hashedData);
// console.log(`\n Is valid: ${isValid}`);
// console.log("=========================================================================================================\n") 
// Should print true if the data matches

function hashData1(data: string, secret: string): string {
    return createHmac('sha256', secret)
        .update(data)
        .digest('hex');
}


function MiddlewareVerify() {
    const expectedHash: string = hashData1("e321ca73-249b-4c59-a707-02127bbe24b4", "70f0102b5bf7be197872f3f04bb455a9eaf29ca570c187761cbf3169c6e81bf9");
    console.log("expectedHash", expectedHash);
    if ("5eaea7fbf3b92a191f6ca65e9c95d34481030102d783c3cdffbf94184a4e09ba"===expectedHash) {
        console.log("VERIFY");
    } else {
        console.log("UNVERIFY");
    }
}

// MiddlewareVerify();

