/* DEMO MODE: بيانات تجريبية في المتصفح فقط — مفيش سيرفر ولا داتابيز. التعديلات بتعيش في الذاكرة لحد ما الصفحة تتحدث. */
(function(){
var POSSHIFT=null,POSHIST=[];var of=window.fetch;var SEC=['detergents','cosmetics','perfumes'];var seq=1;var ACCMODE=(function(){try{return localStorage.getItem('bravo_demo_accounting_mode')==='simple'?'simple':'full'}catch(e){return 'full'}})();var ACCBAL={ar:8450,ap:6120};
function uid(){return '00000000-0000-4000-8000-'+('000000000000'+(seq++)).slice(-12)}
function J(o,s){return new Response(JSON.stringify(o),{status:s||200,headers:{'Content-Type':'application/json'}})}
function iso(d){return new Date(Date.now()-d*864e5).toISOString()}
var NAMES_C=['شركة النور للتجارة','مصنع الأمل','سوبر ماركت السلام','صيدلية الشفاء','محلات الفجر','مؤسسة البركة','مغسلة الياسمين','أحمد محمد علي','منى حسن','مطعم الواحة','فندق النيل','شركة دلتا'];
var NAMES_S=['الشركة المصرية للكيماويات','مصنع العبوات الحديثة','المتحدة للخامات','النصر للتوريدات','العربية للعطور الخام','دلتا بلاستيك','مؤسسة الصفا','الأهرام للتغليف'];
var NAMES_M=['صودا كاوية','سلفونيك','SLES 70%','بيتايين','ملح صناعي','جلسرين','عطر ليمون','عطر لافندر','ملون أزرق','ملون أخضر','مثبت','مادة حافظة','كحول إيثيلي','زيت جوز الهند','حمض ستريك','ماء مقطر','مكثف','معطر خام','كلور مركز','مضاد رغوة'];
var NAMES_P=['منظف أرضيات 1 لتر','صابون سائل 500 مل','سائل أطباق ليمون','مطهر لافندر 2 لتر','منعم أقمشة','مزيل دهون','كلور 4 لتر','شامبو سيارات','سائل غسيل أوتوماتيك','معطر جو','جل استحمام','كريم أيدي','عطر رجالي 100 مل','عطر نسائي 50 مل','ملمع زجاج'];
var PN={perfumes:['عطر عود ملكي 100مل','عطر مسك أبيض 50مل','عطر عنبر شرقي 100مل','بخاخ جسم فانيلا','عطر ورد طائفي 50مل','دهن عود 12مل','معطر شعر مسك','عطر رجالي سبورت 100مل'],cosmetics:['كريم مرطب للوجه 50مل','سيروم فيتامين سي 30مل','غسول وجه لطيف 200مل','واقي شمس SPF50','ماسك طين للبشرة','أحمر شفاه مات','ماسكارا مكثفة','كريم يد بالشيا']};var MN={perfumes:['زيت عود خام','مسك أبيض خام','عنبر طبيعي','كحول عطري','مثبت عطر','ماء ورد','زيت صندل','فانيليا'],cosmetics:['زبدة الشيا','زيت جوز الهند','جليسرين نباتي','فيتامين سي','حمض الهيالورونيك','زيت اللوز','شمع النحل','مستخلص الصبار']};
var D={units:[],categories:[],warehouses:[],customers:[],suppliers:[],'raw-materials':[],products:[],invoices:[],expenses:[],currencies:[]};
[['كيلوجرام','kg','weight',1],['جرام','g','weight',0.001],['لتر','L','volume',1],['مللتر','ml','volume',0.001],['قطعة','pcs','count',1]].forEach(function(u,i){D.units.push({id:uid(),name:{ar:u[0]},symbol:u[1],type:u[2],baseUnit:null,conversionFactor:String(u[3]),isBase:u[3]===1,createdAt:iso(100)})});
SEC.forEach(function(s){['خامات أساسية','عبوات','منتجات نهائية','مصروفات تشغيل'].forEach(function(n,i){D.categories.push({id:uid(),parentId:null,name:{ar:n},description:{},type:['raw_material','packaging','product','expense'][i],section:s,icon:'📦',color:'#6d28d9',sortOrder:i,isActive:true,createdAt:iso(90)})});
 D.warehouses.push({id:uid(),code:'WH-'+s.slice(0,3),name:{ar:'المخزن الرئيسي'},type:'main',section:s,address:'القاهرة',manager:'مدير المخزن',phone:'01000000000',notes:'',isDefault:true,isActive:true,createdAt:iso(80)});
 NAMES_C.forEach(function(n,i){D.customers.push({id:uid(),section:s,code:'C-'+(i+1),name:{ar:n},phone:'010'+(10000000+i*1234567),email:'c'+i+'@demo.test',address:'القاهرة - مدينة نصر',creditLimit:String(5000+i*1000),balance:String(i*350),totalPurchases:String(i*4200),totalPayments:String(i*3800),notes:'',emoji:'🏢',images:[],isActive:true,createdAt:iso(60-i),updatedAt:iso(5)})});
 NAMES_S.forEach(function(n,i){D.suppliers.push({id:uid(),section:s,code:'S-'+(i+1),name:{ar:n},contactPerson:'مسؤول '+(i+1),phone:'011'+(10000000+i*7654321),email:'s'+i+'@demo.test',address:'العاشر من رمضان',notes:'',emoji:'🏭',images:[],supplierType:'raw',balance:String(i*900),isActive:true,createdAt:iso(70-i),updatedAt:iso(5),materialsCount:3,materialsValue:12000,matsCount:3})});
 var su=D.suppliers.filter(function(x){return x.section===s}),un=D.units[0].id,ca=D.categories.filter(function(x){return x.section===s});
 (MN[s]||NAMES_M).forEach(function(n,i){D.raw_ok=1;D['raw-materials'].push({id:uid(),section:s,code:'RM-'+(i+1),name:{ar:n},scientificName:'',inciName:'',categoryId:ca[0].id,supplierId:su[i%su.length].id,unitId:un,function:{},description:{},usages:[],currentPrice:String(20+i*3.5),avgCost:String(20+i*3.2),currentQuantity:String(100+i*40),reservedQuantity:'0',minStock:'50',maxStock:'1000',density:'1',barcode:'',storageConditions:'',safetyInstructions:'',warnings:'',emoji:'🧪',images:[],documents:[],substitutes:[],isActive:true,sortOrder:i,createdAt:iso(50-i),updatedAt:iso(3),categoryName:{ar:'خامات أساسية'},supplierName:{ar:su[i%su.length].name.ar},unitSymbol:'kg'})});
 (PN[s]||NAMES_P).forEach(function(n,i){D.products.push({id:uid(),section:s,code:'P-'+(i+1),sku:'SKU'+(100+i),name:{ar:n},categoryId:ca[2].id,productType:'manufactured',barcode:'62'+(1000000000+i),unitId:D.units[4].id,purchasePrice:String(15+i*2),productionCost:String(18+i*2),wholesalePrice:String(28+i*3),retailPrice:String(35+i*3),currentQuantity:String(i%4===0?3:40+i*6),reservedQuantity:'0',minStock:'10',emoji:'🧴',images:[],isActive:true,createdAt:iso(40-i),categoryName:{ar:'منتجات نهائية'}})});
 var cu=D.customers.filter(function(x){return x.section===s});
 for(var k=0;k<14;k++){var t=800+k*215.5,st=['paid','partially_paid','confirmed','draft'][k%4];D.invoices.push({id:uid(),invoiceNumber:'INV-'+s.slice(0,1).toUpperCase()+(1001+k),section:s,customerId:cu[k%cu.length].id,invoiceDate:iso(k*2),dueDate:iso(k*2-14),subtotal:String(t),discountAmount:'0',taxAmount:String(t*0.14),total:String(t*1.14),paidAmount:String(st==='paid'?t*1.14:st==='partially_paid'?t*0.5:0),remainingAmount:String(st==='paid'?0:st==='partially_paid'?t*0.64:t*1.14),costTotal:String(t*0.6),profit:String(t*0.4),returnAmount:'0',paymentMethod:['cash','bank_transfer','credit'][k%3],status:st,createdAt:iso(k*2),customerName:cu[k%cu.length].name})}
 for(var e=0;e<10;e++){D.expenses.push({id:uid(),section:s,categoryId:ca[3].id,amount:String(150+e*95),expenseDate:iso(e*3),description:['كهرباء','إيجار','نقل','صيانة','رواتب'][e%5],referenceNumber:'EX-'+(e+1),paymentMethod:'cash',attachments:[],createdAt:iso(e*3),categoryName:{ar:'مصروفات تشغيل'}})}
});
[['EGP','جنيه مصري','ج.م',1],['USD','دولار أمريكي','$',50],['SAR','ريال سعودي','ر.س',13.3],['EUR','يورو','€',54]].forEach(function(c,i){D.currencies.push({id:uid(),code:c[0],name:c[1],symbol:c[2],rate:String(c[3]),isBase:i===0,isActive:true,sortOrder:i})});
function page(arr,q){var lim=Number(q.get('limit')||50),pg=Number(q.get('page')||1);var sec=q.get('section');var rows=arr.filter(function(r){return !sec||!r.section||r.section===sec});var s=(q.get('search')||'').trim();if(s)rows=rows.filter(function(r){return JSON.stringify(r).indexOf(s)>-1});var tot=rows.length;return {success:true,data:rows.slice((pg-1)*lim,pg*lim),pagination:{page:pg,limit:lim,total:tot,totalPages:Math.max(1,Math.ceil(tot/lim))}}}
['detergents','perfumes','cosmetics'].forEach(function(s2){D.warehouses.push({id:uid(),code:'WH-2'+s2.slice(0,2),name:{ar:'مخزن التعبئة والتغليف'},type:'branch',section:s2,address:'الجيزة',manager:'أحمد',phone:'01000000001',notes:'',isDefault:false,isActive:true,createdAt:iso(60)})});
(function(){var b=D.invoices.filter(function(r){return r.status==='partially_paid'})[0];if(b){var c=JSON.parse(JSON.stringify(b));c.id='demo-partial';c.items=c.items||[];D.invoices.push(c)}})();
/* DEMO-PRODUCTION: دفعات تصنيع تجريبية لكل قسم */
D['production-batches']=[];
SEC.forEach(function(sp){
  var pr=D.products.filter(function(x){return x.section===sp});
  var st=['planned','in_progress','completed','completed','planned','cancelled'];
  for(var i=0;i<6;i++){
    var q=100+i*50, cost=1200+i*400;
    D['production-batches'].push({id:uid(),batchNumber:'PB-'+sp.slice(0,1).toUpperCase()+(101+i),section:sp,
      productName:(pr[i%pr.length]&&pr[i%pr.length].name)||{ar:'منتج'},formulaVersion:'v1',
      plannedQuantity:String(q),actualQuantity:i>1?String(q-5):null,unit:'كجم',wastage:i>1?'2':'0',
      status:st[i],plannedStartDate:iso(20-i*3),actualStartDate:i>0?iso(19-i*3):null,actualEndDate:i>1?iso(18-i*3):null,
      totalCost:String(cost),costPerUnit:String(Math.round(cost/q)),assignedTo:'أحمد',createdAt:iso(20-i*3)});
  }
});
/* DEMO-DERIVED: قوايم مشتقة محتاجة في صفحات التفاصيل */
D.invoices.forEach(function(i){ i.items = i.items || []; i.payments = i.payments || []; });
D.customers.forEach(function(c){
  c.invoices = D.invoices.filter(function(i){return i.customerId===c.id});
  c.payments = [];
});
D['raw-materials'].forEach(function(m){ m.relatedFormulas = m.relatedFormulas || []; });
D.products.forEach(function(pr){ pr.relatedFormulas = pr.relatedFormulas || []; });
window.__DEMO=D;
window.fetch=function(i,o){var u=typeof i==='string'?i:(i&&i.url)||'';var p=u.replace(location.origin,'');
if(p.indexOf('/api/')>-1){var m=((o&&o.method)||'GET').toUpperCase();var url=new URL(p,location.origin);var path=url.pathname.replace(/^.*\/api\//,'').replace(/\/$/,'');var parts=path.split('/');var res=parts[0];
if(path==='auth/csrf')return Promise.resolve(J({success:true,data:{csrfToken:'demo-csrf-token'}}));
if(path.indexOf('auth/can')===0)return Promise.resolve(J({allowed:true,status:200}));
if(path.indexOf('auth/')===0)return Promise.resolve(J({user:{id:1,name:'معاينة',role:'admin'},authenticated:true,allowed:true}));
/* DEMO-POS: وردية الكاشير حيّة داخل الجلسة (فتح/إغلاق/إحصائيات) */
function posStats(){return POSSHIFT?{salesTotal:POSSHIFT.salesTotal,invoicesCount:POSSHIFT.invoicesCount,expectedCash:(Number(POSSHIFT.openingCash)||0)+POSSHIFT.cashSales,creditTotal:POSSHIFT.creditTotal,returnsTotal:0}:null}
if(path.indexOf('pos/shifts')===0){
  if(m==='GET')return Promise.resolve(J({success:true,data:{shift:POSSHIFT,stats:posStats(),history:POSHIST}}));
  var pb={};try{pb=JSON.parse(o.body)}catch(e){}
  if(pb.action==='open'){POSSHIFT={id:'shift-demo-1',section:pb.section||null,openingCash:String(pb.openingCash||0),cashSales:0,creditTotal:0,salesTotal:0,invoicesCount:0,openedAt:new Date().toISOString(),status:'open',notes:pb.notes||''};return Promise.resolve(J({success:true,data:{shift:POSSHIFT,stats:posStats()}}))}
  if(pb.action==='close'){var cc=Number(pb.countedCash||0);var exp=(POSSHIFT?Number(POSSHIFT.openingCash)||0:0)+(POSSHIFT?POSSHIFT.cashSales:0);var cl={id:POSSHIFT?POSSHIFT.id:'shift-demo-1',openingCash:String(POSSHIFT?POSSHIFT.openingCash:0),countedCash:String(cc),expectedCash:String(exp),difference:String(cc-exp),closedAt:new Date().toISOString(),openedAt:POSSHIFT?POSSHIFT.openedAt:new Date().toISOString(),status:'closed'};POSHIST.unshift(cl);POSSHIFT=null;return Promise.resolve(J({success:true,data:{shift:cl,stats:posStats()}}))}
  return Promise.resolve(J({success:true,data:{shift:POSSHIFT,stats:posStats(),history:POSHIST}}))
}
/* DEMO-PROD-ACTION: بدء/إكمال دفعة تصنيع بيغيّر الحالة فعلاً في المعاينة */
if(res==='production-batches'&&parts.length===2&&(m==='PUT'||m==='PATCH')){
  var pba={};try{pba=JSON.parse(o.body)}catch(e){}
  var pix=D['production-batches'].findIndex(function(r){return r.id===parts[1]});
  var prec=pix>-1?D['production-batches'][pix]:null;
  if(prec){
    if(pba.action==='start'){prec.status='in_progress';prec.actualStartDate=iso(0)}
    else if(pba.action==='complete'){prec.status='completed';prec.actualQuantity=prec.plannedQuantity;prec.actualEndDate=iso(0)}
    else Object.assign(prec,pba);
  }
  return Promise.resolve(J({success:true,data:prec||pba,message:pba.action==='start'?'تم بدء التصنيع وحجز المواد':pba.action==='complete'?'تم إكمال الدفعة واستهلاك المواد':'تم الحفظ'}));
}
if(D[res]&&parts.length<=2){
 if(m==='GET'){if(parts.length===2){var f=D[res].filter(function(r){return r.id===parts[1]})[0];return Promise.resolve(f?J({success:true,data:f}):J({success:false,error:'غير موجود'},404))}
  if(res==='units'||res==='categories'||res==='warehouses'||res==='currencies')return Promise.resolve(J({success:true,data:D[res].filter(function(r){var sc=url.searchParams.get('section');return !sc||!r.section||r.section===sc})}));
  return Promise.resolve(J(page(D[res],url.searchParams)))}
 if(m==='POST'){var b={};try{b=JSON.parse(o.body)}catch(e){}b.id=uid();b.createdAt=iso(0);if(res==='invoices'){b.invoiceNumber=b.invoiceNumber||('INV-'+String(b.section||'cosmetics').slice(0,1).toUpperCase()+(2001+D.invoices.length));b.status=b.status||'paid'}D[res].unshift(b);if(res==='invoices'&&POSSHIFT){var tv=Number(b.total||0);POSSHIFT.invoicesCount++;POSSHIFT.salesTotal+=tv;if((b.paymentMethod||'cash')==='cash')POSSHIFT.cashSales+=tv;else POSSHIFT.creditTotal+=tv}return Promise.resolve(J({success:true,data:b}))}
 if(m==='PUT'||m==='PATCH'){var b2={};try{b2=JSON.parse(o.body)}catch(e){}var ix=D[res].findIndex(function(r){return r.id===parts[1]});if(ix>-1)Object.assign(D[res][ix],b2);return Promise.resolve(J({success:true,data:D[res][ix]||b2}))}
 if(m==='DELETE'){D[res]=D[res].filter(function(r){return r.id!==parts[1]});return Promise.resolve(J({success:true}))}
}
if(path==='reports/summary')return Promise.resolve(J({success:true,data:{stats:{totalSales:184500,totalCost:112300,grossProfit:72200,profitMargin:39.1,totalInvoices:42,totalCustomers:12,totalExpenses:9800,totalUnitsSold:1260},salesData:['يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'].map(function(mn,i){return {month:mn,sales:20000+i*6500,cost:12000+i*3800}}),topProducts:NAMES_P.slice(0,5).map(function(n,i){return {name:{ar:n},quantity:300-i*40,revenue:42000-i*6500}}),recentExpenses:D.expenses.slice(0,6).map(function(x){return {id:x.id,amount:x.amount,description:x.description,date:x.expenseDate}})}}));
if(path.indexOf('pos/shifts')===0&&m==='GET')return Promise.resolve(J({success:true,data:{shift:null,stats:null,history:[]}}));
if(path.indexOf('pos/system-customer')===0)return Promise.resolve(J({success:true,data:{id:'cash-1',code:'CASH',name:{ar:'عميل نقدي'},phone:null}}));
if(path.indexOf('pos/held')===0&&m==='GET')return Promise.resolve(J({success:true,data:[]}));
/* DEMO-SETTINGS: وضع المحاسبة (مبسط/محاسبي) بيتخزن ويتفضل بعد refresh */
if(res==='settings'&&(m==='PUT'||m==='POST')){var sb={};try{sb=JSON.parse(o.body)}catch(e){}
  if(sb.key==='accounting_mode'){ACCMODE=(sb.value==='full'?'full':'simple');try{localStorage.setItem('bravo_demo_accounting_mode',ACCMODE)}catch(e){}}
  return Promise.resolve(J({ok:true,success:true,values:{accounting_mode:ACCMODE}}));}
if(m!=='GET'&&!(m==='POST'&&path.indexOf('accounting/journal')===0))return Promise.resolve(J({ok:true,success:true}));
/* DEMO-404: كيانات مفيهاش داتا في المعاينة ترجع غير موجود بدل سجل فاضي */
if(parts.length>=2&&['production','debts','academy'].indexOf(res)>-1)return Promise.resolve(J({success:false,error:'غير موجود'},404));
if(res==='settings'){var k=(new URL(p,location.origin)).searchParams.get('key');var vv={};if(k==='accounting_mode')vv.accounting_mode=ACCMODE;return Promise.resolve(J({ok:true,values:vv}));}
if(path.indexOf('accounting/journal')===0){
  if(m==='POST'){
    var mb={};try{mb=JSON.parse(o.body)}catch(e){}
    var md=(mb.lines||[]).reduce(function(s,l){return s+Number(l.debit||0)},0);
    var mc=(mb.lines||[]).reduce(function(s,l){return s+Number(l.credit||0)},0);
    if(Math.abs(md-mc)>0.005)return Promise.resolve(J({success:false,error:'القيد غير متوازن: مدين '+md.toFixed(2)+' ودائن '+mc.toFixed(2)},400));
    window.__demoManualEntries=window.__demoManualEntries||[];
    var mnum='JE-2026-'+String(5+window.__demoManualEntries.length).padStart(6,'0');
    window.__demoManualEntries.unshift({id:'demo-je-manual-'+mnum,entryNumber:mnum,entryDate:new Date().toISOString(),description:mb.description||'قيد يدوي',sourceType:'manual',status:'posted',totalDebit:md.toFixed(2),totalCredit:mc.toFixed(2),lines:(mb.lines||[]).length});
    return Promise.resolve(J({success:true,data:{entryId:'demo-je-manual-'+mnum,entryNumber:mnum},message:'تم حفظ القيد'}));
  }
  var JID='demo-je-1';
  if(url.searchParams.get('id'))return Promise.resolve(J({success:true,data:{entry:{id:JID,entryNumber:'JE-2026-000001',entryDate:new Date().toISOString(),description:'فاتورة بيع',sourceType:'invoice',status:'posted',totalDebit:'1140.00',totalCredit:'1140.00'},lines:[{id:'l1',lineNo:1,debit:'1140.00',credit:'0.00',description:'فاتورة بيع',accountCode:'1200',accountName:{ar:'العملاء'}},{id:'l2',lineNo:2,debit:'0.00',credit:'1000.00',description:'فاتورة بيع',accountCode:'4100',accountName:{ar:'المبيعات'}},{id:'l3',lineNo:3,debit:'0.00',credit:'140.00',description:'ضريبة',accountCode:'2200',accountName:{ar:'ضريبة مبيعات مستحقة'}},{id:'l4',lineNo:4,debit:'600.00',credit:'0.00',description:'تكلفة',accountCode:'5100',accountName:{ar:'تكلفة البضاعة المباعة'}},{id:'l5',lineNo:5,debit:'0.00',credit:'600.00',description:'مخزون',accountCode:'1310',accountName:{ar:'مخزون منتجات تامة'}}]}}));
  var d=new Date();
  var demoManual=window.__demoManualEntries||[];
  return Promise.resolve(J({success:true,data:[].concat(demoManual,[
    {id:JID,entryNumber:'JE-2026-000001',entryDate:d.toISOString(),description:'فاتورة بيع FRM-9101',sourceType:'invoice',status:'posted',totalDebit:'1140.00',totalCredit:'1140.00',lines:5},
    {id:'demo-je-2',entryNumber:'JE-2026-000002',entryDate:d.toISOString(),description:'دفعة فاتورة FRM-9101',sourceType:'invoice_payment',status:'posted',totalDebit:'400.00',totalCredit:'400.00',lines:2},
    {id:'demo-je-3',entryNumber:'JE-2026-000003',entryDate:d.toISOString(),description:'استلام مشتريات GRN-2044',sourceType:'goods_receipt',status:'posted',totalDebit:'2500.00',totalCredit:'2500.00',lines:2},
    {id:'demo-je-4',entryNumber:'JE-2026-000004',entryDate:d.toISOString(),description:'مصروف كهرباء',sourceType:'expense',status:'posted',totalDebit:'350.00',totalCredit:'350.00',lines:2}
  ])}));
}
if(path.indexOf('accounting/ledger')===0){
  var acc=url.searchParams.get('account')||'ar_customers';
  var nm={ar_customers:'العملاء',ap_suppliers:'الموردون',cash:'الصندوق',bank:'البنك',wallet:'المحافظ الإلكترونية',sales:'المبيعات',cogs:'تكلفة البضاعة المباعة',tax_payable:'ضريبة مبيعات مستحقة'}[acc]||'حساب';
  var cd={ar_customers:'1200',ap_suppliers:'2100',cash:'1110',bank:'1120',wallet:'1130',sales:'4100',cogs:'5100',tax_payable:'2200'}[acc]||'—';
  var nb=(acc==='ap_suppliers'||acc==='sales'||acc==='tax_payable')?'credit':'debit';
  var rows=[{entryDate:new Date().toISOString(),entryNumber:'JE-2026-000001',description:'فاتورة بيع FRM-9101',debit:nb==='debit'?'1140.00':'0.00',credit:nb==='debit'?'0.00':'1140.00',status:'posted'}];
  if(acc==='ar_customers')rows.push({entryDate:new Date().toISOString(),entryNumber:'JE-2026-000002',description:'دفعة فاتورة FRM-9101',debit:'0.00',credit:'400.00',status:'posted'});
  return Promise.resolve(J({success:true,data:{account:{code:cd,name:{ar:nm},normalBalance:nb},opening:{d:'0',c:'0'},rows:rows}}));
}
if(path.indexOf('accounting/trial-balance')===0){
  var tb=[['1110','الصندوق','debit','400.00','350.00'],['1200','العملاء','debit','1140.00','400.00'],['1310','مخزون منتجات تامة','debit','2500.00','600.00'],['2100','الموردون','credit','0.00','2500.00'],['2200','ضريبة مبيعات مستحقة','credit','0.00','140.00'],['4100','المبيعات','credit','0.00','1000.00'],['5100','تكلفة البضاعة المباعة','debit','600.00','0.00'],['5290','مصروفات متنوعة','debit','350.00','0.00']];
  return Promise.resolve(J({success:true,data:{asOf:new Date().toISOString().slice(0,10),rows:tb.map(function(r){return{code:r[0],name:{ar:r[1]},type:'',d:r[3],c:r[4]}}),totals:{debit:'4990.00',credit:'4990.00'},balanced:true}}));
}
if(path.indexOf('accounting/income-statement')===0){
  return Promise.resolve(J({success:true,data:{from:new Date(new Date().getFullYear(),0,1).toISOString().slice(0,10),to:new Date().toISOString().slice(0,10),totals:{netSales:'1000.00',grossProfit:'400.00',operatingExpenses:'350.00',netProfit:'50.00'}}}));
}
if(path.indexOf('accounting/balance-sheet')===0){
  return Promise.resolve(J({success:true,data:{asOf:new Date().toISOString().slice(0,10),assets:'2690.00',liabilities:'2640.00',equity:'0.00',profit:'50.00',totalRight:'2690.00',balanced:true}}));
}
if(path.indexOf('accounting/aging')===0){
  if(url.searchParams.get('party')==='supplier')return Promise.resolve(J({success:true,data:{estimated:true,rows:[{id:'s1',name:'مورد الخامات',b0_30:'4000.00',b31_60:'1500.00',b61_90:'620.00',b90p:'0.00',total:'6120.00'},{id:'s2',name:'شركة العبوات',b0_30:'900.00',b31_60:'0.00',b61_90:'0.00',b90p:'0.00',total:'900.00'}]}}));
  return Promise.resolve(J({success:true,data:{rows:[{id:'c1',name:{ar:'شركة النور للتجارة'},b0_30:'400.00',b31_60:'200.00',b61_90:'0.00',b90p:'0.00',total:'600.00'},{id:'c2',name:{ar:'مؤسسة الأمل'},b0_30:'140.00',b31_60:'0.00',b61_90:'0.00',b90p:'0.00',total:'140.00'}]}}));
}
if(path.indexOf('accounting/opening')===0){
  if(m==='POST')return Promise.resolve(J({success:true,data:{entryId:'demo-je-open',entryNumber:'JE-2026-000009',totalDebit:'35370.00',totalCredit:'35370.00'},message:'تم ترحيل الأرصدة الافتتاحية'}));
  return Promise.resolve(J({success:true,data:{ar:{total:Number(ACCBAL.ar).toFixed(2),rows:[{id:'c1',name:'شركة النور للتجارة',balance:Number(ACCBAL.ar).toFixed(2),inGl:'0.00',opening:Number(ACCBAL.ar).toFixed(2)}]},ap:{total:Number(ACCBAL.ap).toFixed(2),rows:[{id:'s1',name:'مورد الخامات',balance:Number(ACCBAL.ap).toFixed(2),inGl:'0.00',opening:Number(ACCBAL.ap).toFixed(2)}]},inventory:{products:'12000.00',raw:'8000.00',packaging:'3000.00',total:'23000.00'},alreadyPosted:null}}));
}
if(path.indexOf('accounting/accounts')===0){
  var ASEED=[['1000','الأصول','asset','debit',null,null,false],['1100','النقدية والبنوك','asset','debit','1000',null,false],['1110','الصندوق','asset','debit','1100','cash',true],['1120','البنك','asset','debit','1100','bank',true],['1130','المحافظ الإلكترونية','asset','debit','1100','wallet',true],['1200','العملاء','asset','debit','1000','ar_customers',true],['1300','المخزون','asset','debit','1000',null,false],['1310','مخزون منتجات تامة','asset','debit','1300','inv_product',true],['1320','مخزون خامات','asset','debit','1300','inv_raw',true],['1330','مخزون عبوات','asset','debit','1300','inv_packaging',true],['2000','الخصوم','liability','credit',null,null,false],['2100','الموردون','liability','credit','2000','ap_suppliers',true],['2200','ضريبة مبيعات مستحقة','liability','credit','2000','tax_payable',true],['3000','حقوق الملكية','equity','credit',null,null,false],['3100','رأس المال','equity','credit','3000','capital',true],['3900','أرصدة افتتاحية','equity','credit','3000','opening_equity',true],['4000','الإيرادات','revenue','credit',null,null,false],['4100','المبيعات','revenue','credit','4000','sales',true],['4200','مردودات المبيعات','revenue','debit','4000','sales_returns',true],['5000','التكاليف والمصروفات','expense','debit',null,null,false],['5100','تكلفة البضاعة المباعة','expense','debit','5000','cogs',true],['5200','مصروفات التشغيل','expense','debit','5000',null,false],['5290','مصروفات متنوعة','expense','debit','5200','expense_misc',true]];
  var M={},RT=[];ASEED.forEach(function(r){M[r[0]]={id:r[0],code:r[0],name:r[1],type:r[2],normalBalance:r[3],isPostable:r[6],isSystem:true,systemKey:r[5],balance:r[5]==='ar_customers'?ACCBAL.ar:r[5]==='ap_suppliers'?ACCBAL.ap:0,children:[]}});
  ASEED.forEach(function(r){if(r[4]&&M[r[4]])M[r[4]].children.push(M[r[0]]);else RT.push(M[r[0]])});
  function sum(n){if(n.children.length){var t=0;n.children.forEach(function(c){t+=sum(c)});n.balance=t;return t}return n.normalBalance==='debit'?n.balance:-n.balance}
  RT.forEach(sum);
  function fin(n){if(n.children.length){var t=0;n.children.forEach(function(c){t+=fin(c)});n.balance=t;return t}var v=n.normalBalance==='debit'?n.balance:-n.balance;n.balance=v;return v}
  RT.forEach(fin);
  function out(n){return{id:n.id,code:n.code,name:n.name,type:n.type,normalBalance:n.normalBalance,isPostable:n.isPostable,isSystem:true,systemKey:n.systemKey,balance:Number(n.balance).toFixed(2),children:n.children.map(out)}}
  return Promise.resolve(J({success:true,data:{roots:RT.map(out),totals:{ar:Number(ACCBAL.ar).toFixed(2),ap:Number(ACCBAL.ap).toFixed(2),arSubledger:Number(ACCBAL.ar).toFixed(2),apSubledger:Number(ACCBAL.ap).toFixed(2)}}}));
}
return Promise.resolve(J({ok:true,success:true,values:{},data:[],items:[],results:[],rows:[],total:0}))}
return of.apply(this,arguments)};
})();
