import mongoose from 'mongoose';

const darshanSchema = new mongoose.Schema({
  temple: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple', required: true },
  name: { type: String, required: true },
  date: String,
  startTime: String,
  endTime: String,
  normalPrice: Number,
  vipPrice: Number,
  normalSeats: Number,
  vipSeats: Number,
  description: String
}, { timestamps: true });

export default mongoose.model('Darshan', darshanSchema);
