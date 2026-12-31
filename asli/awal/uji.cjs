const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
process.chdir(__dirname);
function api(folder){
 const c={Utilities:{getUuid:()=> 'uuid'}};vm.createContext(c);
 const s=fs.readFileSync(folder+'/Index.html','utf8');
 vm.runInContext(fs.readFileSync(folder+'/Code.gs','utf8')+'\n'+s.slice(s.indexOf(folder==='v2'?'function summary(':'function reviewCandidates('),s.indexOf('function title('))+'\n'+s.slice(s.indexOf('function csv('),s.indexOf('</script>')),c);
 return c;
}
const a=api('v2'),b=api('v21'),rows=[],key=[];
function put(type,channel,reference,amount){rows.push({id:'T'+(rows.length+1),date:'2026-12-03',channel,type,reference,amount,note:''})}
const ref=i=>'K'+String(i).padStart(2,'0');
let expected=0;
for(let i=1;i<=40;i++){
 const r=ref(i),amt=20000+1000*((i>=16&&i<=19||i>=24&&i<=27)&&i%2?i-1:i);
 expected+=amt;
 let mark=i<=5?'Salinan jual':i<=10?'Salinan pasangan':i<=15?'Neto sebagai pembayaran':i<=19?'Tukar sama':i<=23?'Tukar beda':i<=27?'Sah identik lintas kanal':'Sah biasa';
 key.push([r,mark,i<=23?1:0]);
 put('SALE',i===25||i===27?'Marketplace':'POS',r,amt);
 put('PAYMENT','QRIS',i>=16&&i<=23?ref(i%2?i-1:i+1):r,i>=11&&i<=15?amt-1000:amt);
 if(i<=10)put('SALE','Marketplace',r,amt);
 if(i>=6&&i<=10)put('PAYMENT','QRIS',r,amt);
 if(i>=11&&i<=15)put('FEE','QRIS',r,1000);
}
assert.equal(rows.length,100);
const headers=Object.keys(rows[0]);
const csv=headers.join(',')+'\n'+rows.map(r=>headers.map(k=>a.csv(r[k])).join(',')).join('\n');
fs.writeFileSync('transaksi100.csv',csv+'\n');
function check(c){const input=c.parseCsv(csv);input.forEach(x=>c.transaction_(x));return c.summary(input)}
const av=check(a),bv=check(b);
const flag=(s,k)=>Number(s.refs[k].sale!==s.refs[k].pay||!!s.refs[k].check);
const output=key.map(([k,label,y])=>{
 const g=rows.filter(x=>x.reference===k),sales=g.filter(x=>x.type==='SALE');
 const sum=t=>g.reduce((v,x)=>v+(x.type===t?x.amount:0),0);
 const basic=Number(sum('SALE')!==sum('PAYMENT'));
 const extra=Number(!!basic||sales.length>1||sales.some(x=>rows.some(t=>t.type==='SALE'&&t.channel!==x.channel&&t.date===x.date&&t.amount===x.amount)));
 return [k,label,y,basic,flag(av,k),flag(bv,k),extra]
});
fs.writeFileSync('hasil.csv',['ref,kasus,perlu_diperiksa,templat,v2,v21,templat_plus',...output.map(x=>x.join(','))].join('\n')+'\n');
for(const i of [3,4,5,6]){
 const cf=[0,0,0,0];for(const r of output)cf[r[2]*2+r[i]]++;
 console.log(i,'TN,FP,FN,TP',cf);
}
console.log('Pendapatan acuan, v2, v21',expected,av.net,bv.net);
const t=[{...rows[0],amount:100000},{...rows[1],amount:100000},{...rows[2],amount:100000}];
console.log('Kasus 3',a.summary(t).matched,b.summary(t).refs.K01,b.summary(t).net);
t[2].amount=50000;t[2].channel='POS';t[1].amount=150000;
console.log('Kasus 4',a.summary(t).matched,b.summary(t).matched,b.summary(t).refs.K01);
