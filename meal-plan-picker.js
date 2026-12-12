/* The Family Save — common-food meal plan picker.
   Additive enhancement: uses existing Nutrition.FOODS and Nutrition.setPlan.
   Does not change task, finance, fitness log or backup schemas. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
const CATEGORIES=[
 ['All',()=>true],
 ['Protein',n=>/egg|chicken|beef|salmon|tuna|turkey|yogurt|cottage|milk|cheese|whey|protein/i.test(n)],
 ['Grains & starches',n=>/oat|rice|pasta|bread|tortilla|potato/i.test(n)],
 ['Fruit & vegetables',n=>/banana|apple|blueberr|broccoli|spinach|salad|avocado/i.test(n)],
 ['Extras',n=>/almond|peanut|oil|butter|bean|hummus|bar/i.test(n)]
];
const PRESETS=[
 ['Eggs & oats',['Egg, large','Oats, dry']],
 ['Chicken & rice',['Chicken breast, cooked','White rice, cooked','Broccoli, cooked']],
 ['Salmon & potato',['Salmon, cooked','Potato, baked','Mixed salad greens']],
 ['Greek yogurt & berries',['Greek yogurt, plain nonfat','Blueberries']],
 ['Beef & sweet potato',['Ground beef 90/10, cooked','Sweet potato, baked','Broccoli, cooked']],
 ['Turkey sandwich',['Turkey breast deli','Whole wheat bread','Cheddar cheese']]
];
let state=null;
function foods(){return window.Nutrition?.FOODS||[];}
function findFood(name){return foods().find(f=>f[0]===name);}
function show(){return $('mp-picker');}
function ensureModal(){
 if(show())return;
 const style=document.createElement('style');
 style.textContent=`
 #mp-picker{position:fixed;inset:0;z-index:10000;background:#02070bdc;display:flex;align-items:flex-end;justify-content:center;padding:0}
 #mp-picker .mp-card{background:#0c1624;border:1px solid #2a5268;border-radius:20px 20px 0 0;width:min(720px,100%);max-height:94dvh;overflow:auto;padding:18px 15px max(24px,env(safe-area-inset-bottom));box-shadow:0 0 60px #000}
 #mp-picker .mp-top{display:flex;align-items:start;justify-content:space-between;gap:10px}
 #mp-picker h2{margin:0 0 5px;font-size:21px}
 #mp-picker .mp-sub{font-size:12px;color:#a6bfd0}
 #mp-picker .mp-search{margin:12px 0 8px}
 #mp-picker .mp-chips{display:flex;gap:6px;overflow-x:auto;padding:3px 0 9px;scrollbar-width:none}
 #mp-picker .mp-chips button{white-space:nowrap;border:1px solid #36516b;border-radius:20px;background:#101f30;color:#c9d8e4;padding:8px 10px;font-size:12px}
 #mp-picker .mp-chips .active{border-color:#46d9f5;color:#fff;background:#14415c}
 #mp-picker .mp-food{display:flex;align-items:center;gap:9px;padding:10px 1px;border-bottom:1px solid #20354a}
 #mp-picker .mp-food>div{flex:1;min-width:0}
 #mp-picker .mp-food .mp-name{font-size:14px;font-weight:650}
 #mp-picker .mp-food .mp-macro{font-size:11px;color:#a5b7c7}
 #mp-picker button.mp-plus{background:#1c5272;color:#fff;padding:8px 12px}
 #mp-picker .mp-selected{background:#0e2332;border:1px solid #26465a;border-radius:11px;padding:11px;margin:10px 0}
 #mp-picker .mp-count{display:flex;gap:8px;align-items:center;margin:7px 0}
 #mp-picker .mp-count span{flex:1;font-size:13px}
 #mp-picker .mp-count input{width:68px;text-align:center;padding:8px}
 #mp-picker .mp-count button{padding:6px 10px;background:#3a303a;color:#ffd1cd}
 #mp-picker .mp-actions{display:flex;gap:8px;margin-top:12px}
 #mp-picker .mp-actions button{flex:1}
 #mp-picker .mp-scroll{max-height:32dvh;overflow:auto}
 #mp-picker .mp-hint{font-size:11px;color:#96acbd}
 #mp-picker #mp-existing{min-height:58px}
 `;
 document.head.appendChild(style);
 const m=document.createElement('div');m.id='mp-picker';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Choose foods for meal plan');
 m.innerHTML=`<div class="mp-card"><div class="mp-top"><div><h2>Build a meal</h2><div class="mp-sub" id="mp-context"></div></div><button class="btn alt sm" data-mp="close" aria-label="Close meal picker">✕</button></div>
 <div class="mp-chips" id="mp-presets"></div>
 <input id="mp-search" class="mp-search" placeholder="Search common foods: eggs, chicken, rice…" aria-label="Search common foods" autocomplete="off">
 <div class="mp-chips" id="mp-categories"></div>
 <div class="mp-scroll" id="mp-foods"></div>
 <div class="mp-selected"><b>Selected foods</b><div id="mp-selected"></div><div id="mp-totals" class="mp-hint"></div></div>
 <label for="mp-existing">Meal name / custom ingredients</label><textarea id="mp-existing" placeholder="Add other foods or describe the meal here"></textarea>
 <p class="mp-hint">Nutrition values are approximate per listed serving. Planning a meal does not log it as eaten. You can edit this meal later.</p>
 <div class="mp-actions"><button class="btn danger" data-mp="clear">Clear plan</button><button class="btn" data-mp="save">Save meal</button></div></div>`;
 document.body.appendChild(m);
 m.addEventListener('click',onClick);
 m.addEventListener('input',e=>{if(e.target.id==='mp-search'){renderFoods();}else if(e.target.matches('[data-mp-qty]')){let q=Math.max(0.25,Math.min(20,Number(e.target.value)||1));state.chosen.set(e.target.dataset.mpQty,q);renderTotals();}});
 m.addEventListener('click',e=>{if(e.target===m)close();});
}
function open(btn){
 if(!window.Nutrition||!window.Fitness)return;
 const pid=window.Fitness.selected(),d=btn.dataset.d,slot=btn.dataset.s;
 const n=window.Nutrition.N(pid),label=n.slots.find(x=>x.id===slot)?.name||'Meal';
 const old=data.fitness?.plans2?.[pid]?.[d]?.[slot]||'';
 state={pid,d,slot,cat:0,chosen:new Map()};
 ensureModal();
 $('mp-context').textContent=label+' · '+new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
 $('mp-existing').value=old;
 $('mp-search').value='';
 renderPresets();renderCategories();renderFoods();renderChosen();
 show().classList.remove('hidden');
 $('mp-search').focus();
}
function close(){const m=show();if(m)m.classList.add('hidden');state=null;}
function renderPresets(){ $('mp-presets').innerHTML=PRESETS.map((p,i)=>`<button type="button" data-mp="preset" data-i="${i}">${E(p[0])}</button>`).join('');}
function renderCategories(){$('mp-categories').innerHTML=CATEGORIES.map((c,i)=>`<button type="button" class="${state.cat===i?'active':''}" data-mp="category" data-i="${i}">${E(c[0])}</button>`).join('');}
function renderFoods(){
 const q=$('mp-search').value.trim().toLowerCase();const list=foods().filter(f=>CATEGORIES[state.cat][1](f[0])&&(!q||f[0].toLowerCase().includes(q)));
 $('mp-foods').innerHTML=list.length?list.map(f=>`<div class="mp-food"><div><div class="mp-name">${E(f[0])}</div><div class="mp-macro">${E(f[1]+' '+f[2])} · ${f[3]} cal · ${f[4]}g protein</div></div><button class="btn sm mp-plus" type="button" data-mp="add" data-name="${E(f[0])}">+ Add</button></div>`).join(''):'<div class="mp-hint">No matching foods. Add a custom item in the field below.</div>';
}
function renderChosen(){
 if(!state)return;
 const rows=[...state.chosen].map(([name,qty])=>`<div class="mp-count"><span>${E(name)}</span><input type="number" min=".25" max="20" step=".25" value="${qty}" data-mp-qty="${E(name)}" aria-label="Servings for ${E(name)}"><button data-mp="remove" data-name="${E(name)}" aria-label="Remove ${E(name)}">✕</button></div>`);
 $('mp-selected').innerHTML=rows.join('')||'<p class="mp-hint">Select foods above, or type a meal below.</p>';
 renderTotals();
}
function renderTotals(){
 let cal=0,protein=0,carbs=0,fat=0;for(const [name,q] of state.chosen){const f=findFood(name);if(f){cal+=f[3]*q;protein+=f[4]*q;carbs+=f[5]*q;fat+=f[6]*q;}}
 $('mp-totals').textContent=state.chosen.size?Math.round(cal)+' cal · '+Math.round(protein)+'g protein · '+Math.round(carbs)+'g carbs · '+Math.round(fat)+'g fat (selected foods only)':'';
}
function onClick(e){
 const b=e.target.closest('[data-mp]');if(!b||!state)return;
 const a=b.dataset.mp;
 if(a==='close'){close();return;}
 if(a==='category'){state.cat=Number(b.dataset.i);renderCategories();renderFoods();}
 if(a==='preset'){
  state.chosen.clear();
  for(const name of PRESETS[+b.dataset.i][1])if(findFood(name))state.chosen.set(name,1);
  $('mp-existing').value='';
  renderChosen();
 }
 if(a==='add'){const name=b.dataset.name;state.chosen.set(name,(state.chosen.get(name)||0)+1);renderChosen();}
 if(a==='remove'){state.chosen.delete(b.dataset.name);renderChosen();}
 if(a==='clear'){
  if(!confirm('Clear this planned meal?'))return;
  window.Nutrition.setPlan(state.pid,state.d,state.slot,'');
  persist();close();render();return;
 }
 if(a==='save'){
  const parts=[...state.chosen].map(([name,q])=>q===1?name:`${q} × ${name}`);
  const extra=$('mp-existing').value.trim();
  if(extra)parts.push(extra);
  const value=parts.join(', ');
  if(!value){toast('Choose at least one food or type a meal.');return;}
  if(value.length>120){toast('Meal too long. Use fewer items or shorten the custom description.');return;}
  window.Nutrition.setPlan(state.pid,state.d,state.slot,value);
  try{log('meal_plan_updated',null,`${state.d} · ${window.Nutrition.N(state.pid).slots.find(x=>x.id===state.slot)?.name||state.slot}: ${value}`);}catch(_){}
  persist();close();render();toast('Meal saved to plan.');
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('#nu-plan [data-nu="plan"]');if(!b)return;
 if(!window.Nutrition||!window.Fitness)return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 open(b);
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state)close()});
})();
