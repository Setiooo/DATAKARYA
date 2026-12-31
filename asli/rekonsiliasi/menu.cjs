'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
process.chdir(__dirname);
const app={};vm.createContext(app);
const html=fs.readFileSync('v21/Index.html','utf8');
vm.runInContext(fs.readFileSync('v21/Code.gs','utf8')+'\n'+html.slice(html.indexOf('function reviewCandidates('),html.indexOf('function title('))+'\n'+html.slice(html.indexOf('function csv('),html.indexOf('</script>')),app);
const results=['skenario,kanal_jual_1,kanal_jual_2,referensi_sah,baris,alarm_palsu_v21,alarm_palsu_templat_tambahan'];
for(const [caseName,pos,expected] of [['satu_kanal',60,0],['satu_berbeda',59,60],['dua_kanal',30,60]]){
 const rows=[];
 for(let i=1;i<=60;i++) for(const type of ['SALE','PAYMENT']){
  const reference='M'+String(i).padStart(2,'0');
  rows.push({id:type.slice(0,1)+i,date:'2026-12-03',channel:type==='PAYMENT'?'QRIS':i<=pos?'POS':'Marketplace',type,reference,amount:26000,note:''});
 }
 const hdr=Object.keys(rows[0]);
 const csv=hdr.join(',')+'\n'+rows.map(r=>hdr.map(k=>app.csv(r[k])).join(',')).join('\n')+'\n';
 fs.writeFileSync(caseName+'.csv',csv);
 const parsed=app.parseCsv(csv);parsed.forEach(x=>app.transaction_(x));const refs=app.summary(parsed).refs;
 const sales=rows.filter(x=>x.type==='SALE');
 let flagged=0,baseline=0,detail=['reference,valid,v21,templat_tambahan'];
 for(const [id,v] of Object.entries(refs)){
  const order=sales.filter(t=>t.reference===id);
  const payment=rows.filter(t=>t.reference===id&&t.type==='PAYMENT');
  assert.equal(order.length,1);assert.equal(payment.length,1);assert.equal(order[0].amount,payment[0].amount);
  const alert=Number(v.sale!==v.pay||!!v.check);
  const rule=Number(order[0].amount!==payment[0].amount||order.length>1||order.some(x=>sales.some(y=>x.channel!==y.channel&&x.date===y.date&&x.amount===y.amount)));
  flagged+=alert;baseline+=rule;detail.push([id,1,alert,rule].join(','));
 }
 assert.equal(Object.keys(refs).length,60);assert.equal(flagged,expected);assert.equal(baseline,expected);
 fs.writeFileSync('hasil_'+caseName+'.csv',detail.join('\n')+'\n');
 results.push([caseName,pos,60-pos,60,rows.length,flagged,baseline].join(','));
}
console.log(results.join('\n'));fs.writeFileSync('ringkasan_menu.csv',results.join('\n')+'\n');
