// ara.ndjson + yükseklik karoları -> ../veri.js (gzip + base64). node paketle.mjs <önbellek klasörü>
import fs from 'fs';import zlib from 'zlib';import readline from 'readline';
const D=process.argv[2],LA=41.02111,LO=29.00417,KY=111200,KX=111320*Math.cos(LA*Math.PI/180);
const W={x0:-7000,z0:-9000,ad:40,nx:381,nz:401},x1=W.x0+(W.nx-1)*W.ad,z1=W.z0+(W.nz-1)*W.ad;
const cek=(x,z)=>(x>-4300&&x<3600&&z>-4300&&z<3400)||(x>=3600&&x<6000&&z>-2300&&z<1300),dun=(x,z)=>x>W.x0&&x<x1&&z>W.z0&&z<z1;
// --- yazıcı
class Y{constructor(){this.b=[]}u(v){v=Math.round(v);while(v>127){this.b.push(v&127|128);v=Math.floor(v/128)}this.b.push(v)}s(v){v=Math.round(v);this.u(v<0?-v*2-1:v*2)}
 poli(p,k){this.u(p.length/2);let a=0,b=0;for(let i=0;i<p.length;i+=2){const x=Math.round(p[i]*k),z=Math.round(p[i+1]*k);this.s(x-a);this.s(z-b);a=x;b=z}}}
