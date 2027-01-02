const isAmin=()=>me.role==='amin'&&me.approved;
const extra=(i,t,f)=>{const g=view.querySelector('.tiles');btn(i+'\n'+t,f,g).style.background=`linear-gradient(145deg,${colors[g.children.length%6]})`};
const getDoc=async p=>(await db.doc(p).get()).data();
const getNews=cid=>all(me.admin||isAmin()?col('news'):col('news').where('classId','in',[cid,'all']));
async function bell(cid){
  const n=(await getNews(cid)).filter(x=>x.at>+(localStorage.getItem('seen'+uid)||0)).length;
  const h=view.querySelector('.hero');if(!h)return;
  btn('🔔 '+(n||''),()=>newsPage(cid),h,'alt').style.width='auto';
}
async function newsPage(cid){
  const list=(await getNews(cid)).sort((a,b)=>b.at-a.at);
  localStorage.setItem('seen'+uid,Date.now());
  clear();back(home);
  const staff=me.admin||(me.role==='servant'&&me.approved);
  if(staff){
    const type=select('النوع',[['📩 رسالة','رسالة'],['🚌 نشاط / رحلة / موعد','نشاط أو موعد']]);
    const to=select('لمين',me.admin?[['all','الكل'],...Object.entries(classes)]:[[me.classId,className(me.classId)]]);
    const when=field('الميعاد (للأنشطة)','','date'),text=field('الكلام','','area');
    btn('إرسال',async()=>{if(!text.value.trim())return say('اكتب الرسالة');await col('news').add({type:type.value,classId:to.value,when:when.value,text:text.value.trim(),at:Date.now()});await newsPage(cid)});
  }
  if(!list.length)add('div','لا توجد إشعارات جديدة حالياً',view,'card');
  list.forEach(x=>{const c=add('div',[x.type,x.text,x.when&&'📅 '+x.when,new Date(x.at).toLocaleDateString('ar-EG')].filter(Boolean).join('\n'),view,'card');if(me.admin||staff&&x.classId===me.classId)danger('حذف',async()=>{await db.doc('news/'+x.id).delete();await newsPage(cid)},c)});
}
async function confession(){
  const d=await getDoc('confession/'+uid)||{};
  clear();back(home);
  add('div','🔒 متكتبش أي خطايا هنا. الخادم يشوف ده بس لو سمحت له.',view,'card');
  const father=field('اسم أب الاعتراف',d.father),last=field('تاريخ آخر اعتراف',d.last,'date');
  const share=field('السماح لخادمي بالاطلاع','','checkbox');share.checked=!!d.share;
  btn('حفظ',async()=>{await db.doc('confession/'+uid).set({father:father.value,last:last.value,share:share.checked,classId:me.classId});say('اتحفظ ✅')});
}
const sheet0=sheet;
sheet=async k=>{
  await sheet0(k);
  const s=view.querySelector('.sheet');let t;
  try{const d=await getDoc('confession/'+k.id);t=`أب الاعتراف: ${d.father||'غير محدد'}\nآخر اعتراف: ${d.last||'غير مسجل'}`}catch(e){t='الاعتراف: غير متاح للعرض (خصوصية المخدوم)'}
  add('div',t,s,'card');
};
const profile0=profile;
profile=async()=>{
  if(!me||me.admin||(inClass(me.role)&&!classes[me.classId]))return profile0();
  const old=await getDoc('changes/'+uid);
  clear();back(home);
  if(old){const c=add('div','⏳ لديك طلب تعديل بانتظار موافقة الأدمن',view,'card');danger('إلغاء طلب التعديل',async()=>{await db.doc('changes/'+uid).delete();await profile()},c)}
  const name=field('الاسم (بموافقة الأدمن)',me.name),phone=field('الموبايل (بموافقة الأدمن، والدخول بالرقم القديم)',me.phone,'tel');
  const cls=inClass(me.role)?select('الفصل (بموافقة الأدمن)',Object.entries(classes),me.classId):null;
  const address=field('العنوان',me.address),birth=field('تاريخ الميلاد',me.birth,'date'),pic=field('صورتك','','file');pic.accept='image/*';
  btn('حفظ التعديلات',async()=>{
    const d={address:address.value,birth:birth.value};
    if(pic.files[0])d.photo=await shrink(pic.files[0]);
    await db.doc('users/'+uid).update(d);Object.assign(me,d);
    const want={};
    if(name.value.trim()&&name.value.trim()!==me.name)want.name=name.value.trim();
    if(phone.value!==(me.phone||''))want.phone=phone.value;
    if(cls&&cls.value!==me.classId)want.classId=cls.value;
    if(Object.keys(want).length){await db.doc('changes/'+uid).set({uid,who:me.name,want,date:today()});await profile();say('تم إرسال طلب التعديل إلى الأدمن')}
    else say('اتحفظ ✅');
  });
};
const label={name:'الاسم',phone:'الموبايل',classId:'الفصل'};
async function changes(){
  const list=await all(col('changes'));
  const users=Object.fromEntries((await all(col('users'))).map(u=>[u.id,u]));
  clear();back(home);
  if(!list.length)add('div','مفيش طلبات تعديل',view,'card');
  list.forEach(r=>{
    const u=users[r.id]||{},show=(k,v)=>k==='classId'?className(v):v||'—';
    const c=add('div',[r.who+' ('+r.date+')',...Object.entries(r.want).map(([k,v])=>`${label[k]}: ${show(k,u[k])} ← ${show(k,v)}`)].join('\n'),view,'card');
    const end=async()=>{await db.doc('changes/'+r.id).delete();await changes()};
    btn('موافقة وتطبيق',async()=>{const ok={};for(const k in label)if(k in r.want)ok[k]=r.want[k];await db.doc('users/'+r.id).update(ok);await end()},c);
    danger('رفض',end,c);
  });
}
async function parents(){
  const users=await all(col('users'));
  const kids=users.filter(u=>u.role==='kid'&&u.approved);
  const ps=users.filter(u=>u.role==='parent'&&u.approved);
  const links=await Promise.all(ps.map(p=>getDoc('links/'+p.id)));
  clear();back(home);
  if(!ps.length)add('div','مفيش أولياء أمور متفعّلين',view,'card');
  ps.forEach((p,i)=>{
    const ids=links[i]?.ids||[];
    const c=add('div',`${p.name} ${p.phone||''}\nأبناؤه: ${kids.filter(k=>ids.includes(k.id)).map(k=>k.name).join('، ')||'لسه'}\n${links[i]?.want?'طالب ربط: '+links[i].want:''}`,view,'card');
    const pick=add('select','',c);kids.forEach(k=>add('option',k.name,pick).value=k.id);
    const save=async list=>{await db.doc('links/'+p.id).set({ids:list,classes:[...new Set(kids.filter(k=>list.includes(k.id)).map(k=>k.classId))]});await parents()};
    btn('ربط الابن',()=>save([...new Set([...ids,pick.value].filter(Boolean))]),c);
    danger('فك كل الأبناء',()=>save([]),c);
  });
}
async function parentDash(){
  const link=await getDoc('links/'+uid)||{};
  const kids=(await Promise.all((link.ids||[]).map(async id=>{const u=await getDoc('users/'+id);return u&&{...u,id}}))).filter(Boolean);
  clear();
  add('div',`✝ أهلاً يا ${me.name}\nولي أمر`,view,'hero');
  kids.forEach(k=>{const c=add('div',`${k.name}\nفصل ${className(k.classId)}`,view,'card');
    btn('📊 الحضور والدروس',async()=>{
      const [ls,rs]=await Promise.all([all(col('lessons').where('classId','==',k.classId)),all(col('records').where('uid','==',k.id))]);
      clear();back(home);add('h3',k.name);
      stats([[rs.length?Math.round(100*rs.filter(r=>r.here).length/rs.length)+'%':'—','نسبة الحضور']]);
      ls.sort(byDate).forEach(l=>{const r=rs.find(r=>r.lesson===l.id);add('div',[l.title+' ('+l.date+')',r?r.here?'✅ حاضر':'❌ غايب':'',l.verse,l.body].filter(Boolean).join('\n'),view,'card')});
    },c);
    btn('📩 رسائل وأنشطة الفصل',()=>newsPage(k.classId),c,'alt');
  });
  const want=field('ربط ابن: اكتب اسمه ورقمه',link.want);
  btn('إرسال طلب الربط',async()=>{await db.doc('links/'+uid).set({want:want.value},{merge:true});say('الطلب وصل للمسؤول')});
  out();
}
async function aminDash(){
  const users=(await all(col('users'))).filter(u=>u.approved);
  const recs=await all(col('records'));
  clear();
  add('div',`✝ أهلاً ${me.name}\nأمين الخدمة`,view,'hero');
  stats([[users.filter(u=>u.role==='kid').length,'مخدوم'],[users.filter(u=>u.role==='servant').length,'خادم'],[recs.length?Math.round(100*recs.filter(r=>r.here).length/recs.length)+'%':'—','الحضور']]);
  Object.entries(classes).forEach(([id,n])=>{const r=recs.filter(x=>x.classId===id);const c=add('div',`🏫 ${n}\nالحضور: ${r.length?Math.round(100*r.filter(x=>x.here).length/r.length)+'%':'—'}`,view,'card');
    users.filter(u=>u.classId===id).forEach(u=>{const d=add('div',`${roles[u.role]}: ${u.name}`,c);links(u,d)})});
  btn('🔔 الرسائل والأنشطة',()=>newsPage('all'));out();
}
const dash0=dash;
dash=async()=>{
  await dash0();
  extra('📩','الرسائل والأنشطة',()=>newsPage(me.classId));
  if(me.admin){extra('📝','طلبات التعديل',changes);extra('👪','ربط أولياء الأمور',parents)}
  await bell(me.classId);
};
const kidDash0=kidDash;
kidDash=async()=>{
  await kidDash0();
  extra('⛪','أب الاعتراف',confession);extra('📩','رسائل وأنشطة',()=>newsPage(me.classId));
  await bell(me.classId);
};
const home0=home;
home=async()=>{
  await home0();
  if(!me||me.admin||!me.approved)return;
  if(me.role==='parent')await parentDash();else if(me.role==='amin')await aminDash();
};
if(me&&uid)home();
add('style','html,body{overflow-x:hidden}main{width:100%}.tiles{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.tiles button{min-width:0;width:100%}',document.head);
// إضافة 4: بيانات التسجيل والصورة وعلامة الإشعارات
add('style','.badge{display:inline-block;background:#e11;color:#fff;border-radius:20px;min-width:28px;padding:0 8px;font-size:16px;margin-inline-start:6px;border:2px solid #fff}',document.head);
let extras=null;
const register0=register;
register=role=>{
  register0(role);
  const done=[...view.children].find(b=>b.textContent.startsWith('إتمام'));
  const box=document.createElement('div');done.before(box);
  let father,share,birth;
  if(role==='kid'){
    birth=field('تاريخ الميلاد','','date',box);
    father=field('اسم أب الاعتراف (ممكن تسيبه فاضي)','','text',box);
    share=field('السماح لخادمي يشوف متابعة الاعتراف','','checkbox',box);
  }
  const pic=field('صورتك (اختياري)','','file',box);pic.accept='image/*';
  extras=async()=>{
    const d={};
    if(birth?.value)d.birth=birth.value;
    if(pic.files[0]){try{d.photo=await shrink(pic.files[0])}catch(e){}}
    if(Object.keys(d).length)await db.doc('users/'+uid).update(d);
    if(father&&(father.value.trim()||share.checked)){
      const u=(await db.doc('users/'+uid).get()).data();
      await db.doc('confession/'+uid).set({father:father.value.trim(),last:'',share:share.checked,classId:u.classId});
    }
  };
};
const start0=start;
start=async()=>{
  if(extras&&registering){
    const save=extras;extras=null;
    try{await save()}catch(e){say('الحساب اتعمل، بس فيه بيانات متحفظتش. ضيفها من حسابك')}
  }
  await start0();
};
const badge=(text,n)=>{const b=[...view.querySelectorAll('.tiles button')].find(b=>b.textContent.includes(text));if(b&&n)add('span',String(n),b,'badge')};
const dash1=dash;
dash=async()=>{
  await dash1();
  if(!me.admin)return;
  const waiting=(await all(col('users').where('approved','==',false))).filter(u=>!u.admin).length;
  const edits=(await all(col('changes'))).length;
  badge('الطلبات والأعضاء',waiting);badge('طلبات التعديل',edits);
  const h=view.querySelector('.hero');
  if(h&&waiting+edits){const b=btn('📥 عندك طلبات جديدة',people,h,'alt');add('span',String(waiting+edits),b,'badge')}
};
const parentDash1=parentDash;
parentDash=async()=>{
  await parentDash1();
  const ids=[...((await getDoc('links/'+uid))?.classes||[]),'all'];
  const list=await all(col('news').where('classId','in',ids.slice(0,10)));
  const n=list.filter(x=>x.at>+(localStorage.getItem('seen'+uid)||0)).length;
  const b=btn('🔔 الإشعارات',async()=>{
    localStorage.setItem('seen'+uid,Date.now());clear();back(home);
    if(!list.length)add('div','لا توجد إشعارات جديدة حالياً',view,'card');
    list.sort((a,b)=>b.at-a.at).forEach(x=>add('div',[x.type,x.text,x.when].filter(Boolean).join('\n'),view,'card'));
  },view.querySelector('.hero'),'alt');
  if(n)add('span',String(n),b,'badge');
};
const aminDash1=aminDash;
aminDash=async()=>{await aminDash1();await bell('all')};

