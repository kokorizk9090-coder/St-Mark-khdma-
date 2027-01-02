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
