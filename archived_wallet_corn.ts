import cron from 'node-cron';
import UserService from './services/user.service'
//const archiveOldWalletTransactions = require('./services/user.service')


// cron.schedule("1 0 * * *", async()=>{
//     console.log("Running daily cron job for archiving old wallet transactions...")
//     const result = await archiveOldWalletTransactions()
//     if (result.success) {
//         console.log(`Archived ${result.data.length} transaction(s).`);
//       } else {
//         console.error("Failed to archive transactions:", result.error);
//       }
// })

// cron.schedule("*/2 * * * *", async () => {
//     console.log(" Running cron job every 2 minutes for archiving old wallet transactions...");
    
//     const result = await UserService.archiveOldWalletTransactions();

//     console.log('results is --------->>>>>>>',result)
//   });
  