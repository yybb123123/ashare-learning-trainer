// Education-only deterministic simulation. No brokerage, no market-order guarantees.
export const round=n=>Math.round((n+Number.EPSILON)*100)/100;
export function parseCSV(raw){
 const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/),h=lines.shift().split(',').map(x=>x.trim().toLowerCase()),keys=['timestamp','open','high','low','close','volume'];
 if(keys.some(k=>!h.includes(k)))throw Error('CSV缺少必要列');
 let last='',bars=[];for(const line of lines){if(!line.trim())continue;const row=line.split(',').map(x=>x.trim()),g=k=>row[h.indexOf(k)],ts=(g('timestamp')||'').replace('T',' '),day=ts.slice(0,10),time=ts.slice(11);
 if(!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(ts)||!Number.isFinite(Date.parse(day+'T00:00:00Z'))||new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day||+time.slice(3)>59||+time.slice(3)%5||!((time>='09:35'&&time<='11:30')||(time>='13:05'&&time<='15:00'))||ts<=last)throw Error('时间异常/重复/非5分钟结束时刻：'+ts);
 const [open,high,low,close,volume]=keys.slice(1).map(k=>g(k)===''||g(k)===undefined?NaN:Number(g(k)));if(![open,high,low,close,volume].every(Number.isFinite)||Math.min(open,high,low,close)<=0||high<Math.max(open,close)||low>Math.min(open,close)||volume<0)throw Error('OHLCV异常：'+ts);
 const t=g('tradable');if(h.includes('tradable')&&!['0','1'].includes(t))throw Error('tradable仅0/1');bars.push({ts,day,open,high,low,close,volume,tradable:volume>0&&t!=='0'});last=ts}
 if(bars.length<48||bars.length>20000)throw Error('须48–20000根');return bars
}
export function quality(bars){const days=new Map();for(const b of bars)days.set(b.day,(days.get(b.day)||0)+1);return {rows:bars.length,days:days.size,incomplete:[...days].filter(([,n])=>n!==48).map(([d])=>d),start:bars[0].ts,end:bars.at(-1).ts,blocked:bars.filter(b=>!b.tradable).length}}
export const regimes=['range','narrow','rise','fall','breakdown','volatile','fakeout','gapup','gapdown','halt','limitup','limitdown'];
export function synthetic(regime='range',seed=1,days=12){
 let r=seed>>>0;const random=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296};let out=[],previous=10;
 for(let d=0;d<days;d++){let date=new Date(Date.UTC(2024,0,2+d));while(date.getUTCDay()===0||date.getUTCDay()===6)date.setUTCDate(date.getUTCDate()+1); // day identifiers below deliberately synthetic
 const day='S'+String(d+1).padStart(3,'0'),ref=previous, gap=regime==='gapup'?.035:regime==='gapdown'?-.035:0;
 for(let j=0;j<48;j++){let x=j/47,shape=regime==='range'?.017*Math.sin(x*Math.PI*4):regime==='narrow'?.0018*Math.sin(x*Math.PI*4):regime==='rise'?.035*x:regime==='fall'?-.035*x:regime==='breakdown'?.01*Math.sin(x*Math.PI*4)-.045*Math.max(0,x-.45):regime==='volatile'?.04*Math.sin(x*Math.PI*6):regime==='fakeout'?.04*Math.sin(x*Math.PI):regime==='gapup'?gap*(1-x):regime==='gapdown'?gap*(1-x):regime==='limitup'?Math.min(.1,x*.18):regime==='limitdown'?Math.max(-.1,-x*.18):.012*Math.sin(x*Math.PI*3);
 let locked=(regime==='limitup'&&shape>=.1)||(regime==='limitdown'&&shape<=-.1),halt=regime==='halt'&&j>=18&&j<28,close=halt?previous:round(ref*(1+shape+(locked?0:(random()-.5)*.004))),open=j===0?close:previous;
 if(locked)open=close;let high=locked||halt?close:round(Math.max(open,close)+.015),low=locked||halt?close:round(Math.min(open,close)-.015);
 const mins=j<24?575+j*5:785+(j-24)*5,time=String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');out.push({ts:day+' '+time,day,open,high,low,close,volume:halt?0:Math.round(10000+random()*30000),tradable:!locked&&!halt});previous=close}}
 return out
}
export function costs(p,q,side,c){return round(Math.max(c.min,p*q*c.com/10000)+p*q*(c.transfer+c.slip+(side==='sell'?c.stamp:0))/10000)}
export const standard={min:5,com:2.5,transfer:.1,slip:5,stamp:5};
export function run(bars,opt={}){
 const cfg={strategy:'open',entry:1,target:1,stop:2,q:1000,capital:100000,base:6000,cost:standard,...opt};
 if(bars.length<2||!['open','ma','vwap','gap','wait'].includes(cfg.strategy)||![cfg.entry,cfg.target,cfg.stop,cfg.q,cfg.capital,cfg.base].every(Number.isFinite)||cfg.entry<=0||cfg.target<=0||cfg.stop<=0||cfg.q<100||cfg.q%100||cfg.base<0||cfg.base%100||cfg.capital<=0||Object.values(cfg.cost).some(x=>!Number.isFinite(x)||x<0))throw Error('参数错误');
 let cash=round(cfg.capital-cfg.base*bars[0].open),shares=cfg.base,avail=shares,baseCash=cash;if(cash<0)throw Error('底仓资金不足：本段首根开盘价 '+bars[0].open.toFixed(2)+' 元，10万元实验账户的底仓上限约 '+Math.floor(cfg.capital/bars[0].open/100)*100+' 股，请降低初始底仓股数后重新实验。');
 let prevDay='',opening=0,priorClose=null,sumPV=0,sumV=0,dayDone=false,pair=null,pending=null,peak=cfg.capital,dd=0,fees=0,rejects=0,completed=0,wins=0,netPairs=0,orders=[],curve=[];
 function trade(side,b){if(!b.tradable){rejects++;return false}let p=b.open,q=cfg.q,f=costs(p,q,side,cfg.cost);if(side==='buy'&&cash<round(p*q+f)||side==='sell'&&avail<q){rejects++;return false}if(side==='buy'){cash=round(cash-p*q-f);shares+=q}else{cash=round(cash+p*q-f);shares-=q;avail-=q}fees=round(fees+f);orders.push({ts:b.ts,side,p,q,f});
 if(pair){let result=round((side==='sell'?p-pair.p:pair.p-p)*q-f-pair.f);netPairs=round(netPairs+result);completed++;if(result>0)wins++;pair=null;dayDone=true}else pair={side,p,f};return true}
 for(let i=0;i<bars.length;i++){const b=bars[i];if(b.day!==prevDay){priorClose=i?bars[i-1].close:null;prevDay=b.day;opening=b.open;avail=shares;dayDone=false;sumPV=0;sumV=0;pending=null}
 if(pending){trade(pending,b);pending=null}
 sumPV+=(b.high+b.low+b.close)/3*b.volume;sumV+=b.volume;let v=b.close;
 if(b.tradable&&!dayDone&&cfg.strategy!=='wait'){
 if(pair){let move=(v/pair.p-1)*100;if(pair.side==='buy'&&(move>=cfg.target||move<=-cfg.stop))pending='sell';if(pair.side==='sell'&&(move<=-cfg.target||move>=cfg.stop))pending='buy'}
 else{let anchor=cfg.strategy==='open'?opening:cfg.strategy==='ma'?(i>=9?bars.slice(i-9,i+1).reduce((a,x)=>a+x.close,0)/10:null):cfg.strategy==='vwap'?(sumV?sumPV/sumV:null):priorClose;
 if(anchor&&!(cfg.strategy==='gap'&&b.ts.slice(-5)>'10:30')){let d=(v/anchor-1)*100;if(d<=-cfg.entry&&avail>=cfg.q)pending='buy';if(d>=cfg.entry&&avail>=cfg.q)pending='sell'}}}
 let net=round(cash+shares*v),base=round(baseCash+cfg.base*v);peak=Math.max(peak,net);dd=Math.max(dd,(peak-net)/peak*100);curve.push({ts:b.ts,net,base});
 }
 const last=curve.at(-1);return {net:last.net,base:last.base,relative:round(last.net-last.base),drawdown:dd,fees,rejects,completed,wins,netPairs,shares,cash,open:pair?pair.side:null,orders,curve}
}
export function splitDays(b){let days=[...new Set(b.map(x=>x.day))];if(days.length<5)throw Error('至少5个交易日才能分割');let cut=Math.floor(days.length*.6),testDays=new Set(days.slice(cut));return [b.filter(x=>!testDays.has(x.day)),b.filter(x=>testDays.has(x.day))]}
export function gridSearch(bars,cfg){let [train,test]=splitDays(bars),candidates=[];for(const strategy of ['open','ma','vwap','gap'])for(const entry of [.5,1,1.5])for(const target of [.5,1]){let opt={...cfg,strategy,entry,target};let t=run(train,opt);candidates.push({strategy,entry,target,relative:t.relative,drawdown:t.drawdown,completed:t.completed})}candidates.sort((a,b)=>b.relative-a.relative||a.drawdown-b.drawdown);const selected=candidates[0],opt={...cfg,strategy:selected.strategy,entry:selected.entry,target:selected.target},normal=run(test,opt),stress=run(test,{...opt,cost:Object.fromEntries(Object.entries(opt.cost||standard).map(([k,v])=>[k,v*2]))});return {candidates,selected,normal,stress,trainDays:quality(train).days,testDays:quality(test).days}}
export function summarize(r){return {net:r.net,base:r.base,relative:r.relative,drawdown:r.drawdown,fees:r.fees,rejects:r.rejects,completed:r.completed,wins:r.wins,netPairs:r.netPairs,shares:r.shares,open:r.open}}