const dp=(p,e)=>{const n=p.length/2;if(n<4)return p;const k=new Uint8Array(n);k[0]=k[n-1]=1;const st=[[0,n-1]];while(st.length){const[a,b]=st.pop();let m=0,j=-1;const ax=p[2*a],az=p[2*a+1],dx=p[2*b]-ax,dz=p[2*b+1]-az,L=Math.hypot(dx,dz);for(let i=a+1;i<b;i++){const qx=p[2*i]-ax,qz=p[2*i+1]-az,d=L<.01?Math.hypot(qx,qz):Math.abs(qx*dz-qz*dx)/L;if(d>m){m=d;j=i}}if(m>e){k[j]=1;st.push([a,j],[j,b])}}const r=[];for(let i=0;i<n;i++)if(k[i])r.push(p[2*i],p[2*i+1]);return r};
const alan=p=>{let a=0;for(let i=0,n=p.length;i<n;i+=2){const j=(i+2)%n;a+=p[i]*p[j+1]-p[j]*p[i+1]}return a/2};
const kapali=p=>p.length>6&&Math.hypot(p[0]-p[p.length-2],p[1]-p[p.length-1])<.2;
const obb=p=>{let e=null;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length,a=Math.atan2(p[j+1]-p[i+1],p[j]-p[i]),c=Math.cos(a),s=Math.sin(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(let k=0;k<p.length;k+=2){const u=p[k]*c+p[k+1]*s,v=-p[k]*s+p[k+1]*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!e||A<e.A){const u=(u0+u1)/2,v=(v0+v1)/2;e={A,x:u*c-v*s,z:u*s+v*c,w:u1-u0,d:v1-v0,a}}}return e};
const rnd=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s)};
// --- oku
const kiyi=[],bina=[],uzak=[],yol=[],yesil=[],iskele=[],minare=[],agac=[],iri=[];
const EL=/^(Ayasofya|Sultanahmet Camii|Galata Kulesi|Süleymaniye Camii|Dolmabahçe Saat Kulesi|Beyazıt Kulesi.*|Adalet kulesi|Büyük Çamlıca Camii|Çamlıca Televizyon Kulesi)$/;
for await(const l of readline.createInterface({input:fs.createReadStream(D+'/ara.ndjson')})){const o=JSON.parse(l),t=o.t;
 if(o.k==='dugum'){if(!cek(o.x,o.z))continue;if(!t)agac.push(o.x,o.z);else if(t['tower:type']==='minaret')minare.push([o.x,o.z,parseFloat(t.height)||0]);continue}
 for(let p of o.p?[o.p]:o.h){if(p.length<4)continue;const x=p[0],z=p[1];
  if(t.natural==='coastline'){kiyi.push(p);continue}
  if(!dun(x,z))continue;
  if(t['tower:type']==='minaret'){if(cek(x,z)){let a=0,b=0;const n=p.length/2;for(let i=0;i<n;i++){a+=p[2*i]/n;b+=p[2*i+1]/n}minare.push([a,b,parseFloat(t.height)||0])}continue}
  if(t.building&&t.building!=='no'){if(!kapali(p))continue;p=dp(p,.35).slice(0,-2);if(p.length<6)continue;const A=Math.abs(alan(p));if(A<14||Math.hypot(x,z)<60||EL.test(t.name||'')||t.layer<0)continue;
   if(alan(p)<0){const q=[];for(let i=p.length-2;i>=0;i-=2)q.push(p[i],p[i+1]);p=q}
   let h=parseFloat(t.height)||(+t['building:levels']>0?t['building:levels']*3.1+.8:0);const r=rnd(x,z),r2=rnd(z,x);let cins=0;
   if((t.amenity==='place_of_worship'&&t.religion==='muslim')||t.building==='mosque')cins=1;else if(t.historic||/Saray|Kışla|Kasr|Köşk|Medrese|Külliye|Hamam|Müze|Kilise|Türbe|Han$/.test(t.name||''))cins=2;else if(/industrial|warehouse|hangar|roof|train_station/.test(t.building))cins=3;
   if(!h)h=cins===1?5+Math.min(9,Math.sqrt(A)*.22):cins===2?8+Math.min(8,Math.sqrt(A)*.12):cins===3?7+r*3:A<45?3.4+r*3:A<700?3.2*(2+Math.floor(r*r2*2+r*3.2))+1.2:A<2500?3.2*(3+Math.floor(r*4))+1.5:10+r*8;
   h=Math.min(h,280);
   if(cek(x,z)){bina.push({p,h,cins});if(A>6000||/Haydarpaşa|Selimiye/.test(t.name||''))iri.push([t.name||'?',x|0,z|0,A|0,h|0].join(' '))}else if(A>(Math.hypot(x,z)<6500?170:330)||h>45){const b=obb(p);if(b.w<250&&b.d<250)uzak.push({...b,h,o:Math.hypot(x,z)})}continue}
  if(t.highway&&t.tunnel!=='yes'&&t.highway!=='footway'){const s={motorway:0,trunk:0,primary:1,secondary:2,tertiary:3,residential:4,unclassified:4,living_street:4,pedestrian:5,service:6}[t.highway.replace('_link','')];if(s===undefined||s===6)continue;if(!(cek(x,z)||s<2))continue;yol.push({s,b:t.bridge&&t.bridge!=='no'?1:0,p:dp(p,.6)});continue}
  if(/pier|breakwater|quay/.test(t.man_made)){if(cek(x,z))iskele.push({k:kapali(p)?1:0,p:dp(p,.3)});continue}
  if(t.highway||!kapali(p))continue;
  const g=/cemetery/.test(t.landuse)?2:/forest/.test(t.landuse)||/wood|scrub/.test(t.natural)?1:/park|garden/.test(t.leisure)||/grass|recreation/.test(t.landuse)?0:/pitch|stadium/.test(t.leisure)?3:t.natural==='beach'?4:-1;
  if(g>=0){const A=Math.abs(alan(p));if(A>(cek(x,z)?60:8000))yesil.push({g,p:dp(p,cek(x,z)?1:5)})}
 }}
