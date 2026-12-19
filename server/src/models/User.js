import mongoose from 'mongoose';
import { toJSONPlugin } from './plugins/toJSON.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // `unique` creates the index that both enforces one account per email and serves the login
    // lookup by email.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Never returned by queries unless asked for with .select('+passwordHash'), and never serialised.
    passwordHash: { type: String, required: true, select: false, private: true },
    // Copied into every session token. Bumping it (on logout, later on password change) makes all
    // tokens issued before that moment invalid — JWTs can't otherwise be revoked before expiry.
    tokenVersion: { type: Number, default: 0, private: true },
  },
  { timestamps: true },
);

userSchema.plugin(toJSONPlugin);

export const User = mongoose.model('User', userSchema);
