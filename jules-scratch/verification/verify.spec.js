const { _electron: electron } = require('playwright');
const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

test('measurement app launch test', async () => {
    test.setTimeout(60000);
    console.log('Launching Electron app...');

    const electronApp = await electron.launch({ args: ['.'] });

    // Capture console logs from the main process
    electronApp.on('stdout', (data) => {
        console.log(`STDOUT: ${data}`);
    });
    electronApp.on('stderr', (data) => {
        console.error(`STDERR: ${data}`);
    });

    console.log('Waiting for the first window...');
    const window = await electronApp.firstWindow();

    console.log('Waiting for DOM content to be loaded...');
    await window.waitForLoadState('domcontentloaded');
    console.log('DOM content loaded.');

    console.log('Taking screenshot...');
    const screenshotPath = 'jules-scratch/verification/verification.png';
    await window.screenshot({ path: screenshotPath });
    console.log(`Screenshot taken and saved to ${screenshotPath}`);

    // Check if the file was actually created
    if (fs.existsSync(screenshotPath)) {
        console.log('Screenshot file exists.');
    } else {
        console.error('Screenshot file was NOT created.');
    }

    console.log('Closing the app...');
    await electronApp.close();
    console.log('App closed.');
});
