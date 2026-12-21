import mongoose from 'mongoose';

const layerSchema = new mongoose.Schema({ tone: String, pulse: String, texture: String }, { _id: false });
const levelSchema = new mongoose.Schema({ tone: Number, pulse: Number, texture: Number }, { _id: false });
const mixSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, maxlength: 48 },
  description: { type: String, default: '' },
  color: String,
  voices: { type: layerSchema, required: true },
  levels: { type: levelSchema, required: true },
  duration: { type: Number, min: 5, max: 90, required: true },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

export const MixModel = mongoose.models.Mix || mongoose.model('Mix', mixSchema);
