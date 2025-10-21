from playwright.sync_api import sync_playwright
import os

def run(playwright):
    electron_app = playwright.electron.launch(executable_path='./node_modules/.bin/electron', args=['.'])
    page = electron_app.first_window()

    # Create a dummy image file to drop
    dummy_image_path = 'jules-scratch/verification/dummy.png'
    with open(dummy_image_path, 'wb') as f:
        f.write(os.urandom(1024)) # a dummy 1KB file

    # Drag and drop the file
    page.evaluate(
        """(filePath) => {
            const dataTransfer = new DataTransfer();
            const file = new File([''], filePath, { type: 'image/png' });
            dataTransfer.items.add(file);
            const dropEvent = new DragEvent('drop', { dataTransfer });
            document.getElementById('drop-area').dispatchEvent(dropEvent);
        }""",
        dummy_image_path
    )
    page.wait_for_timeout(1000) # Wait for image to load

    # Click the reference line tool
    page.click('#tool-reference-line')

    # Simulate clicks to draw the line
    page.evaluate(
        """() => {
            const canvas = document.getElementById('main-canvas');
            canvas.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: 100 }));
            canvas.dispatchEvent(new MouseEvent('click', { clientX: 200, clientY: 100 }));
        }"""
    )

    # Handle the prompt
    page.once('dialog', lambda dialog: dialog.accept('100'))

    page.wait_for_timeout(500)

    # Click the line tool
    page.click('#tool-line')

    # Simulate clicks to draw the line
    page.evaluate(
        """() => {
            const canvas = document.getElementById('main-canvas');
            canvas.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: 150 }));
            canvas.dispatchEvent(new MouseEvent('click', { clientX: 200, clientY: 150 }));
        }"""
    )
    page.wait_for_timeout(500)

    page.screenshot(path='jules-scratch/verification/verification.png')
    electron_app.close()

with sync_playwright() as playwright:
    run(playwright)
