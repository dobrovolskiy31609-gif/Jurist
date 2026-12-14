'use strict';
const L=Ledger, $=id=>document.getElementById(id);
const native=window.BudgetAndroid, key='budget.bc.v1';
const icons={
 home:'M3 10 12 3 21 10V20H15V14H9V20H3Z',
 hist:'M5 5h16M5 12h16M5 19h16M2 5h.1M2 12h.1M2 19h.1',
 plan:'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5ZM3 10H21M8 3V7M16 3V7M8 15 11 18 16 13',
 team:'M15 21V19Q15 15 9 15T3 19V21M12.5 8A3.5 3.5 0 1 1 5.5 8 3.5 3.5 0 1 1 12.5 8M16 5Q21 8 16 11M17 15Q22 16 21 21',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12 3 3 0 1 1 15 12',
 off:'M2 2 22 22M4 8 2 12Q9 21 16 18M8 6Q15 2 22 12L19 15',
 gear:'M4 6H14M18 6H21M4 12H7M11 12H21M4 18H14M18 18H21M18 6A2 2 0 1 1 14 6 2 2 0 1 1 18 6M11 12A2 2 0 1 1 7 12 2 2 0 1 1 11 12M18 18A2 2 0 1 1 14 18 2 2 0 1 1 18 18',
 in:'M12 5V19M5 12H19',out:'M5 12H19',move:'M3 8H21L16 3M21 16H3L8 21',
 pay:'M5 19 19 5M9 7A2 2 0 1 1 5 7 2 2 0 1 1 9 7M19 17A2 2 0 1 1 15 17 2 2 0 1 1 19 17',
 cash:'M2 5H22V19H2ZM15 12A3 3 0 1 1 9 12 3 3 0 1 1 15 12M5 12h.2M19 12h.2',
 bank:'M2 9 12 3 22 9ZM3 21H21M6 12V18M12 12V18M18 12V18',
 left:'M15 6 9 12 15 18',right:'M9 6 15 12 9 18',x:'M6 6 18 18M18 6 6 18',
 down:'M6 9 12 15 18 9',edit:'M15 5 19 9M4 16 17 3 21 7 8 20 3 21Z',
 save:'M12 3V16M7 11 12 16 17 11M3 16V21H21V16',
 restore:'M3 11A9 9 0 1 1 5 18M3 4V11H10M12 7V12L16 14',
 table:'M3 4H21V20H3ZM3 10H21M3 15H21M10 10V20',
 ok:'M4 12 10 18 20 6'
};
const svg=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[n]}"/></svg>`;
const logo=`<svg viewBox="0 0 40 44" class="brandicon" aria-hidden="true"><path fill="#142d47" d="M20 0L39 10V32L20 44 1 32V10Z"/><path d="M8 15 20 9 32 15ZM9 18H31M12 21V29M17 21V31M23 21V31M28 21V29M10 32L20 37 30 32" stroke="#e5c38c" fill="none" stroke-width="1.7"/></svg>`;
const arch=`<svg class="arch" fill="none" viewBox="0 0 210 170" stroke="currentColor" stroke-width="1"><path d="M4 66L122 6 240 66ZM9 70H235M16 76H228M19 80H225M28 60L122 14 217 60ZM16 157H228M12 161H232M8 166H236"/><circle cx="122" cy="41" r="13"/><circle cx="122" cy="41" r="10"/>${[24,58,92,126,160,194].map(x=>`<path transform="translate(${x} 82)" d="M0 0H25L22 7H3ZM4 10H21M6 11 4 64H21L19 11M10 11 9 64M15 11 16 64M3 67H22M1 70H24M0 72H25"/>`).join('')}</svg>`;
const tabs={home:'Главная',hist:'Операции',plan:'План',team:'Команда'},types={in:'Доход',out:'Расход',move:'Перевод',pay:'Выплата процентов'};
const services={legal:'Юридические услуги',eg:'ЕГИСЗ · разовые',account:'Бухгалтерия · ежемесячно',sub:'Абонентское обслуживание',lic:'Лицензирование',audit:'Аудит',court:'Суды',other:'Другое'};
const articles={office:'Аренда офиса',salary:'Зарплата',tax:'Налоги',clean:'Уборка офиса',internet:'Связь и интернет',bills:'Коммунальные платежи',soft:'Программы и сервисы',ads:'Реклама',other:'Другое'};
const wallets={bank:'На счёте',cash:'Наличные'};
const months='Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ');
const nameMonth=m=>months[+m.slice(5,7)-1]+' '+m.slice(0,4);
const dateStr=d=>d.split('-').reverse().join('.');
const esc=s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
const current=()=>L.month(L.today());
let d=L.fresh(),tab='home',m=current(),filter='any',search='',hide=false,failed=false,action=null,timer;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,11);
const rub=n=>hide?'••••':(n<0?'−':'')+Math.floor(Math.abs(n)/100).toLocaleString('ru-RU').replace(/\s/g,' ') + (n%100?','+L.pad(Math.abs(n)%100):'')+' ₽';
const raw=n=>n?String(n/100).replace('.',','):'';
const cash=(n,cls='')=>`<b class="money ${cls}">${rub(n)}</b>`;
const row=(k,n,major=false)=>`<div class="row ${major?'major':''}"><span>${k}</span>${cash(n,n<0?'neg':'')}</div>`;
const icon=(a,n,label)=>`<button type="button" class="icon" data-a="${a}" aria-label="${label}">${svg(n)}</button>`;
const btn=(a,t,c='',n='')=>`<button class="btn ${c}" data-a="${a}" type="button">${n?svg(n):''}${t}</button>`;
const link=(a,t,n='')=>`<button class="txt" data-a="${a}" type="button">${n?svg(n):''}${t}</button>`;
const sec=(title,right='')=>`<div class="sec"><h2>${title}</h2>${right}</div>`;
const card=(body,cl='')=>`<div class="card ${cl}">${body}</div>`;
const empty=(title,desc,n='hist')=>card(`<div class="empty"><span class="bubble">${svg(n)}</span><h3>${title}</h3><p>${desc}</p></div>`);
const staffName=id=>d.staff.find(s=>s.id===id)?.name||'';
const cat=t=>(t.kind==='in'?services:articles)[t.category]||'';
const name=t=>t.kind==='move'?(t.wallet==='cash'?'Из кассы на счёт':'Со счёта в кассу'):t.kind==='pay'?staffName(t.who):t.party||t.title||cat(t)||types[t.kind];
const description=t=>[t.kind==='pay'?types.pay:t.party?t.title||cat(t):t.title?cat(t):'',t.kind!=='move'?wallets[t.wallet]:''].filter(Boolean).join(' · ');
const recent=xs=>[...xs].reverse().sort((a,b)=>b.date.localeCompare(a.date));
const entry=(a,n,title,desc='',right='')=>`<button type="button" class="entry ${n}" data-a="${a}"><span class="bubble">${svg(n)}</span><span class="grow">${esc(title)}${desc?`<small>${esc(desc)}</small>`:''}</span>${right||svg('right')}</button>`;
const txList=xs=>xs.length?card(xs.map(t=>entry('tx:'+t.id,t.kind,name(t),[dateStr(t.date).slice(0,5),description(t)].filter(Boolean).join(' · '),`<b class="money ${t.kind==='in'?'pos':''}">${hide||t.kind==='move'?'':t.kind==='in'?'+':'−'}${rub(t.sum)}</b>`)).join(''),'list'):empty('Операций пока нет','Добавьте доход или расход. Здесь появятся записи за выбранный месяц.');
const quick=()=>`<div class="quick">${['in','out','move'].map(k=>`<button class="${k}" data-a="new:${k}"><span class="bubble">${svg(k)}</span>${types[k]}</button>`).join('')}</div>`;
const bar=()=>`<div class="bar">${icon('prev','left','Предыдущий месяц')}<button class="flex" data-a="month">${nameMonth(m)}${svg('down')}</button>${icon('next','right','Следующий месяц')}</div>`;
function goal(a){
  const g=a.g,pc=g.target?Math.round(a.fact/g.target*100):0;
  return card(`<div class="spread"><h3>План продаж</h3>${link('goal',g.target?'Изменить':'Задать','edit')}</div>${g.target?
  `<div class="spread"><span>${cash(a.fact)} <small>из ${rub(g.target)}</small></span><b>${pc}%</b></div><div class="track"><i style="width:${Math.min(100,pc)}%"></i></div><p>${g.mode==='cash'?'По поступлениям':'По договорам'} · ${a.fact>=g.target?'План выполнен':'Осталось '+rub(g.target-a.fact)}</p>`:
  '<p>Задайте цель по поступлениям или договорам на выбранный месяц.</p>'}`);
}
function home(){
  const b=L.balances(d),a=L.monthly(d,m),f=L.forecast(d,current());
  const wallet=k=>`<div><span class="sub flex">${svg(k)}${wallets[k]}</span>${cash(b[k])}</div>`;
  return `<header><div class="flex">${logo}<div class="brand">БУДУНОВ<small>КОНСАЛТ</small></div></div>${icon('settings','gear','Настройки')}</header>
  <div class="hero">${arch}<div class="flex sub">Всего денег ${icon('hide',hide?'off':'eye',hide?'Показать суммы':'Скрыть суммы')}</div>
  <div class="total money" style="${rub(b.sum).length>14?'font-size:clamp(23px,6.6vw,36px)':''}">${rub(b.sum)}</div>
  <div class="split">${wallet('cash')}${wallet('bank')}</div></div>${quick()}
  ${d.ready?'':`<button class="hint" data-a="start">${svg('cash')}<span>Указать начальные остатки</span>${svg('right')}</button>`}
  ${card(row('К выплате сотрудникам',b.due)+row('Платежи до конца месяца',f.due)+row('Свободно сейчас',f.free,true))}
  ${bar()}
  ${card(`<div class="split kpis"><div><small>Поступления</small>${cash(a.income,'pos')}</div><div><small>Расходы</small>${cash(a.costs,'neg')}</div></div>${row('Начислено процентов',a.earned)}${row('Итог месяца',a.net,true)}
  <details><summary>Как посчитан итог</summary><p>Из поступлений вычтены начисленные проценты и обычные расходы. Выплата этих процентов уменьшает долг и деньги на счёте.</p><div class="divider"></div>${row('Компании после процентов',a.income-a.earned)}${row('Выплачено процентов',a.paid)}${row('Изменение денег',a.income-a.costs-a.paid)}</details>`)}
  ${goal(a)}${sec('Последние операции',link('tab:hist','Все','right'))}${txList(recent(a.tx).slice(0,4))}`;
}
function journal(){
  let xs=recent(L.monthly(d,m).tx).filter(t=>(filter==='any'||filter===t.kind)&&[name(t),t.title,t.party,t.note,cat(t),staffName(t.who),staffName(t.extra),dateStr(t.date)].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
  return txList(xs);
}
function historyPage(){
  return bar()+quick()+`<input type="search" id="search" aria-label="Поиск операций" placeholder="Клиент, услуга, сотрудник" value="${esc(search)}"><div class="chips">${Object.entries({any:'Все',...types}).map(([k,v])=>`<button class="chip ${k===filter?'on':''}" data-a="filter:${k}">${v}</button>`).join('')}</div><div id="results">${journal()}</div>`+btn('new:pay','Выплатить проценты','light','pay');
}
function planPage(){
  const a=L.monthly(d,m),f=L.forecast(d,m),cur=m>=current();
  const shown=f.rows.filter(p=>L.month(p.date)===m||(m===current()&&p.left));
  const pending=shown.filter(p=>p.left),done=shown.filter(p=>!p.left);
  function planRow(p){
    const late=p.date<L.today()&&p.left;
    return entry('item:'+p.key,p.kind,name(p),[late?'Просрочено':'',dateStr(p.date),p.repeat?'Каждый месяц':'',p.done?(p.left?'Частично':'Закрыто'):''].filter(Boolean).join(' · '),cash(p.left||p.sum,late?'neg':p.kind==='in'?'pos':''));
  }
  return bar()+goal(a)+`<div class="split">${btn('plan:in','Жду оплату','','in')}${btn('plan:out','К оплате','','in')}</div>`+
    (cur?card(`<h3>До конца месяца</h3><div class="divider"></div>${row('Ждём от клиентов',f.waiting)}${row('Из них компании',f.net)}${row('Осталось оплатить',f.due)}${row('Прогноз свободных денег',f.expect,true)}<p>Из денег компании вычтены долги сотрудникам и предстоящие расходы. Добавлены ожидаемые оплаты за вычетом процентов. Просроченные платежи учтены.</p>`):'')+
    sec('Предстоящие платежи')+(pending.length?card(pending.map(planRow).join(''),'list'):empty('Нет открытых платежей','Добавьте ожидаемую оплату клиента, аренду, зарплату или другие расходы.','plan'))+
    (done.length?sec('Закрытые')+card(done.map(planRow).join(''),'list'):'');
}
function team(){
  const b=L.balances(d);
  return `<div class="hero"><span class="sub">Долг по процентам за всё время</span><div class="total money">${rub(b.due)}</div><div class="split"><div><span class="sub">Начислено</span>${cash(b.staff.reduce((n,x)=>n+x.earned,0))}</div><div><span class="sub">Выплачено</span>${cash(b.staff.reduce((n,x)=>n+x.paid,0))}</div></div></div>`+
    card(entry('rules','pay','Проценты за услуги','ЕГИСЗ, бухгалтерия и общий процент'),'list')+sec('Сотрудники',link('person','Добавить','in'))+
    b.staff.map(s=>card(`<div class="spread"><h3>${esc(s.name)}</h3>${icon('person:'+s.id,'edit','Изменить')}</div><div class="divider"></div>${s.opening?row('Долг на старте',s.opening):''}${row('Начислено',s.earned)}${row('Выплачено',s.paid)}${s.advance?row('Аванс',s.advance,true):row('Осталось выплатить',s.due,true)}${btn('pay:'+s.id,s.due?'Выплатить':'Выдать аванс','light')}`)).join('');
}
function render(){
  $('nav').innerHTML=Object.entries(tabs).map(([k,v])=>`<button class="${k===tab?'on':''}" data-a="tab:${k}"><span>${svg(k)}</span>${v}</button>`).join('');
  $('root').innerHTML=tab==='home'?home():`<header><h1>${tabs[tab]}</h1>${icon('settings','gear','Настройки')}</header>`+({hist:historyPage,team,plan:planPage})[tab]();
}

function toast(s){ clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=s;timer=setTimeout(()=>$('toast').hidden=true,3200) }
function closeSheet(){
  action=null;$('overlay').hidden=true;$('modal').innerHTML='';document.body.classList.remove('lock');
}
function modal(title,body,save,text='Сохранить',extra=''){
  action=save;
  $('modal').innerHTML=`<div class="top"><h2 id="modalName">${esc(title)}</h2>${icon('close','x','Закрыть')}</div><form id="form">${body}<div role="alert" id="error"></div>${save?`<button type="submit" class="btn">${text}</button>`:''}${extra}</form>`;
  $('overlay').hidden=false;document.body.classList.add('lock');$('modal').scrollTop=0;
}
function persist(next,msg='Сохранено',replace=false){
  if(failed&&!replace)throw Error('Сначала восстановите данные из резервной копии.');
  L.check(next);
  const json=JSON.stringify(next);
  if(json.length>3000000) throw Error('Превышен размер базы. Сохраните резервную копию.');
  if(native){if(!native.write(json))throw Error('Не удалось сохранить. Проверьте свободное место.')}
  else localStorage.setItem(key,json);
  d=next;failed=false;closeSheet();render();toast(msg);
}
const update=(field,item)=>({...d,[field]:d[field].some(x=>x.id===item.id)?d[field].map(x=>x.id===item.id?item:x):[...d[field],item]});
const del=(field,id)=>btn('delete:'+field+':'+id,'Удалить','danger');
const opt=(values,v)=>Object.entries(values).map(([k,t])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(t)}</option>`).join('');
const sel=(id,title,values,v)=>`<label>${title}<select id="${id}">${opt(values,v)}</select></label>`;
const field=(id,title,v='',ph='',props='',cls='')=>`<label class="${cls}">${title}<input id="${id}" autocomplete="off" maxlength="160" placeholder="${esc(ph)}" value="${esc(v)}" ${props}></label>`;
const amt=(id,title,v,cls='')=>field(id,title,raw(v),'0','inputmode="decimal"',cls);
const date=(v,max=false)=>field('date','Дата',v,'',`type="date" min="${d.start}" max="${max?L.today():'2099-12-31'}" required`);
const note=t=>`<div class="note">${t}</div>`;
const val=id=>$(id).value.trim();
const number=(id,zero=true)=>L.amount(val(id),zero);
const people=(none=false)=>Object.fromEntries([...(none?[['','Без начисления']]:[]),...d.staff.map(s=>[s.id,s.name])]);
const pair=(a,b)=>`<div class="split">${a}${b}</div>`;
const check=(id,title,v)=>`<label class="inline"><input id="${id}" type="checkbox" ${v?'checked':''}>${title}</label>`;
function settings(){
  modal('Настройки',`<p>Будунов Консалт · Бюджет 1.0</p>${entry('start','cash','Начальные остатки','Начало учёта с '+dateStr(d.start))}${entry('rules','pay','Проценты за услуги')}${entry('backup','save','Сохранить копию','Все данные в одном файле JSON')}${entry('import','restore','Восстановить из копии')}${entry('csv','table','Выгрузить операции','CSV для Excel и Google Таблиц · весь период')}${note('Данные хранятся на этом устройстве. Перед удалением приложения или сменой телефона сохраните копию в отдельном месте. Файлы экспорта не зашифрованы.')}`);
}
function start(){
  modal('Начало учёта',`<p>Укажите деньги на начало выбранного дня. Поступления за этот день вносите отдельно.</p>${field('begin','Дата начала',d.start,'',`type="date" max="${L.today()}" required`)}${amt('cash','Наличные, ₽',d.cash)}${amt('bank','На счёте, ₽',d.bank)}${d.tx.length?note('Изменение начальных сумм пересчитает остатки. Введённые операции сохранятся.'):''}`,()=>{
    const next={...d,ready:true,start:val('begin'),cash:number('cash'),bank:number('bank')};
    L.check(next); if(m<L.month(next.start))m=L.month(next.start);
    persist(next,'Остатки сохранены');
  });
}
function editGoal(){
  const g=L.monthly(d,m).g;
  modal('План продаж',`<p>${nameMonth(m)}</p>${amt('target','План на месяц, ₽',g.target,'big')}${sel('mode','Как считать выполнение',{cash:'Полученные деньги',contracts:'Подписанные договоры'},g.mode)}<div id="contractsBox">${amt('contracts','Сумма подписанных договоров, ₽',g.contracts)}</div>${note('Договоры и план не меняют остатки. Полученные деньги вносите через «Доход».')}`,()=>{
    persist({...d,goals:{...d.goals,[m]:{mode:val('mode'),target:number('target'),contracts:number('contracts')}}});
  });
  ($('mode').onchange=()=>$('contractsBox').hidden=val('mode')==='cash')();
}
function person(id){
  const s=d.staff.find(x=>x.id===id)||{id:uid(),name:'',base:0,opening:0};
  const linked=d.tx.concat(d.plans).some(t=>t.who===id||t.extra===id)||Object.values(d.rules).some(r=>r.id===id);
  modal(id?'Сотрудник':'Новый сотрудник',field('personName','Имя',s.name,'Имя или должность','required')+amt('base','Процент по умолчанию, %',s.base)+amt('opening','Долг сотруднику на старте, ₽',s.opening)+note('Ставку можно изменить в конкретном поступлении. Для автоматического выбора по услуге откройте «Проценты за услуги».'),()=>{
    const name=val('personName');
    if(!name||d.staff.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase()))throw Error('Укажите уникальное имя.');
    persist(update('staff',{...s,name,base:L.rate(val('base')),opening:number('opening')}));
  },'Сохранить',id&&!linked?del('staff',id):'');
}
function rules(){
  const keys=['eg','account','all'];
  modal('Проценты за услуги',`<p>Ставки подставляются в новые записи. Укажите 0, чтобы отключить правило.</p>`+
    keys.map(k=>`<div class="sec"><h3>${services[k]||'Дополнительно со всех поступлений'}</h3></div>${pair(sel(k,'Сотрудник',people(),d.rules[k].id),amt(k+'Rate','Ставка, %',d.rules[k].rate))}`).join('')+
    note('Если бухгалтер уже получает долю за услугу, общий процент этому же сотруднику второй раз не начисляется.'),()=>{
      const next={};
      for(const k of keys)next[k]={id:val(k),rate:L.rate(val(k+'Rate'))};
      persist({...d,rules:next});
    });
}
function item(key){
  const p=L.schedule(d,key.split('_')[1]).find(x=>x.key===key);
  const src=d.plans.find(x=>x.id===p.id);
  const links=d.tx.filter(x=>x.link===key);
  const mayStop=p.repeat&&!src.stop&&!d.tx.some(t=>t.link.startsWith(p.id+'_')&&t.link>key);
  modal(name(p),`<p>${dateStr(p.date)} · ${esc(cat(p))}</p><p>${esc([p.title,p.note].filter(Boolean).join(' · '))}</p><div class="divider"></div>${row('Сумма',p.sum)}${row(p.kind==='in'?'Получено':'Оплачено',p.done)}${row('Осталось',p.left,true)}
  ${p.left?btn('settle:'+key,p.kind==='in'?'Записать поступление':'Оплатить','',p.kind):''}${btn('editplan:'+p.id,'Изменить план','light','edit')}
  ${mayStop?btn('stop:'+key,'Не повторять со следующего месяца','light'):''}${links.length?sec('Связанные операции')+txList(links):''}`);
}
function edit(kind,id='',plan=false,relation='',personId=''){
  const group=plan?'plans':'tx',old=d[group].find(x=>x.id===id);
  const ref=relation?L.schedule(d,relation.split('_')[1]).find(x=>x.key===relation):null;
  const inc=kind==='in',exp=kind==='out',pay=kind==='pay',move=kind==='move';
  const baseDate=m===current()?L.today():m+'-01'<d.start?d.start:m+'-01';
  const firstDate=(!plan&&(m!==current()||relation))?L.today():baseDate;
  const initial=old||ref||{};
  const selected=initial.category||(inc?'legal':'other');
  const due=L.balances(d).staff.find(s=>s.id===personId)?.due;
  const heading=plan?(inc?'Ожидаемая оплата':'Плановый расход'):types[kind];
  const content=amt('sum','Сумма, ₽',ref?ref.left:old?.sum||due,'big')+
    (relation?note('По плану от '+dateStr(ref.date)+'. Для частичной оплаты измените сумму.'):'')+
    (plan?date(old?.date||firstDate):pair(date(old?.date||firstDate,true),sel('wallet',inc?'Куда поступило':'Откуда',wallets,old?.wallet||'bank')))+
    (move?'<div class="note" id="moveText"></div>':'')+
    (pay?sel('who','Сотрудник',people(),old?.who||personId)+'<div class="note" id="payInfo"></div>':'')+
    (inc||exp?
      field('party',inc?'От кого':'Кому',initial.party,inc?'Клиент или организация':'Получатель')+
      sel('category',inc?'Блок услуг':'Статья расхода',inc?services:articles,selected)+
      field('title',inc?(plan?'За что ждём оплату':'За что получили'):'Назначение',initial.title,inc?'Уточнение услуги':'За что платим'):'')+
    (inc?`<div class="sec"><h3>Проценты</h3></div>${pair(sel('who','Сотрудник',people(true),initial.who),amt('rate','Ставка, %',initial.rate))}
    <div id="extraBox">${pair(sel('extra','Дополнительно',people(true),initial.extra),amt('extraRate','Ставка, %',initial.extraRate))}</div><div class="note" id="split"></div>`:'')+
    (plan?check('repeat','Повторять каждый месяц',old?.repeat)+`<div id="recurring">${field('day','День месяца',old?.day||'','Как в дате','type="number" min="1" max="31"')}${amt('before','Оплачено до старта в первом месяце, ₽',old?.before)}${old?.stop?check('restart','Возобновить после '+nameMonth(old.stop),false):''}</div>`:
     inc||exp?sel('link','Связать с планом',{'':'Без плана'},''):'')+
     field('note','Комментарий',initial.note,'Необязательно')+
     (plan&&old?.repeat?note('Изменения затронут всю серию. Чтобы задать новую сумму на будущее, завершите эту серию и создайте следующую.'):'');
  modal(heading,content,()=>{
    let t={id:old?.id||uid(),kind,sum:number('sum',false),date:val('date'),party:inc||exp?val('party'):'',category:inc||exp?val('category'):'',title:inc||exp?val('title'):'',note:val('note')};
    if(inc)Object.assign(t,{who:val('who'),rate:L.rate(val('rate')),extra:val('extra'),extraRate:L.rate(val('extraRate'))});
    if(pay)t.who=val('who');
    if(plan){
      const repeat=$('repeat').checked;
      Object.assign(t,{repeat,day:repeat?+val('day'):0,before:repeat?number('before'):0,stop:repeat&&!$('restart')?.checked?old?.stop||'':''});
    }else{
      Object.assign(t,{wallet:val('wallet'),link:$('link')?val('link'):''});
      if(t.link){
        const p=L.schedule({...d,tx:d.tx.filter(x=>x.id!==id)},t.link.split('_')[1]).find(p=>p.key===t.link);
        if(t.sum>p.left)throw Error('Сумма больше остатка по плану. Отразите разницу отдельно.');
      }
    }
    const next=update(group,t);L.check(next);
    if(plan&&L.schedule(next,d.tx.reduce((u,x)=>x.link&&x.link.split('_')[1]>u?x.link.split('_')[1]:u,L.month(t.date))).some(x=>x.id===t.id&&x.done>x.sum))throw Error('Сумма плана меньше уже оплаченной.');
    m=L.month(t.date);filter='any';search='';persist(next,plan?'План сохранён':'Операция сохранена');
  },plan?'Сохранить план':id?'Сохранить изменения':move?'Перевести':pay?'Выплатить':'Сохранить',id?del(group,id):'');
  function preview(){
    try{
      const sum=number('sum');
      if(inc){
        const rate=L.rate(val('rate')),extraRate=L.rate(val('extraRate'));
        if(rate+extraRate>10000) throw Error('Сумма процентов больше 100%.');
        const [a,b]=L.cuts({kind,sum,rate,extraRate});
        $('split').innerHTML=row('Сотрудникам',a+b)+row('Компании',sum-a-b,true);
      }
      if(pay){
        const s=L.balances({...d,tx:d.tx.filter(x=>x.id!==id)}).staff.find(s=>s.id===val('who'));
        $('payInfo').innerHTML=row('Долг до выплаты',s.due)+(sum>s.due?row('Аванс после выплаты',sum-s.due+s.advance):'');
      }
    }catch(e){if(inc)$('split').textContent=e.message}
  }
  function applyRule(){
    const rule=d.rules[val('category')];
    $('who').value=rule?.rate?rule.id:'';
    $('rate').value=raw(rule?.rate);
    applyExtra(); preview();
  }
  function applyExtra(){
    const r=d.rules.all,yes=r.rate&&r.id!==val('who');
    $('extraBox').hidden=!r.rate;
    $('extra').value=yes?r.id:'';
    $('extraRate').value=yes?raw(r.rate):'';
  }
  if(inc){
    $('extraBox').hidden=!d.rules.all.rate&&!initial.extraRate;
    $('category').onchange=applyRule;
    if(!old&&!ref)applyRule();
    for(const k of ['who','extra'])$(k).onchange=()=>{
      $(k==='who'?'rate':'extraRate').value=raw(d.staff.find(s=>s.id===val(k))?.base);
      if(k==='who')applyExtra();preview();
    };
  }
  if(plan)($('repeat').onchange=()=>$('recurring').hidden=!$('repeat').checked)();
  if(move)($('wallet').onchange=()=>$('moveText').textContent=val('wallet')==='cash'?'Из кассы на счёт. Общая сумма не изменится.':'Со счёта в кассу. Общая сумма не изменится.')();
  if($('link')){
    const picked=relation||old?.link||'';
    const until=[L.shift(current(),12),picked.split('_')[1]||'',m].sort().pop();
    const available=L.schedule({...d,tx:d.tx.filter(t=>t.id!==id)},until).filter(p=>p.left&&p.kind===kind);
    $('link').innerHTML=opt(Object.fromEntries([['','Без плана'],...available.map(p=>[p.key,dateStr(p.date)+' · '+name(p)+' · '+rub(p.left)])]),picked);
    if(!available.length)$('link').parentElement.hidden=true;
    $('link').onchange=()=>{
      const p=available.find(x=>x.key===val('link'));
      if(!p)return;
      for(const k of ['title','party','category',...(inc?['who','extra']:[])])$(k).value=p[k]||'';
      if(!val('sum'))$('sum').value=raw(p.left);
      if(inc){$('rate').value=raw(p.rate);$('extraRate').value=raw(p.extraRate);$('extraBox').hidden=!p.extraRate&&!d.rules.all.rate}
      preview();
    };
  }
  $('form').oninput=preview;preview();
}
function csv(){
  const quote=s=>'"'+(/^[\s]*[=@+\-]/.test(String(s))?"'":'')+String(s??'').replace(/"/g,'""')+'"';
  const data=[['Дата','Вид','Сумма, ₽','Счёт / откуда','Куда переведено','Контрагент','Категория','Назначение','Сотрудник','Ставка, %','Начислено, ₽','Доп. сотрудник','Доп. ставка, %','Доп. начислено, ₽','Компании, ₽','Комментарий','План']];
  for(const t of recent(d.tx)){
    const [a,b]=L.cuts(t);
    data.push([dateStr(t.date),types[t.kind],raw(t.sum),wallets[t.wallet],t.kind==='move'?wallets[t.wallet==='bank'?'cash':'bank']:'',t.party,cat(t),t.title,staffName(t.who),raw(t.rate),raw(a),staffName(t.extra),raw(t.extraRate),raw(b),t.kind==='in'?raw(t.sum-a-b)||'0':'',t.note,t.link]);
  }
  return '\uFEFF'+data.map(r=>r.map(quote).join(';')).join('\r\n');
}
function download(backup){
  const filename='Budunov-'+L.today()+(backup?'.json':'.csv'),text=backup?JSON.stringify(d):csv();
  if(native)native.exportFile(filename,text);
  else{
    const url=URL.createObjectURL(new Blob([text],{type:backup?'application/json':'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
}
function restore(text){
  try{
    if(!text||text.length>3000000)throw Error();
    const next=L.check(JSON.parse(text));
    modal('Восстановить данные?',note(`В копии ${next.tx.length} операций, ${next.plans.length} планов и ${next.staff.length} сотрудников. Начало учёта ${dateStr(next.start)}. Текущие записи будут заменены.`),()=>{
      tab='home';m=current();persist(next,'Копия восстановлена',true);
    },'Заменить текущие данные',btn('close','Отмена','light'));
  }catch(e){toast('Не удалось прочитать копию. Выберите файл JSON из этого приложения.')}
}
window.import64=data=>{try{restore(new TextDecoder().decode(Uint8Array.from(atob(data),c=>c.charCodeAt(0))))}catch(e){toast('Ошибка чтения файла')}};
window.fileResult=ok=>toast(ok?'Файл сохранён':'Не удалось открыть или сохранить файл.');
$('import').onchange=async e=>{try{const file=e.target.files[0];if(file&&file.size<12582912)restore(await file.text());else toast('Файл слишком большой')}catch(e){toast('Ошибка чтения')}e.target.value=''};
function go(t){
  if(!$('overlay').hidden)closeSheet();
  if(tab!==t){search='';filter='any'}
  tab=t;render();window.scrollTo(0,0);
}
function report(e){
  if($('error')){$('error').textContent=e.message;$('error').scrollIntoView({block:'nearest'})}
  else toast(e.message);
}
function dispatch(a,v,id){
  switch(a){
    case 'tab':go(v);break;
    case 'hide':hide=!hide;render();break;
    case 'settings':settings();break;
    case 'start':start();break;
    case 'rules':rules();break;
    case 'person':person(v);break;
    case 'goal':editGoal();break;
    case 'close':closeSheet();break;
    case 'prev':case 'next':{
      const n=L.shift(m,a==='next'?1:-1);
      if(L.validMonth(n)&&n>=L.month(d.start)){m=n;render()}else toast('За пределами периода учёта');
      break;
    }
    case 'month':
      modal('Месяц отчёта',field('period','Месяц',m,'',`type="month" min="${L.month(d.start)}" max="2099-12" required`),()=>{
        if(!L.validMonth(val('period'))||val('period')<L.month(d.start))throw Error('Выберите месяц.');
        m=val('period');closeSheet();render();
      },'Открыть',btn('today','Текущий месяц','light'));break;
    case 'today':m=current();closeSheet();render();break;
    case 'filter':filter=v;render();break;
    case 'new':edit(v);break;
    case 'tx':edit(d.tx.find(t=>t.id===v).kind,v);break;
    case 'pay':edit('pay','',false,'',v);break;
    case 'plan':edit(v,'',true);break;
    case 'editplan':edit(d.plans.find(p=>p.id===v).kind,v,true);break;
    case 'item':item(v);break;
    case 'settle':edit(d.plans.find(p=>p.id===v.split('_')[0]).kind,'',false,v);break;
    case 'stop':{
      const [pid,stop]=v.split('_');
      modal('Остановить повторение?',note('Последний месяц в серии — '+nameMonth(stop)+'.'),()=>persist(update('plans',{...d.plans.find(p=>p.id===pid),stop})),'Остановить');break;
    }
    case 'delete':
      if(v==='plans'&&d.tx.some(t=>t.link.startsWith(id+'_')))throw Error('Сначала отвяжите операции от плана или остановите повторение.');
      modal('Удалить запись?',note(v==='plans'?'Будет удалён план со всеми его повторами.':'Остатки пересчитаются. Отменить удаление нельзя.'),()=>persist({...d,[v]:d[v].filter(t=>t.id!==id)},'Запись удалена'),'Удалить',btn('close','Отмена','light'));break;
    case 'csv':case 'backup':download(a==='backup');break;
    case 'import':if(native)native.openFile();else $('import').click();break;
  }
}
document.addEventListener('click',e=>{
  if(e.target===$('overlay'))return closeSheet();
  const b=e.target.closest('[data-a]');
  if(b){try{dispatch(...b.dataset.a.split(':'))}catch(err){report(err)}}
});
document.addEventListener('submit',e=>{e.preventDefault();try{if(action)action()}catch(err){report(err)}});
document.addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;$('results').innerHTML=journal()}});
window.back=()=>{if(!$('overlay').hidden)closeSheet();else if(tab!=='home')go('home');else if(native)native.minimize()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')window.back()});
try{
  const saved=native?native.read():localStorage.getItem(key);
  if(saved)d=L.check(JSON.parse(saved));
  render();
}catch(err){
  failed=true;
  $('root').innerHTML=sec('Данные недоступны')+note('Не удалось открыть записи. Исходные данные не изменены. Проверьте дату устройства или восстановите резервную копию.')+btn('import','Открыть копию');
}

