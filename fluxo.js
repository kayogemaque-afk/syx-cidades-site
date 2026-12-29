/** De onde vem e para onde vai cada produto. O jogo procura o lugar mais perto que tenha o produto, e a conta aqui faz o mesmo em linha reta de quarteirão. */
const NOME={'argila':'CLAY','pedra':'STONE','minério':'ORE','gema':'GEM','couro':'LEATHER','papel':'PAPER','espada':'WEAPON_SLASH','armadura de couro':'ARMOUR_LEATHER','madeira':'WOOD','grão':'GRAIN','carvão':'COAL','metal':'METAL','móvel':'FURNITURE','pedra talhada':'STONE_CUT','ferramenta':'TOOL','pão':'BREAD','ovo':'EGG','carne':'MEAT','fruta':'FRUIT','legume':'VEGETABLE','algodão':'COTTON','tecido':'FABRIC','roupa':'CLOTHES','cerâmica':'POTTERY','cerveja':'ALCO_BEER','gado':'LIVESTOCK','ração':'RATION','arco':'BOW','máquina':'MACHINERY','joia':'JEWELRY','escudo':'WEAPON_SHIELD','espada curta':'WEAPON_SHORT','lança':'WEAPON_SPEAR','martelo':'WEAPON_HAMMER','armadura de placas':'ARMOUR_PLATE','montaria':'WEAPON_MOUNT','peixe':'FISH','cogumelo':'MUSHROOM','vinho':'ALCO_WINE','ervas':'HERB','opiáceos':'OPIATES','sithilon':'SITHILON'};
const USA={EATERY_NORMAL:['BREAD','EGG','MEAT','FRUIT','VEGETABLE'],TAVERN_NORMAL:['ALCO_BEER'],MARKET_NORMAL:['CLOTHES','FURNITURE','POTTERY','JEWELRY'],BARRACKS_VANILLA:['WEAPON_SLASH','WEAPON_SHIELD','ARMOUR_LEATHER'],ARCHERY_VANILLA:['BOW']};
const meio=P=>[(P.x0+P.x1+1)/2,(P.y0+P.y1+1)/2],dist=(P,Q)=>{ const [a,b]=meio(P),[c,d]=meio(Q); return Math.abs(a-c)+Math.abs(b-d); };
const perto=(P,L)=>L.reduce((m,x)=>{ const d=dist(P,x.P); return !m||d<m.d?{...x,d}:m; },null);
export function fluxos(C,D,E,pecaDe,rende){
  const L=[],pt=Object.fromEntries(Object.entries(NOME).map(([a,b])=>[b,a])),cores={}; if(!E) return L;
  const lista=E.lista.map(e=>({e,P:pecaDe(e)})).filter(x=>x.P),guarda={},vem={},vai={};
  for(const x of lista){ if(x.e.caixas) for(const [n,,c] of x.e.caixas){ const k=NOME[n]; if(k){ (guarda[k]??=[]).push(x); cores[k]=c; } } else { const k=NOME[(x.e.so||'').replace(/^só /,'')]; if(k) ((x.e.tipo==='Importar'?vem:vai)[k]??=[]).push(x); } }
  const liga=(de,para,k)=>L.push({de,para,k,n:pt[k]||k,cor:cores[k]||'#f0b45c',d:Math.round(dist(de,para))});
  const busca=(P,k)=>{ const a=perto(P,guarda[k]||vem[k]||[]); if(a&&a.P!==P) liga(a.P,P,k); }, leva=(P,k)=>{ const a=perto(P,guarda[k]||[]); if(a&&a.P!==P) liga(P,a.P,k); };
  for(const [k,X] of Object.entries(vem)) for(const x of X) leva(x.P,k);
  for(const [k,X] of Object.entries(vai)) for(const x of X){ const a=perto(x.P,guarda[k]||[]); if(a) liga(a.P,x.P,k); }
  const lojas=s=>C.pecas.filter(P=>P.sala===s).map(P=>({P})),merc=lojas('MARKET_NORMAL'),mesa=lojas('EATERY_NORMAL'),predios=C.pecas.filter(P=>P.info?.r);
  for(const P of C.pecas){
    if(P.sala==='_HOME'){ for(const [X,n] of [[merc,'compras'],[mesa,'comida']]){ const a=perto(P,X); if(a) L.push({de:a.P,para:P,k:n,n,cor:'#f3e6cf',d:Math.round(a.d),casa:true}); } continue; }
    if(P.sala==='_JANITOR'){ const K=new Set(predios.filter(Q=>dist(P,Q)<=150).flatMap(Q=>Q.info.r)); for(const k of K) if(guarda[k]) busca(P,k); continue; }
    for(const k of USA[P.sala]||[]) if(guarda[k]) busca(P,k);
    const x=rende(P); if(!x) continue; for(const [k,v] of Object.entries(x.entra||{})) if(v>0) busca(P,k); for(const [k,v] of Object.entries(x.sai||{})) if(v>0) leva(P,k); }
  return L; }
