/**
 * =========================================================================
 * Licensing IPC Handlers
 * =========================================================================
 * Phase 5 step 2: registering the license IPC also starts the JWT lease
 * renewal scheduler (startup renewal + 24h timer) in the main process.
 */
import { ipcMain } from 'electron';
import {
  getLicenseStatus,
  verifyActivationCode,
  activateLicenseRemoteOrOffline,
  renewLicenseNow,
  startLicenseRenewalScheduler
} from '../licensing/license-service';
import { getInstallationId, getHardwareGuid } from '../licensing/hardware-id';

export function registerLicenseIpc(): void {
  startLicenseRenewalScheduler();

  ipcMain.handle('license:status', async () => {
    return getLicenseStatus();
  });
  ipcMain.handle('license:get-status', async () => {
    return getLicenseStatus();
  });

  ipcMain.handle('license:activate', async (_event, { code, username }) => {
    return activateLicenseRemoteOrOffline(code, username);
  });

  ipcMain.handle('license:renew', async () => {
    return renewLicenseNow();
  });

  ipcMain.handle('license:device-ids', async () => {
    return {
      installationId: getInstallationId(),
      hardwareGuid: getHardwareGuid()
    };
  });
  ipcMain.handle('license:get-device-ids', async () => {
    return {
      installationId: getInstallationId(),
      hardwareGuid: getHardwareGuid()
    };
  });
}
