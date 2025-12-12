import crypto from "crypto";

const ALGORITHM = "aes-256-cbc";
const SECRET_KEY = crypto
  .createHash("sha256")
  .update("kunci-rahasia-unikmu")
  .digest();
const IV_LENGTH = 16;

// Encrypt (BASE64)
export function encrypt(text) {
  if (text === undefined || text === null) text = "";
  if (typeof text !== "string") text = String(text);

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, SECRET_KEY, iv);

  let encrypted = cipher.update(text, "utf8", "base64");
  encrypted += cipher.final("base64");

  return iv.toString("hex") + ":" + encrypted;
}

// utils/cryptoUtils.js

export function decrypt(encryptedText) {
  // 1. Cek validitas format dasar (harus ada titik dua)
  if (
    !encryptedText ||
    typeof encryptedText !== "string" ||
    !encryptedText.includes(":")
  ) {
    return null;
  }

  try {
    const [ivHex, encrypted] = encryptedText.split(":");

    // 2. Cek apakah hasil split valid
    if (!ivHex || !encrypted) return null;

    const iv = Buffer.from(ivHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, SECRET_KEY, iv);

    // 3. Lakukan update dan final DALAM satu blok try
    let decrypted = decipher.update(encrypted, "base64", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  } catch (error) {
    // 4. Jika error, return null (JANGAN CRASH SERVER)
    // console.error("Gagal decrypt data spesifik, skip...");
    return null;
  }
}
