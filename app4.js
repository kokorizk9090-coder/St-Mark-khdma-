// المرحلة 1: تبديل الحسابات، ترتيب المربعات، ألوان النسب، إضافة رحلة
const KEY='khedma-accounts';
const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return []}};
const keep=l=>localStorage.setItem(KEY,JSON.stringify(l));
const slot=id=>(firebase.apps.find(a=>a.name===id)||firebase.initializeApp(firebase.app().options,id)).auth();
const ready=a=>new Promise(r=>{const off=a.onAuthStateChanged(u=>{setTimeout(()=>off());r(u)})});
async function remember(){
  const u=auth.currentUser;if(!u||!me)return;
  await slot(u.uid).updateCurrentUser(u);
  keep([...saved().filter(x=>x.id!==u.uid),{id:u.uid,name:me.name,role:me.admin?'أدمن':roles[me.role],cls:classes[me.classId]||''}]);
}
const forget=async id=>{keep(saved().filter(x=>x.id!==id));await slot(id).signOut()};
const leave=auth.signOut.bind(auth);
auth.signOut=async()=>{if(uid)await forget(uid).catch(()=>{});await leave()};
async function accounts(){
  await remember();clear();back(home);add('h3','🔄 الحسابات على الجهاز ده');
  saved().forEach(x=>{
    const c=add('div',`${x.name}\n${x.role} ${x.cls}${x.id===uid?'\n✅ الحساب الحالي':''}`,view,'card');
    if(x.id===uid)return;
    btn('ادخل بالحساب ده',async()=>{
      const u=await ready(slot(x.id));
      if(!u){await forget(x.id);await accounts();return say('الحساب ده محتاج دخول من جديد')}
      await auth.updateCurrentUser(u);location.reload();
    },c);
    danger('إزالة من الجهاز',async()=>{await forget(x.id);await accounts()},c);
  });
  btn('+ إضافة حساب آخر',async()=>{await remember();await leave()});
}
const profileA=profile;
profile=async()=>{await profileA();if(me){btn('🔄 تبديل الحساب',accounts,view,'alt');if(![...view.querySelectorAll('button')].some(b=>b.textContent==='خروج'))btn('خروج',()=>auth.signOut(),view,'alt')}};
const order=['تسجيل الحضور','حضور الجمعة','فصلي','الافتقاد','توزيع الافتقاد','الرسائل','رسائل','الدروس','الأسئلة','درس جديد','تسميع','التشجيع','نقاطي','الاجتماعات','اجتماعاتي','إضافة رحلة','موافقات الرحلات','كشف','جدول','أعياد','آية','طلبات الصلاة','أب الاعتراف','حجز','مواعيد'];
const rank=b=>{const t=b.textContent;if(t.includes('حسابي'))return 999;const i=order.findIndex(o=>t.includes(o));return i<0?500:i};
function arrange(){
  const g=view.querySelector('.tiles');if(!g)return;
  [...g.children].sort((a,b)=>rank(a)-rank(b)).forEach(b=>g.append(b));
  [...view.children].filter(b=>b.textContent==='خروج').forEach(b=>b.remove());
}
async function trip(){
  await loadClasses();clear();back(home);add('h3','🚌 رحلة / نشاط جديد');
  const to=select('لمين',me.admin?[['all','الكل'],...Object.entries(classes)]:[[me.classId,className(me.classId)]]);
  const name=field('عنوان الرحلة'),day=field('التاريخ','','date'),time=field('ميعاد التجمع','','time'),place=field('المكان'),price=field('قيمة الاشتراك'),info=field('الوصف والشروط','','area');
  btn('نشر الرحلة',async()=>{
    if(!name.value.trim()||!day.value)return say('اكتب العنوان والتاريخ');
    const text=[name.value.trim(),time.value&&'⏰ '+time.value,place.value&&'📍 '+place.value,price.value&&'💵 '+price.value,info.value].filter(Boolean).join('\n');
    await db.doc('news/'+col('news').doc().id).set({type:'🚌 نشاط أو موعد',classId:to.value,when:day.value,text,at:Date.now()});
    await home();say('الرحلة اتنشرت ✅');
  });
}
const dashA=dash;
dash=async()=>{
  await dashA();extra('🚌','إضافة رحلة / نشاط',trip);
  [...view.querySelectorAll('.tiles button')].filter(b=>b.textContent.endsWith('حسابي')).forEach(b=>b.textContent='👤\nحسابي وإعداداتي');
  arrange();await remember();
};
const kidDashA=kidDash;
kidDash=async()=>{
  await kidDashA();arrange();await remember();
  const r=(await ofUser('records',uid)).filter(x=>!x.lesson.startsWith('v_')),cell=view.querySelector('.stats div');
  if(cell)cell.textContent=r.length?`${Math.round(100*r.filter(x=>x.here).length/r.length)}%\nحضرت ${r.filter(x=>x.here).length} من ${r.length}`:'—\nنسبة حضوري';
};
const kidHomeA=kidHome;
kidHome=async()=>{await kidHomeA();if(tab==='حسابي')btn('🔄 تبديل الحساب',accounts,view,'alt')};
const tone=n=>n===0?['#c62828','#fff']:n<40?['#ef6c00','#fff']:n<70?['#fbc02d','#222']:n<90?['#1565c0','#fff']:['#2e7d32','#fff'];
new MutationObserver(()=>view.querySelectorAll('.pct,.stats div').forEach(e=>{
  const m=e.textContent.match(/^(\d+)%/);if(!m)return;
  const [bg,fg]=tone(+m[1]);e.style.background=bg;e.style.color=fg;
})).observe(view,{childList:true,subtree:true,characterData:true});
setTimeout(()=>{if(me&&uid)home()},3500);
// إضافة 10: أدمن ⇄ خادم، وصلاحيات المسؤولين
const realAdmin=async()=>(await getDoc('users/'+uid))?.admin===true;
const mode=()=>localStorage.getItem('mode'+uid);
admins=async()=>{
  const users=(await all(col('users'))).filter(u=>(u.approved||u.admin)&&u.id!==uid&&!u.owner);
  clear();back(home);add('h3','👑 المسؤولين');
  users.filter(u=>u.admin).forEach(u=>{const c=add('div',u.name+' '+(u.phone||''),view,'card');danger('شيل الصلاحية',async()=>{await db.doc('users/'+u.id).update({admin:false});await admins()},c)});
  const pick=select('ضيف مسؤول جديد',[['','اختار الاسم'],...users.filter(u=>!u.admin).map(u=>[u.id,`${u.name} (${roles[u.role]})`])]);
  danger('خليه مسؤول',async()=>{if(!pick.value)return say('اختار الاسم');await db.doc('users/'+pick.value).update({admin:true,approved:true});await admins()});
};
async function myModes(){
  await loadClasses();clear();back(home);add('h3','🔁 حساباتي');
  if(mode())btn('👑 حوّل لأدمن',async()=>{localStorage.removeItem('mode'+uid);await home()});
  const cls=select('أشتغل كخادم في فصل',Object.entries(classes),mode());
  btn('📋 حوّل لخادم',async()=>{if(!cls.value)return say('اعمل فصل الأول');localStorage.setItem('mode'+uid,cls.value);await home()});
  btn('🔄 حسابات تانية على الجهاز',accounts,view,'alt');
}
const dashB=dash;
dash=async()=>{
  const boss=auth.currentUser.email===OWNER;
  if(boss&&me.admin&&!me.owner){await db.doc('users/'+uid).update({owner:true}).catch(()=>{});me.owner=true}
  const real=me.admin||await realAdmin();
  if(real&&classes[mode()])me={...me,admin:false,role:'servant',approved:true,classId:mode()};
  await dashB();
  if(!real)return;
  if(me.admin&&!boss)extra('👑','المسؤولين',admins);
  btn('🔁 حساباتي (أدمن / خادم)',myModes);
};
