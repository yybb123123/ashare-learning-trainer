/* Site-wide font settings; only the preference is stored. */
(function(){
'use strict';
const key='ashare-study-font-v1',sizes=[16,18,20,22,24,28,32],names=['较小','标准','稍大','大字','特大字','超大字','最大字'],defaultSize=18;
function load(){try{const saved=localStorage.getItem(key);if(saved!==null&&sizes.includes(Number(saved)))return Number(saved);if(localStorage.getItem('ashare_large_text')==='1')return 22}catch{}return defaultSize}
let current=load(),controls=null,storageOK=true;
function apply(){document.documentElement.style.setProperty('--study-font-size',current+'px');document.documentElement.dataset.studyLarge=String(current>=24)}
function setSize(n,save=true){if(!sizes.includes(n))return;current=n;apply();if(save){try{localStorage.setItem(key,String(n));storageOK=true}catch{storageOK=false}}render()}
function render(){if(!controls)return;const i=sizes.indexOf(current);controls.select.value=String(current);controls.minus.disabled=i===0;controls.plus.disabled=i===sizes.length-1;controls.status.textContent=names[i]+' · '+current+'号（网页像素）'+(storageOK?' · 同一浏览器自动记住':' · 本次有效，浏览器无法保存设置')}
function mount(){if(controls)return;const host=document.createElement('div');host.className='study-font-bar';host.setAttribute('role','group');host.setAttribute('aria-label','全站字体大小');const title=document.createElement('span');title.className='study-font-label';title.textContent='字体大小';const row=document.createElement('div');row.className='study-font-controls';const button=(t,fn,aria)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',aria||t);b.onclick=fn;return b};
const minus=button('－ 缩小',()=>setSize(sizes[sizes.indexOf(current)-1]),'缩小字体'),plus=button('＋ 放大',()=>setSize(sizes[sizes.indexOf(current)+1]),'放大字体'),reset=button('恢复标准',()=>setSize(defaultSize)),select=document.createElement('select');select.setAttribute('aria-label','选择字体大小');sizes.forEach((n,i)=>{const o=document.createElement('option');o.value=String(n);o.textContent=names[i]+' '+n;select.append(o)});select.onchange=()=>setSize(Number(select.value));row.append(minus,select,plus,reset);const status=document.createElement('p');status.className='study-font-status';status.setAttribute('aria-live','polite');host.append(title,row,status);const header=document.querySelector('body > header');if(header)header.after(host);else document.body.prepend(host);controls={minus,plus,select,status};render()}
apply();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
window.addEventListener('storage',e=>{if(e.key===key){storageOK=true;setSize(load(),false)}});
window.addEventListener('pageshow',()=>{if(storageOK)setSize(load(),false)});
})();
