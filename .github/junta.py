"""Junta no main as cidades de um ramo. Recusa o ramo que mexe em qualquer outra coisa."""
import json, re, subprocess, sys
def git(*a, erro=True):
    r=subprocess.run(['git',*a],capture_output=True,text=True)
    if r.returncode and erro: sys.exit(f'git {a[0]} falhou. {r.stderr}')
    return r.stdout
ramo='origin/'+sys.argv[1]; base=git('merge-base','HEAD',ramo).strip(); LISTA='cidades/lista.json'
lista=lambda c:json.loads(git('show',f'{c}:{LISTA}'))
textos=set()
for l in git('diff','--no-renames','--name-status',base,ramo).splitlines():
    s,f=l.split('\t')
    if s not in 'AM' or not re.fullmatch(r'cidades/(lista\.json|[a-z0-9-]+-\d+\.txt)',f): sys.exit(f'Recusado. O ramo só pode pôr cidades, e mexe em {f}.')
    if f!=LISTA: textos.add(f)
antes={c['id']:c for c in lista(base)}; novas=[]; donos=set()
for c in lista(ramo):
    arqs={'cidades/'+p['arquivo'] for p in c['partes']}
    if c==antes.get(c['id']) and not arqs&textos: continue
    if not re.fullmatch(r'[a-z0-9-]+',c['id']) or not c['nome'] or not c['partes']: sys.exit('Recusado. Cidade sem id, nome ou texto.')
    for f in arqs:
        if not re.fullmatch('cidades/'+re.escape(c['id'])+r'-\d+\.txt',f) or not re.fullmatch(r'SYX:BB\[[^\]]*\]:[A-Za-z0-9+/=\s]+',git('show',f'{ramo}:{f}').strip()): sys.exit(f'Recusado. {f} não é o texto da cidade {c["id"]}.')
    donos|=arqs; novas.append(c)
if textos-donos: sys.exit(f'Recusado. Textos sem cidade na lista {sorted(textos-donos)}.')
if not novas: sys.exit('Recusado. O ramo não traz cidade nova.')
ids={c['id'] for c in novas}; final=novas+[c for c in lista('HEAD') if c['id'] not in ids]
git('config','user.name','github-actions[bot]'); git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com')
git('merge','--no-ff','--no-commit',ramo,erro=False)  # a lista pode divergir, e ela é refeita logo abaixo
for f in donos: git('checkout',ramo,'--',f)
open(LISTA,'w',encoding='utf-8',newline='\n').write(json.dumps(final,ensure_ascii=False,indent=1)+'\n'); git('add','cidades')
git('commit','-m','Publica '+', '.join(c['nome'] for c in novas)); print('Publicada', ', '.join(sorted(ids)))
