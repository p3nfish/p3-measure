document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const dropArea = document.getElementById('drop-area');
    const canvas = document.getElementById('main-canvas');
    const filenameBar = document.getElementById('filename');
    const fileList = document.querySelector('.file-list');
    const toolReferenceLine = document.getElementById('tool-reference-line');
    const toolLine = document.getElementById('tool-line');
    const toolAngle = document.getElementById('tool-angle');

    // --- App State ---
    let activeTool = null; // 'reference-line', 'line', 'angle'
    let currentPoints = [];
    let referenceLine = null; // { p1: {x, y}, p2: {x, y}, length: number }
    let measurements = []; // Store all drawn lines and angles

    // --- Canvas Setup ---
    const ctx = canvas.getContext('2d');
    let overlayCanvas;
    let overlayCtx;

    function initializeOverlay() {
        if (!overlayCanvas) {
            const canvasContainer = document.querySelector('.canvas-bubble');
            overlayCanvas = document.createElement('canvas');
            overlayCanvas.id = 'overlay-canvas';
            overlayCanvas.style.position = 'absolute';
            overlayCanvas.style.top = '0';
            overlayCanvas.style.left = '0';
            overlayCanvas.style.pointerEvents = 'auto'; // Capture clicks on the overlay
            canvasContainer.appendChild(overlayCanvas);
            overlayCtx = overlayCanvas.getContext('2d');
            // Move the event listener to the overlay
            overlayCanvas.addEventListener('click', handleCanvasClick);
        }
        // Match overlay size to the main canvas
        overlayCanvas.width = canvas.width;
        overlayCanvas.height = canvas.height;
        overlayCanvas.style.top = canvas.offsetTop + 'px';
        overlayCanvas.style.left = canvas.offsetLeft + 'px';
    }

    // --- Tool Selection ---
    function setActiveTool(tool) {
        activeTool = tool;
        console.log("Active tool:", activeTool);
        // Add visual feedback for active tool
        document.querySelectorAll('.tool-button').forEach(btn => btn.classList.remove('active'));
        if (tool) {
            document.getElementById(`tool-${tool}`).classList.add('active');
        }
    }

    toolReferenceLine.addEventListener('click', () => setActiveTool('reference-line'));
    toolLine.addEventListener('click', () => setActiveTool('line'));
    toolAngle.addEventListener('click', () => setActiveTool('angle'));


    // --- Drawing Logic ---
    function handleCanvasClick(event) {
        if (!activeTool || !canvas.imageMetrics) return;

        const rect = overlayCanvas.getBoundingClientRect();
        const rawX = event.clientX - rect.left;
        const rawY = event.clientY - rect.top;

        // Translate click coordinates to be relative to the scaled image
        const { offsetX, offsetY, scale } = canvas.imageMetrics;
        const imageX = (rawX - offsetX) / scale;
        const imageY = (rawY - offsetY) / scale;

        // Store the translated coordinates
        currentPoints.push({ x: imageX, y: imageY });

        handleDrawing();
    }

    function handleDrawing() {
        if (activeTool === 'reference-line' && currentPoints.length === 2) {
            const realLength = prompt("Enter the real length of the reference line:");
            if (realLength && !isNaN(realLength)) {
                referenceLine = { p1: currentPoints[0], p2: currentPoints[1], length: parseFloat(realLength) };
                measurements.push({ type: 'reference-line', points: [...currentPoints], length: referenceLine.length });
                currentPoints = [];
                setActiveTool(null); // Deselect tool after use
                redrawMeasurements();
            } else {
                alert("Invalid length. Please enter a number.");
                currentPoints = []; // Reset
            }
        } else if (activeTool === 'line' && currentPoints.length === 2) {
            measurements.push({ type: 'line', points: [...currentPoints] });
            currentPoints = [];
            redrawMeasurements();
        } else if (activeTool === 'angle' && currentPoints.length === 3) {
            measurements.push({ type: 'angle', points: [...currentPoints] });
            currentPoints = [];
            redrawMeasurements();
        }
    }

    function redrawMeasurements() {
        if (!canvas.imageMetrics) return;
        overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

        measurements.forEach(m => {
            // Translate image-space points to canvas-space before drawing
            const canvasPoints = m.points.map(p => toCanvasSpace(p));

            if (m.type === 'reference-line') {
                drawLine(canvasPoints[0], canvasPoints[1], 'blue', 3);
                drawText(m.length.toString(), canvasPoints[0], canvasPoints[1]);
            } else if (m.type === 'line') {
                // Note: Length calculation is done in image space for accuracy
                const pixelLength = Math.sqrt(Math.pow(m.points[1].x - m.points[0].x, 2) + Math.pow(m.points[1].y - m.points[0].y, 2));
                let displayLength = 'N/A';
                if (referenceLine) {
                    const referencePixelLength = Math.sqrt(Math.pow(referenceLine.p2.x - referenceLine.p1.x, 2) + Math.pow(referenceLine.p2.y - referenceLine.p1.y, 2));
                    const scale = referenceLine.length / referencePixelLength;
                    displayLength = (pixelLength * scale).toFixed(1);
                }
                drawLine(canvasPoints[0], canvasPoints[1], 'red', 2);
                drawText(displayLength, canvasPoints[0], canvasPoints[1]);
            } else if (m.type === 'angle') {
                drawAngle(canvasPoints[0], canvasPoints[1], canvasPoints[2], 'green');
            }
        });
    }

    // --- Coordinate Space Conversion ---
    function toCanvasSpace(imagePoint) {
        const { offsetX, offsetY, scale } = canvas.imageMetrics;
        return {
            x: imagePoint.x * scale + offsetX,
            y: imagePoint.y * scale + offsetY
        };
    }

    // --- Drawing Helpers (now operate in canvas space) ---
    function drawLine(p1, p2, color, width) {
        overlayCtx.beginPath();
        overlayCtx.moveTo(p1.x, p1.y);
        overlayCtx.lineTo(p2.x, p2.y);
        overlayCtx.strokeStyle = color;
        overlayCtx.lineWidth = width;
        overlayCtx.stroke();
    }

    function drawText(text, p1, p2) {
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        overlayCtx.fillStyle = 'black';
        overlayCtx.font = '14px Arial';
        overlayCtx.save();
        overlayCtx.translate(midX, midY);
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        overlayCtx.rotate(angle);
        overlayCtx.textAlign = 'center';
        overlayCtx.fillText(text, 0, -5);
        overlayCtx.restore();
    }

    function drawAngle(p1, p2, p3, color) {
        drawLine(p2, p1, color, 2);
        drawLine(p2, p3, color, 2);

        const angle1 = Math.atan2(p1.y - p2.y, p1.x - p2.x);
        const angle2 = Math.atan2(p3.y - p2.y, p3.x - p2.x);
        let angle = (angle2 - angle1) * 180 / Math.PI;
        if (angle < 0) angle += 360;

        overlayCtx.beginPath();
        overlayCtx.arc(p2.x, p2.y, 25, angle1, angle2);
        overlayCtx.strokeStyle = color;
        overlayCtx.stroke();

        const textAngle = angle1 + (angle2 - angle1) / 2;
        const textX = p2.x + 35 * Math.cos(textAngle);
        const textY = p2.y + 35 * Math.sin(textAngle);

        overlayCtx.fillStyle = 'black';
        overlayCtx.font = '14px Arial';
        overlayCtx.fillText(`${angle.toFixed(1)}°`, textX, textY);
    }

    // --- Drag and Drop Logic (existing code) ---
    dropArea.addEventListener('dragover', (event) => {
        event.preventDefault();
        event.stopPropagation();
        dropArea.style.borderColor = '#333';
    });

    dropArea.addEventListener('dragleave', (event) => {
        event.preventDefault();
        event.stopPropagation();
        dropArea.style.borderColor = '#ccc';
    });

    dropArea.addEventListener('drop', (event) => {
        event.preventDefault();
        event.stopPropagation();
        dropArea.style.borderColor = '#ccc';

        const files = event.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                window.electronAPI.send('image-dropped', file.path);
            } else {
                alert('Please drop a valid image file (jpeg, png, etc.).');
            }
        }
    });

    window.electronAPI.on('image-cached', ({ cachedPath, fileName }) => {
        const img = new Image();
        img.onload = () => {
            // Measure the available space using the dropArea element
            const container = dropArea;
            const maxWidth = container.clientWidth;
            const maxHeight = container.clientHeight;

            // Set the canvas's drawing buffer size to fill the available space
            canvas.width = maxWidth;
            canvas.height = maxHeight;

            // Calculate the scale required to fit the image within the canvas
            const scale = Math.min(maxWidth / img.width, maxHeight / img.height);
            const scaledWidth = img.width * scale;
            const scaledHeight = img.height * scale;

            // Calculate offsets to center the image within the canvas
            const offsetX = (maxWidth - scaledWidth) / 2;
            const offsetY = (maxHeight - scaledHeight) / 2;

            // Store these metrics on the canvas element for later use by drawing tools
            canvas.imageMetrics = { offsetX, offsetY, scale, scaledWidth, scaledHeight };

            // Draw the image, scaled and centered
            ctx.drawImage(img, offsetX, offsetY, scaledWidth, scaledHeight);

            // Hide the drop area and display the canvas
            dropArea.style.display = 'none';
            canvas.style.display = 'block';

            initializeOverlay();
        };
        img.src = 'file://' + cachedPath + '?' + new Date().getTime();

        filenameBar.textContent = fileName;

        // Add the new file to the sidebar list
        const listItem = document.createElement('li');
        listItem.textContent = fileName;
        fileList.appendChild(listItem);
    });
});
