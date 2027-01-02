// المرحلة 3: الرحلات بالصور، الكالندر، نتيجة الافتقاد، التواصل، المساعد، الرمز السري
const staffNow=()=>me.admin||(me.role==='servant'&&me.approved);
async function trips2(kid){
  await loadClasses();
  const cid=kid?kid.classId:me.classId;
  let list;
  if(me.admin)list=await all(col('trips'));
  else{list=await all(col('trips').where('status','==','ok').where('classId','in',[cid||'all','all']));
    if(me.role==='servant')list=[...list,...(await all(col('trips').where('by','==',uid))).filter(t=>t.status!=='ok')]}
  const subs=await all(kid?col('subs').where('by','==',uid):me.admin?col('subs'):me.role==='servant'?col('subs').where('classId','==',me.classId):col('subs').where('by','==',uid));
  clear();back(home);add('h3','🚌 الرحلات والأنشطة');
  if(staffNow()&&!kid)btn('+ إضافة رحلة / نشاط جديد',newTrip);
  list.sort((a,b)=>a.date.localeCompare(b.date)).forEach(t=>{
    const c=add('div',[t.title,'📅 '+t.date+' '+t.time,t.place&&'📍 '+t.place,t.price&&'💵 '+t.price,t.info,t.status!=='ok'&&'⏳ بانتظار موافقة الأدمن'].filter(Boolean).join('\n'),view,'card');
    const g=add('div','',c);g.style.cssText='display:flex;overflow-x:auto;gap:8px';
    (t.imgs||[]).forEach(s=>{const i=add('img','',g);i.src=s;i.style.maxHeight='220px';i.onclick=()=>{const full=add('div','',document.body,'sheet');add('img','',full).src=s;full.firstChild.style.width='100%';btn('إغلاق',()=>full.remove(),full)}});
    if(me.admin&&!kid){if(t.status!=='ok')btn('اعتماد ونشر',async()=>{await db.doc('trips/'+t.id).update({status:'ok'});await trips2()},c);danger('حذف',async()=>{await db.doc('trips/'+t.id).delete();await trips2()},c)}
    const who=kid||(me.role==='kid'?{id:uid,name:me.name,classId:me.classId}:null);
    if(who){const s=subs.find(x=>x.id===t.id+'_'+who.id);
      if(s)add('div',s.ok?'✅ اشتراكك متأكد':'⏳ طلبك قيد المراجعة',c);
      else btn('طلب اشتراك '+who.name,async()=>{await db.doc(`subs/${t.id}_${who.id}`).set({trip:t.id,uid:who.id,by:uid,name:who.name,classId:who.classId,ok:false});await trips2(kid);say('لن يتم الاشتراك إلا بعد دفع قيمة مادية وموافقة الخادم عليه')},c)}
    else subs.filter(x=>x.trip===t.id).forEach(s=>{if(s.ok)add('div','✅ '+s.name,c);else btn('أكّد دفع '+s.name,async()=>{await db.doc('subs/'+s.id).update({ok:true});await trips2()},c,'alt')});
  });
}
async function newTrip(){
  clear();back(()=>trips2());add('h3','رحلة جديدة');
  const to=select('لمين',me.admin?[['all','الكل'],...Object.entries(classes)]:[[me.classId,className(me.classId)]]);
  const f={title:field('العنوان'),date:field('التاريخ','','date'),time:field('ميعاد التجمع','','time'),place:field('المكان'),price:field('قيمة الاشتراك'),info:field('الوصف والشروط','','area')};
  const pics=field('الصور (لحد 5)','','file');pics.accept='image/*';pics.multiple=true;const prev=add('div');
  pics.onchange=()=>{prev.replaceChildren();[...pics.files].forEach(x=>{const i=add('img','',prev);i.src=URL.createObjectURL(x);i.style.width='30%'})};
  btn('حفظ الرحلة',async()=>{
    if(!f.title.value.trim()||!f.date.value)return say('اكتب العنوان والتاريخ');
    if(pics.files.length>5)return say('5 صور بس');
    const d=Object.fromEntries(Object.entries(f).map(([k,i])=>[k,i.value.trim()]));
    await col('trips').add({...d,classId:to.value,by:uid,status:me.admin?'ok':'pending',imgs:await Promise.all([...pics.files].map(small))});
    await trips2();say(me.admin?'اتنشرت ✅':'اتبعتت للأدمن للموافقة');
  });
}
trip=newTrip;
async function calendar(){
  const list=(await all(col('events'))).filter(e=>e.date>=today()).sort((a,b)=>a.date.localeCompare(b.date));
  clear();back(home);add('h3','📆 الكالندر');
  const boss=me.admin||isPriest();
  if(boss){const n=field('اسم الاجتماع'),d=field('أول تاريخ','','date'),t=field('الساعة','','time'),p=field('المكان'),end=field('كرره كل أسبوع لحد (اختياري)','','date');
    btn('إضافة',async()=>{if(!n.value||!d.value)return say('اكتب الاسم والتاريخ');
      for(let x=new Date(d.value),i=0;i<53;i++,x.setDate(x.getDate()+7)){const day=x.toISOString().slice(0,10);if(i&&(!end.value||day>end.value))break;await col('events').add({title:n.value,date:day,time:t.value,place:p.value,off:false})}
      await calendar()})}
  list.slice(0,30).forEach(e=>{const c=add('div',`${e.date} ${e.time}\n${e.title} — ${e.place}${e.off?'\n❌ ملغي / مؤجل':''}`,view,'card');
    if(boss){btn(e.off?'رجّعه':'إلغاء / تأجيل',async()=>{await db.doc('events/'+e.id).update({off:!e.off});await calendar()},c,'alt');danger('حذف',async()=>{await db.doc('events/'+e.id).delete();await calendar()},c)}});
}
const sheet6=sheet;
sheet=async k=>{
  await sheet6(k);const s=view.querySelector('.sheet');
  [...s.querySelectorAll('button')].find(b=>b.textContent==='سجّل افتقاد النهارده')?.remove();
  const r=(await all(mine('records'))).filter(x=>x.uid===k.id&&!x.lesson.startsWith('v_'));
  add('div',`حضر ${r.filter(x=>x.here).length} من ${r.length}`,s,'card');
  ['📞 تم التواصل هاتفياً','💬 تم التواصل واتساب','📵 لم يرد','🏠 يحتاج زيارة'].forEach(t=>btn(t,async()=>{
    const old=await getDoc('followups/'+k.id)||{},note=s.querySelector('textarea').value;
    await db.doc('followups/'+k.id).set({visits:t.includes('تم')?[...new Set([...(old.visits||[]),today()])]:old.visits||[],notes:note,log:[...(old.log||[]),today()+' '+t]});
    s.remove();say('اتسجل ✅')},s,'alt'));
};
async function contact(cid){
  const l=await all(col('dir').where('role','==','servant').where('classId','==',cid));
  clear();back(home);add('h3','☎️ خدام الفصل');
  if(!l.length)add('div','لسه مفيش بيانات',view,'card');
  l.forEach(u=>links(u,add('div',u.name,view,'card')));
}
const FAQ=[['إزاي أجاوب على أسئلة الدرس؟','افتح مربع الأسئلة، اكتب إجابتك ودوس إرسال.'],['إزاي أشوف حضوري؟','من مربع حضوري أو حضور الجمعة.'],['إزاي أشترك في رحلة؟','افتح الرحلات ودوس طلب اشتراك. التأكيد بعد الدفع وموافقة الخادم.'],['نسيت كلمة السر','كلّم مسؤول الأبليكشن.']];
const bot=add('img','',document.body);bot.src='icon.png';bot.alt='المساعد';bot.style.cssText='position:fixed;bottom:14px;left:14px;width:56px;height:56px;border-radius:50%;border:3px solid #b8860b;z-index:4';
bot.onclick=()=>{const s=add('div','',document.body,'sheet');add('div','أهلاً، أنا مساعد تطبيق الخدمة، إزاي أقدر أساعدك؟',s,'card');const a=add('div','',s,'card');FAQ.forEach(([q,r])=>btn(q,()=>a.textContent=r,s,'alt'));btn('إغلاق',()=>s.remove(),s)};
let unlocked=false;
function lock(){
  const pin=localStorage.getItem('pin'+uid);if(!pin||unlocked)return;
  const o=add('div','',document.body,'sheet');o.style.cssText='top:0;max-height:none;z-index:8';
  const i=field('🔒 الرمز السري','','password',o);i.inputMode='numeric';
  btn('فتح',()=>{if(i.value===pin){unlocked=true;o.remove()}else i.value=''},o);btn('خروج من الحساب',async()=>{o.remove();await auth.signOut()},o,'alt');
}
const profile6=profile;
profile=async()=>{await profile6();const p=field('رمز سري للأبليكشن على الجهاز ده (سيبه فاضي لإلغائه)',localStorage.getItem('pin'+uid),'password');btn('حفظ الرمز',()=>{p.value?localStorage.setItem('pin'+uid,p.value):localStorage.removeItem('pin'+uid);unlocked=true;say('اتحفظ ✅')},view,'alt')};
const drop=t=>[...view.querySelectorAll('.tiles button')].filter(b=>b.textContent.includes(t)).forEach(b=>b.remove());
order.splice(12,0,'الرحلات','الكالندر','تواصل');
const dash6=dash;
dash=async()=>{await dash6();drop('رحلة');drop('موافقات الرحلات');extra('🚌','الرحلات والأنشطة',()=>trips2());extra('📆','الكالندر',calendar);arrange();lock();
  if(me.admin){const u=(await all(col('users'))).filter(u=>u.approved&&u.role==='servant');await Promise.all(u.map(u=>db.doc('dir/'+u.id).set({name:u.name,role:'servant',classId:u.classId||'',phone:u.phone||''}))).catch(()=>{})}};
const kidDash6=kidDash;
kidDash=async()=>{await kidDash6();extra('🚌','الرحلات والأنشطة',()=>trips2());extra('📆','الكالندر',calendar);extra('☎️','تواصل مع خادمي',()=>contact(me.classId));arrange();lock()};
const priestDash6=priestDash;
priestDash=async()=>{await priestDash6();extra('📆','الكالندر',calendar);arrange();lock()};
const parentDash6=parentDash;
parentDash=async()=>{await parentDash6();
  for(const id of (await getDoc('links/'+uid))?.ids||[]){const u=await getDoc('users/'+id);if(!u)continue;const c=add('div',u.name,view,'card');btn('🚌 رحلات الفصل',()=>trips2({...u,id}),c);btn('☎️ تواصل مع الخادم',()=>contact(u.classId),c,'alt')}};
setTimeout(()=>{if(me&&uid)home()},5500);
