import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shibaModel } from "./shiba-model.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, "dist");
fs.mkdirSync(outDir, { recursive: true });

function align4(n) { return (n + 3) & ~3; }
function minMax(values, width) {
  const min = Array(width).fill(Infinity), max = Array(width).fill(-Infinity);
  for (let i = 0; i < values.length; i += width) {
    for (let k = 0; k < width; k++) {
      min[k] = Math.min(min[k], values[i+k]); max[k] = Math.max(max[k], values[i+k]);
    }
  }
  return { min, max };
}

const gltf = {
  asset: { version: "2.0", generator: shibaModel.asset.generator, extras: shibaModel.asset },
  scene: 0,
  scenes: [{ name: "Low-poly Shiba Inu", nodes: [] }],
  nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [],
  extensionsUsed: ["KHR_materials_emissive_strength"]
};

for (const mat of shibaModel.materials) {
  const entry = {
    name: mat.name,
    pbrMetallicRoughness: {
      baseColorFactor: mat.baseColor,
      metallicFactor: mat.metallic,
      roughnessFactor: mat.roughness
    },
    doubleSided: false
  };
  if (mat.emissive) {
    entry.emissiveFactor = mat.emissive;
    entry.extensions = { KHR_materials_emissive_strength: { emissiveStrength: 1 } };
  }
  gltf.materials.push(entry);
}

const chunks = [];
let byteOffset = 0;
function addData(typedArray, target) {
  const padBefore = align4(byteOffset) - byteOffset;
  if (padBefore) { chunks.push(Buffer.alloc(padBefore)); byteOffset += padBefore; }
  const buf = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
  const view = gltf.bufferViews.length;
  gltf.bufferViews.push({ buffer: 0, byteOffset, byteLength: buf.length, target });
  chunks.push(buf); byteOffset += buf.length;
  return view;
}
function addAccessor(values, componentType, type, target, bounds = false) {
  const width = { SCALAR:1,VEC2:2,VEC3:3,VEC4:4 }[type];
  const ArrayType = componentType === 5126 ? Float32Array : componentType === 5125 ? Uint32Array : Uint16Array;
  const typed = new ArrayType(values);
  const bufferView = addData(typed, target);
  const accessor = { bufferView, byteOffset: 0, componentType, count: values.length / width, type };
  if (bounds) Object.assign(accessor, minMax(values, width));
  gltf.accessors.push(accessor);
  return gltf.accessors.length - 1;
}

for (const meshPart of shibaModel.meshes) {
  const g = meshPart.geometry;
  const pos = addAccessor(g.positions,5126,"VEC3",34962,true);
  const nor = addAccessor(g.normals,5126,"VEC3",34962,false);
  const uv = addAccessor(g.uvs,5126,"VEC2",34962,false);
  const use32 = Math.max(...g.indices) > 65535;
  const idx = addAccessor(g.indices,use32?5125:5123,"SCALAR",34963,false);
  const meshIndex = gltf.meshes.length;
  gltf.meshes.push({
    name: meshPart.name,
    primitives: [{ attributes: { POSITION:pos, NORMAL:nor, TEXCOORD_0:uv }, indices:idx, material:meshPart.material, mode:4 }],
    extras: { tags: meshPart.tags }
  });
  gltf.nodes.push({ name: meshPart.name, mesh: meshIndex });
  gltf.scenes[0].nodes.push(gltf.nodes.length - 1);
}

const bin = Buffer.concat(chunks);
gltf.buffers.push({ byteLength: bin.length, uri: "shiba-lowpoly.bin" });
fs.writeFileSync(path.join(outDir,"shiba-lowpoly.bin"),bin);
fs.writeFileSync(path.join(outDir,"shiba-lowpoly.gltf"),JSON.stringify(gltf,null,2));

// Self-contained GLB: remove external URI and pack JSON + BIN chunks.
const glbGltf = structuredClone(gltf);
delete glbGltf.buffers[0].uri;
let jsonBuffer = Buffer.from(JSON.stringify(glbGltf),"utf8");
jsonBuffer = Buffer.concat([jsonBuffer,Buffer.alloc(align4(jsonBuffer.length)-jsonBuffer.length,0x20)]);
const binPadded = Buffer.concat([bin,Buffer.alloc(align4(bin.length)-bin.length)]);
const totalLength = 12 + 8 + jsonBuffer.length + 8 + binPadded.length;
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67,0); header.writeUInt32LE(2,4); header.writeUInt32LE(totalLength,8);
const jsonHeader = Buffer.alloc(8);
jsonHeader.writeUInt32LE(jsonBuffer.length,0); jsonHeader.writeUInt32LE(0x4e4f534a,4);
const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(binPadded.length,0); binHeader.writeUInt32LE(0x004e4942,4);
fs.writeFileSync(path.join(outDir,"shiba-lowpoly.glb"),Buffer.concat([header,jsonHeader,jsonBuffer,binHeader,binPadded]));

const stats = {
  meshes: shibaModel.meshes.length,
  materials: shibaModel.materials.length,
  triangles: shibaModel.meshes.reduce((n,m)=>n+m.geometry.indices.length/3,0),
  vertices: shibaModel.meshes.reduce((n,m)=>n+m.geometry.positions.length/3,0),
  glbBytes: fs.statSync(path.join(outDir,"shiba-lowpoly.glb")).size,
  gltfBytes: fs.statSync(path.join(outDir,"shiba-lowpoly.gltf")).size,
  binBytes: bin.length
};
fs.writeFileSync(path.join(outDir,"model-stats.json"),JSON.stringify(stats,null,2));
console.log(JSON.stringify(stats,null,2));