// --- kıyıyı halkalara bağla (kara solda: x doğu, kuzey yukarı -> bizde z aşağı)
const an=(x,z)=>x.toFixed(1)+','+z.toFixed(1),bas=new Map();let zin=kiyi.map(p=>p.slice());zin.forEach(p=>bas.set(an(p[0],p[1]),p));
const kul=new Set(),tam=[];const sonlar=new Set(zin.map(p=>an(p[p.length-2],p[p.length-1])));
const yuru=p=>{kul.add(p);const r=p.slice();for(;;){const q=bas.get(an(r[r.length-2],r[r.length-1]));if(!q||kul.has(q))break;kul.add(q);for(let i=2;i<q.length;i++)r.push(q[i])}return r};
for(const p of zin)if(!sonlar.has(an(p[0],p[1])))tam.push(yuru(p));for(const p of zin)if(!kul.has(p))tam.push(yuru(p));
const B=[W.x0,W.z0,x1,z1],halka=[],par=[];
const kes=(ax,az,bx,bz)=>{let t0=0,t1=1;const dx=bx-ax,dz=bz-az;for(const[p,q]of[[-dx,ax-B[0]],[dx,B[2]-ax],[-dz,az-B[1]],[dz,B[3]-az]]){if(p===0){if(q<0)return null}else{const r=q/p;if(p<0){if(r>t1)return null;if(r>t0)t0=r}else{if(r<t0)return null;if(r<t1)t1=r}}}return[t0,t1]};
for(const r of tam){if(kapali(r)&&r.every((v,i)=>i%2?v>B[1]&&v<B[3]:v>B[0]&&v<B[2])){halka.push(r.slice(0,-2));continue}
 let c=null;for(let i=0;i+3<r.length;i+=2){const[ax,az,bx,bz]=[r[i],r[i+1],r[i+2],r[i+3]],k=kes(ax,az,bx,bz);if(!k){c=null;continue}if(!c){c=[ax+(bx-ax)*k[0],az+(bz-az)*k[0]];par.push(c)}c.push(ax+(bx-ax)*k[1],az+(bz-az)*k[1]);if(k[1]<1)c=null}}
