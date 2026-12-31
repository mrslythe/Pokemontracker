"use strict";
const $=i=>document.getElementById(i),E=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt()+";"),U=encodeURIComponent;
const M=v=>v==null?"–":"$"+v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}),D=(s,o)=>new Date(s+"T12:00").toLocaleDateString("en-US",o||{month:"short",day:"numeric",year:"numeric"});
let L=[],P={days:{}},days=[],own=new Map,db=null,cat="All",R=30,K="",user=null;
const slug=k=>k.replace(/[^a-z0-9]+/gi,"-").toLowerCase();
const EB="https://www.ebay.com/sch/i.html?_nkw=",nm="&Graded=No&Card%2520Condition=Near%2520Mint%2520or%2520Better%7CLightly%2520Played%2520%2528Excellent%2529&_dcat=183454";
const fq=c=>{const n=c.name.replace(", jumbo","").toLowerCase();return c.kind=="vintage"?(c.set.startsWith("Topps")?K+" topps":c.lang=="JP"&&K=="scyther"?K+" japanese":K):c.lang=="JP"?n+" japanese":c.kind=="card"&&c.year<2004?n+" "+c.set.replace(/ and /," ").replace("Wizards Black Star ","").toLowerCase():n};
const shop=c=>({fb:"https://www.facebook.com/marketplace/search/?query="+U(c.q+(/pokemon/.test(c.q)?"":" pokemon")),fan:"https://www.fanaticscollect.com/marketplace?q="+U(fq(c))+"&type=FIXED",bu:c.jq?"https://buyee.jp/item/search/query/"+U(c.jq)+"?sort=bidorbuy&order=a":"",tcg:`https://www.tcgplayer.com/product/${c.id}?Language=${c.lang=="JP"?"Japanese":"English"}&Condition=Near+Mint|Lightly+Played${c.feed=="Unpriced"||c.mkt==null&&c.low==null?"":"&Printing="+U(c.feed).replace(/%20/g,"+")}&page=1`,
 ebay:EB+U(c.ebay)+(c.loose?"&LH_BIN=1&_sop=15":"&_sacat=183454&LH_BIN=1&_sop=15"+nm),sold:EB+U(c.ebay)+(c.loose?"&LH_Sold=1&LH_Complete=1&_sop=13":"&_sacat=183454&LH_Sold=1&LH_Complete=1&_sop=13"+nm),
 vinted:"https://www.vinted.com/catalog?search_text="+U(c.q)+"&order=price_low_to_high",mercari:"https://www.mercari.com/search/?keyword="+U(c.q)+"&sortBy=3",pc:"https://www.pricecharting.com/search-products?type=prices&q="+U(c.q)});
