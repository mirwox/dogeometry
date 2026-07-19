/**
 * Low-poly Shiba Inu model data.
 *
 * Coordinate system: right-handed, +Y up, +Z toward the dog's face.
 * Units: metres. The dog is approximately 1.72 m from floor to ear tip.
 *
 * Every mesh contains render-ready JavaScript arrays:
 *   positions: number[] (xyz triples)
 *   normals:   number[] (xyz triples, flat shaded)
 *   uvs:       number[] (uv pairs)
 *   indices:   number[] (triangle indices)
 */

const TAU = Math.PI * 2;

export const materials = [
  { name: "Shiba orange", baseColor: [0.91, 0.43, 0.08, 1], metallic: 0, roughness: 0.88 },
  { name: "Cream markings", baseColor: [0.92, 0.82, 0.62, 1], metallic: 0, roughness: 0.9 },
  { name: "Nose and mouth", baseColor: [0.055, 0.042, 0.035, 1], metallic: 0, roughness: 0.62 },
  { name: "Eyes", baseColor: [0.075, 0.045, 0.025, 1], metallic: 0, roughness: 0.35 },
  { name: "Eye highlights", baseColor: [1, 0.97, 0.9, 1], metallic: 0, roughness: 0.25, emissive: [0.08, 0.08, 0.07] },
  { name: "Inner ears", baseColor: [0.49, 0.22, 0.13, 1], metallic: 0, roughness: 0.92 },
  { name: "Tongue", baseColor: [0.72, 0.24, 0.25, 1], metallic: 0, roughness: 0.76 },
  { name: "Claws", baseColor: [0.18, 0.12, 0.075, 1], metallic: 0, roughness: 0.8 }
];

function vsub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vcross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function vnorm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function flatGeometry(vertices, faces, sourceUvs = null) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const a = vertices[face[0]], b = vertices[face[1]], c = vertices[face[2]];
    const n = vnorm(vcross(vsub(b, a), vsub(c, a)));
    const base = positions.length / 3;
    for (let k = 0; k < 3; k++) {
      const vi = face[k];
      positions.push(...vertices[vi]);
      normals.push(...n);
      if (sourceUvs) uvs.push(...sourceUvs[vi]);
      else uvs.push(k === 0 ? 0 : 1, k === 2 ? 1 : 0);
      indices.push(base + k);
    }
  }
  return { positions, normals, uvs, indices };
}

function ellipsoid(center, radius, segments = 12, rings = 7, rotateY = 0) {
  const vertices = [], uvs = [], faces = [];
  const cy = Math.cos(rotateY), sy = Math.sin(rotateY);
  for (let r = 0; r <= rings; r++) {
    const phi = Math.PI * r / rings;
    const sp = Math.sin(phi), cp = Math.cos(phi);
    for (let s = 0; s <= segments; s++) {
      const theta = TAU * s / segments;
      const lx = radius[0] * sp * Math.cos(theta);
      const ly = radius[1] * cp;
      const lz = radius[2] * sp * Math.sin(theta);
      const x = lx * cy + lz * sy;
      const z = -lx * sy + lz * cy;
      vertices.push([center[0] + x, center[1] + ly, center[2] + z]);
      uvs.push([s / segments, 1 - r / rings]);
    }
  }
  const row = segments + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * row + s, b = a + row, c = b + 1, d = a + 1;
      if (r !== 0) faces.push([a, b, d]);
      if (r !== rings - 1) faces.push([d, b, c]);
    }
  }
  return flatGeometry(vertices, faces, uvs);
}

function ear(center, width, height, depth, mirror = false) {
  const xBias = mirror ? -0.08 : 0.08;
  const v = [
    [-width / 2, 0, depth / 2], [width / 2, 0, depth / 2],
    [-width / 2, 0, -depth / 2], [width / 2, 0, -depth / 2],
    [xBias, height, depth * 0.16], [xBias, height, -depth * 0.16]
  ].map(p => [p[0] + center[0], p[1] + center[1], p[2] + center[2]]);
  const f = [[0,1,4],[1,3,4],[3,5,4],[3,2,5],[2,0,5],[0,4,5],[0,2,1],[1,2,3]];
  return flatGeometry(v, f);
}

