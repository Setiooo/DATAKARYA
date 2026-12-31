"""Verifikasi DATAKARYA secara lokal. Keluaran permanen bersifat opsional."""
import argparse
import csv
import hashlib
import io
import json
import platform
import shutil
import subprocess
import tempfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "asli" / "rekonsiliasi"
EARLY = ROOT / "asli" / "awal"
METHODS = ("templat", "v2", "v21", "templat_plus")
MENU = ("satu_kanal", "satu_berbeda", "dua_kanal")


def equal(value, expected, name):
    if value != expected:
        raise ValueError(f"{name} tidak sesuai. Diperoleh {value!r}, acuan {expected!r}")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check_manifest():
    lines = (ROOT / "dokumen/asli.sha256").read_text().splitlines()
    expected = {name: h for h, name in (line.split("  ", 1) for line in lines)}
    paths = sorted(p for p in (ROOT / "asli").rglob("*") if p.is_file())
    equal(len(paths), 33, "Jumlah berkas asli")
    equal([p.relative_to(ROOT).as_posix() for p in paths], sorted(expected), "Daftar asli")
    for name, h in expected.items():
        equal(digest((ROOT / name).read_bytes()), h, name)
    for p in EARLY.rglob("*"):
        if p.is_file() and p.name not in ("BACA.txt", "alur.cjs", "hasil-uji.txt"):
            equal((SOURCE / p.relative_to(EARLY)).read_bytes() == p.read_bytes(), True, p.name)
    print("OK | 33 berkas asli dan kesamaan sumber inti")


def node(*args, cwd=ROOT):
    return subprocess.run(["node", *args], cwd=cwd, check=True,
                          stdout=subprocess.PIPE, timeout=30).stdout


def replay(folder):
    # Mulai tanpa keluaran agar file lama tidak dapat membuat uji lulus semu.
    programs = ["uji.cjs", "alur.cjs"]
    outputs = ["transaksi100.csv", "hasil.csv"]
    if folder == SOURCE:
        programs.append("menu.cjs")
        outputs += ["ringkasan_menu.csv"] + [f"{prefix}{m}.csv"
                                           for m in MENU for prefix in ("", "hasil_")]
    with tempfile.TemporaryDirectory() as d:
        work = Path(d)
        for version in ("v2", "v21"):
            shutil.copytree(folder / version, work / version)
        log = b""
        for name in programs:
            shutil.copyfile(folder / name, work / name)
            log += node(name, cwd=work)
        (work / "hasil-uji.txt").write_bytes(log)
        comparisons = []
        for name in outputs + ["hasil-uji.txt"]:
            data = (work / name).read_bytes()
            equal(data == (folder / name).read_bytes(), True, f"{folder.name}/{name}")
            comparisons.append([folder.name, name, len(data), digest(data), "identik"])
        print(f"OK | {folder.name} | {len(comparisons)} keluaran identik byte demi byte")
        return comparisons, log


def records(path):
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def to_csv(rows):
    buf = io.StringIO()
    csv.writer(buf, lineterminator="\n").writerows(rows)
    return buf.getvalue().encode()


def to_json(obj):
    return (json.dumps(obj, indent=2, ensure_ascii=False) + "\n").encode()


