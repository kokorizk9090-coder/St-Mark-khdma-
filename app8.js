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
