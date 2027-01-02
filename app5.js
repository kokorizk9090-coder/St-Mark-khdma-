// المرحلة 2: أبونا، التحضير، دروس المحضرة، التكليفات، بحث الأبناء
roles.priest='أب كاهن';
const isPriest=()=>me.role==='priest'&&me.approved;
const roleStepP=roleStep;
roleStep=()=>{
  roleStepP();
  const next=[...view.children].find(b=>b.textContent.startsWith('التالي'));
  const p=document.createElement('button');p.className='alt';p.textContent='⛪ أب كاهن';next.before(p);
  p.onclick=()=>register('priest');
};
const small=async f=>{const i=await createImageBitmap(f),k=Math.min(1,900/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.6)};
const showPrep=p=>{const c=add('div',`${p.title}\n${className(p.classId)} — ${p.name}\n${p.status==='approved'?'✅ معتمد':p.status==='seen'?'👁 تم الاطلاع':'⏳ اتبعت لأبونا'}${p.to?'\nإلى: '+p.to:''}\n${p.text}${p.note?'\n📝 أبونا: '+p.note:''}`,view,'card');(p.imgs||[]).forEach(s=>{const i=add('img','',c);i.src=s;i.style.width='100%'});return c};
const newest=(a,b)=>b.at-a.at;
async function prepare(){
  await loadClasses();const priests=await all(col('dir').where('role','==','priest')),mine_=(await all(col('preps').where('uid','==',uid))).sort(newest);
  clear();back(home);add('h3','📤 تحضير لأبونا');
  const to=select('أبونا',priests.length?priests.map(p=>[p.name,p.name]):[['','كل الآباء']]),title=field('عنوان الدرس'),text=field('ملخص التحضير','','area'),files=field('صور (لحد 4)','','file');files.accept='image/*';files.multiple=true;
  btn('إرسال التحضير',async()=>{
    if(!title.value.trim()||!text.value.trim())return say('اكتب العنوان والملخص');
    if(files.files.length>4)return say('4 صور بس');
    const imgs=await Promise.all([...files.files].map(small));
    await col('preps').add({uid,name:me.name,classId:me.classId,to:to.value,title:title.value.trim(),text:text.value,imgs,status:'sent',note:'',at:Date.now()});
    await prepare();say('وصل لأبونا ✅');
  });
  mine_.forEach(showPrep);
}
async function inbox(){
  await loadClasses();const list=(await all(col('preps'))).sort(newest);
  clear();back(home);add('h3','📥 التحضيرات الواردة');
  list.filter(p=>p.status!=='approved').forEach(p=>{const c=showPrep(p),note=field('ملاحظة للخادم',p.note,'area',c);
    const set=async s=>{await db.doc('preps/'+p.id).update({status:s,note:note.value});await inbox()};
    btn('تم الاطلاع / حفظ الملاحظة',()=>set('seen'),c,'alt');btn('موافقة ونشر في المحضرة',()=>set('approved'),c)});
}
async function bank(){
  await loadClasses();const list=(await all(col('preps').where('status','==','approved'))).sort(newest);
  clear();back(home);add('h3','📚 دروس المحضرة');
  const q=field('بحث بالعنوان أو اسم الخادم'),cls=select('الفصل',[['','كل الفصول'],...Object.entries(classes)]),box=add('div');
  const draw=()=>{box.replaceChildren();list.filter(p=>(!cls.value||p.classId===cls.value)&&(p.title+p.name).includes(q.value.trim())).forEach(p=>{const c=showPrep(p);box.append(c);btn('📋 نسخ النص لفصلي',async()=>{await navigator.clipboard.writeText(`${p.title}\n${p.text}\n(تحضير: ${p.name})`);say('اتنسخ ✅')},c,'alt')})};
  q.oninput=cls.onchange=draw;draw();
}
async function tasks(){
  const boss=me.admin||isPriest();
  const list=await all(boss?col('tasks'):col('tasks').where('servant','==',uid));
  const servants=boss?(await all(col('users'))).filter(u=>u.role==='servant'&&u.approved):[];
  clear();back(home);add('h3','📌 التكليفات');
  if(boss){const t=field('عنوان الخدمة'),d=field('الوصف','','area'),due=field('الموعد','','date'),s=select('الخادم',servants.map(u=>[u.id,u.name]));
    btn('تكليف',async()=>{const u=servants.find(u=>u.id===s.value);if(!t.value.trim()||!u)return say('اكتب العنوان واختار الخادم');await col('tasks').add({title:t.value,desc:d.value,due:due.value,servant:u.id,name:u.name,done:false});await tasks()})}
  list.forEach(x=>{const c=add('div',`${x.title}\n${x.desc}\n${x.due}\n👤 ${x.name}\n${x.done?'✅ مكتمل':'⏳ قيد التنفيذ'}`,view,'card');
    if(x.servant===uid&&!x.done)btn('خلصتها',async()=>{await db.doc('tasks/'+x.id).update({done:true});await tasks()},c);
    if(boss)danger('حذف',async()=>{await db.doc('tasks/'+x.id).delete();await tasks()},c)});
}
const asBoss=f=>async()=>{await loadClasses();me={...me,admin:true};await f()};
async function priestDash(){
  await loadClasses();clear();
  add('div',`✝ أهلاً يا ${me.name}\nأب كاهن`,view,'hero');add('div','',view,'tiles');
  [['📥','التحضيرات الواردة',inbox],['🕯️','حجز الاعترافات',confessAdmin],['📋','متابعة الخدام',servantReport],['📞','متابعة الافتقاد',asBoss(()=>visits(false))],['📌','توزيع الخدمة',tasks],['🤲','توزيع الافتقاد',asBoss(share)],['📚','دروس المحضرة',bank],['📩','نشر إعلان',asBoss(()=>newsPage('all'))],['👤','حسابي وإعداداتي',profile]].forEach(x=>extra(...x));
  badge('الواردة',(await all(col('preps').where('status','==','sent'))).length);
  await remember();
}
const homeP=home;
home=async()=>{await homeP();if(me&&!me.admin&&isPriest())await priestDash()};
const dashP=dash;
dash=async()=>{
  await dashP();
  if(me.role==='servant'&&!me.admin)extra('📤','تحضير لأبونا',prepare);
  if(me.admin)extra('📥','التحضيرات الواردة',inbox);
  extra('📚','دروس المحضرة',bank);extra('📌','التكليفات',tasks);arrange();
  if(me.admin){const u=(await all(col('users'))).filter(u=>u.approved&&['kid','priest'].includes(u.role));
    await Promise.all(u.map(u=>db.doc('dir/'+u.id).set({name:u.name,role:u.role,classId:u.classId||''}))).catch(()=>{})}
};
const parentDashP=parentDash;
parentDash=async()=>{
  await parentDashP();
  const kids=await all(col('dir').where('role','==','kid'));
  add('h3','🔍 دوّر على ابنك');const q=field('اكتب أول الاسم (3 حروف)'),box=add('div');
  q.oninput=()=>{box.replaceChildren();const v=q.value.trim();if(v.length<3)return;
    kids.filter(k=>k.name.startsWith(v)).slice(0,10).forEach(k=>btn(`${k.name} — ${className(k.classId)}`,async()=>{await db.doc('links/'+uid).set({want:`${k.name} — ${className(k.classId)}`},{merge:true});say('طلب الربط وصل للمسؤول ✅')},box,'alt'))};
};
setTimeout(()=>{if(me&&uid)home()},4500);
// صورة الشخص فوق زي فيسبوك
add('style','.face{display:block;width:104px;height:104px;border-radius:50%;object-fit:cover;border:4px solid #e8c56a;margin:0 auto 8px;background:#fff;cursor:pointer}.hero{text-align:center}',document.head);
function face(){
  const h=view.querySelector('.hero');if(!h||h.querySelector('.face'))return;
  const i=document.createElement('img');i.className='face';i.src=me.photo||'icon.png';i.alt='صورتي';i.onclick=()=>profile();h.prepend(i);
  if(!me.photo){const b=btn('📷 ضيف صورتك',()=>profile(),h,'alt');b.style.width='auto'}
}
new MutationObserver(()=>{if(me)face()}).observe(view,{childList:true,subtree:true});
