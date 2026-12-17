S2S.tr({
id: "testing",
title: "Test ve kod kalitesi",
blurb: "Kodunun düşündüğün şeyi yaptığını pytest ile kanıtla, hataları sonuçlara ulaşmadan yakala ve kodu formatlayıcılar, linter'lar ve tip denetimleriyle okunur tut.",
tiers: {

beginner: String.raw`
@time 5–7 sa
@goal Bilimsel kodun neden teste ihtiyacı olduğunu açıkla
@goal pytest ile testler yaz ve çalıştır
@goal Uç durumları ve beklenen hataları test et
@goal Kodu ruff ile otomatik olarak formatla ve lint'le
@goal Başarısız bir test raporunu okuyup sebebini düzelt

## Analiz kodunu neden test etmeli?
Bir grafik betiğindeki hata gözle görülür. Gereğinden %2 fazla varyant tutan bir filtredeki hata ise sonuçlarını sessizce değiştirir. Testler, fonksiyonlarını doğru cevabını zaten bildiğin girdilerle çalıştıran küçük programlardır. Ayrıca kodu sonradan korkmadan değiştirmeni sağlarlar.

## İlk testin
~~~python
# seqtools.py
def gc_content(seq: str) -> float:
    seq = seq.upper()
    if not seq:
        return 0.0
    return (seq.count("G") + seq.count("C")) / len(seq)
~~~
~~~python
# test_seqtools.py
from seqtools import gc_content

def test_gc_simple():
    assert gc_content("GGCC") == 1.0

def test_gc_mixed_case():
    assert gc_content("atGC") == 0.5

def test_gc_empty():
    assert gc_content("") == 0.0
~~~
~~~bash
pip install pytest
pytest                 # test_*.py dosyalarını ve test_* fonksiyonlarını bulur
pytest -v              # test başına bir satır
pytest -x              # ilk hatada dur
pytest -k empty        # sadece adında "empty" geçen testler
~~~

## Bir hatayı okumak
~~~text
    def test_gc_mixed_case():
>       assert gc_content("atGC") == 0.5
E       AssertionError: assert 0.25 == 0.5
E        +  where 0.25 = gc_content('atGC')
~~~
pytest gerçek değeri (0.25) ve beklenen değeri (0.5) gösterir. Burada fonksiyon §.upper()§'ı unutmuş, bu yüzden küçük harf "g" ve "c" sayılmamış.

## Neyi test etmeli
¦ Durum türü ¦ gc_content için örnek
¦ tipik girdi ¦ §"ATGC"§ → 0.5
¦ sınırlar ¦ hepsi GC → 1.0; hiç GC yok → 0.0
¦ boş / çok küçük girdi ¦ §""§, tek baz
¦ alışılmadık ama geçerli ¦ küçük harf, §N§ bazları
¦ geçersiz girdi ¦ §None§, sayılar: net bir hata fırlatmalı
Bir hatayı düzeltmeden **önce** test yaz: önce başarısız olduğunu gör, sonra kodu düzelt ve geçtiğini gör. Hata asla sessizce geri dönemez.

## Hataları ve float'ları test etmek
~~~python
import pytest
from seqtools import parse_region

def test_bad_region_raises():
    with pytest.raises(ValueError, match="start"):
        parse_region("chr1:500-100")

def test_mean_depth():
    assert mean_depth([1, 2, 2]) == pytest.approx(1.6667, rel=1e-3)
~~~
!> Aritmetikten sonra float'ları asla §==§ ile karşılaştırma: §0.1 + 0.2 == 0.3§ §False§ döner. §pytest.approx§ kullan.

## ruff ile formatlama ve lint
~~~bash
pip install ruff
ruff format .          # kodu tek tutarlı bir stile yeniden yazar
ruff check .           # kullanılmayan import'ları, tanımsız adları, olası hataları bulur
ruff check --fix .     # güvenle düzeltebildiklerini düzeltir
~~~
Bir formatlayıcı tüm stil tartışmalarını bitirir; bir linter, atanmadan kullanılan bir değişken gibi hataları kodu çalıştırmadan önce yakalar.

@ex
§reverse_complement(seq)§ için üç test yaz: normal bir durum, küçük harf girdi ve boş string.
@hint
Beklenen değerler: §"ATGC"§ → §"GCAT"§. Küçük harfin ne döndürmesi gerektiğine karar ver ve o kararı test et.
@sol
~~~python
from seqtools import reverse_complement

def test_revcomp_basic():
    assert reverse_complement("ATGC") == "GCAT"

def test_revcomp_lowercase():
    assert reverse_complement("atgc") == "GCAT"

def test_revcomp_empty():
    assert reverse_complement("") == ""
~~~

@ex
§parse_region("chr1:100-200")§ §("chr1", 100, 200)§ döndürmeli ve start > end olduğunda §ValueError§ fırlatmalı. Önce testleri, sonra fonksiyonu yaz.
@hint
§pytest.raises§ kullan. Fonksiyonda §":"§ ve §"-"§ üzerinden böl.
@sol
~~~python
import pytest

def parse_region(text):
    chrom, span = text.split(":")
    start, end = (int(x) for x in span.split("-"))
    if start > end:
        raise ValueError(f"start {start} is after end {end}")
    return chrom, start, end

def test_parse_ok():
    assert parse_region("chr1:100-200") == ("chr1", 100, 200)

def test_parse_reversed():
    with pytest.raises(ValueError, match="start"):
        parse_region("chr1:500-100")
~~~

@ex
Python projende §ruff check§ çalıştır. Raporladığı üç farklı kural kodunu seç ve her birini açıkla.
@hint
§ruff rule F401§ bir kuralın açıklamasını yazdırır.
@sol
Tipik örnekler: §F401§ kullanılmayan import (sil); §F841§ atanmış ama hiç kullanılmamış yerel değişken (çoğu zaman yazım hatası veya ölü kod); §E711§ §None§ ile §==§ karşılaştırması (§is None§ kullan). Resmi açıklama için §ruff rule <kod>§ kullan.

@ex
Terminalde: sadece §test_gc_empty§'yi çalıştır, sonra tüm testleri sessiz modda ve ilk hatada durarak çalıştır, sonra bir düzeltmeden sonra **sadece** geçen sefer başarısız olan testleri tekrar çalıştır. Son olarak bir testin içindeki §print()§ çıktısını gör.
@hint
Tek bir test §dosya::fonksiyon§ şeklinde adreslenir. §pytest --help§ içinde §-q§, §-x§, §--lf§ (last failed) ve §-s§'yi ara.
@sol
~~~bash
pytest test_seqtools.py::test_gc_empty
pytest -q -x
pytest --lf          # sadece önceki çalıştırmada başarısız olan testler
pytest -s -k empty   # -s print çıktısını yakalamak yerine gösterir
~~~

@ex
Commit'lemeden önce, ruff'ı sadece değiştirdiğin Python dosyalarında çalıştır; listeyi Git'e çıkart.
@hint
§git diff --name-only§ değişen dosyaları listeler; §'*.py'§ gibi bir pathspec onları filtreler; §xargs§ listeyi argüman olarak geçirir.
@sol
~~~bash
git diff --name-only -- '*.py' | xargs ruff check
git diff --name-only -- '*.py' | xargs ruff format --diff   # göster, değiştirme
~~~
Hiç Python dosyası değişmediyse §xargs§ yine de ruff'ı dosya adı olmadan bir kez çalıştırır; bunu atlamak için §-r§ ekle (GNU xargs).

@project
seqtools projene, her fonksiyonu uç durumlar ve beklenen hatalar dahil kapsayan en az 12 test içeren bir §tests/§ klasörü ekle. Kodu §ruff format§ ile formatla, tüm §ruff check§ bulgularını düzelt ve README'ye bir "Testleri çalıştırma" bölümü ekle.

@res docs | pytest: Get started | https://docs.pytest.org/en/stable/getting-started.html | Resmi eğitim.
@res course | Testing and Continuous Integration (Carpentries Incubator) | https://carpentries-incubator.github.io/python-testing/ | Bilimsel Python kodunu test etme dersi.
@res docs | Ruff | https://docs.astral.sh/ruff/ | Formatlayıcı ve linter; kurallar listesine bak.
@res book | Research Software Engineering with Python | https://third-bit.com/py-rse/ | Ücretsiz kitap; test ve kod stili bölümleri.
@res docs | The Turing Way: code testing | https://book.the-turing-way.org/reproducible-research/testing | Araştırma kodu neden ve nasıl test edilir.
@res video | Getting Started Testing (Ned Batchelder, PyCon) | https://www.youtube.com/watch?v=FxSsnHeWQBY | Python kodunu neden ve nasıl test edeceğine net bir giriş.
@res blog | Getting Started Testing: the text version | https://nedbatchelder.com/text/test0.html | Aynı konuşmanın makale hali, tekrar okuması kolay.
@res blog | Effective Python Testing With pytest (Real Python) | https://realpython.com/pytest-python-testing/ | pytest özelliklerinin pratik bir turu.

@check assert ile testler yazıp pytest ile çalıştırıyorum
@check Sadece tipik girdiyi değil uç durumları da test ediyorum
@check Kötü girdinin doğru hatayı fırlattığını test ediyorum
@check Float'ları pytest.approx ile karşılaştırıyorum
@check Bir hatayı düzeltmeden önce başarısız bir test yazıyorum
@check Kodum ruff format ile formatlı ve ruff check'ten geçiyor
@check Terminalden tek bir testi veya sadece son başarısızları çalıştırıyorum
@check Sadece değiştirdiğim dosyaları git ve xargs ile lint'liyorum
`,

intermediate: String.raw`
@time 6–8 sa
@goal Testleri fixture'lar ve geçici dosyalarla düzenle
@goal Bir testi parametrize ile birçok girdide çalıştır
@goal Komut satırı betiklerini ve dosya çıktılarını test et
@goal Coverage ölç ve hâlâ neyin teste ihtiyacı olduğuna karar ver
@goal Type hint'ler ekle ve mypy veya pyright ile kontrol et

## Proje düzeni
~~~text
seqtools/
├── pyproject.toml
├── src/seqtools/...
└── tests/
    ├── conftest.py          # ortak fixture'lar
    ├── data/tiny.fasta      # küçük, elle kontrol edilmiş test dosyaları
    ├── test_fasta.py
    └── test_cli.py
~~~
~~~toml
[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-ra"
~~~

## Parametrize: birçok durum, tek test
~~~python
import pytest
from seqtools import gc_content

@pytest.mark.parametrize("seq, expected", [
    ("GGCC", 1.0),
    ("ATAT", 0.0),
    ("ATGC", 0.5),
    ("", 0.0),
    ("gcAT", 0.5),
])
def test_gc(seq, expected):
    assert gc_content(seq) == pytest.approx(expected)
~~~
Her tuple raporda kendi testi olur, böylece tam olarak hangi durumun başarısız olduğunu görürsün.

## Fixture'lar: yeniden kullanılabilir hazırlık
~~~python
# tests/conftest.py
import pytest
from pathlib import Path

@pytest.fixture
def tiny_fasta(tmp_path: Path) -> Path:
    path = tmp_path / "tiny.fasta"
    path.write_text(">a\nACGT\nAC\n>b\nGGG\n")
    return path

# tests/test_fasta.py
from seqtools.fasta import read_fasta

def test_read_fasta_multiline(tiny_fasta):
    records = list(read_fasta(str(tiny_fasta)))
    assert [r.id for r in records] == ["a", "b"]
    assert records[0].seq == "ACGTAC"
~~~
§tmp_path§ yerleşik bir fixture'dır: her test için yeni, otomatik temizlenen geçici bir klasör. Diğer faydalı yerleşikler: §capsys§ (yakalanan stdout/stderr), §monkeypatch§ (ortam değişkenlerini veya fonksiyonları geçici olarak değiştirme).

## Bir komut satırı betiğini test etmek
~~~python
from seqtools.cli import main

def test_cli_stats(tiny_fasta, capsys):
    exit_code = main(["stats", str(tiny_fasta)])
    out = capsys.readouterr().out
    assert exit_code == 0
    assert out.splitlines()[0].startswith("a\t6\t")

def test_cli_missing_file(tmp_path):
    with pytest.raises(SystemExit) as e:
        main(["stats", str(tmp_path / "nope.fa")])
    assert e.value.code != 0
~~~
Python konusunda §main(argv)§'nin bir argüman listesi almasının sebebi buydu: test onu doğrudan çağırır, subprocess gerekmez.

## Coverage
~~~bash
pip install pytest-cov
pytest --cov=seqtools --cov-report=term-missing
~~~
§term-missing§ hiçbir testin çalıştırmadığı satır numaralarını listeler. Coverage neyin **test edilmediğini** söyler, neyin doğru olduğunu değil: zayıf assert'lerle %100 coverage çok az şey kanıtlar. Sonuçları değiştiren kısımları, yani ayrıştırma ve filtreleme mantığını tam kapsamayı hedefle.

## Type hint'ler ve denetleyiciler
~~~python
def filter_by_qual(records: list[Variant], min_qual: float = 30.0) -> list[Variant]:
    return [v for v in records if v.qual is not None and v.qual >= min_qual]
~~~
~~~bash
pip install mypy
mypy src/              # veya: pyright src/
~~~
¦ Araç ¦ Neyi yakalar
¦ pytest ¦ bilinen girdilerde yanlış sonuçlar
¦ ruff ¦ stil, kullanılmayan kod, birçok olası hata
¦ mypy / pyright ¦ yanlış tipler: Path veya int beklenen yere str vermek, §None§'u unutmak
¦ coverage ¦ hiçbir testin çalıştırmadığı kod
!> Birbirinin sırasına, ağ erişimine veya repository dışındaki dosyalara bağlı testler başka makinelerde rastgele başarısız olur. Her test kendi girdilerini oluşturmalı (fixture'lar, §tmp_path§).

@ex
§parse_region§ için üç geçerli girdiyle parametrize bir test yaz ve §ValueError§ fırlatması gereken üç geçersiz girdi için ikinci bir parametrize test kullan.
@hint
İki fonksiyonda iki §@pytest.mark.parametrize§ dekoratörü; ikincisi içinde §pytest.raises§ kullanır.
@sol
~~~python
@pytest.mark.parametrize("text, expected", [
    ("chr1:1-10", ("chr1", 1, 10)),
    ("chrX:5-5", ("chrX", 5, 5)),
    ("MT:100-200", ("MT", 100, 200)),
])
def test_region_ok(text, expected):
    assert parse_region(text) == expected

@pytest.mark.parametrize("text", ["chr1:10-1", "chr1", "chr1:a-b"])
def test_region_bad(text):
    with pytest.raises(ValueError):
        parse_region(text)
~~~
Not: §"chr1"§ için §split(":")§ tek eleman döndürür, bu yüzden açma (unpacking) da ValueError fırlatır; fonksiyonunun mesajının hâlâ faydalı olduğunu kontrol et.

@ex
§tmp_path§ içinde küçük bir VCF dosyası oluşturan bir fixture ve QUAL filtrenin tam olarak doğru satırları tuttuğunu gösteren bir test yaz.
@hint
Başlık + QUAL değeri 10, 30 ve "." olan 3 kayıt yaz. "."nın ne yapması gerektiğine karar ver ve onu assert et.
@sol
~~~python
@pytest.fixture
def small_vcf(tmp_path):
    p = tmp_path / "s.vcf"
    p.write_text(
        "##fileformat=VCFv4.2\n"
        "#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\n"
        "chr1\t10\t.\tA\tG\t10\tPASS\t.\n"
        "chr1\t20\t.\tC\tT\t30\tPASS\t.\n"
        "chr1\t30\t.\tG\tA\t.\tPASS\t.\n"
    )
    return p

# main(), Python konusundaki (orta seviye) VCF filtre CLI'ıdır

def test_filter_keeps_qual30(small_vcf, tmp_path):
    out = tmp_path / "out.vcf"
    main([str(small_vcf), "--min-qual", "30", "--out", str(out)])
    body = [l for l in out.read_text().splitlines() if not l.startswith("#")]
    assert [l.split("\t")[1] for l in body] == ["20"]
~~~

@ex
Coverage, §read_fasta§'nın %85 kapsandığını ve eksik satırların "boş satır" dalı ile gzip dalı olduğunu söylüyor. İkisi için de test yaz.
@hint
Boş satırlar içeren bir dosya yaz; §gzip.open(path, "wt")§ ile gzip'li bir dosya yaz.
@sol
~~~python
import gzip

def test_blank_lines_ignored(tmp_path):
    p = tmp_path / "b.fa"
    p.write_text(">a\nAC\n\nGT\n")
    assert next(read_fasta(str(p))).seq == "ACGT"

def test_gzip(tmp_path):
    p = tmp_path / "g.fa.gz"
    with gzip.open(p, "wt") as fh:
        fh.write(">g\nAAA\n")
    assert next(read_fasta(str(p))).seq == "AAA"
~~~

@ex
Terminalden, **dalları** da (her §if§'in iki tarafı) ölçen bir HTML coverage raporu üret ve aç.
@hint
pytest-cov'da §--cov-branch§ ve §--cov-report=html§ var; rapor §htmlcov/§ klasörüne düşer.
@sol
~~~bash
pytest --cov=seqtools --cov-branch --cov-report=term-missing --cov-report=html
xdg-open htmlcov/index.html      # macOS: open htmlcov/index.html
explorer.exe "$(wslpath -w htmlcov/index.html)"   # Windows'ta WSL
~~~
Dal coverage'ı kısmi satırları gösterir: §else§ yolu hiç çalışmamış bir §if§. §htmlcov/§ ve §.coverage§'ı §.gitignore§'a ekle.

@ex
Test takımın 300 teste ulaştı ve yavaş geliyor. Terminalde en yavaş beş testi bul, sonra takımı tüm CPU çekirdeklerinde çalıştır.
@hint
pytest'te §--durations=N§ var. pytest-xdist eklentisi §-n§ ekler.
@sol
~~~bash
pytest --durations=5 -q
pip install pytest-xdist
pytest -n auto -q
~~~
Paralel çalıştırma ancak testler bağımsızsa işe yarar: her biri kendi §tmp_path§'ini kullanmalı ve asla ortak dosyalara yazmamalı.

@project
seqtools'u anlamlı assert'lerle en az %90 coverage'a çıkar: §conftest.py§'de fixture'lar, parametrize uç durumlar, §capsys§ ve §tmp_path§ ile CLI testleri ve tip denetimli bir §src/§ (mypy veya pyright, sıfır hata). pytest, ruff ve mypy ayarlarını §pyproject.toml§'ye koy ki her biri tek komutla çalışsın. Sonraki adım: onları CI'da otomatik çalıştır (CI/CD konusu).

@res docs | pytest: how to use fixtures | https://docs.pytest.org/en/stable/how-to/fixtures.html | Kapsamlar (scope), conftest.py ve yerleşik fixture'lar.
@res docs | pytest: parametrizing tests | https://docs.pytest.org/en/stable/how-to/parametrize.html | Resmi rehber.
@res docs | pytest-cov | https://pytest-cov.readthedocs.io/en/latest/ | pytest'ten coverage raporları.
@res docs | mypy: getting started | https://mypy.readthedocs.io/en/stable/getting_started.html | Adım adım tip denetimi.
@res book | Python Testing with pytest, 2nd ed. (Brian Okken) | https://pragprog.com/titles/bopytest2/python-testing-with-pytest-second-edition/ | Pratik pytest kitabı.
@res docs | pytest-xdist | https://pytest-xdist.readthedocs.io/en/stable/ | Testleri CPU çekirdeklerine dağıtarak paralel çalıştır.
@res blog | Test & Code podcast archive (Brian Okken) | https://testandcode.com/ | Test pratiği üzerine kısa bölümler; yolda dinlemek için iyi.

@check Birçok girdi durumu için parametrize kullanıyorum
@check Test girdilerini fixture'lar ve tmp_path ile oluşturuyorum
@check Bir CLI'ın çıktısını ve çıkış kodlarını test ediyorum
@check Bir coverage raporunu okuyup test edilmemiş dallar için test ekliyorum
@check Type hint'ler ekliyor ve mypy veya pyright'ın bildirdiklerini düzeltiyorum
@check Test ayarlarım pyproject.toml'de
@check Terminalden dal (branch) coverage raporları üretiyorum
@check Yavaş testleri §--durations§ ile buluyor ve takımı paralel çalıştırıyorum
`,

advanced: String.raw`
@time 6–8 sa
@goal Veri pipeline'larını küçük fixture veri setleriyle uçtan uca test et
@goal Aklına gelmeyen uç durumları bulmak için property-based testing kullan
@goal Veriyi çalışma anında şemalar ve assert'lerle doğrula
@goal Yavaş veya harici bağımlılıkları mock'larla yalıt
@goal Kod inceleme, refactoring ve dokümantasyon pratiklerini uygula

## Veri işleri için test piramidi
¦ Seviye ¦ Ne ¦ Hız ¦ Örnek
¦ birim (unit) ¦ tek bir fonksiyon ¦ milisaniyeler ¦ §gc_content§
¦ entegrasyon ¦ gerçek dosyalarla birkaç parça ¦ saniyeler ¦ CLI FASTA okur, TSV yazar
¦ uçtan uca ¦ küçük bir veri setinde tüm pipeline ¦ dakikalar ¦ §nextflow run . -profile test§ ve çıktıları karşılaştırma
¦ veri doğrulama ¦ çalışma anında gerçek girdi ve çıktılar üzerinde kontroller ¦ değişir ¦ şema §qual >= 0§ der
Testlerin çoğu hızlı birim testleri olmalı; birkaç uçtan uca test parçaların birbirine uyduğunu kanıtlar. nf-core, Nextflow modülleri ve pipeline'ları için snapshot karşılaştırmalı **nf-test** kullanır (Nextflow konusuna bak).

## Snapshot (golden file) testleri
~~~python
def test_report_matches_golden(tmp_path):
    out = tmp_path / "report.tsv"
    main(["stats", "tests/data/tiny.fasta", "--out", str(out)])
    assert out.read_text() == Path("tests/data/tiny.expected.tsv").read_text()
~~~
Çıktı bilerek değiştiğinde golden dosyayı yeniden üret ve farkı pull request'te incele. Çıktılarda zaman damgalarından ve mutlak yollardan kaçın ya da karşılaştırmadan önce onları temizle.

## Hypothesis ile property-based testing
Örnek seçmek yerine **herhangi bir** geçerli girdiyi ve her zaman doğru olması gereken bir özelliği tarif et:
~~~python
from hypothesis import given, strategies as st

dna = st.text(alphabet="ACGT", max_size=200)

@given(dna)
def test_revcomp_twice_is_identity(seq):
    assert reverse_complement(reverse_complement(seq)) == seq

@given(dna)
def test_gc_between_0_and_1(seq):
    assert 0.0 <= gc_content(seq) <= 1.0
~~~
Hypothesis yüzlerce girdi üretir ve biri başarısız olduğunda onu en küçük başarısız örneğe kadar **küçültür** (shrink).

## Sadece kodu değil veriyi de doğrulamak
~~~python
import pandera.pandas as pa   # eski sürümler: import pandera as pa

schema = pa.DataFrameSchema({
    "sample": pa.Column(str, unique=True),
    "reads": pa.Column(int, pa.Check.ge(0)),
    "condition": pa.Column(str, pa.Check.isin(["control", "treated"])),
})
df = schema.validate(pd.read_csv("samples.csv"))   # net bir raporla hata fırlatır
~~~
Sınırlarda doğrula: veri girerken (örnek tabloları, harici tablolar) ve çıkmadan önce (nihai tablolar). Pydantic aynı şeyi JSON ve ayar dosyaları için yapar.

## Mock'lar: dış dünyayı yalıtmak
~~~python
def test_fetch_uses_cache(monkeypatch):
    calls = []
    def fake_get(url, timeout):
        calls.append(url)
        return FakeResponse(text=">x\nACGT\n")
    monkeypatch.setattr("seqtools.remote.requests.get", fake_get)
    fetch_sequence("NM_000546")
    fetch_sequence("NM_000546")
    assert len(calls) == 1
~~~
Ağı, saatleri ve pahalı araçları mock'la; test etmeye çalıştığın kodu asla mock'lama.
!> Ağır mock'lanmış testler gerçek sistem bozukken geçebilir. Gerçek (küçük) dosyalar ve gerçek araçlar kullanan en az bir entegrasyon testi tut.

## Testlerin ötesinde kalite
- **Kod inceleme kontrol listesi**: PR'ın söylediğini yapıyor mu; yeni davranış için testler var mı; adlar açık mı; hatalar ele alınmış mı; yeni gelen biri çalıştırabilir mi?
- Testler her adımdan sonra geçerken küçük adımlarla **refactor** et: fonksiyon çıkar, yeniden adlandır, tekrarı kaldır.
- **Dokümantasyon**: herkese açık fonksiyonlar için docstring'ler, kurulum ve 1 dakikalık örnek içeren bir README, bir CHANGELOG. MkDocs gibi araçlar Markdown'dan bir site oluşturur.
- **Yavaş testleri işaretle** (§@pytest.mark.slow§) ve ayrı çalıştır: hızlı yerel çalıştırmalar için §pytest -m "not slow"§.

@ex
§kmer_counts(seq, k)§ için iki Hypothesis özelliği yaz.
@hint
Tüm sayımların toplamı ne olmalı? Her anahtarın uzunluğu ne olmalı?
@sol
~~~python
@given(st.text(alphabet="ACGT", max_size=100), st.integers(1, 6))
def test_kmer_properties(seq, k):
    counts = kmer_counts(seq, k)
    assert sum(counts.values()) == max(len(seq) - k + 1, 0)
    assert all(len(kmer) == k for kmer in counts)
~~~

@ex
Bir örnek tablosu bazen negatif read sayılarıyla ve "contol" yazım hatalı bir koşulla geliyor. Bunu nerede ve nasıl yakalarsın?
@hint
Sınırda, bir şemayla, herhangi bir analiz çalışmadan önce.
@sol
Okuduktan hemen sonra bir pandera şemasıyla (§Check.ge(0)§, §Check.isin([...])§) ya da pipeline'ın kendi girdi şemasıyla doğrula (nf-core örnek tabloları için §nextflow_schema.json§ ve nf-schema kullanır). Hatalı satırları listeleyen bir mesajla hızlıca başarısız ol; onları asla sessizce atma.

@ex
Test takımın 12 dakika sürüyor çünkü 3 test gerçek bir hizalayıcı (aligner) çalıştırıyor. Bu testleri kaybetmeden hızlı geri bildirimi nasıl korursun?
@hint
Marker'lar ve ayrı CI job'ları.
@sol
Onları §@pytest.mark.slow§ ile işaretle (marker'ı §pyproject.toml§'de kaydet), yerelde ve her push'ta §pytest -m "not slow"§ çalıştır, tüm takımı gece veya main'e merge etmeden önce çalıştır. Daha küçük bir fixture veri setinin onları yeterince hızlandırıp hızlandırmadığına da bak.

@ex
§v0.2.0§ tag'inde geçen bir test şimdi, 40 commit sonra başarısız oluyor. Commit'leri elle kontrol etmeden, terminalden Git ve pytest kullanarak onu bozan commit'i tam olarak bul.
@hint
§git bisect§ geçmiş üzerinde ikili arama yapar. §git bisect run CMD§ komutun çıkış kodunu kullanır: 0 iyi, sıfırdan farklı kötü demektir.
@sol
~~~bash
git bisect start
git bisect bad                 # mevcut commit bozuk
git bisect good v0.2.0         # bu tag sağlamdı
git bisect run pytest -q -x tests/test_fasta.py::test_read_fasta_multiline
# ... "abc1234 is the first bad commit"
git bisect reset               # başladığın yere geri dön
~~~
40 commit'i aramak için yaklaşık altı test çalıştırması yeter (2⁶ = 64).

@ex
Her §git commit§'te ruff'ın otomatik çalışmasını sağla ki formatlanmamış kod hiç commit'lenmesin. Terminalden kur.
@hint
pre-commit aracı §.pre-commit-config.yaml§'ı okur ve bir Git hook'u kurar. §pre-commit autoupdate§ en son sürümleri doldurur.
@sol
~~~yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.8.0          # yer tutucu; autoupdate en yeni tag'i yazar
    hooks:
      - id: ruff
        args: [--fix]
      - id: ruff-format
~~~
~~~bash
pip install pre-commit
pre-commit autoupdate
pre-commit install            # hook'u .git/hooks'a ekler
pre-commit run --all-files    # tüm repository'yi bir kez kontrol et
~~~
Bundan sonra lint hatası olan bir commit durdurulur ve düzeltmeler uygulanır; onları incele, tekrar §git add§ yap ve commit'le.

@project
Tüm aracını veya küçük pipeline'ını küçük bir veri setinde çalıştırıp golden dosyalarla karşılaştıran bir uçtan uca test ekle; her saf fonksiyon için Hypothesis özellikleri ekle; girdileri pandera veya pydantic ile doğrula; tüm ağ erişimini mock'la. Test stratejisini (her seviyede neyin test edildiği ve neden) §TESTING.md§'de belgele.

@res docs | Hypothesis documentation | https://hypothesis.readthedocs.io/en/latest/ | Python için property-based testing.
@res docs | pandera | https://pandera.readthedocs.io/en/stable/ | DataFrame şemaları ve doğrulama.
@res docs | nf-test | https://www.nf-test.com/ | Nextflow pipeline'ları için test çatısı.
@res docs | pytest: monkeypatch | https://docs.pytest.org/en/stable/how-to/monkeypatch.html | Fonksiyonları ve ortam değişkenlerini güvenle yamala.
@res paper | Ten simple rules for making research software more robust (PLOS Comp Biol, 2017) | https://doi.org/10.1371/journal.pcbi.1005412 | Kısa, pratik ve hâlâ güncel.
@res docs | Google Engineering Practices: code review | https://google.github.io/eng-practices/review/ | Nasıl inceleme yapılır ve incelenir.
@res tool | pre-commit | https://pre-commit.com/ | Her commit'ten önce linter ve formatlayıcı çalıştıran Git hook'ları.
@res blog | What is property-based testing? (Hypothesis) | https://hypothesis.works/articles/what-is-property-based-testing/ | Hypothesis yazarlarından kısa bir makale.

@check Testleri birim, entegrasyon ve uçtan uca olarak yapılandırıyorum
@check Çıktılar için golden-file testleri kullanıyor ve farklarını inceliyorum
@check Hypothesis ile property-based testler yazıyorum
@check Girdi ve çıktı verisini şemalarla doğruluyorum
@check Harici servisleri mock'luyor ama gerçek entegrasyon testlerini tutuyorum
@check Yavaş testleri marker'larla ayırıyorum
@check Kodu bir kontrol listesiyle inceliyor ve küçük, test edilmiş adımlarla refactor ediyorum
@check Bir testi bozan commit'i §git bisect run§ ile buluyorum
@check pre-commit her commit'ten önce formatlayıcılarımı ve linter'larımı çalıştırıyor
`
}
});
