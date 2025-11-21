import nodemailer from "nodemailer";

export const sendResetEmail = async (email, resetLink) => {
  try {
    // ✅ Konfigurasi transporter
    const transporter = nodemailer.createTransport({
      service: "gmail", // bisa pakai Gmail atau SMTP lain
      auth: {
        user: process.env.EMAIL_USER, // email pengirim
        pass: process.env.EMAIL_PASS, // password / app password
      },
    });

    // ✅ Format email
    const mailOptions = {
      from: `"Support App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Reset Password Anda",
      html: `
        <h3>Reset Password</h3>
        <p>Klik link berikut untuk mengatur ulang sandi Anda:</p>
        <a href="${resetLink}" target="_blank">${resetLink}</a>
        <p>Link ini hanya berlaku satu kali.</p>
      `,
    };

    // ✅ Kirim email
    await transporter.sendMail(mailOptions);
    console.log("📧 Email reset dikirim ke:", email);
  } catch (error) {
    console.error("Gagal mengirim email:", error);
    throw new Error("Gagal mengirim email reset password");
  }
};
