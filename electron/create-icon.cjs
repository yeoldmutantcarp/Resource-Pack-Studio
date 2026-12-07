'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Draw Voxel Studio's modular pixel-grid mark and package it as a Windows ICO.
// This uses Node built-ins only and runs before Electron Builder.
const MASTER = 768;
const rgba = new Uint8Array(MASTER * MASTER * 4);
const at = (x, y) => (y * MASTER + x) * 4;
function put(x, y, color) {
  if (x < 0 || y < 0 || x >= MASTER || y >= MASTER) return;
  const i = at(x, y);
  rgba[i] = color[0]; rgba[i + 1] = color[1]; rgba[i + 2] = color[2]; rgba[i + 3] = color[3];
}
function roundedRect(x, y, w, h, radius, color) {
  x *= 3; y *= 3; w *= 3; h *= 3; radius *= 3;
  const x2 = x + w - 1, y2 = y + h - 1;
  for (let py = Math.max(0, y); py <= Math.min(MASTER - 1, y2); py++) {
    for (let px = Math.max(0, x); px <= Math.min(MASTER - 1, x2); px++) {
      const cx = Math.max(x + radius, Math.min(x2 - radius, px));
      const cy = Math.max(y + radius, Math.min(y2 - radius, py));
      const dx = px - cx, dy = py - cy;
      if (dx * dx + dy * dy <= radius * radius) put(px, py, color);
    }
  }
}
roundedRect(5, 5, 246, 246, 58, [73, 147, 166, 255]);
roundedRect(9, 9, 238, 238, 54, [12, 24, 39, 255]);
const colors = [
  [104,214,117,255],[128,226,108,255],[65,207,181,255],
  [83,187,99,255],[135,210,99,255],[57,174,175,255],
  [48,138,83,255],[91,173,88,255],[42,130,145,255]
];
const cell = 49, gap = 9, x0 = 46, y0 = 49;
for (let i = 0; i < 9; i++) {
  const row = Math.floor(i / 3), col = i % 3;
  const x = x0 + col * (cell + gap) + row * 2;
  const y = y0 + row * (cell + gap) - col * 2;
  roundedRect(x + 2, y + 3, cell, cell, 9, [0, 0, 0, 115]);
  roundedRect(x, y, cell, cell, 9, [207, 255, 218, 230]);
  roundedRect(x + 2, y + 2, cell - 4, cell - 4, 7, colors[i]);
  roundedRect(x + 7, y + 6, cell - 14, 6, 3, [238, 255, 238, 95]);
}
roundedRect(27, 154, 10, 10, 3, [71, 226, 206, 255]);
roundedRect(218, 35, 10, 10, 3, [101, 226, 236, 255]);
roundedRect(218, 210, 10, 10, 3, [162, 235, 105, 255]);

function downsample(size) {
  const factor = MASTER / size;
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let a = 0, r = 0, g = 0, b = 0;
    for (let yy = 0; yy < factor; yy++) for (let xx = 0; xx < factor; xx++) {
      const i = at(x * factor + xx, y * factor + yy), alpha = rgba[i + 3] / 255;
      a += rgba[i + 3]; r += rgba[i] * alpha; g += rgba[i + 1] * alpha; b += rgba[i + 2] * alpha;
    }
    const n = factor * factor, j = (y * size + x) * 4;
    out[j + 3] = Math.round(a / n);
    if (a) { out[j] = Math.round(r / (a / 255)); out[j + 1] = Math.round(g / (a / 255)); out[j + 2] = Math.round(b / (a / 255)); }
  }
  return out;
}
function makeDib(size, pixels) {
  const xorBytes = size * size * 4, maskStride = Math.ceil(size / 32) * 4, maskBytes = maskStride * size;
  const dib = Buffer.alloc(40 + xorBytes + maskBytes);
  dib.writeUInt32LE(40, 0); dib.writeInt32LE(size, 4); dib.writeInt32LE(size * 2, 8);
  dib.writeUInt16LE(1, 12); dib.writeUInt16LE(32, 14); dib.writeUInt32LE(0, 16);
  dib.writeUInt32LE(xorBytes + maskBytes, 20);
  let offset = 40;
  for (let y = size - 1; y >= 0; y--) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    dib[offset++] = pixels[i + 2]; dib[offset++] = pixels[i + 1];
    dib[offset++] = pixels[i]; dib[offset++] = pixels[i + 3];
  }
  const maskOffset = 40 + xorBytes;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (pixels[(y * size + x) * 4 + 3] < 128)
      dib[maskOffset + (size - 1 - y) * maskStride + Math.floor(x / 8)] |= 0x80 >> (x % 8);
  }
  return dib;
}
const sizes = [256, 128, 64, 48, 32, 16], images = sizes.map(size => makeDib(size, downsample(size)));
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let imageOffset = header.length;
for (let i = 0; i < sizes.length; i++) {
  const entry = 6 + i * 16, size = sizes[i], image = images[i];
  header[entry] = size; header[entry + 1] = size;
  header[entry + 2] = 0; header[entry + 3] = 0;
  header.writeUInt16LE(1, entry + 4); header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(image.length, entry + 8); header.writeUInt32LE(imageOffset, entry + 12);
  imageOffset += image.length;
}
const output = path.join(__dirname, 'icon.ico');
fs.writeFileSync(output, Buffer.concat([header, ...images]));
console.log('Generated Voxel Studio icon:', output, fs.statSync(output).size, 'bytes');
