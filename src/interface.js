(function(){
'use strict';
const $=id=>document.getElementById(id);
const el=(type,text,cls)=>{const item=document.createElement(type);if(text!==undefined)item.textContent=text;if(cls)item.className=cls;return item;};
function empty(node){node.replaceChildren();}
function chip(container,text,cls){container.appendChild(el('span',text,'chip '+cls));}
function count(){const text=$('cv').value.trim();$('counter').textContent=text?text.split(/\s+/).length+' كلمة تقريبًا':'جاهز للفحص';}
function render(result){
  if(result.error){$('error').textContent=result.error;$('error').hidden=false;$('results').hidden=true;return;}
  $('error').hidden=true;$('results').hidden=false;
  $('score').textContent=result.percent===null?'—':result.percent+'%';
  $('scoreLabel').textContent=result.total?result.matched+' من '+result.total+' كلمات مختارة — ليست درجة ATS':'لم تُحدد كلمات للمقارنة';
  $('bar').style.width=(result.percent??0)+'%';
  $('sectionCount').textContent=result.sections.filter(x=>x.found).length+' / '+result.sections.length;
  $('reviewCount').textContent=result.checks.filter(x=>x.state==='review').length+result.flags.length;
  $('stats').textContent=result.words+' كلمة تقريبًا · '+result.lines+' أسطر غير فارغة';
  $('mode').textContent=result.mode==='manual'?'المطابقة مبنية على الكلمات التي أدخلتها.':'المطابقة من قاموس كلمات محدودة موجودة في الإعلان؛ يمكنك إدخال كلماتك الخاصة.';
  for(const id of ['checks','sections','matches','gaps','flags'])empty($(id));
  result.checks.forEach(c=>{const row=el('div',undefined,'row'),body=el('div');row.appendChild(el('span',c.state==='pass'?'ظاهر':'راجع','badge '+c.state));body.append(el('strong',c.label),el('p',c.detail));row.append(body);$('checks').append(row);});
  result.sections.forEach(s=>chip($('sections'),s.label+(s.found?' ✓':' · لم يُكتشف'),s.found?'matched':'missing'));
  result.keywords.forEach(k=>chip($(k.matched?'matches':'gaps'),k.label,k.matched?'matched':'missing'));
  if(!result.matched)chip($('matches'),result.total?'لم تظهر كلمات مطابقة':'لا توجد كلمات للفحص','');
  if(result.matched===result.total)chip($('gaps'),result.total?'لا توجد كلمات غائبة ضمن القائمة':'أضف إعلانًا أو كلمات مختارة','');
  if(!result.flags.length)$('flags').append(el('li','لم تظهر تنبيهات إضافية ضمن القواعد المحدودة. راجع الدقة والمضمون بنفسك.'));
  result.flags.forEach(f=>$('flags').appendChild(el('li',f)));
  $('limitations').textContent=result.limitations;
  $('results').scrollIntoView({behavior:'smooth',block:'start'});
}
$('cv').addEventListener('input',count);
$('analyze').addEventListener('click',()=>render(CVInsight.analyze({cv:$('cv').value,job:$('job').value,manual:$('manual').value})));
$('clear').addEventListener('click',()=>{for(const id of ['cv','job','manual'])$(id).value='';$('results').hidden=true;$('error').hidden=true;for(const id of ['checks','sections','matches','gaps','flags'])empty($(id));count();$('cv').focus();});
$('demo').addEventListener('click',()=>{
  $('cv').value='مثال افتراضي — سارة عبدالله\nexample@example.invalid\nالملخص المهني\nخبرة تطبيقية في خدمة العملاء ومبيعات التجزئة.\nالخبرات العملية\nممثلة خدمة عملاء | متجر افتراضي | 2023–2025\n• التعامل مع استفسارات العملاء ومعالجة الشكاوى.\n• متابعة المخزون وإعداد التقارير باستخدام Excel.\nالتعليم\nبكالوريوس إدارة أعمال\nالمهارات\nخدمة العملاء، Excel، التواصل، إدارة المخزون';
  $('job').value='وظيفة ممثل خدمة عملاء: خبرة في خدمة العملاء ومبيعات التجزئة وحل الشكاوى والتواصل. إجادة Excel وCRM وPower BI.';
  $('manual').value='';count();
});
$('print').addEventListener('click',()=>window.print());
})();
