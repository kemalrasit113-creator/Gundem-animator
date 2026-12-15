"""Günlük sesli okuma: resmi kanun metinlerinden sıradaki 10 sayfayı kelimesi kelimesine seslendirir.

Kullanım: python oku.py <calisma_klasoru>   (kurulum.sh tarafından çağrılır)
Dipnotlar (değişiklik geçmişi) ve tablolar okunmaz; yalnızca kanunun asıl metni okunur.
"""
import json, re, subprocess, sys, pathlib
import pymupdf

HERE = pathlib.Path(__file__).resolve().parent
WORK = pathlib.Path(sys.argv[1])
SAYFA = 10
KELIME = 3200  # günlük üst sınır (~22 dk); yoğun yönetmelik sayfalarında 10 sayfadan önce durur
KITAPLAR = [  # kitabın kapağındaki sıra: (mevzuat kodu, ad)
    ("1.4.211", "Türk Silahlı Kuvvetleri İç Hizmet Kanunu"),
    ("7.5.5905", "Türk Silahlı Kuvvetleri İç Hizmet Yönetmeliği"),
    ("1.3.1632", "Askerî Ceza Kanunu"),
    ("1.5.6413", "Türk Silahlı Kuvvetleri Disiplin Kanunu"),
    ("1.5.926", "Türk Silahlı Kuvvetleri Personel Kanunu"),
    ("1.5.4678", "Sözleşmeli Subay ve Astsubaylar Hakkında Kanun"),
    ("7.5.11974", "Sözleşmeli Subay ve Astsubay Yönetmeliği"),
    ("1.5.3269", "Uzman Erbaş Kanunu"),
    ("7.5.9439", "Uzman Erbaş Yönetmeliği"),
    ("1.5.6191", "Sözleşmeli Erbaş ve Er Kanunu"),
    ("7.5.15029", "Sözleşmeli Erbaş ve Er Yönetmeliği"),
    ("7.5.5904", "Türk Silahlı Kuvvetleri İzin Yönetmeliği"),
    ("7.5.9704", "Subay ve Astsubay Atama Yönetmeliği"),
    ("1.5.4566", "Harp Okulları Kanunu"),
    ("1.5.4752", "Astsubay Meslek Yüksekokulları Kanunu"),
    ("7.5.15000", "Sanık Asker Kişiler İçin Avukatlık Ücretinin Ödeme Usul ve Esasları Hakkında Yönetmelik"),
    ("1.5.2577", "İdari Yargılama Usulü Kanunu"),
]
AYLAR = "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split()


def govde_boyutu(doc):
    import collections
    c = collections.Counter()
    for page in doc:
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                for s in l["spans"]:
                    c[round(s["size"], 1)] += len(s["text"])
    return c.most_common(1)[0][0]


def sayfa_metni(page, govde):
    paras = []
    for b in page.get_text("dict")["blocks"]:
        satirlar = []
        for l in b.get("lines", []):
            t = "".join(s["text"] for s in l["spans"] if s["size"] >= govde - 0.6)
            if t.strip():
                satirlar.append(t.strip())
        if satirlar:
            paras.append(" ".join(satirlar))
    return [p for p in paras if not re.fullmatch(r"\d+", p)]


