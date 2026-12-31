// Pemeriksaan baru. Baca langsung data yang disimpan, tanpa generator uji.cjs.
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const dir = path.resolve(__dirname, '../asli/rekonsiliasi');
const read = name => fs.readFileSync(path.join(dir, name), 'utf8');
function cut(s, from, to) {
  const begin = s.indexOf(from), end = s.indexOf(to, begin);
  assert.ok(begin >= 0 && end > begin, from);
  return s.slice(begin, end);
}
function load(version) {
  const html = read(version + '/Index.html');
  const app = vm.createContext({});
  const start = version === 'v2' ? 'function summary(' : 'function reviewCandidates(';
  vm.runInContext([read(version + '/Code.gs'), cut(html, start, 'function title('),
    cut(html, 'function csv(', '</script>')].join('\n'), app);
  return app;
}
function consent(version) {
  // Gunakan tiruan Sheets dan Session dari alur.cjs. UUID khusus uji ini.
  const init = cut(read('alur.cjs'), 'const users=', 'const html=');
  const app = vm.createContext({structuredClone, Utilities: {getUuid: ()=>'IZIN-UJI'}});
  vm.runInContext(init + '\nObject.assign(globalThis,c);\n' + read(version+'/Code.gs'), app);
  app.registerBusiness({name:'Warung uji', sector:'Kuliner', city:'Kota uji'});
  const input = {recipient:'Penerima simulasi', purpose:'Uji lokal', scope:'Ringkasan',
                 expires:'2027-01-31'};
  assert.throws(()=>app.saveConsent({...input, recipient:''}), /Penerima/);
  assert.equal(app.getState().consent.length, 0);
  app.saveConsent(input);
  const record = app.getState().consent[0];
  assert.equal(record.status, 'ACTIVE');
  for (const field of Object.keys(input)) assert.equal(record[field], input[field]);
  app.revokeConsent(record.id);
  const st = app.getState();
  assert.equal(st.consent[0].status, 'REVOKED');
  for (const action of ['CONSENT_RECORD','REVOKE_CONSENT'])
    assert.ok(st.audit.some(row=>row.action===action && row.reference===record.id));
  return {penerima_kosong_ditolak:true, simpan:record.status, cabut:st.consent[0].status,
          dua_entri_audit_ditemukan:true};
}
const results = {};
for (const version of ['v2','v21']) {
  const app = load(version);
  function run(rows) {
    rows.forEach(x=>app.transaction_(x));
    return app.summary(rows);
  }
  const main = run(app.parseCsv(read('transaksi100.csv')));
  const base = app.parseCsv(read('contoh_nasi_kotak.csv'));
  const net = base.map(x=>x.type==='PAYMENT' ? {...x, amount:98000} : x);
  const fee = {...base[1], id:'F1', type:'FEE', amount:2000};
  const three = app.parseCsv(read('transaksi100.csv')).slice(0,3).map(x=>({...x, amount:100000}));
  const four = [three[0], {...three[1], amount:150000}, {...three[2], channel:'POS', amount:50000}];
  function check(rows, expected) {
    const s = run(rows), ref = s.refs.K01;
    const out = [s.net, s.pay, s.cost, s.profit, ref.sale-ref.pay, s.matched, !!ref.check];
    assert.deepEqual(out, expected);
    return {omzet:s.net, pembayaran:s.pay, biaya:s.cost, laba:s.profit,
            selisih:ref.sale-ref.pay, cocok:s.matched, periksa_duplikasi:!!ref.check};
  }
  const local = version==='v21';
  const cases = {
    asli_1:check(base,[100000,100000,60000,40000,0,1,false]),
    rekonstruksi_2_tanpa_fee:check(net,[100000,98000,60000,40000,2000,0,false]),
    rekonstruksi_2_dengan_fee:check([...net,fee],[100000,98000,62000,38000,2000,0,false]),
    dari_kode_3:check(three,[200000,100000,0,200000,100000,0,local]),
    dari_kode_4:check(four,[150000,150000,0,150000,0,local?0:1,local])
  };
  results[version] = {utama:main, contoh:cases, izin_tiruan:consent(version)};
}
console.log(JSON.stringify(results));
