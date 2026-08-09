import mongoose from 'mongoose';

const dailyContestRegistationSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    contestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'dailycontest',
    },
  },
  { timestamps: true }
);

export const DailyContestRegistation =
  mongoose.models.dailycontestregistation ||
  mongoose.model('dailycontestregistation', dailyContestRegistationSchema);
