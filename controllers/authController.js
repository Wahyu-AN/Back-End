import jwt from "jsonwebtoken";
import User from "../models/user.js";
import { encrypt, decrypt } from "../utils/cryptoUtils.js";
import { sendResetEmail } from "../utils/emailUtils.js";
import crypto from "crypto";

// =======================
// REGISTER
// =======================
export const register = async (request, h) => {
  const { email, password, role } = request.payload;

  try {
    if (!email || !password) {
      return h.response({ error: "Email dan password wajib diisi!" }).code(400);
    }

    const userRole = role || "Pengunjung";

    const encEmail = encrypt(String(email));
    const encPassword = encrypt(String(password));

    const newUser = await User.create({
      nama_user: encrypt(""),
      email: encEmail,
      nohp: encrypt(""),
      password: encPassword,
      kelamin: "",
      role: userRole,
    });

    return h
      .response({
        message: "Registrasi berhasil!",
        user: { id: newUser.id, role: newUser.role },
      })
      .code(201);
  } catch (error) {
    console.error("Register error:", error);
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// LOGIN (DIPERBAIKI: Anti-Undefined Role)
// =======================
export const login = async (request, h) => {
  const { email, password } = request.payload;

  try {
    const users = await User.findAll();
    let foundUser = null;

    // Loop decrypt manual (karena enkripsi custom)
    for (const user of users) {
      const decEmail = decrypt(user.email);
      const decPassword = decrypt(user.password);

      // Jika gagal decrypt, skip
      if (!decEmail || !decPassword) {
        continue;
      }

      if (decEmail === email && decPassword === password) {
        foundUser = user;
        break;
      }
    }

    if (!foundUser) {
      return h.response({ error: "Email atau password salah" }).code(401);
    }

    // --- PERBAIKAN MULAI DI SINI ---
    // 1. Debugging: Lihat apa isi role di database
    console.log(
      `[LOGIN DEBUG] User ID: ${foundUser.id} | Role Mentah DB: '${foundUser.role}'`
    );

    // 2. Fallback: Jika role kosong/null/undefined, paksa jadi "Pengunjung"
    // Ini mencegah token berisi "undefined"
    const finalRole = foundUser.role || "Pengunjung";

    // 3. Buat Token dengan Role yang PASTI ADA
    const token = jwt.sign(
      {
        id: foundUser.id,
        role: finalRole, // Gunakan finalRole, BUKAN foundUser.role
        email: decrypt(foundUser.email),
        nama_user: decrypt(foundUser.nama_user || ""),
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );
    // --- PERBAIKAN SELESAI ---

    return h
      .response({
        message: "Login berhasil",
        token,
        user: {
          id: foundUser.id,
          role: finalRole, // Kirim role yang sudah divalidasi ke frontend
          email: decrypt(foundUser.email),
          nama_user: decrypt(foundUser.nama_user || ""),
        },
      })
      .code(200);
  } catch (error) {
    console.error("Login error:", error);
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// LUPA PASSWORD
// =======================
export const forgotPassword = async (request, h) => {
  try {
    const { email } = request.payload;
    if (!email) {
      return h.response({ error: "Email wajib diisi" }).code(400);
    }

    const users = await User.findAll();
    let foundUser = null;

    for (const user of users) {
      const decEmail = decrypt(user.email);
      if (decEmail === email) {
        foundUser = user;
        break;
      }
    }

    if (!foundUser) {
      return h.response({ error: "Email tidak ditemukan" }).code(404);
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    await foundUser.update({
      reset_token: resetToken,
      reset_token_expires_at: new Date(Date.now() + 15 * 60 * 1000),
    });

    const cleanResetToken = resetToken.replace(/\s+/g, "").trim();

    const resetLink = `http://localhost:5173/reset-password?token=${encodeURIComponent(
      cleanResetToken
    )}`;

    console.log("🔗 Reset password link (final):", resetLink);

    await sendResetEmail(email, resetLink);

    return h
      .response({
        message: "Link reset password telah dikirim ke email.",
        debug_link: resetLink,
      })
      .code(200);
  } catch (error) {
    console.error("Forgot password error:", error);
    return h.response({ error: "Terjadi kesalahan server." }).code(500);
  }
};

// =======================
// RESET PASSWORD
// =======================
export const resetPassword = async (request, h) => {
  try {
    console.log("📥 Payload diterima:", request.payload);

    const { token, password } = request.payload || {};

    if (!token || !password) {
      console.log(
        `❌ Missing data. Token: ${token}, Password: ${
          password ? "ADA" : "TIDAK"
        }`
      );
      return h.response({ error: "Token dan password wajib diisi" }).code(400);
    }

    const user = await User.findOne({
      where: { reset_token: token },
    });

    if (!user) {
      console.log("❌ Token tidak ditemukan di DB:", token);
      return h
        .response({ error: "Token tidak valid atau sudah kedaluwarsa" })
        .code(400);
    }

    if (
      user.reset_token_expires_at &&
      new Date(user.reset_token_expires_at) < new Date()
    ) {
      return h.response({ error: "Token sudah kedaluwarsa" }).code(400);
    }

    const encPassword = encrypt(password);

    await user.update({
      password: encPassword,
      reset_token: null,
      reset_token_expires_at: null,
    });

    console.log(`✅ Password user ID ${user.id} berhasil direset.`);

    return h.response({ message: "Password berhasil diperbarui!" }).code(200);
  } catch (error) {
    console.error("🔥 Reset password error:", error);
    return h
      .response({ error: error.message || "Terjadi kesalahan server" })
      .code(500);
  }
};

// =======================
// PROFILE
// =======================
export const profile = async (request, h) => {
  try {
    const user = await User.findByPk(request.user.id);
    if (!user) return h.response({ error: "User tidak ditemukan" }).code(404);

    return h.response({
      id: user.id,
      nama_user: decrypt(user.nama_user || ""),
      email: decrypt(user.email),
      nohp: decrypt(user.nohp || ""),
      kelamin: user.kelamin || "",
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
    });
  } catch (error) {
    console.error("Profile error:", error);
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// VERIFY RESET TOKEN
// =======================
export const verifyResetToken = async (request, h) => {
  try {
    const { token } = request.payload || {};
    if (!token) {
      return h.response({ error: "Token tidak ditemukan" }).code(400);
    }

    const user = await User.findOne({ where: { reset_token: token } });
    if (!user) {
      return h
        .response({ error: "Token tidak valid atau kedaluwarsa" })
        .code(400);
    }

    return h.response({ email: decrypt(user.email) }).code(200);
  } catch (error) {
    console.error("Verify reset token error:", error);
    return h
      .response({ error: error.message || "Terjadi kesalahan server" })
      .code(500);
  }
};

// ====================================================================
// =============== GOOGLE LOGIN =======================================
// ====================================================================
export const googleLogin = async (request, h) => {
  try {
    const { email, name, googleId, avatar } = request.payload || {};

    if (!email) {
      return h
        .response({
          success: false,
          message: "Email dari Google tidak diterima",
        })
        .code(400);
    }

    // 🔍 Cari user berdasarkan email (ingat email disimpan terenkripsi!)
    const users = await User.findAll();
    let existingUser = null;

    for (const user of users) {
      const decEmail = decrypt(user.email);
      if (decEmail === email) {
        existingUser = user;
        break;
      }
    }

    if (!existingUser) {
      return h
        .response({
          success: false,
          message:
            "Akun Google belum terdaftar di sistem. Silakan hubungi admin.",
        })
        .code(400);
    }

    // 🔐 Generate token login
    const token = jwt.sign(
      {
        id: existingUser.id,
        role: existingUser.role,
        email: decrypt(existingUser.email),
        nama_user: decrypt(existingUser.nama_user || name),
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    return h.response({
      success: true,
      message: "Login Google berhasil",
      token,
      user: {
        id: existingUser.id,
        role: existingUser.role,
        name: decrypt(existingUser.nama_user || "") || name,
        avatar: avatar || null,
      },
    });
  } catch (error) {
    console.error("Google Login Error:", error);

    return h
      .response({
        success: false,
        message: "Terjadi kesalahan pada proses login Google",
      })
      .code(500);
  }
};

export const registerWithGoogle = async (req, h) => {
  try {
    const { email, displayName, uid } = req.payload;

    if (!email || !uid) {
      return h.response({ error: "Email dan UID Google diperlukan" }).code(400);
    }

    // 🔍 Cari user berdasarkan email terenkripsi
    const users = await User.findAll();
    let existingUser = null;

    for (const user of users) {
      const decEmail = decrypt(user.email);
      if (decEmail === email) {
        existingUser = user;
        break;
      }
    }

    // Jika sudah ada → tidak perlu daftar
    if (existingUser) {
      return h.response({
        success: true,
        message: "Akun Google sudah terdaftar",
      });
    }

    // 🔐 Proses register Google (DIENKRIP seperti register biasa!)
    const newUser = await User.create({
      nama_user: encrypt(displayName || ""),
      email: encrypt(email),
      nohp: encrypt(""),
      password: encrypt(uid), // atau generate random password
      kelamin: "",
      role: "Pengunjung",
      google: true,
    });

    return h.response({
      success: true,
      message: "Registrasi Google berhasil",
      user: { id: newUser.id, role: newUser.role },
    });
  } catch (error) {
    console.error("Google Register Error:", error);
    return h.response({ error: "Gagal register lewat Google" }).code(500);
  }
};