const A=(u,t,k="")=>`<a class="${k}" href="${E(u)}" target="_blank" rel="noopener">${E(t)}</a>`;
const back=n=>{const d=new Date(days.at(-1)+"T12:00Z");d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10)};
const from=n=>{const t=back(n);return days.filter(d=>d<=t).at(-1)||days[0]};
function chg(c,n){const a=P.days[from(n)]?.[c.key]?.[1],b=c.mkt;return a&&b?{pct:(b-a)/a*100,abs:b-a}:null}
const arrow=x=>!x?"":Math.abs(x.pct)<.5?"No change":`<span class="${x.pct>0?"up":"down"}">${x.pct>0?"▲":"▼"} ${Math.abs(x.pct).toFixed(x.pct<10&&x.pct>-10?1:0)}%</span>`;
const paidOf=c=>own.get(slug(c.key))?.paid??null;
const gain=(paid,now)=>{const d=now-paid;return Math.abs(d)<.005?"No change":`<span class="${d>0?"up":"down"}">${d>0?"▲":"▼"} ${M(Math.abs(d))}${paid>0?` (${Math.abs(d/paid*100).toFixed(Math.abs(d/paid)<.1?1:0)}%)`:""}</span>`};
const gainText=c=>{const p=paidOf(c);return p==null?"":c.mkt==null?"No market price to compare":gain(p,c.mkt)+(Math.abs(c.mkt-p)<.005?"":" since you bought it")};
const money=v=>{v=v.trim().replace(/[$\s]/g,"");v=/^\d+,\d{1,2}$/.test(v)?v.replace(",","."):v.replace(/,(?=\d{3})/g,"");return /^(\d+\.?\d*|\.\d+)$/.test(v)&&+v<1e7?Math.round(v*100)/100:NaN};
let I={};const pic=c=>!I[c.id]?`<div class="no">No picture available</div>`:`<img loading="lazy" src="${I[c.id]}" alt="${E(c.name+", "+c.set+", "+c.print)}">`;
const under=c=>c.low!=null&&c.mkt?(c.mkt-c.low)/c.mkt*100:0;
function tile(c){const s=shop(c),u=under(c),o=own.has(slug(c.key));
return `<article class="card ${o?"own":""}" data-k="${E(c.key)}"><button class="pic" data-open="${E(c.key)}" aria-label="Price history for ${E(c.name+" "+c.set+" "+c.print)}">${pic(c)}</button><div><h3>${E(c.name)}</h3><div class="sub">${E(c.set)}, ${c.year}<br>${E([c.num,c.lang=="JP"?"Japanese":"English",c.rarity].filter(Boolean).join(" · "))}</div><div class="tag">${E(c.print)}</div>
${c.note?`<div class="sub">${E(c.note)}</div>`:""}${c.low==null&&c.mkt==null?`<div class="sub" style="margin:8px 0 6px">No market price is tracked for this one. Check the shops for current listings.</div>`:`<div class="pr"><div><b>${M(c.low)}</b><span>${c.low==null?"None listed":"Lowest listed"}</span></div><div><b>${M(c.mkt)}</b><span>Market ${arrow(chg(c,R0))}</span></div></div>`}
${u>=50?`<div class="sub">${u.toFixed(0)}% under market, so check its condition</div>`:""}
<div class="buy">${c.loose?A(s.ebay,"eBay","main"):A(s.tcg,"TCGplayer","main")+A(s.ebay,"eBay")}${A(s.vinted,"Vinted")}${A(s.mercari,"Mercari")}${s.bu?A(s.bu,"Buyee (Japan)"):""}${A(s.fb,"Facebook")}${A(s.fan,"Fanatics Collect")}</div>
<label class="chk"><input type="checkbox" data-own="${E(c.key)}" ${o?"checked":""} ${db?"":"disabled"}>I own this</label>
<div class="paid" ${o?"":"hidden"}><label>I paid $<input type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" data-paid="${E(c.key)}" aria-label="Price you paid for ${E(c.name+" "+c.set+" "+c.print)}, in dollars" value="${paidOf(c)==null?"":paidOf(c).toFixed(2)}"></label><span data-gain aria-live="polite">${gainText(c)}</span></div></div></article>`}
const R0=30;
function stats(){const need=L.filter(c=>!own.has(slug(c.key))),sum=(a,f)=>a.reduce((t,c)=>t+(c[f]||0),0);
$("stats").innerHTML=`<div><b>${L.length-need.length} of ${L.length}</b>owned</div><div><b>${M(sum(need,"low"))}</b>lowest listings, cards you need</div><div><b>${M(sum(need,"mkt"))}</b>market price, cards you need</div>`;
const b=bought(),d=b.now-b.paid;if(b.n)$("stats").innerHTML+=`<div><b>${Math.abs(d)<.005?"Even":(d>0?"Up ":"Down ")+M(Math.abs(d))}</b>paid ${M(b.paid)}, now worth ${M(b.now)}</div>`}
function bought(){const all=L.filter(c=>paidOf(c)!=null),a=all.filter(c=>c.mkt!=null);return{all,n:a.length,paid:a.reduce((t,c)=>t+paidOf(c),0),now:a.reduce((t,c)=>t+c.mkt,0)}}
function mine(){const b=bought(),skip=b.all.length-b.n,diff=c=>c.mkt==null?-Infinity:c.mkt-paidOf(c);
$("mine").innerHTML=`<h2>What you paid</h2>`+(!b.all.length?`<p class="note">On the Cards page, tick "I own this" and enter what you paid. Your gains and losses will show here.</p>`:`<p>${b.n?`You paid ${M(b.paid)}. The market price is now ${M(b.now)}. ${gain(b.paid,b.now)}`:""}</p><p class="note">Market prices are for Near Mint cards, so a worn or graded card may be worth a different amount.${skip?` ${skip} ${skip==1?"card has":"cards have"} no market price and ${skip==1?"isn't":"aren't"} in the total.`:""}</p>`+b.all.sort((x,y)=>{const m=diff(x),n=diff(y);return m==n?0:n-m}).map(c=>`<button class="mv" data-open="${E(c.key)}">${I[c.id]?`<img loading="lazy" src="${I[c.id]}" alt="">`:"<span></span>"}<span><b>${E(c.name)}</b><br><span class="sub">${E(c.set+", "+c.print+(c.lang=="JP"?", Japanese":""))}<br>Paid ${M(paidOf(c))}</span></span><span class="r"><b>${M(c.mkt)}</b><br>${c.mkt==null?"No market price":gain(paidOf(c),c.mkt)}</span></button>`).join(""))}
function cards(){const q=$("find").value.toLowerCase().split(/\s+/).filter(Boolean),l=$("lang").value,kd=$("kind").value,s=$("show").value,o=$("sort").value;
let a=L.filter(c=>(!l||c.lang==l)&&(!kd||c.kind==kd)&&q.every(w=>c.hay.includes(w))&&(!s||(s=="deal"?c.low!=null&&c.mkt&&c.low<c.mkt:(s=="own")==own.has(slug(c.key)))));
const g=(f,d)=>a.sort((x,y)=>{const m=f(x),n=f(y);return m==null?1:n==null?-1:d*(m-n)});
if(o=="new")a.reverse();if(o=="low")g(c=>c.low,1);if(o=="high")g(c=>c.mkt,-1);if(o=="up")g(c=>chg(c,R0)?.pct,-1);if(o=="down")g(c=>chg(c,R0)?.pct,1);
$("count").textContent=a.length?`${a.length} printings. Each version, such as reverse holo or 1st Edition, counts separately.`:"No cards match. Clear the search or change the filters.";$("grid").innerHTML=a.map(tile).join("");
try{localStorage["filters:"+K]=JSON.stringify([$("find").value,l,s,o,kd])}catch{}}
const ros=new WeakMap;
function plot(el,pts,extra){ // one line, so no legend; the heading names it
 const draw=()=>{const W=el.clientWidth;if(!W)return;const H=230,l=58,r=14,t=26,b=28,xs=pts.map(p=>+new Date(p[0]+"T12:00")),ys=pts.map(p=>p[1]);let lo=Math.min(...ys),hi=Math.max(...ys),pad=(hi-lo)*.12||hi*.1||1;lo=Math.max(0,lo-pad);hi+=pad;
 const X=v=>l+(xs.at(-1)==xs[0]?.5:(v-xs[0])/(xs.at(-1)-xs[0]))*(W-l-r),Y=v=>H-b-(v-lo)/(hi-lo)*(H-b-t),f=v=>hi>=1000?"$"+Math.round(v).toLocaleString("en-US"):M(v);
 el.innerHTML=`<svg role="img" aria-label="Market price from ${f(ys[0])} on ${D(pts[0][0])} to ${f(ys.at(-1))} on ${D(pts.at(-1)[0])}">${[0,1,2].map(i=>{const v=lo+(hi-lo)*(.08+.42*i);return `<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end">${f(v)}</text>`}).join("")}<text x="${l}" y="${H-6}">${D(pts[0][0])}</text><text x="${W-r}" y="${H-6}" text-anchor="end">${D(pts.at(-1)[0])}</text><polyline fill="none" stroke="var(--deep)" stroke-width="2" stroke-linejoin="round" points="${xs.map((x,i)=>X(x)+","+Y(ys[i])).join(" ")}"/><g></g><circle cx="${X(xs.at(-1))}" cy="${Y(ys.at(-1))}" r="4.5" fill="var(--deep)" stroke="var(--bg)" stroke-width="2"/></svg><div class="tip" hidden></div>`;
 const sv=el.firstChild,tip=el.lastChild,g=sv.querySelector("g");
 sv.onpointermove=e=>{const px=e.clientX-sv.getBoundingClientRect().left;let i=0;xs.forEach((x,j)=>{if(Math.abs(X(x)-px)<Math.abs(X(xs[i])-px))i=j});g.innerHTML=`<line x1="${X(xs[i])}" x2="${X(xs[i])}" y1="${t}" y2="${H-b}" stroke="var(--soft)"/><circle cx="${X(xs[i])}" cy="${Y(ys[i])}" r="4.5" fill="var(--deep)"/>`;tip.hidden=false;tip.textContent=`${D(pts[i][0])}: ${M(ys[i])}${extra?extra(pts[i]):""}`;tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,X(xs[i])-tip.offsetWidth/2))+"px"};
 sv.onpointerleave=()=>{tip.hidden=true;g.innerHTML=""}};
 ros.get(el)?.disconnect();if(pts.length<2){el.innerHTML=`<p class="note">Not enough recorded prices for a chart yet.</p>`;return}
 const ro=new ResizeObserver(draw);ro.observe(el);ros.set(el,ro)}
