// var admin = require("firebase-admin");
import * as FCMAdmin from "firebase-admin";

// var serviceAccount = require ("./firebaseAdminSDK.json"); 
// admin.initializeApp({ 
//     credential: admin.credential.cert(serviceAccount) 
//   });

import serviceAccount from "./firebaseAdminSDK.json";

FCMAdmin.initializeApp({
    credential: FCMAdmin.credential.cert(serviceAccount as FCMAdmin.ServiceAccount),
});




export default FCMAdmin;
