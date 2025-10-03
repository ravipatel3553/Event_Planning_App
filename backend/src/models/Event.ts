import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface EventLocation {
  address?: string;
  latitude?: number;
  longitude?: number;
}

export interface EventDocument extends Document {
  owner: Types.ObjectId;
  name: string;
  dateTime?: Date;
  endTime?: Date;
  location?: EventLocation;
  description?: string;
  coverImageUrl?: string;
  budgetTotal: number;
  category?: string;
  privacy?: string;
  recurring?: string;
  hostNames?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const locationSchema = new Schema<EventLocation>({
  address: { type: String },
  latitude: { type: Number },
  longitude: { type: Number },
});

const eventSchema = new Schema<EventDocument>(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    dateTime: { type: Date },
    endTime: { type: Date },
    location: { type: locationSchema },
    description: { type: String },
    coverImageUrl: { type: String },
    budgetTotal: { type: Number, required: true, default: 0 },
    category: { type: String },
    privacy: { type: String },
    recurring: { type: String },
    hostNames: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const Event: Model<EventDocument> = mongoose.models.Event || mongoose.model<EventDocument>('Event', eventSchema);