const seg=n=>[[7,"Week"],[30,"Month"],[365,"Year"],[9999,"All"]].map(([v,t])=>`<button data-r="${v}" aria-pressed="${v==n}">${t}</button>`).join("");
function open(k,n=9999){const c=L.find(x=>x.key==k),s=shop(c),f=from(n),pts=days.filter(d=>d>=f&&P.days[d][k]?.[1]!=null).map(d=>[d,P.days[d][k][1],P.days[d][k][0]]);
$("dlg").innerHTML=`<div class="top"><div><h2>${E(c.name)}</h2><p>${E([c.set,c.num,c.print,c.year].filter(Boolean).join(" · "))}</p></div><button id="shut">Close</button></div>
<div class="pr" style="margin-top:14px"><div><b>${M(c.low)}</b><span>Lowest listed, any condition</span></div><div><b>${M(c.mkt)}</b><span>Market, Near Mint</span></div>${paidOf(c)==null?"":`<div><b>${M(paidOf(c))}</b><span>You paid ${c.mkt==null?"":gain(paidOf(c),c.mkt)}</span></div>`}</div><div class="seg">${seg(n)}</div><div class="plot" id="one"></div>
<div class="buy" style="margin-top:14px">${c.loose?A(s.ebay,"eBay","main"):A(s.tcg,"TCGplayer","main")+A(s.ebay,"eBay")}${A(s.vinted,"Vinted")}${A(s.mercari,"Mercari")}${s.bu?A(s.bu,"Buyee (Japan)"):""}${A(s.fb,"Facebook")}${A(s.fan,"Fanatics Collect")}${A(s.sold,"eBay sold prices")}${A(s.pc,"Graded prices")}</div><p class="note">Market price history from TCGplayer. eBay and TCGplayer links are filtered to Near Mint and Lightly Played. On Vinted, Mercari and Facebook, check the photos. Facebook shows sellers near you once you sign in. Buyee orders from auctions in Japan, so add its fees and shipping. Fanatics Collect is mostly graded cards, and shows the closest matches rather than one exact card.</p>`;
if(!$("dlg").open)$("dlg").showModal();plot($("one"),pts,p=>p[2]!=null?`, lowest ${M(p[2])}`:"");$("shut").onclick=()=>$("dlg").close();$("dlg").querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>open(k,+b.dataset.r))}
function prices(){const f=from(R),win=days.filter(d=>d>=f),fix=L.filter(c=>P.days[f][c.key]?.[1]!=null&&c.mkt!=null),last={};
const pts=win.map(d=>[d,fix.reduce((t,c)=>t+(last[c.key]=P.days[d][c.key]?.[1]??last[c.key]),0)]);const a=pts[0]?.[1],b=pts.at(-1)?.[1],p=(b-a)/a*100;
$("ptitle").textContent=pts.length<2?"Market value of the collection":Math.abs(p)<.5?`The collection is steady at ${M(b)}`:`The collection is ${p>0?"up":"down"} ${Math.abs(p).toFixed(1)}% to ${M(b)}`;
$("psub").textContent=`Since ${D(f)}, across the ${fix.length} printings that had a market price on both dates.`;$("range").innerHTML=seg(R);plot($("total"),pts);mine();
const mv=fix.map(c=>({c,x:chg(c,R)})).filter(m=>m.c.mkt>=1&&Math.abs(m.x.pct)>=.5).sort((m,n)=>n.x.pct-m.x.pct),row=({c,x})=>`<button class="mv" data-open="${E(c.key)}">${I[c.id]?`<img loading="lazy" src="${I[c.id]}" alt="">`:"<span></span>"}<span><b>${E(c.name)}</b><br><span class="sub">${E(c.set+", "+c.print+(c.lang=="JP"?", Japanese":""))}</span></span><span class="r"><b>${M(c.mkt)}</b><br>${arrow(x)}</span></button>`;
$("ups").innerHTML=mv.filter(m=>m.x.pct>0).slice(0,8).map(row).join("")||`<p class="note">Nothing over $1 has risen in this period.</p>`;$("downs").innerHTML=mv.filter(m=>m.x.pct<0).reverse().slice(0,8).map(row).join("")||`<p class="note">Nothing over $1 has fallen in this period.</p>`;
$("tbl").innerHTML=`<thead><tr><th>Card</th><th>${D(f)}</th><th>Now</th><th>Change</th></tr></thead><tbody>${fix.map(c=>`<tr><td>${E(`${c.name}, ${c.set}, ${c.print}${c.lang=="JP"?" (JP)":""}`)}</td><td>${M(P.days[f][c.key][1])}</td><td>${M(c.mkt)}</td><td>${arrow(chg(c,R))}</td></tr>`).join("")}</tbody>`}
const MER=()=>MONS[K].merch||[];
function merch(){$("mcat").innerHTML=["All",...new Set(MER().map(m=>m[0]))].map(c=>`<button data-c="${c}" aria-pressed="${c==cat}">${c}</button>`).join("");
$("mgrid").innerHTML=MER().filter(m=>cat=="All"||m[0]==cat).map(([c,n,p,s,u,t,k])=>`<article class="m"><h3>${E(n)}</h3><div><b class="p">${E(p)}</b>${k?` <span class="${k=="Sold out"?"down":"up"}">${k}</span>`:""}</div><p class="sub">${E(t)}</p><div class="buy">${A(u,"See it at "+s)}</div></article>`).join("")}
const SECT={cards:"Cards",prices:"Price moves",merch:"Merch"},sects=()=>Object.keys(SECT).filter(v=>v!="merch"||MONS[K].merch);
function route(){const[m,v]=location.hash.slice(1).split("/"),mon=MONS[m]?m:K||localStorage.mon||"scyther";if(mon!=K)return show(MONS[mon]?mon:"scyther",v);section(v)}
function section(v){const h=sects().includes(v)?v:"cards";for(const s in SECT)$("v-"+s).hidden=s!=h;$("subs").innerHTML=sects().map(s=>`<a href="#${K}/${s}" ${s==h?'aria-current="page"':""}>${SECT[s]}</a>`).join("");if(h=="prices"&&days.length)prices()}
addEventListener("hashchange",()=>{route();const y=document.querySelector("header").offsetTop+document.querySelector("header").offsetHeight;if(scrollY>y)scrollTo(0,y)});
document.addEventListener("click",e=>{const t=e.target.closest("[data-open],#range [data-r],[data-c]");if(!t)return;if(t.dataset.open)open(t.dataset.open);else if(t.dataset.c){cat=t.dataset.c;merch()}else{R=+t.dataset.r;prices()}});
$("dlg").onclick=e=>{if(e.target==$("dlg"))$("dlg").close()};
const was={},line={},turn=(s,f)=>line.last=(line.last||Promise.resolve()).catch(()=>{}).then(f); // one save at a time, so quick clicks can't overwrite each other
document.addEventListener("change",async e=>{const i=e.target,k=i.dataset?.paid;if(!k)return;const s=slug(k),out=i.closest(".paid").querySelector("[data-gain]"),txt=i.value.trim(),v=txt?money(txt):null;
if(Number.isNaN(v)){i.setAttribute("aria-invalid","true");out.textContent="Enter a price like 12.50";return}i.removeAttribute("aria-invalid");
const store=db;try{await turn(s,async()=>{const o=own.get(s);if(!o||(o.paid??null)===v)return;const n={...o};delete n.paid;if(v!=null)n.paid=v;await store.set(s,n)});if(document.activeElement!=i&&i.value.trim()==txt)i.value=v==null?"":v.toFixed(2);out.innerHTML=gainText(L.find(c=>c.key==k))}catch{out.textContent="That didn't save. Try again."}});
document.addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target.dataset?.paid)e.target.blur()});
document.addEventListener("change",async e=>{const k=e.target.dataset?.own;if(!k)return;const s=slug(k),on=e.target.checked;e.target.disabled=true;const store=db;try{await turn(s,()=>{if(on)return store.set(s,{key:k,at:new Date().toISOString(),...(was[s]!=null?{paid:was[s]}:{})});was[s]=own.get(s)?.paid;return store.delete(s)})}catch{e.target.checked=!on;say("That didn't save. Check your connection and try again.",[["Close",()=>say("")]]);$("msg").scrollIntoView({block:"center"})}e.target.disabled=false});
for(const i of["find","lang","show","sort","kind"])$(i).addEventListener("input",cards);