// إضافة 5: علامة الرسائل، المسؤولين، خانتين لربط الابن
const OWNER='kokorizk9090@gmail.com';
const msgBadge=async()=>{
  const n=(await getNews(me.classId)).filter(x=>x.at>+(localStorage.getItem('seen'+uid)||0)).length;
  badge('رسائل',n);
};
const kidDash2=kidDash;
kidDash=async()=>{await kidDash2();await msgBadge()};
async function admins(){
  const users=(await all(col('users'))).filter(u=>u.approved||u.admin).filter(u=>u.id!==uid);
  clear();back(home);
  add('h3','المسؤولين معاك');
  users.filter(u=>u.admin).forEach(u=>{
    const c=add('div',u.name+' '+(u.phone||''),view,'card');
    danger('شيل الصلاحية',async()=>{await db.doc('users/'+u.id).update({admin:false});await admins()},c);
  });
  const pick=select('ضيف مسؤول جديد',[['','اختار الاسم'],...users.filter(u=>!u.admin).map(u=>[u.id,`${u.name} (${roles[u.role]})`])]);
  danger('خليه مسؤول',async()=>{if(!pick.value)return say('اختار الاسم');await db.doc('users/'+pick.value).update({admin:true,approved:true});await admins()});
}
const dash2=dash;
dash=async()=>{
  await dash2();
  if(auth.currentUser.email===OWNER)extra('👑','المسؤولين',admins);
  await msgBadge();
};
const parentDash2=parentDash;
parentDash=async()=>{
  await parentDash2();
  const old=[...view.querySelectorAll('label')].find(l=>l.textContent.startsWith('ربط ابن'));
  const send=[...view.querySelectorAll('button')].find(b=>b.textContent==='إرسال طلب الربط');
  if(!old||!send)return;
  old.remove();
  const box=document.createElement('div');send.before(box);send.remove();
  add('h3','ربط ابن',box);
  const name=field('اسم الابن','','text',box),phone=field('رقم موبايل الابن','','tel',box);
  btn('إرسال طلب الربط',async()=>{
    if(!name.value.trim()||!phone.value.trim())return say('اكتب الاسم والرقم');
    await db.doc('links/'+uid).set({want:`${name.value.trim()} - ${phone.value.trim()}`},{merge:true});
    name.value=phone.value='';say('الطلب وصل للمسؤول');
  },box);
};
// إضافة 7: الاجتماعات والإضافات
const approvedKids=async()=>(await all(me.admin||isAmin()?col('users'):mine('users'))).filter(u=>u.role==='kid'&&u.approved);
const card=t=>add('div',t,view,'card');
const say2=(box,t,p,msg)=>{if(!p)return;const a=add('a',t,add('div','',box));a.href=wa(p)+'?text='+encodeURIComponent(msg);a.target='_blank'};
async function meetings(){
  const list=await all(col('meetings'));
  clear();back(home);add('h3','🤝 الاجتماعات');
  if(me.admin){const n=field('اسم اجتماع جديد');btn('إضافة',async()=>{if(!n.value.trim())return;await col('meetings').add({name:n.value.trim()});await meetings()})}
  list.forEach(g=>{const c=card(g.name);btn('تسجيل الحضور',()=>meeting(g),c);if(me.admin)danger('حذف',async()=>{await db.doc('meetings/'+g.id).delete();await meetings()},c)});
}
async function meeting(g){
  await loadClasses();
  const people=(await all(me.admin?col('users'):mine('users'))).filter(u=>u.approved&&(u.role==='kid'||me.admin&&u.role==='servant'));
  clear();back(meetings);add('h3',g.name);
  const cls=select('الفصل',Object.entries(classes).filter(([id])=>me.admin||id===me.classId)),date=field('التاريخ',today(),'date'),box=add('div');
  const draw=async()=>{
    const id=`g_${g.id}_${cls.value}_${date.value}`,old=await all(mine('records').where('lesson','==',id));
    box.replaceChildren();const names=add('div','',box,'card'),on=new Set(old.filter(r=>r.here).map(r=>r.uid));
    const list=people.filter(u=>u.classId===cls.value);
    const show=()=>names.textContent=`الحاضرين (${on.size}): `+list.filter(u=>on.has(u.id)).map(u=>u.name).join('، ');
    show();
    list.forEach((u,i)=>{const h=field(`${i+1}. ${u.name} — حضر`,'','checkbox',add('div','',box,'card'));h.checked=on.has(u.id);
      h.onchange=async()=>{try{
        await db.doc('lessons/'+id).set({classId:cls.value,date:date.value,title:g.name,questions:[]});
        await db.doc(`records/${id}_${u.id}`).set({uid:u.id,lesson:id,classId:cls.value,here:h.checked,title:g.name,date:date.value,answers:[],note:''});
        h.checked?on.add(u.id):on.delete(u.id);show();
      }catch(e){h.checked=!h.checked;say('متحفظش، جرّب تاني')}};
    });
  };
  cls.onchange=date.onchange=draw;await draw();
}
async function myMeetings(id,name){
  const r=(await all(col('records').where('uid','==',id))).filter(r=>r.lesson.startsWith('g_')).sort(byDate);
  clear();back(home);add('h3','🤝 اجتماعات '+name);
  if(!r.length)card('لسه مفيش');r.forEach(x=>card(`${x.title} — ${x.date}\n${x.here?'✅ حضر':'❌ غاب'}`));
}
async function greet(){
  const kids=await data(),now=new Date(today());
  clear();back(home);add('h3','🎂 أعياد ميلاد الأسبوع');
  kids.filter(k=>{if(!k.birth)return false;const d=new Date(now.getFullYear()+k.birth.slice(4));if(d<now)d.setFullYear(d.getFullYear()+1);return d-now<=7*864e5}).forEach(k=>say2(card(`${k.name} (${k.birth.slice(5)})`),'💬 تهنئة',k.phone,`كل سنة وانت طيب يا ${k.name} 🎂`));
  add('h3','💌 رسالة للغايبين');
  kids.filter(k=>k.miss>0).forEach(k=>say2(card(k.name),'💬 ابعت',k.phone,`وحشتنا يا ${k.name}، مستنيينك الجمعة الجاية 🙏`));
}
async function summary(){
  await loadClasses();
  const users=(await all(col('users'))).filter(u=>u.approved),recs=await all(col('records')),mon=today().slice(0,7);
  const kids=users.filter(u=>u.role==='kid');
  clear();back(home);
  stats([[kids.length,'مخدوم'],[users.filter(u=>u.role==='servant').length,'خادم']]);
  Object.entries(classes).forEach(([id,n])=>{const r=recs.filter(x=>x.classId===id&&x.lesson.startsWith('m_')&&x.lesson.includes(mon));card(`🏫 ${n}\n⛪ قداس: ${r.filter(x=>x.mass).length}\n📖 مدارس أحد: ${r.filter(x=>x.school).length}\n(مرات الحضور الشهر ده)`)});
  const since=new Date(Date.now()-28*864e5).toLocaleDateString('en-CA');
  add('h3','بعيد من 4 أسابيع');
  kids.filter(k=>!recs.some(r=>r.uid===k.id&&r.here&&r.lesson.slice(-10)>=since)).forEach(k=>card(`${k.name} — ${className(k.classId)}\n${k.phone||''}`));
}
async function confessAdmin(){
  const slots=(await all(col('slots'))).sort((a,b)=>a.at.localeCompare(b.at)),books=await all(col('bookings'));
  clear();back(home);
  const at=field('ميعاد جديد','','datetime-local');btn('إضافة',async()=>{if(!at.value)return;await col('slots').add({at:at.value});await confessAdmin()});
  slots.forEach(s=>{const c=card(`${s.at.replace('T',' ')}\n${books.find(b=>b.id===s.id)?.name||'متاح'}`);danger('حذف',async()=>{await db.doc('bookings/'+s.id).delete().catch(()=>{});await db.doc('slots/'+s.id).delete();await confessAdmin()},c)});
}
async function book(){
  const slots=(await all(col('slots'))).filter(s=>s.at.slice(0,10)>=today()).sort((a,b)=>a.at.localeCompare(b.at));
  const own=await all(col('bookings').where('uid','==',uid));
  clear();back(home);add('h3','⛪ مواعيد الاعتراف');
  if(!slots.length)card('لسه مفيش مواعيد');
  slots.forEach(s=>{const c=card(s.at.replace('T',' '));
    if(own.some(b=>b.id===s.id))danger('إلغاء حجزي',async()=>{await db.doc('bookings/'+s.id).delete();await book()},c);
    else btn('احجز',async()=>{try{await db.doc('bookings/'+s.id).set({uid,name:me.name})}catch(e){return say('الميعاد ده محجوز')}await book()},c)});
}
async function trips(kid){
  const list=(await getNews(kid?kid.classId:me.classId)).filter(x=>x.type.includes('نشاط'));
  const oks=kid?await all(col('consents').where('parent','==',uid)):await all(mine('consents'));
  clear();back(home);add('h3','🚌 موافقات الرحلات');
  list.forEach(x=>{const c=card(x.text+'\n'+(x.when||''));
    if(kid){const id=x.id+'_'+kid.id;if(oks.some(o=>o.id===id))add('div','✅ وافقت',c);else btn('أوافق على اشتراك '+kid.name,async()=>{await db.doc('consents/'+id).set({parent:uid,child:kid.id,name:kid.name,news:x.id,classId:kid.classId});await trips(kid)},c)}
    else add('div','الموافقين: '+oks.filter(o=>o.news===x.id).map(o=>o.name).join('، '),c)});
}
const dash4=dash;
dash=async()=>{await dash4();extra('🤝','الاجتماعات',meetings);extra('🎂','أعياد الميلاد والافتقاد',greet);extra('🚌','موافقات الرحلات',()=>trips());if(me.admin){extra('📊','ملخص أبونا',summary);extra('🕯️','مواعيد الاعتراف',confessAdmin)}};
const kidDash4=kidDash;
kidDash=async()=>{await kidDash4();extra('🤝','اجتماعاتي',()=>myMeetings(uid,me.name));extra('🕯️','حجز اعتراف',book)};
const aminDash4=aminDash;
aminDash=async()=>{
  await aminDash4();btn('📊 مقارنة الفصول والمتابعة',async()=>{
    await summary();add('h3','متابعة الافتقاد');
    for(const [id,n] of Object.entries(classes)){const k=(await all(col('users').where('classId','==',id))).filter(u=>u.role==='kid'&&u.approved);let done=0;for(const u of k){try{if((await getDoc('followups/'+u.id))?.visits?.some(d=>d.startsWith(today().slice(0,7))))done++}catch(e){}}card(`${n}: اتفقد ${done} من ${k.length} الشهر ده`)}
  });
};
const parentDash4=parentDash;
parentDash=async()=>{
  await parentDash4();
  for(const id of (await getDoc('links/'+uid))?.ids||[]){const u=await getDoc('users/'+id);if(!u)continue;const k={...u,id};
    const last=(await all(col('records').where('uid','==',id))).filter(r=>r.lesson.startsWith('m_')).sort((a,b)=>b.lesson.slice(-10).localeCompare(a.lesson.slice(-10)))[0];
    const c=card(k.name+(last&&!last.here?`\n⚠️ غاب يوم ${last.lesson.slice(-10)}`:''));btn('🤝 الاجتماعات',()=>myMeetings(id,k.name),c);btn('🚌 موافقات الرحلات',()=>trips(k),c,'alt')}
};
// إضافة 8: كود الفصل، سبب الرفض، تقرير الخدام
const register8=register;
register=role=>{
  register8(role);
  if(!inClass(role))return;
  const sel=view.querySelector('select'),box=document.createElement('div');sel.parentElement.before(box);
  const code=field('كود الفصل (لو معاك)','','text',box);
  code.oninput=async()=>{
    const c=(await all(col('classes'))).find(c=>c.code&&c.code===code.value.trim());
    if(c){sel.value=c.id;sel.dispatchEvent(new Event('input',{bubbles:true}));say('✅ فصل '+c.name)}
  };
};
const classList8=classList;
classList=async()=>{
  await classList8();
  const list=await all(col('classes')),cards=[...view.querySelectorAll('.card')];
  Object.keys(classes).forEach((id,i)=>{
    const code=field('كود الفصل',list.find(c=>c.id===id)?.code,'text',cards[i]);
    btn('حفظ الكود',async()=>{
      const v=code.value.trim();
      if(v&&list.some(c=>c.id!==id&&c.code===v))return say('الكود ده مستخدم لفصل تاني');
      await db.doc('classes/'+id).update({code:v});await classList();say('الكود اتحفظ ✅');
    },cards[i],'alt');
  });
};
changes=async()=>{
  const list=await all(col('changes'));
  const users=Object.fromEntries((await all(col('users'))).map(u=>[u.id,u]));
  await loadClasses();clear();back(home);
  if(!list.length)card('مفيش طلبات تعديل');
  list.forEach(r=>{
    const u=users[r.id]||{},show=(k,v)=>k==='classId'?className(v):v||'—';
    const c=card([r.who+' ('+r.date+')',...Object.entries(r.want).map(([k,v])=>`${label[k]}: ${show(k,u[k])} ← ${show(k,v)}`)].join('\n'));
    const end=async note=>{await db.doc('users/'+r.id).update(note);await db.doc('changes/'+r.id).delete();await changes()};
    btn('موافقة وتطبيق',async()=>{const ok={rejectNote:''};for(const k in label)if(k in r.want)ok[k]=r.want[k];await end(ok)},c);
    const why=field('سبب الرفض (اختياري)','','text',c);
    danger('رفض',()=>end({rejectNote:`طلب التعديل اترفض (${today()}) ${why.value.trim()}`}),c);
  });
};
const profile8=profile;
profile=async()=>{await profile8();if(me?.rejectNote&&!me.admin){const d=add('div','⚠️ '+me.rejectNote,view,'card');view.prepend(d)}};
async function servantReport(){
  await loadClasses();
  const users=(await all(col('users'))).filter(u=>u.approved),recs=await all(col('records')),mon=today().slice(0,7);
  const done={};
  for(const k of users.filter(u=>u.role==='kid')){try{done[k.id]=(await getDoc('followups/'+k.id))?.visits?.some(d=>d.startsWith(mon))}catch(e){}}
  clear();back(home);add('h3','📋 تقرير الخدام — الشهر ده');
  users.filter(u=>u.role==='servant').forEach(s=>{
    const m=recs.filter(r=>r.uid===s.id&&r.here&&r.lesson.startsWith('g_')&&r.date?.startsWith(mon)).length;
    const kids=users.filter(u=>u.role==='kid'&&u.classId===s.classId);
    card(`${s.name} — ${className(s.classId)}\n🤝 حضر اجتماعات: ${m}\n📞 اتفقد من فصله: ${kids.filter(k=>done[k.id]).length} من ${kids.length}`);
  });
}
const dash8=dash;
dash=async()=>{await dash8();if(me.admin)extra('📋','تقرير الخدام',servantReport)};
const aminDash8=aminDash;
aminDash=async()=>{await aminDash8();btn('📋 تقرير الخدام',servantReport)};
// إضافة 9: التشجيع، توزيع الافتقاد، الكشف، جدول الخدام، التسميع
add('style','table{width:100%;border-collapse:collapse;background:#fff}td,th{border:1px solid #999;padding:4px;text-align:center}@media print{header,#msg,button,label,.noprint{display:none!important}body{background:#fff}main{max-width:none}}',document.head);
async function byClass(title,draw){
  await loadClasses();clear();back(home);add('h3',title);
  const cls=select('الفصل',Object.entries(classes).filter(([id])=>me.admin||id===me.classId)),box=add('div');
  const run=async()=>{box.replaceChildren();if(!cls.value)return;try{await draw(cls.value,box)}catch(e){say('حصلت مشكلة: '+(e.code||e.message))}};
  cls.onchange=run;await run();
}
const inCls=async(name,id)=>all(col(name).where('classId','==',id));
const kidsOf=async id=>(await inCls('users',id)).filter(u=>u.role==='kid'&&u.approved).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
const points=r=>r.reduce((s,x)=>s+(x.lesson.startsWith('m_')?(x.mass?10:0)+(x.school?10:0):x.here?(x.lesson.startsWith('v_')?15:5):0),0);
const thisMonth=r=>r.filter(x=>x.lesson.slice(-10,-3)===today().slice(0,7));
const board=()=>byClass('🏆 لوحة التشجيع (الشهر ده)',async(id,box)=>{
  const kids=await kidsOf(id),recs=thisMonth(await inCls('records',id));
  kids.map(k=>({k,p:points(recs.filter(r=>r.uid===k.id))})).sort((a,b)=>b.p-a.p).forEach((x,i)=>add('div',`${['🥇','🥈','🥉'][i]||i+1+'.'} ${x.k.name} — ${x.p} نقطة`,box,'card'));
  add('div','قداس 10، مدارس أحد 10، اجتماع 5، تسميع الآية 15',box,'card');
});
const recite=()=>byClass('✨ تسميع آية الأسبوع',async(id,box)=>{
  const d=new Date(today());d.setDate(d.getDate()-(d.getDay()+2)%7);
  const week=d.toLocaleDateString('en-CA'),lesson=`v_${id}_${week}`;
  const kids=await kidsOf(id),done=(await inCls('records',id)).filter(r=>r.lesson===lesson&&r.here).map(r=>r.uid);
  add('div',(verses[id]||'لسه مفيش آية')+'\nأسبوع '+week,box,'card');
  kids.forEach(k=>{const h=field(k.name+' — سمّعها','','checkbox',add('div','',box,'card'));h.checked=done.includes(k.id);
    h.onchange=async()=>{try{await db.doc(`records/${lesson}_${k.id}`).set({uid:k.id,lesson,classId:id,here:h.checked,answers:[],note:''})}catch(e){h.checked=!h.checked;say('متحفظش')}}});
});
const share=()=>byClass('🤲 توزيع الافتقاد',async(id,box)=>{
  const users=await inCls('users',id),kids=await kidsOf(id),list=await inCls('assign',id);
  const servants=users.filter(u=>u.role==='servant'&&u.approved);
  if(!servants.length)return add('div','مفيش خدام متفعّلين في الفصل',box,'card');
  const save=(k,s)=>db.doc('assign/'+k).set({classId:id,servant:s});
  btn('🔀 وزّع بالتساوي',async()=>{await Promise.all(kids.map((k,i)=>save(k.id,servants[i%servants.length].id)));await share()},box);
  kids.forEach(k=>{const c=add('div','',box,'card'),now=list.find(a=>a.id===k.id)?.servant||'';
    const s=select(k.name,[['','مش متوزع'],...servants.map(x=>[x.id,x.name])],now);c.append(s.parentElement);
    s.onchange=async()=>{await save(k.id,s.value);say('اتحفظ ✅')};
    if(now===uid)add('b','⭐ عليك',c);links(k,c)});
});
const sheetPrint=()=>byClass('🖨️ كشف الفصل',async(id,box)=>{
  const kids=await kidsOf(id),recs=await inCls('records',id),days=fridays(today().slice(0,7));
  add('div',`فصل ${className(id)} — شهر ${today().slice(0,7)} (ق: قداس، م: مدارس أحد)`,box);
  const t=add('table','',box),head=add('tr','',t);['م','الاسم',...days.map(d=>+d.slice(8))].forEach(x=>add('th',String(x),head));
  kids.forEach((k,i)=>{const row=add('tr','',t);add('td',String(i+1),row);add('td',k.name,row);
    days.forEach(d=>{const r=recs.find(r=>r.uid===k.id&&r.lesson===`m_${id}_${d}`);add('td',(r?.mass?'ق ':'')+(r?.school?'م':''),row)})});
  btn('🖨️ طباعة / حفظ PDF',()=>window.print(),box);
});
const duty=()=>byClass('📅 جدول الخدام',async(id,box)=>{
  const list=(await inCls('duty',id)).sort((a,b)=>a.date.localeCompare(b.date));
  const servants=(await inCls('users',id)).filter(u=>u.role==='servant'&&u.approved).map(u=>[u.name,u.name]);
  const date=field('الجمعة','','date',box),l=select('عليه الدرس',servants),v=select('عليه الافتقاد',servants);box.append(l.parentElement,v.parentElement);
  btn('إضافة',async()=>{if(!date.value||!l.value)return say('اختار التاريخ والخادم');await db.doc(`duty/${id}_${date.value}`).set({classId:id,date:date.value,lesson:l.value,visit:v.value});await duty()},box);
  list.filter(x=>x.date>=today()).forEach(x=>{const c=add('div',`${x.date}\n📖 الدرس: ${x.lesson}\n📞 الافتقاد: ${x.visit}`,box,'card');danger('حذف',async()=>{await db.doc('duty/'+x.id).delete();await duty()},c)});
});
const dash9=dash;
dash=async()=>{await dash9();[['🏆','لوحة التشجيع',board],['🤲','توزيع الافتقاد',share],['🖨️','كشف الفصل',sheetPrint],['📅','جدول الخدام',duty],['✨','تسميع الآية',recite]].forEach(x=>extra(...x))};
const kidDash9=kidDash;
kidDash=async()=>{await kidDash9();const p=points(thisMonth(await ofUser('records',uid)));extra('🏆',`نقاطي: ${p}`,()=>say(`جمعت ${p} نقطة الشهر ده، برافو! 👏`))};
