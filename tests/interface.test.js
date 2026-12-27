const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const CVInsight=require('../src/analyzer');
function createFixture(){
  class FakeElement {
    constructor(type='div'){this.type=type;this.textContent='';this.value='';this.hidden=false;this.children=[];this.style={};this.events={};}
    appendChild(node){this.children.push(node);return node}
    append(...nodes){this.children.push(...nodes)}
    replaceChildren(...nodes){this.children=nodes}
    addEventListener(name,handler){this.events[name]=handler}
    click(){this.events.click?.()}
    focus(){}
    scrollIntoView(){}
  }
  const template=fs.readFileSync(path.join(__dirname,'../src/interface.html'),'utf8');
  const ids=[...template.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  const elements=Object.fromEntries(ids.map(id=>[id,new FakeElement()]));
  elements.results.hidden=true;elements.error.hidden=true;
  const context={CVInsight,document:{getElementById(id){assert.ok(elements[id],id);return elements[id]},createElement(type){return new FakeElement(type)}},window:{print(){}},console};
  const source=fs.readFileSync(path.join(__dirname,'../src/interface.js'),'utf8');
  vm.runInNewContext(source,context);
  return elements;
}
test('interface rejects empty, demo works, clear erases, and markup stays literal',()=>{
  const e=createFixture();
  e.analyze.click(); assert.equal(e.error.hidden,false);
  e.demo.click(); assert.ok(e.cv.value.includes('مثال افتراضي'));
  e.analyze.click(); assert.equal(e.results.hidden,false);assert.equal(e.error.hidden,true);
  assert.ok(e.score.textContent.includes('%'));assert.ok(e.checks.children.length>=5);
  assert.ok(e.gaps.children.some(c=>c.textContent==='إدارة علاقات العملاء'));
  e.cv.value='Skills\n<test>';
  e.manual.value='<img src=x onerror=alert(1)>';
  e.analyze.click();
  assert.equal(e.gaps.children[0].type,'span');
  assert.equal(e.gaps.children[0].textContent,'<img src=x onerror=alert(1)>');
  e.clear.click();
  assert.equal(e.cv.value,'');assert.equal(e.job.value,'');assert.equal(e.manual.value,'');assert.equal(e.results.hidden,true);
});
test('standalone build contains core, UI and restrictive network policy',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.ok(html.includes("connect-src 'none'"));assert.ok(html.includes('function analyze('));
  assert.ok(html.includes("addEventListener('click'"));
  assert.ok(!html.includes('/*__CORE__*/'));assert.ok(!/<(?:script|link)[^>]+(?:src|href)=/i.test(html));
});
