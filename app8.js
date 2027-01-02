const ADMIN_PHONE='01507358191';
const waAdmin=t=>window.open(wa(ADMIN_PHONE)+'?text='+encodeURIComponent(t),'_blank');
// واتساب مرة واحدة عند أول تسجيل
const register9=register;
register=role=>{
  register9(role);
  if(!localStorage.getItem('waSent')){localStorage.setItem('waSent','1');waAdmin('سلام ونعمة، أنا ببدأ أسجل في تطبيق خدمتي كـ '+roles[role])}
};
add('div','اذكرونا في صلواتكم 🙏\nTeam St. Mark',document.getElementById('splash')).style.whiteSpace='pre-line';
async function phones(){
  await loadClasses();
  let l=[],err='';
  try{l=await all(col('dir').where('role','==','servant'))}catch(e){err=e.code||e.message}
  clear();back(home);add('h3','📇 أرقام الخدام');
  btn('💬 كلّم حد من الأدمن',()=>waAdmin('سلام ونعمة، محتاج مساعدة في تطبيق خدمتي'));
  if(err)say('حصلت مشكلة: '+err);
  l.sort((a,b)=>a.name.localeCompare(b.name,'ar')).forEach(u=>{const c=add('div',`${u.name}\n${className(u.classId)}\n${u.phone||'بدون رقم'}`,view,'card');links(u,c)});
}
const TYPES=['اجتماع الجمعة','درس','رحلة / نشاط','خلوة','حجز اعتراف','اجتماع خاص'];
calendar=async()=>{
  const list=(await all(col('events'))).filter(e=>e.date>=today()).sort((a,b)=>a.date.localeCompare(b.date));
  clear();back(home);add('h3','📆 الكالندر');
  if(me.admin||isPriest()){
    const type=select('النوع',TYPES.map(t=>[t,t])),n=field('العنوان'),d=field('أول تاريخ','','date'),t=field('الساعة','','time'),p=field('المكان'),end=field('كرره كل أسبوع لحد (اختياري)','','date');
    btn('إضافة',async()=>{if(!n.value||!d.value)return say('اكتب العنوان والتاريخ');
      for(let x=new Date(d.value),i=0;i<53;i++,x.setDate(x.getDate()+7)){const day=x.toISOString().slice(0,10);if(i&&(!end.value||day>end.value))break;await col('events').add({type:type.value,title:n.value,date:day,time:t.value,place:p.value,off:false})}
      await calendar()});
  }
  const f=select('فلتر حسب النوع',[['','الكل'],...TYPES.map(t=>[t,t])]),box=add('div');
  const draw=()=>{box.replaceChildren();list.filter(e=>!f.value||e.type===f.value).slice(0,40).forEach(e=>{
    const c=add('div',`🏷️ ${e.type||'اجتماع خاص'}\n${e.date} ${e.time}\n${e.title}${e.place?' — '+e.place:''}${e.off?'\n❌ ملغي / مؤجل':''}`,box,'card');
    if(staffNow())btn('سجّل حضور اليوم ده',async()=>{await attend();const i=view.querySelector('input[type=date]');i.value=e.date;i.dispatchEvent(new Event('change'))},c,'alt');
    if(me.admin||isPriest()){btn(e.off?'رجّعه':'إلغاء / تأجيل',async()=>{await db.doc('events/'+e.id).update({off:!e.off});await calendar()},c,'alt');danger('حذف',async()=>{await db.doc('events/'+e.id).delete();await calendar()},c)}
  })};
  f.onchange=draw;draw();
};
const addPhones=()=>{if(![...view.querySelectorAll('.tiles button')].some(b=>b.textContent.includes('أرقام'))){extra('📇','أرقام الخدام',phones);arrange()}};
const dash10=dash;dash=async()=>{await dash10();addPhones()};
const kidDash10=kidDash;kidDash=async()=>{await kidDash10();addPhones()};
const priestDash10=priestDash;priestDash=async()=>{await priestDash10();addPhones()};
const parentDash10=parentDash;parentDash=async()=>{await parentDash10();btn('📇 أرقام الخدام',phones)};
for(let i=setTimeout(()=>{});i;i--)clearTimeout(i);
if(me&&uid)home();
setTimeout(()=>document.getElementById('splash').style.display='none',2000);
// قايمة ⋮ وأسئلة لكل دور
const sheetBox=()=>{document.querySelector('body>.sheet.menu')?.remove();return add('div','',document.body,'sheet menu')};
const dots=add('button','⋮',document.body);
dots.setAttribute('aria-label','المشكلات والتواصل');
dots.style.cssText='position:fixed;top:10px;left:10px;width:52px;z-index:4;margin:0;font-size:24px';
dots.onclick=()=>{
  const s=sheetBox();add('h3','المشكلات والتواصل',s);
  if(uid&&me&&(me.approved||me.admin))btn('📇 أرقام الخدام',async()=>{s.remove();await phones()},s);
  btn('💬 عندي مشكلة، كلّم الأدمن',()=>waAdmin('سلام ونعمة، عندي مشكلة في تطبيق خدمتي: '),s);
  btn('❓ أسئلة وأجوبة',()=>{s.remove();bot.onclick()},s);
  btn('إغلاق',()=>s.remove(),s,'alt');
};
const COMMON=[['إزاي أثبت التطبيق؟','افتح اللينك في كروم، ثم ⋮ المتصفح، ثم إضافة إلى الشاشة الرئيسية.'],['نسيت كلمة السر','دوس "عندي مشكلة" وكلّم الأدمن.'],['حسابي قيد المراجعة','استنى موافقة الأدمن، وبعدها دوس تحديث.'],['إزاي أبدل الحساب؟','من حسابي وإعداداتي، ثم تبديل الحساب.']];
const BY_ROLE={
  kid:[['إزاي أجاوب على الدرس؟','مربع الأسئلة، اكتب إجابتك ودوس إرسال.'],['إزاي أحجز اعتراف؟','مربع حجز اعتراف، اختار أبونا ودوس احجز.'],['إزاي أشترك في رحلة؟','مربع الرحلات، ثم طلب اشتراك. التأكيد بعد الدفع وموافقة الخادم.']],
  servant:[['إزاي أسجل الحضور؟','مربع تسجيل الحضور أو حضور الجمعة.'],['إزاي أبعت تحضير لأبونا؟','مربع تحضير لأبونا، اكتب الملخص وارفع الصور.'],['مين محتاج افتقاد؟','مربع الافتقاد.']],
  amin:[['إزاي أتابع الخدام؟','دوس تقرير الخدام.'],['إزاي أقارن الفصول؟','دوس مقارنة الفصول والمتابعة.']],
  parent:[['إزاي أربط ابني؟','دوّر باسمه وابعت طلب الربط، والأدمن يوافق.'],['إزاي أتابع حضوره؟','دوس على حضور الجمعة باسم ابنك.']],
  priest:[['فين التحضيرات؟','مربع التحضيرات الواردة.'],['إزاي أحدد مواعيد الاعتراف؟','مربع حجز الاعترافات، ضيف اليوم والساعة والمكان.']],
  admin:[['إزاي أوافق على حد؟','مربع الطلبات والأعضاء.'],['فين طلبات تعديل الاسم؟','مربع طلبات التعديل.'],['إزاي أضيف مسؤول؟','مربع المسؤولين.'],['إزاي أعمل فصل؟','مربع الفصول.']]
};
bot.onclick=()=>{
  const s=sheetBox();add('div','أهلاً، أنا مساعد تطبيق الخدمة، إزاي أقدر أساعدك؟',s,'card');
  const answer=add('div','',s,'card');
  const role=uid&&me?(me.admin?'admin':me.role):'';
  [...(BY_ROLE[role]||[]),...COMMON].forEach(([q,a])=>btn(q,()=>{answer.textContent=a;s.scrollTop=0},s,'alt'));
  btn('إغلاق',()=>s.remove(),s);
};

