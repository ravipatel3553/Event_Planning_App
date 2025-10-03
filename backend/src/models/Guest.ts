import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type RSVPStatus = 'Invited' | 'Attending' | 'Declined' | 'Maybe';

export interface GuestDocument extends Document {
  event: Types.ObjectId;
  name: string;
  email?: string;
  phone?: string;
  group?: string;
  rsvpStatus: RSVPStatus;
  rsvpToken?: string;
  invitedAt?: Date;
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const guestSchema = new Schema<GuestDocument>(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    group: { type: String, trim: true },
    rsvpStatus: { type: String, enum: ['Invited', 'Attending', 'Declined', 'Maybe'], default: 'Invited' },
    rsvpToken: { type: String },
    invitedAt: { type: Date },
    respondedAt: { type: Date },
  },
  { timestamps: true }
);

guestSchema.index({ event: 1, email: 1 });

guestSchema.index({ rsvpToken: 1 }, { unique: true, sparse: true });

export const Guest: Model<GuestDocument> = mongoose.models.Guest || mongoose.model<GuestDocument>('Guest', guestSchema);