// kutu çevresi parametresi: doğu-kuzey düzleminde saatin tersi
const w=B[2]-B[0],h=B[3]-B[1],T=2*(w+h),cev=(x,z)=>{const e=1;if(Math.abs(z-B[3])<e)return x-B[0];if(Math.abs(x-B[2])<e)return w+(B[3]-z);if(Math.abs(z-B[1])<e)return w+h+(B[2]-x);if(Math.abs(x-B[0])<e)return 2*w+h+(z-B[1]);return -1};
const ic=par.filter(c=>cev(c[0],c[1])<0||cev(c[c.length-2],c[c.length-1])<0);if(ic.length)console.log('UYARI açık kıyı',ic.length,ic.map(c=>[c[0],c[1],c[c.length-2],c[c.length-1]].map(v=>v|0).join()));
const acik=par.filter(c=>!ic.includes(c)),kos=[[w,B[2],B[3]],[w+h,B[2],B[1]],[2*w+h,B[0],B[1]],[T,B[0],B[3]]];const gor=new Set();
for(const c of acik){if(gor.has(c))continue;const r=[];let q=c;for(;;){gor.add(q);r.push(...q);const e=cev(q[q.length-2],q[q.length-1]);let en=null,m=1e9;for(const o of acik){let d=cev(o[0],o[1])-e;if(d<=0)d+=T;if(d<m){m=d;en=o}}for(const[kk,x,z]of[...kos,...kos.map(a=>[a[0]+T,a[1],a[2]])])if(kk>e&&kk<e+m)r.push(x,z);if(en===c||gor.has(en))break;q=en}halka.push(r)}
const kara=halka.map(r=>dp(r,.4)).filter(r=>Math.abs(alan(r))>40);console.log('kara halkaları',kara.length,kara.map(r=>[r.length/2,(alan(r)/1e4)|0].join(':')).slice(0,20).join(' '));
// --- yükseklik
const png=f=>{const b=fs.readFileSync(f);let i=8,id=[];while(i<b.length){const n=b.readUInt32BE(i),t=b.toString('latin1',i+4,i+8);if(t==='IDAT')id.push(b.subarray(i+8,i+8+n));i+=12+n}const r=zlib.inflateSync(Buffer.concat(id)),o=new Float32Array(65536),L=768;let up=new Uint8Array(L);for(let y=0;y<256;y++){const f=r[y*(L+1)],c=Uint8Array.from(r.subarray(y*(L+1)+1,(y+1)*(L+1)));for(let x=0;x<L;x++){const a=x>2?c[x-3]:0,u=up[x],d=x>2?up[x-3]:0;let v=0;if(f===1)v=a;else if(f===2)v=u;else if(f===3)v=(a+u)>>1;else if(f===4){const p=a+u-d,pa=Math.abs(p-a),pb=Math.abs(p-u),pc=Math.abs(p-d);v=pa<=pb&&pa<=pc?a:pb<=pc?u:d}c[x]+=v}up=c;for(let x=0;x<256;x++)o[y*256+x]=c[3*x]*256+c[3*x+1]+c[3*x+2]/256-32768}return o};
const kr=new Map(),px=(X,Y)=>{const k=(X>>8)+'_'+(Y>>8);if(!kr.has(k))kr.set(k,png(D+'/dem/'+k+'.png'));return kr.get(k)[(Y&255)*256+(X&255)]};
const yuk=(x,z)=>{const la=(LA-z/KY)*Math.PI/180,lo=LO+x/KX,n=2**21,X=Math.floor((lo+180)/360*n),Y=Math.floor((1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n);let s=0,a=0;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){s+=Math.max(0,px(X+i,Y+j));a++}return s/a};
const cık=new Y();cık.u(W.nx);cık.u(W.nz);let en=0;{let ö=0;for(let j=0;j<W.nz;j++)for(let i=0;i<W.nx;i++){const v=Math.round(yuk(W.x0+i*W.ad,W.z0+j*W.ad)*4);en=Math.max(en,v/4);cık.s(v-ö);ö=v}}
const o=cık;const yaz=(a,f)=>{o.u(a.length);a.forEach(f)};
yaz(kara,p=>o.poli(p,4));
bina.sort((a,b)=>(Math.floor(a.p[0]/500)-Math.floor(b.p[0]/500))||(a.p[1]-b.p[1]));
yaz(bina,b=>{o.u(b.cins);o.u(b.h*4);o.poli(b.p,4)});
uzak.sort((a,b)=>(b.h>40)-(a.h>40)||a.o-b.o);const uz=uzak.slice(0,34000);
yaz(uz,b=>{o.s(b.x);o.s(b.z);o.u(b.w);o.u(b.d);o.u(((b.a%Math.PI)+Math.PI)%Math.PI*40);o.u(b.h)});
yaz(yol,y=>{o.u(y.s*2+y.b);o.poli(y.p,2)});yaz(yesil,y=>{o.u(y.g);o.poli(y.p,1)});yaz(iskele,y=>{o.u(y.k);o.poli(y.p,4)});
yaz(minare,m=>{o.s(m[0]*4);o.s(m[1]*4);o.u(m[2])});o.u(agac.length/2);{let a=0,b=0;for(let i=0;i<agac.length;i+=2){const x=Math.round(agac[i]),z=Math.round(agac[i+1]);o.s(x-a);o.s(z-b);a=x;b=z}}
const gz=zlib.gzipSync(Buffer.from(o.b),{level:9});
fs.writeFileSync('../veri.js','// Harita verisi: © OpenStreetMap katkıcıları (ODbL). Yükseklik: Terrain Tiles (SRTM). hazirlik/paketle.mjs üretir.\nwindow.VERI="'+gz.toString('base64')+'";\n');
console.log({bina:bina.length,cami:bina.filter(b=>b.cins===1).length,uzak:uzak.length,yol:yol.length,yesil:yesil.length,iskele:iskele.length,minare:minare.length,agac:agac.length/2,enYuksek:en,ham:o.b.length,gz:gz.length});console.log(iri.join('\n'));
