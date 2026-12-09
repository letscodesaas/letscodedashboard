import mongoose from 'mongoose';

// Feedback is written by the main Let's Code app; this dashboard reads it and
// only ever changes `status`. `strict: false` keeps any fields the main app
// adds later from being dropped when a document is saved here.
const FeedbackSchema = new mongoose.Schema(
  {
    userId: { type: String },
    name: { type: String },
    email: { type: String },
    category: { type: String },
    rating: { type: Number },
    message: { type: String },
    pageUrl: { type: String },
    status: { type: String, default: 'new' },
  },
  { timestamps: true, strict: false, collection: 'feedbacks' }
);

export const FEEDBACK_STATUSES = ['new', 'reviewed', 'resolved'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const Feedback =
  mongoose.models.Feedback || mongoose.model('Feedback', FeedbackSchema);
