import mongoose from 'mongoose';

const dsaSheetProgressSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    sheet: {
      type: String,
      enum: ['service-based', 'product-based'],
      required: true,
    },
    completedProblemIds: { type: [String], default: [] },
    activityDates: { type: [String], default: [] },
  },
  { timestamps: true }
);

dsaSheetProgressSchema.index({ userId: 1, sheet: 1 }, { unique: true });

export const DsaSheetProgress =
  mongoose.models.DsaSheetProgress ||
  mongoose.model(
    'DsaSheetProgress',
    dsaSheetProgressSchema,
    'dsasheetprogresses'
  );
