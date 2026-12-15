// Matrix-based decryption (Hill-cipher style) for A–Z using mod 26.
// Decryption formula: P = K^{-1} × C (mod 26)

const MOD = 26;

// Must match the key matrix in `encryption.js`
const KEY_MATRIX = [
  [3, 3],
  [2, 5],
];

const mod = (n, m = MOD) => ((n % m) + m) % m;

const gcd = (a, b) => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
};

// Extended Euclidean algorithm for modular inverse
const modInverse = (a, m = MOD) => {
  let t = 0;
  let newT = 1;
  let r = m;
  let newR = mod(a, m);

  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }

  if (r !== 1) return null;
  return mod(t, m);
};

const invert2x2Mod26 = (K) => {
  const [[a, b], [c, d]] = K;
  const det = mod(a * d - b * c);

  if (gcd(det, MOD) !== 1) {
    throw new Error('Key matrix is not invertible mod 26');
  }

  const detInv = modInverse(det);
  if (detInv == null) {
    throw new Error('No modular inverse for determinant');
  }

  // K^{-1} = detInv * [[d, -b], [-c, a]] (mod 26)
  return [
    [mod(detInv * d), mod(detInv * -b)],
    [mod(detInv * -c), mod(detInv * a)],
  ];
};

const K_INV = invert2x2Mod26(KEY_MATRIX);

const charToNum = (ch) => ch.charCodeAt(0) - 65; // 'A'->0
const numToChar = (n) => String.fromCharCode(mod(n) + 65);

const multiplyMatrixVector = (M, v) => {
  // 2x2 * 2x1
  return [
    mod(M[0][0] * v[0] + M[0][1] * v[1]),
    mod(M[1][0] * v[0] + M[1][1] * v[1]),
  ];
};

/**
 * Decrypts ciphertext produced by our matrix cipher.
 * - Only A–Z are decrypted.
 * - Non-letters are preserved as-is.
 * - Letters are uppercased for the cipher math.
 */
export const decryptMessage = (cipherText) => {
  if (typeof cipherText !== 'string' || cipherText.length === 0) return '';

  // Preserve formatting: we only transform A–Z letters; everything else stays.
  const chars = cipherText.split('');
  let i = 0;

  while (i < chars.length) {
    // Find next letter
    while (i < chars.length && !/[A-Za-z]/.test(chars[i])) i++;
    if (i >= chars.length) break;

    // Collect 2 letters for the 2x2 block; if only 1 remains, assume it was padded with 'X'
    const c1 = chars[i];
    let j = i + 1;
    while (j < chars.length && !/[A-Za-z]/.test(chars[j])) j++;
    
    const hasSecondLetter = j < chars.length;
    const c2 = hasSecondLetter ? chars[j] : 'X';

    const v = [charToNum(c1.toUpperCase()), charToNum(c2.toUpperCase())];
    const p = multiplyMatrixVector(K_INV, v);

    chars[i] = numToChar(p[0]);
    if (hasSecondLetter) {
      chars[j] = numToChar(p[1]);
    }

    i = j + 1;
  }

  // Optional: strip a single trailing 'X' that may have been padding
  const out = chars.join('');
  return out.endsWith('X') ? out.slice(0, -1) : out;
};

export const __debug = {
  KEY_MATRIX,
  K_INV,
};

