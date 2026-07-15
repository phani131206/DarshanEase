import mongoose from 'mongoose';

const appStateSchema = new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  users: { type: [mongoose.Schema.Types.Mixed], default: [] },
  temples: { type: [mongoose.Schema.Types.Mixed], default: [] },
  darshans: { type: [mongoose.Schema.Types.Mixed], default: [] },
  bookings: { type: [mongoose.Schema.Types.Mixed], default: [] },
  donations: { type: [mongoose.Schema.Types.Mixed], default: [] }
}, { timestamps: true });

export default mongoose.model('AppState', appStateSchema);
