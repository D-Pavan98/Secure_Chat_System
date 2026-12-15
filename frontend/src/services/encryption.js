// Matrix-based encryption (Hill-cipher style) for A–Z using mod 26.
// Encryption formula: C = K × P (mod 26)
//
// IMPORTANT:
// - This is a learning/demo cipher (good for CN viva concepts: vectors, matrices, mod arithmetic).
// - It is not modern cryptography like AES-GCM.

import { decryptMessage as matrixDecryptMessage } from './decryption';

const MOD = 26;

// 2x2 key matrix (must be invertible mod 26).
// det = 3*5 - 3*2 = 9, and gcd(9,26)=1 so inverse exists.
const KEY_MATRIX = [
  [3, 3],
  [2, 5],
];

const mod = (n, m = MOD) => ((n % m) + m) % m;

const charToNum = (ch) => ch.charCodeAt(0) - 65; // 'A'->0 ... 'Z'->25
const numToChar = (n) => String.fromCharCode(mod(n) + 65);

const multiplyMatrixVector = (M, v) => {
  // 2x2 * 2x1
  return [
    mod(M[0][0] * v[0] + M[0][1] * v[1]),
    mod(M[1][0] * v[0] + M[1][1] * v[1]),
  ];
};

/**
 * Encrypts plaintext into ciphertext using our matrix cipher.
 * - Only A–Z letters are encrypted.
 * - Non-letters are preserved as-is.
 * - Letters are uppercased for the cipher math.
 * - If a single trailing letter is left in a block, it is padded with 'X'.
 */
export const encryptMessage = (text) => {
  if (typeof text !== 'string' || text.length === 0) return '';

  const chars = text.split('');
  let i = 0;

  while (i < chars.length) {
    // Find next letter
    while (i < chars.length && !/[A-Za-z]/.test(chars[i])) i++;
    if (i >= chars.length) break;

    const p1 = chars[i];
    let j = i + 1;
    while (j < chars.length && !/[A-Za-z]/.test(chars[j])) j++;
    
    const hasSecondLetter = j < chars.length;
    const p2 = hasSecondLetter ? chars[j] : 'X'; // pad

    const v = [charToNum(p1.toUpperCase()), charToNum(p2.toUpperCase())];
    const c = multiplyMatrixVector(KEY_MATRIX, v);

    chars[i] = numToChar(c[0]);
    if (hasSecondLetter) {
      chars[j] = numToChar(c[1]);
    } else {
      // If we padded, we need to append the 2nd ciphertext letter to keep decrypt reversible.
      chars.push(numToChar(c[1]));
    }

    i = j + 1;
  }

  return chars.join('');
};

// Keep the same API used by the existing UI:
export const decryptMessage = (encryptedText) => {
  try {
    return matrixDecryptMessage(encryptedText);
  } catch (error) {
    console.error('Decryption error:', error);
    return encryptedText;
  }
};

export const __debug = {
  KEY_MATRIX,
};
