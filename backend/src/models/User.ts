import mongoose, { Schema, Document, Model } from 'mongoose';

export interface UserDocument extends Document {
  name: string;
  email: string;
  passwordHash?: string;
  photoUrl?: string;
  oauthProvider?: 'google' | 'facebook';
  oauthId?: string;
  expoPushToken?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String },
    photoUrl: { type: String },
    oauthProvider: { type: String, enum: ['google', 'facebook'], required: false },
    oauthId: { type: String },
    expoPushToken: { type: String },
  },
  { timestamps: true }
);

export const User: Model<UserDocument> = mongoose.models.User || mongoose.model<UserDocument>('User', userSchema);

