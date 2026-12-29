"""Refresh one Pokémon's prices from TCGCSV (daily mirror of TCGplayer prices).
usage: python update.py site/scyther
Also fills missing days of history from the daily archives, a few per run."""
import sys,os,json,io,time,datetime as D,urllib.request,tempfile
from concurrent.futures import ThreadPoolExecutor
UA={"User-Agent":"CardPriceTracker/1.0"}
def get(u):
    for i in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except Exception as e:
            err=e
            if getattr(e,"code",0)==429: break
            time.sleep(2*(i+1))
    raise err
def pick(rows,want):
    r={}
    for q in rows:
        k=f"{q['productId']}|{q['subTypeName']}"
        if k in want: r[k]=[q["lowPrice"],q["marketPrice"]]
    return r
def archive(a):
    d,groups,want=a
    try:
        import py7zr
        with tempfile.TemporaryDirectory() as t:
            with py7zr.SevenZipFile(io.BytesIO(get(f"https://tcgcsv.com/archive/tcgplayer/prices-{d}.ppmd.7z"))) as z:
                names=set(z.getnames()); z.extract(t,targets=[n for n in (f"{d}/{g}/prices" for g in groups) if n in names])
            r={}
            for g in groups:
                p=os.path.join(t,d,*g.split("/"),"prices")
                if os.path.isfile(p): r.update(pick(json.load(open(p,encoding="utf8"))["results"],want))
        return d,r
    except Exception as e: return d,repr(e)[:150]
def main():
    site=sys.argv[1]; cards=json.load(open(f"{site}/cards.json",encoding="utf8"))
    want={v["key"] for c in cards for v in c["variants"]}; groups=sorted({f"{c['cat']}/{c['groupId']}" for c in cards})
    pf=f"{site}/prices.json"; P=json.load(open(pf)) if os.path.exists(pf) else {"updated":"","days":{}}
    stamp=get("https://tcgcsv.com/last-updated.txt").decode().strip(); today=stamp[:10]; T=D.date.fromisoformat(today)
    with ThreadPoolExecutor(4) as ex: res=list(ex.map(lambda g:json.loads(get(f"https://tcgcsv.com/tcgplayer/{g}/prices"))["results"],groups))
    now={}
    for r in res: now.update(pick(r,want))
    if len(now)<len(want)*.7: sys.exit(f"ABORT: only {len(now)} of {len(want)} prices came back; nothing saved")
    P["days"][today]=now; P["updated"]=stamp
    full=set(P.get("full",[])); full.add(today)   # days fetched since the feature cards were added; other days get topped up
    need=[(T-D.timedelta(i)).isoformat() for i in range(1,31)]
    if True:
        sun=T-D.timedelta((T.weekday()+1)%7); need+=[(sun-D.timedelta(7*i)).isoformat() for i in range(5,52)]
        y,m=2024,3
        while D.date(y,m,1)<T-D.timedelta(365): need.append(f"{y}-{m:02}-01"); y,m=(y,m+1) if m<12 else (y+1,1)
        need.append("2024-02-08")
    seen=set(P.get("nodata",[])); redo=[d for d in P["days"] if d not in full]; need=[d for d in need if d not in P["days"] and d not in seen]+redo
    # last week first, then dates spread evenly over the whole range, so long-term charts fill in quickly
    old=sorted(d for d in need if d<(T-D.timedelta(7)).isoformat()); spread=[]
    for step in (12,6,3,1): spread+=[d for d in old[::step] if d not in spread]
    first=[(T-D.timedelta(n)).isoformat() for n in (30,7)]; need=[d for d in first if d in need]+[d for d in spread if d not in first]+[d for d in need if d not in old and d not in first]; bad=[]; filled=0; t0=time.time()
    # Gentle on the free service: one archive at a time, stop at the first refusal or after the time budget.
    # Whatever is left is picked up by later runs.
    budget=int(os.environ.get("BACKFILL_SECONDS","45"))
    for d in need:
        if time.time()-t0>budget: break
        _,r=archive((d,groups,want))
        if isinstance(r,dict):
            P["days"][d]={**P["days"].get(d,{}),**r}; full.add(d); filled+=1
        else:
            bad.append((d,r))
            if "429" in r: break
        time.sleep(1)
    # keep daily points for 60 days, then one per week, so the file stays small
    keep={}; wk=set()
    for d in sorted(P["days"]):
        dt=D.date.fromisoformat(d); w=(dt+D.timedelta(1)).isocalendar()[:2]
        if (T-dt).days<=60 or w not in wk: keep[d]=P["days"][d]; wk.add(w)
    P["days"]=keep; P["full"]=sorted(full&set(keep))
    tmp=pf+".tmp"; json.dump(P,open(tmp,"w"),separators=(",",":")); os.replace(tmp,pf)
    print(f"OK {stamp}: {len(now)}/{len(want)} prices, {len(keep)} days of history, filled {filled}, still missing {len(need)-filled}, problems {bad}")
if __name__=="__main__": main()