def duzelt(t):
    t = re.sub(r"(\w)- (\w)", r"\1\2", t)
    t = t.replace("(…)", "").replace("(...)", "")
    t = re.sub(r"\b(\d{1,2})/(\d{1,2})/(\d{4})\b",
               lambda m: f"{int(m[1])} {AYLAR[int(m[2]) - 1]} {m[3]}" if 1 <= int(m[2]) <= 12 else m[0], t)
    t = re.sub(r"(\d+)\s*/\s*(\d+)\s*md\.", r"\1 sayılı Kanunun \2 nci maddesi", t)
    t = re.sub(r"(\d{4})\s*-\s*(\d+ sayılı)", r"\1, \2", t)
    t = re.sub(r"\bmd\.", "madde", t)
    t = re.sub(r"\bKHK", "Kanun Hükmünde Kararname", t)
    t = re.sub(r"\bTSK\b", "Türk Silahlı Kuvvetleri", t)
    t = re.sub(r"\bvb\.", "ve benzeri", t)
    t = re.sub(r"\bS\.\s*K\.", "Sayılı Kanun", t)
    t = re.sub(r"Madde (\d+)\s*[–-]", r"Madde \1. ", t)
    t = re.sub(r"Madde (\d+)(?=[A-ZÇĞİÖŞÜ])", r"Madde \1. ", t)
    t = re.sub(r"\s*[–—]\s*", ", ", t)
    t = re.sub(r"[˥“”\"]", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def main():
    durum_yolu = HERE / "durum.json"
    durum = json.loads(durum_yolu.read_text()) if durum_yolu.exists() else {"gun": 0, "kitap": 0, "sayfa": 0}
    if durum["kitap"] >= len(KITAPLAR):
        print("BITTI"); return
    gun = durum["gun"] + 1
    metin = [f"{gun}. gün."]
    kitap, sayfa, kalan, kelime = durum["kitap"], durum["sayfa"], SAYFA, 0
    while kalan > 0 and kitap < len(KITAPLAR) and kelime < KELIME:  # 10 sayfa dolana kadar, gerekirse sonraki kanuna geç
        no, ad = KITAPLAR[kitap]
        doc = pymupdf.open(WORK / "mevzuat" / f"{no}.pdf")
        govde = govde_boyutu(doc)
        bolum, son = [], sayfa
        while son < len(doc) and kalan - (son - sayfa) > 0:
            if son > sayfa and kelime >= KELIME:
                break
            parca = [duzelt(p) for p in sayfa_metni(doc[son], govde)]
            bolum += parca
            kelime += sum(len(x.split()) for x in parca)
            son += 1
        baslik = f"{ad}. Sayfa {sayfa + 1} ile {son} arası."
        maddeler = [int(m) for m in re.findall(r"Madde (\d+)\.", " ".join(bolum))]
        if maddeler:  # kitapla karşılaştırmak için madde aralığı
            baslik += f" Madde {maddeler[0]} ile madde {max(maddeler)} arası."
        metin += [baslik] + bolum
        kalan -= son - sayfa
        if son >= len(doc):
            kitap, sayfa = kitap + 1, 0
        else:
            sayfa = son
    not_yolu = WORK / "not.txt"  # uzman erbaş için kısa not (isteğe bağlı)
    if not_yolu.exists() and not_yolu.read_text().strip():
        metin.append("Uzman erbaş olarak sizin için not. " + not_yolu.read_text().strip())
    metin.append(f"{gun}. günün okuması burada bitti. Yarın görüşmek üzere.")
    ad_dosya = f"gun-{gun:02d}"
    (HERE / f"{ad_dosya}.txt").write_text("\n\n".join(metin) + "\n")
    if "--onizle" in sys.argv:  # yalnızca metni yaz, ses üretme, durumu değiştirme
        print(HERE / f"{ad_dosya}.txt"); return
    wav = WORK / f"{ad_dosya}.wav"
    subprocess.run([str(WORK / "tts/bin/piper"), "-m", str(WORK / "voices/tr_TR-fahrettin-medium.onnx"),
                    "--length-scale", "0.9", "--sentence-silence", "0.3", "-f", str(wav)],
                   input="\n".join(metin).encode(), check=True, capture_output=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af",
                    "highpass=f=70,loudnorm=I=-16:TP=-1.5", "-ac", "1", "-ar", "22050", "-b:a", "48k",
                    str(HERE / f"{ad_dosya}.mp3")], check=True)
    yeni = {"gun": gun, "kitap": kitap, "sayfa": sayfa}
    durum_yolu.write_text(json.dumps(yeni) + "\n")
    print(HERE / f"{ad_dosya}.mp3")


main()
