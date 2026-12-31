// DATAKARYA v2.0 — deploy as USER_ACCESSING, signed-in Google users only.
const HEAD={
 Profile:['key','value'],
 Transactions:['id','date','channel','type','reference','amount','note','status','created_at'],
 Consent:['id','recipient','purpose','scope','expires','status','created_at'],
 Audit:['timestamp','action','reference','detail']
};
const CHANNELS=['QRIS','Marketplace','POS','Tunai','Manual'];
const TYPES=['SALE','PAYMENT','FEE','COGS','OPEX','REFUND'];
const MAX=5000;
function doGet(){return HtmlService.createHtmlOutputFromFile('Index').setTitle('DATAKARYA | Ruang Usaha').addMetaTag('viewport','width=device-width, initial-scale=1');}
function identity_(){
 const email=Session.getActiveUser().getEmail();
 if(!email)throw new Error('Masuk dengan akun Google dan izinkan identitas akun. Aplikasi wajib berjalan sebagai pengguna yang mengakses.');
 return email.toLowerCase();
}
function access_(){const email=identity_(),p=PropertiesService.getUserProperties();const id=p.getProperty('DK2_DB');if(!id)throw Error('Daftarkan usaha terlebih dahulu.');if(p.getProperty('DK2_OWNER')!==email)throw Error('Identitas akun tidak cocok.');return {id,email};}
function lock_(fn){identity_();const l=LockService.getUserLock();l.waitLock(20000);try{return fn();}finally{l.releaseLock();}}
function read_(id,tab){const out=Sheets.Spreadsheets.Values.get(id,tab+'!A1:Z',{valueRenderOption:'UNFORMATTED_VALUE'}).values||[];if(out.length===0||HEAD[tab].some((h,i)=>out[0][i]!==h))throw Error('Struktur database '+tab+' berubah. Pulihkan header tanpa menghapus data.');return out.slice(1);}
function cell_(v){return {userEnteredValue:typeof v==='number'?{numberValue:v}:{stringValue:String(v??'')}};}
function append_(sheetId,rows){return {appendCells:{sheetId,rows:rows.map(r=>({values:r.map(cell_)})),fields:'userEnteredValue'}};}
function change_(sheetId,rowIndex,colIndex,v){return {updateCells:{start:{sheetId,rowIndex,columnIndex:colIndex},rows:[{values:[cell_(v)]}],fields:'userEnteredValue'}};}
function now_(){return new Date().toISOString();}
function uid_(){return Utilities.getUuid();}
function safe_(v,max,label,required){const s=String(v??'').trim();if((required&&!s)||s.length>max||/[\u0000-\u001F]/.test(s))throw Error(label+' tidak valid.');return s;}
function profile_(x){return {name:safe_(x.name,100,'Nama usaha',true),sector:safe_(x.sector,70,'Sektor',true),city:safe_(x.city,80,'Kota',true)};}
function registerBusiness(input){return lock_(()=>{const email=identity_(),p=PropertiesService.getUserProperties();if(p.getProperty('DK2_DB'))throw Error('Usaha sudah terdaftar.');const x=profile_(input);
 const tabs=Object.keys(HEAD);const initial={Profile:[['name',x.name],['sector',x.sector],['city',x.city],['created_at',now_()]],Audit:[[now_(),'REGISTER','PROFILE','Usaha terdaftar']]};const sb=Sheets.Spreadsheets.create({properties:{title:'DATAKARYA — '+x.name,locale:'id_ID',timeZone:'Asia/Jakarta'},sheets:tabs.map((title,i)=>({properties:{sheetId:i+1,title,gridProperties:{rowCount:1000,columnCount:Math.max(10,HEAD[title].length),frozenRowCount:1}},data:[{startRow:0,startColumn:0,rowData:[{values:HEAD[title].map(h=>({userEnteredValue:{stringValue:h},userEnteredFormat:{backgroundColor:{red:.07,green:.27,blue:.20},textFormat:{bold:true,foregroundColor:{red:1,green:1,blue:1}}}}))},...(initial[title]||[]).map(r=>({values:r.map(cell_)}))]}]}))});
 const id=sb.spreadsheetId; p.setProperties({DK2_DB:id,DK2_OWNER:email});
 return getState();});}
