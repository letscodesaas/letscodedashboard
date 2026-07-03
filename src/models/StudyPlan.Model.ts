import mongoose from 'mongoose';

const studyPlanSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  company: { type: String, required: true },
  targetRole: { type: String, default: 'SDE' },
  totalDays: { type: Number, required: true },
  hoursPerDay: { type: Number, default: 2 },
  experienceLevel: { type: String, default: 'Fresher' },
  title: String,
  overview: String,
  currentStreak: { type: Number, default: 0 },
  longestStreak: { type: Number, default: 0 },
  lastCheckinDate: Date,
  startDate: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
});

export const StudyPlan =
  mongoose.models.StudyPlan || mongoose.model('StudyPlan', studyPlanSchema);
