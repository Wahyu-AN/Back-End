import jwt from "jsonwebtoken";
import User from "../models/user.js";
import { encrypt, decrypt } from "../utils/cryptoUtils.js";
import { sendResetEmail } from "../utils/emailUtils.js";
import crypto from "crypto";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

// =======================
// IMPORT MODEL TAMBAHAN
// =======================
import UserLocation from "../models/user_location.js";
import Location from "../models/locations.js";
import AdminStatus from "../models/admin_status.js";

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

    // LOG REGISTER
    // Kita mock request.auth agar tercatat ID user baru (opsional) atau biarkan sistem baca sebagai Guest
    // Di sini kita biarkan Guest tapi detail mencatat email
    await logActivity(
      request,
      "Auth",
      "Register",
      `Registrasi user baru: ${email}`,
      "Success"
    );

    return h
      .response({
        message: "Registrasi berhasil!",
        user: { id: newUser.id, role: newUser.role },
      })
      .code(201);
  } catch (error) {
    console.error("Register error:", error);
    await logActivity(
      request,
      "Auth",
      "Register",
      `Gagal register email ${email}: ${error.message}`,
      "Failed"
    );
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// LOGIN (MANUAL)
// =======================
export const login = async (request, h) => {
  try {
    const { email, password } = request.payload;

    // 1. Fetch User dengan Eager Loading (Relasi)
    const users = await User.findAll({
      include: [
        {
          model: UserLocation,
          include: [{ model: Location }],
          required: false,
        },
        {
          model: AdminStatus,
          required: false, // Kita cek manual nanti di bawah
        },
      ],
    });

    let foundUser = null;

    // 2. Loop & Decrypt untuk mencari User
    for (const user of users) {
      const decEmail = decrypt(user.email);
      const decPassword = decrypt(user.password);

      if (!decEmail || !decPassword) continue;

      if (decEmail === email && decPassword === password) {
        foundUser = user;
        break;
      }
    }

    if (!foundUser) {
      // LOG FAILED
      await logActivity(
        request,
        "Auth",
        "Login",
        `Gagal login: Email/Pass salah (${email})`,
        "Failed"
      );
      return h.response({ error: "Email atau password salah" }).code(401);
    }

    // ============================================================
    // 3. LOGIC STATUS ADMIN (STRICT CHECK)
    // Aturan: Role Admin WAJIB punya record di AdminStatus DAN is_active = 'yes'
    // ============================================================
    if (foundUser.role === "Admin") {
      // Cek apakah data AdminStatus ada DAN is_active == 'yes'
      const isActive =
        foundUser.AdminStatus && foundUser.AdminStatus.is_active === "yes";

      if (!isActive) {
        await logActivity(
          request,
          "Auth",
          "Login",
          `Gagal login: Admin Nonaktif (${email})`,
          "Failed"
        );
        return h
          .response({
            error:
              "Akses Ditolak. Akun Admin Anda tidak aktif. Hubungi Super Admin.",
          })
          .code(403);
      }
    }

    // 4. Deteksi Outlet ID & Name
    const outletId = foundUser.UserLocation?.Location?.id || null;
    const outletName = foundUser.UserLocation?.Location?.name || null;
    const finalRole = foundUser.role || "Pengunjung";

    // 5. Buat Token
    const token = jwt.sign(
      {
        id: foundUser.id,
        role: finalRole,
        email: decrypt(foundUser.email),
        nama_user: decrypt(foundUser.nama_user || ""),
        outlet_id: outletId,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    // CATAT LOG LOGIN (WORKAROUND AGAR USER ID TERCATAT)
    // Karena request.auth belum ada (ini endpoint public), kita inject manual untuk logger
    request.auth = {
      credentials: {
        id: foundUser.id,
        nama_user: decrypt(foundUser.nama_user),
        role: finalRole,
      },
    };
    await logActivity(
      request,
      "Auth",
      "Login",
      `User ${finalRole} login dari ${outletName || "Unknown"}`,
      "Success"
    );

    return h
      .response({
        message: "Login berhasil",
        token,
        user: {
          id: foundUser.id,
          role: finalRole,
          email: decrypt(foundUser.email),
          nama_user: decrypt(foundUser.nama_user || ""),
          outlet_id: outletId,
          outlet_name: outletName,
        },
      })
      .code(200);
  } catch (error) {
    console.error("Login Error:", error);
    return h.response({ error: "Terjadi kesalahan server" }).code(500);
  }
};

// =======================
// PROFILE
// =======================
export const profile = async (request, h) => {
  try {
    if (!request.user || !request.user.id) {
      return h
        .response({
          error: "Unauthorized: Sesi tidak valid (Middleware Check)",
        })
        .code(401);
    }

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
    console.error("Profile Error:", error);
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// FORGOT PASSWORD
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
      await logActivity(
        request,
        "Auth",
        "Forgot Pass",
        `Gagal: Email tak ditemukan (${email})`,
        "Failed"
      );
      return h.response({ error: "Email tidak ditemukan" }).code(404);
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    await foundUser.update({
      reset_token: resetToken,
      reset_token_expires_at: new Date(Date.now() + 15 * 60 * 1000),
    });

    const cleanResetToken = resetToken.replace(/\s+/g, "").trim();
    // Sesuaikan URL frontend Anda di sini
    const resetLink = `http://localhost:5173/reset-password?token=${encodeURIComponent(
      cleanResetToken
    )}`;

    await sendResetEmail(email, resetLink);

    // LOG SUCCESS
    await logActivity(
      request,
      "Auth",
      "Forgot Pass",
      `Mengirim link reset ke ${email}`,
      "Success"
    );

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
    const { token, password } = request.payload || {};

    if (!token || !password) {
      return h.response({ error: "Token dan password wajib diisi" }).code(400);
    }

    const user = await User.findOne({
      where: { reset_token: token },
    });

    if (!user) {
      await logActivity(
        request,
        "Auth",
        "Reset Pass",
        "Gagal: Token invalid",
        "Failed"
      );
      return h
        .response({ error: "Token tidak valid atau sudah kedaluwarsa" })
        .code(400);
    }

    if (
      user.reset_token_expires_at &&
      new Date(user.reset_token_expires_at) < new Date()
    ) {
      await logActivity(
        request,
        "Auth",
        "Reset Pass",
        "Gagal: Token expired",
        "Failed"
      );
      return h.response({ error: "Token sudah kedaluwarsa" }).code(400);
    }

    const encPassword = encrypt(password);

    await user.update({
      password: encPassword,
      reset_token: null,
      reset_token_expires_at: null,
    });

    // LOG SUCCESS - Inject ID
    request.auth = {
      credentials: {
        id: user.id,
        nama_user: decrypt(user.nama_user),
        role: user.role,
      },
    };
    await logActivity(
      request,
      "Auth",
      "Reset Pass",
      "Berhasil reset password",
      "Success"
    );

    return h.response({ message: "Password berhasil diperbarui!" }).code(200);
  } catch (error) {
    return h
      .response({ error: error.message || "Terjadi kesalahan server" })
      .code(500);
  }
};

// =======================
// VERIFY TOKEN
// =======================
export const verifyResetToken = async (request, h) => {
  try {
    const { token } = request.payload || {};
    if (!token) return h.response({ error: "Token tidak ditemukan" }).code(400);

    const user = await User.findOne({ where: { reset_token: token } });
    if (!user) return h.response({ error: "Token tidak valid" }).code(400);

    return h.response({ email: decrypt(user.email) }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// =======================
// GOOGLE LOGIN (FIXED: RELASI & VALIDASI STATUS ADMIN)
// =======================
export const googleLogin = async (request, h) => {
  try {
    const { email, name, googleId, avatar } = request.payload || {};
    if (!email)
      return h.response({ success: false, message: "Email missing" }).code(400);

    // FIX 1: Gunakan eager loading untuk Lokasi & Admin Status
    const users = await User.findAll({
      include: [
        {
          model: UserLocation,
          include: [{ model: Location }],
          required: false,
        },
        {
          model: AdminStatus,
          required: false,
        },
      ],
    });

    let existingUser = null;

    for (const user of users) {
      if (decrypt(user.email) === email) {
        existingUser = user;
        break;
      }
    }

    if (!existingUser) {
      await logActivity(
        request,
        "Auth",
        "Google Login",
        `Gagal: Email tak terdaftar (${email})`,
        "Failed"
      );
      return h
        .response({ success: false, message: "Akun Google belum terdaftar." })
        .code(400);
    }

    // ============================================================
    // FIX 2: LOGIC STATUS ADMIN (STRICT CHECK)
    // ============================================================
    if (existingUser.role === "Admin") {
      // Cek apakah data AdminStatus ada DAN is_active == 'yes'
      const isActive =
        existingUser.AdminStatus &&
        existingUser.AdminStatus.is_active === "yes";

      if (!isActive) {
        await logActivity(
          request,
          "Auth",
          "Google Login",
          `Gagal: Admin Nonaktif (${email})`,
          "Failed"
        );
        return h
          .response({
            success: false,
            message:
              "Akses Ditolak. Akun Admin Anda tidak aktif. Hubungi Super Admin.",
          })
          .code(403);
      }
    }

    // FIX 3: Ambil Outlet ID & Name
    const outletId = existingUser.UserLocation?.Location?.id || null;
    const outletName = existingUser.UserLocation?.Location?.name || null;

    // Simpan di token
    const token = jwt.sign(
      {
        id: existingUser.id,
        role: existingUser.role,
        email: decrypt(existingUser.email),
        nama_user: decrypt(existingUser.nama_user || name),
        outlet_id: outletId,
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    // LOG SUCCESS - Inject ID
    request.auth = {
      credentials: {
        id: existingUser.id,
        nama_user: decrypt(existingUser.nama_user || name),
        role: existingUser.role,
      },
    };
    await logActivity(
      request,
      "Auth",
      "Google Login",
      "Login via Google berhasil",
      "Success"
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
        outlet_id: outletId,
        outlet_name: outletName,
      },
    });
  } catch (error) {
    console.error("Google Login Backend Error:", error);
    return h
      .response({ success: false, message: "Error Google Login" })
      .code(500);
  }
};

export const registerWithGoogle = async (req, h) => {
  try {
    const { email, displayName, uid } = req.payload;
    if (!email || !uid)
      return h.response({ error: "Data Google tidak lengkap" }).code(400);

    const users = await User.findAll();
    let existingUser = null;

    for (const user of users) {
      if (decrypt(user.email) === email) {
        existingUser = user;
        break;
      }
    }

    if (existingUser)
      return h.response({ success: true, message: "Akun sudah ada" });

    const newUser = await User.create({
      nama_user: encrypt(displayName || ""),
      email: encrypt(email),
      nohp: encrypt(""),
      password: encrypt(uid),
      kelamin: "",
      role: "Pengunjung",
      google: true,
    });

    await logActivity(
      req,
      "Auth",
      "Google Register",
      `Register user baru via Google: ${email}`,
      "Success"
    );

    return h.response({
      success: true,
      message: "Registrasi Google berhasil",
      user: { id: newUser.id, role: newUser.role },
    });
  } catch (error) {
    return h.response({ error: "Gagal register Google" }).code(500);
  }
};
