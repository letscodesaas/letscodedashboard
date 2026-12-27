import mongoose from 'mongoose';

// These three collections belong to the public site (lets-code.co.in), which
// owns their shape. The dashboard reads them and, on a placement, changes only
// `status`, `reviewedAt` and `reviewNote`. On a sponsor it changes only
// `blocked` and `blockNote` ("Reject and refund"), and `posts` and
// `promoStatus` ("Posts about the brand").
//
// `timestamps` is deliberately off and `strict` is false: the schemas here are
// partial, and a review must not touch `updatedAt` or any other field.

const SponsorPlacementSchema = new mongoose.Schema(
  {
    sponsorId: { type: mongoose.Schema.Types.ObjectId },
    userId: { type: String },
    spot: { type: String },
    month: { type: String },
    amount: { type: Number },
    bidAt: { type: Date },
    status: { type: String },
    reviewedAt: { type: Date },
    reviewNote: { type: String },
    state: { type: String },
    won: { type: Boolean },
    movedFrom: { type: String },
    name: { type: String },
    tagline: { type: String },
    website: { type: String },
    logoUrl: { type: String },
    createdAt: { type: Date },
    updatedAt: { type: Date },
  },
  { strict: false, collection: 'sponsorplacements' }
);

const SponsorSchema = new mongoose.Schema(
  {
    email: { type: String },
    name: { type: String },
    totalPaid: { type: Number },
    brief: { type: String },
    blocked: { type: Boolean },
    blockNote: { type: String },
    firstPaidAt: { type: Date },
    promoStatus: { type: String },
    posts: { type: Array },
  },
  { strict: false, collection: 'sponsors' }
);

const SponsorLogoSchema = new mongoose.Schema(
  {
    // The string form of the sponsor _id.
    sponsorId: { type: String },
    mime: { type: String },
    data: { type: Buffer },
  },
  { strict: false, collection: 'sponsorlogos' }
);

export const SponsorPlacement =
  mongoose.models.SponsorPlacement ||
  mongoose.model('SponsorPlacement', SponsorPlacementSchema);

export const Sponsor =
  mongoose.models.Sponsor || mongoose.model('Sponsor', SponsorSchema);

export const SponsorLogo =
  mongoose.models.SponsorLogo ||
  mongoose.model('SponsorLogo', SponsorLogoSchema);
