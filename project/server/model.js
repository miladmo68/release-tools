import mongoose from 'mongoose';

const destinationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  region: { type: String, required: true },
  eyebrow: String,
  kind: { type: String, required: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  nightly: { type: Number, min: 0, required: true },
  suggestedNights: { type: Number, min: 1, max: 4, required: true },
  image: String,
  intro: String,
  detail: String,
  highlight: String,
  season: String,
}, { versionKey: false });

export const DestinationModel = mongoose.models.Destination || mongoose.model('Destination', destinationSchema);