def evaluate(app):
    rows = records(SOURCE / "transaksi100.csv")
    saved = records(SOURCE / "hasil.csv")
    key = records(ROOT / "ekstrak/kunci_jawaban.csv")
    refs = [f"K{n:02}" for n in range(1, 41)]
    equal([x["id"] for x in rows], [f"T{i}" for i in range(1, 101)], "ID dan urutan")
    observed = Counter(x["type"] for x in rows)
    printed = {"SALE":45, "PAYMENT":50, "FEE":5}  # Lampiran 1, tepat di bawah Tabel 2
    equal(observed, {"SALE":50, "PAYMENT":45, "FEE":5}, "Jenis menurut kedua arsip")
    comparison = [["jenis","esai","arsip","arsip_dikurangi_esai"]]
    for kind, number in printed.items():
        comparison.append([kind, number, observed[kind], observed[kind]-number])
    if observed != printed:
        print("CATATAN | SALE/PAYMENT/FEE: esai 45/50/5, CSV asli 50/45/5")
    equal(sorted({x["reference"] for x in rows}), refs, "Referensi")
    equal([x["ref"] for x in saved], refs, "Hasil asli")
    equal(key, [{k: x[k] for k in ("ref","kasus","perlu_diperiksa")} for x in saved],
          "Ekstraksi kunci")
    equal([int(x["perlu_diperiksa"]) for x in key], [1]*23 + [0]*17, "Kunci uji.cjs")
    amounts = Counter()
    for x in rows:
        amounts[x["type"]] += int(x["amount"])
    equal(amounts, {"SALE":1871000, "PAYMENT":1751000, "FEE":5000}, "Total nominal")
    sales = [x for x in rows if x["type"] == "SALE"]
    # Generator menetapkan satu pesanan per referensi sebelum menambah salinan.
    # Ini acuan khusus fixture, bukan instruksi penghapusan penjualan di lapangan.
    expected = 0
    counts = {m:Counter() for m in METHODS}
    detail = [["ref","kasus","kunci","jual_acuan","jual_tercatat","bayar","fee",
               "selisih","templat","v2","v21","templat_plus","hasil_v2","hasil_v21"]]
    for gold, original in zip(key, saved):
        ref, y = gold["ref"], int(gold["perlu_diperiksa"])
        group = [x for x in rows if x["reference"] == ref]
        orders = [x for x in group if x["type"] == "SALE"]
        base = int(orders[0]["amount"])
        expected += base
        def total(kind):
            return sum(int(x["amount"]) for x in group if x["type"] == kind)
        sale, pay, fee = map(total, ("SALE", "PAYMENT", "FEE"))
        cross = any(x["date"] == z["date"] and x["amount"] == z["amount"]
                    and x["channel"] != z["channel"] for x in orders for z in sales)
        basic, plus = sale != pay, sale != pay or len(orders) > 1 or cross
        flags = {"templat":int(basic), "templat_plus":int(plus)}
        for v in ("v2","v21"):
            obj = app[v]["utama"]["refs"][ref]
            equal((obj["sale"], obj["pay"]), (sale,pay), f"{v}/{ref}")
            flags[v] = int(obj["sale"] != obj["pay"] or obj.get("check",False))
        labels = {}
        for m in METHODS:
            equal(flags[m], int(original[m]), f"Keputusan {m}/{ref}")
            labels[m] = (("TN","FP"),("FN","TP"))[y][flags[m]]
            counts[m][labels[m]] += 1
        detail.append([ref,gold["kasus"],y,base,sale,pay,fee,sale-pay,
                       *(flags[m] for m in METHODS),labels["v2"],labels["v21"]])
    equal(expected, 1616000, "Omzet acuan")
    for v in ("v2","v21"):
        s = app[v]["utama"]
        equal((len(s["refs"]), s["net"], s["net"]-expected, s["matched"]),
              (40,1871000,255000,26 if v=="v2" else 17), v)
    metrics = [["metode","TP","FN","FP","TN","ditandai","presisi_persen",
                "sensitivitas_persen","alarm_palsu_dari_sah_persen"]]
    for m in METHODS:
        tp,fn,fp,tn = [counts[m][k] for k in ("TP","FN","FP","TN")]
        target = (14,9,0,17) if m in METHODS[:2] else (19,4,4,13)
        equal((tp,fn,fp,tn), target, "Tabel 2 " + m)
        metrics.append([m,tp,fn,fp,tn,tp+fp,round(100*tp/(tp+fp),2),
                        round(100*tp/(tp+fn),2),round(100*fp/(fp+tn),2)])
        print(f"OK | {m:13} TP={tp} FN={fn} FP={fp} TN={tn}")
    print("OK | Omzet acuan 1616000, tercatat 1871000, lebih 255000")
    return {"komposisi_vs_esai.csv":to_csv(comparison),
            "per_referensi.csv":to_csv(detail), "metrik.csv":to_csv(metrics),
            "kasus_dan_izin.json":to_json({v:{k:x for k,x in data.items() if k!="utama"}
                                           for v,data in app.items()})}


def reproduce():
    check_manifest()
    print("Python", platform.python_version(), "| Node.js", node("-v").decode().strip())
    files = {}
    checks = [["arsip","berkas","byte","sha256_ulang","vs_asli"]]
    for folder in (EARLY, SOURCE):
        matches, log = replay(folder)
        checks.extend(matches)
        files[f"log_{folder.name}.txt"] = log
    files["perbandingan.csv"] = to_csv(checks)
    # Pemeriksaan terpisah atas CSV contoh, di luar kode JavaScript aplikasi.
    example = Counter()
    for row in records(SOURCE / "contoh_nasi_kotak.csv"):
        example[row["type"]] += int(row["amount"])
    equal(example, {"SALE":100000, "PAYMENT":100000, "COGS":60000}, "Nasi kotak")
    equal(example["SALE"]-example["COGS"], 40000, "Laba nasi kotak")
    app = json.loads(node("rekonstruksi/tambahan.cjs"))
    files.update(evaluate(app))
    print("OK | Empat kasus, kontrol tanpa FEE dan simulasi izin pada dua versi")
    return files


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Periksa bukti DATAKARYA")
    parser.add_argument("--simpan", action="store_true", help="Simpan hasil baru di hasil-lokal/")
    args = parser.parse_args()
    outputs = reproduce()
    for filename, data in outputs.items():
        equal(data == (ROOT / "ulang" / filename).read_bytes(), True, "Hasil ulang " + filename)
    if args.simpan:
        out = ROOT / "hasil-lokal"
        out.mkdir(exist_ok=False)
        for filename, data in outputs.items():
            (out / filename).write_bytes(data)
    print("LULUS | Reproduksi lokal sesuai arsip. Komposisi di esai berbeda.")
