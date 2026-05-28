const fs = require('fs');
const { PNG } = require('pngjs');

function analyze(path, tw, th) {
    console.log(`\n=== Analyzing ${path} ===`);
    if (!fs.existsSync(path)) {
        console.log('File not found');
        return;
    }
    const data = fs.readFileSync(path);
    const png = PNG.sync.read(data);
    const cols = png.width / tw;
    const rows = png.height / th;
    
    for (let r = 0; r < rows; r++) {
        let rowStr = `Row ${r.toString().padStart(2, '0')}: `;
        for (let c = 0; c < cols; c++) {
            // Check average brightness or color of the tile
            let rTotal = 0, gTotal = 0, bTotal = 0, aTotal = 0;
            let pixels = 0;
            for (let y = 0; y < th; y++) {
                for (let x = 0; x < tw; x++) {
                    const idx = (png.width * (r * th + y) + (c * tw + x)) << 2;
                    const a = png.data[idx + 3];
                    if (a > 128) {
                        rTotal += png.data[idx];
                        gTotal += png.data[idx + 1];
                        bTotal += png.data[idx + 2];
                        pixels++;
                    }
                }
            }
            if (pixels === 0) {
                rowStr += '[....] ';
            } else {
                const ravg = Math.round(rTotal / pixels).toString(16).padStart(2, '0');
                const gavg = Math.round(gTotal / pixels).toString(16).padStart(2, '0');
                const bavg = Math.round(bTotal / pixels).toString(16).padStart(2, '0');
                const idx = r * cols + c;
                rowStr += `[${idx.toString().padStart(2,'0')}:${ravg}${gavg}${bavg}] `;
            }
        }
        console.log(rowStr);
    }
}

analyze('./public/Sprout Lands - Sprites - Basic pack/Tilesets/Grass.png', 16, 16);
analyze('./public/Sprout Lands - Sprites - Basic pack/Tilesets/Tilled Dirt.png', 16, 16);
