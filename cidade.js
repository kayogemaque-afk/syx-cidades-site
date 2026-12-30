// Lê o texto do mod Better Blueprints e confere a cidade. Não depende da tela, então também roda no teste.
export const PISO=1, PAREDE=2, PORTA=4, MOVEL=8;
const LIMITE=80e6;

async function descomprime(b64){
  const bin=atob(b64), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
  const leitor=new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), d=new TextDecoder(); let t='',n=0;
  for(;;){ const {done,value}=await leitor.read(); if(done) break; n+=value.length; if(n>LIMITE){ leitor.cancel(); throw Error('grande'); } t+=d.decode(value,{stream:true}); }
  return t+d.decode();
}
// Formato do jogo: CHAVE: valor, com { } e [ ], vírgula sobrando no fim e palavras sem aspas.
function interpreta(t){
  const re=/"((?:[^"\\]|\\.)*)"|([{}\[\]:,])|([^\s{}\[\]:,"]+)/g; let m;
  const prox=()=>{ m=re.exec(t); return m; };
  const valor=()=>{ if(m[2]==='{'){ prox(); return objeto('}'); } if(m[2]==='['){ const r=[]; prox(); while(m&&m[2]!==']'){ if(m[2]===','){ prox(); continue; } r.push(valor()); } prox(); return r; }
    const v=m[1]!==undefined?m[1]:/^-?\d+(\.\d+)?$/.test(m[3])?+m[3]:m[3]; if(v===undefined) throw Error('formato'); prox(); return v; };
  const objeto=fim=>{ const r={}; while(m&&m[2]!==fim){ if(m[2]===','){ prox(); continue; } const k=m[1]??m[3]; if(k===undefined) throw Error('formato'); prox(); if(!m||m[2]!==':') throw Error('formato'); prox(); if(!m) throw Error('formato'); r[k]=valor(); } if(fim&&!m) throw Error('cortado'); if(m) prox(); return r; };
  prox(); return objeto(null);
}
/** Um ou mais textos colados juntos. Devolve {nome,w,h,salas,ruas} de cada um. */
export async function leTextos(s){
  const partes=s.split(/(?=SYX:BB\[)/).map(p=>p.trim()).filter(p=>p.startsWith('SYX:BB['));
  if(!partes.length) throw Error('Este texto não é do mod Better Blueprints. Ele começa com SYX:BB.');
  const r=[];
  for(const p of partes){
    let o; const corpo=/\]:([A-Za-z0-9+/=\s]+)/.exec(p);
    try{ o=interpreta(await descomprime(corpo[1].replace(/\s/g,''))); }catch(e){ throw Error('O texto está incompleto ou estragado. Copie tudo outra vez, do começo ao fim.'); }
    if(!Array.isArray(o.AREA_ROOMS)&&!Array.isArray(o.AREA_JOBS)) throw Error('Este texto traz um prédio solto. O site mostra textos de cidade inteira ou de lote.');
    if(!(o.WIDTH>0&&o.HEIGHT>0&&o.WIDTH<=768&&o.HEIGHT<=768)) throw Error('A medida da área não cabe no mapa do jogo.');
    r.push({nome:String(o.NAME||'Cidade').replace(/^Syx /,''),w:o.WIDTH,h:o.HEIGHT,texto:p,
      salas:(o.AREA_ROOMS||[]).map(a=>({x:+a.OX,y:+a.OY,sala:String(a.PRINT?.ROOM??''),nome:String(a.PRINT?.NAME??''),estrutura:String(a.PRINT?.STRUCTURE??'_'),receita:+a.PRINT?.RECIPE_INDEX||0,w:+a.PRINT?.WIDTH,h:+a.PRINT?.HEIGHT,d:a.PRINT?.DATA})),
      ruas:(o.AREA_JOBS||[]).map(a=>({x:+a.OX,y:+a.OY,tipo:String(a.KEY)}))});
    for(const q of r.at(-1).salas) if(!Array.isArray(q.d)||q.d.length!==q.w*q.h||!Number.isInteger(q.x)||!Number.isInteger(q.y)) throw Error(`O prédio ${q.nome||q.sala} veio com o desenho incompleto.`);
  }
  return r;
}
export async function codigo(partes){
  const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(partes.map(p=>`${p.dx},${p.dy},${p.texto}\n`).join('')));
  return [...new Uint8Array(h)].slice(0,4).map(v=>v.toString(16).padStart(2,'0')).join('');
}
/** Junta as partes num mapa só. A origem é o quadrado do meio da primeira parte, onde fica o trono. */
export function monta(partes,D){
  const M=4; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const p of partes){ // só a parte construída, porque a moldura pode sobrar para o trono ficar no meio
    const e=(x,y,w,h)=>{ x0=Math.min(x0,p.dx+x); y0=Math.min(y0,p.dy+y); x1=Math.max(x1,p.dx+x+w); y1=Math.max(y1,p.dy+y+h); };
    for(const s of p.salas) e(s.x,s.y,s.w,s.h); for(const r of p.ruas) e(r.x,r.y,1,1); }
  if(x1<x0) throw Error('O texto não traz nenhum prédio nem rua.');
  const W=x1-x0+2*M,H=y1-y0+2*M; if(W*H>4e6) throw Error('A cidade ficou grande demais para o site.');
  const C={W,H,pecas:[],rua:new Uint8Array(W*H),dono:new Int32Array(W*H).fill(-1),chao:new Uint8Array(W*H),trono:[partes[0].dx-x0+M+(partes[0].w>>1),partes[0].dy-y0+M+(partes[0].h>>1)],cruzadas:[],foraDaArea:0};
  const vistos=new Set();
  for(const p of partes){
    const ox=p.dx-x0+M,oy=p.dy-y0+M;
    for(const s of p.salas){
      const chave=[s.x+ox,s.y+oy,s.sala,s.w,s.h].join(); if(partes.length>1&&vistos.has(chave)) continue; vistos.add(chave); // o mesmo prédio em dois lotes conta uma vez
      const info=D.construcoes[s.sala]||{n:s.sala?s.sala.replace(/^_/,'').replace(/_(NORMAL|VANILLA)$/,'').replace(/_/g,' ').toLowerCase().replace(/^./,c=>c.toUpperCase()):'Prédio sem nome',g:'outros',desconhecido:1}, P={i:C.pecas.length,sala:s.sala,n:info.n,g:info.g,info,receita:s.receita,estrutura:s.estrutura,q:[],portas:[],x0:1e9,y0:1e9,x1:-1,y1:-1,fx0:1e9,fy0:1e9,fx1:-1,fy1:-1,pisos:0,paredes:0,moveis:0,conta:0,peso:0};
      s.d.forEach((v,i)=>{ if(!v) return; const x=ox+s.x+i%s.w,y=oy+s.y+(i/s.w|0); if(x<0||y<0||x>=W||y>=H){ C.foraDaArea++; return; }
        const k=y*W+x; P.q.push([x,y,v&15]); if(info.c?.l&&v>>4>1) P.peso+=info.c.l[(v>>4)-2]||0; if(v>>4>1) P.peca??=(v>>4)-1; if(info.t&&v>>4>1) P.conta+=info.t[(v>>4)-2]||0; P.x0=Math.min(P.x0,x); P.y0=Math.min(P.y0,y); P.x1=Math.max(P.x1,x); P.y1=Math.max(P.y1,y);
        if(v&PISO){ P.pisos++; P.fx0=Math.min(P.fx0,x); P.fy0=Math.min(P.fy0,y); P.fx1=Math.max(P.fx1,x); P.fy1=Math.max(P.fy1,y); if(v&MOVEL) P.moveis++; } else if(v&PAREDE) P.paredes++; else if(v&PORTA) P.portas.push([x,y]);
        if(C.dono[k]>=0) C.cruzadas.push([x,y]); else { C.dono[k]=P.i; C.chao[k]=v&15; } });
      if(!P.q.length) continue; P.coberto=!!info.p||P.paredes>0; C.pecas.push(P);
    }
    for(const r of p.ruas){ const x=r.x+ox,y=r.y+oy; if(x>=0&&y>=0&&x<W&&y<H) C.rua[y*W+x]=/^ROAD/.test(r.tipo)?1:2; }
  }
  for(const P of C.pecas) if(P.g==='casas'&&P.sala==='_HOME'){ const a=P.fx1-P.fx0+1,b=P.fy1-P.fy0+1,m=D.casas.find(([l,c])=>(l===a&&c===b)||(l===b&&c===a)); P.moradores=m?m.slice(2):null; }
  return C;
}
const VIZ=[[1,0],[-1,0],[0,1],[0,-1]];
const parado=(C,k)=>(C.chao[k]&(PAREDE|MOVEL))!==0;
/** Quadrados por onde se chega ao prédio: as portas, ou o piso livre quando ele é aberto. */
export function entradas(C,P){
  if(P.portas.length) return P.portas; const L=P.q.filter(([,,v])=>!(v&(PAREDE|MOVEL))); if(L.length) return L;
  return P.q.flatMap(([x,y])=>VIZ.map(([a,b])=>[x+a,y+b])).filter(([x,y])=>x>=0&&y>=0&&x<C.W&&y<C.H&&C.dono[y*C.W+x]<0);
}
/** Menor caminhada de cada quadrado até a origem, em ângulo reto. O canal custa 5, como no jogo. */
export function caminhada(C,origens){
  const {W,H}=C,D=new Int32Array(W*H).fill(-1),filas=Array.from({length:6},()=>[]); let n=0,vazio=0;
  for(const [x,y] of origens) filas[0].push(y*W+x);
  while(vazio<6){ const f=filas[n%6]; if(!f.length){ vazio++; n++; continue; } vazio=0; filas[n%6]=[];
    for(const k of f){ if(D[k]>=0) continue; D[k]=n; const x=k%W,y=k/W|0;
      for(const [a,b] of VIZ){ const X=x+a,Y=y+b,q=Y*W+X; if(X<0||Y<0||X>=W||Y>=H||D[q]>=0||parado(C,q)) continue; const p=C.pecas[C.dono[q]]; filas[(n+(p&&p.sala==='_WATERCANAL'?5:1))%6].push(q); } }
    n++; }
  return D;
}
export function servicos(C,D){
  const casas=C.pecas.filter(P=>P.sala==='_HOME'),grupo=new Map();
  for(const P of C.pecas) if(P.info.a&&P.g!=='casas'){ const n=P.sala.startsWith('SHRINE_')?'Santuário':P.sala.startsWith('TEMPLE_')?'Templo':P.n; if(!grupo.has(n)) grupo.set(n,{n,alcance:P.info.a,P:[]}); grupo.get(n).P.push(P); }
  return [...grupo.values()].map(s=>{ const m=caminhada(C,s.P.flatMap(P=>entradas(C,P))); s.dist=casas.map(c=>{ const v=entradas(C,c).map(([x,y])=>m[y*C.W+x]).filter(v=>v>=0); return [c.i,v.length?Math.min(...v):Infinity]; });
    s.pior=Math.max(...s.dist.map(d=>d[1])); s.fora=s.dist.filter(d=>d[1]>s.alcance).map(d=>d[0]); return s; }).sort((a,b)=>b.fora.length-a.fora.length||b.pior/b.alcance-a.pior/a.alcance);
}
/** Lista de testes. Cada um tem o resultado e os lugares com problema, para o mapa mostrar. */
export function confere(C,D,serv){
  const {W,H}=C,casas=C.pecas.filter(P=>P.sala==='_HOME'),r=[],p=(ok,t,onde=[],aviso)=>r.push({ok,t,onde,aviso}),de=P=>[P.portas[0]??P.q[0]].map(([x,y])=>[x,y])[0];
  if(casas.length){
    const ruins=casas.filter(c=>!c.moradores); p(!ruins.length,ruins.length?`${ruins.length} casas fora do tamanho do jogo. Uma fileira inteira num cômodo só vira uma casa só`:'Cada casa tem um tamanho que o jogo oferece',ruins.map(de));
  }
  const cc=contas(C,D),br=n=>Math.round(n).toLocaleString('pt-BR');
  if(cc.moradores){
    p(cc.total>=cc.come,cc.total>=cc.come?`A comida feita na cidade cobre os ${br(cc.moradores)} moradores do começo`:`A cidade faz ${br(cc.total)} de comida por dia e os moradores do começo, com as crianças, comem ${br(cc.come)}`,[],true);
    const pouco=Object.entries(cc.atende).filter(([,v])=>v<cc.moradores); p(!pouco.length,pouco.length?`Não atende todos os moradores do começo. ${pouco.map(([n,v])=>`${n} atende ${br(v)}`).join(', ')}`:'Os serviços presentes têm lugar para os moradores do começo',[],true);
    p(cc.gente<=cc.moradores,cc.gente<=cc.moradores?'As vagas de trabalho contadas cabem nos moradores do começo':`Há ${br(cc.gente)} vagas de trabalho para ${br(cc.moradores)} moradores no começo`,[],true);
  }
  const semPorta=C.pecas.filter(P=>P.coberto&&!P.portas.length); p(!semPorta.length,semPorta.length?`${semPorta.length} prédios cobertos sem porta`:'Todo prédio coberto tem porta',semPorta.map(de));
  const furos=[]; for(const P of C.pecas) if(P.coberto){ const f=P.q.find(([x,y,v])=>{ if(!(v&PISO)) return false; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++){ const X=x+a,Y=y+b; if(X<0||Y<0||X>=W||Y>=H) return true; const k=Y*W+X; if(C.dono[k]===P.i) continue; if(!(C.chao[k]&(PAREDE|PORTA))&&!(C.dono[k]>=0&&C.pecas[C.dono[k]].coberto)) return true; } return false; }); if(f) furos.push(f); }
  p(!furos.length,furos.length?`${furos.length} prédios com falha na parede`:'As paredes fecham todos os prédios cobertos',furos);
  const tapadas=[]; for(const P of C.pecas) for(const [x,y] of P.portas) if(!VIZ.some(([a,b])=>{ const X=x+a,Y=y+b,k=Y*W+X; return X>=0&&Y>=0&&X<W&&Y<H&&C.dono[k]!==P.i&&!parado(C,k); })) tapadas.push([x,y]);
  p(!tapadas.length,tapadas.length?`${tapadas.length} portas tapadas`:'Nenhuma porta tapada',tapadas);
  p(!C.cruzadas.length,C.cruzadas.length?`${C.cruzadas.length} quadrados com duas peças no mesmo lugar`:'Nenhuma peça em cima de outra',C.cruzadas);
  const grandes=C.pecas.filter(P=>P.fx1-P.fx0+1>D.salaMax||P.fy1-P.fy0+1>D.salaMax); p(!grandes.length,grandes.length?`${grandes.length} cômodos passam de ${D.salaMax} de lado`:`Nenhum cômodo passa de ${D.salaMax} de lado`,grandes.map(de));
  if(casas.length&&serv.length){ const fora=serv.filter(s=>s.fora.length),ids=new Set(fora.flatMap(s=>s.fora)); p(!fora.length,fora.length?`Casas longe demais de ${fora.map(s=>s.n.toLowerCase()).join(', ')}`:'Todas as casas alcançam os serviços da cidade',[...ids].map(i=>de(C.pecas[i]))); }
  if(C.luz==='gente'){ const L=claros(C,D),f=C.pecas.filter(P=>!/^(PASTURE|FARM|ORCHARD)_/.test(P.sala)).flatMap(P=>P.portas).filter(([x,y])=>!VIZ.some(([a,b])=>L[(y+b)*W+x+a]&&!parado(C,(y+b)*W+x+a))); p(!f.length,f.length?`${f.length} portas no escuro`:'Toda porta iluminada, e campos e arredores sem tocha',f,true); }
  const luz=C.luz==='gente'?[]:escuro(C,D); if(C.luz!=='gente'&&C.rua.some(v=>v)) p(!luz.length,luz.length?`${luz.length} quadrados de rua no escuro`:'Nenhuma rua no escuro',luz,true);
  const novos=C.pecas.filter(P=>P.info.desconhecido); if(novos.length) p(false,`${novos.length===1?'1 prédio não existe':novos.length+' prédios não existem'} na versão ${D.versao} do jogo. ${[...new Set(novos.map(P=>P.n))].join(', ')}`,novos.map(de));
  if(C.foraDaArea) p(false,`${C.foraDaArea} quadrados fora da área do texto`);
  return r;
}
export function tochas(C,D){ return C.pecas.filter(P=>P.sala==='MONUMENT_TORCH').map(P=>{ const l=P.x1-P.x0+1; return [(P.x0+P.x1+1)/2,(P.y0+P.y1+1)/2,D.tocha[l-1]??D.tocha.at(-1)]; }); }
function claros(C,D){
  const {W,H}=C,L=new Uint8Array(W*H); for(const [cx,cy,r] of tochas(C,D)) for(let y=Math.max(0,Math.floor(cy-r));y<Math.min(H,cy+r);y++) for(let x=Math.max(0,Math.floor(cx-r));x<Math.min(W,cx+r);x++) if(Math.hypot(x+.5-cx,y+.5-cy)<=r) L[y*W+x]=1;
  return L;
}
function escuro(C,D){
  const {W,H}=C,L=claros(C,D),f=[]; for(let k=0;k<W*H;k++) if(C.rua[k]===1&&!L[k]&&C.dono[k]<0) f.push([k%W,k/W|0]); return f;
}

