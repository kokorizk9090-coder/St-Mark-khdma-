// الباقي: الإشعارات، رسائل لأشخاص، رقم ولي الأمر، الغياب بعذر، متابعة أبونا، المسودة، ربط الكالندر
const real=r=>!r.lesson.startsWith('v_')&&!r.excused;
data=async()=>{
  const [users,lessons,records]=await Promise.all([all(mine('users')),all(mine('lessons')),all(mine('records'))]);
  const date=Object.fromEntries(lessons.map(l=>[l.id,l.date]));
  return users.filter(u=>u.role==='kid'&&u.approved).sort((a,b)=>a.name.localeCompare(b.name,'ar')).map(u=>{
    const r=records.filter(r=>r.uid===u.id&&date[r.lesson]&&real(r)).sort((a,b)=>date[b.lesson].localeCompare(date[a.lesson]));
    let miss=0;while(miss<r.length&&!r[miss].here)miss++;
    return {...u,miss,last:r[0],pct:r.length?Math.round(100*r.filter(x=>x.here).length/r.length):null,log:r.slice(0,6).map(x=>(x.here?'✅ ':'❌ ')+date[x.lesson])};
  });
};
const sheet7=sheet;
sheet=async k=>{
  await sheet7(k);const s=view.querySelector('.sheet');
  if(k.parentPhone){const c=add('div','رقم ولي الأمر: '+k.parentPhone,s,'card');links({phone:k.parentPhone},c)}
  if(k.last&&!k.last.here)btn('🟦 آخر غياب كان بعذر',async()=>{await db.doc('records/'+k.last.id).update({excused:true});s.remove();say('مش هيتحسب في النسبة ✅')},s,'alt');
};
const profile7=profile;
profile=async()=>{await profile7();if(me.role!=='kid'||me.admin)return;
  const p=field('رقم ولي الأمر',me.parentPhone,'tel');btn('حفظ رقم ولي الأمر',async()=>{if(p.value&&!/^01\d{9}$/.test(p.value))return say('الرقم لازم 11 رقم');await db.doc('users/'+uid).update({parentPhone:p.value});me.parentPhone=p.value;say('اتحفظ ✅')},view,'alt')};
