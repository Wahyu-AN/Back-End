import User from "../models/user.js";
import UserPhoto from "../models/user_photo.js";
import PasswordResetCode from "../models/password_reset_code.js";
import { encrypt, decrypt } from "../utils/cryptoUtils.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper path penyimpanan foto
const UPLOAD_DIR = path.resolve(__dirname, "../assets/Profile");

// Pastikan folder ada saat server jalan
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ==============================
// 1. GET MY PROFILE
// ==============================
export const getMyProfile = async (request, h) => {
  try {
    const userId = request.user.id;
    const user = await User.findByPk(userId, {
      include: [{ model: UserPhoto }],
    });

    if (!user) return h.response({ error: "User tidak ditemukan" }).code(404);

    return h
      .response({
        id: user.id,
        nama_user: decrypt(user.nama_user),
        email: decrypt(user.email),
        nohp: decrypt(user.nohp) || "",
        kelamin: user.kelamin,
        role: user.role,
        // Tambahkan timestamp agar gambar refresh di frontend (cache busting)
        photo: user.UserPhoto
          ? `/assets/Profile/${
              user.UserPhoto.filename
            }?t=${new Date().getTime()}`
          : null,
      })
      .code(200);
  } catch (error) {
    console.error(error);
    return h.response({ error: error.message }).code(500);
  }
};

// ==============================
// 2. UPDATE PROFILE
// ==============================
export const updateProfileInfo = async (request, h) => {
  try {
    const userId = request.user.id;
    const { nama_user, email, nohp, kelamin } = request.payload;

    const user = await User.findByPk(userId);
    if (!user) return h.response({ error: "User tidak ditemukan" }).code(404);

    const currentEmail = decrypt(user.email);

    // Cek email duplikat hanya jika email berubah
    if (email && email !== currentEmail) {
      const allUsers = await User.findAll({ attributes: ["id", "email"] });

      for (const u of allUsers) {
        const decryptedEmail = decrypt(u.email);
        if (decryptedEmail === email && String(u.id) !== String(userId)) {
          return h
            .response({ error: "Email sudah digunakan oleh pengguna lain" })
            .code(400);
        }
      }
    }

    // Update Data
    await user.update({
      nama_user: nama_user ? encrypt(nama_user) : user.nama_user,
      email: email ? encrypt(email) : user.email,
      nohp: nohp ? encrypt(nohp) : user.nohp,
      kelamin: kelamin || user.kelamin,
    });

    // LOG SUCCESS
    await logActivity(
      request,
      "Profile",
      "Update Info",
      `User memperbarui profil`,
      "Success"
    );

    return h.response({ message: "Profil berhasil diperbarui" }).code(200);
  } catch (error) {
    console.error("Update Info Error:", error);
    return h.response({ error: error.message }).code(500);
  }
};

// ==============================
// 3. UPLOAD / GANTI FOTO
// ==============================
export const uploadProfilePhoto = async (request, h) => {
  try {
    const userId = request.user.id;
    // Karena multipart: true di routes, payload akan berisi field file
    const data = request.payload;

    if (!data.file) {
      return h.response({ error: "File tidak ditemukan" }).code(400);
    }

    const file = data.file;
    const originalName = file.hapi.filename;

    if (!originalName) {
      return h.response({ error: "Nama file tidak valid" }).code(400);
    }

    const ext = path.extname(originalName).toLowerCase();
    const allowedExts = [".png", ".jpg", ".jpeg", ".webp", ".gif"];
    if (!allowedExts.includes(ext)) {
      return h
        .response({
          error: "Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.",
        })
        .code(400);
    }

    // Buat nama file unik
    const filename = `profile_${userId}_${Date.now()}${ext}`;
    const filepath = path.join(UPLOAD_DIR, filename);

    const fileStream = fs.createWriteStream(filepath);

    // Proses penyimpanan file
    await new Promise((resolve, reject) => {
      file.on("error", (err) => {
        fileStream.destroy();
        reject(err);
      });

      fileStream.on("error", (err) => {
        // Hapus file partial jika gagal tulis
        fs.unlink(filepath, () => {});
        reject(err);
      });

      fileStream.on("finish", () => {
        resolve();
      });

      file.pipe(fileStream);
    });

    // Cek & Hapus foto lama di DB dan Disk
    const existingPhoto = await UserPhoto.findOne({
      where: { user_id: userId },
    });

    if (existingPhoto) {
      const oldPath = path.join(UPLOAD_DIR, existingPhoto.filename);
      if (fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch (e) {
          console.warn("Gagal hapus file fisik lama:", e.message);
        }
      }

      await existingPhoto.update({
        filename,
        filepath: `/assets/Profile/${filename}`,
      });
    } else {
      await UserPhoto.create({
        user_id: userId,
        filename,
        filepath: `/assets/Profile/${filename}`,
      });
    }

    // LOG SUCCESS
    await logActivity(
      request,
      "Profile",
      "Upload Photo",
      `User ganti foto profil`,
      "Success"
    );

    return h
      .response({
        message: "Foto berhasil disimpan",
        url: `/assets/Profile/${filename}`,
      })
      .code(200);
  } catch (error) {
    console.error("Upload Error:", error);
    return h
      .response({ error: "Gagal upload foto: " + error.message })
      .code(500);
  }
};

