// Runs in Chromium, with the same assets as the offline application.
(() => {
  const assert = (ok, text) => { if (!ok) throw new Error(text); };
  const button = k => {
    const b = document.querySelector('[data-a="'+k+'"]');
    assert(b,'No control '+k);
    b.click();
  };
  const set = (k,v) => {
    const input=document.getElementById(k);
    input.value=v;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const submit = () => {
    document.querySelector('[type=submit]').click();
    assert($('overlay').hidden,$('error')?.innerText||'Form did not close');
  };
  try {
    assert(!failed,'Startup failed');
    button('start');
    set('cash','500');set('bank','2000,01');
    submit();
    button('new:in'); set('sum','10000');set('party','Клиент');set('category','eg');
    assert(val('rate')==='50','Service commission');
    submit();
    assert(L.balances(d).free===750001,'Initial balance and revenue');
    button('new:move');set('sum','300');submit();
    assert(L.balances(d).cash===80000,'Transfer to cash');
    button('tab:team');button('pay:eg');set('sum','2000');submit();
    assert(L.balances(d).due===300000,'Partial commission');
    button('rules');set('allRate','2');submit();
    button('tab:home');button('new:in');set('sum','500');set('category','account');
    assert(!val('extraRate'),'Double commission');submit();
    button('new:in');set('sum','1000');submit();
    assert(L.balances(d).due===332000,'General accountant rate');
    button('tab:plan');button('plan:out');set('sum','500');set('category','office');
    $('repeat').click();submit();
    const ref=d.plans[0].id+'_'+current();
    button('item:'+ref);button('settle:'+ref);set('sum','300');submit();
    assert(L.forecast(d,current()).due===20000,'Recurring partial expense');
    button('plan:in');set('party','Клиент');set('sum','800');submit();
    const invoice=d.plans[1].id+'_'+current();
    button('item:'+invoice);button('settle:'+invoice);submit();
    assert(!L.forecast(d,current()).waiting,'Payment receipt');
    button('goal');set('target','50000');set('mode','contracts');set('contracts','8000');submit();
    assert(L.monthly(d,current()).fact===800000,'Sales target');
    button('tab:hist');set('search','Клиент');
    assert($('results').querySelectorAll('button').length===2,'Search');
    const original=JSON.stringify(d);
    const id=d.tx[0].id;
    button('tx:'+id);button('delete:tx:'+id);submit();
    assert(L.balances(d).due===33600&&L.balances(d).staff[0].advance===200000,'Transaction deletion');
    restore(original);submit();
    assert(JSON.stringify(d)===original,'Restore');
    assert(localStorage.getItem(key)===original,'Persistence');
    assert(csv().includes('Клиент'),'Journal export');
    document.body.innerText='BUDGET_UI_TEST_PASSED';
  }catch(error){
    document.body.innerText='Test failed: '+error.message+' '+error.stack;
  }
})();