// ---- lists: saved in this browser when signed out, in the account when signed in
const localKey=k=>"cards:"+k,readLocal=k=>{try{return JSON.parse(localStorage[localKey(k)]||"{}")}catch{return{}}};
const auth=window.IDENTITY;let ready;
async function api(path,opt){const go=()=>fetch("/api/list"+path,{...opt,headers:{"Content-Type":"application/json"}});let r=await go();if(r.status==401){await auth.refreshSession().catch(()=>null);r=await go()}if(!r.ok)throw r.status;return r.json()}
const put=b=>api("",{method:"PUT",body:JSON.stringify(b)});
function makeStore(k){const uid=user?.id,mine=()=>K==k&&user?.id==uid,done=(s,v)=>{if(!mine())return;own=new Map(own);v?own.set(s,v):own.delete(s);refresh()};
if(!uid)return{load:async()=>readLocal(k),
 set:async(s,v)=>{const o=readLocal(k);o[s]=v;localStorage[localKey(k)]=JSON.stringify(o);done(s,v)},delete:async s=>{const o=readLocal(k);delete o[s];localStorage[localKey(k)]=JSON.stringify(o);done(s)}};
return{load:async()=>Object.fromEntries(Object.entries((await api("?mon="+k)).cards).map(([key,c])=>[slug(key),{key,...c}])),
 set:async(s,v)=>{await put({mon:k,set:[v]});done(s,v)},
 delete:async s=>{const v=own.get(s);if(v)await put({mon:k,del:[v.key]});done(s)}}}
