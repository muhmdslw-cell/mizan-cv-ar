const test=require('node:test');
const assert=require('node:assert/strict');
const {analyze,normalize,hasPhrase}=require('../src/analyzer');
test('empty input rejected',()=>assert.ok(analyze({cv:'   '}).error));
test('Arabic normalization and phrase boundaries',()=>{
  assert.equal(normalize('إدَارَةُ العَمَلاءِ ١٢٣'), 'اداره العملاء 123');
  assert.equal(hasPhrase('خبرة في مبيعات التجزئة','مبيعات التجزئه'),true);
  assert.equal(hasPhrase('Email address','AI'),false);
});
test('Arabic sections/contact detected without returning personal data',()=>{
  const result=analyze({cv:'نبذة مهنية:\nمتدرب\nالخبرات العملية\nخدمة العملاء\nالتعليم\nبكالوريوس\nالمهارات\nExcel\nuser@example.com\n+966 50 000 0000'});
  assert.equal(result.sections.find(x=>x.id==='experience').found,true);
  assert.equal(result.checks[0].state,'pass');assert.equal(result.checks[1].state,'pass');
  assert.ok(!JSON.stringify(result).includes('user@example.com'));
});
test('English and Arabic terms map across languages',()=>{
  const result=analyze({cv:'Experience\nRetail Sales, Customer Service, Excel',job:'المطلوب خبرة في مبيعات التجزئة وخدمة العملاء وExcel وSQL'});
  assert.equal(result.keywords.find(x=>x.label==='خدمة العملاء').matched,true);
  assert.equal(result.keywords.find(x=>x.label==='SQL').matched,false);
});
test('manual terms only, deduplicated',()=>{
  const r=analyze({cv:'Customer service, Excel',job:'SQL and Python',manual:'خدمة العملاء, customer service, Excel, Power BI'});
  assert.equal(r.total,3);assert.equal(r.matched,2);assert.equal(r.percent,67);
});
test('no target terms produces no numeric percentage',()=>assert.equal(analyze({cv:'Skills\nExcel'}).percent,null));
test('a missing heading is a review not an accusation',()=>{
  const r=analyze({cv:'Worked with customers'});
  assert.equal(r.checks.find(x=>x.label==='الخبرات العملية').state,'review');
});
test('flags are conditional and no fabricated CV advice',()=>{
  const r=analyze({cv:'Apply for sales\n-----\nExpert in operations',manual:'SQL'});
  assert.equal(r.flags.length,5);
  assert.ok(r.flags.some(x=>x.includes('لا تختلق')));
});
test('input resembling markup remains text data',()=>{
  const r=analyze({cv:'Skills\n<script>alert(1)</script>',manual:'<img src=x>'});
  assert.equal(r.total,1);assert.equal(r.matched,0);
});
