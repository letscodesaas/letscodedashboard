import mongoose from 'mongoose';

const dailyContestUser = new mongoose.Schema(
  {
    contestName: {
      type: String,
      required: true,
      unique: true,
    },
    contestDescription: {
      type: String,
    },
    startDate: {
      type: String,
    },
    endDate: {
      type: String,
    },
    StartTime: {
      type: String,
    },
    endTime: {
      type: String,
    },
    isContestEnd: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const DailyContest =
  mongoose.models.dailycontest ||
  mongoose.model('dailycontest', dailyContestUser);
