"""Refresh card prices from TCGCSV (daily mirror of TCGplayer prices).
usage: python update.py site/scyther site/raikou ...
TCGCSV took its archive of past prices down around 2027-01-01, so history now grows by one day per run.
If the archive returns, set BACKFILL_SECONDS to fill missing days; each archive is downloaded once and shared."""
import sys,os,json,io,time,datetime as D,urllib.request,tempfile
from concurrent.futures import ThreadPoolExecutor
UA={"User-Agent":"CardPriceTracker/1.0"}
def get(u):
    for i in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except Exception as e:
            err=e
            if getattr(e,"code",0) in (403,429): break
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
def wanted(P,T):
    """Dates this folder still needs, most useful first."""
    need=[(T-D.timedelta(i)).isoformat() for i in range(1,31)]
    sun=T-D.timedelta((T.weekday()+1)%7); need+=[(sun-D.timedelta(7*i)).isoformat() for i in range(5,52)]
    y,m=2024,3
    while D.date(y,m,1)<T-D.timedelta(365): need.append(f"{y}-{m:02}-01"); y,m=(y,m+1) if m<12 else (y+1,1)
    need.append("2024-02-08")
    full=set(P.get("full",[])); seen=set(P.get("nodata",[]))   # days outside "full" were fetched before cards were added, so they get topped up
    need=[d for d in need if d not in P["days"] and d not in seen]+[d for d in P["days"] if d not in full]
    # last week first, then dates spread evenly over the whole range, so long-term charts fill in quickly
    old=sorted(d for d in need if d<(T-D.timedelta(7)).isoformat()); spread=[]
    for step in (12,6,3,1): spread+=[d for d in old[::step] if d not in spread]
    first=[(T-D.timedelta(n)).isoformat() for n in (30,7)]
    return [d for d in first if d in need]+[d for d in spread if d not in first]+[d for d in need if d not in old and d not in first]
def main():
    S=[]
    for site in sys.argv[1:]:
        cards=json.load(open(f"{site}/cards.json",encoding="utf8")); pf=f"{site}/prices.json"
        S.append(dict(site=site,pf=pf,want={v["key"] for c in cards for v in c["variants"]},groups={f"{c['cat']}/{c['groupId']}" for c in cards},P=json.load(open(pf)) if os.path.exists(pf) else {"updated":"","days":{}}))
    stamp=get("https://tcgcsv.com/last-updated.txt").decode().strip(); today=stamp[:10]; T=D.date.fromisoformat(today)
    def current(g):
        try: return g,json.loads(get(f"https://tcgcsv.com/tcgplayer/{g}/prices"))["results"]
        except Exception as e: print(f"set {g} didn't load: {e!r}"[:200]); return g,None
    with ThreadPoolExecutor(4) as ex: res=dict(ex.map(current,sorted(set().union(*(s["groups"] for s in S)))))
    failed=False; ok=[]
    for s in S:
        now={}
        for g in s["groups"]: now.update(pick(res[g] or [],s["want"]))
        if any(res[g] is None for g in s["groups"]) or len(now)<len(s["want"])*.7:
            print(f"::error::{s['site']} prices were not updated: {len(now)} of {len(s['want'])} came back, {sum(res[g] is None for g in s['groups'])} sets didn't load"); failed=True; continue
        s["P"]["days"][today]=now; s["P"]["updated"]=stamp; s["now"]=len(now); s["filled"]=0
        s["P"]["full"]=sorted(set(s["P"].get("full",[]))|{today}); s["need"]=wanted(s["P"],T); ok.append(s)
    # Dates that the most folders are missing come first, so newer folders catch up.
    rank={}
    for s in ok:
        for i,d in enumerate(s["need"]): n,r=rank.get(d,(0,i)); rank[d]=(n+1,min(r,i))
    bad=[]; t0=time.time(); budget=int(os.environ.get("BACKFILL_SECONDS","0"))
    # Gentle on the free service: one archive at a time, stop at the first refusal or after the time budget.
    # Whatever is left is picked up by later runs.
    for d in sorted(rank,key=lambda d:(-rank[d][0],rank[d][1],d)):
        if time.time()-t0>=budget: break
        users=[s for s in ok if d in s["need"]]
        _,r=archive((d,sorted(set().union(*(s["groups"] for s in users))),set().union(*(s["want"] for s in users))))
        if isinstance(r,dict):
            for s in users:
                s["P"]["days"][d]={**s["P"]["days"].get(d,{}),**{k:v for k,v in r.items() if k in s["want"]}}; s["P"]["full"].append(d); s["filled"]+=1
        else:
            bad.append((d,r))
            if "429" in r or "403" in r: break
        time.sleep(1)
    for s in ok:
        # keep daily points for 60 days, then one per week, so the file stays small
        P=s["P"]; keep={}; wk=set()
        for d in sorted(P["days"]):
            dt=D.date.fromisoformat(d); w=(dt+D.timedelta(1)).isocalendar()[:2]
            if (T-dt).days<=60 or w not in wk: keep[d]=P["days"][d]; wk.add(w)
        P["days"]=keep; P["full"]=sorted(set(P["full"])&set(keep))
        tmp=s["pf"]+".tmp"; json.dump(P,open(tmp,"w"),separators=(",",":")); os.replace(tmp,s["pf"])
        print(f"OK {s['site']} {stamp}: {s['now']}/{len(s['want'])} prices, {len(keep)} days of history, filled {s['filled']}, still missing {len(s['need'])-s['filled']}")
    print("archive problems:",bad)
    if failed: sys.exit(1)
if __name__=="__main__": main()