/** Gente, produção e atendimento de um prédio por dia no nível 1, com todas as vagas cheias. */
export function rende(P){
  if(P.sala==='_GUARD') return {gente:P.conta,sai:{},entra:{},atende:0,saber:0};
  let c=P.info.c; if(!c) return null; if(c.r?.[P.receita]) c={...c,...c.r[P.receita]}; const w=P.x1-P.x0+1,h=P.y1-P.y0+1;
  const area=c.q?(P.sala.startsWith('PASTURE')?Math.max(0,(w-2)*(h-2)):P.pisos):0, gente=c.q?area/c.q:Math.ceil(P.peso*c.w), vezes=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[k,v*gente]));
  const campo=P.vezes??1, sai=vezes(c.o); if(campo!==1) for(const k in sai) sai[k]*=campo; // solo, rega e clima da partida
  return {gente,sai,entra:vezes(c.e),atende:c.m?P.peso*c.m:0,saber:c.s?c.s*gente:0};
}
const COMIDA=['BREAD','VEGETABLE','FRUIT','MEAT','EGG','MUSHROOM','FISH'];
/** Soma a cidade toda. O pão conta só até onde o grão dá. */
export function contas(C,D){
  const r={gente:0,sai:{},entra:{},atende:{},saber:{},comida:{},come:0,moradores:0,caixas:0}, soma=(o,k,v)=>o[k]=(o[k]||0)+v;
  for(const P of C.pecas){ if(P.moradores) r.moradores+=P.moradores[0]; if(P.sala==='_STOCKPILE') r.caixas+=P.conta; const x=rende(P); if(!x) continue; r.gente+=x.gente;
    for(const k in x.sai) soma(r.sai,k,x.sai[k]); for(const k in x.entra) soma(r.entra,k,x.entra[k]); if(x.atende) soma(r.atende,P.n,x.atende); if(x.saber) soma(r.saber,P.n,x.saber); }
  if(C.pesquisa&&r.sai.GRAIN&&r.sai.BREAD){ const p=r.sai.BREAD; r.sai.GRAIN*=C.pesquisa.GRAIN; r.sai.BREAD=Math.min(r.sai.GRAIN,p*C.pesquisa.BREAD); r.entra.GRAIN=r.sai.BREAD; r.entra.WOOD+=(r.sai.BREAD-p)/6; } // cidade que exige a pesquisa de grão e de forno pronta
  for(const k of COMIDA) if(r.sai[k]) r.comida[k]=k==='BREAD'?Math.min(r.sai.BREAD,r.sai.GRAIN||0):r.sai[k];
  r.come=r.moradores*D.fome*(1+(D.criancas||0)); r.total=Object.values(r.comida).reduce((a,b)=>a+b,0); return r;
}