function refresh(){stats();const ad=document.activeElement?.dataset,act=ad?.own||ad?.paid;for(const el of document.querySelectorAll("#grid .card")){const o=own.has(slug(el.dataset.k));el.classList.toggle("own",o);const i=el.querySelector("[data-own]");if(!i.disabled)i.checked=o;const b=el.querySelector(".paid"),f=b.querySelector("input"),p=own.get(slug(el.dataset.k))?.paid??null;b.hidden=!o;if(f!=document.activeElement&&!f.hasAttribute("aria-invalid")){f.value=p==null?"":p.toFixed(2);b.querySelector("[data-gain]").innerHTML=gainText(L.find(x=>x.key==el.dataset.k))}}
if(!$("v-prices").hidden)mine();if(!act&&$("show").value)cards()}
let turnNo=0;
async function loadOwn(){const n=++turnNo,k=K;own=new Map;db=null;if(L.length){stats();cards()}
await ready;if(n!=turnNo)return;const st=makeStore(k);
try{const o=await st.load();if(n!=turnNo)return;own=new Map(Object.entries(o));db=st;if(!L.length)return;stats();cards();if(!$("v-prices").hidden&&days.length)prices();offerCopy()}
catch{if(n==turnNo)say("Your list didn't load. Check your connection and reload the page.")}}

