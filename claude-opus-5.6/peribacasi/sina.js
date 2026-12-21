// Parkuru oyunun kendi fiziğiyle bir bot sürer. Kullanım: node sina.js
const fs=require('fs'),h=fs.readFileSync(__dirname+'/index.html','utf8'),src=h.match(/<script id="motor">([\s\S]*?)<\/script>/)[1];
const M=new Function(src+';return{P,yeni,adim,puan,ara,yer,DS,ix}')(),{P}=M,D=1/120,DS_=M.DS;
function sur({ped=true,zip=true,yon=true,takla=false,hedef=()=>0,max=30,cp=0,dur=0}={}){const o=M.yeni();if(cp){o.cp=cp+1;Object.assign(o,{s:P.cp[cp],v:13});o.y=M.yer(o.s,0)}const k=[],hv=[];let z=0,on=0;for(let t=0;t<240/D&&!o.bitti;t++){
  const kv=M.ara(P.KP,o.s+3),kaya=P.kaya.find(r=>r[0]>o.s-1.2&&r[0]<o.s+17),hd=kaya?(kaya[1]>0?-1.5:1.5):hedef(o.s),e=(hd-o.u)*.7-o.th*3.6+kv*o.v*.09*9;
  const kut=P.kutuk.some(s=>s>o.s&&s-o.s<o.v*.2+.4);if(o.hava&&!on)hv.push([o.s|0]);if(!o.hava&&on)hv[hv.length-1].push(+on.toFixed(2));on=o.hava;
  let b=0;if(takla&&P.K[M.ix(o.s)]==2){let i=M.ix(o.s),a=i;while(P.K[a]==2)a--;while(P.K[i]==2)i++;b=(i-a)*DS_}const T=o.hava>.03&&o.dk<5&&(b>9||(o.dk>0&&o.don>1));if(dur&&o.s>dur)break;
  M.adim(o,{ileri:ped&&o.v<max&&!T,geri:T,yon:yon?Math.max(-1,Math.min(1,e)):0,zip:zip&&kut&&!o.hava},D);for(const q of o.olay)if(q.startsWith('kaza'))k.push(q.slice(5)+'@'+(o.s|0));if(k.length>25)break}
  return{bitti:o.bitti,t:+o.t.toFixed(1),skor:+M.puan(o).toFixed(1),boncuk:o.bon.size,takla:o.takla,kaza:k,uzun:hv.filter(a=>a[1]>.6)}}
module.exports={M,sur};if(require.main===module){let kotu=0;const bak=(ad,r,ok)=>{if(!ok)kotu++;console.log(ok?'OK  ':'KÖTÜ',ad,JSON.stringify(r))};
let r=sur();console.log('uzunluk',P.bitis,'boncuk',P.bon.length);bak('normal bot kazasız bitirir',r,r.bitti&&!r.kaza.length);
for(let c=1;c<P.cp.length;c++){r=sur({cp:c,dur:P.cp[c+1]||0});bak('nokta '+(c+1)+' yeniden doğuş',{k:r.kaza},!r.kaza.length)}
r=sur({takla:true});bak('takla atan bot bitirir',r,r.bitti&&r.takla>=2);
r=sur({zip:false});bak('zıplamadan geçilmez',{b:r.bitti,k:r.kaza.slice(0,3)},!r.bitti);
r=sur({yon:false});bak('direksiyonsuz kazasız geçilmez',{b:r.bitti,k:r.kaza.slice(0,3)},r.kaza.length>0);
r=sur({max:6});bak('yavaş gidersen boşluğa düşersin',{b:r.bitti,k:r.kaza.slice(0,3)},r.kaza.length>0);process.exit(kotu?1:0)}
