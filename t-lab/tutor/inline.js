/* Shared inline mentor, V8.2. No secrets in browser; explicit consent for each API call. */
(function(){
'use strict';
const prefix='tlab-mentor-v82:',cache=new Map(),failed=new Set(),inflight=new Set();
const modes={explain:'通俗答疑',example:'数字举例',review:'错题 / 操作解析',socratic:'启发式提问',compare:'正T / 反T / 不交易',summary:'学习总结'};
const presets={explain:'请用初学者听得懂的话解释这个案例的核心知识。',example:'请用人民币金额举一个成功例子和一个失败例子，逐步计算。',review:'请解析我的理解或操作哪里可能有误，指出证据和反证。',socratic:'请先问我一个问题，逐步引导，不直接给答案。',compare:'请比较正T、反T和不交易在这个案例下的风险与成本。'};
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
const stamp=()=>new Date().toISOString();
const dateKey=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
function read(key){if(failed.has(key))return cache.get(key)||null;try{const d=JSON.parse(localStorage.getItem(prefix+key)||'null');if(d&&Array.isArray(d.entries)){cache.set(key,d);return d}}catch{}return cache.get(key)||null}
function put(d){cache.set(d.key,d);try{localStorage.setItem(prefix+d.key,JSON.stringify(d));failed.delete(d.key);window.dispatchEvent(new Event('tlab-mentor-updated'));return true}catch{failed.add(d.key);window.dispatchEvent(new Event('tlab-mentor-updated'));return false}}
function ensure(c){return read(c.key)||{key:c.key,title:c.title,entries:[],updated:stamp()}}
function append(c,entry){const d=ensure(c);d.title=c.title;d.entries.push(entry);d.updated=stamp();return put(d)}
function patch(c,id,props){const d=ensure(c),entry=d.entries.find(x=>x.id===id);if(!entry)return false;Object.assign(entry,props);d.updated=stamp();return put(d)}
function all(){const keys=new Set(cache.keys());try{for(let i=0;i<localStorage.length;i++){let k=localStorage.key(i);if(k&&k.startsWith(prefix))keys.add(k.slice(prefix.length))}}catch{}return [...keys].map(read).filter(Boolean).sort((a,b)=>b.updated.localeCompare(a.updated))}
function pairs(d){return d.entries.filter(e=>e.status==='answered'&&e.kind==='ai'&&e.mode!=='summary').slice(-4).flatMap(e=>[{role:'user',content:e.question.slice(0,3000)},{role:'assistant',content:e.answer.slice(0,3000)}])}
function localSummary(d,day=''){let a=d.entries.filter(e=>!day||dateKey(e.at)===day),q=a.filter(e=>e.mode!=='summary'),answered=q.filter(e=>e.status==='answered'),open=q.filter(e=>e.status!=='answered');return ['学习记录摘要（本机统计，非AI判断）',d.title+'｜'+q.length+'次提问，'+answered.length+'次已回答，'+open.length+'次未完成/失败。','最近学习问题：'+(q.length?'\n'+q.slice(-5).map(e=>'· '+e.question).join('\n'):'暂无'),'待复习：'+(open.length?'\n'+open.slice(-5).map(e=>'· '+e.question).join('\n'):'请自行确认是否真正理解。'),'下一步：尝试用自己的话复述关键知识，并在模拟行情中验证。'].join('\n')}
function download(d,name){const u=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'})),a=el('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function offline(c,q){return '离线教学提示（未调用AI）：\n'+(c.offline||'先区分已知事实、假设与反证；核对可卖库存、成本、仓位和不交易基准。')+'\n尝试回答：哪些证据会推翻你的判断？\n当前问题：'+q}
function mount(root,get){
 if(!root)return null;root.classList.add('tlm');root.replaceChildren();
 const title=el('h2','AI导师 · 随堂问答'),subtitle=el('p','','tlm-muted'),chat=el('div','','tlm-chat');chat.setAttribute('role','log');chat.setAttribute('aria-live','polite');
 const row=el('div','','tlm-row'),mode=el('select');for(const [k,v] of Object.entries(modes))if(k!=='summary')mode.add(new Option(v,k));mode.setAttribute('aria-label','教学模式');
 const question=el('textarea');question.rows=3;question.maxLength=1500;question.placeholder='例如：为什么这里不适合做正T？';question.setAttribute('aria-label','向导师提问');
 const consent=el('input');consent.type='checkbox';const cl=el('label');cl.append(consent,document.createTextNode(' 同意将问题、最近对话、当前可见案例信息发送给 DeepSeek（可能产生费用）'));
 const status=el('div','','tlm-status');status.setAttribute('aria-live','polite');const sum=el('div','','tlm-summary');sum.hidden=true;
 const send=button('发送给AI导师',()=>submit(false,false),'tlm-main'),off=button('离线提示',()=>submit(true,false)),summ=button('AI总结本案例',()=>submit(false,true)),loc=button('本机学习摘要',()=>{let c=get();if(c){sum.textContent=localSummary(ensure(c));sum.hidden=false}}),exp=button('导出本案例',()=>{let c=get();if(c)download(ensure(c),'t-lab-case-history.json')});
 const controls=el('div','','tlm-row');controls.append(send,off,summ,loc,exp);
 const presetsRow=el('div','','tlm-row');for(const [k,p] of Object.entries(presets)){presetsRow.append(button(modes[k],()=>{mode.value=k;question.value=p;question.focus()}))}
 const archiveLink=el('a','查看全部案例问答与总结 →');archiveLink.href='../pro/#mentorArchive';const storageNote=el('small','历史按案例自动保存在当前浏览器；不跨设备同步。静态 GitHub Pages 只能离线提示；在线AI需要已配置的私有服务。不要输入密钥或个人账户资料。');
 root.append(title,subtitle,chat,presetsRow,mode,question,cl,controls,status,sum,archiveLink,storageNote);
 let active='',drawnUpdated='',drawnLocked=null;window.addEventListener('storage',()=>refresh(true));
 function refresh(force=false){const c=get();if(!c){root.hidden=true;return}root.hidden=false;const d=ensure(c);if(c.key!==active){active=c.key;question.value='';consent.checked=false;sum.hidden=true;status.textContent='';force=true}
 const lock=!!c.locked;subtitle.textContent=c.title+' · '+(lock?'独立测验：作答后可查看导师历史和解析':d.entries.length+'条提问/总结记录');const busy=inflight.has(c.key);send.disabled=off.disabled=summ.disabled=lock||busy;loc.disabled=exp.disabled=lock;mode.disabled=question.disabled=consent.disabled=lock||busy;for(const b of presetsRow.children)b.disabled=lock||busy;
 if(!force&&drawnUpdated===d.updated&&drawnLocked===lock)return;drawnUpdated=d.updated;drawnLocked=lock;chat.replaceChildren();if(lock){chat.append(el('p','独立测验期间不显示以往答案；提交判断后再复盘。','tlm-muted'));sum.hidden=true;return}
 if(!d.entries.length)chat.append(el('p','先问一个问题，或者选择举例、解析、启发式提问。','tlm-muted'));for(const e of d.entries){const item=el('div','','tlm-item');item.append(el('small',new Date(e.at).toLocaleString()+' · '+(modes[e.mode]||e.mode)+' · '+(e.kind==='offline'?'离线':'AI')),el('div','问：'+e.question,'tlm-question'),el('div',e.status==='answered'?'答：'+e.answer:e.status==='error'?'未完成：'+e.error:'待完成 / 页面关闭后可能中断','tlm-answer'));chat.append(item)}chat.scrollTop=chat.scrollHeight;
 }
 async function submit(isOffline,isSummary){const c=get();if(!c||c.locked||inflight.has(c.key))return;const d=ensure(c);let q=isSummary?'请总结本案例最近对话中的关键知识、已识别误区、仍未解决的问题、复习行动。仅依据提供的记录，不虚构学习成果。':question.value.trim();if(!q){status.textContent='请先输入问题。';return}if(!isOffline&&!consent.checked){status.textContent='请先确认发送与API费用。';return}if(isSummary&&!d.entries.some(e=>e.status==='answered')){status.textContent='尚无已回答记录，请先学习。';return}
 const id=globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random(),kind=isOffline?'offline':'ai',m=isSummary?'summary':mode.value,prior=pairs(d),context=String(c.context||'').slice(0,3000);
 const entry={id,at:stamp(),mode:m,kind,question:q,status:'pending',context:context};const saved=append(c,entry);question.value='';refresh(true);if(!saved)status.textContent='浏览器存储不足，当前记录仅留在本页内存，请立即导出。';
 if(isOffline){const ok=patch(c,id,{status:'answered',answer:offline(c,q)});refresh(true);status.textContent=ok?'离线回答与问题已保存。':'记录仅在内存，请导出。';return}
 inflight.add(c.key);refresh(true);status.textContent='正在请求导师…';
 try{if(location.hostname.endsWith('.github.io'))throw Error('GitHub Pages不能运行AI后端，请使用已配置的私有站点或离线提示');let summaryContext=context;
 if(isSummary){let last=d.entries.filter(e=>e.status==='answered'&&e.mode!=='summary').slice(-6);summaryContext=('当前可见案例：'+context.slice(0,700)+'\n最近最多6条已完成问答（其余记录仍在本机）：\n'+last.map(e=>'问：'+e.question.slice(0,230)+'\n答：'+e.answer.slice(0,350)).join('\n')).slice(0,3000)}
 const response=await fetch('../../api/tutor',{method:'POST',headers:{'Content-Type':'application/json','X-T-Lab':'1'},body:JSON.stringify({caseId:c.topic||'general',mode:m,question:q,history:c.noPrior?[]:prior,context:summaryContext}),signal:AbortSignal.timeout(50000)});let v;try{v=await response.json()}catch{throw Error('私有AI服务不可用（'+response.status+'）')}if(!response.ok)throw Error(v.error||'请求失败');if(typeof v.answer!=='string'||!v.answer.trim())throw Error('回答为空');
 const ok=patch(c,id,{status:'answered',answer:v.answer+(v.truncated?'\n[达到输出上限，可继续追问]':''),usage:v.usage||null});if(get()?.key===c.key){status.textContent=ok?'问题与回答已保存。':'存储失败，请导出本案例。';if(isSummary){sum.textContent=v.answer;sum.hidden=false}}
 }catch(e){const ok=patch(c,id,{status:'error',error:String(e.message||e)});if(get()?.key===c.key){status.textContent=(ok?'问题与失败原因已保存：':'仅在本页保留：')+e.message;question.value=q}}
 finally{inflight.delete(c.key);refresh(true)}
 }
 refresh(true);return {refresh};
}
function dashboard(root){if(!root)return null;root.classList.add('tlm');root.replaceChildren();const title=el('h2','AI学习档案 · 全部案例'),filter=el('input');filter.type='search';filter.placeholder='搜索案例、问题或回答';filter.setAttribute('aria-label','搜索学习档案');const day=el('input');day.type='date';day.setAttribute('aria-label','按北京时间筛选日期');const rows=el('div','','tlm-row'),report=el('div','','tlm-summary'),list=el('div','','tlm-summary-list');rows.append(button('生成本机学习总结',render,'tlm-main'),button('导出全部问答与总结',()=>download(all(),'t-lab-all-mentor-history.json')),button('清除日期筛选',()=>{day.value='';render()}));root.append(title,el('p','按案例或日期复习实际问答。摘要是本地记录统计；AI总结保留在对应案例记录中。','tlm-muted'),filter,day,rows,report,list);
 function render(){let search=filter.value.trim().toLowerCase(),ds=all(),date=day.value;let filtered=ds.map(d=>({...d,entries:d.entries.filter(e=>(!date||dateKey(e.at)===date)&&(!search||(d.title+' '+e.question+' '+(e.answer||'')).toLowerCase().includes(search)))})).filter(d=>d.entries.length);let es=filtered.flatMap(d=>d.entries),q=es.filter(e=>e.mode!=='summary');report.textContent='学习摘要（当前筛选）：'+filtered.length+'个有记录的案例/练习，'+q.length+'次提问，'+q.filter(e=>e.status==='answered').length+'次已回答，'+q.filter(e=>e.status!=='answered').length+'次未完成，'+es.filter(e=>e.mode==='summary'&&e.status==='answered').length+'份AI总结。\n下一步：复习未完成的问题，复述已学知识并重做相关案例。'+(failed.size?'\n部分记录仅在本页内存，请导出。':'');list.replaceChildren();for(const d of filtered){const details=el('details');details.append(el('summary',d.title+' · '+d.entries.length+'条记录'),el('div',localSummary(d),'tlm-summary'));for(const e of d.entries){const item=el('div','','tlm-item');item.append(el('small',new Date(e.at).toLocaleString()+' · '+(modes[e.mode]||e.mode)),el('div','问：'+e.question,'tlm-question'),el('div',e.status==='answered'?'答：'+e.answer:'未完成：'+(e.error||'未收到回答'),'tlm-answer'));details.append(item)}list.append(details)}if(!filtered.length)list.append(el('p','暂无符合条件的问答记录。','tlm-muted'))}
 filter.oninput=day.onchange=render;window.addEventListener('tlab-mentor-updated',render);window.addEventListener('storage',render);render();return {refresh:render}
}
window.TLabMentor={mount,dashboard};
})();