// ---- switching Pokémon
const cache={};
const getJSON=f=>fetch(f,{cache:"no-cache"}).then(r=>{if(!r.ok)throw r.status;return r.json()});
// The daily job saves prices to GitHub. Read them there, and fall back to the copy published with the site.
const RAW=window.PRICES_FROM||"https://raw.githubusercontent.com/mrslythe/Pokemontracker/main/site/";
const newestPrices=k=>fetch(RAW+k+"/prices.json",{signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw r.status;return r.json()}).then(p=>{if(!p.days)throw 0;return p}).catch(()=>getJSON(k+"/prices.json"));
async function show(k,v){K=k;try{localStorage.mon=k}catch{}const m=MONS[k];document.documentElement.dataset.mon=k;document.title=m.name+" | Pocket Binder";
for(const a of document.querySelectorAll(".mons a"))a.hash=="#"+k?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");
{const a=document.querySelector(".mons a[aria-current]"),b=a?.parentElement;if(b)b.scrollLeft=a.offsetLeft-(b.clientWidth-a.offsetWidth)/2}
$("h1").textContent=m.title||m.name+" cards";$("find").placeholder=m.find||"Set, number, rarity or year";$("intro").textContent=m.intro;$("fan").innerHTML=m.fan.map(([i,t])=>`<img src="${k}/img/${i}.jpg" alt="${E(t)}">`).join("");$("foot").innerHTML=m.foot;
$("kind").options[1].textContent=m.name+" cards";$("kind").options[2].textContent="Features "+m.name;$("kind").options[3].textContent=m.vintage||"";$("kindl").hidden=!m.vintage;
let f=[];try{f=JSON.parse(localStorage["filters:"+k]||"[]")}catch{}["find","lang","show","sort","kind"].forEach((i,n)=>$(i).value=f[n]??(i=="sort"?"old":""));
$("mtitle").textContent=m.name+" merch";$("mnote").textContent=m.merchNote||"";cat="All";merch();if($("dlg").open)$("dlg").close();
L=[];P={days:{}};days=[];I={};own=new Map;db=null;$("grid").innerHTML=$("count").textContent=$("fresh").textContent="";$("stats").textContent="Loading prices…";section(v);
try{cache[k]??=await Promise.all([getJSON(k+"/list.json"),newestPrices(k)])}catch{if(K==k)$("stats").textContent="The card data didn't load. Reload the page to try again.";return}
if(K!=k)return;[L,P]=cache[k];days=Object.keys(P.days).sort();const now=P.days[days.at(-1)];
for(const c of L){if(c.pic)I[c.id]=`${k}/pics/${c.id}.jpg`;[c.low,c.mkt]=now[c.key]||[null,null];c.hay=[c.name,c.set,c.num,c.rarity,c.print,c.year,c.lang=="JP"?"japanese":"english",c.note,c.kind=="cameo"?`features ${k} cameo`:"",c.kind=="vintage"?"non-tcg vintage":""].join(" ").toLowerCase()}
$("fresh").textContent=`TCGplayer prices from ${D(days.at(-1))}. "Lowest listed" covers any condition. Shop links open cheapest first, except Facebook and Fanatics Collect. TCGplayer and eBay are filtered to Near Mint and Lightly Played. Price change is since ${D(from(R0))}.`;
section(location.hash.split("/")[1]);await loadOwn()}

