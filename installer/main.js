const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

const gotLock = app.requestSingleInstanceLock();

if (!gotLock) {
  app.quit();
} else {
  let win = null;
  let installInProgress = false;

  function createWindow() {
    if (win && !win.isDestroyed()) {
      win.focus();
      return;
    }

    win = new BrowserWindow({
      width: 850,
      height: 620,
      minWidth: 650,
      minHeight: 520,
      autoHideMenuBar: true,
      resizable: true,
      backgroundColor: "#0b1220",
      title: "SZOPERO • Instalator",
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        contextIsolation: true,
        nodeIntegration: false
      }
    });

    win.loadFile(path.join(__dirname, "index.html"));
    win.on("closed", () => { win = null; });
  }

  app.whenReady().then(createWindow);

  app.on("second-instance", () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  ipcMain.handle("choose-folder", async () => {
    const result = await dialog.showOpenDialog(win, {
      title: "Wybierz folder instalacji",
      properties: ["openDirectory", "createDirectory"]
    });

    return result.canceled ? null : result.filePaths[0];
  });

  ipcMain.handle("install", async (_event, folder) => {
    if (installInProgress) {
      return {
        success: false,
        error: "Instalacja jest już uruchomiona."
      };
    }

    if (typeof folder !== "string" || !folder.trim()) {
      return {
        success: false,
        error: "Nieprawidłowy folder instalacji."
      };
    }

    const msi = app.isPackaged
      ? path.join(process.resourcesPath, "Szopero-3.1.0.msi")
      : path.resolve(__dirname, "../release/Szopero-3.1.0.msi");

    if (!fs.existsSync(msi)) {
      return {
        success: false,
        error: "Nie znaleziono pliku MSI 3.1.0."
      };
    }

    installInProgress = true;

    return new Promise((resolve) => {
      let finished = false;

      const finish = (result) => {
        if (finished) return;
        finished = true;
        installInProgress = false;
        resolve(result);
      };

      let child;

      try {
        child = spawn("msiexec.exe", [
          "/i",
          msi,
          "/qb",
          "/norestart"
        ], {
          windowsHide: true,
          stdio: "ignore"
        });
      } catch (error) {
        finish({ success: false, error: error.message });
        return;
      }

      child.once("error", (error) => {
        finish({ success: false, error: error.message });
      });

      child.once("close", (code) => {
        if (code === 0 || code === 3010) {
          if (win && !win.isDestroyed()) {
            win.webContents.send("install-finished");
          }
          finish({ success: true, restartRequired: code === 3010 });
        } else if (code === 1602) {
          finish({
            success: false,
            error: "Instalacja została anulowana."
          });
        } else {
          finish({
            success: false,
            error: "Windows Installer zakończył pracę. Kod: " + code
          });
        }
      });
    });
  });

  ipcMain.on("close-installer", () => {
    if (!installInProgress) app.quit();
  });
}
