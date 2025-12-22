import { TransactionController } from "../controllers/TransactionController.js";

export const transactionRoutes = [
  {
    method: "GET",
    path: "/api/transactions",
    handler: TransactionController.getTransactions,
  },
  {
    method: "POST",
    path: "/api/transactions",
    handler: TransactionController.createTransaction,
  },
];
