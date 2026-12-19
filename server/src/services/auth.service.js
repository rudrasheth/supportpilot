import bcrypt from 'bcrypt';
import { isTest } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

// Cost 12 is ~250ms per hash: slow enough to hurt offline cracking. Tests use the minimum so the
// suite stays fast; the algorithm is the same.
const BCRYPT_COST = isTest ? 4 : 12;
const INVALID_CREDENTIALS = 'Invalid email or password';

// Compared against when the email is unknown, so "no such user" costs the same bcrypt time as
// "wrong password" and response timing can't reveal which emails have accounts.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_COST);

export async function signup({ name, email, password }) {
  if (await User.exists({ email })) {
    throw ApiError.conflict('An account with this email already exists', { fields: ['email'] });
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  // Two simultaneous signups can both pass the check above; the unique index on email still
  // rejects the second, and errorHandler maps that duplicate-key error to the same 409.
  return User.create({ name, email, passwordHash });
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordMatches) throw ApiError.unauthorized(INVALID_CREDENTIALS);
  return user;
}

export function getUserById(userId) {
  return User.findById(userId);
}

/** Invalidates every session token issued to this user so far (all devices). */
export async function revokeSessions(userId) {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
}