// ==============================
// 4. HAPUS FOTO
// ==============================
export const deleteProfilePhoto = async (request, h) => {
  try {
    const userId = request.user.id;
    const photo = await UserPhoto.findOne({ where: { user_id: userId } });

    if (!photo)
      return h.response({ message: "Tidak ada foto untuk dihapus" }).code(200);

    const fullPath = path.join(UPLOAD_DIR, photo.filename);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch (e) {
        console.warn("Gagal hapus file fisik:", e.message);
      }
    }

    await photo.destroy();

    // LOG SUCCESS
    await logActivity(
      request,
      "Profile",
      "Delete Photo",
      `User hapus foto profil`,
      "Success"
    );

    return h.response({ message: "Foto berhasil dihapus" }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// ==============================
// 5. GANTI PASSWORD FLOW
// ==============================

// Step A: Request Code
export const requestChangePasswordCode = async (request, h) => {
  try {
    const userId = request.user.id;
    const user = await User.findByPk(userId);
    const emailDecrypted = decrypt(user.email);

    const code = Math.floor(10000 + Math.random() * 90000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 Menit

    await PasswordResetCode.create({
      user_id: userId,
      code,
      expires_at: expiresAt,
      is_verified: false,
    });

    const nodemailer = (await import("nodemailer")).default;
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"System Security" <${process.env.EMAIL_USER}>`,
      to: emailDecrypted,
      subject: "Kode Verifikasi Ganti Password",
      html: `
            <h3>Kode Verifikasi Anda</h3>
            <p>Masukkan kode berikut untuk mengganti password Anda:</p>
            <h1 style="color: blue; letter-spacing: 5px;">${code}</h1>
            <p>Kode berlaku selama 5 menit.</p>
        `,
    });

    return h
      .response({ message: "Kode verifikasi telah dikirim ke email anda" })
      .code(200);
  } catch (error) {
    console.error(error);
    return h.response({ error: "Gagal mengirim kode verifikasi" }).code(500);
  }
};

// Step B: Verifikasi Kode
export const verifyChangePasswordCode = async (request, h) => {
  try {
    const userId = request.user.id;
    const { code } = request.payload;

    const record = await PasswordResetCode.findOne({
      where: { user_id: userId, code, is_verified: false },
      order: [["created_at", "DESC"]],
    });

    if (!record) {
      return h.response({ error: "Kode salah atau tidak ditemukan" }).code(400);
    }

    if (new Date() > record.expires_at) {
      return h.response({ error: "Kode sudah kadaluarsa" }).code(400);
    }

    await record.update({ is_verified: true });

    return h.response({ message: "Kode valid", valid: true }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// Step C: Simpan Password Baru
export const saveNewPassword = async (request, h) => {
  try {
    const userId = request.user.id;
    const { newPassword, code } = request.payload;

    const record = await PasswordResetCode.findOne({
      where: { user_id: userId, code, is_verified: true },
      order: [["created_at", "DESC"]],
    });

    if (!record) {
      return h
        .response({
          error: "Sesi ganti password tidak valid. Ulangi verifikasi.",
        })
        .code(403);
    }

    const user = await User.findByPk(userId);
    await user.update({ password: encrypt(newPassword) });
    await record.destroy();

    // LOG SUCCESS
    await logActivity(
      request,
      "Profile",
      "Change Pass",
      `User ganti password`,
      "Success"
    );

    return h.response({ message: "Password berhasil diganti" }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};
