import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shibaModel } from "./shiba-model.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const W=1200,H=1200,panel=600;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const light=norm([-0.5,0.85,0.7]);
const colors=shibaModel.materials.map(m=>m.baseColor.slice(0,3).map(x=>Math.round(x*255)));
const views=[
  {name:"FRONT",pos:[0,0.95,3.8],target:[0,0.88,0.1],persp:false},
  {name:"SIDE",pos:[3.8,0.95,0],target:[0,0.88,0],persp:false},
  {name:"BACK",pos:[0,0.95,-3.8],target:[0,0.88,-0.05],persp:false},
  {name:"PERSPECTIVE",pos:[2.8,1.8,3.3],target:[0,0.86,0],persp:true}
];

function projectView(view,ox,oy){
  const forward=norm(sub(view.target,view.pos));
  const right=norm(cross(forward,[0,1,0]));
  const up=cross(right,forward);
  const tris=[];
  for(const mesh of shibaModel.meshes){
    const p=mesh.geometry.positions,n=mesh.geometry.normals;
    for(let i=0;i<p.length;i+=9){
      const a=[p[i],p[i+1],p[i+2]],b=[p[i+3],p[i+4],p[i+5]],c=[p[i+6],p[i+7],p[i+8]];
      const center=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3];
      const normal=[n[i],n[i+1],n[i+2]];
      if(dot(normal,sub(view.pos,center))<=0) continue;
      const pts=[a,b,c].map(v=>{
        const dCam=sub(v,view.pos),depth=dot(dCam,forward);
        const d=view.persp?dCam:sub(v,view.target);
        let x=dot(d,right),y=dot(d,up);
        if(view.persp){const f=3.0/Math.max(depth,0.01);x*=f;y*=f;}
        const scale=view.persp?215:265;
        return [ox+panel/2+x*scale,oy+panel/2-y*scale,depth];
      });
      const base=colors[mesh.material];
      const shade=0.56+0.44*Math.max(0,dot(normal,light));
      const rgb=base.map(x=>Math.max(0,Math.min(255,Math.round(x*shade))));
      tris.push({depth:(pts[0][2]+pts[1][2]+pts[2][2])/3,pts,rgb});
    }
  }
  tris.sort((a,b)=>b.depth-a.depth);
  let svg=`<rect x="${ox}" y="${oy}" width="${panel}" height="${panel}" fill="#f4f1ec"/>`;
  for(const t of tris){
    const points=t.pts.map(p=>`${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    svg+=`<polygon points="${points}" fill="rgb(${t.rgb.join(',')})" stroke="#5b4738" stroke-width="0.42" stroke-linejoin="round"/>`;
  }
  svg+=`<text x="${ox+panel/2}" y="${oy+panel-25}" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" fill="#27221f">${view.name}</text>`;
  return svg;
}

let body="";
for(let i=0;i<4;i++) body+=projectView(views[i],(i%2)*panel,Math.floor(i/2)*panel);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
fs.writeFileSync(path.join(here,"dist","preview.svg"),svg);
console.log(path.join(here,"dist","preview.svg"));
