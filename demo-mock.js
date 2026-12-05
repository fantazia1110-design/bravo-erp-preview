/* DEMO MODE: بيانات تجريبية في المتصفح فقط — مفيش سيرفر ولا داتابيز. التعديلات بتعيش في الذاكرة لحد ما الصفحة تتحدث. */
(function(){
var POSSHIFT=null,POSHIST=[];var of=window.fetch;var SEC=['detergents','cosmetics','perfumes'];var seq=1;var ACCMODE=(function(){try{return localStorage.getItem('bravo_demo_accounting_mode')==='simple'?'simple':'full'}catch(e){return 'full'}})();var ACCBAL={ar:8450,ap:6120};
function uid(){return '00000000-0000-4000-8000-'+('000000000000'+(seq++)).slice(-12)}
function J(o,s){return new Response(JSON.stringify(o),{status:s||200,headers:{'Content-Type':'application/json'}})}
var T0=Date.now();
function iso(d){return new Date(T0-d*864e5).toISOString()}
var NAMES_C=['شركة النور للتجارة','مصنع الأمل','سوبر ماركت السلام','صيدلية الشفاء','محلات الفجر','مؤسسة البركة','مغسلة الياسمين','أحمد محمد علي','منى حسن','مطعم الواحة','فندق النيل','شركة دلتا'];
var NAMES_S=['الشركة المصرية للكيماويات','مصنع العبوات الحديثة','المتحدة للخامات','النصر للتوريدات','العربية للعطور الخام','دلتا بلاستيك','مؤسسة الصفا','الأهرام للتغليف'];
var NAMES_M=['صودا كاوية','سلفونيك','SLES 70%','بيتايين','ملح صناعي','جلسرين','عطر ليمون','عطر لافندر','ملون أزرق','ملون أخضر','مثبت','مادة حافظة','كحول إيثيلي','زيت جوز الهند','حمض ستريك','ماء مقطر','مكثف','معطر خام','كلور مركز','مضاد رغوة'];
var NAMES_P=['منظف أرضيات 1 لتر','صابون سائل 500 مل','سائل أطباق ليمون','مطهر لافندر 2 لتر','منعم أقمشة','مزيل دهون','كلور 4 لتر','شامبو سيارات','سائل غسيل أوتوماتيك','معطر جو','جل استحمام','كريم أيدي','عطر رجالي 100 مل','عطر نسائي 50 مل','ملمع زجاج'];
var PN={perfumes:['عطر عود ملكي 100مل','عطر مسك أبيض 50مل','عطر عنبر شرقي 100مل','بخاخ جسم فانيلا','عطر ورد طائفي 50مل','دهن عود 12مل','معطر شعر مسك','عطر رجالي سبورت 100مل'],cosmetics:['كريم مرطب للوجه 50مل','سيروم فيتامين سي 30مل','غسول وجه لطيف 200مل','واقي شمس SPF50','ماسك طين للبشرة','أحمر شفاه مات','ماسكارا مكثفة','كريم يد بالشيا']};var MN={perfumes:['زيت عود خام','مسك أبيض خام','عنبر طبيعي','كحول عطري','مثبت عطر','ماء ورد','زيت صندل','فانيليا'],cosmetics:['زبدة الشيا','زيت جوز الهند','جليسرين نباتي','فيتامين سي','حمض الهيالورونيك','زيت اللوز','شمع النحل','مستخلص الصبار']};
var D={units:[],categories:[],warehouses:[],customers:[],suppliers:[],'raw-materials':[],products:[],invoices:[],expenses:[],currencies:[]};
[['كيلوجرام','kg','weight',1],['جرام','g','weight',0.001],['لتر','L','volume',1],['مللتر','ml','volume',0.001],['قطعة','pcs','count',1]].forEach(function(u,i){D.units.push({id:uid(),name:{ar:u[0]},symbol:u[1],type:u[2],baseUnit:null,conversionFactor:String(u[3]),isBase:u[3]===1,createdAt:iso(100)})});
var SECF={detergents:1,cosmetics:1.3,perfumes:2.1};var SECC={detergents:0.52,cosmetics:0.58,perfumes:0.63};var DFORMULAS=[];
DFORMULAS.length=0;D.formulas=DFORMULAS;D['pos-held']=[];
SEC.forEach(function(s){['خامات أساسية','عبوات','منتجات نهائية','مصروفات تشغيل'].forEach(function(n,i){D.categories.push({id:uid(),parentId:null,name:{ar:n},description:{},type:['raw_material','packaging','product','expense'][i],section:s,icon:'📦',color:'#6d28d9',sortOrder:i,isActive:true,createdAt:iso(90)})});
 D.warehouses.push({id:uid(),code:'WH-'+s.slice(0,3),name:{ar:'المخزن الرئيسي'},type:'main',section:s,address:'القاهرة',manager:'مدير المخزن',phone:'01000000000',notes:'',isDefault:true,isActive:true,createdAt:iso(80)});
 NAMES_C.forEach(function(n,i){D.customers.push({id:uid(),section:s,code:'C-'+(i+1),name:{ar:n},phone:'010'+(10000000+i*1234567),email:'c'+i+'@demo.test',address:'القاهرة - مدينة نصر',creditLimit:String(5000+i*1000),balance:String(i*350),totalPurchases:String(i*4200),totalPayments:String(i*3800),notes:'',emoji:'🏢',images:[],isActive:true,createdAt:iso(60-i),updatedAt:iso(5)})});
 NAMES_S.forEach(function(n,i){D.suppliers.push({id:uid(),section:s,code:'S-'+(i+1),name:{ar:n},contactPerson:'مسؤول '+(i+1),phone:'011'+(10000000+i*7654321),email:'s'+i+'@demo.test',address:'العاشر من رمضان',notes:'',emoji:'🏭',images:[],supplierType:'raw',balance:String(i*900),isActive:true,createdAt:iso(70-i),updatedAt:iso(5),materialsCount:3,materialsValue:12000,matsCount:3})});
 var su=D.suppliers.filter(function(x){return x.section===s}),un=D.units[0].id,ca=D.categories.filter(function(x){return x.section===s});
 (MN[s]||NAMES_M).forEach(function(n,i){D.raw_ok=1;D['raw-materials'].push({id:uid(),section:s,code:'RM-'+(i+1),name:{ar:n},scientificName:'',inciName:'',categoryId:ca[0].id,supplierId:su[i%su.length].id,unitId:un,function:{},description:{},usages:[],currentPrice:String(20+i*3.5),avgCost:String(20+i*3.2),currentQuantity:String(100+i*40),reservedQuantity:'0',minStock:'50',maxStock:'1000',density:'1',barcode:'',storageConditions:'',safetyInstructions:'',warnings:'',emoji:'🧪',images:[],documents:[],substitutes:[],isActive:true,sortOrder:i,createdAt:iso(50-i),updatedAt:iso(3),categoryName:{ar:'خامات أساسية'},supplierName:{ar:su[i%su.length].name.ar},unitSymbol:'kg'})});
 (PN[s]||NAMES_P).forEach(function(n,i){D.products.push({id:uid(),section:s,code:'P-'+(i+1),sku:'SKU'+(100+i),name:{ar:n},categoryId:ca[2].id,productType:'manufactured',barcode:'62'+(1000000000+i),unitId:D.units[4].id,purchasePrice:String(Math.round((15+i*2)*(SECF[s]||1))),productionCost:String(Math.round((18+i*2)*(SECF[s]||1))),wholesalePrice:String(Math.round((28+i*3)*(SECF[s]||1))),retailPrice:String(Math.round((35+i*3)*(SECF[s]||1))),currentQuantity:String(i%4===0?3+SEC.indexOf(s)*4:40+i*6+SEC.indexOf(s)*9),reservedQuantity:'0',minStock:'10',emoji:'🧴',images:[],isActive:true,createdAt:iso(40-i),categoryName:{ar:'منتجات نهائية'}})});
 /* DEMO-FORMULAS: تركيبات حقيقية مربوطة بمنتجات نفس القسم */
 var FCAT={detergents:['المنظفات','الصابون','معطرات الجو','التنظيف العام'],
  cosmetics:['مستحضرات التجميل','العناية بالبشرة','العناية بالشعر','العناية الشخصية','مكياج الوجه'],
  perfumes:['العطور','عطور رجالي','عطور حريمي','عطور نيش','دهن العود','المسك']};
 var FCOL=['#2563eb','#059669','#7c3aed','#d97706','#db2777','#0891b2'];
 var FST=['approved','approved','testing','draft','approved','testing'];
 var fcats=(FCAT[s]||FCAT.detergents);
 D.products.filter(function(x){return x.section===s}).slice(0,5).forEach(function(pr,i){
  var fid='frm-'+s.slice(0,3)+'-'+(i+1);
  var fcost=Math.round(Number(pr.productionCost||0)*1.35*100)/100;
  var fname=(pr.name&&pr.name.ar)||'منتج';
  DFORMULAS.push({id:fid,section:s,code:'FRM-'+s.slice(0,1).toUpperCase()+(101+i),
   name:'تركيبة '+fname,category:fcats[i%fcats.length],categoryColor:FCOL[i%FCOL.length],emoji:'🧪',image:'',
   description:'تركيبة إنتاج '+fname+' — نسخة معمولية للمعاينة',
   baseBatchSize:'100',batchUnit:'kg',targetPh:(5+i*0.5).toFixed(1),
   status:FST[i%FST.length],quality:i%2?'جيد':'ممتاز',qualityColor:i%2?'#2563eb':'#059669',
   currentVersion:1+(i%3),ingredientsCount:4+i,estimatedCost:String(fcost),
   products:[fname],productId:pr.id,productName:fname,isActive:true,sortOrder:i,
   createdAt:iso(30-i*3),updatedAt:iso(2)});
  pr.relatedFormulas=[{id:fid,name:{ar:'تركيبة '+fname}}];
 });
 var cu=D.customers.filter(function(x){return x.section===s});
 for(var k=0;k<14;k++){var t=(800+k*215.5)*(SECF[s]||1),st=['paid','partially_paid','confirmed','draft'][k%4];D.invoices.push({id:uid(),invoiceNumber:'INV-'+s.slice(0,1).toUpperCase()+(1001+k),section:s,customerId:cu[k%cu.length].id,invoiceDate:iso(k*2),dueDate:iso(k*2-14),subtotal:String(t),discountAmount:'0',taxAmount:String(t*0.14),total:String(t*1.14),paidAmount:String(st==='paid'?t*1.14:st==='partially_paid'?t*0.5:0),remainingAmount:String(st==='paid'?0:st==='partially_paid'?t*0.64:t*1.14),costTotal:String(t*(SECC[s]||0.6)),profit:String(t*(1-(SECC[s]||0.6))),returnAmount:'0',paymentMethod:['cash','bank_transfer','credit'][k%3],status:st,createdAt:iso(k*2),customerName:cu[k%cu.length].name})}
 /* DEMO-INVOICE-ITEMS: بنود كل فاتورة من منتجات نفس القسم — تقارير المبيعات بتتحسب من بنود حقيقية مش أرقام ثابتة */
D.invoices.forEach(function(inv,ii){
  var pool=D.products.filter(function(p){return p.section===inv.section});
  if(!pool.length){inv.items=[];return}
  var a=pool[ii%pool.length],b=pool[(ii+3)%pool.length];
  var sub=Number(inv.subtotal)||0;
  var shareA=b&&b!==a?Math.round(sub*0.6*100)/100:sub;
  var shareB=b&&b!==a?Math.round((sub-shareA)*100)/100:0;
  var lines=[];
  function line(pr,amount,idx){
    if(!pr||amount<=0)return;
    var price=Number(pr.retailPrice)||1;
    var qty=Math.max(1,Math.round(amount/price));
    lines.push({id:inv.id+'-L'+idx,productId:pr.id,name:{ar:pr.name.ar},quantity:String(qty),unitPrice:String(Math.round((amount/qty)*100)/100),lineTotal:String(Math.round(amount*100)/100)});
  }
  line(a,shareA,1);line(b,shareB,2);
  inv.items=lines;
});
for(var e=0;e<10;e++){D.expenses.push({id:uid(),section:s,categoryId:ca[3].id,amount:String(150+e*95),expenseDate:iso(e*3),description:['كهرباء','إيجار','نقل','صيانة','رواتب'][e%5],referenceNumber:'EX-'+(e+1),paymentMethod:'cash',attachments:[],createdAt:iso(e*3),categoryName:{ar:'مصروفات تشغيل'}})}
});
[['EGP','جنيه مصري','ج.م',1],['USD','دولار أمريكي','$',50],['SAR','ريال سعودي','ر.س',13.3],['EUR','يورو','€',54]].forEach(function(c,i){D.currencies.push({id:uid(),code:c[0],name:c[1],symbol:c[2],rate:String(c[3]),isBase:i===0,isActive:true,sortOrder:i})});
function page(arr,q){var lim=Number(q.get('limit')||50),pg=Number(q.get('page')||1);var sec=q.get('section');var rows=arr.filter(function(r){return !sec||!r.section||r.section===sec});var s=(q.get('search')||'').trim();if(s)rows=rows.filter(function(r){return JSON.stringify(r).indexOf(s)>-1});var tot=rows.length;return {success:true,data:rows.slice((pg-1)*lim,pg*lim),pagination:{page:pg,limit:lim,total:tot,totalPages:Math.max(1,Math.ceil(tot/lim))}}}
['detergents','perfumes','cosmetics'].forEach(function(s2){D.warehouses.push({id:uid(),code:'WH-2'+s2.slice(0,2),name:{ar:'مخزن التعبئة والتغليف'},type:'branch',section:s2,address:'الجيزة',manager:'أحمد',phone:'01000000001',notes:'',isDefault:false,isActive:true,createdAt:iso(60)})});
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

/* DEMO-DATA-2: كوليكشنات ناقصة — عبوات، أوامر شراء، أذون استلام، مديونيات، دروس، كتب */
D.packaging=[];D['purchase-orders']=[];D['goods-receipts']=[];D.debts=[];D.lessons=[];D.books=[];
var PKG={detergents:[['عبوة بلاستيك 1 لتر','bottle','عبوات','سعة 1 لتر — PET',9.5,1200,200],['جركن 4 لتر','jerrycan','عبوات','سعة 4 لتر — HDPE',26,420,100],['زجاجة 500 مل','bottle','عبوات','سعة 500 مل — شفاف',7.25,2400,300],['غطاء ضغط 28 مم','cap','إغلاق','غطاء ضغط أبيض',1.1,5200,800],['كرتونة تغليف 12 وحدة','box','كرتونة','كرتون مضلع 5 طبقات',14,300,60],['استيكر ملون 10×15','label','ملصقات','ورق لاصق مقاوم للماء',0.75,8000,1000],['كيس شرنك 25 سم','pouch','تغليف','شرنك حراري',3.4,900,150],['برشامة أمان 30 مم','seal','إغلاق','خاتم أمان بلاستيك',0.6,10000,1500]],
 cosmetics:[['عبوة كريم 50 مل','jar','عبوات','جار أكريليك بغطاء لامع',11,800,150],['زجاجة سيروم 30 مل','bottle','عبوات','زجاج عنبري مع قطارة',13.5,650,120],['أنبوبة جل 75 مل','tube','عبوات','أنبوبة بلاستيك مطبوعة',6.2,1500,250],['علبة ماسك 100 جم','jar','عبوات','علبة معدنية',15,300,80],['غطاء مضخة للوشن','pump','إغلاق','مضخة 24 مم',4.8,2200,400],['كرتونة هدايا مطبوعة','box','كرتونة','كرتون فاخر 4 ألوان',22,180,40],['استيكر ذهبي دائرية','label','ملصقات','استيكر مقاوم للزيت',1.9,6000,900],['كيس حراري للتوصيل','pouch','تغليف','كيس فقاعات',2.3,1200,200]],
 perfumes:[['زجاجة عطر 100 مل','bottle','عبوات','كريستال مع بخاخ',34,500,100],['زجاجة عطر 50 مل','bottle','عبوات','كريستال مع بخاخ',26,700,120],['غطاء معدني مذهّب','cap','إغلاق','معدن مطلي ذهبي',8.5,1800,300],['علبة كرتون فاخر','box','كرتونة','كرتون مقوى بطبعة مخملية',19,400,80],['كيس مخمل للهدايا','pouch','تغليف','مخمل مع سحاب',7.5,600,120],['استيكر مذهّب شعار','label','ملصقات','فويل ذهبي',2.2,4000,700],['بخاخ مسافر 10 مل','bottle','عبوات','زجاج صغير للجيب',6,900,150],['كرتونة تصدير 24 وحدة','box','كرتونة','كرتون تصدير 5 طبقات',31,150,40]]};
SEC.forEach(function(sp){
  (PKG[sp]||[]).forEach(function(r,i){
    D.packaging.push({id:uid(),section:sp,code:'PKG-'+(101+i),name:{ar:r[0]},type:r[1],category:{ar:r[2]},meta:{ar:r[3]},
      price:String(r[4]),qty:String(r[5]),reserved:'0',min:String(r[6]),image:'',barcode:'88'+(1000000+i),unitSymbol:'قطعة',
      isActive:true,sortOrder:i,createdAt:iso(30-i),updatedAt:iso(2)});
  });
  var spu=D.suppliers.filter(function(x){return x.section===sp});
  var rawm=D['raw-materials'].filter(function(x){return x.section===sp});
  var pkgr=D.packaging.filter(function(x){return x.section===sp});
  for(var i=0;i<6;i++){
    var su=spu[i%spu.length], dt=iso(26-i*4);
    var items=[];
    for(var j=0;j<3;j++){
      var it=rawm[(i+j)%rawm.length];
      items.push({id:'poi-'+sp+'-'+i+'-'+j,item:it?it.name:{ar:'مادة خام'},itemId:it?it.id:'',unit:it?it.unitSymbol:'kg',quantity:String(100+j*25),unitPrice:it?it.currentPrice:'50',lineTotal:String((100+j*25)*Number(it?it.currentPrice:50)),tax:'14',discount:'0'});
    }
    var tot=items.reduce(function(a,b){return a+Number(b.lineTotal)},0);
    var pon='PO-'+sp.slice(0,1).toUpperCase()+(1001+i);
    D['purchase-orders'].push({id:uid(),section:sp,number:pon,poNumber:pon,supplier:{ar:su.name.ar},supplierId:su.id,
      supplierName:su.name.ar,date:dt,orderDate:dt,expectedDate:iso(26-i*4-7),status:['confirmed','received','draft','received','confirmed','cancelled'][i],
      total:String(tot),subtotal:String(tot),paid:String(i<3?tot:0),remaining:String(i<3?0:tot),itemsCount:items.length,items:items,
      notes:'',createdAt:dt});
    if(i<5){
      var grn='GRN-'+sp.slice(0,1).toUpperCase()+(201+i);
      D['goods-receipts'].push({id:uid(),section:sp,number:grn,grnNumber:grn,supplier:{ar:su.name.ar},supplierId:su.id,
        supplierName:su.name.ar,date:iso(24-i*4),receiptDate:iso(24-i*4),receivedDate:iso(24-i*4),poNumber:'PO-'+sp.slice(0,1).toUpperCase()+(1001+i),
        status:'posted',received:true,total:String(tot),itemsCount:items.length,items:items,createdAt:iso(24-i*4)});
    }
  }
  var cus=D.customers.filter(function(x){return x.section===sp});
  var invs=D.invoices.filter(function(x){return x.section===sp});
  for(var d=0;d<6;d++){
    var c=cus[d%cus.length];
    var mine=invs.filter(function(x){return x.customerId===c.id});
    var tot2=mine.reduce(function(a,b){return a+Number(b.remainingAmount||0)},0);
    if(tot2<=0)tot2=350+d*425;
    var paid=mine.reduce(function(a,b){return a+Number(b.paidAmount||0)},0);
    D.debts.push({id:uid(),section:sp,customerId:c.id,customer:c.name.ar,customerName:c.name.ar,phone:c.phone||'',balance:Number(c.balance||0),
      totalDebt:String(Math.round(tot2)),remainingDebt:String(Math.round(tot2)),paidAmount:String(Math.round(paid)),
      invoicesCount:mine.length||1,oldestInvoice:iso(60-d*8),lastPayment:iso(10+d),
      status:d<2?'late':d===5?'critical':'current',
      invoices:(mine.length?mine:[{invoiceNumber:'INV-'+sp.slice(0,1).toUpperCase()+(3001+d),invoiceDate:iso(60-d*8),dueDate:iso(46-d*8),total:String(Math.round(tot2)),paidAmount:'0',remainingAmount:String(Math.round(tot2))}]).map(function(v,k){return {number:v.invoiceNumber,date:v.invoiceDate,dueDate:v.dueDate,total:v.total,paid:v.paidAmount,remaining:v.remainingAmount}}),
      createdAt:iso(60-d*8)});
  }
  var LES={detergents:[['أساسيات تركيب المنظفات السائلة',12,true],['تصنيع الصابون السائل خطوة بخطوة',18,false],['حساب تكلفة اللتر بدقة',9,false],['سلامة التعامل مع المواد الكاوية',7,true],['التعبئة والتغليف الاحترافي',10,false],['إدارة مخزون الخامات',15,false]],
   cosmetics:[['أساسيات تركيبات كريمات البشرة',14,true],['السيروم وفيتامين سي',16,false],['اختيار المواد الحافظة الآمنة',11,false],['تقييم ثبات المستحضرات',9,true],['التسويق لمستحضرات التجميل',13,false],['الامتثال والبطاقة التعريفية',8,false]],
   perfumes:[['أساسيات تركيب العطور',15,true],['النوتات العليا والوسطى والقاعدة',17,false],['التثبيت والتعتيق',12,false],['العطور الشرقية والفرانكو-عربية',19,false],['تعبئة العطر وحفظه',8,true],['تسعير العطر الفاخر',10,false]]};
  (LES[sp]||[]).forEach(function(l,i){
    D.lessons.push({id:uid(),section:sp,title:{ar:l[0]},name:{ar:l[0]},description:{ar:'درس تطبيقي في '+l[0]},category:{ar:i<3?'أساسيات':'متقدم'},
      level:i<3?'beginner':'intermediate',duration:l[1]*5,price:l[2]?'0':String(150+i*75),isFree:l[2],isPublished:true,categoryName:{ar:i<3?'أساسيات':'متقدم'},categoryId:'ls-cat-'+(i<3?1:2),
      videoUrl:'',thumbnail:'',lessonsCount:1,createdAt:iso(40-i*3),updatedAt:iso(3)});
  });
  var BKS={detergents:[['دليل تركيبات المنظفات','م. أحمد سامي',180,220],['اقتصاديات مصنع المنظفات','د. هالة منير',140,180],['سلامة المواد الكيميائية','م. كريم فؤاد',95,150],['التعبئة والتغليف','م. سارة عادل',120,165],['إدارة الجودة في التصنيع','د. طارق حسين',160,200]],
   cosmetics:[['تركيبات مستحضرات التجميل','د. منى شريف',210,240],['العناية بالبشرة علمياً','د. ياسمين فتحي',175,195],['المواد الحافظة','م. عمرو زكي',110,160],['تسويق مستحضرات التجميل','أ. نهى سمير',90,140],['الامتثال التنظيمي','د. شريف كامل',130,170]],
   perfumes:[['فن تركيب العطور','أ. حسام الدين',165,210],['المواد العطرية الخام','د. ليلى مراد',150,185],['العطور الشرقية','أ. خالد عبد الله',140,175],['تسويق العطور الفاخرة','أ. دينا فؤاد',100,150],['التثبيت والتعتيق','م. عمرو حسن',115,155]]};
  (BKS[sp]||[]).forEach(function(b,i){
    D.books.push({id:uid(),section:sp,title:{ar:b[0]},name:{ar:b[0]},author:b[1],category:{ar:i<2?'مرجع أساسي':'تطبيقي'},
      price:String(b[3]),isFree:i===0,pages:b[2],pageCount:b[2],description:{ar:'مرجع عملي في '+b[0]},cover:'',pdfUrl:'',downloads:20+i*13,downloadCount:20+i*13,categoryName:{ar:i<2?'مرجع أساسي':'تطبيقي'},categoryId:'bk-cat-'+(i<2?1:2),
      isPublished:true,createdAt:iso(45-i*4),updatedAt:iso(4)});
  });
});

/* DEMO-DERIVED: قوايم مشتقة محتاجة في صفحات التفاصيل */
D.invoices.forEach(function(i){ i.items = i.items || []; i.payments = i.payments || []; });
D.customers.forEach(function(c){
  c.invoices = D.invoices.filter(function(i){return i.customerId===c.id});
  c.payments = [];
});
D['raw-materials'].forEach(function(m){ m.relatedFormulas = m.relatedFormulas || []; });
D.products.forEach(function(pr){ pr.relatedFormulas = pr.relatedFormulas || []; });
/* DEMO-PACKAGING: أصناف عبوات حقيقية لكل قسم — صفحة العبوات كانت فاضية لأن الموك مكانش بيولّد لها صفوف */
var PKG_SEED={
 detergents:[
  ['عبوة بلاستيك 1 لتر — منظفات','PET','1','لتر','6.50','420','120'],
  ['عبوة صابون سائل 500 مل','PET','500','مل','4.25','860','200'],
  ['جالون 4 لتر — كلور','بلاستيك HDPE','4','لتر','18.00','140','60'],
  ['عبوة معطر جو 300 مل + بخاخ','PET','300','مل','7.75','310','100'],
  ['عبوة منعم أقمشة 2 لتر','بلاستيك HDPE','2','لتر','11.50','190','80'],
  ['سبراي مزيل دهون 750 مل','PET','750','مل','9.00','260','90']
 ],
 cosmetics:[
  ['برطمان كريم 50 مل','زجاج','50','مل','12.00','240','80'],
  ['أنبوبة كريم 100 مل','بلاستيك','100','مل','5.50','520','150'],
  ['عبوة شامبو 250 مل','PET','250','مل','6.75','480','140'],
  ['زجاجة سيروم 30 مل بالقطارة','زجاج','30','مل','14.00','175','60'],
  ['علبة كريم 200 مل','بلاستيك','200','مل','8.25','330','110']
 ],
 perfumes:[
  ['زجاجة عطر 50 مل','زجاج','50','مل','22.00','180','60'],
  ['زجاجة عطر 100 مل','زجاج','100','مل','31.00','120','40'],
  ['بخاخ دهن عود 12 مل','زجاج','12','مل','16.50','95','35'],
  ['علبة هدية عطر (زجاجة + كيس)','كرتون','100','مل','38.00','70','25'],
  ['زجاجة مسك أبيض 50 مل','زجاج','50','مل','19.00','140','50']
 ]
};
D['packaging']=[];
SEC.forEach(function(sec){
 (PKG_SEED[sec]||[]).forEach(function(r,i){
  D['packaging'].push({id:uid(),section:sec,code:'PKG-'+(sec.slice(0,2).toUpperCase())+'-'+(101+i),
   name:{ar:r[0]},type:'bottle',category:'عبوات',material:r[1],capacity:r[2],
   capacityUnitId:D.units[4]?D.units[4].id:null,capacityUnitSymbol:r[3],
   currentPrice:r[4],currentQuantity:r[5],reservedQuantity:'0',minStock:r[6],maxStock:null,
   barcode:'628'+(2000000000+i),isPrintable:true,printStatus:'ready',notes:null,images:[],
   dimensions:null,createdAt:iso(30-i),warehouseId:D.warehouses[0]?D.warehouses[0].id:null,
   warehouseName:'المخزن الرئيسي'});
 });
});
/* DEMO-STOCKTAKES: عمليات جرد بأصناف وأرصدة حقيقية — تاب الجرد كان بيفتح على لا شيء */
D['stocktakes']=[
 {id:uid(),stocktakeNumber:'STK-2026-014',status:'completed',countDate:iso(18),notes:'جرد دوري — المخزن الرئيسي',
  warehouseId:D.warehouses[0]?D.warehouses[0].id:null,warehouseName:'المخزن الرئيسي',linesCount:38},
 {id:uid(),stocktakeNumber:'STK-2026-015',status:'completed',countDate:iso(6),notes:'جرد عبوات التعبئة',
  warehouseId:D.warehouses[1]?D.warehouses[1].id:null,warehouseName:'مخزن التعبئة والتغليف',linesCount:24},
 {id:uid(),stocktakeNumber:'STK-2026-016',status:'counting',countDate:iso(1),notes:'جرد شهري — جارٍ',
  warehouseId:D.warehouses[0]?D.warehouses[0].id:null,warehouseName:'المخزن الرئيسي',linesCount:41}
];

window.__DEMO=D;
window.fetch=function(i,o){var u=typeof i==='string'?i:(i&&i.url)||'';var p=u.replace(location.origin,'');
if(p.indexOf('/api/')>-1){var m=((o&&o.method)||'GET').toUpperCase();var url=new URL(p,location.origin);var path=url.pathname.replace(/^.*\/api\//,'').replace(/\/$/,'');var parts=path.split('/');var res=parts[0];
if(path==='auth/csrf')return Promise.resolve(J({success:true,data:{csrfToken:'demo-csrf-token'}}));
if(path.indexOf('auth/can')===0)return Promise.resolve(J({allowed:true,status:200}));
if(path.indexOf('auth/')===0)return Promise.resolve(J({user:{id:1,name:'معاينة',role:(function(){try{return new URLSearchParams(location.search).get('demoRole')||sessionStorage.getItem('bravo_demo_role')||'admin'}catch(e){return 'admin'}})()},authenticated:true,allowed:true}));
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
/* DEMO-PACKAGING-API: قائمة/عنصر عبوات حسب القسم */
if(res==='packaging'&&m==='GET'){
  var psc=url.searchParams.get('section');
  var prow=D['packaging'].filter(function(r){return !psc||r.section===psc});
  if(parts.length===2){var one=prow.filter(function(r){return r.id===parts[1]})[0];return Promise.resolve(one?J({success:true,data:one}):J({success:false,error:'غير موجود'},404))}
  var pq=(url.searchParams.get('search')||'').trim().toLowerCase();
  if(pq)prow=prow.filter(function(r){return (r.name.ar||'').toLowerCase().indexOf(pq)>-1||String(r.code).toLowerCase().indexOf(pq)>-1||String(r.barcode||'').indexOf(pq)>-1});
  if(url.searchParams.get('lowStock')==='true')prow=prow.filter(function(r){return Number(r.currentQuantity)<=Number(r.minStock)});
  return Promise.resolve(J({success:true,data:prow,pagination:{page:1,limit:prow.length,total:prow.length,totalPages:1}}));
}
/* DEMO-STOCKTAKES-API: تاب «الجرد» بيقرأ من هنا */
if(path.indexOf('warehouses/stocktakes')===0&&m==='GET'){
  return Promise.resolve(J({success:true,data:D['stocktakes']}));
}
/* DEMO-POS-LOOKUP: الباركود والبحث في الكاشير — كان بيرجع فاضي فالأزرار تبان ميتة */
if(path.indexOf('pos/lookup')===0&&m==='GET'){
  var lbc=(url.searchParams.get('barcode')||'').trim();
  var lq=(url.searchParams.get('search')||'').trim().toLowerCase();
  var lsc=url.searchParams.get('section');
  var lrows=D.products.filter(function(r){
    if(lsc&&r.section!==lsc)return false;
    if(lbc)return String(r.barcode||'')===lbc;
    if(!lq)return false;
    return ((r.name&&r.name.ar)||'').toLowerCase().indexOf(lq)>-1||String(r.code||'').toLowerCase().indexOf(lq)>-1||String(r.sku||'').toLowerCase().indexOf(lq)>-1||String(r.barcode||'').indexOf(lq)>-1;
  });
  return Promise.resolve(J({success:true,data:lbc?lrows.slice(0,1):lrows.slice(0,30)}));
}
/* DEMO-DEBTS: تقرير العملاء من نفس العملاء والفواتير — الرصيد وآخر فاتورة محسوبين من الداتا */
if(res==='debts'&&m==='GET'){
  var dsc=url.searchParams.get('section');
  var dcust=D.customers.filter(function(r){return (!dsc||r.section===dsc)&&r.isActive!==false});
  var drows=dcust.map(function(c){
    var invs=D.invoices.filter(function(i){return i.customerId===c.id});
    var totalDebt=invs.reduce(function(a,i){return a+Number(i.total||0)},0);
    var paidAmount=invs.reduce(function(a,i){return a+Number(i.paidAmount||0)},0);
    var remainingDebt=invs.reduce(function(a,i){return a+Number(i.remainingAmount||0)},0);
    var open=invs.filter(function(i){return Number(i.remainingAmount||0)>0});
    /* نفس قاعدة الـAPI الحقيقي: العميل اللي مفيش عليه متبقي مش بيظهر في المديونيات */
    if(remainingDebt<=0)return null;
    /* أقدم فاتورة مفتوحة — زي /api/debts */
    var oldestInvoice=open.map(function(i){return i.invoiceDate}).filter(Boolean).sort()[0]||'';
    var oldestDue=open.map(function(i){return i.dueDate}).filter(Boolean).sort()[0]||'';
    /* آخر دفعة = تاريخ آخر فاتورة اتسدد منها جزء */
    var lastPayment=invs.filter(function(i){return Number(i.paidAmount||0)>0}).map(function(i){return i.invoiceDate}).filter(Boolean).sort().pop()||undefined;
    var creditLimit=Number(c.creditLimit||0);
    var overdue=open.some(function(i){return i.dueDate&&new Date(i.dueDate).getTime()<Date.now()});
    /* نفس اشتقاق الحالة في /api/debts: critical / warning / normal */
    var status=creditLimit>0&&remainingDebt>creditLimit?'critical':overdue?'warning':'normal';
    return {id:c.id,customer:c.name.ar,phone:c.phone||'',email:c.email,
      totalDebt:Math.round(totalDebt*100)/100,paidAmount:Math.round(paidAmount*100)/100,remainingDebt:Math.round(remainingDebt*100)/100,
      balance:Number(c.balance||0),oldestInvoice:oldestInvoice,oldestDue:oldestDue,invoicesCount:open.length,
      lastPayment:lastPayment,creditLimit:creditLimit,
      status:status,
      invoices:invs.map(function(i){return {id:i.id,number:i.invoiceNumber,date:i.invoiceDate,dueDate:i.dueDate,total:Number(i.total||0),paid:Number(i.paidAmount||0),remaining:Number(i.remainingAmount||0),status:i.status}})
    };
  }).filter(function(r){return r&&r.invoices.length>0}).sort(function(a,b){return b.remainingDebt-a.remainingDebt});
  return Promise.resolve(J({success:true,data:drows}));
}
if(D[res]&&parts.length<=2){
 if(m==='GET'){if(parts.length===2){var f=D[res].filter(function(r){return r.id===parts[1]})[0];return Promise.resolve(f?J({success:true,data:f}):J({success:false,error:'غير موجود'},404))}
  if(res==='units'||res==='categories'||res==='warehouses'||res==='currencies')return Promise.resolve(J({success:true,data:D[res].filter(function(r){var sc=url.searchParams.get('section');return !sc||!r.section||r.section===sc})}));
  return Promise.resolve(J(page(D[res],url.searchParams)))}
 if(m==='POST'){var b={};try{b=JSON.parse(o.body)}catch(e){}b.id=uid();b.createdAt=iso(0);if(res==='invoices'){b.invoiceNumber=b.invoiceNumber||('INV-'+String(b.section||'cosmetics').slice(0,1).toUpperCase()+(2001+D.invoices.length));b.status=b.status||'paid'}D[res].unshift(b);if(res==='invoices'&&POSSHIFT){var tv=Number(b.total||0);POSSHIFT.invoicesCount++;POSSHIFT.salesTotal+=tv;if((b.paymentMethod||'cash')==='cash')POSSHIFT.cashSales+=tv;else POSSHIFT.creditTotal+=tv}return Promise.resolve(J({success:true,data:b}))}
 if(m==='PUT'||m==='PATCH'){var b2={};try{b2=JSON.parse(o.body)}catch(e){}var ix=D[res].findIndex(function(r){return r.id===parts[1]});if(ix>-1)Object.assign(D[res][ix],b2);return Promise.resolve(J({success:true,data:D[res][ix]||b2}))}
 if(m==='DELETE'){D[res]=D[res].filter(function(r){return r.id!==parts[1]});return Promise.resolve(J({success:true}))}
}
if(path.indexOf('academy/lessons')===0){
  if(m==='GET'){if(parts.length===3){var lf=D.lessons.filter(function(r){return r.id===parts[2]})[0];return Promise.resolve(J({success:true,data:lf||null}))}
    return Promise.resolve(J(page(D.lessons,url.searchParams)))}
  if(m==='POST'){var lb={};try{lb=JSON.parse(o.body)}catch(e){}lb.id=uid();lb.createdAt=iso(0);D.lessons.unshift(lb);return Promise.resolve(J({success:true,data:lb}))}
  if(m==='PUT'||m==='PATCH'){var lb2={};try{lb2=JSON.parse(o.body)}catch(e){}var lx=D.lessons.findIndex(function(r){return r.id===parts[2]});if(lx>-1)Object.assign(D.lessons[lx],lb2);return Promise.resolve(J({success:true,data:D.lessons[lx]||lb2}))}
  if(m==='DELETE'){D.lessons=D.lessons.filter(function(r){return r.id!==parts[2]});return Promise.resolve(J({success:true}))}
}
if(path==='purchases/summary'){
  /* التقرير وحسابات الموردين بيقروا نفس المصفوفة: صف لكل مورد */
  var sec3=url.searchParams.get('section');
  var po3=D['purchase-orders'].filter(function(r){return !sec3||r.section===sec3});
  var srows=D.suppliers.filter(function(r){return !sec3||r.section===sec3}).map(function(su){
    var mine=po3.filter(function(p){return p.supplierId===su.id});
    var tot=mine.reduce(function(a,b){return a+Number(b.total||0)},0);
    var pd=mine.reduce(function(a,b){return a+Number(b.paid||0)},0);
    return {supplierId:su.id,supplierName:su.name.ar,totalReceived:String(Math.round(tot*100)/100),
      totalPaid:String(Math.round(pd*100)/100),balance:String(Math.round((tot-pd)*100)/100),
      ordersCount:mine.length,receiptsCount:mine.filter(function(p){return p.received}).length};
  });
  return Promise.resolve(J({success:true,data:srows}));
}
if(path==='reports/summary'){
  var rsc=url.searchParams.get('section');
  var rfrom=url.searchParams.get('from'),rto=url.searchParams.get('to');
  function inRange(d){
    if(!d)return true;
    var t=new Date(d).getTime();
    if(rfrom&&t<new Date(rfrom+'T00:00:00').getTime())return false;
    if(rto&&t>new Date(rto+'T23:59:59').getTime())return false;
    return true;
  }
  var sInv=D.invoices.filter(function(r){return (!rsc||r.section===rsc)&&inRange(r.invoiceDate)});
  var sExp=D.expenses.filter(function(r){return (!rsc||r.section===rsc)&&inRange(r.expenseDate)});
  var sCust=D.customers.filter(function(r){return !rsc||r.section===rsc});
  var totalSales=sInv.reduce(function(a,r){return a+Number(r.total||0)},0);
  var totalCost=sInv.reduce(function(a,r){return a+Number(r.costTotal||0)},0);
  var totalExpenses=sExp.reduce(function(a,r){return a+Number(r.amount||0)},0);
  var AR_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var byMonth={};
  sInv.forEach(function(r){
    var d=new Date(r.invoiceDate);var k=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2);
    if(!byMonth[k])byMonth[k]={month:AR_MONTHS[d.getMonth()]+' '+d.getFullYear(),sales:0,cost:0,ts:d.getTime()};
    byMonth[k].sales+=Number(r.total||0);byMonth[k].cost+=Number(r.costTotal||0);
  });
  var salesData=Object.keys(byMonth).map(function(k){return byMonth[k]}).sort(function(a,b){return a.ts-b.ts}).map(function(m){return {month:m.month,sales:Math.round(m.sales*100)/100,cost:Math.round(m.cost*100)/100}});
  var prodAgg={},unitsSold=0;
  sInv.forEach(function(r){(r.items||[]).forEach(function(it){
    var nm=(it.name&&it.name.ar)||'منتج';
    if(!prodAgg[nm])prodAgg[nm]={name:{ar:nm},quantity:0,revenue:0};
    prodAgg[nm].quantity+=Number(it.quantity||0);
    prodAgg[nm].revenue+=Number(it.lineTotal||0);
    unitsSold+=Number(it.quantity||0);
  })});
  var topProducts=Object.keys(prodAgg).map(function(k){return prodAgg[k]}).sort(function(a,b){return b.revenue-a.revenue}).slice(0,8).map(function(x){return {name:x.name,quantity:x.quantity,revenue:Math.round(x.revenue*100)/100}});
  return Promise.resolve(J({success:true,data:{
    stats:{
      totalSales:Math.round(totalSales*100)/100,
      totalCost:Math.round(totalCost*100)/100,
      grossProfit:Math.round((totalSales-totalCost)*100)/100,
      profitMargin:totalSales?Math.round((totalSales-totalCost)/totalSales*1000)/10:0,
      totalInvoices:sInv.length,
      totalCustomers:sCust.length,
      totalExpenses:Math.round(totalExpenses*100)/100,
      totalUnitsSold:unitsSold
    },
    salesData:salesData,
    topProducts:topProducts,
    recentExpenses:sExp.slice(0,6).map(function(x){return {id:x.id,amount:x.amount,description:x.description,date:x.expenseDate}})
  }}));
}
if(path.indexOf('pos/shifts')===0&&m==='GET')return Promise.resolve(J({success:true,data:{shift:null,stats:null,history:[]}}));
if(path.indexOf('pos/system-customer')===0)return Promise.resolve(J({success:true,data:{id:'cash-1',code:'CASH',name:{ar:'عميل نقدي'},phone:null}}));
/* DEMO-HELD: تعليق الطلب بيتحفظ فعلاً ويرجع بعد الـrefresh (per-tab) */
if(path.indexOf('pos/held')===0){
  var hsec=url.searchParams.get('section');
  if(m==='GET')return Promise.resolve(J({success:true,data:D['pos-held'].filter(function(r){return !hsec||r.section===hsec})}));
  if(m==='POST'){var hb={};try{hb=JSON.parse(o.body)}catch(e){}hb.id=uid();hb.createdAt=iso(0);D['pos-held'].unshift(hb);return Promise.resolve(J({success:true,data:hb}))}
  if(m==='DELETE'){var hid=parts[2];D['pos-held']=D['pos-held'].filter(function(r){return r.id!==hid});return Promise.resolve(J({success:true}))}
}
/* DEMO-SETTINGS: وضع المحاسبة (مبسط/محاسبي) بيتخزن ويتفضل بعد refresh */
/* DEMO-SETTINGS: كل مفتاح بيتحفظ فعلاً ويفضل بعد الـrefresh (localStorage) */
var SET_LS='bravo_demo_settings_v1';
function demoSettingsLoad(){var o={};try{o=JSON.parse(localStorage.getItem(SET_LS)||'{}')||{}}catch(e){}return o}
function demoSettingsSave(o){try{localStorage.setItem(SET_LS,JSON.stringify(o))}catch(e){}}
var SET_DEF={'pos.tax_percentage':'14','design.button_scale.v1':{sm:36,md:48,lg:48,radius:12},'security.enforce':true};
function demoSettingValue(k){var st=demoSettingsLoad();if(Object.prototype.hasOwnProperty.call(st,k))return st[k];
  if(k==='accounting_mode')return ACCMODE;
  if(Object.prototype.hasOwnProperty.call(SET_DEF,k))return SET_DEF[k];
  if(k==='formula.categories'){var fc=[];try{fc=JSON.parse(localStorage.getItem('bravo_formula_categories')||'[]')||[]}catch(e){}return fc}
  return undefined}
if(res==='settings'&&(m==='PUT'||m==='POST')){var sb={};try{sb=JSON.parse(o.body)}catch(e){}
  if(sb.key){var st2=demoSettingsLoad();st2[sb.key]=sb.value;demoSettingsSave(st2);
    if(sb.key==='accounting_mode'){ACCMODE=(sb.value==='full'?'full':'simple');try{localStorage.setItem('bravo_demo_accounting_mode',ACCMODE)}catch(e){}}}
  return Promise.resolve(J({ok:true,success:true,values:sb.key?(function(){var v={};v[sb.key]=demoSettingValue(sb.key);return v})():{}}));}
if(m!=='GET'&&!(m==='POST'&&(path.indexOf('accounting/journal')===0||path.indexOf('accounting/opening')===0)))return Promise.resolve(J({ok:true,success:true}));
/* DEMO-404: كيانات مفيهاش داتا في المعاينة ترجع غير موجود بدل سجل فاضي */
/* DEMO-404-REMOVED: كل endpoint مش معروف يرجّع فاضي بدل 404 */
if(res==='settings'){var k=(new URL(p,location.origin)).searchParams.get('key');var vv={};if(k){var sv=demoSettingValue(k);if(sv!==undefined)vv[k]=sv}return Promise.resolve(J({ok:true,values:vv}));}
if(path.indexOf('accounting/')===0){
  /* DEMO-ACC: دفتر واحد لكل التقارير — الأرقام مشتقة من نفس السطور، والفلاتر بتحترم التاريخ */
  var ASEED=[['1000','الأصول','asset','debit',null,null,false],['1100','النقدية والبنوك','asset','debit','1000',null,false],['1110','الصندوق','asset','debit','1100','cash',true],['1120','البنك','asset','debit','1100','bank',true],['1130','المحافظ الإلكترونية','asset','debit','1100','wallet',true],['1200','العملاء','asset','debit','1000','ar_customers',true],['1300','المخزون','asset','debit','1000',null,false],['1310','مخزون منتجات تامة','asset','debit','1300','inv_product',true],['1320','مخزون خامات','asset','debit','1300','inv_raw',true],['1330','مخزون عبوات','asset','debit','1300','inv_packaging',true],['2000','الخصوم','liability','credit',null,null,false],['2100','الموردون','liability','credit','2000','ap_suppliers',true],['2200','ضريبة مبيعات مستحقة','liability','credit','2000','tax_payable',true],['3000','حقوق الملكية','equity','credit',null,null,false],['3100','رأس المال','equity','credit','3000','capital',true],['3900','أرصدة افتتاحية','equity','credit','3000','opening_equity',true],['4000','الإيرادات','revenue','credit',null,null,false],['4100','المبيعات','revenue','credit','4000','sales',true],['4200','مردودات المبيعات','revenue','debit','4000','sales_returns',true],['5000','التكاليف والمصروفات','expense','debit',null,null,false],['5100','تكلفة البضاعة المباعة','expense','debit','5000','cogs',true],['5200','مصروفات التشغيل','expense','debit','5000',null,false],['5290','مصروفات متنوعة','expense','debit','5200','expense_misc',true]];
  var AC={};ASEED.forEach(function(r){AC[r[0]]={code:r[0],name:{ar:r[1]},type:r[2],nb:r[3],parent:r[4],key:r[5],postable:r[6]}});
  function p2(n){return (n<10?'0':'')+n}
  function todayISO(){var d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
  var TODAY=todayISO();
  function r2(x){return Math.round((Number(x)||0)*100)/100}
  function mk(n,date,desc,src,ls){return {id:'demo-je-'+n,entryNumber:'JE-2026-'+String(n).padStart(6,'0'),entryDate:date,description:desc,sourceType:src,status:'posted',lines:ls.map(function(l,i){return {id:'l'+n+'-'+(i+1),lineNo:i+1,accountCode:l[0],accountName:AC[l[0]].name,debit:Number(l[1]||0).toFixed(2),credit:Number(l[2]||0).toFixed(2),description:desc}})}}

  function demoLedgerSeed(){return [
    mk(1,'2026-02-10','استلام مشتريات GRN-2044','goods_receipt',[['1310',2500,0],['2100',0,2500]]),
    mk(2,'2026-03-15','فاتورة بيع FRM-9101','invoice',[['1200',1140,0],['4100',0,1000],['2200',0,140],['5100',600,0],['1310',0,600]]),
    mk(3,'2026-04-05','دفعة فاتورة FRM-9101','invoice_payment',[['1110',400,0],['1200',0,400]]),
    mk(4,'2026-05-20','مصروف كهرباء','expense',[['5290',350,0],['1110',0,350]])
  ]}
  function demoLedgerLoad(){
    try{var raw=window.sessionStorage&&sessionStorage.getItem('bravo_demo_ledger');if(raw){var arr=JSON.parse(raw);if(arr&&arr.length)return arr}}catch(e){}
    return demoLedgerSeed();
  }
  function demoLedgerSave(){try{if(window.sessionStorage)sessionStorage.setItem('bravo_demo_ledger',JSON.stringify(LD))}catch(e){}}
  window.__demoLedger=window.__demoLedger||demoLedgerLoad();
  var LD=window.__demoLedger;
  function accSum(code,from,to){var d=0,c=0;LD.forEach(function(e){if((from&&e.entryDate<from)||(to&&e.entryDate>to))return;(e.lines||[]).forEach(function(l){if(l.accountCode!==code)return;d+=Number(l.debit||0);c+=Number(l.credit||0)})});return {d:r2(d),c:r2(c)}}
  function accBal(code,asOf){var s=accSum(code,null,asOf);return (AC[code]&&AC[code].nb==='credit')?r2(s.c-s.d):r2(s.d-s.c)}
  function typeSum(type,from,to){var t=0;Object.keys(AC).forEach(function(k){if(AC[k].type!==type||!AC[k].postable)return;var s=accSum(k,from,to);t+=AC[k].nb==='credit'?(s.c-s.d):(s.d-s.c)});return r2(t)}
  var AGING_C=[{name:'شركة النور للتجارة',due:'2026-11-10',amt:400},{name:'شركة النور للتجارة',due:'2026-10-20',amt:200},{name:'مؤسسة الأمل',due:'2026-11-25',amt:140}];
  var AGING_S=[{name:{ar:'مورد الخامات'},due:'2026-03-05',amt:1600},{name:{ar:'شركة العبوات'},due:'2026-04-20',amt:900}];
  function agingRows(src,asOf,label){var o={};src.forEach(function(it){if(asOf&&it.due>asOf)return;var days=Math.round((new Date(asOf+'T00:00:00')-new Date(it.due+'T00:00:00'))/864e5);var k=days<=30?'b0_30':days<=60?'b31_60':days<=90?'b61_90':'b90p';var nm=typeof it.name==='string'?it.name:it.name.ar;o[nm]=o[nm]||{name:it.name,b0_30:0,b31_60:0,b61_90:0,b90p:0};o[nm][k]+=it.amt});return Object.keys(o).map(function(k){var r=o[k];r.total=r2(r.b0_30+r.b31_60+r.b61_90+r.b90p);r.b0_30=r2(r.b0_30);r.b31_60=r2(r.b31_60);r.b61_90=r2(r.b61_90);r.b90p=r2(r.b90p);r.id=k;return r})}
  if(path.indexOf('accounting/journal')===0){
    if(m==='POST'){
      var mb={};try{mb=JSON.parse(o.body)}catch(e){}
      var ls=mb.lines||[];var err=null;var md=0,mc=0;
      if(!ls.length||ls.length<2)err='القيد لازم يكون فيه سطرين على الأقل';
      var dt=String(mb.entryDate||'');
      if(!err&&!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dt))err='تاريخ القيد مطلوب بصيغة YYYY-MM-DD';
      if(!err&&dt>TODAY)err='مش مسموح بقيد بتاريخ مستقبلي ('+dt+')';
      ls.forEach(function(l){
        var dv=Number(l&&l.debit||0),cv=Number(l&&l.credit||0);
        if(!isFinite(dv)||!isFinite(cv)){err=err||'فيه مبلغ غير رقمي';return}
        if(dv<0||cv<0){err=err||'المبلغ السالب مش مسموح';return}
        if(dv>0&&cv>0){err=err||'السطر ماينفعش يكون مدين ودائن في نفس الوقت';return}
        if(dv===0&&cv===0){err=err||'كل سطر لازم يكون فيه مدين أو دائن أكبر من صفر';return}
        var a=AC[String(l.accountCode||'')];
        if(!a){err=err||('حساب غير موجود: '+(l.accountCode||'—'));return}
        if(!a.postable){err=err||('مش مسموح بالترحيل على حساب أب: '+a.code+' — '+a.name.ar);return}
        md+=dv;mc+=cv;
      });
      if(!err&&Math.abs(md-mc)>0.005)err='القيد غير متوازن: مدين '+md.toFixed(2)+' ودائن '+mc.toFixed(2);
      if(err)return Promise.resolve(J({success:false,error:err},400));
      var num=LD.length+1;
      var ne=mk(num,dt,mb.description||'قيد يدوي','manual',ls.map(function(l){return [String(l.accountCode),Number(l.debit||0),Number(l.credit||0)]}));
      ne.manual=true;LD.unshift(ne);demoLedgerSave();
      return Promise.resolve(J({success:true,data:{entryId:ne.id,entryNumber:ne.entryNumber},message:'تم حفظ القيد'}));
    }
    var jid=url.searchParams.get('id');
    if(jid){var fe=LD.filter(function(e){return e.id===jid})[0];if(!fe)return Promise.resolve(J({success:false,error:'القيد غير موجود'},404));return Promise.resolve(J({success:true,data:{entry:fe,lines:fe.lines}}))}
    var jrows=LD.slice().sort(function(a,b){return a.entryDate<b.entryDate?1:a.entryDate>b.entryDate?-1:0}).map(function(e){var td=0,tc=0;(e.lines||[]).forEach(function(l){td+=Number(l.debit||0);tc+=Number(l.credit||0)});return {id:e.id,entryNumber:e.entryNumber,entryDate:e.entryDate,description:e.description,sourceType:e.sourceType,status:e.status,totalDebit:td.toFixed(2),totalCredit:tc.toFixed(2),lines:(e.lines||[]).length}});
    return Promise.resolve(J({success:true,data:jrows}));
  }
  if(path.indexOf('accounting/ledger')===0){
    var acc=url.searchParams.get('account')||'ar_customers';
    var code=Object.keys(AC).filter(function(k){return AC[k].key===acc})[0]||'1200';
    var from=url.searchParams.get('from')||'',to=url.searchParams.get('to')||TODAY;
    var op={d:0,c:0};if(from){LD.forEach(function(e){if(e.entryDate>=from)return;(e.lines||[]).forEach(function(l){if(l.accountCode!==code)return;op.d+=Number(l.debit||0);op.c+=Number(l.credit||0)})});op.d=r2(op.d);op.c=r2(op.c)}
    var opBal=AC[code].nb==='credit'?r2(op.c-op.d):r2(op.d-op.c);
    var run=opBal;var lrows=[];
    LD.slice().sort(function(a,b){return a.entryDate<b.entryDate?-1:1}).forEach(function(e){if(from&&e.entryDate<from)return;if(e.entryDate>to)return;(e.lines||[]).forEach(function(l){if(l.accountCode!==code)return;run=AC[code].nb==='credit'?r2(run-Number(l.credit||0)+Number(l.debit||0)):r2(run+Number(l.debit||0)-Number(l.credit||0));lrows.push({entryDate:e.entryDate,entryNumber:e.entryNumber,description:l.description||e.description,debit:l.debit,credit:l.credit,balance:run.toFixed(2),status:e.status})})});
    return Promise.resolve(J({success:true,data:{account:{code:code,name:AC[code].name,normalBalance:AC[code].nb},opening:{d:op.d.toFixed(2),c:op.c.toFixed(2),balance:opBal.toFixed(2)},rows:lrows,closing:run.toFixed(2)}}));
  }
  if(path.indexOf('accounting/trial-balance')===0){
    var asOf=url.searchParams.get('asOf')||TODAY;var tbrows=[];var td=0,tc=0;
    Object.keys(AC).forEach(function(k){var s=accSum(k,null,asOf);if(s.d===0&&s.c===0)return;td+=s.d;tc+=s.c;tbrows.push({code:AC[k].code,name:AC[k].name,type:AC[k].type,d:s.d.toFixed(2),c:s.c.toFixed(2)})});
    tbrows.sort(function(a,b){return a.code<b.code?-1:1});
    return Promise.resolve(J({success:true,data:{asOf:asOf,rows:tbrows,totals:{debit:r2(td).toFixed(2),credit:r2(tc).toFixed(2)},balanced:Math.abs(td-tc)<0.005}}));
  }
  if(path.indexOf('accounting/income-statement')===0){
    var ifrom=url.searchParams.get('from')||'2026-01-01',ito=url.searchParams.get('to')||TODAY;
    var ns=typeSum('revenue',ifrom,ito);var exTot=typeSum('expense',ifrom,ito);var s5=accSum('5100',ifrom,ito);var cogs=r2(s5.d-s5.c);var opex=r2(exTot-cogs);var gp=r2(ns-cogs);
    return Promise.resolve(J({success:true,data:{from:ifrom,to:ito,totals:{netSales:ns.toFixed(2),grossProfit:gp.toFixed(2),operatingExpenses:opex.toFixed(2),netProfit:r2(gp-opex).toFixed(2)}}}));
  }
  if(path.indexOf('accounting/balance-sheet')===0){
    var basOf=url.searchParams.get('asOf')||TODAY;
    var A=typeSum('asset',null,basOf),Lb=typeSum('liability',null,basOf),E=typeSum('equity',null,basOf);
    var P=r2(typeSum('revenue',null,basOf)-typeSum('expense',null,basOf));
    return Promise.resolve(J({success:true,data:{asOf:basOf,assets:A.toFixed(2),liabilities:Lb.toFixed(2),equity:E.toFixed(2),profit:P.toFixed(2),totalRight:r2(Lb+E+P).toFixed(2),balanced:Math.abs(A-(Lb+E+P))<0.005}}));
  }
  if(path.indexOf('accounting/aging')===0){
    var aasOf=url.searchParams.get('asOf')||TODAY;
    if(url.searchParams.get('party')==='supplier'){
      var sr=agingRows(AGING_S,aasOf);var st=r2(sr.reduce(function(s,r){return s+r.total},0));var apb=accBal('2100',aasOf);
      if(Math.abs(st-apb)>0.005)sr.push({id:'adj',name:{ar:'غير مخصص'},b0_30:r2(apb-st),b31_60:0,b61_90:0,b90p:0,total:r2(apb-st)});
      return Promise.resolve(J({success:true,data:{estimated:true,asOf:aasOf,rows:sr}}));
    }
    var cr=agingRows(AGING_C,aasOf);var ct=r2(cr.reduce(function(s,r){return s+r.total},0));var arb=accBal('1200',aasOf);
    if(Math.abs(ct-arb)>0.005)cr.push({id:'adj',name:{ar:'غير مخصص'},b0_30:r2(arb-ct),b31_60:0,b61_90:0,b90p:0,total:r2(arb-ct)});
    return Promise.resolve(J({success:true,data:{asOf:aasOf,rows:cr}}));
  }
  if(path.indexOf('accounting/opening')===0){
    var arb2=accBal('1200',TODAY),apb2=accBal('2100',TODAY);
    if(m==='POST'){
      var prior=LD.filter(function(e){return e.sourceType==='opening'})[0];if(prior)return Promise.resolve(J({success:true,data:{entryId:prior.id,entryNumber:prior.entryNumber,totalDebit:r2(prior.lines.reduce(function(a,l){return a+Number(l.debit||0)},0)).toFixed(2),totalCredit:r2(prior.lines.reduce(function(a,l){return a+Number(l.credit||0)},0)).toFixed(2),alreadyPosted:true},message:'الأرصدة الافتتاحية مرحّلة بالفعل في القيد '+prior.entryNumber}));
      var ob={};try{ob=JSON.parse(o.body)}catch(e){}
      if(['cash','bank','wallet'].some(function(k){return !isFinite(Number(ob[k]||0))||Number(ob[k]||0)<0}))return Promise.resolve(J({success:false,error:'المبالغ لازم تكون أرقام غير سالبة'},400));
      var cv=function(x){var n=Number(x||0);return isFinite(n)&&n>0?r2(n):0};
      var ocash=cv(ob.cash),obank=cv(ob.bank),owallet=cv(ob.wallet);
      var oinv=0; /* demo inventory is already posted in the seed ledger */
      var odr=r2(ocash+obank+owallet+oinv);
      if(odr<=0)return Promise.resolve(J({success:false,error:'مفيش أرصدة تدخل في القيد الافتتاحي — اكتب مبلغ في الصندوق أو البنك أو المحفظة'},400));
      var ols=[];
      if(ocash>0)ols.push(['1110',ocash,0]);
      if(obank>0)ols.push(['1120',obank,0]);
      if(owallet>0)ols.push(['1130',owallet,0]);
      if(oinv>0)ols.push(['1310',oinv,0]);
      ols.push(['3900',0,odr]);
      var one=mk(LD.length+1,TODAY,'أرصدة افتتاحية','opening',ols);LD.unshift(one);
      window.__demoOpeningPosted=one.entryNumber;try{if(window.sessionStorage)sessionStorage.setItem('bravo_demo_opening',one.entryNumber)}catch(e){}demoLedgerSave();
      return Promise.resolve(J({success:true,data:{entryId:one.id,entryNumber:one.entryNumber,totalDebit:odr.toFixed(2),totalCredit:odr.toFixed(2)},message:'تم ترحيل الأرصدة الافتتاحية'}));
    }
    return Promise.resolve(J({success:true,data:{ar:{total:'0.00',rows:[{id:'c1',name:'شركة النور للتجارة',balance:arb2.toFixed(2),inGl:arb2.toFixed(2),opening:'0.00'}]},ap:{total:'0.00',rows:[{id:'s1',name:'مورد الخامات',balance:apb2.toFixed(2),inGl:apb2.toFixed(2),opening:'0.00'}]},inventory:{products:'0.00',raw:'0.00',packaging:'0.00',total:'0.00'},alreadyPosted:(function(){var e=LD.filter(function(e){return e.sourceType==='opening'})[0];return e?{id:e.id,entryNumber:e.entryNumber,entryDate:e.entryDate}:null})()}}));
  }
  if(path.indexOf('accounting/accounts')===0){
    var casOf=url.searchParams.get('asOf')||TODAY;var M={},RT=[];
    ASEED.forEach(function(r){M[r[0]]={id:r[0],code:r[0],name:{ar:r[1]},type:r[2],normalBalance:r[3],isPostable:r[6],isSystem:true,systemKey:r[5],balance:r[6]?accBal(r[0],casOf):0,children:[]}});
    ASEED.forEach(function(r){if(r[4]&&M[r[4]])M[r[4]].children.push(M[r[0]]);else RT.push(M[r[0]])});
    function roll(n){if(n.children.length){var t=0;n.children.forEach(function(c){t+=roll(c)});n.balance=r2(t);return t}return n.balance}
    RT.forEach(roll);
    function out(n){return {id:n.id,code:n.code,name:n.name.ar,type:n.type,normalBalance:n.normalBalance,isPostable:n.isPostable,isSystem:true,systemKey:n.systemKey,balance:Number(n.balance).toFixed(2),children:n.children.map(out)}}
    return Promise.resolve(J({success:true,data:{asOf:casOf,roots:RT.map(out),totals:{ar:accBal('1200',casOf).toFixed(2),ap:accBal('2100',casOf).toFixed(2),arSubledger:accBal('1200',casOf).toFixed(2),apSubledger:accBal('2100',casOf).toFixed(2)}}}));
  }
}
return Promise.resolve(J({ok:true,success:true,values:{},data:[],items:[],results:[],rows:[],total:0}))}
return of.apply(this,arguments)};
})();
