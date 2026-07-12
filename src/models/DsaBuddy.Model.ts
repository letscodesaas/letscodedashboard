import mongoose from 'mongoose';

const dsaBuddySchema = new mongoose.Schema(
  {
    requesterId: { type: String, required: true },
    recipientId: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

dsaBuddySchema.index({ requesterId: 1, recipientId: 1 }, { unique: true });
dsaBuddySchema.index({ recipientId: 1, status: 1 });
dsaBuddySchema.index({ requesterId: 1, status: 1 });

export const DsaBuddy =
  mongoose.models.DsaBuddy ||
  mongoose.model('DsaBuddy', dsaBuddySchema, 'dsabuddies');
