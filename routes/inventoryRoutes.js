import { InventoryController } from "../controllers/InventoryController.js";

export const inventoryRoutes = [
  // 1. Ambil Ringkasan Semua Outlet (Untuk Halaman Depan Manager Outlet)
  {
    method: "GET",
    path: "/api/inventory/summary",
    handler: InventoryController.getOutletSummary,
  },

  // 2. Ambil Detail Item per Lokasi (Untuk Halaman Detail Outlet - TABEL DATA RAW)
  // Parameter {locationId} bisa berupa ID angka atau string 'belum_ditentukan'
  {
    method: "GET",
    path: "/api/inventory/location/{locationId}",
    handler: InventoryController.getStockByLocation,
  },

  // 3. Pindahkan / Assign Barang (Transfer Stok)
  {
    method: "POST",
    path: "/api/inventory/move",
    handler: InventoryController.moveItems,
  },

  // 4. [BARU] Ambil Laporan Stok Ter-Aggregasi (Untuk InventarisOutlet.jsx - TABEL LAPORAN)
  // Mengembalikan data grouped by Product+Color
  {
    method: "GET",
    path: "/api/inventory/report/{locationId}",
    handler: InventoryController.getAggregatedStockByLocation,
  },

  // 5. [FIX] Route Detail Item (POPUP) - INI YANG SEBELUMNYA HILANG
  // Mencocokkan panggilan dari OutletProductDetailModal
  {
    method: "GET",
    path: "/api/inventory/location/{locationId}/product/{productId}",
    handler: InventoryController.getItemDetailsByProduct,
  },
];
