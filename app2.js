add('style',`.hero{background:linear-gradient(135deg,#7a1f1f,#3d0f17);color:#fff;border:2px solid #d4a53a;border-radius:24px;padding:16px;white-space:pre-line;box-shadow:0 8px 20px #0003;font-size:18px}
.stats{display:flex;gap:10px;margin:10px 0}.stats div{flex:1;text-align:center;background:#fffaf0;border:1px solid #d4a53a;border-radius:18px;padding:8px;white-space:pre-line}.stats div::first-line{font-size:28px;font-weight:bold;color:#7a1f1f}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}
.tiles button{margin:0;min-height:140px;border-radius:24px;white-space:pre-line;font-weight:bold;color:#fff;border:2px solid #e8c56a;animation:up .4s}
.tiles button::first-line{font-size:46px}.tiles button:first-child:nth-last-child(odd){grid-column:1/-1}
@keyframes up{from{opacity:0;transform:translateY(14px)}}
.sheet{position:fixed;inset:auto 0 0 0;max-height:80vh;overflow:auto;background:#fff8e8;border-radius:24px 24px 0 0;padding:16px;box-shadow:0 0 0 100vh #0008;z-index:5}
.pct{float:left;background:#d4a53a;color:#3a1d12;border-radius:20px;padding:0 10px;font-weight:bold}`,document.head);
const colors=['#8e2430,#4a0f18','#1f4e79,#0f2844','#2f6b45,#143a24','#8a6116,#4d3305','#5b3a80,#2e1b47','#0f6b6b,#063636'];
const tiles=list=>{const g=add('div','',view,'tiles');list.forEach(([i,t,f],k)=>btn(i+'\n'+t,f,g).style.background=`linear-gradient(145deg,${colors[k%6]})`)};
const stats=list=>{const s=add('div','',view,'stats');list.forEach(([n,t])=>add('div',n+'\n'+t,s))};
const out=()=>btn('خروج',()=>auth.signOut(),view,'alt');

