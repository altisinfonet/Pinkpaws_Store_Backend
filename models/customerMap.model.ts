import { Schema, model, Document } from 'mongoose';

interface IUser extends Document {
    p_id: Number;
    store_id: Schema.Types.ObjectId;
    status: Number;
}

const customerMapSchema = new Schema<IUser>({
    p_id: {
        type: Number,
        required: true
    },
    store_id: {
        type: Schema.Types.ObjectId,
    },
    status: {
        type: Number,
        default: 0
    },

}, {
    timestamps: true
});

// Define your model and specify the collection name with a prefix
const modelName = 'CustomerMap'; // Replace this with your model name
const collectionPrefix = process.env.DOC_PREFIX;
const collectionName = collectionPrefix + modelName.toLowerCase(); // Combine prefix with the lowercase model name
const CustomerMapModel = model<IUser>(modelName, customerMapSchema, collectionName);

export default CustomerMapModel;
