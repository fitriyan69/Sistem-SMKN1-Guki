const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    icon: path.join(__dirname, "icon.ico"),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  win.loadFile("login.html");

  ipcMain.handle("buat-preview-pdf", async (event, isLandscape) => {
    const pdfBuffer = await win.webContents.printToPDF({
      printBackground: true,
      pageSize: "A4",
      landscape: isLandscape
    });
    return pdfBuffer.toString("base64");
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
