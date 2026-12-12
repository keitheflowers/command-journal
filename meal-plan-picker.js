/* Family Save meal planner: foods + complete recipes + nutrition + groceries.
   Keeps existing plans2 text; adds optional structured metadata under fitness.planDetails.
   No external dependencies, works offline. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const recipes=[
{id:'spaghetti',name:'Spaghetti with meat sauce',category:'Dinner',per:{cal:615,p:37,c:66,f:22},ingredients:[['Ground beef',0.25,'lb'],['Dry spaghetti',3,'oz'],['Tomato sauce',0.75,'cup'],['Onion',0.25,'each'],['Garlic',1,'clove'],['Olive oil',1,'tsp']]},
{id:'fajitas',name:'Chicken fajitas',category:'Dinner',per:{cal:515,p:42,c:40,f:20},ingredients:[['Chicken breast',0.4,'lb'],['Bell pepper',0.5,'each'],['Onion',0.3,'each'],['Flour tortillas',2,'each'],['Olive oil',1,'tsp'],['Fajita seasoning',1,'tsp']]},
{id:'stew',name:'Beef stew',category:'Dinner',per:{cal:480,p:37,c:34,f:20},ingredients:[['Beef stew meat',0.4,'lb'],['Potatoes',0.4,'lb'],['Carrots',1,'each'],['Onion',0.25,'each'],['Beef broth',1,'cup'],['Celery',1,'stalk']]},
{id:'burger',name:'Homemade beef burgers',category:'Dinner',per:{cal:600,p:39,c:41,f:30},ingredients:[['Ground beef',0.35,'lb'],['Hamburger buns',1,'each'],['Lettuce',2,'leaves'],['Tomato',0.25,'each'],['Cheddar cheese',1,'slice'],['Onion',0.15,'each']]},
{id:'chickenrice',name:'Chicken, rice & broccoli',category:'Lunch',per:{cal:505,p:47,c:52,f:11},ingredients:[['Chicken breast',0.4,'lb'],['White rice, dry',0.3,'cup'],['Broccoli',1,'cup'],['Olive oil',1,'tsp']]},
{id:'salmon',name:'Baked salmon & sweet potato',category:'Dinner',per:{cal:535,p:37,c:43,f:24},ingredients:[['Salmon fillet',0.4,'lb'],['Sweet potato',1,'medium'],['Green beans',1,'cup'],['Olive oil',1,'tsp']]},
{id:'tacos',name:'Beef tacos',category:'Dinner',per:{cal:560,p:35,c:43,f:27},ingredients:[['Ground beef',0.3,'lb'],['Corn tortillas',3,'each'],['Lettuce',0.5,'cup'],['Tomato',0.5,'each'],['Cheddar cheese',1,'oz'],['Taco seasoning',1,'tsp']]},
{id:'oatmeal',name:'Oatmeal, eggs & banana',category:'Breakfast',per:{cal:450,p:21,c:55,f:16},ingredients:[['Rolled oats',0.5,'cup'],['Eggs',2,'each'],['Banana',1,'each'],['Milk',0.5,'cup']]},
{id:'yogurt',name:'Greek yogurt berry bowl',category:'Breakfast',per:{cal:355,p:28,c:40,f:10},ingredients:[['Plain Greek yogurt',1,'cup'],['Blueberries',0.75,'cup'],['Granola',0.33,'cup'],['Almonds',0.5,'oz']]},
{id:'omelet',name:'Vegetable omelet & toast',category:'Breakfast',per:{cal:415,p:27,c:27,f:23},ingredients:[['Eggs',3,'each'],['Spinach',1,'cup'],['Mushrooms',0.5,'cup'],['Cheddar cheese',0.5,'oz'],['Whole wheat bread',1,'slice']]},
{id:'turkey',name:'Turkey & avocado sandwich',category:'Lunch',per:{cal:470,p:33,c:38,f:20},ingredients:[['Turkey breast',4,'oz'],['Whole wheat bread',2,'slices'],['Avocado',0.5,'each'],['Tomato',0.5,'each'],['Lettuce',2,'leaves']]},
{id:'chili',name:'Beef and bean chili',category:'Dinner',per:{cal:510,p:39,c:42,f:20},ingredients:[['Ground beef',0.3,'lb'],['Kidney beans',0.75,'cup'],['Crushed tomatoes',0.75,'cup'],['Onion',0.25,'each'],['Chili seasoning',1,'tbsp']]},
{id:'wrap',name:'Chicken vegetable wrap',category:'Lunch',per:{cal:465,p:42,c:35,f:18},ingredients:[['Chicken breast',0.35,'lb'],['Flour tortillas',1,'large'],['Lettuce',1,'cup'],['Tomato',0.5,'each'],['Plain Greek yogurt',0.25,'cup']]},
{id:'pancakes',name:'Whole wheat pancakes & eggs',category:'Breakfast',per:{cal:520,p:24,c:58,f:20},ingredients:[['Whole wheat pancake mix',0.75,'cup'],['Eggs',2,'each'],['Milk',0.5,'cup'],['Maple syrup',1,'tbsp']]},
{id:'lentil',name:'Lentil vegetable soup',category:'Lunch',per:{cal:395,p:22,c:59,f:9},ingredients:[['Dry lentils',0.5,'cup'],['Carrots',1,'each'],['Celery',1,'stalk'],['Onion',0.25,'each'],['Vegetable broth',1.5,'cup'],['Olive oil',1,'tsp']]}
];
const quick=[
 ['Eggs & oats',['Egg, large','Oats, dry']],
 ['Chicken & rice',['Chicken breast, cooked','White rice, cooked','Broccoli, cooked']],
 ['Salmon & potato',['Salmon, cooked','Potato, baked','Mixed salad greens']],
 ['Greek yogurt & berries',['Greek yogurt, plain nonfat','Blueberries']],
 ['Beef & sweet potato',['Ground beef 90/10, cooked','Sweet potato, baked','Broccoli, cooked']]
];
const categories=[['All',()=>true],['Protein',n=>/egg|chicken|beef|salmon|tuna|turkey|yogurt|cottage|milk|cheese|whey|protein/i.test(n)],['Grains & starches',n=>/oat|rice|pasta|bread|tortilla|potato/i.test(n)],['Fruit & vegetables',n=>/banana|apple|blueberr|broccoli|spinach|salad|avocado/i.test(n)],['Extras',n=>/almond|peanut|oil|butter|bean|hummus|bar/i.test(n)]];
const foodList=()=>window.Nutrition?.FOODS||[];
const foodByName=name=>foodList().find(f=>f[0]===name);
function details(){const f=data.fitness||(data.fitness={});return f.planDetails||(f.planDetails={});}
function detailAt(pid,date,slot){const p=details()[pid]?.[date]?.[slot],raw=data.fitness?.plans2?.[pid]?.[date]?.[slot];return p&&p.text===raw?p:null;}
function putDetail(pid,date,slot,detail){const root=details();(((root[pid]||(root[pid]={}))[date]||(root[pid][date]={})))[slot]=detail;}
function deleteDetail(pid,date,slot){const p=details()[pid];if(p?.[date])delete p[date][slot];}
function num(v){return Math.round((+v||0)*10)/10;}
function qtyLabel(q,unit){return (Math.round(q*100)/100)+' '+unit;}
function groceryIngredientsForMeal(m){const per=m?.ingredients||[];return per.map(x=>({name:x[0],qty:qtyLabel(x[1],x[2])}));}
function getWeek(pid,offset=0){const base=new Date();base.setHours(12,0,0,0);base.setDate(base.getDate()-base.getDay()+offset*7);let days=[];for(let i=0;i<7;i++){const d=new Date(base);d.setDate(base.getDate()+i);days.push([d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'));}return days;}
function weekSummary(pid,offset){const dates=getWeek(pid,offset),n=window.Nutrition.N(pid),plan=data.fitness?.plans2?.[pid]||{};return dates.map(date=>{let total={cal:0,p:0,c:0,f:0},known=0,missing=0;for(const slot of n.slots){const text=plan[date]?.[slot.id];if(!text)continue;const detail=detailAt(pid,date,slot.id);if(detail){known++;for(const k of ['cal','p','c','f'])total[k]+=(detail.macros?.[k]||0);}else missing++;}return {date,...total,known,missing};});}
let s=null;
function ensure(){
 if($('mp-picker'))return;
 const css=document.createElement('style');css.textContent=`
 #mp-picker{position:fixed;inset:0;z-index:10000;background:#01060ce0;display:flex;align-items:flex-end;justify-content:center}
 #mp-picker.hidden{display:none!important}#mp-picker .mp-body{width:min(720px,100%);background:#0c1624;border:1px solid #2a5268;border-radius:20px 20px 0 0;max-height:94dvh;overflow:auto;padding:16px 15px max(24px,env(safe-area-inset-bottom))}
 #mp-picker .mp-row{display:flex;gap:8px;align-items:center}#mp-picker .mp-row>*:first-child{flex:1}
 #mp-picker .mp-buttons{display:flex;gap:7px;overflow-x:auto;padding:10px 0;scrollbar-width:none}#mp-picker .mp-buttons button{flex:none;border:1px solid #36516b;border-radius:18px;background:#132639;color:#c9d8e4;padding:8px 11px;font-size:12px}
 #mp-picker .mp-buttons button.active{border-color:#46d9f5;color:white;background:#145171}
 #mp-picker .mp-list{max-height:31dvh;overflow:auto}
 #mp-picker .mp-item{padding:9px 0;display:flex;align-items:center;gap:9px;border-bottom:1px solid #23384c}
 #mp-picker .mp-item>div{flex:1;min-width:0}#mp-picker .mp-item b{font-size:13.5px}#mp-picker .mp-item small{display:block;color:#99b3c4;margin-top:3px}
 #mp-picker .mp-picked{border:1px solid #284f67;background:#0c2333;border-radius:12px;padding:10px;margin-top:12px}
 #mp-picker .mp-picked input{width:69px;padding:7px}
 #mp-picker .mp-item button{padding:7px 10px}#mp-picker .mp-sub{color:#a9becc;font-size:12px;margin:5px 0 9px}
 #mp-picker .mp-actions{display:flex;gap:9px}#mp-picker .mp-actions button{flex:1}
 #mp-summary .mp-total-row{display:flex;gap:8px;align-items:center;font-size:12px;border-bottom:1px solid #203143;padding:7px 0}
 #mp-summary .mp-total-row>span:first-child{flex:1}#mp-summary .mp-muted{color:#98abbb}
 `;document.head.appendChild(css);
 const el=document.createElement('div');el.id='mp-picker';el.className='hidden';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Build a meal');
 el.innerHTML=`<div class="mp-body"><div class="mp-row"><div><h2 style="margin:0">Build a meal</h2><div class="mp-sub" id="mp-context"></div></div><button class="btn alt sm" data-mp="close">✕</button></div>
 <div class="mp-buttons" id="mp-type"><button class="active" data-mp="type" data-val="recipe">Complete meals</button><button data-mp="type" data-val="food">Individual foods</button></div>
 <input id="mp-search" placeholder="Search meals or foods" autocomplete="off">
 <div class="mp-buttons" id="mp-cats"></div><div class="mp-list" id="mp-list"></div>
 <div class="mp-picked"><b>Meal selection</b><div id="mp-chosen"></div><div class="mp-sub" id="mp-nutrition"></div></div>
 <label for="mp-custom">Optional custom description / ingredients</label><textarea id="mp-custom" placeholder="Any additional ingredients or instructions"></textarea>
 <div class="mp-sub">Estimates vary by recipe, brand and preparation. Planning a meal does not log it as eaten. Original entries are preserved until you save.</div>
 <div class="mp-actions"><button class="btn danger" data-mp="clear">Clear</button><button class="btn" data-mp="save">Save meal</button></div></div>`;
 document.body.appendChild(el);
 el.addEventListener('click',onClick);
 el.addEventListener('input',e=>{if(e.target.id==='mp-search')renderList();else if(e.target.matches('[data-mp-qty]')){const q=Math.max(0.25,Math.min(12,+e.target.value||1));if(s.mode==='recipe')s.servings=q;else s.foods.set(e.target.dataset.mpQty,q);renderPicked(false);}});
 el.addEventListener('click',e=>{if(e.target===el)close();});
}
function open(btn){
 if(!window.Nutrition||!window.Fitness)return;
 const pid=window.Fitness.selected(),d=btn.dataset.d,slot=btn.dataset.s,n=window.Nutrition.N(pid),old=data.fitness?.plans2?.[pid]?.[d]?.[slot]||'',det=detailAt(pid,d,slot);
 s={pid,d,slot,mode:det?.kind==='foods'?'food':'recipe',category:'All',recipeId:det?.kind==='recipe'?det.recipeId:null,servings:det?.kind==='recipe'?det.servings:1,foods:new Map(det?.kind==='foods'?(det.foods||[]):[])};
 ensure();$('mp-context').textContent=(n.slots.find(x=>x.id===slot)?.name||'Meal')+' · '+new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
 $('mp-search').value='';
 $('mp-custom').value=det?.custom||(!det?old:'');
 $('mp-picker').classList.remove('hidden');renderTypes();renderCategories();renderList();renderPicked();$('mp-search').focus();
}
function close(){if($('mp-picker'))$('mp-picker').classList.add('hidden');s=null;}
function renderTypes(){$('mp-type').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.val===s.mode));}
function renderCategories(){
 const options=s.mode==='recipe'?['All','Breakfast','Lunch','Dinner']:categories.map(c=>c[0]);
 if(!options.includes(s.category))s.category='All';
 $('mp-cats').innerHTML=options.map(c=>`<button data-mp="cat" data-val="${c}" class="${s.category===c?'active':''}">${esc(c)}</button>`).join('');
}
function renderList(){
 const q=$('mp-search').value.trim().toLowerCase();
 let items=s.mode==='recipe'?recipes.filter(r=>(s.category==='All'||r.category===s.category)&&r.name.toLowerCase().includes(q)):foodList().filter(f=>(s.category==='All'||categories.find(x=>x[0]===s.category)?.[1](f[0]))&&f[0].toLowerCase().includes(q));
 $('mp-list').innerHTML=items.length?items.map(x=>s.mode==='recipe'
 ?`<div class="mp-item"><div><b>${esc(x.name)}</b><small>${x.category} · ~${x.per.cal} cal · ${x.per.p}g protein / serving</small></div><button class="btn sm" data-mp="recipe" data-id="${x.id}">Choose</button></div>`
 :`<div class="mp-item"><div><b>${esc(x[0])}</b><small>${esc(x[1]+' '+x[2])} · ~${x[3]} cal · ${x[4]}g protein</small></div><button class="btn sm" data-mp="food" data-name="${esc(x[0])}">+ Add</button></div>`).join(''):'<p class="mp-sub">No matches. You can describe a custom meal below.</p>';
}
function calc(){
 let out={cal:0,p:0,c:0,f:0,ingredients:[]};
 if(s.mode==='recipe'&&s.recipeId){const r=recipes.find(x=>x.id===s.recipeId);if(r){for(const k of ['cal','p','c','f'])out[k]=r.per[k]*s.servings;out.ingredients=r.ingredients.map(x=>({name:x[0],qty:num(x[1]*s.servings),unit:x[2]}));}}
 else for(const [name,qty] of s.foods){const f=foodByName(name);if(f){for(const [k,i] of [['cal',3],['p',4],['c',5],['f',6]])out[k]+=f[i]*qty;out.ingredients.push({name,qty:num(f[1]*qty),unit:f[2]});}}
 for(const k of ['cal','p','c','f'])out[k]=Math.round(out[k]);
 return out;
}
function renderPicked(update=true){
 if(!s)return;
 if(update===false){const t=calc();$('mp-nutrition').textContent=(s.recipeId||s.foods.size)?`Estimated selected items: ${t.cal} cal · ${t.p}g protein · ${t.c}g carbs · ${t.f}g fat`:'';return;}
 const selected=s.mode==='recipe'?recipes.find(x=>x.id===s.recipeId):null;
 if(s.mode==='recipe')$('mp-chosen').innerHTML=selected?`<div class="mp-item"><div><b>${esc(selected.name)}</b><small>Servings / portions</small></div><input type="number" min=".25" max="12" step=".25" value="${s.servings}" data-mp-qty="recipe" aria-label="Number of portions"></div>`:'<p class="mp-sub">Choose a complete meal above.</p>';
 else $('mp-chosen').innerHTML=[...s.foods].map(([name,qty])=>`<div class="mp-item"><div><b>${esc(name)}</b></div><input type="number" min=".25" max="12" step=".25" value="${qty}" data-mp-qty="${esc(name)}"><button class="btn alt sm" data-mp="remove" data-name="${esc(name)}">✕</button></div>`).join('')||'<p class="mp-sub">Choose individual foods above.</p>';
 const t=calc();$('mp-nutrition').textContent=(selected||s.foods.size)?`Estimated selected items: ${t.cal} cal · ${t.p}g protein · ${t.c}g carbs · ${t.f}g fat`:'';
}
function onClick(e){
 const b=e.target.closest('[data-mp]');if(!b||!s)return;
 const a=b.dataset.mp;
 if(a==='close'){close();return;}
 if(a==='type'){s.mode=b.dataset.val;s.category='All';$('mp-search').value='';renderTypes();renderCategories();renderList();renderPicked();return;}
 if(a==='cat'){s.category=b.dataset.val;renderCategories();renderList();return;}
 if(a==='recipe'){s.recipeId=b.dataset.id;s.servings=1;renderPicked();return;}
 if(a==='food'){s.foods.set(b.dataset.name,(s.foods.get(b.dataset.name)||0)+1);renderPicked();return;}
 if(a==='remove'){s.foods.delete(b.dataset.name);renderPicked();return;}
 if(a==='clear'){
  if(!confirm('Remove this planned meal?'))return;
  window.Nutrition.setPlan(s.pid,s.d,s.slot,'');deleteDetail(s.pid,s.d,s.slot);persist();close();render();return;
 }
 if(a==='save'){
  const r=recipes.find(x=>x.id===s.recipeId),extra=$('mp-custom').value.trim();
  const parts=s.mode==='recipe'?(r?[`${r.name} (${num(s.servings)} serving${s.servings===1?'':'s'})`]:[]):[...s.foods].map(([n,q])=>q===1?n:`${q} × ${n}`);
  if(extra)parts.push(extra);
  const text=parts.join(', ');
  if(!text){toast('Choose a meal, select foods, or enter a custom description.');return;}
  if(text.length>120){toast('The plan entry must be 120 characters or fewer. Shorten it.');return;}
  window.Nutrition.setPlan(s.pid,s.d,s.slot,text);
  const t=calc(),detail={kind:s.mode,text,custom:extra,macros:{cal:t.cal,p:t.p,c:t.c,f:t.f},ingredients:t.ingredients,updatedAt:new Date().toISOString()};
  if(s.mode==='recipe'){detail.recipeId=s.recipeId;detail.servings=s.servings;}else detail.foods=[...s.foods];
  putDetail(s.pid,s.d,s.slot,detail);
  try{log('meal_plan_updated',null,`${s.d} · ${text}`);}catch(_){}
  persist();close();render();toast('Meal saved.');return;
 }
}
function fillWeek(pid,offset){
 const n=window.Nutrition.N(pid),dates=getWeek(pid,offset),plan=data.fitness?.plans2?.[pid]||{};
 const missing=[];for(let di=0;di<dates.length;di++)for(const slot of n.slots){if(plan[dates[di]]?.[slot.id])continue;missing.push({date:dates[di],di,slot});}
 if(!missing.length){toast('Every meal slot already has a plan.');return;}
 if(!confirm('Fill '+missing.length+' empty meal slots with common recipes for the week? Existing meals will not change. Recipes and portions can be edited afterward.'))return;
 let count=0;
 for(const m of missing){
  const label=m.slot.name.toLowerCase();
  const grp=/breakfast|first|meal 1/i.test(label)?'Breakfast':/lunch|midday|meal 2|meal 3/i.test(label)?'Lunch':/snack/i.test(label)?'Breakfast':'Dinner';
  const opts=recipes.filter(r=>r.category===grp);
  const recipe=opts[(m.di+count)%opts.length];
  const mealText=recipe.name+' (1 serving)';
  window.Nutrition.setPlan(pid,m.date,m.slot.id,mealText);
  putDetail(pid,m.date,m.slot.id,{kind:'recipe',text:mealText,custom:'',recipeId:recipe.id,servings:1,macros:{...recipe.per},
   ingredients:recipe.ingredients.map(i=>({name:i[0],qty:num(i[1]),unit:i[2]})),updatedAt:new Date().toISOString()});
  count++;
 }
 try{log('meal_week_autofilled',null,count+' blank slots filled with starter recipes');}catch(_){}
 persist();render();toast('Filled '+count+' meal slots. Review portions and build your grocery list.');
}
function installSummary(){
 const plan=$('nu-plan');if(!plan||!window.Nutrition||!window.Fitness)return;
 const pid=window.Fitness.selected(),offset=[...plan.querySelectorAll('[data-nu="pweek"]')].find(b=>b.disabled)?.dataset.v;
 const week=weekSummary(pid,offset==='1'?1:0);
 let el=$('mp-summary');if(!el){el=document.createElement('div');el.id='mp-summary';el.className='panel';plan.insertAdjacentElement('afterend',el);}
 const known=week.reduce((a,d)=>a+d.known,0),unmeasured=week.reduce((a,d)=>a+d.missing,0),sum=k=>week.reduce((v,d)=>v+d[k],0);
 el.innerHTML=`<h2>Planned nutrition · 7 days</h2><p class="mp-muted small">Estimates include meals built with the picker. Typed or older meals have no calculated values until edited.</p>
 ${week.map(d=>`<div class="mp-total-row"><span>${new Date(d.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</span><span>${d.known?d.cal+' cal · '+d.p+'g P · '+d.c+'g C · '+d.f+'g F':'—'}${d.missing?' · '+d.missing+' unmeasured':''}</span></div>`).join('')}
 <div class="mp-total-row"><b style="flex:1">Weekly known total</b><b>${sum('cal')} cal · ${sum('p')}g P · ${sum('c')}g C · ${sum('f')}g F</b></div>
 <p class="mp-muted small">Known: ${known} planned meals. Unmeasured: ${unmeasured}. Weekly total is partial if any meals are unmeasured; portion estimates are not nutrient-label measurements.</p>
 <div class="actions"><button class="btn alt sm" id="mp-fill-week">✨ Fill empty slots</button><button class="btn alt sm" id="mp-grocery-button">🛒 Build grocery list from this week</button></div>`;
 $('mp-fill-week').onclick=()=>fillWeek(pid,offset==='1'?1:0);
 $('mp-grocery-button').onclick=()=>{const b=plan.querySelector('[data-nu="pweek"]:disabled');const w=b?.dataset.v||'0';const btn=document.querySelector('#gr-panel [data-gr="plan"][data-v="'+w+'"]');if(btn)btn.click();else toast('Open Grocery list to build from planned meals.');};
}
const prev=window.render;
window.render=function(){const out=prev.apply(this,arguments);if(window.view==='meals'||typeof view!=='undefined'&&view==='meals')installSummary();return out;};
document.addEventListener('click',e=>{
 const b=e.target.closest('#nu-plan [data-nu="plan"]');if(!b)return;
 if(!window.Nutrition||!window.Fitness)return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();open(b);
},true);
document.addEventListener('click',e=>{if(e.target.closest('[data-nu="pweek"],[data-nu="copyweek"]'))setTimeout(installSummary,0);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&s)close();});
window.MealPlanner={recipes,detailAt,weekSummary,groceryIngredientsForMeal,planIngredients:(pid,date,slot)=>{
 const p=detailAt(pid,date,slot);return p?.ingredients||[];
}};
})();