function taperedLimb(top, bottom, topRadius, bottomRadius, sides = 7) {
  const vertices = [], uvs = [], faces = [];
  const axis = vsub(bottom, top);
  const dir = vnorm(axis);
  let helper = Math.abs(dir[1]) < 0.9 ? [0,1,0] : [1,0,0];
  const right = vnorm(vcross(dir, helper));
  const forward = vnorm(vcross(right, dir));
  for (let ring = 0; ring < 2; ring++) {
    const c = ring ? bottom : top;
    const rad = ring ? bottomRadius : topRadius;
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides;
      vertices.push([
        c[0] + rad * (right[0] * Math.cos(a) + forward[0] * Math.sin(a)),
        c[1] + rad * (right[1] * Math.cos(a) + forward[1] * Math.sin(a)),
        c[2] + rad * (right[2] * Math.cos(a) + forward[2] * Math.sin(a))
      ]);
      uvs.push([i / sides, ring]);
    }
  }
  const topCenter = vertices.length; vertices.push(top); uvs.push([0.5,0.5]);
  const bottomCenter = vertices.length; vertices.push(bottom); uvs.push([0.5,0.5]);
  for (let i = 0; i < sides; i++) {
    const n = (i + 1) % sides;
    faces.push([i, sides + i, n], [n, sides + i, sides + n]);
    faces.push([topCenter, n, i], [bottomCenter, sides + i, sides + n]);
  }
  return flatGeometry(vertices, faces, uvs);
}

function tailTube(t0, t1, segments, sides, materialRadiusScale = 1) {
  const vertices = [], uvs = [], faces = [];
  function center(t) {
    const theta = -Math.PI / 2 + Math.PI * 1.93 * t;
    const loop = 0.245;
    return [0.055 * Math.sin(theta * 0.55), 0.99 + loop * Math.sin(theta), -0.55 + loop * Math.cos(theta)];
  }
  for (let j = 0; j <= segments; j++) {
    const t = t0 + (t1 - t0) * j / segments;
    const c = center(t);
    const before = center(Math.max(0, t - 0.002));
    const after = center(Math.min(1, t + 0.002));
    const tangent = vnorm(vsub(after, before));
    const right = vnorm(vcross(tangent, [1,0,0]));
    const up = vnorm(vcross(right, tangent));
    const radius = materialRadiusScale * (0.105 - 0.035 * t);
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides;
      vertices.push([
        c[0] + radius * (right[0] * Math.cos(a) + up[0] * Math.sin(a)),
        c[1] + radius * (right[1] * Math.cos(a) + up[1] * Math.sin(a)),
        c[2] + radius * (right[2] * Math.cos(a) + up[2] * Math.sin(a))
      ]);
      uvs.push([i / sides, t]);
    }
  }
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < sides; i++) {
      const n = (i + 1) % sides, a = j * sides + i, b = (j + 1) * sides + i;
      faces.push([a,b,j*sides+n], [j*sides+n,b,(j+1)*sides+n]);
    }
  }
  return flatGeometry(vertices, faces, uvs);
}

function part(name, material, geometry, tags = []) { return { name, material, geometry, tags }; }

const parts = [];
const addEllipsoid = (name, material, c, r, s = 12, q = 7, rot = 0, tags = []) =>
  parts.push(part(name, material, ellipsoid(c, r, s, q, rot), tags));

// Core silhouette.
addEllipsoid("Body", 0, [0,0.76,-0.09], [0.33,0.38,0.61], 14,8,0,["torso"]);
addEllipsoid("Shoulders", 0, [0,0.83,0.31], [0.35,0.38,0.34], 12,7,0,["torso"]);
addEllipsoid("Rump", 0, [0,0.77,-0.43], [0.34,0.37,0.34], 12,7,0,["torso"]);
addEllipsoid("Neck", 0, [0,1.03,0.34], [0.29,0.38,0.28], 12,7,0,["neck"]);
addEllipsoid("Head", 0, [0,1.31,0.57], [0.31,0.34,0.29], 14,8,0,["head"]);

