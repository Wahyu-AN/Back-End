import HeaderLabels from "../models/headerLabels.js";
import { sequelize } from "../config/database.js";
import { QueryTypes } from "sequelize";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

export const getHeaderLabels = async (request, h) => {
  try {
    const data = await HeaderLabels.getAll();
    return h.response({ success: true, data }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// Create dan Delete dihapus sesuai permintaan agar tidak ada celah akses

export const updateHeaderLabel = async (request, h) => {
  try {
    const { id } = request.params;
    const { label_text } = request.payload; // Hanya mengambil label_text

    // Query diubah: Hanya update label_text, abaikan url dan key_name
    await sequelize.query(
      "UPDATE header_labels SET label_text = ? WHERE id = ?",
      {
        replacements: [label_text, id],
        type: QueryTypes.UPDATE,
      }
    );

    // LOG SUCCESS
    await logActivity(
      request,
      "CMS",
      "Update Header Label",
      `Update label ID ${id} menjadi '${label_text}'`,
      "Success"
    );

    return h
      .response({ success: true, message: "Label berhasil diperbarui." })
      .code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};
