import {leTextos,codigo,monta,servicos,confere,rende,contas,tochas,PISO,PAREDE,PORTA,MOVEL} from './cidade.js?v=6';
import {fluxos,doPredio,pintaFluxos,frases} from './fluxo.js?v=1';
const $=i=>document.getElementById(i),el=(t,o={},...f)=>{ const e=Object.assign(document.createElement(t),o); e.append(...f); return e; };
const GRUPOS={casas:['Casas','#c1543a'],comercio:['Comércio e largo','#dd9437'],administracao:['Administração','#8d72c4'],saber:['Saber','#4b83b8'],saude:['Saúde e assistência','#d9d3c4'],religioso:['Religioso','#e3bd4a'],depositos:['Depósitos','#8f653c'],industria:['Indústria','#6d6470'],comida:['Campos e criadouros','#86a044'],manutencao:['Manutenção','#cf6f9b'],seguranca:['Segurança','#b32f3b'],exercito:['Exército','#7c2230'],lazer:['Lazer','#45a88d'],agua:['Água','#3f8fc4'],enfeites:['Tochas, árvores e bancos','#5f9447'],outros:['Outros','#a09a90'],ruas:['Ruas','#c9b793']};
const CAMPO={FARM_GRAIN:'#c7a546',FARM_COTTON:'#d8d3bd',FARM_FRUIT:'#a8603f',FARM_VEG:'#6f9a3d'};
let F=[],Fp=[],D,lista=[],atual=null,C=null,serv=[],testes=[],marcas=[],escolhido=-1,realce=null,desligados=new Set(),vista={x:0,y:0,z:4},coments=[],pedido=0;
const cv=$('mapa'),ctx=cv.getContext('2d'); let LX=0,LY=0,DPR=1,marcado=false;

const cor=(h,f)=>{ const n=parseInt(h.slice(1),16); return '#'+[16,8,0].map(s=>Math.max(0,Math.min(255,Math.round((n>>s&255)*f))).toString(16).padStart(2,'0')).join(''); };
const celular=()=>innerWidth<=800,num=n=>n.toLocaleString('pt-BR');
const pinta=()=>{ if(!marcado){ marcado=true; requestAnimationFrame(()=>{ marcado=false; desenha(); }); } };

