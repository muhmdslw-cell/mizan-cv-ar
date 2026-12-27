/* CV Insight AR — deterministic, local-only assessment. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CVInsight=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const SECTION_DEFS=[
    {id:'summary',label:'نبذة مهنية',aliases:['نبذة مهنية','الملخص المهني','نبذة عني','ملخص','الهدف الوظيفي','professional summary','profile','summary','career objective','objective']},
    {id:'experience',label:'الخبرات العملية',aliases:['الخبرات العملية','الخبرة العملية','الخبرات المهنية','الخبرة المهنية','الخبرات','خبرة','experience','work experience','professional experience','employment history']},
    {id:'education',label:'التعليم والمؤهلات',aliases:['التعليم','المؤهلات','المؤهلات العلمية','المؤهل العلمي','education','academic background','qualifications']},
    {id:'skills',label:'المهارات',aliases:['المهارات','المهارات التقنية','المهارات الشخصية','skills','technical skills','core competencies','competencies']},
    {id:'training',label:'التدريب والشهادات',aliases:['الدورات','الدورات التدريبية','الشهادات','الشهادات الاحترافية','التدريب','certifications','certificates','training','courses']},
    {id:'projects',label:'المشاريع',aliases:['المشاريع','المشروعات','مشاريع','projects','portfolio']},
    {id:'languages',label:'اللغات',aliases:['اللغات','languages']}
  ];
  const KEYWORDS=[
    ['خدمة العملاء','customer service','customer support','خدمه العملاء','دعم العملاء'],
    ['تجربة العملاء','customer experience','تجربه العملاء'],
    ['مبيعات التجزئة','retail sales','retail selling','مبيعات التجزئه'],
    ['المبيعات','sales','selling','مبيعات'],
    ['حل الشكاوى','complaint resolution','complaint handling','معالجة الشكاوى','حل المشكلات'],
    ['إدارة علاقات العملاء','crm','customer relationship management'],
    ['إدارة المخزون','inventory management','stock management','المخزون'],
    ['نقاط البيع','pos','point of sale','نقطه البيع'],
    ['البيع الإضافي','upselling','up-selling','بيع اضافي'],
    ['البيع المتقاطع','cross-selling','cross selling','بيع متقاطع'],
    ['التفاوض','negotiation','negotiating'],
    ['التواصل','communication','communication skills','مهارات التواصل'],
    ['إدارة الفرق','team management','team coordination','تنسيق الفريق','تنسيق الفرق'],
    ['مؤشرات الأداء','kpi','kpis','performance indicators','key performance indicators'],
    ['خدمات المرضى','patient services','patient service'],
    ['تجربة المريض','patient experience','تجربة المرضى'],
    ['سلامة المرضى','patient safety'],
    ['الاستقبال','front desk','reception','receptionist'],
    ['العمليات','operations','branch operations','عمليات الفروع'],
    ['التنسيق الإداري','administrative support','administrative assistant','اداري'],
    ['إدخال البيانات','data entry','ادخال بيانات'],
    ['تحليل البيانات','data analysis','data analytics','تحليل بيانات'],
    ['Microsoft Excel','excel','مايكروسوفت اكسل','اكسل'],
    ['Power BI','power bi','powerbi','باور بي اي','بور بي اي'],
    ['Power Query','power query','باور كويري'],
    ['SQL','sql','structured query language'],
    ['Python','python','بايثون'],
    ['لوحات المعلومات','dashboard','dashboards','لوحات مؤشرات','داشبورد'],
    ['إعداد التقارير','reporting','reports','إعداد تقارير'],
    ['تنظيف البيانات','data cleaning','data cleansing'],
    ['الذكاء الاصطناعي','artificial intelligence','ai','ذكاء اصطناعي'],
    ['الأتمتة','automation','أتمتة'],
    ['اللغة الإنجليزية','english','الانجليزية','الإنجليزيه'],
    ['اللغة العربية','arabic','العربية'],
    ['التحصيل','debt collection','collections','تحصيل الديون'],
    ['اعرف عميلك','kyc','know your customer'],
    ['الامتثال','compliance','إلتزام','الالتزام التنظيمي'],
    ['المبيعات المصرفية','banking sales','bank sales'],
    ['التمويل','financing','finance','تمويل']
  ];
  function normalize(value){
    return String(value??'').normalize('NFKC').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
      .replace(/[٠-٩]/g,x=>String(x.charCodeAt(0)-0x660))
      .replace(/[۰-۹]/g,x=>String(x.charCodeAt(0)-0x6F0))
      .replace(/[^\p{L}\p{N}#+]+/gu,' ').trim().replace(/\s+/g,' ');
  }
  function hasPhrase(text,phrase){
    const t=normalize(text), p=normalize(phrase);
    if(!p)return false;
    const hay=t.split(' '), needle=p.split(' ');
    return hay.some((word,i)=>{
      const first=word===needle[0]||/^[وف]/u.test(word)&&word.slice(1)===needle[0];
      return first&&needle.slice(1).every((part,j)=>hay[i+j+1]===part);
    });
  }
  function sectionHits(cv){
    const lines=String(cv??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    return SECTION_DEFS.map(s=>{
      const aliases=s.aliases.map(normalize);
      const detected=lines.find(line=>{
        const heading=line.replace(/^\s*(?:[•*#\-–—]|\d+[.)])+\s*/u,'').split(/[:：]/)[0].trim();
        return aliases.includes(normalize(heading));
      });
      return {id:s.id,label:s.label,found:!!detected};
    });
  }
  function termGroups(manual,job){
    const terms=String(manual??'').split(/[,،;؛\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,40);
    const grouped=[];
    const seen=new Set();
    for(const t of terms){
      const key=normalize(t);
      if(!key||seen.has(key))continue;
      seen.add(key);
      const group=KEYWORDS.find(g=>g.some(a=>normalize(a)===key));
      if(group&&grouped.some(x=>x.key===normalize(group[0])))continue;
      grouped.push({key:group?normalize(group[0]):key,label:t,aliases:group?[...new Set([t,...group])]:[t],source:'manual'});
    }
    if(terms.length)return grouped;
    for(const group of KEYWORDS){
      if(group.some(t=>hasPhrase(job,t)))grouped.push({key:normalize(group[0]),label:group[0],aliases:group,source:'suggested'});
    }
    return grouped;
  }
  function analyze({cv='',job='',manual=''}={}){
    cv=String(cv).slice(0,80000);job=String(job).slice(0,30000);manual=String(manual).slice(0,5000);
    const trimmed=cv.trim();
    if(!trimmed)return {error:'ألصق نص السيرة أولًا.'};
    const sections=sectionHits(cv);
    const email=/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(cv);
    const contactText=cv.replace(/[٠-٩]/g,x=>String(x.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,x=>String(x.charCodeAt(0)-0x6F0));
    const phoneCandidates=contactText.match(/(?:\+?\d[\d\s().-]{7,}\d)/g)||[];
    const phone=phoneCandidates.some(x=>{const n=x.replace(/\D/g,'');return n.length>=9&&n.length<=15&&!/^20\d{2}20\d{2}/.test(n);});
    const lines=trimmed.split(/\r?\n/).filter(x=>x.trim()).length;
    const words=trimmed.split(/\s+/).length;
    const termList=termGroups(manual,job).map(k=>({label:k.label,source:k.source,matched:k.aliases.some(a=>hasPhrase(cv,a))}));
    const matched=termList.filter(x=>x.matched);
    const gaps=termList.filter(x=>!x.matched);
    const checks=[
      {label:'بريد إلكتروني',state:email?'pass':'review',detail:email?'اكتشفنا صيغة بريد إلكتروني.':'تحقق من وجود بريد مهني واضح.'},
      {label:'رقم هاتف',state:phone?'pass':'review',detail:phone?'اكتشفنا رقمًا محتملًا للهاتف.':'لم نكتشف رقم هاتف واضحًا. تحقق يدويًا.'},
      ...sections.filter(x=>['experience','education','skills'].includes(x.id)).map(s=>({label:s.label,state:s.found?'pass':'review',detail:s.found?'عنوان قسم واضح.':'لم يظهر عنوان مستقل معروف؛ قد يكون القسم موجودًا باسم آخر.'})),
      {label:'قابلية القراءة النصية',state:words<50?'review':'pass',detail:words<50?'النص قصير جدًا؛ تأكد من اكتمال النسخ.':'النص قابل للتحليل مبدئيًا، لكن هذا لا يفحص تنسيق PDF أو Word.'}
    ];
    const flags=[];
    if(/(?:^|\n)\s*apply\s+for\b/i.test(cv))flags.push('احذف عنوان Apply for إذا كان موجودًا كسطر منفصل؛ اختر عنوانًا مهنيًا طبيعيًا.');
    if(/(?:^|\n)\s*[-—–_=]{4,}\s*(?:\n|$)/.test(cv))flags.push('راجع الفواصل الأفقية الطويلة وتأكد أنها لا تعيق قراءة النص.');
    if(/\b(?:expert|guru|ninja|rockstar)\b/i.test(cv)||/(?:خبير|خبيرة|محترف جدا)/.test(cv))flags.push('راجع المسميات القوية (مثل خبير): استخدمها فقط إذا كانت خبرتك تدعمها.');
    if(!/[0-9٠-٩۰-۹]/.test(cv))flags.push('لا توجد أرقام ظاهرة. أضف إنجازات قابلة للتحقق إذا كانت متوفرة؛ لا تختلق أرقامًا.');
    if(/(?:\b(?:national id|passport number)\b|رقم الهويه|السجل المدني)/i.test(normalize(cv)))flags.push('تحقق من عدم تضمين رقم هوية أو جواز سفر في السيرة العامة.');
    if(gaps.length)flags.push('الكلمات غير الظاهرة ليست دليلًا على نقص المهارة. أضفها فقط إن كانت صحيحة ومدعومة بخبرتك.');
    const percent=termList.length?Math.round(matched.length/termList.length*100):null;
    return {sections,checks,flags,keywords:termList,matched:matched.length,total:termList.length,percent,words,lines,mode:String(manual).trim()?'manual':'suggested',limitations:'مطابقة نصية استرشادية فقط، لا تحاكي ATS معينًا ولا تتحقق من صحة الخبرة أو مؤهلات صاحب السيرة.'};
  }
  return {normalize,hasPhrase,sectionHits,termGroups,analyze};
});
