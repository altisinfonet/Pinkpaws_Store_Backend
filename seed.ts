
import prisma from "./util/prisma_client";


export class SeedService {
    async seed() {
        //Status
        await prisma.activityStatus.createMany({
            data: [
                {
                    title: "active"
                },
                {
                    title: "inactive"
                }
            ]
        })
        console.log('Seed data inserted');
    }
}

const seeder = new SeedService();
seeder.seed().catch((err) => {
    console.error("Error while seeding:", err);
    process.exit(1);
});