// ---------- desenho ----------
function telhado(x,y,w,h,c,z){ // quatro águas, com a cumeeira no lado comprido
  const m=Math.min(w,h)/2,a=w>=h?[x+m,y+h/2]:[x+w/2,y+m],b=w>=h?[x+w-m,y+h/2]:[x+w/2,y+h-m];
  const f=(k,...p)=>{ ctx.fillStyle=cor(c,k); ctx.beginPath(); p.forEach(([i,j],n)=>n?ctx.lineTo(i,j):ctx.moveTo(i,j)); ctx.closePath(); ctx.fill(); };
  const A=[x,y],B=[x+w,y],E=[x+w,y+h],F=[x,y+h];
  if(w>=h){ f(1.12,A,B,b,a); f(.72,F,E,b,a); f(.92,A,a,F); f(.82,B,b,E); } else { f(1.12,A,B,a); f(.72,F,E,b); f(.96,A,a,b,F); f(.82,B,a,b,E); }
  if(z>2.5){ ctx.strokeStyle='#2a1a14'; ctx.lineWidth=.16; ctx.strokeRect(x,y,w,h); }
}
function peca(P,z,dentro){
  const {x0,y0}=P,w=P.x1-x0+1,h=P.y1-y0+1,c=GRUPOS[P.g][1],R=(x,y,a,b,k)=>{ ctx.fillStyle=k; ctx.fillRect(x,y,a,b); },bola=(x,y,r,k)=>{ ctx.fillStyle=k; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); };
  if(P.g==='agua'){ for(const [x,y] of P.q) R(x,y,1.03,1.03,P.sala==='_WATERCANAL'?'#4a90bd':'#367fae'); return; }
  if(P.sala==='MONUMENT_TORCH'){ R(x0+w*.18,y0+h*.18,w*.64,h*.64,'#54483f'); bola(x0+w/2,y0+h/2,w*.24,'#ffb640'); return; }
  if(P.sala==='MONUMENT_NATURE'&&P.peca>24){ const n=w*2; for(let a=0;a<n;a++) for(let b=0;b<n;b++) bola(x0+(a+.5)/2,y0+(b+.5)/2,.17,(a+b)%3?'#e07a9f':'#f3d36b'); return; }
  if(P.sala==='MONUMENT_NATURE'){ bola(x0+w/2+.08*w,y0+h/2+.1*h,w*.48,'#25401f'); bola(x0+w/2,y0+h/2,w*.45,'#3f7336'); bola(x0+w*.4,y0+h*.4,w*.2,'#5d9549'); return; }
  if(P.sala==='_BENCH'){ R(x0+.1,y0+.2,w-.2,h-.4,'#6b4527'); return; }
  if(P.g==='enfeites'){ R(x0+.2,y0+.2,w-.4,h-.4,'#8d877c'); bola(x0+w/2,y0+h/2,w*.25,'#d0c9ba'); return; }
  if(P.g==='comida'&&!P.coberto){ const k=CAMPO[P.sala]||c,pasto=P.sala.startsWith('PASTURE'); for(const [x,y] of P.q) R(x,y,1.03,1.03,k); if(z>2&&!pasto){ ctx.fillStyle=cor(k,.8); for(let x=x0;x<=P.x1;x+=2) ctx.fillRect(x+.3,y0,.5,h); } if(pasto){ ctx.strokeStyle='#4d3520'; ctx.lineWidth=.5; ctx.strokeRect(x0+.3,y0+.3,w-.6,h-.6); }
    for(const [x,y,v] of P.q) if(v&MOVEL) R(x,y,1,1,'#5c4128'); return; }
  if(P.coberto&&!dentro){ telhado(x0,y0,w,h,P.g==='casas'?cor(c,.93+(P.i*7%5)*.035):c,z); for(const [x,y] of P.portas) R(x+.15,y+.15,.7,.7,'#ffd08a'); return; }
  const chao=P.coberto?'#b9a88b':'#cdbb99';
  for(const [x,y,v] of P.q) if(v&(PAREDE)) R(x,y,1.03,1.03,'#40352d'); else R(x,y,1.03,1.03,v&MOVEL?chao:v&PISO?chao:'#ec923c');
  for(const [x,y,v] of P.q) if(v&MOVEL) R(x+.06,y+.06,.88,.88,c);
  if(!P.coberto&&z>2){ ctx.strokeStyle=cor(c,.55); ctx.lineWidth=.2; ctx.strokeRect(x0+.1,y0+.1,w-.2,h-.2); }
}
/** Desenho chapado, igual ao da folha de estoque. */
function simples(P){
  const {x0,y0}=P,w=P.x1-x0+1,h=P.y1-y0+1,k=P.sala==='MONUMENT_TORCH'?'#ffb640':P.sala==='MONUMENT_NATURE'?(P.peca>24?'#e07a9f':'#3f7336'):P.sala==='_BENCH'?'#6b4527':P.g==='enfeites'?'#d0c9ba':P.g==='agua'?(P.sala==='_WATERCANAL'?'#4a90bd':'#367fae'):P.g==='comida'&&!P.coberto?CAMPO[P.sala]||'#86a044':GRUPOS[P.g][1];
  if(P.coberto){ ctx.fillStyle='#40352d'; ctx.fillRect(x0,y0,w,h); ctx.fillStyle=k; ctx.fillRect(x0+1,y0+1,w-2,h-2); ctx.fillStyle='#ffd08a'; for(const [x,y] of P.portas) ctx.fillRect(x,y,1,1); return; }
  ctx.fillStyle=k; if(P.q.length===w*h) ctx.fillRect(x0,y0,w+.02,h+.02); else for(const [x,y] of P.q) ctx.fillRect(x,y,1.02,1.02);
}
function desenha(){
  ctx.setTransform(1,0,0,1,0,0); const modo=document.querySelector('[name=modo]:checked').value,liso=modo==='simples'; ctx.fillStyle=liso?'#17130f':'#4f5f35'; ctx.fillRect(0,0,cv.width,cv.height); if(!C) return;
  const {x:X,y:Y,z}=vista,T=()=>ctx.setTransform(DPR*z,0,0,DPR*z,-X*z*DPR,-Y*z*DPR); T();
  const a0=X-1,b0=Y-1,a1=X+LX/z+1,b1=Y+LY/z+1;
  ctx.fillStyle='#75884b'; ctx.fillRect(0,0,C.W,C.H);
  if(!liso) ctx.fillStyle='#6b7e44'; if(!liso) for(let y=Math.max(0,b0|0);y<Math.min(C.H,b1);y++) for(let x=Math.max(0,a0|0);x<Math.min(C.W,a1);x++) if(((x*73^y*151^(x*y))&15)===3) ctx.fillRect(x,y,1.02,1.02);
  if(!desligados.has('ruas')) for(const [x,y,n,t] of C.faixas) if(y>=b0&&y<=b1&&x+n>=a0&&x<=a1){ ctx.fillStyle=t===1?'#cbb993':'#9fb0b8'; ctx.fillRect(x,y,n+.6/z,1+.6/z); }
  if(z>9){ ctx.fillStyle='#00000012'; for(let x=Math.max(0,a0|0);x<Math.min(C.W,a1);x++) ctx.fillRect(x,Math.max(0,b0),.04,Math.min(C.H,b1)-Math.max(0,b0)); for(let y=Math.max(0,b0|0);y<Math.min(C.H,b1);y++) ctx.fillRect(Math.max(0,a0),y,Math.min(C.W,a1)-Math.max(0,a0),.04); }
  const dentro=modo==='dentro',vis=C.pecas.filter(P=>!desligados.has(P.g)&&P.x1>=a0&&P.x0<=a1&&P.y1>=b0&&P.y0<=b1);
  const poe=liso?simples:peca; for(const P of vis) if(P.g!=='enfeites') poe(P,z,dentro); for(const P of vis) if(P.g==='enfeites') poe(P,z,dentro);
  const lugares=(atual?.reservas||[]).map(([x,y,w,h,n])=>[C.trono[0]+x,C.trono[1]+y,w,h,n]); // lugares livres para prédios
  for(const [x,y,w,h] of lugares){ ctx.fillStyle='#f0b45c26'; ctx.fillRect(x,y,w,h); ctx.strokeStyle='#f0d9a8'; ctx.lineWidth=.25; ctx.setLineDash([1,.7]); ctx.strokeRect(x+.15,y+.15,w-.3,h-.3); ctx.setLineDash([]); }
  const [tx,ty]=C.trono; ctx.fillStyle='#b3302c'; ctx.strokeStyle='#ffe3a1'; ctx.lineWidth=.4; if(atual?.trono!==false&&(C.dono[ty*C.W+tx]<0||C.pecas[C.dono[ty*C.W+tx]].sala==='_THRONE')){ ctx.fillRect(tx-2,ty-1,5,3); ctx.strokeRect(tx-2,ty-1,5,3); }
  if($('luz').checked){ // escurece tudo e abre um círculo em cada tocha
    const L=desenha.luz??=document.createElement('canvas'); L.width=cv.width; L.height=cv.height; const l=L.getContext('2d'); l.fillStyle='#0b0a1cb8'; l.fillRect(0,0,L.width,L.height); l.globalCompositeOperation='destination-out'; l.setTransform(DPR*z,0,0,DPR*z,-X*z*DPR,-Y*z*DPR); l.beginPath(); for(const [x,y,r] of C.tochas){ l.moveTo(x+r,y); l.arc(x,y,r,0,7); } l.fill(); ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(L,0,0); T();
  }
  const s=serv.find(s=>s.n===$('servico').value); if(s){ for(const [i,d] of s.dist){ const P=C.pecas[i],f=d/s.alcance; ctx.fillStyle=f>1?'#ff2f1f':f>.75?'#ffcf3f':'#58c26a'; ctx.globalAlpha=.86; ctx.fillRect(P.x0,P.y0,P.x1-P.x0+1,P.y1-P.y0+1); ctx.globalAlpha=1; ctx.strokeStyle='#17120f'; ctx.lineWidth=.15; ctx.strokeRect(P.x0,P.y0,P.x1-P.x0+1,P.y1-P.y0+1); } for(const P of s.P){ ctx.strokeStyle='#fff'; ctx.lineWidth=Math.max(.5,2.5/z); ctx.strokeRect(P.x0,P.y0,P.x1-P.x0+1,P.y1-P.y0+1); } }
  const aro=(P,k)=>{ ctx.strokeStyle='#17120f'; ctx.lineWidth=6/z; ctx.strokeRect(P.x0,P.y0,P.x1-P.x0+1,P.y1-P.y0+1); ctx.strokeStyle=k; ctx.lineWidth=3/z; ctx.strokeRect(P.x0,P.y0,P.x1-P.x0+1,P.y1-P.y0+1); };
  if(realce) for(const P of C.pecas) if(P.n===realce) aro(P,'#ffe14d'); if(escolhido>=0) aro(C.pecas[escolhido],'#fff');
  ctx.setTransform(DPR,0,0,DPR,0,0); const tela=(x,y)=>[(x-X)*z,(y-Y)*z];
  for(const [x,y] of marcas){ const [a,b]=tela(x+.5,y+.5); if(a<-9||b<-9||a>LX+9||b>LY+9) continue; ctx.fillStyle='#ff3b24'; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(a,b,Math.max(4,z*.45),0,7); ctx.fill(); ctx.stroke(); }
  if($('nomes').checked){ ctx.font='600 13px Inter,system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round';
    const numerados=atual?.estoque&&$('numeros-estoque').checked?new Set(atual.estoque.lista.map(pecaDe)):new Set();
    for(const P of vis){ if(numerados.has(P)||P.g==='casas'||P.g==='enfeites'||P.g==='agua') continue; const w=(P.x1-P.x0+1)*z,h=(P.y1-P.y0+1)*z,L=linhas(P.n,w-6); if(!L||h<L.length*15+4) continue; const [a,b]=tela((P.x0+P.x1+1)/2,(P.y0+P.y1+1)/2); L.forEach((t,i)=>{ const y=b+(i-(L.length-1)/2)*15; ctx.strokeStyle='#17120fe0'; ctx.lineWidth=4; ctx.strokeText(t,a,y); ctx.fillStyle='#fff6e2'; ctx.fillText(t,a,y); }); } }
  if($('nomes').checked){ ctx.font='600 13px Inter,system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round';
    for(const [x,y,w,h,n] of lugares){ const L=[...(linhas(n,w*z-6)||[]),`${w} por ${h}`]; if(L.length<2||h*z<L.length*15+4||ctx.measureText(L.at(-1)).width>w*z-4) continue; const [a,b]=tela(x+w/2,y+h/2); L.forEach((t,i)=>{ const v=b+(i-(L.length-1)/2)*15; ctx.strokeStyle='#17120fe0'; ctx.lineWidth=4; ctx.strokeText(t,a,v); ctx.fillStyle='#fff6e2'; ctx.fillText(t,a,v); }); } }
  if(atual?.estoque&&$('numeros-estoque').checked&&!desligados.has('depositos')) for(const e of atual.estoque.lista){ const P=pecaDe(e),[a,b]=P?tela((P.x0+P.x1+1)/2,(P.y0+P.y1+1)/2):[-99,-99],R=Math.max(8,Math.min(17,z*3.8)); if(a<-R||b<-R||a>LX+R||b>LY+R) continue;
    ctx.fillStyle=TIPO[e.tipo]; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(a,b,R,0,7); ctx.fill(); ctx.stroke(); ctx.fillStyle='#fff'; ctx.font=`600 ${Math.round(R*.95)}px Inter,system-ui,sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(e.n,a,b+.5); }
  coments.forEach((c,i)=>{ const [a,b]=tela(c.x+.5,c.y+.5); ctx.fillStyle='#f0b45c'; ctx.strokeStyle='#17120f'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(a,b,13,0,7); ctx.fill(); ctx.stroke(); ctx.fillStyle='#24170a'; ctx.font='600 14px Inter,system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(i+1,a,b+.5); });
  reguas();
}
// ---------- réguas ----------
const FX=26,rg=$('regua'),rx=rg.getContext('2d'); let rato=null;
const parado=()=>matchMedia('(prefers-reduced-motion:reduce)').matches; let roda=0;
/** Os pontos das linhas só andam enquanto há um prédio escolhido com caminho. */
function anima(){ if(roda||!Fp.length||parado()) return; const passo=()=>{ roda=0; if(!Fp.length) return; reguas(); roda=requestAnimationFrame(passo); }; roda=requestAnimationFrame(passo); }
/** Uma régua no alto e outra na esquerda, contando a partir do meio do trono. De perto, cada quadrado tem a sua casa numerada. */
function reguas(){
  rx.setTransform(1,0,0,1,0,0); rx.clearRect(0,0,rg.width,rg.height); if(!C) return; rx.textAlign='center'; rx.textBaseline='middle';
  if(Fp.length&&!contando){ rx.setTransform(DPR,0,0,DPR,0,0); pintaFluxos(rx,Fp,(x,y)=>[(x-vista.x)*vista.z,(y-vista.y)*vista.z],vista.z,parado()?0:performance.now()); rx.textAlign='center'; rx.textBaseline='middle'; }
  contagem(); if(!$('reguas').checked) return;
  const z=vista.z,um=z>=22,passo=um?1:[5,10,25,50,100].find(p=>p*z>=52)||200,fino=[1,5,10,25,50].find(p=>p*z>=6&&passo%p===0)||passo,P=C.pecas[escolhido];
  for(const v of [0,1]){ // 0 é a do alto, 1 é a da esquerda, desenhada deitada e virada
    const vira=()=>v?rx.setTransform(0,-DPR,DPR,0,0,LY*DPR):rx.setTransform(DPR,0,0,DPR,0,0); vira();
    const fim=v?LY:LX,ini=v?vista.y:vista.x,t0=C.trono[v],lado=v?'NS':'OL',px=n=>{ const a=(t0+n+.5-ini)*z; return v?LY-a:a; },nome=n=>n?`${lado[+(n>0)]} ${Math.abs(n)}`:'0';
    const escreve=(t,a,y)=>{ if(v&&um){ rx.setTransform(DPR,0,0,DPR,0,0); rx.fillText(t,FX/2-1,LY-a); vira(); } else rx.fillText(t,a,y); }; // de perto, os números da esquerda ficam em pé
    rx.fillStyle='#17120ff2'; rx.fillRect(0,0,fim,FX); rx.fillStyle='#43362a'; rx.fillRect(0,FX-1,fim,1);
    if(P){ const [a,b]=v?[P.y0,P.y1]:[P.x0,P.x1],i=px(a-t0-.5),f=px(b-t0+.5); rx.fillStyle='#f0b45c80'; rx.fillRect(Math.min(i,f),0,Math.abs(f-i),FX-1); }
    rx.font=`600 ${um?11:12}px Inter,system-ui,sans-serif`;
    for(let n=Math.ceil((ini-t0-1)/fino)*fino;n<=ini+fim/z-t0;n+=fino){ const a=px(n),g=n%passo===0;
      if(um){ if(n%2===0){ rx.fillStyle='#ffffff14'; rx.fillRect(a-z/2,0,z,FX-1); } rx.fillStyle='#8d7d65'; rx.fillRect(Math.round(a-z/2),0,1,FX-1); }
      else { rx.fillStyle=g?'#eadec6':'#8d7d65'; rx.fillRect(Math.round(a),FX-(g?8:5),1,g?8:5); }
      if(g&&(v?a<fim-FX-(um?z/2:14):a>FX+(um?z/2:14))){ rx.fillStyle=n%10||!um?(n?'#eadec6':'#f0b45c'):'#f0b45c'; escreve(um?Math.abs(n):nome(n),a,um?FX/2:9); } }
    if(rato){ const n=Math.floor(ini+rato[v]/z)-t0,a=px(n),t=nome(n),w=rx.measureText(t).width+10; rx.fillStyle='#f0b45c'; rx.fillRect(a-w/2,0,w,FX-1); rx.fillStyle='#24170a'; rx.fillText(t,a,FX/2); }
  }
  rx.setTransform(DPR,0,0,DPR,0,0); rx.fillStyle='#17120f'; rx.fillRect(0,0,FX,FX);
  if(um){ // de perto o número vem sem letra, e o canto diz o lado em que a vista está
    const [a,b,w,h]=livre(),l=(v,m)=>{ const n=Math.floor(m)-C.trono[v]; return n?(v?'NS':'OL')[+(n>0)]:''; }; rx.fillStyle='#f0b45c'; rx.font='600 12px Inter,system-ui,sans-serif'; rx.fillText(l(1,vista.y+(b+h/2)/z)+l(0,vista.x+(a+w/2)/z),FX/2,FX/2); }
}
// ---------- contar quadrados ----------
let contando=false,ponto=null,ponto2=null;
/** Os quadrados entre dois pontos, sem os próprios pontos. Fora da linha reta, anda de lado e depois vira a esquina. */
function entre([ax,ay],[bx,by]){ const r=[],sx=Math.sign(bx-ax),sy=Math.sign(by-ay); let x=ax,y=ay; while(x!==bx){ x+=sx; r.push([x,y]); } while(y!==by){ y+=sy; r.push([x,y]); } r.pop(); return r; }
function contagem(){
  if(!contando) return; const z=vista.z,b=ponto2||(ponto&&rato&&!dedos.size?quadrado(...rato):null),tela=(x,y)=>[(x-vista.x)*z,(y-vista.y)*z]; rx.setTransform(DPR,0,0,DPR,0,0);
  const L=ponto&&b?entre(ponto,b):[],cada=[1,5,10,25,50].find(p=>p*z>=16)||100; rx.font=`600 ${Math.max(11,Math.min(18,z*.5))}px Inter,system-ui,sans-serif`; rx.lineJoin='round';
  L.forEach(([x,y],i)=>{ const [a,c]=tela(x,y); rx.fillStyle=i%2?'#ffd98a':'#f0b45c'; rx.fillRect(a,c,z,z); if(z>=8){ rx.strokeStyle='#24170a'; rx.lineWidth=1; rx.strokeRect(a+.5,c+.5,z-1,z-1); } });
  L.forEach(([x,y],i)=>{ if((i+1)%cada||cada>1&&(L.length-i)*z<14) return; const [a,c]=tela(x+.5,y+.5); if(cada>1){ rx.strokeStyle='#fff6e2'; rx.lineWidth=4; rx.strokeText(i+1,a,c); } rx.fillStyle='#24170a'; rx.fillText(i+1,a,c); });
  for(const q of [ponto,b]) if(q){ const [a,c]=tela(...q),t=Math.max(z,7),f=(t-z)/2; rx.strokeStyle='#17120f'; rx.lineWidth=5; rx.strokeRect(a-f,c-f,t,t); rx.strokeStyle='#4fd8ff'; rx.lineWidth=3; rx.strokeRect(a-f,c-f,t,t); }
  $('conta').textContent=!ponto?'Toque no primeiro ponto. Depois toque no segundo.':!b?'Agora toque no segundo ponto.':resultado(L.length,b);
}
function resultado(n,b){ const dx=b[0]-ponto[0],dy=b[1]-ponto[1]; if(!dx&&!dy) return 'Os dois pontos estão no mesmo quadrado.';
  const t=n?`${num(n)} ${n>1?'quadrados':'quadrado'} entre os dois pontos`:'Os dois pontos estão encostados'; return `${t}${dx&&dy&&n?`, andando ${num(Math.abs(dx))} de lado e ${num(Math.abs(dy))} ${dy<0?'para cima':'para baixo'}`:''}. Contando os dois pontos, são ${num(n+2)}.`; }
const quadrado=(px,py)=>[Math.max(0,Math.min(C.W-1,Math.floor(vista.x+px/vista.z))),Math.max(0,Math.min(C.H-1,Math.floor(vista.y+py/vista.z)))];
/** O dedo é largo, então ele gruda na tocha, árvore ou banco mais perto. O mouse marca o quadrado exato. */
function marca(px,py,dedo){ let q=quadrado(px,py); if(dedo){ let m=18; for(const P of C.pecas) if(P.g==='enfeites'&&P.x0===P.x1&&P.y0===P.y1&&!desligados.has(P.g)){ const d=Math.hypot((P.x0+.5-vista.x)*vista.z-px,(P.y0+.5-vista.y)*vista.z-py); if(d<m){ m=d; q=[P.x0,P.y0]; } } }
  if(!ponto||ponto2){ ponto=q; ponto2=null; } else ponto2=q; reguas(); }
function conta(v){ contando=v; ponto=ponto2=null; $('contar').setAttribute('aria-pressed',v); $('conta').hidden=!v; cv.classList.toggle('conta',v); if(v){ fecha(); mostra(-1); } reguas(); }
$('contar').onclick=()=>conta(!contando);
function linhas(t,w){ const L=[]; for(const p of t.split(' ')){ if(ctx.measureText(p).width>w) return null; const u=L.at(-1); if(u&&ctx.measureText(u+' '+p).width<=w) L[L.length-1]=u+' '+p; else L.push(p); } return L; }

// ---------- navegação ----------
const livre=()=>{ const f=$('reguas').checked?FX:0; return celular()?[f,60+f,LX-f,LY-60-120-f]:[f,60+f,LX-$('painel').offsetWidth-f,LY-60-f]; };
const zmin=()=>{ const [,,w,h]=livre(); return C?Math.min(w/C.W,h/C.H)*.8:1; };
function prende(){ vista.z=Math.max(zmin(),Math.min(48,vista.z)); const [a,b,w,h]=livre(),z=vista.z; vista.x=Math.max(-(a+w/2)/z,Math.min(C.W-(a+w/2)/z,vista.x)); vista.y=Math.max(-(b+h/2)/z,Math.min(C.H-(b+h/2)/z,vista.y)); }
function enquadra(x0,y0,x1,y1,zmax=48){ const [a,b,w,h]=livre(),z=Math.min(zmax,w/(x1-x0),h/(y1-y0))*.96; vista={z,x:(x0+x1)/2-(a+w/2)/z,y:(y0+y1)/2-(b+h/2)/z}; prende(); pinta(); }
const toda=()=>C&&enquadra(0,0,C.W,C.H);
function zoom(f,px,py){ if(!C) return; const z=vista.z,n=Math.max(zmin(),Math.min(48,z*f)); vista.x+=px/z-px/n; vista.y+=py/z-py/n; vista.z=n; prende(); pinta(); }
const meio=f=>{ const [a,b,w,h]=livre(); zoom(f,a+w/2,b+h/2); };
function mede(){ const primeira=!LX; LX=innerWidth; LY=innerHeight; DPR=Math.min(3,devicePixelRatio||1); cv.width=LX*DPR; cv.height=LY*DPR; rg.width=cv.width; rg.height=cv.height; if(C&&!primeira){ prende(); } pinta(); }
const dedos=new Map(); let andou=0;
cv.addEventListener('pointerdown',e=>{ cv.setPointerCapture(e.pointerId); if(!dedos.size) andou=0; dedos.set(e.pointerId,[e.clientX,e.clientY]); if(dedos.size>1) andou=99; cv.classList.add('puxa'); });
cv.addEventListener('pointermove',e=>{ const v=dedos.get(e.pointerId); if(!v||!C) return; const n=[e.clientX,e.clientY];
  if(dedos.size===1){ vista.x-=(n[0]-v[0])/vista.z; vista.y-=(n[1]-v[1])/vista.z; andou+=Math.hypot(n[0]-v[0],n[1]-v[1]); dedos.set(e.pointerId,n); }
  else { const o=[...dedos].find(([i])=>i!==e.pointerId)[1],d0=Math.hypot(v[0]-o[0],v[1]-o[1]),d1=Math.hypot(n[0]-o[0],n[1]-o[1]); vista.x-=(n[0]-v[0])/2/vista.z; vista.y-=(n[1]-v[1])/2/vista.z; dedos.set(e.pointerId,n); if(d0>5) zoom(d1/d0,(n[0]+o[0])/2,(n[1]+o[1])/2); }
  prende(); pinta(); });
cv.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'){ rato=[e.clientX,e.clientY]; if(!dedos.size) reguas(); } }); cv.addEventListener('pointerleave',()=>{ rato=null; reguas(); });
const solta=e=>{ if(!dedos.delete(e.pointerId)) return; if(!dedos.size) cv.classList.remove('puxa'); if(e.type==='pointerup'&&andou<7&&!dedos.size&&C) contando?marca(e.clientX,e.clientY,e.pointerType!=='mouse'):toca(e.clientX,e.clientY); };
cv.addEventListener('pointerup',solta); cv.addEventListener('pointercancel',solta);
cv.addEventListener('wheel',e=>{ e.preventDefault(); zoom(Math.exp(-e.deltaY*(e.deltaMode?.05:.0016)),e.clientX,e.clientY); },{passive:false});
cv.addEventListener('keydown',e=>{ const p=60/vista.z,m={ArrowLeft:[-p,0],ArrowRight:[p,0],ArrowUp:[0,-p],ArrowDown:[0,p]}[e.key]; if(m&&C){ vista.x+=m[0]; vista.y+=m[1]; prende(); pinta(); e.preventDefault(); } else if(e.key==='+'||e.key==='=') meio(1.4); else if(e.key==='-') meio(1/1.4); else if(e.key==='0') toda(); else if(e.key==='Escape') contando?conta(false):mostra(-1); });
$('mais').onclick=()=>meio(1.5); $('menos').onclick=()=>meio(1/1.5); $('toda').onclick=toda; addEventListener('resize',mede);

// ---------- estoque ----------
const TIPO={'Armazém':'#8f653c',Importar:'#2f6f9f',Exportar:'#2f7d4a'},pecaDe=e=>C.pecas[C.dono[(C.trono[1]+e.y)*C.W+C.trono[0]+e.x]];
const pinga=c=>{ const i=el('i'); i.style.background=c; return i; };
const barra=e=>{ const B=el('div',{className:'barra',ariaHidden:'true'}); for(const [,n,c] of e.caixas) for(let k=0;k<n;k++) B.append(pinga(c)); return [B,el('div',{className:'fichas'},...e.caixas.map(([t,n,c])=>el('span',{},pinga(c),`${num(n)} de ${t}`)))]; };
const tituloEstoque=e=>e.caixas?`Armazém de ${num(e.caixas.reduce((a,b)=>a+b[1],0))} caixas`:`${e.tipo} ${e.so}`;
function estoque(){ const E=atual.estoque; $('sec-estoque').hidden=$('linha-estoque').hidden=!E; if(!E) return; $('nota-estoque').textContent=`Cada caixa guarda ${num(D.caixa)} itens no nível 1. Toque num armazém para ver o lugar no mapa.`;
  $('estoque').replaceChildren(...E.lista.map(e=>{ const P=pecaDe(e),b=el('span',{className:'bola',textContent:e.n}); b.style.background=TIPO[e.tipo];
    return el('li',{},el('button',{onclick:()=>{ if(!P) return; fecha(); enquadra(P.x0-25,P.y0-25,P.x1+26,P.y1+26,12); mostra(P.i); }},b,el('span',{},el('span',{className:'cab'},el('strong',{textContent:tituloEstoque(e)}),el('small',{textContent:P?onde(...centro(P)):''})),...(e.caixas?barra(e):[])))); }));
  $('soma-estoque').replaceChildren(...E.soma.map(([t,n,i,q,c])=>el('li',{},pinga(c),el('span',{textContent:t}),el('span',{textContent:`${num(n)} ${n>1?'caixas':'caixa'}`}),el('span',{textContent:`${num(i)} itens`}),el('small',{textContent:q})))); }
// ---------- texto para colar no jogo ----------
function colar(){ const L=atual.textos; $('sec-colar').hidden=!L.length; $('colar').replaceChildren(...L.map((x,i)=>{ const um=L.length===1,nome=um?'Texto da cidade para o jogo':`Texto ${i+1} de ${L.length}`,t=el('textarea',{readOnly:true,value:x,spellcheck:false,ariaLabel:nome,onfocus:()=>t.select()}),av=el('p',{role:'status'});
  const ver=el('details',{className:'fino'},el('summary',{textContent:'Ver o texto'}),t);
  return el('div',{},el('button',{type:'button',className:'forte',textContent:um?'Copiar texto para o jogo':`Copiar texto ${i+1} para o jogo`,onclick:async()=>{ try{ await navigator.clipboard.writeText(x); av.className='bom'; av.textContent='Copiado. No jogo, com o mod Better Blueprints, aperte AREA e clique no livro.'; }catch{ ver.open=true; t.focus(); t.select(); av.className='aviso'; av.textContent='O navegador não deixou copiar. O texto está selecionado, aperte Ctrl e C.'; } }}),el('p',{className:'nota',textContent:`Mire ${atual.miras[i]}. São ${num(x.length)} letras.`}),av,ver); })); }
// ---------- ficha do prédio ----------
const onde=(x,y)=>{ const a=x-C.trono[0],b=y-C.trono[1],r=[]; if(a) r.push(`${Math.abs(a)} a ${a<0?'oeste':'leste'}`); if(b) r.push(`${Math.abs(b)} ao ${b<0?'norte':'sul'}`); return r.length?r.join(' e ')+(atual?.trono===false?' do meio do lote':' do trono'):atual?.trono===false?'no meio do lote':'no trono'; };
const centro=P=>[P.x0+P.x1>>1,P.y0+P.y1>>1];
function toca(px,py){ if(!C) return; const x=Math.floor(vista.x+px/vista.z),y=Math.floor(vista.y+py/vista.z); if(x<0||y<0||x>=C.W||y>=C.H) return mostra(-1); let i=C.dono[y*C.W+x]; if(i>=0&&desligados.has(C.pecas[i].g)) i=-1;
  if(i<0&&vista.z<8) for(let r=1;r<=2&&i<0;r++) for(let a=-r;a<=r&&i<0;a++) for(let b=-r;b<=r&&i<0;b++){ const k=C.dono[(y+b)*C.W+x+a]; if(k>=0&&x+a>=0&&x+a<C.W&&C.pecas[k].g!=='enfeites'&&!desligados.has(C.pecas[k].g)) i=k; }
  mostra(i,[x,y]); }
const nomeDe=P=>{ const e=atual.estoque?.lista.find(e=>pecaDe(e)===P); return e?.caixas?`armazém ${e.n}`:e?`depósito ${e.n}`:P.n.toLowerCase(); };
function mostra(i,q){ escolhido=i; Fp=i>=0?doPredio(F,C.pecas[i]):[]; anima(); const f=$('ficha'); f.hidden=i<0; f.replaceChildren(); if(i>=0){ const P=C.pecas[i],w=P.x1-P.x0+1,h=P.y1-P.y0+1,p=t=>f.append(el('p',{textContent:t})),[x,y]=centro(P);
    f.append(el('button',{className:'x',textContent:'×',ariaLabel:'Fechar',onclick:()=>mostra(-1)}),el('h2',{textContent:P.n}));
    p(P.coberto?`${w} por ${h} com a parede, piso de ${P.fx1-P.fx0+1} por ${P.fy1-P.fy0+1}`:`${w} por ${h}, aberto`); p(`Fica ${onde(x,y)}`);
    if(P.moradores) p(`${P.moradores[0]} moradores no começo, ${P.moradores[2]} com as duas melhorias`); if(P.coberto) p(`${P.portas.length===1?'1 porta':P.portas.length+' portas'}, paredes de ${material(P.estrutura)}`);
    const nv=nivel1(P); if(nv) p(nv); const E=atual.estoque?.lista.find(e=>pecaDe(e)===P); if(E){ p(E.caixas?`Marque estas caixas no armazém ${E.n}`:`${tituloEstoque(E)}, número ${E.n}`); if(E.caixas) f.append(...barra(E)); } porDia(P).forEach(p); if(P.info.desconhecido) p(`Este prédio não existe na versão ${D.versao} do jogo`);
    if(Fp.length){ const {vem,vai}=frases(Fp,P,nomeDe),bloco=(t,L)=>L.length&&f.append(el('div',{className:'fluxo'},el('strong',{textContent:t}),...L.map(x=>el('p',{},pinga(x.cor),el('span',{textContent:`${x.n}, ${x.de}`}))))); bloco('De onde vem',vem); bloco('Para onde vai',vai); }
    if(P.info.a) p(`Alcance de ${P.info.a} passos`); if(P.info.b) p('Faz barulho');
    f.append(el('button',{className:'forte',textContent:'Comentar',onclick:e=>{ const t=el('textarea',{rows:3,ariaLabel:'Comentário sobre '+P.n,placeholder:'O que mudar aqui'}),b=el('button',{className:'forte',textContent:'Guardar comentário',onclick:()=>{ if(!t.value.trim()) return t.focus(); coments.push({x,y,n:P.n,t:t.value.trim()}); guarda(); mostra(-1); rotulo(); }}); e.target.replaceWith(t,b); t.focus(); }})); }
  if(i>=0&&celular()){ const P=C.pecas[i],baixo=(P.y1+2-vista.y)*vista.z,teto=f.getBoundingClientRect().top; if(baixo>teto){ vista.y+=(baixo-teto)/vista.z; prende(); } }
  pinta(); }
const nivel1=P=>P.conta?`No nível 1, ${num(P.conta)} ${P.info.u}${P.sala==='_STOCKPILE'?'. Cada caixa guarda um tipo de produto':''}`:P.sala.startsWith('PASTURE')?`${num(Math.max(0,(P.x1-P.x0-1)*(P.y1-P.y0-1)))} quadrados que produzem, sem contar a beira da cerca`:P.sala.startsWith('FARM')?`${num(P.pisos)} quadrados de plantio`:'';
const COISA={GRAIN:'grão',BREAD:'pão',VEGETABLE:'verdura',FRUIT:'fruta',MEAT:'carne',EGG:'ovo',MUSHROOM:'cogumelo',FISH:'peixe',COTTON:'algodão',LEATHER:'couro',LIVESTOCK:'animais vivos',WOOD:'madeira',STONE:'pedra',STONE_CUT:'pedra cortada',CLAY:'argila',COAL:'carvão',ORE:'minério',METAL:'metal',POTTERY:'cerâmica',FURNITURE:'móveis',CLOTHES:'roupas',TOOL:'ferramentas',ALCO_BEER:'cerveja',ALCO_WINE:'vinho',FABRIC:'tecido',HERB:'ervas',PAPER:'papel',RATION:'rações',WEAPON_MOUNT:'montarias',BOW:'arcos',GEM:'gemas',JEWELRY:'joias',MACHINERY:'máquinas',SITHILON:'sithilon',OPIATES:'opiáceos'};
const casa1=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:n<10?1:0}),coisas=o=>Object.entries(o).filter(([,v])=>v>=.05).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${casa1(v)} de ${COISA[k]||k.toLowerCase().replace(/_/g,' ')}`).join(', ');
const porDia=P=>{ const x=rende(P),r=[]; if(P.sala==='_STOCKPILE'&&P.conta) r.push(`Guarda até ${num(P.conta*D.caixa)} itens`); if(!x) return r; if(x.gente) r.push(`${casa1(x.gente)} ${x.gente>1?'trabalhadores':'trabalhador'}`); const s=coisas(x.sai),e=coisas(x.entra); if(s) r.push(`Faz por dia ${s}`); if(e) r.push(`Gasta por dia ${e}`); if(x.saber) r.push(`${P.sala.startsWith('LAB')?'Inovação':'Conhecimento'} de até ${num(Math.round(x.saber))}`); if(x.atende) r.push(`Atende ${num(Math.round(x.atende))} pessoas`); return r; };
const material=e=>({WOOD:'madeira',_WOOD:'madeira',STONE:'pedra',_STONE:'pedra',_MUD:'lama',MUD:'lama',_:'material não informado'})[e]??e.toLowerCase();

// ---------- painel ----------
function painel(){
  const casas=C.pecas.filter(P=>P.sala==='_HOME'),soma=i=>casas.reduce((a,P)=>a+(P.moradores?P.moradores[i]:0),0),cob=C.pecas.filter(P=>P.coberto),mats={}; for(const P of cob) mats[material(P.estrutura)]=(mats[material(P.estrutura)]||0)+1;
  $('titulo').textContent=atual.nome; $('sobre').textContent=[atual.resumo,atual.autor&&`Feita por ${atual.autor}${atual.data?' em '+atual.data.split('-').reverse().join('/'):''}.`,`Código ${atual.codigo}.`].filter(Boolean).join(' ');
  const N=[['Moradores',casas.length?`${num(soma(0))} no começo, até ${num(soma(2))}`:'nenhuma casa'],['Casas',num(casas.length)],['Terreno',`${C.W-8} por ${C.H-8}`]],MAIS=[['Prédios cobertos',num(cob.length)],['Paredes',Object.entries(mats).map(([k,v])=>`${num(v)} de ${k}`).join(', ')||'nenhuma'],['No nível 1',somas()]];
  $('numeros').replaceChildren(...N.flatMap(([a,b])=>[el('dt',{textContent:a}),el('dd',{textContent:b})]));
  const c=contas(C,D),R=[...(C.pesquisa?[['Pesquisa','a conta já conta com a de grão e a de forno prontas']]:[]),['Comida feita',c.total?`${casa1(c.total)}, com ${coisas(c.comida)}`:'nenhuma'],['Comida gasta',`${casa1(c.come)}, já com as crianças`],...(atual.estoque?.estraga?[['Comida que estraga',`até ${num(atual.estoque.estraga)}, com os armazéns cheios`]]:[]),['Trabalho',`${num(Math.round(c.gente))} vagas contadas`],['Armazéns',`até ${num(c.caixas*D.caixa)} itens`],...Object.entries(c.saber).map(([n,v])=>[n,`${n==='Laboratório'?'inovação':'conhecimento'} de ${num(Math.round(v))}`]),['Oficinas fazem',coisas(Object.fromEntries(Object.entries(c.sai).filter(([k])=>!(k in c.comida)&&k!=='GRAIN'&&k!=='BREAD')))||'nada'],['Vem de fora',coisas(Object.fromEntries(Object.entries(c.entra).map(([k,v])=>[k,v-(c.sai[k]||0)]).filter(([,v])=>v>.5)))||'nada'],...Object.entries(c.atende).map(([n,v])=>[n,`atende ${num(Math.round(v))}`])];
  $('contas').replaceChildren(...[...R,...MAIS].flatMap(([a,b])=>[el('dt',{textContent:a}),el('dd',{textContent:b})]));
  const falhas=testes.filter(t=>!t.ok&&!t.aviso).length,av=testes.filter(t=>!t.ok&&t.aviso).length; $('resumo-curto').textContent=`${num(soma(0))} moradores, ${falhas?falhas+(falhas>1?' problemas':' problema'):av?av+(av>1?' avisos':' aviso'):'tudo certo'}`;
  $('r-testes').textContent=falhas?`${falhas} ${falhas>1?'problemas':'problema'}`:av?`${av} ${av>1?'avisos':'aviso'}`:'tudo certo'; $('r-testes').className=falhas?'ruim':av?'aviso':'bom'; $('det-testes').open=falhas>0; $('det-contas').open=!atual.estoque; $('r-contas').textContent=`comida ${casa1(c.total)} para ${casa1(c.come)}`; $('r-predios').textContent=`${num(C.pecas.filter(P=>!['enfeites','agua'].includes(P.g)).length)} no total`;
  $('testes').replaceChildren(...[...testes].sort((a,b)=>(a.ok-b.ok)||(!!a.aviso-!!b.aviso)).map(t=>{ const c=t.ok?'bom':t.aviso?'aviso':'ruim',i=el('span',{className:c}); i.innerHTML=`<svg viewBox="0 0 16 16" width="16" height="16" role="img" aria-label="${t.ok?'Certo':t.aviso?'Aviso':'Problema'}"><path d="${t.ok?'M2 8.5l4 4 8-9':t.aviso?'M8 2v8M8 12.5v2':'M3 3l10 10M13 3L3 13'}" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`;
    return el('li',{},i,t.ok||!t.onde.length?el('span',{textContent:t.t}):el('button',{textContent:t.t,className:c,onclick:()=>{ const liga=marcas!==t.onde; marcas=liga?t.onde:[]; if(liga){ fecha(); const X=t.onde.map(q=>q[0]),Y=t.onde.map(q=>q[1]); enquadra(Math.min(...X)-6,Math.min(...Y)-6,Math.max(...X)+7,Math.max(...Y)+7,14); } pinta(); }})); }));
  $('servico').replaceChildren(el('option',{value:'',textContent:'Escolha um serviço'}),...[...serv].sort((a,b)=>a.n.localeCompare(b.n)).map(s=>el('option',{value:s.n,textContent:s.n}))); $('nota-servico').textContent='';
  const conta={}; for(const P of C.pecas) conta[P.g]=(conta[P.g]||0)+1;
  $('camadas').replaceChildren(...Object.entries(GRUPOS).filter(([g])=>g==='ruas'?C.faixas.length:conta[g]).map(([g,[n,c]])=>{ const i=el('i'); i.style.background=c; return el('li',{},el('label',{},el('input',{type:'checkbox',checked:!desligados.has(g),onchange:e=>{ e.target.checked?desligados.delete(g):desligados.add(g); pinta(); }}),i,n,el('b',{textContent:g==='ruas'?'':num(conta[g])}))); }));
  const nomes=new Map(); for(const P of C.pecas) if(!['enfeites','agua'].includes(P.g)) nomes.set(P.n,(nomes.get(P.n)||0)+1);
  $('predios').replaceChildren(...[...nomes].sort((a,b)=>a[0].localeCompare(b[0])).map(([n,q])=>el('li',{},el('button',{ariaPressed:'false',onclick:()=>{ realce=realce===n?null:n; if(realce){ fecha(); const L=C.pecas.filter(P=>P.n===n); enquadra(Math.min(...L.map(P=>P.x0))-8,Math.min(...L.map(P=>P.y0))-8,Math.max(...L.map(P=>P.x1))+9,Math.max(...L.map(P=>P.y1))+9,12); } pinta(); }},el('span',{textContent:n}),el('span',{textContent:num(q)})))));
}
function somas(){ const s=new Map(); for(const P of C.pecas) if(P.conta) s.set(P.info.u,(s.get(P.info.u)||0)+P.conta); return [...s].map(([u,n])=>`${num(n)} ${u}`).join(', ')||'sem contagem'; }
function abre(v){ $('painel').classList.toggle('aberto',v); $('puxador').setAttribute('aria-expanded',v); } const fecha=()=>celular()&&abre(false);
$('puxador').onclick=()=>abre(!$('painel').classList.contains('aberto'));
const JEITO=['nomes','reguas','numeros-estoque'],lembra=()=>{ try{ localStorage.setItem('syx-jeito',JSON.stringify({modo:document.querySelector('[name=modo]:checked').value,...Object.fromEntries(JEITO.map(i=>[i,$(i).checked]))})); }catch{} pinta(); };
try{ const g=JSON.parse(localStorage.getItem('syx-jeito')); if(g){ for(const i of JEITO) if(i in g) $(i).checked=g[i]; const m=document.querySelector(`[name=modo][value="${g.modo}"]`); if(m) m.checked=true; } }catch{}
for(const i of JEITO) $(i).onchange=lembra; $('luz').onchange=pinta; document.querySelectorAll('[name=modo]').forEach(r=>r.onchange=lembra);
$('servico').onchange=()=>{ const s=serv.find(s=>s.n===$('servico').value); $('nota-servico').textContent=s&&s.dist.length?`A casa mais distante anda ${s.pior===Infinity?'sem achar caminho':s.pior+' passos'} e o alcance é ${s.alcance}. Verde está perto, amarelo está no limite e vermelho ficou de fora.`:''; if(s) fecha(); pinta(); };

// ---------- cidades ----------
const chave=()=>'syx-comentarios-'+atual.codigo; const guarda=()=>{ try{ localStorage.setItem(chave(),JSON.stringify(coments)); }catch{} };
const rotulo=()=>{ $('mudar').textContent=coments.length?`Pedir mudança, ${coments.length}`:'Pedir mudança'; };
async function carrega(c){
  const vez=++pedido; $('resumo-curto').textContent='Carregando'; 
  try{
    const partes=[]; for(const p of c.partes){ let t=p.texto; if(!t){ const r=await fetch('cidades/'+p.arquivo,{cache:'no-cache'}); if(!r.ok) throw Error('Não achei o texto desta cidade no site.'); t=await r.text(); } for(const q of await leTextos(t)) partes.push({...q,dx:p.dx||0,dy:p.dy||0}); }
    const N=monta(partes,D); N.pesquisa=c.pesquisa; N.luz=c.luz; if(c.rende) for(const P of N.pecas) P.vezes=c.rende[P.sala]; const S=servicos(N,D),T=confere(N,D,S),cod=await codigo(partes); if(vez!==pedido) return true;
    C=N; serv=S; testes=T; F=Fp=[]; C.tochas=tochas(C,D); C.faixas=[]; for(let y=0;y<C.H;y++) for(let x=0;x<C.W;){ const t=C.rua[y*C.W+x]; if(!t){ x++; continue; } let n=1; while(x+n<C.W&&C.rua[y*C.W+x+n]===t) n++; C.faixas.push([x,y,n,t]); x+=n; }
    atual={...c,codigo:cod,textos:partes.map(p=>p.texto),miras:partes.map(p=>!p.dx&&!p.dy?(c.trono===false?'no meio do lote':'no trono'):[p.dx&&`${Math.abs(p.dx)} a ${p.dx<0?'oeste':'leste'}`,p.dy&&`${Math.abs(p.dy)} ao ${p.dy<0?'norte':'sul'}`].filter(Boolean).join(' e ')+' do trono')}; ponto=ponto2=null; marcas=[]; realce=null; escolhido=-1; $('ficha').hidden=true; try{ coments=JSON.parse(localStorage.getItem(chave()))||[]; }catch{ coments=[]; }
    $('geral').value=''; F=fluxos(C,D,atual.estoque,pecaDe,rende); painel(); colar(); estoque(); rotulo(); toda(); document.title=c.nome+', Syx Cidades'; $('aprovar').disabled=$('mudar').disabled=false; return true;
  }catch(e){ if(vez!==pedido) return true; if(c.local) throw e; $('resumo-curto').textContent='Não abriu'; $('titulo').textContent='Esta cidade não abriu'; $('sobre').textContent=e.message; return false; }
}
function opcoes(){ const s=$('cidade'); s.replaceChildren(...lista.map(c=>el('option',{value:c.id,textContent:c.nome}))); if(atual) s.value=atual.id; }
$('cidade').onchange=e=>{ location.hash=e.target.value; };
addEventListener('hashchange',()=>{ const c=lista.find(c=>c.id===decodeURIComponent(location.hash.slice(1))); if(c&&c.id!==atual?.id){ $('cidade').value=c.id; carrega(c).catch(()=>{}); } });
$('abrir').onclick=()=>{ $('erro-abrir').textContent=''; $('d-abrir').showModal(); };
$('arquivos').onchange=async e=>{ const f=[...e.target.files]; if(!f.length) return; $('cola').value=(await Promise.all(f.map(a=>a.text()))).join('\n'); if(!$('nome-novo').value) $('nome-novo').value=f[0].name.replace(/\.txt$/i,'').slice(0,60); e.target.value=''; };
$('ver').onclick=async()=>{ const t=$('cola').value.trim(); $('erro-abrir').textContent=''; if(!t){ $('erro-abrir').textContent='Cole o texto primeiro.'; return; } $('ver').disabled=true;
  const c={id:'local',local:true,nome:$('nome-novo').value.trim()||'Cidade colada',autor:'',resumo:'Aberta só neste aparelho.',partes:[{texto:t}]};
  try{ await carrega(c); lista=[c,...lista.filter(x=>x.id!=='local')]; opcoes(); $('cidade').value='local'; history.replaceState(null,'','#local'); try{ localStorage.setItem('syx-local',JSON.stringify(c)); }catch{} $('cola').value=$('nome-novo').value=''; $('d-abrir').close(); }catch(e){ $('erro-abrir').textContent=e.message; } $('ver').disabled=false; };

// ---------- aprovar ou pedir mudança ----------
function mensagem(titulo,t,jogo){ $('t-mensagem').textContent=titulo; $('mensagem').value=t; $('copiado').textContent=''; $('jogo').hidden=$('com-guia').hidden=!jogo; $('jogo').replaceChildren(...(jogo?atual.textos:[]).map((x,i)=>el('button',{type:'button',className:'solto',textContent:atual.textos.length===1?'Copiar o texto para colar no jogo':`Copiar o texto ${i+1} do jogo, mira ${atual.miras[i]}`,onclick:()=>copia(x,'Texto do jogo copiado. No mod, aperte AREA e clique no livro.')}))); $('d-mensagem').showModal(); }
const situacao=()=>{ const f=testes.filter(t=>!t.ok&&!t.aviso); return f.length?`O site apontou estes problemas:\n${f.map(t=>'- '+t.t).join('\n')}`:'O site não apontou nenhum problema.'; };
const aprovo=()=>`Aprovo a cidade "${atual.nome}", código ${atual.codigo}. Pode seguir.\n${$('guia').checked?'Gere também o guia em PDF.':'Não gere o guia em PDF. O site basta.'}\n${situacao()}`;
$('aprovar').onclick=()=>{ $('guia').checked=false; mensagem('Cidade aprovada',aprovo(),true); }; $('guia').onchange=()=>{ $('mensagem').value=aprovo(); $('copiado').textContent=''; };
$('mudar').onclick=()=>{ $('erro-mudar').textContent=''; const L=()=>$('comentarios').replaceChildren(...coments.map((c,i)=>el('li',{},el('span',{textContent:`${i+1}. ${c.n}, ${onde(c.x,c.y)}. ${c.t}`}),el('button',{type:'button',textContent:'Apagar',onclick:()=>{ coments.splice(i,1); guarda(); rotulo(); L(); pinta(); }})))); L(); $('d-mudar').showModal(); };
$('montar').onclick=()=>{ const g=$('geral').value.trim(); if(!g&&!coments.length){ $('erro-mudar').textContent='Escreva um pedido ou comente um prédio no mapa.'; return; } $('d-mudar').close();
  mensagem('Pedido de mudança',[`Não aprovo ainda a cidade "${atual.nome}", código ${atual.codigo}. Quero estas mudanças:`,...(g?[g]:[]),...coments.map((c,i)=>`${i+1}. ${c.n}, ${onde(c.x,c.y)}: ${c.t}`),situacao(),'Refaça e me mostre a cidade nova no site antes de seguir.'].join('\n')); };
async function copia(t,ok){ try{ await navigator.clipboard.writeText(t); $('copiado').textContent=ok; }catch{ $('mensagem').value=t; $('mensagem').focus(); $('mensagem').select(); $('copiado').textContent='O navegador não deixou copiar. O texto está selecionado acima, copie por ele.'; } }
$('copiar').onclick=()=>copia($('mensagem').value,'Mensagem copiada.');

$('aprovar').disabled=$('mudar').disabled=true; mede(); document.fonts?.load('600 13px Inter').then(pinta);
try{
  [D,lista]=await Promise.all(['dados.json','cidades/lista.json'].map(async u=>{ const r=await fetch(u,{cache:'no-cache'}); if(!r.ok) throw Error(); return r.json(); }));
  $('versao').textContent=D.versao; try{ const l=JSON.parse(localStorage.getItem('syx-local')); if(l) lista.unshift(l); }catch{}
  const c=lista.find(c=>c.id===decodeURIComponent(location.hash.slice(1)))||lista.find(c=>!c.local); opcoes(); if(c){ $('cidade').value=c.id; await carrega(c); } else $('sobre').textContent='Ainda não há cidade publicada.';
}catch{ $('resumo-curto').textContent='O site não carregou'; $('titulo').textContent='O site não carregou'; $('sobre').textContent='Confira a internet e abra de novo.'; }
