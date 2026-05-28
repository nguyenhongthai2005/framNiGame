const fs = require('fs');
const { PNG } = require('pngjs');

function rgb2ansi(r, g, b) {
    return `\x1b[38;2;${r};${g};${b}m`;
}
function bg2ansi(r, g, b) {
    return `\x1b[48;2;${r};${g};${b}m`;
}

function dump(path, tw, th) {
    console.log(`\n=== DUMPING ${path} ===`);
    if (!fs.existsSync(path)) return;
    const data = fs.readFileSync(path);
    const png = PNG.sync.read(data);
    const cols = png.width / tw;
    const rows = png.height / th;
    
    for (let r = 0; r < rows; r++) {
        let lines = ['', '', ''];
        for (let c = 0; c < cols; c++) {
            // Draw a 3x3 character block for each tile
            for (let y = 0; y < 3; y++) {
                let lineStr = "";
                for (let x = 0; x < 3; x++) {
                    // Sample pixel from the tile
                    const px = Math.floor(x * (tw / 3));
                    const py = Math.floor(y * (th / 3));
                    const idx = (png.width * (r * th + py) + (c * tw + px)) << 2;
                    const alpha = png.data[idx + 3];
                    if (alpha < 128) {
                        lineStr += "\x1b[0m   ";
                    } else {
                        const rr = png.data[idx];
                        const gg = png.data[idx+1];
                        const bb = png.data[idx+2];
                        const char = (x===1 && y===1) ? (r*cols+c).toString().padStart(2,'0') : "  ";
                        lineStr += bg2ansi(rr,gg,bb) + "\x1b[30m" + (char + " ").substring(0,3);
                    }
                }
                lines[y] += lineStr + "\x1b[0m|";
            }
        }
        console.log(lines[0]);
        console.log(lines[1]);
        console.log(lines[2]);
        console.log("-".repeat(cols * 10));
    }
}

dump('./public/Sprout Lands - Sprites - Basic pack/Tilesets/Grass.png', 16, 16);
dump('./public/Sprout Lands - Sprites - Basic pack/Tilesets/Tilled Dirt.png', 16, 16);
dump('./public/Sprout Lands - Sprites - Basic pack/Tilesets/Tilled_Dirt.png', 16, 16);
