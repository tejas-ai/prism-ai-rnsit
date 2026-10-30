import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

// Preserve the licensed original, all geometry and PBR channels. Downsample
// embedded textures for a model displayed at only a few hundred pixels.
const source = await readFile('public/models/small_plastic_torch.glb');
const jsonSize = source.readUInt32LE(12);
const model = JSON.parse(source.subarray(20, 20 + jsonSize).toString());
const binary = source.subarray(28 + jsonSize);
const chunks = [];
let offset = 0;
for (const [index, view] of model.bufferViews.entries()) {
  let bytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  const image = model.images.find(image => image.bufferView === index);
  if (image) {
    const resize = sharp(bytes).resize(512, 512, { fit: 'inside', withoutEnlargement: true });
    bytes = await (image.mimeType === 'image/jpeg'
      ? resize.jpeg({ quality: 85, chromaSubsampling: '4:4:4' })
      : resize.png({ compressionLevel: 9 })).toBuffer();
  }
  view.byteOffset = offset;
  view.byteLength = bytes.length;
  chunks.push(bytes);
  offset += bytes.length;
  const padding = (4 - offset % 4) % 4;
  chunks.push(Buffer.alloc(padding));
  offset += padding;
}
model.buffers[0].byteLength = offset;
const rawJson = Buffer.from(JSON.stringify(model));
const json = Buffer.concat([rawJson, Buffer.alloc((4 - rawJson.length % 4) % 4, 32)]);
const bin = Buffer.concat(chunks);
const header = Buffer.alloc(20);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(28 + json.length + bin.length, 8);
header.writeUInt32LE(json.length, 12);
header.writeUInt32LE(0x4e4f534a, 16);
const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(bin.length, 0);
binHeader.writeUInt32LE(0x004e4942, 4);
const output = Buffer.concat([header, json, binHeader, bin]);
await writeFile('public/models/small_plastic_torch-compact.glb', output);
console.log(`Torch: ${source.length} → ${output.length} bytes; geometry unchanged.`);
