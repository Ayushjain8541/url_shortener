const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const BASE = ALPHABET.length;
const MAX_CODES = BASE ** 5;

function encodeBase62(num) {
  if (!Number.isInteger(num) || num < 0) {
    throw new Error("ID must be a non-negative integer");
  }

  if (num >= MAX_CODES) {
    throw new Error("ID exceeds 5-character base62 capacity");
  }

  let n = num;
  let out = "";

  do {
    out = ALPHABET[n % BASE] + out;
    n = Math.floor(n / BASE);
  } while (n > 0);

  return out.padStart(5, "0");
}

module.exports = {
  encodeBase62,
  ALPHABET,
  BASE,
  MAX_CODES
};