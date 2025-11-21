import HeaderLabels from "../models/headerLabels.js";

export const getHeaderLabels = async (request, h) => {
  const data = await HeaderLabels.getAll();
  return h.response({ success: true, data }).code(200);
};

export const updateHeaderLabel = async (request, h) => {
  const { key } = request.params;
  const { label_text } = request.payload;

  const existing = await HeaderLabels.getByKey(key);
  if (!existing) {
    return h
      .response({ success: false, message: "Key tidak ditemukan." })
      .code(404);
  }

  await HeaderLabels.updateLabel(key, label_text);

  return h
    .response({
      success: true,
      message: "Label berhasil diperbarui.",
    })
    .code(200);
};
