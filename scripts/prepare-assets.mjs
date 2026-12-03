import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root = path.resolve('client/public/assets');
for (const dir of ['ui','backgrounds','characters','environment']) await fs.mkdir(path.join(root,dir),{recursive:true});
const sources = [
 ['Estadio de fútbol vibrante y colorido-1.png','backgrounds/menu.webp'],
 ['Túnel azul hacia el estadio-2.png','backgrounds/preparation.webp'],
 ['Celebración colorida en el estadio de fútbol-3.png','backgrounds/results.webp'],
 ['Hoja de botones arcade coloridos-1.png','ui/buttons.png'],
 ['Hoja de paneles HUD de fútbol arcade-2.png','ui/panels.png'],
 ['Iconos arcade_ controles y trofeos-3.png','ui/icons.png']
];
const report = {};
for (const [source,target] of sources) {
 const meta = await sharp(source).metadata();
 const stats = await sharp(source).stats();
 report[source] = {width:meta.width,height:meta.height,hasAlpha:meta.hasAlpha,opaque:stats.isOpaque};
 if(target.endsWith('webp')) await sharp(source).webp({quality:90}).toFile(path.join(root,target));
 else await fs.copyFile(source,path.join(root,target));
}
await fs.copyFile('Soccer Spin.fbx',path.join(root,'characters/soccer-spin.fbx'));
// Bounds measured in the 1280px inspection preview, mapped to actual source dimensions.
const bounds = [[37,79,580,253],[635,79,581,253],[37,374,580,245],[635,374,581,245],[37,657,580,247],[635,657,581,247],[37,944,580,248],[635,944,581,248]];
const names = ['green','green-pressed','blue','blue-pressed','yellow','yellow-pressed','red','disabled'];
const buttonMeta=await sharp(path.join(root,'ui/buttons.png')).metadata();
const factor=buttonMeta.width/1280;
const manifest = {source:'buttons.png',size:[buttonMeta.width,buttonMeta.height],sprites:{}};
for(let i=0;i<bounds.length;i++) {
 const [left,top,width,height]=bounds[i].map(v=>Math.round(v*factor));
 await sharp(path.join(root,'ui/buttons.png')).extract({left,top,width,height}).toFile(path.join(root,`ui/button-${names[i]}.png`));
 manifest.sprites[names[i]]={x:left,y:top,w:width,h:height,padding:0,nineSlice:null};
}
await fs.writeFile(path.join(root,'ui/manifest.json'),JSON.stringify(manifest,null,2));
const iconRects={ball:[43,47,251,261],coin:[341,45,257,269],trophy:[643,47,282,267],timer:[968,30,254,298],left:[36,378,254,214],right:[341,378,255,214],up:[681,360,207,252],pause:[35,667,260,265]};
const iconManifest={source:'icons.png',size:[1254,1254],sprites:{}};
for(const [name,rect] of Object.entries(iconRects)){
 const [left,top,width,height]=rect.map(v=>Math.round(v*factor));
 await sharp(path.join(root,'ui/icons.png')).extract({left,top,width,height}).toFile(path.join(root,`ui/icon-${name}.png`));
 iconManifest.sprites[name]={x:left,y:top,w:width,h:height,padding:0,nineSlice:null};
}
await fs.writeFile(path.join(root,'ui/icons-manifest.json'),JSON.stringify(iconManifest,null,2));
// Deterministic, seamless grass with wrapped blades and restrained noise.
let seed=41673; const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const size=512, rgb=Buffer.alloc(size*size*3);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const n=(random()-.5)*26, i=(y*size+x)*3;
 rgb[i]=30+n*.4;rgb[i+1]=111+n;rgb[i+2]=48+n*.45;
}
for(let i=0;i<17000;i++) {const x=Math.floor(random()*size),y=Math.floor(random()*size),v=random()*30; for(let k=0;k<3;k++){const p=(((y+k)%size)*size+x)*3;rgb[p]=39+v*.2;rgb[p+1]=123+v;rgb[p+2]=49+v*.3;}}
await sharp(rgb,{raw:{width:size,height:size,channels:3}}).png().toFile(path.join(root,'environment/grass.png'));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="256"><rect width="1024" height="256" fill="#0738bf"/><path d="M0 256L256 0H400L144 256M500 256L756 0H900L644 256" fill="#1249d9"/><path d="M0 12H1024M0 244H1024" stroke="#b9ff35" stroke-width="16"/><text x="512" y="153" text-anchor="middle" font-family="Arial" font-weight="900" font-style="italic" font-size="92" fill="white">FOOTBALL RUSH</text></svg>`;
await sharp(Buffer.from(svg)).png().toFile(path.join(root,'environment/advertising.png'));
await fs.writeFile(path.join(root,'asset-report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
