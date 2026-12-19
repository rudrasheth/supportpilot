import bcrypt from 'bcrypt';
import { isTest } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { deleteBot, listBots } from './bot.service.js';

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

// Loads the user with their hash. A wrong password is a 400 on that field, not a 401, which the
// dashboard would read as "your session ended".
async function verifyPassword(userId, password, field) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw ApiError.unauthorized();
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw ApiError.badRequest('That password is incorrect', [
      { path: field, message: 'is incorrect' },
    ]);
  }
  return user;
}

export function updateProfile(userId, { name }) {
  return User.findByIdAndUpdate(userId, { name }, { returnDocument: 'after', runValidators: true });
}

/**
 * Sets a new password and bumps tokenVersion, so every session issued before (other devices, a
 * stolen cookie) stops working. Returns the updated user so the caller can re-issue its own cookie.
 */
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await verifyPassword(userId, currentPassword, 'currentPassword');
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  user.tokenVersion += 1;
  return user.save();
}

/** Deletes every bot the user owns (with all their knowledge and activity), then the user. */
export async function deleteAccount(userId, { password }) {
  const user = await verifyPassword(userId, password, 'password');
  // Bots first, the same children-first order as deleteBot: a failure leaves the account in place
  // so the delete can be retried.
  for (const bot of await listBots(user._id)) await deleteBot(bot);
  await user.deleteOne();
}

/** Invalidates every session token issued to this user so far (all devices). */
export async function revokeSessions(userId) {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
}
