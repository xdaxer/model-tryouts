// Her bölümü gerçek fizikle BFS çözer; takassız çözülemediğini de sınar. Kullanım: node coz.js
const fs=require('fs'),h=fs.readFileSync(__dirname+'/index.html','utf8');
const src=h.match(/<script id="motor">([\s\S]*?)<\/script>/)[1];
const M=new Function(src+';return{LV,kur,takas,adim,yuva,temas}')();
const kop=s=>({...s,slots:s.slots.map(o=>({...o})),v:{...s.v}});
const key=s=>[Math.round(s.x*4),Math.round(s.y*4),Math.round(s.vx/2),Math.round(s.vy/3),s.coy>0,s.el,...s.slots.map(o=>o.c)].join();
function coz(i,izin){let q=[[M.kur(i),null,'']],seen=new Set([key(q[0][0])]),n=0;
  while(q.length&&n<900000){const nq=[];for(const nd of q){const [s]=nd;n++;
    const dene=(t,a)=>{if(t.olu)return;if(t.bitti){let y=[a],p=nd;while(p[1]){y.push(p[2]);p=p[1]}return y.reverse()}const k=key(t);if(!seen.has(k)){seen.add(k);nq.push([t,nd,a])}};
    if(izin&&M.yuva(s)){const t=kop(s),r=M.takas(t);if(r&&!r.hata){const y=dene(t,'E');if(y)return{y,n}}}
    for(const x of[-1,0,1])for(const z of M.temas(s)?[0,1]:[0]){const t=kop(s);for(let j=0;j<6;j++)M.adim(t,{x,zipla:z&&!j});const y=dene(t,(z?'Z':'')+'<.>'[x+1]);if(y)return{y,n}}
  }q=nq}return{y:null,n,bitti:!q.length}}
const yol=[];let kotu=0;
for(let i=0;i<M.LV.length;i++){const a=coz(i,true),b=coz(i,false);yol.push(a.y);const ok=a.y&&!b.y&&b.bitti;if(!ok)kotu++;
 console.log(ok?'OK ':'KÖTÜ',i+1,M.LV[i].ad,a.y?`${a.y.length*.1|0} sn, takas ${a.y.filter(k=>k=='E').length}`:'ÇÖZÜM YOK','| takassız:',b.y?'ÇÖZÜLÜYOR':b.bitti?'imkansız':'belirsiz',a.n,b.n)}
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(yol));process.exit(kotu?1:0);
