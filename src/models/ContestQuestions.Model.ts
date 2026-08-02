import mongoose from 'mongoose';

const contestQuestionSchema = new mongoose.Schema({
  contestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'dailycontest',
  },
  questionName: {
    type: String,
    required: true,
  },
  questionDescription: {
    type: String,
    required: true,
  },
  testInput: {
    type: String,
    required: true,
  },
  testOutput: {
    type: String,
    required: true,
  },
  expectedInput: {
    type: String,
    required: true,
  },
  expectedOutput: {
    type: String,
    required: true,
  },
  tags: {
    type: String,
  },
  score: {
    type: String,
  },
});

export const ContestQuestion =
  mongoose.models.contestquestion ||
  mongoose.model('contestquestion', contestQuestionSchema);
