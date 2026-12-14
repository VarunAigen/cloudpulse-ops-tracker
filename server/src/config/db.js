import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) {
    throw new Error('Database URI is required to connect to MongoDB.');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}
