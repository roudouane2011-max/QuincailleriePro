/**
 * =========================================================================
 * LAN Server IPC Gateway
 * =========================================================================
 */
import { ipcMain } from 'electron';
import {
  getLanServerStatus,
  startLanServer,
  stopLanServer,
  createQrLoginSession,
  checkQrLoginSession,
} from '../lan/lan-server';

export function registerLanIpc(): void {
  ipcMain.handle('lan:get-status', async () => {
    return getLanServerStatus();
  });

  ipcMain.handle('lan:start-server', async () => {
    const success = await startLanServer(8080, '0.0.0.0');
    return { success, status: getLanServerStatus() };
  });

  ipcMain.handle('lan:stop-server', async () => {
    await stopLanServer();
    return { success: true, status: getLanServerStatus() };
  });

  ipcMain.handle('lan:create-qr-session', async (_event, mode?: 'TUNNEL' | 'LAN') => {
    return createQrLoginSession(mode || 'TUNNEL');
  });

  ipcMain.handle('lan:check-qr-status', async (_event, token: string) => {
    return checkQrLoginSession(token);
  });
}
