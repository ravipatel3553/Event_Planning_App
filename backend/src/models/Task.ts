import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface TaskDocument extends Document {
  event: Types.ObjectId;
  description: string;
  dueDate?: Date;
  isComplete: boolean;
  notified?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<TaskDocument>(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    description: { type: String, required: true, trim: true },
    dueDate: { type: Date },
    isComplete: { type: Boolean, default: false },
    notified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Task: Model<TaskDocument> = mongoose.models.Task || mongoose.model<TaskDocument>('Task', taskSchema);