async function direct(){
  const kids=await data();clear();back(home);add('h3','✉️ رسالة لأشخاص محددين');
  const text=field('الرسالة','','area'),boxes=[];
  btn('علّم الغايبين بس',()=>boxes.forEach(([k,b])=>b.checked=k.miss>0),view,'alt');
  kids.forEach(k=>{const b=field(k.name,'','checkbox',add('div','',view,'card'));boxes.push([k,b])});
  btn('إرسال',async()=>{const to=boxes.filter(x=>x[1].checked);if(!text.value.trim()||!to.length)return say('اكتب الرسالة واختار الأسماء');
    await Promise.all(to.map(([k])=>col('msgs').add({uid:k.id,classId:k.classId,text:text.value.trim(),at:Date.now()})));await home();say('اتبعتت ✅')});
}
const newsPage7=newsPage;
newsPage=async cid=>{
  const seen=+(localStorage.getItem('seen'+uid)||0);
  await newsPage7(cid);
  const cards=[...view.querySelectorAll('.card')];
  const own=me.role==='kid'&&!me.admin?await all(col('msgs').where('uid','==',uid)):[];
  own.sort((a,b)=>b.at-a.at).forEach(m=>{const c=add('div','✉️ رسالة ليك\n'+m.text,view,'card');c.dataset.new=m.at>seen?1:'';cards.push(c)});
  const f=select('فلتر',[['','الكل'],['new','غير مقروء'],['رسالة','الرسائل'],['نشاط','الأنشطة']]);
  (cards[0]||view.lastChild).before(f.parentElement);
  f.onchange=()=>cards.forEach(c=>c.hidden=f.value==='new'?!(c.dataset.new||c.textContent.includes('جديد')):!!f.value&&!c.textContent.includes(f.value));
  btn('✔️ تعليم الكل كمقروء',()=>{localStorage.setItem('seen'+uid,Date.now());cards.forEach(c=>c.dataset.new='');say('تمام ✅')},view,'alt');
};
const report7=servantReport;
servantReport=async()=>{
  await report7();
  const recs=await all(col('records')),preps=await all(col('preps'));const week=Date.now()-7*864e5;
  add('h3','🏫 الفصول');
  Object.entries(classes).forEach(([id,n])=>{const d=recs.filter(r=>r.classId===id&&r.lesson.startsWith('m_')).map(r=>r.lesson.slice(-10)).sort().pop();
    add('div',`${n}\nآخر تسجيل حضور: ${d||'لسه'}\nتحضير الأسبوع: ${preps.some(p=>p.classId===id&&p.at>week)?'✅ اتبعت':'❌ لم يُرسل'}`,view,'card')});
};
async function follow(){
  const kids=await data(),names=Object.fromEntries((await all(col('users'))).map(u=>[u.id,u.name]));
  const give=Object.fromEntries((await all(col('assign'))).map(a=>[a.id,names[a.servant]]));
  const since=new Date(Date.now()-14*864e5).toLocaleDateString('en-CA');
  const list=await Promise.all(kids.map(async k=>({...k,done:((await getDoc('followups/'+k.id))?.visits||[]).some(d=>d>=since)})));
  clear();back(home);add('h3','📞 متابعة الافتقاد');
  const f=select('فلتر',[['all','الكل'],['need','محتاج افتقاد'],['done','تم التواصل'],['late','متأخر']]),box=add('div');
  const draw=()=>{box.replaceChildren();list.filter(k=>f.value==='all'||f.value==='done'&&k.done||f.value==='need'&&k.miss>1&&!k.done||f.value==='late'&&k.miss>2&&!k.done).forEach(k=>add('div',`${k.name} — ${className(k.classId)}\nالحضور: ${pct(k)}\nالخادم: ${give[k.id]||'مش متوزع'}\n${k.done?'✅ تم التواصل':k.miss>1?'⚠️ محتاج افتقاد':''}`,box,'card'))};
  f.onchange=draw;draw();
}
const bank7=bank;
bank=async()=>{
  await bank7();
  if(me.role!=='servant'||me.admin)return;
  const list=(await all(col('preps').where('status','==','approved'))).sort(newest);
  const pick=select('استخدم درس كمسودة لفصلي',[['','اختار الدرس'],...list.map(p=>[p.id,`${p.title} (${p.name})`])]);
  btn('افتح المسودة',async()=>{const p=list.find(x=>x.id===pick.value);if(!p)return;await prepare();
    view.querySelector('input:not([type=file])').value=p.title;view.querySelector('textarea').value=`${p.text}\n(المصدر: تحضير ${p.name})`});
};
const calendar7=calendar;
calendar=async()=>{
  await calendar7();if(!staffNow())return;
  const taken=new Set((await all(mine('records'))).filter(r=>r.lesson.startsWith('m_')).map(r=>r.lesson.slice(-10)));
  [...view.querySelectorAll('.card')].forEach(c=>{const day=c.textContent.slice(0,10);add('div',taken.has(day)?'✅ تم تسجيل الحضور':'🗓️ مجدول',c);
    btn('سجّل حضور اليوم ده',async()=>{await attend();const d=view.querySelector('input[type=date]');d.value=day;d.dispatchEvent(new Event('change'))},c,'alt')});
};
const dash7=dash;
dash=async()=>{await dash7();extra('✉️','رسالة لأشخاص',direct);if(me.admin)extra('🔎','فلاتر الافتقاد',follow);arrange()};
const priestDash7=priestDash;
priestDash=async()=>{await priestDash7();const b=[...view.querySelectorAll('.tiles button')].find(b=>b.textContent.includes('متابعة الافتقاد'));if(b)b.onclick=asBoss(follow)};
setTimeout(()=>{if(me&&uid)home()},6500);
// إضافة 11: كل أب كاهن بمواعيده ومكانه، والمخدوم يختار
const when=s=>s.at.replace('T',' ')+(s.place?'\n📍 '+s.place:'')+(s.priest?'\n⛪ '+s.priest:'');
const byAt=(a,b)=>a.at.localeCompare(b.at);
confessAdmin=async()=>{
  const slots=(await all(col('slots'))).sort(byAt),books=await all(col('bookings'));
  clear();back(home);add('h3','🕯️ مواعيد الاعتراف');
  const who=field('اسم الأب الكاهن',isPriest()?me.name:''),at=field('اليوم والساعة','','datetime-local'),place=field('المكان');
  btn('إضافة ميعاد فاضي',async()=>{if(!who.value.trim()||!at.value)return say('اكتب اسم أبونا والميعاد');await col('slots').add({priest:who.value.trim(),at:at.value,place:place.value.trim()});await confessAdmin()});
  slots.filter(s=>!isPriest()||me.admin||s.priest===me.name).forEach(s=>{
    const b=books.find(b=>b.id===s.id),c=add('div',when(s)+'\n'+(b?'👤 '+b.name:'🟢 فاضي'),view,'card');
    if(b)danger('إلغاء الحجز',async()=>{await db.doc('bookings/'+s.id).delete();await confessAdmin()},c);
    danger('حذف الميعاد',async()=>{if(b)await db.doc('bookings/'+s.id).delete();await db.doc('slots/'+s.id).delete();await confessAdmin()},c);
  });
};
book=async()=>{
  const slots=(await all(col('slots'))).filter(s=>s.at.slice(0,10)>=today()).sort(byAt);
  const own=await all(col('bookings').where('uid','==',uid));
  clear();back(home);add('h3','🕯️ حجز اعتراف');
  const pick=select('اختار أبونا',[['','كل الآباء'],...[...new Set(slots.map(s=>s.priest).filter(Boolean))].map(n=>[n,n])]),box=add('div');
  const draw=()=>{
    box.replaceChildren();
    const list=slots.filter(s=>!pick.value||s.priest===pick.value);
    if(!list.length)add('div','لسه مفيش مواعيد',box,'card');
    list.forEach(s=>{const c=add('div',when(s),box,'card');
      if(own.some(b=>b.id===s.id))danger('إلغاء حجزي',async()=>{await db.doc('bookings/'+s.id).delete();await book()},c);
      else btn('احجز',async()=>{try{await db.doc('bookings/'+s.id).set({uid,name:me.name})}catch(e){return say('الميعاد ده محجوز')}await book();say('اتحجز ✅')},c);
    });
  };
  pick.onchange=draw;draw();
};
for(let i=setTimeout(()=>{});i;i--)clearTimeout(i);
if(me&&uid)home();
setTimeout(()=>document.getElementById('splash').style.display='none',1500);
