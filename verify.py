"""Read-only, Python 3.10+, independent of game JS."""
import sys,json,itertools,hashlib,re
from pathlib import Path
from collections import deque
p=Path(__file__).resolve().parent
if not __debug__:raise SystemExit('Keep assertions enabled')
def read(q):return json.loads((p/q).read_bytes())
def levels(v):
 s=(p/v/'rules.cjs').read_text('utf8')
 rows=re.findall(r"rows:\['([0-2]{3})','([0-2]{3})','([0-2]{3})'\],orders:\['([0-2]{3})','([0-2]{3})','([0-2]{3})'\],budget:(\d+)",s)
 assert len(rows)==4
 return [(x[:3],x[3:6],int(x[6]))for x in rows]
def search(rows,goals):
 todo=deque([(rows,0)]);seen=set()
 while todo:
    r,cost=todo.popleft()
    if r in seen:continue
    seen.add(r)
    if not r:return cost,len(seen)
    for i,v in enumerate(r):
        if v==goals[3-len(r)]:todo.append((r[:i]+r[i+1:],cost))
        todo.append((r[:i]+(v[::-1],)+r[i+1:],cost+1))
        for j in range(i+1,len(r)):
            new=list(r);new[i]=r[j][0]+v[1:];new[j]=v[0]+r[j][1:]
            todo.append((tuple(new),cost+1))
 return None,len(seen)
def trace(run):
 assert not run['errors'] and run['outside']==run['overflow']==0
 assert len(run['events'])==54 and len(run['results'])==4
 events=run['events'];tag=lambda name:next(x for x in events if x['tag']==name)
 assert tag('wrong-first')['score']==-10 and tag('recover')['score']==tag('cancel')['moves']==0
 assert tag('keep')['moves']==1 and tag('reset')['moves']==0
 assert tag('equal-end')['moves']==tag('symmetric')['moves']==0
 assert tag('equal-end')['held'] is None
 assert events[-1]['stage']==1 and events[-1]['rows']==['012','120','201']
 for n,(start,orders,budget)in enumerate(levels('1.0.0')):
    log=[e for e in events if e['tag']=='route' and e['stage']==n+1]
    tray=list(start);moves=0;selected=None;done=0
    for event in log:
        a,b=re.fullmatch(r'\[data-act="(serve|flip|swap)"\]\[data-at="(\d)"\]',event['sel']).groups()
        i=int(b);assert 0<=i<len(tray)
        if a=='serve':
            assert tray.pop(i)==orders[done];done+=1
        elif a=='flip':
            assert tray[i]!=tray[i][::-1];tray[i]=tray[i][::-1];moves+=1
        elif selected is None:selected=i
        else:
            j=selected;assert i!=j and tray[i][0]!=tray[j][0]
            tray[i],tray[j]=tray[j][0]+tray[i][1:],tray[i][0]+tray[j][1:]
            selected=None;moves+=1
        assert event['rows']==tray and event['done']==done and event['wrong']==0 and event['moves']==moves
        assert event['score']==100*done-5*moves
    assert moves==budget and done==3 and not tray
    assert run['results'][n]['score']==300-5*moves
 assert sum(z['score']for z in run['results'])==1135
def check():
 members={}
 for line in (p/'SHA256.txt').read_text('utf8').splitlines():
    h,n=line.split('  ',1);f=(p/n).resolve()
    assert n not in members and f.is_relative_to(p) and hashlib.sha256(f.read_bytes()).hexdigest()==h,n
    members[n]=h
 issues=[json.loads(x)for x in (p/'issues.jsonl').read_text('utf8').splitlines()]
 assert [x['key']for x in issues]==['KD-01','KD-02','KD-03','KD-04']
 for x in issues:assert all(f in members for f in x['evidence']) and all(x[k]for k in ('version','scene','action','expect','seen','after'))
 for v in ['0.8.0','0.9.0','1.0.0']:
    actual=[]
    for j,(rows,orders,cap)in enumerate(levels(v)):
        assert sorted(''.join(rows))==sorted(''.join(orders))
        moves,seen=search(rows,orders);actual.append(moves)
        result=read(v+'/pilot.json')[j];assert result['moves']==moves and result['budget']==cap
        if moves is None:
            assert sorted(r[1]for r in rows)!=sorted(r[1]for r in orders) and seen==result['seen']
        else:assert moves<=cap
    assert actual==([None,1,None,None]if v=='0.8.0'else[1,2,4,6])
    print(v,'minimum changes',actual)
 for v in ['0.9.0','1.0.0']:
    test=read('data/probe-'+v+'.json');assert len(test['views'])==7 and not test['errors']and not test['external']
    assert all(a['width']==a['doc']for a in test['views'])
    assert [a['width']for a in test['actions']]==[1366,390]
    for row in test['actions']:
        samples={r['label']:r for r in row['seq']}
        assert samples['initial']['items']==samples['wrong-first']['items']==['012','120','201']
        assert samples['wrong-first']['wrong']==1 and samples['wrong-first']['score']==('0 分'if v=='0.9.0'else'-10 分')
        assert samples['new']['items']==samples['palindrome']['items']==['101','202','010']
        assert samples['palindrome']['moves']==(1 if v=='0.9.0'else 0)
        assert samples['clear']['score']=='295 分'
 log=read('data/replay.json');assert [t['width']for t in log['runs']]==[1366,390,320]
 for t in log['runs']:trace(t)
 print('PASS 4 issues / 3 builds / 14 view checks / 162 actions / 36 servings / 1135 per run')
if __name__=='__main__':check()
