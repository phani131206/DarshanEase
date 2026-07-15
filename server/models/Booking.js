import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  temple: { type: mongoose.Schema.Types.ObjectId, ref: 'Temple', required: true },
  darshan: { type: mongoose.Schema.Types.ObjectId, ref: 'Darshan', required: true },
  bookingDate: String,
  ticketType: { type: String, enum: ['Normal', 'VIP'], default: 'Normal' },
  tickets: { type: Number, min: 1, default: 1 },
  totalAmount: Number,
  status: { type: String, enum: ['Confirmed', 'Cancelled'], default: 'Confirmed' },
  bookingCode: String
}, { timestamps: true });

export default mongoose.model('Booking', bookingSchema);