/** Os fluxos de um prédio. As linhas das casas só aparecem quando a casa é a escolhida. */
export const doPredio=(L,P)=>L.filter(f=>f.para===P&&(!f.casa||P.sala==='_HOME')||f.de===P&&!f.casa);
/** Linhas em arco, como se saíssem do chão. A sombra marca o caminho no terreno e os pontos andam para onde o produto vai. */
export function pintaFluxos(ctx,L,tela,z,t){
  ctx.lineCap='round'; const juntos=new Map(); for(const f of L){ const k=[f.de.i,f.para.i]; const a=juntos.get(k.join()); if(a) a.push(f); else juntos.set(k.join(),[f]); }
  const curvas=[...juntos.values()].flatMap(G=>G.map((f,i)=>{ const [a,b]=tela(...meio(f.de)),[c,d]=tela(...meio(f.para)),D=Math.hypot(c-a,d-b),lado=(i-(G.length-1)/2)*9,alto=Math.min(190,D*.34+14),nx=-(d-b)/(D||1)*lado,ny=(c-a)/(D||1)*lado; return {f,chao:u=>[a+(c-a)*u+nx*4*u*(1-u),b+(d-b)*u+ny*4*u*(1-u)],p:u=>[a+(c-a)*u+nx*4*u*(1-u),b+(d-b)*u+ny*4*u*(1-u)-alto*4*u*(1-u)],D}; }));
  ctx.strokeStyle='#0b090759'; ctx.lineWidth=Math.max(3,z*.6); for(const c of curvas){ ctx.beginPath(); ctx.moveTo(...c.chao(0)); ctx.quadraticCurveTo(...(m=>[2*m[0]-(c.chao(0)[0]+c.chao(1)[0])/2,2*m[1]-(c.chao(0)[1]+c.chao(1)[1])/2])(c.chao(.5)),...c.chao(1)); ctx.stroke(); }
  const N=22; for(const [borda,cor] of [[2.6,'#17130f'],[0,null]]) for(const c of curvas) for(let i=0;i<N;i++){ const u=i/N; ctx.strokeStyle=cor||c.f.cor; ctx.lineWidth=2.4+3.2*Math.sin(Math.PI*(u+.5/N))+borda; ctx.beginPath(); ctx.moveTo(...c.p(u)); ctx.lineTo(...c.p((i+1)/N)); ctx.stroke(); }
  for(const c of curvas){ const q=Math.max(1,Math.min(4,Math.round(c.D/110))); for(let i=0;i<q;i++){ const u=((t/2600+i/q)%1),[x,y]=c.p(u),r=3.4+2.6*Math.sin(Math.PI*u); ctx.fillStyle='#fff'; ctx.strokeStyle='#17130f'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); ctx.stroke(); }
    const [x,y]=c.p(1),[a,b]=c.p(.93),g=Math.atan2(y-b,x-a); ctx.fillStyle=c.f.cor; ctx.strokeStyle='#17130f'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-13*Math.cos(g-.45),y-13*Math.sin(g-.45)); ctx.lineTo(x-13*Math.cos(g+.45),y-13*Math.sin(g+.45)); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
/** Frases curtas para a ficha, juntando os iguais. */
export function frases(L,P,rotulo){
  const junta=(F,outro)=>{ const m=new Map(); for(const f of F){ const k=f.n; if(!m.has(k)) m.set(k,{cor:f.cor,q:new Map()}); const q=m.get(k).q,r=rotulo(outro(f)); q.set(r,(q.get(r)||0)+1); } return [...m].map(([n,{cor,q}])=>({n,cor,de:[...q].map(([r,v])=>v>1?`${v} × ${r}`:r).join(', ')})); };
  return {vem:junta(L.filter(f=>f.para===P),f=>f.de),vai:junta(L.filter(f=>f.de===P),f=>f.para)}; }
