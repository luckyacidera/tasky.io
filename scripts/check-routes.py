from pathlib import Path
import re, json
root=Path(__file__).resolve().parents[1]
controllers=root/'server/TaskManagerBackend/Controllers'
routes=[]
for f in controllers.glob('*.cs'):
 name=f.stem.replace('Controller','')
 text=f.read_text(encoding='utf-8-sig')
 for m in re.finditer(r'\[Http(Get|Post|Patch|Put|Delete)(?:\(\s*"([^\"]*)"[^)]*\))?\]',text):
  verb=m.group(1).upper(); path=m.group(2) or ''
  route='/api/'+name+('/'+path if path else '')
  pattern='^'+re.sub(r'\\\{[^}]+\\\}',r'[^/]+',re.escape(route))+'$'
  routes.append((verb,route,re.compile(pattern,re.I)))
found=[];missing=[]
for f in (root/'client/src').rglob('*'):
 if f.suffix not in ['.tsx','.ts']: continue
 text=f.read_text()
 for m in re.finditer(r'api\.(get|post|patch|put|delete)\s*(?:<[^>]*>)?\s*\(\s*([`\'\"])([^\n]+?)\2',text):
  verb=m.group(1).upper();path=m.group(3)
  if not path.startswith('/api/'):path='/api'+path
  path=re.sub(r'\$\{[^}]+\}','123',path)
  matching=[r for r in routes if verb==r[0] and r[2].match(path)]
  item=f'{verb} {path:60} [{f.relative_to(root)}]'
  (found if matching else missing).append(item)
print('HTTP controller routes:',len(routes))
print('Static frontend HTTP call sites:',len(found)+len(missing))
print('Static route matches:',len(found))
print('Static route mismatches:',len(missing))
for item in missing: print('MISSING:',item)
if missing:raise SystemExit(1)
