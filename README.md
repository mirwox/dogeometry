# Low-poly Shiba Inu — first-pass game model

This package contains a static low-poly reconstruction based on the supplied four-view turnaround.

## Files

- `dist/shiba-lowpoly.glb` — self-contained glTF Binary, recommended for engines and viewers.
- `dist/shiba-lowpoly.gltf` + `dist/shiba-lowpoly.bin` — inspectable glTF JSON and external geometry buffer.
- `shiba-model.js` — authoritative JavaScript model structures: materials, named mesh parts, positions, flat normals, UVs, triangle indices, metadata, and bounds.
- `generate-assets.mjs` — dependency-free exporter that rebuilds all distribution files.
- `dist/model-stats.json` — mesh statistics.
- `dist/preview.png` — four-angle validation render with polygon edges visible.
- `dist/validation-report.json` — Khronos glTF Validator report (zero errors and zero warnings).

## JavaScript usage

```js
import { shibaModel } from "./shiba-model.js";

console.log(shibaModel.materials);
console.log(shibaModel.meshes[0].geometry.positions);
console.log(shibaModel.meshes[0].geometry.indices);
```

Each mesh part has this shape:

```js
{
  name: "Body",
  material: 0,            // index into shibaModel.materials
  tags: ["torso"],
  geometry: {
    positions: [x, y, z, ...],
    normals: [x, y, z, ...],
    uvs: [u, v, ...],
    indices: [a, b, c, ...]
  }
}
```

To create a Three.js mesh directly from the JavaScript structures:

```js
import * as THREE from "three";
import { shibaModel } from "./shiba-model.js";

const group = new THREE.Group();
const materials = shibaModel.materials.map(m => new THREE.MeshStandardMaterial({
  color: new THREE.Color(...m.baseColor.slice(0, 3)),
  metalness: m.metallic,
  roughness: m.roughness,
  flatShading: true
}));

for (const part of shibaModel.meshes) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(part.geometry.positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(part.geometry.normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(part.geometry.uvs, 2));
  geometry.setIndex(part.geometry.indices);
  const mesh = new THREE.Mesh(geometry, materials[part.material]);
  mesh.name = part.name;
  group.add(mesh);
}
```

Coordinates are right-handed, `+Y` is up, and `+Z` points toward the dog's face. Units are metres.

## Rebuild

Node.js 20 or newer is sufficient; there are no third-party dependencies.

```bash
npm run build
```

## Scope and limitations

- This is a static first-pass model with no armature or animations.
- It is a visual interpretation, because the generated turnaround is not a projection-consistent scan.
- Anatomical components overlap and remain separate intentionally, making the asset easier to revise before retopology and rigging.
- UV coordinates are primitive-local; no image texture is required because the coat colors use glTF materials.