// Cream markings.
addEllipsoid("Chest marking", 1, [0,0.82,0.565], [0.245,0.31,0.07], 12,7,0,["marking"]);
addEllipsoid("Belly marking", 1, [0,0.49,-0.08], [0.27,0.105,0.43], 12,5,0,["marking"]);
addEllipsoid("Left cheek", 1, [-0.145,1.25,0.765], [0.175,0.18,0.15], 10,6,0,["face","marking"]);
addEllipsoid("Right cheek", 1, [0.145,1.25,0.765], [0.175,0.18,0.15], 10,6,0,["face","marking"]);
addEllipsoid("Muzzle", 1, [0,1.18,0.835], [0.22,0.145,0.235], 12,7,0,["face"]);
addEllipsoid("Left eyebrow", 1, [-0.13,1.47,0.795], [0.072,0.042,0.025], 8,4,-0.12,["face","marking"]);
addEllipsoid("Right eyebrow", 1, [0.13,1.47,0.795], [0.072,0.042,0.025], 8,4,0.12,["face","marking"]);

// Ears and inner ears.
parts.push(part("Left ear",0,ear([-0.19,1.48,0.53],0.25,0.31,0.17,true),["ear"]));
parts.push(part("Right ear",0,ear([0.19,1.48,0.53],0.25,0.31,0.17,false),["ear"]));
parts.push(part("Left inner ear",5,ear([-0.19,1.505,0.625],0.135,0.20,0.018,true),["ear","detail"]));
parts.push(part("Right inner ear",5,ear([0.19,1.505,0.625],0.135,0.20,0.018,false),["ear","detail"]));

// Eyes, highlights, nose, mouth and tongue.
for (const x of [-0.12,0.12]) {
  addEllipsoid(`${x < 0 ? "Left" : "Right"} eye`,3,[x,1.385,0.817],[0.058,0.065,0.035],9,5,0,["face","eye"]);
  addEllipsoid(`${x < 0 ? "Left" : "Right"} eye highlight`,4,[x-0.015,1.405,0.851],[0.014,0.015,0.009],7,4,0,["face","eye"]);
}
addEllipsoid("Nose",2,[0,1.205,1.055],[0.095,0.065,0.075],10,6,0,["face"]);
addEllipsoid("Mouth",2,[0,1.095,0.955],[0.135,0.027,0.045],10,4,0,["face"]);
addEllipsoid("Tongue",6,[0,1.07,0.98],[0.075,0.018,0.052],9,4,0,["face"]);

// Four legs: upper orange, cream sock, and paw.
const legSpecs = [
  ["Front left",-0.225,0.31], ["Front right",0.225,0.31],
  ["Rear left",-0.225,-0.39], ["Rear right",0.225,-0.39]
];
for (const [name,x,z] of legSpecs) {
  const rear = name.startsWith("Rear");
  const kneeZ = z + (rear ? 0.055 : -0.015);
  parts.push(part(`${name} upper leg`,0,taperedLimb([x,0.76,z],[x,0.34,kneeZ],0.135,0.087,7),["leg"]));
  parts.push(part(`${name} cream sock`,1,taperedLimb([x,0.38,kneeZ],[x,0.105,z+0.02],0.09,0.072,7),["leg","marking"]));
  addEllipsoid(`${name} paw`,1,[x,0.075,z+0.075],[0.105,0.072,0.15],9,5,0,["leg","paw"]);
  for (const dx of [-0.045,0,0.045]) {
    addEllipsoid(`${name} claw ${dx}`,7,[x+dx,0.065,z+0.203],[0.014,0.013,0.025],6,3,0,["claw"]);
  }
}

// Curled tail, cream-tipped.
parts.push(part("Tail orange",0,tailTube(0,0.73,14,8),["tail"]));
parts.push(part("Tail cream tip",1,tailTube(0.73,1,6,8),["tail","marking"]));

export const shibaModel = {
  asset: {
    name: "Low-poly Shiba Inu",
    version: "1.0.0",
    generator: "OpenAI Codex procedural low-poly reconstruction",
    license: "Created for the user; review before production use",
    coordinateSystem: "+Y up, +Z forward, right-handed",
    units: "metres",
    sourceReference: "Four-view low-poly Shiba Inu turnaround supplied in conversation",
    limitations: [
      "Static first-pass model; no armature or animations",
      "Image-based interpretation, not photogrammetric reconstruction",
      "Overlapping anatomical components are intentionally kept separate for editing"
    ]
  },
  materials,
  meshes: parts,
  bounds: { min: [-0.36,0.045,-0.85], max: [0.36,1.79,1.13] }
};

export default shibaModel;

