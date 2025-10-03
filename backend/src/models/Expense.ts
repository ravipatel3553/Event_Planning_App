import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type PaymentStatus = 'Unpaid' | 'Partial' | 'Paid';

export interface ExpenseDocument extends Document {
  event: Types.ObjectId;
  description: string;
  category: string;
  estimatedAmount?: number;
  actualAmount?: number;
  paymentStatus: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<ExpenseDocument>(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    estimatedAmount: { type: Number },
    actualAmount: { type: Number },
    paymentStatus: { type: String, enum: ['Unpaid', 'Partial', 'Paid'], default: 'Unpaid' },
  },
  { timestamps: true }
);

export const Expense: Model<ExpenseDocument> = mongoose.models.Expense || mongoose.model<ExpenseDocument>('Expense', expenseSchema);

