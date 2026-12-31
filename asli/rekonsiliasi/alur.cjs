const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');process.chdir(__dirname);
for(const version of ['v2','v21']){
 const users={},db={};let user='a',n=0;
 const unpack=row=>row.values.map(cell=>Object.values(cell.userEnteredValue)[0]);
 const c={
  Session:{getActiveUser:()=>({getEmail:()=>user+'@example.invalid'})},
  PropertiesService:{getUserProperties:()=>({getProperty:k=>(users[user]||{})[k],setProperties:p=>{users[user]=p}})},
  LockService:{getUserLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},
  Sheets:{Spreadsheets:{
   create:({sheets})=>{const id='file'+(++n);db[id]={};for(const t of sheets)db[id][t.properties.title]=t.data[0].rowData.map(unpack);return {spreadsheetId:id}},
   Values:{get:(id,tab)=>({values:structuredClone(db[id][tab.split('!')[0]])})},
   batchUpdate:({requests},id)=>{for(const op of requests){
    if(op.appendCells){const t=op.appendCells;Object.values(db[id])[t.sheetId-1].push(...t.rows.map(unpack))}
    else{const t=op.updateCells,{sheetId,rowIndex,columnIndex}=t.start;Object.values(db[id])[sheetId-1][rowIndex][columnIndex]=unpack(t.rows[0])[0]}
   }}
  }}
 };
 const html=fs.readFileSync(version+'/Index.html','utf8');
 vm.createContext(c);vm.runInContext(fs.readFileSync(version+'/Code.gs','utf8')+'\n'+html.slice(html.indexOf('function csv('),html.indexOf('</script>')),c);
 const reg=name=>c.registerBusiness({name,sector:'Kuliner',city:'Mojokerto'});
 assert.equal(c.getState().registered,false);reg('Warung A');
 const input=c.parseCsv(fs.readFileSync('transaksi100.csv','utf8'));
 assert.equal(c.saveTransactions(input).added,100);assert.equal(c.saveTransactions(input).skipped,100);
 assert.throws(()=>c.saveTransactions([{...input[0],amount:555}]),/Konflik/);
 c.voidTransaction('POS','T1');let st=c.getState();
 const passport=JSON.parse(JSON.stringify({schema:'DATAKARYA/2',transactions:st.tx,profile:st.profile}));
 const cols=['id','date','channel','type','reference','amount','note'];
 const active=passport.transactions.filter(x=>x.status==='ACTIVE');
 const csv=cols.join(',')+'\n'+active.map(r=>cols.map(k=>c.csv(r[k])).join(',')).join('\n');
 assert.equal(c.parseCsv(csv).length,99);
 user='b';assert.equal(c.getState().registered,false);reg('Warung B');assert.equal(c.getState().tx.length,0);
 assert.notEqual(st.dbUrl,c.getState().dbUrl);
 // Pemindahan data rekaan secara disengaja untuk menguji pemulihan baris aktif.
 assert.equal(c.saveTransactions(active).added,99);assert.equal(c.saveTransactions(c.parseCsv(csv)).skipped,99);
 assert.equal(c.getState().tx.length,99);assert.equal(c.getState().profile.name,'Warung B');
 user='a';assert.equal(c.getState().tx.length,100);assert.equal(c.getState().tx[0].status,'VOID');
 assert.ok(c.getState().audit.some(r=>r.action==='VOID'&&r.reference==='T1'&&r.detail==='POS'));
 console.log(version,'OK. Penyimpanan dan dua identitas ditiru di memori. 100 baris, satu dibatalkan, 99 aktif dipulihkan.');
}