function getState(){const email=identity_(),p=PropertiesService.getUserProperties(),id=p.getProperty('DK2_DB');if(!id)return {email,registered:false};access_();const profile=Object.fromEntries(read_(id,'Profile').map(r=>[r[0],r[1]]));const tx=read_(id,'Transactions').filter(r=>r[0]).map(r=>Object.fromEntries(HEAD.Transactions.map((h,i)=>[h,r[i]??''])));const consent=read_(id,'Consent').filter(r=>r[0]).map(r=>Object.fromEntries(HEAD.Consent.map((h,i)=>[h,r[i]??''])));const audit=read_(id,'Audit').slice(-100).reverse().map(r=>Object.fromEntries(HEAD.Audit.map((h,i)=>[h,r[i]??''])));return {email,registered:true,profile,tx,consent,audit,dbUrl:'https://docs.google.com/spreadsheets/d/'+id+'/edit'};}
function validDate_(v){const s=String(v||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||isNaN(Date.parse(s))||new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s)throw Error('Tanggal tidak valid.');return s;}
function transaction_(x){let id=safe_(x.id,100,'ID transaksi',false)||uid_();let date=validDate_(x.date),channel=safe_(x.channel,30,'Kanal',true),type=safe_(x.type,20,'Jenis',true),reference=safe_(x.reference,100,'Referensi',true),amount=Number(x.amount),note=safe_(x.note,240,'Catatan',false);if(!CHANNELS.includes(channel)||!TYPES.includes(type)||!Number.isSafeInteger(amount)||amount<=0||amount>1e12)throw Error('Kanal, jenis, atau nominal tidak valid.');return [id,date,channel,type,reference,amount,note,'ACTIVE',now_()];}
function saveTransactions(input){return lock_(()=>{const {id}=access_();if(!Array.isArray(input)||!input.length||input.length>500)throw Error('Maksimal 500 baris per impor.');const old=read_(id,'Transactions');if(old.length+input.length>MAX)throw Error('Batas pilot 5.000 baris. Ekspor data dan hubungi pengelola.');const keys=new Map(old.map(r=>[r[2]+'|'+r[0],r]));const out=[];let skipped=0;for(const x of input){const r=transaction_(x);const k=r[2]+'|'+r[0];const prev=keys.get(k);if(prev){if(prev.slice(0,7).map(String).join('\u001F')!==r.slice(0,7).map(String).join('\u001F'))throw Error('Konflik ID: '+r[0]);skipped++;continue;}keys.set(k,r);out.push(r);}if(out.length)Sheets.Spreadsheets.batchUpdate({requests:[append_(2,out),append_(4,[[now_(),'ADD_TRANSACTIONS',String(out.length),'Duplikat diabaikan: '+skipped]])]},id);return {added:out.length,skipped};});}
function voidTransaction(channel,txId){return lock_(()=>{const {id}=access_();const rows=read_(id,'Transactions');const i=rows.findIndex(r=>r[2]===channel&&r[0]===txId&&r[7]==='ACTIVE');if(i<0)throw Error('Transaksi aktif tidak ditemukan.');Sheets.Spreadsheets.batchUpdate({requests:[change_(2,i+1,7,'VOID'),append_(4,[[now_(),'VOID',txId,channel]])]},id);return true;});}
function saveConsent(x){return lock_(()=>{const {id}=access_();const r=[uid_(),safe_(x.recipient,100,'Penerima',true),safe_(x.purpose,180,'Tujuan',true),safe_(x.scope,100,'Cakupan',true),validDate_(x.expires),'ACTIVE',now_()];if(read_(id,'Consent').length>=1000)throw Error('Batas 1.000 catatan.');Sheets.Spreadsheets.batchUpdate({requests:[append_(3,[r]),append_(4,[[now_(),'CONSENT_RECORD',r[0],'Catatan izin lokal, bukan akses pihak ketiga']])]},id);return true;});}
function revokeConsent(cid){return lock_(()=>{const {id}=access_();const a=read_(id,'Consent'),i=a.findIndex(r=>r[0]===cid&&r[5]==='ACTIVE');if(i<0)throw Error('Catatan aktif tidak ditemukan.');Sheets.Spreadsheets.batchUpdate({requests:[change_(3,i+1,5,'REVOKED'),append_(4,[[now_(),'REVOKE_CONSENT',cid,'Catatan izin dicabut']])]},id);return true;});}
function updateProfile(input){return lock_(()=>{const {id}=access_(),x=profile_(input),rows=read_(id,'Profile'),req=[];Object.keys(x).forEach(k=>{const i=rows.findIndex(r=>r[0]===k);if(i<0)throw Error('Profil rusak.');req.push(change_(1,i+1,1,x[k]));});req.push(append_(4,[[now_(),'PROFILE_UPDATE','PROFILE','Profil diperbarui']]));Sheets.Spreadsheets.batchUpdate({requests:req},id);return true;});}
function logExport(format){return lock_(()=>{const {id}=access_();if(!['CSV','JSON'].includes(format))throw Error('Format tidak valid.');Sheets.Spreadsheets.batchUpdate({requests:[append_(4,[[now_(),'EXPORT',format,'Pengguna meminta ekspor data']])]},id);return true;});}
