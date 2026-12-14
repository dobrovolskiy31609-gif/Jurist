'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const L=require('../app/src/main/assets/model.js');
const date=L.today(),m=L.month(date);
const tx=(kind,sum,props={})=>({id:'i',kind,sum,date,wallet:'bank',title:'',note:'',party:'',category:'',rate:0,extraRate:0,link:'',...props});
test('Income and commission payments do not deduct costs twice',()=>{
  const d=L.fresh();
  d.tx.push(tx('in',1000000,{who:'eg',rate:5000}));
  assert.equal(L.balances(L.check(d)).free,500000);
  d.tx.push(tx('pay',200000,{who:'eg',id:'p'}));
  const b=L.balances(L.check(d));
  assert.equal(b.due,300000);
  assert.equal(b.free,500000);
  assert.equal(L.monthly(d,m).net,500000);
  d.tx.push(tx('pay',400000,{who:'eg',id:'q'}));
  assert.equal(L.balances(d).staff[0].advance,100000);
  assert.equal(L.balances(d).due,0);
});
test('Transfers move balances only',()=>{
  const d=L.fresh();d.cash=15000;d.bank=100000;
  d.tx=[tx('move',20000)];
  const b=L.balances(L.check(d));
  assert.deepEqual([b.cash,b.bank,b.sum,L.monthly(d,m).net],[35000,80000,115000,0]);
});
test('Exact decimals and rate overrides',()=>{
  assert.equal(L.amount('1 234,01'),123401);
  assert.equal(L.rate('1.25'),125);
  assert.throws(()=>L.rate('100,01'));
  assert.throws(()=>L.amount('-20'));
  assert.throws(()=>L.amount('12,005'));
  assert.deepEqual(L.cuts(tx('in',1,{rate:5000,extraRate:5000})),[1,0]);
  assert.deepEqual(L.cuts(tx('in',20001,{rate:6000,extraRate:250})),[12001,500]);
});
test('Partial payments, recurring costs, prepayments and month boundaries',()=>{
  const d=L.fresh();d.bank=1000000;
  d.plans=[{...tx('out',200000),id:'rent',repeat:true,day:31,before:50000}];
  d.tx=[tx('out',100000,{link:'rent_'+m})];
  assert.equal(L.forecast(L.check(d),m).free,850000);
  const next=L.shift(m,1);
  assert.equal(L.forecast(d,next).free,650000);
  assert.equal(L.schedule(d,next)[1].date,next+'-'+L.end(next));
  assert.equal(L.shift('2026-12',1),'2027-01');
  assert.equal(L.end('2028-02'),29);
  d.plans[0].stop=m;
  assert.equal(L.forecast(d,next).due,50000);
  d.plans=[];
  assert.throws(()=>L.check(d));
});
test('Expected revenue affects only forecasts and settles once',()=>{
  const d=L.fresh();
  d.plans=[{...tx('in',500000,{rate:6000,who:'acc'}),id:'bill',repeat:false,before:0}];
  assert.equal(L.balances(L.check(d)).sum,0);
  assert.equal(L.forecast(d,m).expect,200000);
  d.tx=[tx('in',100000,{rate:6000,who:'acc',link:'bill_'+m})];
  assert.equal(L.forecast(L.check(d),m).waiting,400000);
  assert.equal(L.forecast(d,m).expect,200000);
  d.goals[m]={mode:'contracts',target:900000,contracts:700000};
  assert.equal(L.monthly(d,m).fact,700000);
  assert.equal(L.balances(d).sum,100000);
});
test('Invalid backup and unknown staff rejected',()=>{
  const d=L.fresh();
  d.tx=[tx('in',100000,{rate:6000,who:'invalid'})];
  assert.throws(()=>L.check(d));
  assert.throws(()=>L.check({}));
});
