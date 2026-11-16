// Genera iconos PNG simples (círculo verde con una "P") sin dependencias.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
function crc(buf){let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}let r=0xffffffff;for(const b of buf)r=t[(r^b)&255]^(r>>>8);return(r^0xffffffff)>>>0}
function chunk(tipo,datos){const l=Buffer.alloc(4);l.writeUInt32BE(datos.length);const td=Buffer.concat([Buffer.from(tipo),datos]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])}
function png(s){
  const raw=Buffer.alloc((s*4+1)*s);
  for(let y=0;y<s;y++){raw[y*(s*4+1)]=0;for(let x=0;x<s;x++){
    const dx=x+0.5-s/2,dy=y+0.5-s/2,d=Math.hypot(dx,dy);
    let px=[0,0,0,0];
    if(d<=s/2){px=[26,127,55,255];
      // letra P simple: barra vertical + panza
      const u=x/s,v=y/s;
      const barra=u>0.35&&u<0.47&&v>0.25&&v<0.78;
      const panza=Math.hypot((u-0.5)/0.17,(v-0.40)/0.15)<1&&Math.hypot((u-0.5)/0.08,(v-0.40)/0.07)>1&&u>0.42;
      if(barra||panza)px=[255,255,255,255];}
    const i=y*(s*4+1)+1+x*4;raw[i]=px[0];raw[i+1]=px[1];raw[i+2]=px[2];raw[i+3]=px[3];}}
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(s,0);ihdr.writeUInt32BE(s,4);ihdr[8]=8;ihdr[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);
}
mkdirSync("public/iconos",{recursive:true});
for(const s of [16,48,128])writeFileSync(`public/iconos/icono-${s}.png`,png(s));