async function data(){
  const [users,lessons,records]=await Promise.all([all(mine('users')),all(mine('lessons')),all(mine('records'))]);
  const date=Object.fromEntries(lessons.map(l=>[l.id,l.date]));
  return users.filter(u=>u.role==='kid'&&u.approved).sort((a,b)=>a.name.localeCompare(b.name,'ar')).map(u=>{
    const r=records.filter(r=>r.uid===u.id&&date[r.lesson]).sort((a,b)=>date[b.lesson].localeCompare(date[a.lesson]));
    let miss=0;while(miss<r.length&&!r[miss].here)miss++;
    return {...u,miss,last:r[0],pct:r.length?Math.round(100*r.filter(x=>x.here).length/r.length):null,log:r.slice(0,6).map(x=>(x.here?'✅ ':'❌ ')+date[x.lesson])};
  });
}
const pct=k=>k.pct===null?'—':k.pct+'%';
const wa=p=>'https://wa.me/2'+p;
function links(k,box){
  if(!k.phone)return;
  const row=add('div','',box,'stats');
  [['📞 اتصال','tel:'+k.phone],['💬 واتساب',wa(k.phone)]].forEach(([t,h])=>{const a=add('a',t,add('div','',row));a.href=h;a.target='_blank'});
}
async function dash(){
  const kids=await data();
  const avg=kids.filter(k=>k.pct!==null);
  clear();
  add('div',`✝ أهلاً ${me.name}\n${me.admin?'👑 المسؤول':'فصل '+className(me.classId)}`,view,'hero');
  stats([[kids.length,'مخدوم'],[avg.length?Math.round(avg.reduce((s,k)=>s+k.pct,0)/avg.length)+'%':'—','متوسط الحضور'],[kids.filter(k=>k.miss>1).length,'محتاج افتقاد']]);
  tiles([['✅','تسجيل الحضور',attend],['👥','فصلي والمخدومين',roster],['📞','الافتقاد',()=>visits(false)],['📖','الدروس',lessons],['📝','درس جديد',()=>lessonForm()],['✨','آية الأسبوع',verseForm],['🙏','طلبات الصلاة',prayers],...(me.admin?[['🏫','الفصول',classList],['🔔','الطلبات والأعضاء',people]]:[]),['👤','حسابي',profile]]);
  out();
}
async function roster(){
  const kids=await data();
  clear();back(home);
  const q=field('🔍 بحث بالاسم'),f=select('فلترة',[['all','الكل'],['here','حاضر آخر مرة'],['gone','غائب آخر مرة'],['need','يحتاج افتقاد']]);
  const box=add('div');
  const draw=()=>{
    box.replaceChildren();
    kids.filter(k=>k.name.includes(q.value.trim())&&(f.value==='all'||f.value==='here'&&k.last?.here||f.value==='gone'&&k.last&&!k.last.here||f.value==='need'&&k.miss>1)).forEach(k=>{
      const c=add('div','',box,'card');add('span',pct(k),c,'pct');add('b',k.name,c);
      links(k,c);btn('عرض الملف',()=>sheet(k),c,'alt');
    });
    if(!box.children.length)add('div','مفيش مخدومين هنا',box,'card');
  };
  q.oninput=f.onchange=draw;draw();
}
async function sheet(k){
  const old=(await db.doc('followups/'+k.id).get()).data()||{};
  const s=add('div','',view,'sheet');
  add('h3',k.name,s);
  add('div',[k.phone,k.address,k.birth&&'🎂 '+k.birth,'نسبة الحضور: '+pct(k),...k.log,'الافتقادات: '+((old.visits||[]).join('، ')||'لسه')].filter(Boolean).join('\n'),s,'card');
  const note=field('ملاحظة افتقاد (للخدام بس)',old.notes,'area',s);
  btn('سجّل افتقاد النهارده',async()=>{
    await db.doc('followups/'+k.id).set({visits:[...new Set([...(old.visits||[]),today()])],notes:note.value});
    s.remove();say('اتسجل الافتقاد ✅');
  },s);
  btn('إغلاق',()=>s.remove(),s,'alt');
}
async function attend(){
  await loadClasses();clear();back(home);
  const cls=select('الفصل',Object.entries(classes).filter(([id])=>me.admin||id===me.classId));
  const date=field('تاريخ الاجتماع',today(),'date');
  const kids=await data(),box=add('div');let marks=[];
  const draw=async()=>{
    const id=`m_${cls.value}_${date.value}`;
    const old=(await all(mine('records').where('lesson','==',id)));
    box.replaceChildren();
    marks=kids.filter(k=>k.classId===cls.value).map(k=>{
      const o=old.find(r=>r.uid===k.id),c=add('div','',box,'card');add('span',pct(k),c,'pct');
      const here=field(k.name+' — حاضر','','checkbox',c);here.checked=!!o?.here;
      return {k,here,note:field('سبب الغياب أو ملاحظة',o?.note,'text',c)};
    });
  };
  cls.onchange=date.onchange=draw;await draw();
  btn('💾 حفظ الحضور',async()=>{
    if(!marks.length||!date.value)return say('مفيش مخدومين في الفصل');
    const classId=cls.value,id=`m_${classId}_${date.value}`,batch=db.batch();
    batch.set(db.doc('lessons/'+id),{classId,date:date.value,title:'اجتماع',questions:[]});
    marks.forEach(m=>batch.set(db.doc(`records/${id}_${m.k.id}`),{uid:m.k.id,lesson:id,classId,here:m.here.checked,note:m.note.value,answers:[]}));
    await batch.commit();await home();say('الحضور اتحفظ ✅');
  });
}
async function visits(done){
  const kids=await data();
  const list=await Promise.all(kids.map(async k=>({...k,f:(await db.doc('followups/'+k.id).get()).data()||{}})));
  clear();back(home);
  const t=add('div','',view,'stats');
  [['محتاج افتقاد',false],['تم الافتقاد',true]].forEach(([n,v])=>btn(n,()=>visits(v),add('div','',t),v===done?'':'alt'));
  const month=new Date(Date.now()-14*864e5).toLocaleDateString('en-CA');
  const shown=list.filter(k=>{const recent=(k.f.visits||[]).some(d=>d>=month);return done?recent:k.miss>1&&!recent});
  shown.forEach(k=>{const c=add('div','',view,'card');add('span',pct(k),c,'pct');add('b',k.name,c);links(k,c);btn('تسجيل / عرض',()=>sheet(k),c,'alt')});
  if(!shown.length)add('div',done?'لسه مفيش افتقاد في آخر أسبوعين':'مفيش حد محتاج افتقاد 🎉',view,'card');
}
async function kidDash(){
  const r=await ofUser('records',uid);
  clear();
  add('div',`✝ أهلاً يا ${me.name}\nفصل ${className(me.classId)}`+(verses[me.classId]?`\n\n✨ ${verses[me.classId]}`:''),view,'hero');
  stats([[r.length?Math.round(100*r.filter(x=>x.here).length/r.length)+'%':'—','نسبة حضوري'],[r.filter(x=>x.here).length,'مرة حضرت']]);
  const go=n=>async()=>{tab=n;await home()};
  tiles([['📊','حضوري',async()=>{clear();back(home);await history(uid)}],['📖','الدروس',go('الدروس')],['❓','الأسئلة',go('الأسئلة')],['👤','حسابي وطلبات الصلاة',go('حسابي')]]);
}
const before=home;
home=async()=>{
  await before();
  if(!me||(!me.admin&&(!me.approved||!classes[me.classId])))return;
  if(me.admin||me.role==='servant')await dash();
  else if(me.role==='kid'&&!tab)await kidDash();
};
if(me&&uid)home();