// ---- accounts
function say(t,btns=[]){$("msg").hidden=!t;$("msg").innerHTML=t?`<p>${E(t)}</p>`:"";for(const[l,f]of btns){const b=document.createElement("button");b.textContent=l;b.onclick=f;$("msg").append(b)}}
const count=n=>n+(n==1?" card":" cards");
function offerCopy(){if(!user)return;const all=Object.keys(MONS).map(k=>[k,Object.values(readLocal(k))]).filter(x=>x[1].length),n=all.reduce((t,x)=>t+x[1].length,0);if(!n)return;
say(`This browser has ${count(n)} saved from before you signed in. Add them to your account?`,[["Add them",async()=>{try{for(const[k,a]of all){await put({mon:k,set:a,keep:true});localStorage.removeItem(localKey(k))}say("");loadOwn()}catch{say("Those cards didn't copy. Try again in a moment.",[["Close",()=>say("")]])}}],["Not now",()=>say("")]])}
let mode="in",invite="";
const MODES={in:["Sign in","See your cards and what you paid on any device.","New here? Create an account"],up:["Create an account","Your cards and what you paid are private to your account. Use at least 8 characters for the password.","Have an account? Sign in"],
new:["Choose a new password","Use at least 8 characters.",""],invite:["Choose a password","This finishes setting up your account. Use at least 8 characters.",""]};
function authMode(m){mode=m;const[t,s,w]=MODES[m],set=m=="new"||m=="invite";$("atitle").textContent=t;$("ago").textContent=set?"Save password":t;$("asub").textContent=s;$("aswap").textContent=w;$("aswap").hidden=!w;$("aforgot").hidden=m!="in";$("lemail").hidden=set;$("aemail").required=!set;$("apass").value="";$("apass").autocomplete=m=="in"?"current-password":"new-password";$("aerr").textContent="";if(!$("auth").open)$("auth").showModal()}
let canSign=false;
function account(){$("signin").hidden=!canSign||!!user;$("signout").hidden=!user;$("who").textContent=user?.email||""}
const close=[["Close",()=>say("")]];
const why=e=>{const m=String(e?.message||"");return/not confirmed/i.test(m)?"Open the link in your confirmation email first, then sign in.":/already/i.test(m)?"There's already an account with that email. Sign in instead.":/no user found|password invalid|invalid.*(grant|password)/i.test(m)?"That email and password don't match.":/not allowed|disabled/i.test(m)?"New accounts are turned off right now.":e?.status==429?"Too many tries. Wait a few minutes and try again.":/password/i.test(m)?"Choose a longer or less common password.":"That didn't work. Check your connection and try again."};
function setUser(u){const same=u?.id==user?.id;user=u||null;account();if(!same)loadOwn()}
$("signin").onclick=()=>authMode("in");$("ashut").onclick=()=>$("auth").close();$("aswap").onclick=()=>authMode(mode=="in"?"up":"in");
$("signout").onclick=async()=>{try{await auth.logout()}catch{}say("");setUser(null)};
$("aforgot").onclick=async()=>{const f=$("aemail");if(!f.reportValidity())return;$("aforgot").disabled=true;try{await auth.requestPasswordRecovery(f.value.trim())}catch(e){if(e?.status!=404){$("aerr").textContent=why(e);$("aforgot").disabled=false;return}}
$("aforgot").disabled=false;$("auth").close();say("If that email has an account, a link to choose a new password is on its way.",close)};
$("aform").onsubmit=async e=>{e.preventDefault();const m=$("aemail").value.trim(),p=$("apass").value;$("ago").disabled=true;$("aerr").textContent="";
try{let t="";if(mode=="in")await auth.login(m,p);else if(mode=="up")await auth.signup(m,p);else if(mode=="new"){await auth.updateUser({password:p});t="Your new password is saved."}else{const n=await auth.acceptInvite(invite,p);/* accepting alone doesn't set the sign-in cookie */await auth.login(n.email,p);user=null}
const u=await auth.getUser();$("apass").value="";$("auth").close();say(u?t:"Almost there. Open the link in the email we sent you to finish creating your account.",u&&!t?[]:close);setUser(u)}catch(x){$("aerr").textContent=why(x)}$("ago").disabled=false};

// ---- start
$("mons").insertAdjacentHTML("beforeend",[["Pokémon",m=>!m.artist],["Artists",m=>m.artist]].map(([t,f])=>`<div class="grp" role="group" aria-label="${t}"><span>${t}</span><div>${Object.entries(MONS).filter(([,m])=>f(m)).map(([k,m])=>`<a href="#${k}">${m.name}</a>`).join("")}</div></div>`).join(""));
async function startAuth(){if(!auth)return;try{await auth.getSettings();canSign=true}catch{return}
try{const c=await auth.handleAuthCallback();if(c?.type=="recovery")authMode("new");else if(c?.type=="invite"){invite=c.token;authMode("invite")}else if(c?.type=="confirmation")say("Your email is confirmed and you're signed in.",close)}catch{say("That link has expired or was already used. Try signing in, or ask for a new one.",close)}
try{user=await auth.getUser()}catch{}
auth.onAuthChange((_,u)=>setUser(u))}
ready=startAuth().finally(account);
/_token=/.test(location.hash)?ready.then(route):route();