// تنبيه الغياب للخادم ورسالة واتساب ثابتة
const absentMsg=n=>`سلام ونعمة يا ${n}، أنا لاحظت إنك كنت غايب المرة اللي فاتت، ممكن أعرف غبت ليه؟ وحشتنا 🙏`;
const links14=links;
links=(k,box)=>{
  links14(k,box);
  if(!k.miss||!k.phone)return;
  box.querySelectorAll('a[href^="https://wa.me"]').forEach(a=>a.href=wa(k.phone)+'?text='+encodeURIComponent(absentMsg(k.name)));
};
async function absents(){
  const list=(await data()).filter(k=>k.miss>0);
  clear();back(home);add('h3','🔔 الغايبين آخر مرة');
  if(!list.length)add('div','مفيش غياب 🎉',view,'card');
  list.forEach(k=>{const c=add('div',`${k.name}\nفصل ${className(k.classId)}\nغاب ${k.miss} مرة ورا بعض`,view,'card');links(k,c)});
}
const dash14=dash;
dash=async()=>{
  await dash14();
  if(me.admin)return;
  const n=(await data()).filter(k=>k.miss>0).length,h=view.querySelector('.hero');
  if(!n||!h)return;
  const b=btn(`🔔 فيه ${n} من فصلك غابوا`,absents,h,'alt');add('span',String(n),b,'badge');
};
if(me&&uid)home();
// الافتقاد من أول غيبة، وعلامات حمرا تلقائية على المربعات
const lastDay=k=>k.last?k.last.lesson.slice(-10):'';
const withVisits=async()=>Promise.all((await data()).map(async k=>{const f=await getDoc('followups/'+k.id).catch(()=>null)||{};return {...k,f,done:(f.visits||[]).some(d=>d>=lastDay(k))}}));
visits=async done=>{
  const list=(await withVisits()).filter(k=>k.miss>0&&k.done===done);
  clear();back(home);
  const t=add('div','',view,'stats');
  [['محتاج افتقاد',false],['تم الافتقاد',true]].forEach(([n,v])=>btn(n,()=>visits(v),add('div','',t),v===done?'':'alt'));
  list.forEach(k=>{const c=add('div',`${k.name}\nغاب ${k.miss} مرة`,view,'card');links(k,c);btn('تسجيل / عرض',()=>sheet(k),c,'alt')});
  if(!list.length)add('div',done?'لسه مفيش':'مفيش حد محتاج افتقاد 🎉',view,'card');
};
const seenKey=t=>'seenTile'+uid+t;
const ids=async q=>(await all(q)).map(x=>x.id);
function tileBadge(label,n,onOpen){
  const b=[...view.querySelectorAll('.tiles button')].find(b=>b.textContent.split('\n').pop().replace(/\d+$/,'').trim()===label);
  if(!b)return;
  b.querySelector('.badge')?.remove();
  if(n)add('span',String(n),b,'badge');
  if(onOpen){const old=b.onclick;b.onclick=e=>{onOpen();return old.call(b,e)}}
}
async function fresh(label,get){
  try{const now=await get(),seen=JSON.parse(localStorage.getItem(seenKey(label))||'[]');
    tileBadge(label,now.filter(i=>!seen.includes(i)).length,()=>localStorage.setItem(seenKey(label),JSON.stringify(now)))}catch(e){}
}
const countTile=async(label,get)=>{try{tileBadge(label,await get())}catch(e){}};
const dash15=dash;
dash=async()=>{
  await dash15();
  await countTile('الافتقاد',async()=>(await withVisits()).filter(k=>k.miss>0&&!k.done).length);
  await fresh('طلبات الصلاة',()=>ids(mine('prayers')));
  await fresh('الرحلات والأنشطة',()=>ids(me.admin?col('trips'):col('trips').where('status','==','ok').where('classId','in',[me.classId,'all'])));
  if(!me.admin)await countTile('التكليفات',async()=>(await all(col('tasks').where('servant','==',uid))).filter(t=>!t.done).length);
  if(me.admin){
    await countTile('التحضيرات الواردة',async()=>(await all(col('preps').where('status','==','sent'))).length);
    await fresh('مواعيد الاعتراف',()=>ids(col('bookings')));
    await countTile('ربط أولياء الأمور',async()=>(await all(col('links'))).filter(l=>l.want&&!(l.ids||[]).length).length);
  }
};
const kidDash15=kidDash;
kidDash=async()=>{
  await kidDash15();
  await fresh('الدروس',()=>ids(mine('lessons')));
  await countTile('الأسئلة',async()=>{const a=(await ofUser('answers',uid)).map(x=>x.lesson);return (await all(mine('lessons'))).filter(l=>l.questions?.length&&!a.includes(l.id)).length});
  await fresh('الرحلات والأنشطة',()=>ids(col('trips').where('status','==','ok').where('classId','in',[me.classId,'all'])));
};
if(me&&uid)home();
