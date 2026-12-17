S2S.tr({
id: "python",
title: "Analiz betikleri için Python",
blurb: "Gerçek dosyaları okuyan, karar veren ve temiz, yeniden kullanılabilir komut satırı betiklerine ve küçük paketlere dönüşen Python kodu yaz.",
tiers: {

beginner: String.raw`
@time 8–10 sa
@goal Temel veri tiplerini kullan: sayılar, string'ler, listeler, sözlükler ve boolean'lar
@goal if, for ve while ile akışı kontrol et
@goal Kendi fonksiyonlarını yaz ve çağır
@goal Metin dosyalarını satır satır oku ve yaz
@goal Bir traceback'i okuyup gösterdiği hatayı düzelt

## Python'u çalıştırmak
Python'u üç şekilde çalıştırabilirsin: etkileşimli olarak (§python§ yazınca §>>>§ istemi gelir), betik olarak (§python count.py§) ya da bir notebook'ta (Jupyter). Önce betikleri öğren: notebook'lar kodun hangi sırayla çalıştığını gizler, betikler asla gizlemez. Sürümünü §python --version§ ile kontrol et; 3.10 veya daha yenisini kullan.

## Değerler ve değişkenler
~~~python
n_reads = 1_250_000          # int (alt çizgiler sadece okunabilirlik için)
gc = 0.42                    # float
sample = "S01"               # str
paired = True                # bool
genes = ["TP53", "BRCA1"]    # list: sıralı, değiştirilebilir
lengths = {"chr1": 248_956_422, "chr2": 242_193_529}   # dict: anahtar -> değer

print(type(gc), len(genes), lengths["chr1"])
print(f"{sample}: {n_reads:,} reads, GC {gc:.1%}")    # f-string biçimlendirme
~~~
f-string'ler ifadeleri §{}§ içine koyar; §:,§ binlik ayırıcı ekler, §:.1%§ tek ondalıklı yüzde yazdırır.

## String'ler birer dizidir
~~~python
seq = "ATGCGTTAGC"
seq[0], seq[-1], seq[0:3]          # 'A', 'C', 'ATG'  (bitiş indeksi dahil değil)
seq.count("G") + seq.count("C")    # 4
seq.lower(), seq.replace("T", "U")
"chr1\t100\t200".split("\t")       # ['chr1', '100', '200']
",".join(["a", "b", "c"])          # 'a,b,c'
line.strip()                       # boşlukları ve sondaki satır sonunu sil
~~~

## Listeler ve sözlükler
¦ İşlem ¦ List ¦ Dict
¦ oluştur ¦ §xs = [1, 2]§ ¦ §d = {"a": 1}§
¦ ekle ¦ §xs.append(3)§ ¦ §d["b"] = 2§
¦ oku ¦ §xs[0]§ ¦ §d["a"]§ veya §d.get("z", 0)§
¦ üyelik testi ¦ §2 in xs§ (büyük listelerde yavaş) ¦ §"a" in d§ (hızlı)
¦ döngü ¦ §for x in xs:§ ¦ §for k, v in d.items():§
¦ boyut ¦ §len(xs)§ ¦ §len(d)§

Sadece hızlı "bu burada var mı?" kontrolüne ihtiyacın varsa ve tekrar istemiyorsan bir **set** kullan (§{"TP53", "EGFR"}§).

## Kararlar ve döngüler
~~~python
for gene, qual in [("TP53", 45), ("EGFR", 12), ("KRAS", 31)]:
    if qual >= 30:
        status = "pass"
    elif qual >= 20:
        status = "borderline"
    else:
        status = "fail"
    print(gene, status)
~~~
Girinti (4 boşluk) sözdiziminin **ta kendisidir**: neyin döngünün içinde olduğuna o karar verir.

## Fonksiyonlar
~~~python
def gc_content(seq):
    """Return the GC fraction of a DNA sequence (0–1)."""
    seq = seq.upper()
    if not seq:
        return 0.0
    return (seq.count("G") + seq.count("C")) / len(seq)

print(round(gc_content("ATGCGC"), 3))   # 0.667
~~~
Bir fonksiyon tek bir iş yapmalı, girdilerini argüman olarak almalı ve sonucu yazdırmak yerine **return** ile döndürmeli. Üç tırnak içindeki metin bir docstring'dir: §help(gc_content)§ onu gösterir.

## Dosyalar
~~~python
counts = {}
with open("samples.tsv") as fh:          # "with" dosyayı senin için kapatır
    header = next(fh)                    # başlık satırını atla
    for line in fh:
        sample, condition = line.rstrip("\n").split("\t")[:2]
        counts[condition] = counts.get(condition, 0) + 1

with open("counts.tsv", "w") as out:
    for cond, n in sorted(counts.items()):
        out.write(f"{cond}\t{n}\n")
~~~
gzip'li dosyalar için §import gzip§ ve §gzip.open(path, "rt")§ kullan (§t§ metin modu demek).

## Hataları okumak
Bir traceback **aşağıdan yukarı** okunur: son satır hata tipini ve mesajı söyler, üstteki satırlar nerede olduğunu gösterir.
¦ Hata ¦ Genellikle sebebi
¦ §NameError§ ¦ değişken adında yazım hatası ya da tanımlanmadan kullanılmış
¦ §TypeError§ ¦ yanlış tip, ör. §"5" + 3§
¦ §KeyError§ ¦ sözlükte o anahtar yok; §.get()§ kullan ya da §in§ ile kontrol et
¦ §IndexError§ ¦ listenin sonunu aşan indeks
¦ §FileNotFoundError§ ¦ yanlış yol; nerede olduğunu görmek için §os.getcwd()§ yazdır
¦ §IndentationError§ ¦ tab ve boşluk karışmış ya da girinti eksik

!> Kendi dosyana asla §random.py§, §csv.py§ veya §statistics.py§ adını verme: Python standart kütüphane modülü yerine senin dosyanı import eder ve kafa karıştırıcı şekillerde hata verir.

@ex
Bir DNA dizisinin ters tümleyenini (A↔T, C↔G) döndüren §reverse_complement(seq)§ fonksiyonunu yaz, ör. §"ATGC"§ → §"GCAT"§.
@hint
Eşleşmeler için bir dict kullan, §reversed(seq)§ (veya §seq[::-1]§) üzerinde dön ve §"".join(...)§ ile birleştir.
@sol
~~~python
def reverse_complement(seq):
    pairs = {"A": "T", "T": "A", "C": "G", "G": "C", "N": "N"}
    return "".join(pairs[b] for b in reversed(seq.upper()))

print(reverse_complement("ATGC"))   # GCAT
~~~
Daha hızlı yerleşik bir yol: §seq[::-1].translate(str.maketrans("ACGT", "TGCA"))§.

@ex
Bir FASTA dosyasını oku ve her kaydın ID'sini ve dizi uzunluğunu yazdır. Diziler birden fazla satıra yayılmış olabilir.
@hint
Bir "geçerli ID" ve birikmiş bir uzunluk tut. Yeni bir §>§ satırına geldiğinde önce önceki kaydı yazdır. Döngüden sonra son kaydı unutma.
@sol
~~~python
name, length = None, 0
with open("proteins.fasta") as fh:
    for line in fh:
        line = line.strip()
        if line.startswith(">"):
            if name is not None:
                print(name, length)
            name, length = line[1:].split()[0], 0
        else:
            length += len(line)
if name is not None:
    print(name, length)
~~~

@ex
§depths = [12, 0, 35, 8, 41, 0, 22]§ verildiğinde, hiçbir kütüphane kullanmadan ortalama derinliği ve derinliği ≥ 10 olan pozisyonların oranını hesapla.
@hint
§sum()§ ve §len()§; §[d for d in depths if d >= 10]§ şeklinde bir list comprehension filtreler.
@sol
~~~python
depths = [12, 0, 35, 8, 41, 0, 22]
mean = sum(depths) / len(depths)
covered = len([d for d in depths if d >= 10]) / len(depths)
print(f"mean {mean:.1f}, ≥10x {covered:.0%}")   # mean 16.9, ≥10x 57%
~~~

@ex
Terminalde, argüman olarak istediği kadar dosya adı alan (§python count_lines.py a.txt b.txt§) ve her dosyanın adını satır sayısıyla yazdıran §count_lines.py§ betiğini yaz. Sonra tek komutla bir klasördeki tüm §.txt§ dosyalarında çalıştır.
@hint
§sys.argv§ komut satırındaki kelimelerin listesidir; §sys.argv[0]§ betiğin kendi adıdır. §*.txt§ kalıbını Python başlamadan önce shell genişletir.
@sol
~~~python
import sys

for path in sys.argv[1:]:
    with open(path) as fh:
        n = sum(1 for _ in fh)
    print(f"{path}\t{n}")
~~~
~~~bash
python count_lines.py *.txt
python count_lines.py *.txt | sort -k2,2nr | head -3   # en uzun üç dosya
~~~

@ex
§gc.py§ betiğini DNA'yı **standart girdiden** (stdin) okuyacak şekilde yaz ki bir pipe içinde çalışsın: §grep -v '^>' seqs.fa | python gc.py§ toplam GC oranını yazdırmalı.
@hint
§sys.stdin§ açık bir dosya gibi davranır: satır satır üzerinde dön. Saymadan önce satır sonlarını temizle.
@sol
~~~python
import sys

gc = total = 0
for line in sys.stdin:
    s = line.strip().upper()
    gc += s.count("G") + s.count("C")
    total += len(s)
print(f"{gc / total:.4f}" if total else "no sequence")
~~~
~~~bash
grep -v '^>' seqs.fa | python gc.py
zcat genome.fa.gz | grep -v '^>' | python gc.py
~~~
stdin'den okuyup stdout'a yazan betikler, Terminal konusundaki diğer tüm araçlarla birleştirilebilir.

@project
Bir FASTA dosyasını okuyup kayıt başına bir satır olan bir TSV yazan §fasta_stats.py§ betiğini yaz: ID, uzunluk, GC oranı ve §N§ bazı sayısı. Her iş için bir fonksiyon kullan (ayrıştır, hesapla, yaz). Sonunda bir özet yazdır: kayıt sayısı, toplam uzunluk, en kısa ve en uzun. Ensembl veya NCBI'dan herhangi bir küçük FASTA üzerinde çalıştır ve çıktıyı repository'ne kaydet.

@res course | Python for Everybody (Charles Severance) | https://www.py4e.com/ | Ücretsiz kitap, videolar ve otomatik notlanan alıştırmalar; 1–10. bölümler.
@res docs | The official Python tutorial | https://docs.python.org/3/tutorial/ | 3–7. bölümler bu seviyedeki her şeyi kapsar.
@res course | Programming with Python (Software Carpentry) | https://swcarpentry.github.io/python-novice-inflammation/ | Gerçek bir veri analizi etrafında kurulmuş ders.
@res book | Automate the Boring Stuff with Python | https://automatetheboringstuff.com/ | Çevrimiçi ücretsiz; dosyalar ve günlük betikler için harika.
@res practice | Rosalind: Python Village and Bioinformatics Stronghold | https://rosalind.info/problems/locations/ | Otomatik kontrol edilen kısa biyoinformatik problemleri.
@res video | CS50's Introduction to Programming with Python | https://cs50.harvard.edu/python/ | Problem setleriyle ücretsiz Harvard dersleri; 0–6. haftalar bu seviyeye denk gelir.
@res book | Think Python, 3rd ed. (Allen Downey) | https://allendowney.github.io/ThinkPython/ | Ücretsiz çevrimiçi kitap; fonksiyonlar, string'ler, listeler ve sözlükler üzerine net bölümler.
@res blog | Reading and Writing Files in Python (Real Python) | https://realpython.com/read-write-files-python/ | Dosyalar, karakter kodlamaları ve satır sonları üzerine pratik bir makale.

@check List, dict ve set kullanıyorum ve hangisini seçeceğimi biliyorum
@check Değer döndüren ve docstring'i olan fonksiyonlar yazıyorum
@check Bir metin veya gzip'li dosyayı §with open§ ile satır satır okuyorum
@check Çıktıyı f-string'lerle biçimlendiriyorum
@check Bir traceback'i aşağıdan okuyup asıl sebebi düzeltiyorum
@check Çok satırlı bir FASTA dosyasını kütüphane kullanmadan ayrıştırdım
@check Betiklerimi terminalden, §sys.argv§ ile okunan argümanlarla çalıştırıyorum
@check Betiklerim standart girdiden okuyabiliyor, böylece bir shell pipe'ı içinde çalışıyorlar
`,

intermediate: String.raw`
@time 10–12 sa
@goal Kodu modüllere ayır ve kendi fonksiyonlarını import et
@goal argparse ve çıkış kodlarıyla komut satırı betikleri yaz
@goal Hataları sessizce çökmek yerine exception'larla yönet
@goal Comprehension'ları, pathlib, csv ve collections'ı Python'a uygun biçimde kullan
@goal Her yere print serpiştirmek yerine ilerlemeyi log'la

## Comprehension'lar ve faydalı yerleşik fonksiyonlar
~~~python
lengths = [len(s) for s in seqs]                       # list comprehension
long_ids = {r.id for r in records if len(r.seq) > 500} # set comprehension
gc = {name: gc_content(s) for name, s in pairs}        # dict comprehension

for i, line in enumerate(fh, start=1): ...             # satır numaraları
for r1, r2 in zip(read1_files, read2_files): ...       # listeleri birlikte gez
best = max(samples, key=lambda s: s["reads"])          # bir alana göre maksimum
ranked = sorted(genes, key=len, reverse=True)
~~~

## Her hafta kullanacağın standart kütüphane
¦ Modül ¦ Ne için kullanılır
¦ §pathlib§ ¦ yollar: §Path("data") / "S01.fastq.gz"§, §.glob("*.vcf")§, §.stem§, §.exists()§
¦ §csv§ ¦ CSV/TSV'yi doğru tırnaklamayla okuma ve yazma
¦ §collections§ ¦ §Counter§ (sayımlar), §defaultdict§ (gruplama)
¦ §argparse§ ¦ komut satırı seçenekleri ve §--help§
¦ §logging§ ¦ seviyeli, zaman damgalı mesajlar
¦ §gzip§, §json§ ¦ sıkıştırılmış dosyalar; JSON ayar dosyaları ve çıktılar
¦ §subprocess§ ¦ başka programları (samtools vb.) güvenle çalıştırma
¦ §sys§ ¦ §sys.exit(1)§, §sys.stdin§, §sys.stderr§

~~~python
from collections import Counter, defaultdict
from pathlib import Path
import csv

chrom_counts = Counter()
by_condition = defaultdict(list)

with open("samples.tsv", newline="") as fh:
    for row in csv.DictReader(fh, delimiter="\t"):
        by_condition[row["condition"]].append(row["sample"])

for vcf in Path("calls").glob("*.vcf"):
    print(vcf.stem, vcf.stat().st_size)
~~~

## Exception'lar
~~~python
def parse_qual(text):
    try:
        return float(text)
    except ValueError:
        raise ValueError(f"QUAL is not a number: {text!r}") from None

try:
    fh = open(path)
except FileNotFoundError:
    sys.exit(f"Input not found: {path}")     # mesaj stderr'e, çıkış kodu 1
~~~
Yalnızca baş edebileceğin hataları yakala, mümkün olduğunca sebebe yakın yerde.
!> Çıplak bir §except:§ (veya §except Exception: pass§) yazım hataları dahil her bug'ı gizler. Geniş yakalaman gerekiyorsa hatayı log'la ve yeniden fırlat.

## Komut satırı betikleri
~~~python
#!/usr/bin/env python3
"""Filter a VCF by QUAL."""
import argparse
import logging
import sys

log = logging.getLogger(__name__)

def parse_args(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("vcf", help="input VCF (plain text)")
    p.add_argument("-q", "--min-qual", type=float, default=30.0)
    p.add_argument("-o", "--out", default="-", help="output file, '-' for stdout")
    p.add_argument("-v", "--verbose", action="store_true")
    return p.parse_args(argv)

def main(argv=None):
    args = parse_args(argv)
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO,
                        format="%(asctime)s %(levelname)s %(message)s")
    out = sys.stdout if args.out == "-" else open(args.out, "w")
    kept = 0
    with open(args.vcf) as fh:
        for line in fh:
            if line.startswith("#"):
                out.write(line)
                continue
            fields = line.split("\t")
            if fields[5] != "." and float(fields[5]) >= args.min_qual:
                out.write(line)
                kept += 1
    log.info("kept %d variants", kept)
    return 0

if __name__ == "__main__":
    sys.exit(main())
~~~
§if __name__ == "__main__":§ koruması, diğer dosyaların (ve testlerin) betiği çalıştırmadan fonksiyonlarını §import§ etmesini sağlar. §argv§'yi §main§'e geçirmek onu test edilebilir yapar.

## Modüller ve import
Yeniden kullanılabilir fonksiyonları §seqtools.py§ içine koy ve yanındaki betiklerde import et:
~~~python
from seqtools import gc_content, reverse_complement
~~~
Birkaç modülün olunca bir paket yap (kod ve bir §pyproject.toml§ içeren klasör) ve §pip install -e .§ ile kur; böylece import her yerden çalışır. İleri seviyeye ve Ortamlar konusuna bak.

## Başka programları çalıştırmak
~~~python
import subprocess
subprocess.run(["samtools", "index", str(bam)], check=True)
result = subprocess.run(["samtools", "view", "-c", str(bam)],
                        capture_output=True, text=True, check=True)
n = int(result.stdout)
~~~
Argümanları bir **liste** olarak ver ve §shell=True§ kullanma: dosya adlarındaki boşluklarda bozulur ve güvenilmeyen girdiyle güvenlik riski oluşturur.

@ex
Bir dizideki 3 uzunluğundaki k-mer'leri say ve en sık beşini yazdır.
@hint
§range(len(seq) - k + 1)§ ile bir pencere kaydır ve dilimleri §Counter§'a ver; onun §.most_common(5)§ metodu var.
@sol
~~~python
from collections import Counter

def kmer_counts(seq, k=3):
    return Counter(seq[i:i + k] for i in range(len(seq) - k + 1))

print(kmer_counts("ATGATGATGCCC").most_common(5))
~~~

@ex
Bir örnek tablosunu (§sample,condition,batch§ CSV) §{condition: [samples]}§ sözlüğünde grupla ve her koşul için örneklerini listeleyen bir metin dosyası yaz.
@hint
§csv.DictReader§ ve §defaultdict(list)§; §Path(f"{cond}.txt").write_text(...)§ ile yaz.
@sol
~~~python
import csv
from collections import defaultdict
from pathlib import Path

groups = defaultdict(list)
with open("samples.csv", newline="") as fh:
    for row in csv.DictReader(fh):
        groups[row["condition"]].append(row["sample"])

for cond, samples in groups.items():
    Path(f"{cond}.txt").write_text("\n".join(samples) + "\n")
~~~

@ex
§gc.py§'nin bir veya daha fazla FASTA dosyası ve bir §--min-length§ seçeneği almasını, stdout'a bir TSV yazmasını ve herhangi bir dosya yoksa 2 koduyla çıkmasını sağla.
@hint
Çok dosya için §nargs="+"§; önce §Path(f).exists()§ ile kontrol et ve stderr'e bir mesajla (§print(..., file=sys.stderr)§) §sys.exit(2)§ çağır.
@sol
~~~python
import argparse, sys
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument("fasta", nargs="+")
p.add_argument("--min-length", type=int, default=0)
args = p.parse_args()

missing = [f for f in args.fasta if not Path(f).exists()]
if missing:
    print("missing:", *missing, file=sys.stderr)
    sys.exit(2)
# ... her dosyayı ayrıştır, uzunluğu >= args.min_length olan satırları yazdır
~~~
Terminalden kontrol et: §python gc.py nope.fa; echo $?§ çıktısı §2§ olur.

@ex
Dersteki VCF filtresini girdi §-§ (standart girdi) olabilecek şekilde genişlet. Sonra tek bir terminal satırında §calls.vcf.gz§'yi aç, QUAL 50'de filtrele ve kalan varyantları say.
@hint
Argüman §-§ olduğunda §sys.stdin§'i kullan. Başlık olmayan satırları §grep -vc '^#'§ ile say.
@sol
~~~python
fh = sys.stdin if args.vcf == "-" else open(args.vcf)
with fh:
    for line in fh:
        ...
~~~
~~~bash
zcat calls.vcf.gz | python filter_vcf.py - -q 50 | grep -vc '^#'
~~~

@ex
Argüman olarak verilen her BAM üzerinde §samtools quickcheck§ çalıştıran, bozuk olanları stderr'e yazan ve herhangi biri başarısızsa 1 ile çıkan §check_bams.py§ betiğini yaz. Bir sonraki shell komutunun yalnızca tüm BAM'ler sağlamsa çalışacağı şekilde nasıl kullanılacağını göster.
@hint
§subprocess.run([...]).returncode§ başarıda 0'dır. Shell'de §&&§ sonraki komutu yalnızca çıkış kodu sıfırsa çalıştırır.
@sol
~~~python
import subprocess, sys

bad = [b for b in sys.argv[1:]
       if subprocess.run(["samtools", "quickcheck", b]).returncode != 0]
for b in bad:
    print(f"broken: {b}", file=sys.stderr)
sys.exit(1 if bad else 0)
~~~
~~~bash
python check_bams.py bams/*.bam && echo "all BAMs OK"
python check_bams.py bams/*.bam 2> broken.txt || wc -l broken.txt
~~~

@project
FASTA istatistik betiğini küçük bir araç setine dönüştür: §seqtools.py§ (saf fonksiyonlar: ayrıştırma, GC, ters tümleyen, k-mer'ler) ve §fasta_stats.py§ (§--min-length§, §--out§, §--verbose§ seçenekleri ve logging içeren argparse CLI). Eksik dosyaları ve bozuk kayıtları net mesajlar ve sıfırdan farklı çıkış kodlarıyla ele al. Kullanım örnekleri içeren bir README ekle.

@res docs | Python standard library reference | https://docs.python.org/3/library/index.html | pathlib, collections, csv, argparse, logging sayfalarını yer imlerine ekle.
@res docs | Argparse tutorial | https://docs.python.org/3/howto/argparse.html | Resmi adım adım rehber.
@res docs | Logging HOWTO | https://docs.python.org/3/howto/logging.html | Ne zaman logging, ne zaman print kullanılır.
@res book | Python for Biologists (Martin Jones) | https://pythonforbiologists.com/ | Gerçek biyolojik dosya formatları üzerinde alıştırmalar.
@res practice | Exercism Python track | https://exercism.org/tracks/python | İsteğe bağlı insan mentorluğu olan ücretsiz alıştırmalar.
@res docs | Biopython tutorial | https://biopython.org/DIST/docs/tutorial/Tutorial.html | Kendi ayrıştırıcılarını yazdıktan sonra kullan: SeqIO, Entrez.
@res video | Transforming Code into Beautiful, Idiomatic Python (Raymond Hettinger) | https://www.youtube.com/watch?v=OSGv2VnC0go | Döngüler, zip, enumerate, sözlükler ve daha fazlası üzerine klasik bir konuşma.
@res blog | Build Command-Line Interfaces With argparse (Real Python) | https://realpython.com/command-line-interfaces-python-argparse/ | Seçenekler, alt komutlar ve yardım metni üzerine uzun, özenli bir makale.

@check Comprehension'ları, enumerate, zip ve key ile sorted kullanıyorum
@check Yolları pathlib ile, tabloları csv ile ele alıyorum
@check argparse, bir main fonksiyonu ve çıkış kodları olan betikler yazıyorum
@check Belirli exception'ları yakalıyor ve faydalı hata mesajları veriyorum
@check İlerleme için print yerine seviyeli logging kullanıyorum
@check Harici araçları subprocess.run ve bir argüman listesiyle çalıştırıyorum
@check Kendi fonksiyonlarımı ayrı bir modülden import ediyorum
@check Betiklerim standart girdi için §-§ kabul ediyor ve shell pipe'larına uyuyor
@check Shell'de çıkış kodlarını §$?§, §&&§ ve §||§ ile kontrol ediyorum
`,

advanced: String.raw`
@time 12–15 sa
@goal Kodu pyproject.toml ve kurulabilir bir komutla paketle
@goal Veriyi dataclass'lar ve type hint'lerle modelle
@goal Büyük dosyaları generator'larla, sabit bellekle işle
@goal Kodu profille ve doğru veri yapılarıyla veya NumPy ile hızlandır
@goal İşe yaradığı yerde paralellik (multiprocessing, concurrent.futures) kullan

## Gerçek bir paket düzeni
~~~text
seqtools/
├── pyproject.toml
├── README.md
├── src/seqtools/
│   ├── __init__.py
│   ├── fasta.py
│   └── cli.py
└── tests/
    └── test_fasta.py
~~~
~~~toml
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "seqtools"
version = "0.1.0"
requires-python = ">=3.10"
dependencies = []

[project.scripts]
seqtools = "seqtools.cli:main"     # "seqtools" adında bir komut oluşturur
~~~
§pip install -e .§ (veya §uv pip install -e .§) ile düzenlenebilir modda kur. §src/§ düzeni, testlerin mevcut klasördeki başıboş dosyalara değil kurulu pakete karşı çalışmasını garanti eder.

## Dataclass'lar ve type hint'ler
~~~python
from dataclasses import dataclass

@dataclass(frozen=True)
class Record:
    id: str
    seq: str

    @property
    def gc(self) -> float:
        s = self.seq.upper()
        return (s.count("G") + s.count("C")) / len(s) if s else 0.0

def longest(records: list[Record]) -> Record | None:
    return max(records, key=lambda r: len(r.seq), default=None)
~~~
Type hint'ler çalışma anında hiçbir şey yapmaz; mypy veya pyright gibi bir denetleyici onları okur ve kodu çalıştırmadan önce bug'ları bulur. §frozen=True§ kayıtları değiştirilemez ve hash'lenebilir yapar.

## Generator'lar: büyük dosyaları akış halinde okumak
~~~python
from typing import Iterator
import gzip

def read_fasta(path: str) -> Iterator[Record]:
    opener = gzip.open if path.endswith(".gz") else open
    name, chunks = None, []
    with opener(path, "rt") as fh:
        for line in fh:
            line = line.rstrip()
            if line.startswith(">"):
                if name is not None:
                    yield Record(name, "".join(chunks))
                name, chunks = line[1:].split()[0], []
            elif line:
                chunks.append(line)
    if name is not None:
        yield Record(name, "".join(chunks))

total = sum(len(r.seq) for r in read_fasta("genome.fa.gz"))   # sabit bellek
~~~
§yield§ her seferinde bir kayıt verir, böylece 3 GB'lık bir genomun belleğe sığması gerekmez. String'leri §"".join(list)§ ile oluşturmak döngüde §+=§ kullanmaktan çok daha hızlıdır.

## Performans: önce ölç
~~~bash
python -m cProfile -s cumtime fasta_stats.py genome.fa | head -20
python -m timeit -s "s='ACGT'*1000" "s.count('G')"
~~~
¦ Yavaş kalıp ¦ Daha hızlı alternatif
¦ döngü içinde §x in big_list§ ¦ bir kez §set§'e çevir
¦ döngüde string §+=§ ¦ parçaları topla, sonra §"".join(parts)§
¦ milyonlarca sayı üzerinde Python döngüsü ¦ NumPy vektörel işlemler
¦ her örnek için dosyayı yeniden okumak ¦ bir kez oku, bir dict'te tut
¦ aynı değeri tekrar tekrar hesaplamak ¦ §functools.lru_cache§

~~~python
import numpy as np
depth = np.loadtxt("depth.txt", usecols=2, dtype=np.int32)
print(depth.mean(), (depth >= 10).mean())   # vektörel: Python döngüsü yok
~~~

## Paralellik
~~~python
import glob
from concurrent.futures import ProcessPoolExecutor

def stats_for(path):
    return path, sum(len(r.seq) for r in read_fasta(path))

if __name__ == "__main__":
    files = sorted(glob.glob("assemblies/*.fa.gz"))
    with ProcessPoolExecutor(max_workers=4) as pool:
        for path, total in pool.map(stats_for, files):
            print(path, total)
~~~
CPU yoğun işler için **process**'leri (standart CPython derlemelerinde GIL aynı anda yalnızca bir thread'in Python bytecode'u çalıştırmasına izin verir), ağ veya disk beklemek için **thread**'leri (§ThreadPoolExecutor§) kullan.
!> Windows ve macOS'ta process havuzları yeni yorumlayıcılar başlatır: §if __name__ == "__main__":§ koruması zorunludur ve havuza verilen fonksiyonlar modülün en üst seviyesinde tanımlanmalıdır.

@ex
Kayan pencereler için §(start, gc)§ üreten bir §windows(seq, size, step)§ generator'ı yaz ve onu kullanarak en yüksek GC'ye sahip pencereyi bul.
@hint
§range(0, len(seq) - size + 1, step)§; §max(..., key=lambda t: t[1])§ generator'ı tüketir.
@sol
~~~python
def windows(seq, size=100, step=50):
    for start in range(0, len(seq) - size + 1, step):
        w = seq[start:start + size]
        yield start, (w.count("G") + w.count("C")) / size

best = max(windows(genome_seq), key=lambda t: t[1])
~~~

@ex
Bir betik, 5 milyon read için §if read_id in seen_ids§ kontrolü yapıyor; §seen_ids§ 200 000 ID'lik bir liste. Saatler sürüyor. Neden, ve çözümü ne?
@hint
Bir listede ve bir set'te üyelik testinin maliyeti nedir?
@sol
Liste üyelik testi her elemanı tarar (O(n)), yani döngü yaklaşık 10¹² karşılaştırma yapar. Bir kez dönüştür: §seen_ids = set(seen_ids)§. Set aramaları ortalama O(1)'dir ve döngü saniyeler içinde biter.

@ex
§seqtools§'u §seqtools stats FILE§ komutu olan kurulabilir bir pakete dönüştür. §pyproject.toml§ ve §cli.py§ içinde neye ihtiyacın var?
@hint
§[project.scripts]§ bir komut adını §module:function§'a eşler. Alt komutlar §argparse§ sub-parser'larından gelir.
@sol
~~~python
# src/seqtools/cli.py
import argparse
from .fasta import read_fasta

def main(argv=None):
    p = argparse.ArgumentParser(prog="seqtools")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("stats", help="per-record length and GC")
    s.add_argument("file")
    args = p.parse_args(argv)
    if args.cmd == "stats":
        for r in read_fasta(args.file):
            print(f"{r.id}\t{len(r.seq)}\t{r.gc:.3f}")
    return 0
~~~
Ayrıca §[project.scripts]§ altında §seqtools = "seqtools.cli:main"§, sonra §pip install -e .§.

@ex
Terminalden bu fonksiyon üzerinde mypy çalıştır ve bildirdiği sorunu düzelt:
~~~python
def mean_depth(depths: list[int]) -> int:
    return sum(depths) / len(depths)
~~~
@hint
§pip install mypy§ ile kur ve §mypy src/§ çalıştır. §/§ hangi tipi döndürür?
@sol
~~~bash
mypy src/
# error: Incompatible return value type (got "float", expected "int")
~~~
Python 3'te §/§ her zaman §float§ döndürür. Ya tip bildirimini düzelt (§-> float§) ya da gerçekten tam sayı bölmesi istiyorsan §//§ kullan. §Success§ yazana kadar §mypy src/§'yi tekrar çalıştır.

@ex
Process havuzunun gerçekten işe yarayıp yaramadığını terminalde ölç: §stats§ komutunu on gzip'li FASTA dosyasında 1 worker ve 4 worker ile zamanla.
@hint
CLI'ya bir §--workers§ seçeneği ekle. Shell'in §time§ anahtar kelimesi gerçek (real) ve CPU (user) süresini yazdırır.
@sol
~~~bash
time seqtools stats --workers 1 assemblies/*.fa.gz > /dev/null
time seqtools stats --workers 4 assemblies/*.fa.gz > /dev/null
~~~
§real§ satırlarını karşılaştır. 4 çekirdekle duvar saati süresinin 3–4 kata yakın azalması gerekir; toplam iş değişmediği için §user§ süresi aşağı yukarı aynı kalır. Kazanç yoksa iş Python'la değil disk okuma veya sıkıştırma açmayla sınırlıdır.

@project
§seqtools§'u GitHub'da düzgün bir paket olarak yayınla: src düzeni, bir konsol komutu içeren §pyproject.toml§, type hint'li dataclass'lar (mypy veya pyright ile kontrol edilmiş), FASTA ve FASTQ için akış halinde çalışan (gzip'i tanıyan) ayrıştırıcılar, dosyaları paralel işleyebilen bir §stats§ alt komutu ve testler (Test konusuna bak). Büyük bir dosya üzerinde profille ve README'de neyi optimize ettiğini ve ne kadar hızlandığını yaz.

@res docs | Python Packaging User Guide | https://packaging.python.org/en/latest/tutorials/packaging-projects/ | pyproject.toml ve paket oluşturma için resmi rehber.
@res book | Fluent Python, 2nd ed. (Luciano Ramalho) | https://www.fluentpython.com/ | Python'a uygun (idiomatic) kod yazmak için en iyi kitap.
@res docs | dataclasses documentation | https://docs.python.org/3/library/dataclasses.html | Alanlar, varsayılanlar, frozen, sıralama.
@res docs | mypy: type hints cheat sheet | https://mypy.readthedocs.io/en/stable/cheat_sheet_py3.html | Tip bildirimleri için hızlı başvuru.
@res docs | concurrent.futures | https://docs.python.org/3/library/concurrent.futures.html | Process ve thread havuzları.
@res course | Scientific Python lectures | https://lectures.scientific-python.org/ | NumPy, performans ve bilimsel yazılım yığını.
@res video | Beyond PEP 8 (Raymond Hettinger) | https://www.youtube.com/watch?v=wf-BqAjZb8M | Sadece düzenli değil, açık ve anlaşılır kod yazmak üzerine bir konuşma.
@res blog | Testing & Packaging (Hynek Schlawack) | https://hynek.me/articles/testing-packaging/ | Uzun süredir proje bakımı yapan birinden src düzeninin neden önemli olduğu.

@check Kodum, bir konsol komutu olan kurulabilir bir paket
@check Dataclass'lar ve type hint'ler kullanıyor, bir tip denetleyici çalıştırıyorum
@check Büyük dosyaları tamamen yüklemek yerine generator'larla akış halinde işliyorum
@check Optimize etmeden önce profilliyorum ve darboğazı söyleyebiliyorum
@check Hızın önemli olduğu yerde set, dict veya NumPy seçiyorum
@check CPU işleri için process havuzları kullanıyorum ve main-guard kuralını biliyorum
@check Paketimi düzenlenebilir modda kuruyorum ve komutunu her klasörden çalıştırıyorum
@check Bir değişiklikten önce ve sonra betiklerimi terminalde zamanlıyorum
`
}
});
