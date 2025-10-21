const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        }
    });

    win.loadFile('index.html');
    // win.webContents.openDevTools(); // Uncomment for debugging
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

ipcMain.on('image-dropped', (event, filePath) => {
    const documentsPath = app.getPath('documents');
    const appDir = path.join(documentsPath, 'MeasureApp');
    const fileName = path.basename(filePath);
    const projectName = path.parse(fileName).name;
    const projectDir = path.join(appDir, projectName);

    // Ensure the project directory exists
    if (!fs.existsSync(projectDir)) {
        fs.mkdirSync(projectDir, { recursive: true });
    }

    const cachedPath = path.join(projectDir, fileName);

    // Cache the image by copying it
    fs.copyFileSync(filePath, cachedPath);

    // Send the path to the cached image back to the renderer
    event.sender.send('image-cached', { cachedPath, fileName });
});
