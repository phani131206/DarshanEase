import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  phone: String,
  address: String,
  role: { type: String, enum: ['devotee', 'organizer', 'admin'], default: 'devotee' }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
