// OSM dökümünden (Istanbul.osm.gz, BBBike) oyunun ihtiyacı olan yolları metre cinsinden çıkarır.
// node ayikla.mjs <Istanbul.osm.gz> <cikti.json>
import {spawn} from 'child_process';import readline from 'readline';import fs from 'fs';
const [,,src,out]=process.argv,LA=41.02111,LO=29.00417,KY=111200,KX=111320*Math.cos(LA*Math.PI/180);
const N=6e6,ids=new Float64Array(N),X=new Float32Array(N),Z=new Float32Array(N);let n=0;
const bul=id=>{let a=0,b=n-1;while(a<=b){const m=(a+b)>>1;if(ids[m]===id)return m;ids[m]<id?a=m+1:b=m-1}return -1};
const wid=new Float64Array(1.2e6),wof=new Uint32Array(1.2e6+1),wr=new Uint32Array(1.4e7);let wn=0,wp=0;
const R={dugum:[],yol:[],iliski:[]};let e=null;
const at=(s,k)=>{const i=s.indexOf(' '+k+'="');if(i<0)return'';const a=i+k.length+3;return s.slice(a,s.indexOf('"',a))};
const TUT=['building','building:part','building:levels','height','min_height','roof:shape','roof:height','name','amenity','religion','highway','natural','landuse','leisure','man_made','tower:type','bridge','tunnel','layer','place','lanes','railway','historic','water','waterway'];
const ilgi=t=>t.building||t['building:part']||t.highway||['coastline','wood','scrub','water','beach'].includes(t.natural)||/park|garden|pitch|stadium/.test(t.leisure)||/forest|grass|cemetery|recreation/.test(t.landuse)||/pier|breakwater|quay|tower|bridge|lighthouse/.test(t.man_made)||/islet|island|square/.test(t.place)||t.railway==='rail';
const pts=(a,b)=>{const p=[];for(let i=a;i<b;i++){const j=wr[i];if(j!==4294967295)p.push(+X[j].toFixed(1),+Z[j].toFixed(1))}return p};
const bitir=()=>{if(!e)return;const t=e.t;if(e.k==='node'){if(/tower|lighthouse|mast/.test(t.man_made)||t['tower:type']||t.natural==='tree')R.dugum.push({x:+e.x.toFixed(1),z:+e.z.toFixed(1),t:t.natural==='tree'?0:t})}
 else if(e.k==='way'){if(ilgi(t))R.yol.push({t,p:pts(wof[wn-1],wp)})}
 else if(ilgi(t)&&!t.highway){const h=e.m.filter(m=>m.r!=='inner').map(m=>{let a=0,b=wn-1;while(a<=b){const c=(a+b)>>1;if(wid[c]===m.id)return pts(wof[c],wof[c+1]);wid[c]<m.id?a=c+1:b=c-1}return null}).filter(Boolean);if(h.length)R.iliski.push({t,h})}e=null};
const rl=readline.createInterface({input:spawn('zcat',[src]).stdout,crlfDelay:1e9});
for await(const s of rl){const c=s.trimStart();
 if(c.startsWith('<tag')){if(e){const k=at(c,'k');if(TUT.includes(k))e.t[k]=at(c,'v').replace(/&apos;/g,"'").replace(/&amp;/g,'&').replace(/&quot;/g,'"')}}
 else if(c.startsWith('<nd')){const j=bul(+at(c,'ref'));wr[wp++]=j<0?4294967295:j;wof[wn]=wp}
 else if(c.startsWith('<member')){if(e&&at(c,'type')==='way')e.m.push({id:+at(c,'ref'),r:at(c,'role')})}
 else if(c.startsWith('<node')){bitir();const x=(+at(c,'lon')-LO)*KX,z=-(+at(c,'lat')-LA)*KY;ids[n]=+at(c,'id');X[n]=x;Z[n++]=z;e=c.endsWith('/>')?null:{k:'node',x,z,t:{}}}
 else if(c.startsWith('<way')){bitir();wid[wn]=+at(c,'id');wof[wn]=wp;wn++;wof[wn]=wp;e={k:'way',t:{}}}
 else if(c.startsWith('<relation')){bitir();e={k:'rel',t:{},m:[]}}
}
bitir();console.log('düğüm',n,'yol',wn,'tutulan',R.yol.length,R.iliski.length,R.dugum.length);
// parça parça yaz (bellek)
const f=fs.openSync(out,'w');for(const k of['dugum','yol','iliski'])for(const o of R[k])fs.writeSync(f,JSON.stringify({k,...o})+'\n');fs.closeSync(f);
