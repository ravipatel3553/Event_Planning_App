import mongoose from 'mongoose';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { MongoMemoryServer } = require('mongodb-memory-server');
import jwt from 'jsonwebtoken';

let mongo: any = null;

export async function setupInMemoryMongo() {
  mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri();
  process.env.MONGO_URI = uri;
  await mongoose.connect(uri);
}

export async function teardownInMemoryMongo() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongo) await mongo.stop();
  mongo = null;
}

export function signTestJwt(userId: string) {
  const secret = process.env.JWT_SECRET || 'test-secret';
  return jwt.sign({ userId }, secret, { expiresIn: '1h' });
}


