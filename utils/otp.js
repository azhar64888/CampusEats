// One-time codes for the admin login. They follow the same standard (TOTP) as
// Google Authenticator: a secret key + the current 30 seconds = a 6-digit code.
const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; // base32, the format authenticator apps use
const STEP = 30 * 1000;
const MAX_WRONG = 5;
const LOCK_TIME = 5 * 60 * 1000;

// 32 random letters and digits (160 bits)
const newSecret = () => Array.from(crypto.randomBytes(32), (byte) => ALPHABET[byte % 32]).join('');

function codeFor(secret, counter) {
  const bits = [...secret].map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const hash = crypto.createHmac('sha1', key).update(message).digest();
  const number = hash.readUInt32BE(hash[19] & 15) & 0x7fffffff;
  return String(number % 1000000).padStart(6, '0');
}

let wrong = 0;
let lockedUntil = 0;
let lastUsed = 0;

const isLocked = () => Date.now() < lockedUntil;

// Accepts the current code and the one before or after it, in case the phone's clock
// is slightly off. A code works only once, and 5 wrong codes lock the check for 5 minutes.
function checkCode(secret, code) {
  if (isLocked()) return false;
  const now = Math.floor(Date.now() / STEP);
  const match = [now - 1, now, now + 1].find((n) => n > lastUsed && codeFor(secret, n) === code);
  if (match) {
    lastUsed = match;
    wrong = 0;
    return true;
  }
  wrong += 1;
  if (wrong >= MAX_WRONG) {
    wrong = 0;
    lockedUntil = Date.now() + LOCK_TIME;
  }
  return false;
}

module.exports = { newSecret, codeFor, checkCode, isLocked };
