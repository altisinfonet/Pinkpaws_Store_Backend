import mongoose from 'mongoose';

const mongoDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URL, {
            // Optional settings
        });
        console.log('MongoDB connected');
    } catch (err) {
        console.error('MongoDB connection error:', err);
        process.exit(1);
    }
};

export default mongoDB;