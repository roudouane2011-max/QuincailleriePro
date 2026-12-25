/**
 * =========================================================================
 * Auth IPC Handlers
 * =========================================================================
 */
import { ipcMain } from 'electron';
import { authenticate, getCurrentUser, logout, changePassword } from '../auth/auth-service';

export function registerAuthIpc(): void {
  ipcMain.handle('auth:login', async (_event, creds: any) => {
    const password = creds.password || creds.passwordPlain || '';
    return authenticate(creds.username, password);
  });

  ipcMain.handle('auth:change-password', async (_event, data: { userId: number; currentPass: string; newPass: string }) => {
    return changePassword(data.userId, data.currentPass, data.newPass);
  });

  ipcMain.handle('auth:get-current-user', async () => {
    return getCurrentUser();
  });

  ipcMain.handle('auth:logout', async () => {
    logout();
    return { success: true };
  });
}
