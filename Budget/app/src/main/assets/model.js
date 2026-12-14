'use strict';
// Все денежные значения в копейках, ставки в сотых долях процента.
const Ledger = (() => {
  const pad = n => String(n).padStart(2,'0');
  function today(){
    const d=new Date();
    return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  }
  const month = x => x.slice(0,7);
  const numberOf = m => Number(m.slice(0,4))*12+Number(m.slice(5,7))-1;
  function shift(m,n){
    const t=numberOf(m)+n;
    return Math.floor(t/12)+'-'+pad(t%12+1);
  }
  const end = m => new Date(+m.slice(0,4),+m.slice(5,7),0).getDate();
  const validMonth = m => typeof m==='string' && /^20\d\d-(0[1-9]|1[012])$/.test(m);
  const validDate = d => typeof d==='string' && validMonth(month(d)) && /^\d{4}-\d\d-\d\d$/.test(d) && +d.slice(8)>0 && +d.slice(8)<=end(month(d));
  function amount(raw, optional=false){
    const s=String(raw).replace(/\s/g,'').replace(',','.');
    if(optional&&!s) return 0;
    if(!/^\d{1,10}([.]\d{0,2})?$/.test(s)) throw Error('Введите сумму цифрами, до двух знаков после запятой.');
    const a=s.split('.');
    return +a[0]*100 + Number(((a[1]||'')+'00').slice(0,2));
  }
  function rate(raw){
    const a=amount(raw,true);
    if(a>10000) throw Error('Процент должен быть от 0 до 100.');
    return a;
  }
  function part(sum,r){
    return Math.floor(sum/10000)*r+Math.floor(((sum%10000)*r+5000)/10000);
  }
  function cuts(t){
    if(t.kind!=='in') return [0,0];
    const a=part(t.sum,t.rate);
    return [a,Math.min(t.sum-a,part(t.sum,t.extraRate))];
  }
  function fresh(){
    return {version:1,start:month(today())+'-01',cash:0,bank:0,ready:false,
      staff:[{id:'eg',name:'Сотрудник ЕГИСЗ',opening:0,base:5000},
             {id:'acc',name:'Бухгалтер',opening:0,base:6000}],
      rules:{eg:{id:'eg',rate:5000},account:{id:'acc',rate:6000},all:{id:'acc',rate:0}},
      tx:[],plans:[],goals:{}};
  }
  const total=(xs,f)=>xs.reduce((a,x)=>a+f(x),0);
  function balances(d){
    const staff=d.staff.map(x=>({...x,earned:0,paid:0}));
    const lookup=new Map(staff.map(x=>[x.id,x]));
    const out={cash:d.cash,bank:d.bank,staff};
    for(const t of d.tx){
      out[t.wallet]+=t.kind==='in'?t.sum:-t.sum;
      if(t.kind==='move') out[t.wallet==='cash'?'bank':'cash']+=t.sum;
      if(t.kind==='in'){
        const [a,b]=cuts(t);
        if(a)lookup.get(t.who).earned+=a;
        if(b)lookup.get(t.extra).earned+=b;
      }
      if(t.kind==='pay') lookup.get(t.who).paid+=t.sum;
    }
    for(const s of staff){
      const diff=s.opening+s.earned-s.paid;
      s.due=Math.max(0,diff); s.advance=Math.max(0,-diff);
    }
    out.due=total(staff,x=>x.due);
    out.sum=out.cash+out.bank;
    out.free=out.sum-out.due;
    return out;
  }
  function monthly(d,m){
    const tx=d.tx.filter(x=>month(x.date)===m);
    const income=total(tx,t=>t.kind==='in'?t.sum:0);
    const costs=total(tx,t=>t.kind==='out'?t.sum:0);
    const paid=total(tx,t=>t.kind==='pay'?t.sum:0);
    const earned=total(tx,t=>cuts(t).reduce((a,b)=>a+b));
    const g=d.goals[m]||{target:0,contracts:0,mode:'cash'};
    const fact=g.mode==='cash'?income:g.contracts;
    return {income,costs,paid,earned,net:income-costs-earned,tx,g,fact};
  }
  // Одно назначение у каждой оплаты. Досрочные и частичные платежи допустимы.
  function schedule(d,until){
    const paid=new Map();
    for(const t of d.tx) if(t.link) paid.set(t.link,(paid.get(t.link)||0)+t.sum);
    const rows=[];
    for(const p of d.plans){
      let m=month(p.date);
      while(m<=until&&(!p.stop||m<=p.stop)){
        const key=p.id+'_'+m;
        const date=m+'-'+pad(Math.min(end(m),p.day||Number(p.date.slice(8))));
        const done=(paid.get(key)||0)+(m===month(p.date)?p.before:0);
        const left=Math.max(0,p.sum-done);
        const [a,b]=cuts({...p,sum:left});
        rows.push({...p,key,date,done,left,net:left-a-b});
        if(!p.repeat)break;
        m=shift(m,1);
      }
    }
    return rows.sort((a,b)=>a.date.localeCompare(b.date));
  }
  function forecast(d,m){
    const rows=schedule(d,m);
    const incoming=rows.filter(x=>x.kind==='in');
    const due=total(rows,x=>x.kind==='out'?x.left:0);
    const waiting=total(incoming,x=>x.left);
    const net=total(incoming,x=>x.net);
    const free=balances(d).free-due;
    return {rows,due,waiting,net,free,expect:free+net};
  }
  function check(d){
    const assert=(x,msg)=>{if(!x)throw Error(msg||'Файл не соответствует формату «Бюджет БК».')};
    const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
    const text=x=>typeof x==='string'&&x.length<=400;
    const validSum=x=>Number.isSafeInteger(x)&&x>=0&&x<1e12;
    const validId=x=>typeof x==='string'&&/^[a-z0-9]{1,48}$/.test(x);
    const list=xs=>{
      assert(Array.isArray(xs));
      const ids=new Set();
      for(const x of xs){assert(obj(x)&&validId(x.id)&&!ids.has(x.id));ids.add(x.id)}
      return ids;
    };
    assert(obj(d)&&d.version===1&&validDate(d.start)&&d.start<=today()&&validSum(d.cash)&&validSum(d.bank)&&typeof d.ready==='boolean');
    const ids=list(d.staff),pids=list(d.plans);list(d.tx);
    const pct=n=>Number.isInteger(n)&&n>=0&&n<=10000;
    for(const s of d.staff)assert(text(s.name)&&s.name.trim()&&validSum(s.opening)&&pct(s.base));
    assert(obj(d.rules)&&obj(d.goals));
    for(const key of ['eg','account','all']){
      const r=d.rules[key]; assert(obj(r)&&pct(r.rate)&&ids.has(r.id));
    }
    for(const [m,g] of Object.entries(d.goals))assert(validMonth(m)&&obj(g)&&['cash','contracts'].includes(g.mode)&&validSum(g.target)&&validSum(g.contracts));
    const plans=new Map(d.plans.map(p=>[p.id,p]));
    for(const t of [...d.plans,...d.tx]){
      assert(validSum(t.sum)&&t.sum>0,'Сумма должна быть больше нуля.');
      assert(validDate(t.date)&&t.date>=d.start,'Дата раньше начала учёта. Измените её в настройках.');
      assert(text(t.title)&&text(t.party)&&text(t.category)&&text(t.note));
      assert(['in','out','pay','move'].includes(t.kind));
      if(t.kind==='in'){
        assert(pct(t.rate)&&pct(t.extraRate)&&t.rate+t.extraRate<=10000,'Общий процент превышает 100%.');
        assert((!t.who||ids.has(t.who))&&(!t.extra||ids.has(t.extra)));
        assert((!t.rate||ids.has(t.who))&&(!t.extraRate||ids.has(t.extra)),'Выберите сотрудника для начисления.');
        assert(!(t.rate&&t.extraRate&&t.who===t.extra),'Один сотрудник указан дважды.');
      }
      if(t.kind==='pay')assert(ids.has(t.who));
    }
    for(const p of d.plans){
      assert(['in','out'].includes(p.kind)&&typeof p.repeat==='boolean'&&validSum(p.before)&&p.before<=p.sum,'Проверьте сумму оплаты до начала учёта.');
      assert(!p.stop||(validMonth(p.stop)&&p.stop>=month(p.date)));
      assert(!p.day||(Number.isInteger(p.day)&&p.day>=1&&p.day<=31));
    }
    let gross=d.cash+d.bank;
    for(const t of d.tx){
      assert(t.date<=today(),'Будущие платежи добавляйте в «План».');
      assert(['cash','bank'].includes(t.wallet)&&text(t.link));
      if(t.link){
        const [id,m]=t.link.split('_'),p=plans.get(id);
        assert(pids.has(id)&&validMonth(m)&&t.link===id+'_'+m&&p.kind===t.kind&&m>=month(p.date)&&(p.repeat||m===month(p.date))&&(!p.stop||m<=p.stop),'У этого плана есть связанные платежи. Сначала измените их в операциях.');
      }
      gross+=t.sum;
    }
    assert(Number.isSafeInteger(gross),'Превышен лимит оборота.');
    return d;
  }
  return {fresh,check,today,month,shift,amount,rate,cuts,balances,monthly,forecast,schedule,validDate,validMonth,end,pad};
})();
if(typeof module!=='undefined') module.exports=Ledger;
