/**
 * =========================================================================
 * QuincailleriePro — Expenses IPC Handlers
 * =========================================================================
 */
import { ipcMain } from 'electron';
import {
  getExpenseCategories,
  getExpenses,
  recordExpense,
  getExpenseKpis,
  RecordExpenseInput,
} from '../expenses/expenses-service';

export function registerExpensesIpc(): void {
  ipcMain.handle('expenses:get-categories', async () => {
    return getExpenseCategories();
  });

  ipcMain.handle('expenses:get-list', async (_event, filter) => {
    return getExpenses(filter);
  });

  ipcMain.handle('expenses:record', async (_event, input: RecordExpenseInput) => {
    return recordExpense(input);
  });

  ipcMain.handle('expenses:get-kpis', async () => {
    return getExpenseKpis();
  });
}
