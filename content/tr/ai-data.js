S2S.tr({
id: "ai-data",
title: "AI'ya hazır veri setleri",
blurb: "Ham tabloları ve belgeleri, modellerin ve ajanların güvenle kullanabileceği belgelenmiş, temiz, sürümlenmiş veri setlerine dönüştür: veri kartları, tekrar temizleme, kişisel veri yönetimi, parçalama (chunking), JSONL ve embedding'ler.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal Bir veri setini temiz olmanın ötesinde "AI'ya hazır" yapan şeyi açıklamak
@goal Kökeni, içeriği, kullanımları ve sınırları kapsayan bir veri kartı (datasheet) yazmak
@goal FAIR ilkelerini uygulamak ve bir lisans seçmek
@goal Tablo halindeki bir veri setini tekrarlanabilir şekilde temizlemek ve her değişikliği kaydetmek
@goal Veriyi sızıntı olmadan train, validation ve test kümelerine bölmek

## "AI'ya hazır" ne demek
Bir veri seti, başka biri (ya da bir model pipeline'ı) onu sana soru sormadan **doğru** kullanabildiğinde AI'ya hazırdır. Bunun için gerekenler:
- **Temiz, tutarlı değerler**: tipler, birimler, kategoriler ve eksik değerler her yerde aynı şekilde ele alınmış.
- **Dokümantasyon**: nereden geldiği, her alanın ne anlama geldiği, bilinen sorunlar, amaçlanan kullanımlar.
- **Hukuki ve etik onay**: lisans, onam, beklenmedik kişisel veri yok.
- **Tekrarlanabilirlik**: sonuçlar izlenebilsin diye temizlik kodu ve bir sürüm tanımlayıcısı.
- **Makine dostu bir format**: birleştirilmiş hücreli bir tablo değil, şemalı Parquet ya da JSON Lines.

## Veri kartları ve datasheet'ler
"Datasheets for Datasets" (Gebru ve ark.) her veri seti için standart bir soru kümesinin yanıtlanmasını önerdi; Hugging Face **veri kartları** (dataset card) bunun pratik bir sürümüdür: en üstte YAML metadata bulunan bir §README.md§.
~~~markdown
---
license: cc-by-4.0
language: [en]
task_categories: [tabular-classification]
size_categories: [1K<n<10K]
---
# Liver RNA-seq QC metrics

## Dataset summary
QC metrics for 2,314 liver RNA-seq libraries sequenced 2021–2025 at <lab>.

## Fields
| field | type | description |
| sample_id | string | anonymised ID, S0001–S2314 |
| rin | float | RNA integrity number, 1–10; null if not measured |
| passed_qc | bool | label: library passed manual QC |

## Collection and processing
How samples were collected, which pipeline version computed the metrics, what was removed and why.

## Intended uses and limitations
Training QC classifiers. Not suitable for clinical decisions. Brain tissue is absent.

## Personal and sensitive information
No direct identifiers. Ages are binned to 10-year groups.
~~~

## FAIR ilkeleri
¦ İlke ¦ Anlamı ¦ Pratikte
¦ Findable (bulunabilir) ¦ başkaları onu keşfedebilir ¦ kalıcı tanımlayıcı (DOI), zengin metadata, bir depoda indekslenmiş
¦ Accessible (erişilebilir) ¦ standart yollarla alınabilir ¦ HTTPS ile indirme, açık erişim koşulları (kısıtlı olsa bile)
¦ Interoperable (birlikte çalışabilir) ¦ başka veri ve araçlarla çalışır ¦ açık formatlar, standart sözlükler (ontolojiler, birimler)
¦ Reusable (yeniden kullanılabilir) ¦ doğru şekilde yeniden kullanılabilir ¦ lisans, köken bilgisi, ayrıntılı dokümantasyon
Zenodo veri setleri ve kod için ücretsiz DOI verir; Hugging Face Hub ML veri setlerinin yaygın evidir.

## Lisanslama
¦ Lisans ¦ İzin verdiği ¦ Not
¦ CC0 ¦ her şey ¦ kamu malı beyanı
¦ CC BY 4.0 ¦ atıfla her şey ¦ açık veri için yaygın
¦ CC BY-NC ¦ yalnızca ticari olmayan ¦ birçok şirketin kullanmasını engeller
¦ ODbL ¦ veritabanları için aynı lisansla paylaşım ¦ OpenStreetMap tarafından kullanılır
¦ Özel / veri kullanım sözleşmesi ¦ sözleşme ne diyorsa ¦ klinik veriler için tipik
!> "Herkese açık indirilebilir" olması "eğitim için serbestçe kullanılabilir" demek değildir. Her kaynağın lisansını ve kullanım koşullarını kontrol et ve kaydını tut. İnsan katılımcılardan gelen veriler ayrıca yeni kullanımı kapsayan bir onam gerektirir.

## Tekrarlanabilir temizlik
Asla bir tabloda elle temizleme. Ham dosyayı okuyup temizini yazan bir betik yaz; böylece her değişiklik görünür ve tekrarlanabilir olur:
~~~python
import pandas as pd
raw = pd.read_csv("raw/qc_metrics.csv", dtype=str)
df = raw.copy()
df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
df["rin"] = pd.to_numeric(df["rin"].replace({"NA": None, "n/a": None, "-": None}), errors="coerce")
df["tissue"] = df["tissue"].str.strip().str.lower().replace({"lvr": "liver"})
df = df.drop_duplicates()
print(f"rows: {len(raw)} -> {len(df)}; rin missing: {df['rin'].isna().mean():.1%}")
df.to_parquet("clean/qc_metrics.parquet", index=False)
~~~

## Sızıntısız bölmeler
Bir model, hiç görmediği bir **test** kümesinde değerlendirilir. **Sızıntı** (leakage), test bilgisinin eğitime ulaştığı ve sonuçları olduğundan iyi gösteren her yoldur.
- Satırlar ilişkiliyse **gruba** göre böl: bir hastanın tüm örnekleri aynı kümeye gider (scikit-learn'de §GroupShuffleSplit§).
- Geleceği tahmin ediyorsan **zamana** göre böl: eski verilerle eğit, yenilerle test et.
- Kümeler arasındaki **neredeyse-tekrarları** kaldır (Orta seviyeye bak).
- Rastgele tohumu sabitle ve bölme atamasını bir sütun olarak kaydet.

@ex
Veri setinde hasta başına 3 örnek var. Rastgele 80/20 satır bölmesi 0,95 doğruluk veriyor; hasta düzeyinde bölme 0,78 veriyor. Hangi sayıyı raporlarsın ve neden?
@hint
Modelin yeni hastalarda nasıl kullanılacağına hangi bölme uyuyor?
@sol
0,78'i raporla. Satır bölmesinde aynı hastanın örnekleri hem eğitimde hem testte bulunur; böylece model genel örüntüyü öğrenmek yerine hastayı tanıyabilir. Yeni hastalar asla eğitim verisinde olmaz, bu yüzden gerçek performansı hasta düzeyinde bölme tahmin eder.

@ex
Kendi veri setlerinden biri için bir veri kartının "Amaçlanan kullanımlar ve sınırlamalar" ve "Kişisel bilgiler" bölümlerini yaz.
@hint
Kim kullanmamalı? Hangi popülasyonlar, dokular ya da zaman aralıkları eksik? Bir kişiyi ne tanımlayabilir?
@sol
İyi bir yanıt, somut sınırları ("yalnızca Avrupa kökenli donörler; yalnızca Illumina NovaSeq; RIN 2023 öncesi ve sonrası iki farklı cihazla ölçüldü") ve somut korumaları ("tarihler hasta başına kaydırıldı; yaşlar gruplandı; serbest metin notları kaldırıldı") adlandırır; "sorumlu kullanın" gibi genel ifadeleri değil.

@ex
Grup farkındalıklı bir train/test bölmesi oluştur ve atamayı kaydet.
@hint
§groups=df["patient_id"]§ ile §sklearn.model_selection.GroupShuffleSplit§.
@sol
~~~python
from sklearn.model_selection import GroupShuffleSplit
gss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
train_idx, test_idx = next(gss.split(df, groups=df["patient_id"]))
df["split"] = "train"
df.loc[df.index[test_idx], "split"] = "test"
assert not set(df.loc[df.split == "train", "patient_id"]) & set(df.loc[df.split == "test", "patient_id"])
~~~

@ex
**Terminalde:** kaydettiğin bölmeyi Python açmadan sızıntı ve denge açısından kontrol et: küme başına satır ve hasta sayısı, her kümede §passed_qc§ oranı ve birden fazla kümede görünen her hasta.
@hint
DuckDB CLI Parquet'i doğrudan okur. Hasta başına §count(DISTINCT split) > 1§ sızıntıları bulur. Ortalamasını almak için bir boolean'ı tamsayıya dönüştür.
@sol
~~~bash
duckdb <<'SQL'
SELECT split, count(*) AS rows, count(DISTINCT patient_id) AS patients,
       round(avg(passed_qc::INTEGER), 3) AS pass_rate
FROM 'clean/qc_metrics.parquet' GROUP BY ALL ORDER BY split;

SELECT patient_id FROM 'clean/qc_metrics.parquet'
GROUP BY patient_id HAVING count(DISTINCT split) > 1;
SQL
~~~
İkinci sorgu hiç satır döndürmemeli. Kümeler arasında çok farklı geçme oranları, veri kartında bir cümleyi hak eder.

@ex
**Terminalde:** yayımlamadan önce bir sağlama toplamı (checksum) listesi oluştur; böylece herkes tam olarak senin dosyalarına sahip olduğunu doğrulayabilir. Sonra bozuk bir indirmeyi simüle et ve doğrulamanın bunu yakaladığını göster.
@hint
§sha256sum files > SHA256SUMS§ listeyi yazar; §sha256sum -c SHA256SUMS§ kontrol eder (macOS'ta: §shasum -a 256§). Bozulmayı simüle ederken bir kopya üzerinde çalış.
@sol
~~~bash
cd release/
sha256sum *.parquet README.md > SHA256SUMS
sha256sum -c SHA256SUMS                 # her satır: OK

cp -r ../release /tmp/check && cd /tmp/check
echo "x" >> qc_metrics.parquet           # bir dosyayı boz
sha256sum -c SHA256SUMS                 # qc_metrics.parquet: FAILED
~~~
§SHA256SUMS§'ı verinin yanında yayımla ve kartta ondan bahset. Zenodo ve Hugging Face Hub da sağlama toplamlarını gösterir, ama liste dosyalarla birlikte taşınır.

@project
Alanından herkese açık bir veri seti seç (örneğin bir GEO serisinin metadata'sı artı işlenmiş bir matris). §clean.py§ yaz, kaydedilmiş grup farkındalıklı bir bölme sütunu olan bir Parquet dosyası üret ve eksiksiz bir veri kartı yaz (özet, alan tablosu, toplama, işleme, amaçlanan kullanımlar, sınırlamalar, kişisel bilgiler, lisans, atıf). Lisans izin veriyorsa Zenodo'da ya da Hugging Face Hub'da yayımla; vermiyorsa özel bir depoda tut.

@res paper | Datasheets for Datasets (Gebru et al.) | https://arxiv.org/abs/1803.09010 | Her veri setinin yanıtlaması gereken sorular.
@res docs | Hugging Face: dataset cards | https://huggingface.co/docs/hub/datasets-cards | Kart yapısı ve YAML metadata.
@res docs | GO FAIR: FAIR principles | https://www.go-fair.org/fair-principles/ | 15 alt ilkenin açıklaması.
@res docs | Creative Commons licenses | https://creativecommons.org/licenses/ | Her lisansın neye izin verdiği.
@res docs | scikit-learn: cross-validation and group splits | https://scikit-learn.org/stable/modules/cross_validation.html | Grup, katmanlı ve zaman serisi bölücüleri.
@res paper | The FAIR Guiding Principles (Wilkinson et al., 2016) | https://www.nature.com/articles/sdata201618 | FAIR'i tanımlayan orijinal açık erişimli makale.
@res course | Hugging Face LLM course: the Datasets library | https://huggingface.co/learn/llm-course/chapter5/1 | Veri setlerini yükleme, temizleme ve paylaşma üzerine ücretsiz bölüm.
@res video | Hugging Face on YouTube | https://www.youtube.com/@HuggingFace | Hub ve Datasets anlatımları dahil resmi eğitimler.

@check Bir veri setini temiz değerlerin ötesinde AI'ya hazır yapan şeyleri sıralayabiliyorum
@check Kullanımlar, sınırlamalar ve kişisel bilgi bölümleri olan bir veri kartı yazdım
@check Dört FAIR ilkesini örneklerle açıklayabiliyorum
@check Kullandığım her kaynağın lisansını ve onamını kontrol ediyorum
@check Tüm temizliğim bir betikte, asla elle değil
@check Satırlar ilişkiliyse veriyi gruba ya da zamana göre bölüyorum
@check Bölmeleri terminalden kontrol ediyor ve sağlama toplamları yayımlıyorum
`,

intermediate: String.raw`
@time 8–10 saat
@goal Birebir ve neredeyse-aynı kayıt ve belgeleri kaldırmak
@goal Kişisel bilgileri tespit edip kaldırmak ya da maskelemek
@goal Belgeleri metne ayrıştırmak ve metadata'lı parçalara bölmek
@goal İnce ayar (fine-tuning) ve değerlendirme için JSON Lines veri setleri yazmak
@goal Kayıtları bir şemaya göre doğrulamak

## Tekrar temizleme
Tekrarlar bazı örnekleri şişirir, modelleri yanlı yapar ve kümeler arasında sızar.
- **Birebir**: normalizasyondan sonra (küçük harf, kırpılmış boşluk) aynı. Her kaydın hash'ini al ve tekrarları at.
- **Neredeyse-aynı**: hemen hemen aynı (alt bilgisi değişmiş bir belge). Kelime shingle'ları üzerinde MinHash ile locality-sensitive hashing (LSH) kullan.
~~~python
import hashlib, re
def norm(t): return re.sub(r"\s+", " ", t.lower()).strip()
seen, unique = set(), []
for doc in docs:
    h = hashlib.sha256(norm(doc["text"]).encode()).hexdigest()
    if h not in seen:
        seen.add(h); unique.append(doc)
~~~
~~~python
from datasketch import MinHash, MinHashLSH
def mh(text, k=5):
    m = MinHash(num_perm=128)
    words = text.lower().split()
    for i in range(max(1, len(words) - k + 1)):
        m.update(" ".join(words[i:i + k]).encode())
    return m

lsh = MinHashLSH(threshold=0.8, num_perm=128)   # ~%80 Jaccard benzerliği
keep = []
for i, doc in enumerate(unique):
    m = mh(doc["text"])
    if not lsh.query(m):                         # henüz benzer bir şey tutulmadı
        lsh.insert(str(i), m); keep.append(doc)
~~~

## Kişisel bilgiler (PII)
İsimler, e-posta adresleri, telefon numaraları, adresler, kimlik numaraları, tam doğum tarihleri; sağlık verisinde ayrıca tıbbi kayıt numaraları ve konumla birleşen nadir tanılar. Seçenekler:
¦ Teknik ¦ Örnek ¦ Geri alınabilir mi?
¦ Kaldırma ¦ serbest metin notları sütununu at ¦ hayır
¦ Maskeleme ¦ "Call me at [PHONE]" ¦ hayır
¦ Takma adlandırma ¦ hasta adı → P0042 (anahtar ayrı tutulur) ¦ evet, anahtarla
¦ Genelleştirme ¦ yaş 54 → 50–59; posta kodu → bölge ¦ hayır
¦ Tarih kaydırma ¦ bir hastanın tüm tarihleri aynı rastgele farkla kaydırılır ¦ hayır
Microsoft Presidio, PII bulup anonimleştirmek için düzenli ifadeleri ve adlandırılmış varlık tanımayı birleştirir:
~~~python
from presidio_analyzer import AnalyzerEngine
from presidio_anonymizer import AnonymizerEngine
text = "Patient John Smith (john@example.org) was seen on 3 May."
results = AnalyzerEngine().analyze(text=text, language="en")
print(AnonymizerEngine().anonymize(text=text, analyzer_results=results).text)
# Patient <PERSON> (<EMAIL_ADDRESS>) was seen on <DATE_TIME>.
~~~
!> Otomatik PII tespiti bazı şeyleri kaçırır (alışılmadık isimler, tuhaf formattaki ID'ler, başka dillerdeki tanımlayıcılar). Bunu ilk geçiş olarak gör, çıktıdan elle örnek incele ve takma adlandırılmış verinin GDPR/KVKK altında hâlâ kişisel veri olduğunu unutma.

## Belgelerden parçalara
Geri getirme (retrieval) ve birçok ajan görevi **parçalar** (chunk) üzerinde çalışır: embedding'e ve bir prompt'a sığacak kadar küçük, tek başına anlam taşıyacak kadar büyük pasajlar.
1. Yapıyı koruyarak metne **ayrıştır**: başlıklar, tablolar, sayfa numaraları (araçlar: §pypdf§, §pymupdf§, Docling, Unstructured).
2. **Temizle**: tekrarlanan üst ve alt bilgileri kaldır, tirelemeyi düzelt, boşlukları normalize et.
3. **Böl**: önce yapıya göre (bölümler, paragraflar), sonra küçük bir örtüşmeyle uzunluğa göre.
4. **Metadata ekle**: kaynak, başlık, bölüm, sayfa, tarih, lisans, sabit bir parça ID'si.
~~~python
def chunk(text, size=1200, overlap=200):
    """Split on paragraph boundaries into chunks of about size characters."""
    paras, chunks, cur = [p.strip() for p in text.split("\n\n") if p.strip()], [], ""
    for p in paras:
        if cur and len(cur) + len(p) > size:
            chunks.append(cur)
            cur = cur[-overlap:]                     # biraz bağlamı devret
        cur = (cur + "\n\n" + p).strip()
    if cur: chunks.append(cur)
    return chunks

records = [{"id": f"{doc_id}-{i:04d}", "text": c, "source": path, "section": sec}
           for i, c in enumerate(chunk(text))]
~~~
Tipik başlangıç boyutları %10–20 örtüşmeyle 200–800 token'dır; bunları geri getirme değerlendirmesiyle ayarla (RAG konusuna bak).

## JSON Lines
Satır başına bir JSON nesnesi: akışla işlenebilir, eklenebilir ve ince ayar ile değerlendirme araçları için standart girdi.
~~~json
{"id": "q-0001", "messages": [{"role": "user", "content": "What does RIN measure?"}, {"role": "assistant", "content": "RNA integrity, on a scale from 1 (degraded) to 10 (intact)."}]}
{"id": "q-0002", "messages": [{"role": "user", "content": "Is RIN 4 acceptable for RNA-seq?"}, {"role": "assistant", "content": "Usually not for poly-A selection; consider rRNA depletion protocols."}]}
~~~
~~~json
{"id": "ev-001", "input": "Which gene encodes p53?", "expected": "TP53", "tags": ["genetics", "easy"]}
~~~
Kesin alan adları araca bağlıdır (sohbet "messages" listeleri yaygın ince ayar formatıdır; değerlendirme setlerinde genellikle girdi, beklenen çıktı ve etiketler bulunur). Satır başına bir tane olacak şekilde §json.dumps(obj, ensure_ascii=False)§ ile yaz ve §pd.read_json(path, lines=True)§ ile geri oku.

## Her kaydı doğrula
~~~python
from pydantic import BaseModel, Field
class Chunk(BaseModel):
    id: str
    text: str = Field(min_length=50, max_length=6000)
    source: str
    section: str | None = None

bad = []
with open("chunks.jsonl", encoding="utf-8") as f:
    for n, line in enumerate(f, 1):
        try: Chunk.model_validate_json(line)
        except Exception as e: bad.append((n, str(e)[:120]))
print(len(bad), "invalid lines")
~~~

@ex
Tekrar temizleme neden train/test bölmesinden **önce** yapılmalı ve aksi halde ne yanlış gider?
@hint
Bir belgenin ve neredeyse-kopyasının farklı taraflara düştüğünü düşün.
@sol
Neredeyse-aynı kayıtlar train ve test arasında bölünürse model eğitim sırasında test örneklerini fiilen görmüş olur, bu yüzden test skorları şişer (sızıntı). Önce tüm derlemin tekrarlarını temizle, sonra böl; ideal olarak kaynağa göre de grupla.

@ex
E-posta adreslerini ve telefon numarasına benzeyen dizeleri düzenli ifadelerle maskeleyen bir fonksiyon yaz ve kaçıracağı iki tür PII'yi listele.
@hint
Basit bir e-posta deseni ve bir rakam dizisi deseniyle §re.sub§.
@sol
~~~python
import re
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"\+?\d[\d\s().-]{7,}\d")
def mask(t): return PHONE.sub("[PHONE]", EMAIL.sub("[EMAIL]", t))
~~~
İsimleri, adresleri, alışılmadık formattaki kayıt numaralarını ve dolaylı tanımlayıcıları (nadir hastalık artı küçük kasaba) kaçırır. Uzun erişim numaraları (accession ID) gibi PII olmayan sayıları da maskeleyebilir; bu yüzden örnekleri elle kontrol et.

@ex
Bir Markdown dosyaları klasörünü, her §##§ bölümü için bir parça olacak şekilde, her birinde §id§, §source§, §section§ ve §text§ bulunan §chunks.jsonl§'a dönüştür.
@hint
§## § ile başlayan satırlarda böl; başlık metnini §section§ olarak tut.
@sol
~~~python
import json, re
from pathlib import Path
with open("chunks.jsonl", "w", encoding="utf-8") as out:
    for p in Path("docs").glob("*.md"):
        parts = re.split(r"(?m)^## ", p.read_text(encoding="utf-8"))
        for i, part in enumerate(parts):
            title, _, body = part.partition("\n") if i else ("(intro)", "", part)
            if body.strip():
                rec = {"id": f"{p.stem}-{i:03d}", "source": str(p), "section": title.strip(), "text": body.strip()}
                out.write(json.dumps(rec, ensure_ascii=False) + "\n")
~~~

@ex
**Terminalde:** §chunks.jsonl§'ı §jq§ ile tanı: kaç kayıt var, kaynak başına kaç parça var (ilk 10), hangi ID'ler tekrarlanıyor ve hangi parçalar 50 karakterden kısa?
@hint
§jq -r '.field'§ kayıt başına bir ham değer yazdırır; §sort§, §uniq -c§ ve §uniq -d§ ile birleştir. §select(...)§ yalnızca eşleşen kayıtları tutar; §-c§ onları sıkışık yazdırır.
@sol
~~~bash
wc -l chunks.jsonl
jq -r '.source' chunks.jsonl | sort | uniq -c | sort -nr | head
jq -r '.id' chunks.jsonl | sort | uniq -d                  # hiçbir şey yazdırmamalı
jq -c 'select((.text | length) < 50) | {id, text}' chunks.jsonl | head
~~~
Bu dört komut, hiçbir Python kodu çalışmadan önce bozuk dışa aktarımların çoğunu saniyeler içinde yakalar.

@ex
**Terminalde:** §chunks.jsonl§'ın her satırını geçerli, geçersiz JSON ya da zorunlu bir alanı (§id§, §text§) eksik olarak sınıflandır ve büyük-küçük harf ile boşluklar normalize edildikten sonra birebir tekrarlanan metinleri say.
@hint
§jq -R§ her satırı ham bir dize olarak okur; §try (fromjson ...) catch "..."§ bozuk satırları ele alır. §gsub("\\s+"; " ")§ ve §ascii_downcase§ metni normalize eder, böylece her kayıt tek satırda yazdırılır.
@sol
~~~bash
jq -R -r 'try (fromjson | if has("id") and has("text") then "ok" else "missing-field" end)
          catch "invalid-json"' chunks.jsonl | sort | uniq -c

jq -r '.text | gsub("\\s+"; " ") | ascii_downcase' chunks.jsonl | sort | uniq -d | wc -l
~~~
İlk komut yalnızca bir §ok§ sayısı yazdırmalı. İkincisi birden fazla kez geçen metinlerin sayısını verir: bölmeden ya da embedding'e çevirmeden önce bunları kaldır.

@project
Gelecekteki bir asistan için bir belge veri seti oluştur: kullanma iznin olan 50–200 belge topla (protokoller, SOP'ler, açık erişimli makaleler, dokümantasyon). Ayrıştır, temizle, tekrarları temizle (birebir ve MinHash), PII'yi maskele, metadata ile parçala, Pydantic ile doğrula ve §chunks.jsonl§ yaz. Ayrıca her yanıtı içeren parça ID'leriyle birlikte §eval.jsonl§ olarak 30 soru–cevap çifti yaz. Her adımdaki sayıları içeren bir veri kartı ekle.

@res docs | Microsoft Presidio | https://microsoft.github.io/presidio/ | Metin ve görüntüler için PII tespiti ve anonimleştirme.
@res docs | datasketch: MinHash LSH | https://ekzhu.com/datasketch/lsh.html | Ölçekte neredeyse-tekrar tespiti.
@res docs | Docling | https://docling-project.github.io/docling/ | PDF, DOCX ve HTML'i tablolar dahil yapılandırılmış metne dönüştürür.
@res docs | JSON Lines format | https://jsonlines.org/ | Satır başına bir nesne geleneği.
@res docs | Pydantic | https://docs.pydantic.dev/latest/ | Kayıtlar için şema doğrulama.
@res paper | Deduplicating Training Data Makes Language Models Better (Lee et al.) | https://arxiv.org/abs/2107.06499 | Tekrar temizlemenin neden önemli olduğuna dair kanıt.
@res blog | Chunking strategies for LLM applications (Pinecone) | https://www.pinecone.io/learn/chunking-strategies/ | Sabit, yapısal ve anlamsal parçalamanın karşılaştırması.
@res tool | jq manual | https://jqlang.org/manual/ | Terminalde JSON için filtreler, select, düzenli ifadeler ve hata yönetimi.

@check Birebir tekrarları hash ile, neredeyse-tekrarları MinHash ile kaldırıyorum
@check Tekrar temizlemeyi bölmeden önce yapıyorum
@check PII için kaldırma, maskeleme, takma adlandırma ve genelleştirme arasında seçim yapabiliyorum
@check Otomatik PII tespiti sonuçlarını elle gözden geçiriyorum
@check Belgeleri ayrıştırıp metadata ve sabit ID'lerle yapıya göre parçalıyorum
@check JSON Lines yazıp okuyorum ve her kaydı doğruluyorum
@check JSONL dosyalarını terminalde jq ile inceleyip doğruluyorum
`,

advanced: String.raw`
@time 10–12 saat
@goal Embedding'ler oluşturup karşılaştırmak ve sınırlarını bilmek
@goal Veri setlerini DVC ya da Hugging Face Hub ile sürümlemek ve koda bağlamak
@goal Veri seti kalitesini otomatik kontroller ve insan incelemesiyle ölçmek
@goal Sentetik veriyi sorumlu şekilde üretmek ve filtrelemek
@goal Bir veri setini köken bilgisi, kart ve tekrarlanabilir bir pipeline ile yayımlamak

## Bir sayfada embedding'ler
Bir **embedding**, bir metnin anlamını temsil eden bir sayı vektörüdür (örneğin 384 ya da 1024 değer); benzer metinlerin vektörleri benzer yönleri gösterir. Benzerlik genellikle **kosinüs benzerliği** ile ölçülür.
~~~python
from sentence_transformers import SentenceTransformer
model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")   # küçük, dizüstünde çalışır
texts = ["RNA integrity number", "RIN score of the library", "Docker container image"]
emb = model.encode(texts, normalize_embeddings=True)   # birim vektörler
print(emb @ emb.T)     # birim vektörlerde nokta çarpımı = kosinüs benzerliği
~~~
¦ Seçim ¦ Göz önüne al
¦ Model ¦ alan (biyomedikal ya da genel), dil, boyut, lisans; MTEB sıralamasına bak
¦ Boyut ¦ daha fazla boyut daha fazla depolama demek; birçok model kırpmaya izin verir
¦ Girdi uzunluğu ¦ modelin maksimumunu aşan metin sessizce kesilir
¦ Barındırılan API ya da yerel ¦ kalite ve kolaylık karşısında maliyet, gizlilik ve tekrarlanabilirlik
!> Farklı modellerden (ya da bir modelin farklı sürümlerinden) gelen embedding'ler karşılaştırılamaz. Her vektörle birlikte model adını ve sürümünü sakla ve model değiştirdiğinde her şeyi yeniden embedding'e çevir.

Embedding'ler veriyi **düzenlemeye** de yardım eder: konuları bulmak için kümele, MinHash'in kaçırdığı neredeyse-tekrarları (parafrazlar) yakala ve aykırı değerleri bul.

## Veriyi sürümlemek
Git büyük dosyalar için yapılmamıştır. İki yaygın çözüm:
~~~bash
# DVC: veri kodla birlikte sürümlenir, S3, GCS, SSH ya da yerel bir önbellekte saklanır
pip install "dvc[s3]"
dvc init
dvc add data/chunks.jsonl            # data/chunks.jsonl.dvc oluşturur (küçük işaretçi dosya)
git add data/chunks.jsonl.dvc data/.gitignore
git commit -m "chunks v1"
dvc remote add -d store s3://my-lab-data-2026/dvc
dvc push                             # veriyi yükler
git tag data-v1
# sonra herkes şunu yapabilir: git checkout data-v1 && dvc pull
~~~
~~~python
# Hugging Face Hub: veri setleri büyük dosya depolamalı git depolarıdır
from datasets import load_dataset
ds = load_dataset("json", data_files={"train": "train.jsonl", "test": "test.jsonl"})
ds.push_to_hub("your-name/lab-qa", private=True)
again = load_dataset("your-name/lab-qa", revision="main")   # ya da bir commit hash'i
~~~
DVC ayrıca bir **pipeline** tanımlayabilir (girdileri ve çıktıları olan §dvc.yaml§ aşamaları); böylece §dvc repro§ yalnızca girdileri değişen adımları yeniden çalıştırır ve sana ham veriden son veri setine kadar köken bilgisi verir.

## Veri seti kalitesini ölçmek
¦ Kontrol ¦ Nasıl
¦ Şema ve aralıklar ¦ Pydantic, pandera, Great Expectations
¦ Tekrarlar ve sızıntı ¦ kümeler arasında hash ve MinHash; embedding benzerliği
¦ Etiket kalitesi ¦ etiketleyiciler arası uyum (Cohen's kappa); olası yanlış etiketleri işaretlemek için confident learning (cleanlab)
¦ Kapsam ve denge ¦ sınıf, kaynak, zaman, alt gruba göre sayımlar
¦ Metin kalitesi ¦ uzunluk dağılımı, dil tespiti, kodlama hataları, kalıp metin oranı
¦ İnsan incelemesi ¦ her sürümde en az 50–100 kayıtlık rastgele bir örneği oku
Bu sayıları her sürüm için veri kartında raporla.

## Sentetik veri
Dil modelleri küçük veri setlerini büyütmek için sorular, yanıtlar ya da parafrazlar üretebilir. Özensiz yapılırsa bu, hatalar, tekrarlar ve üreticinin yanlılıklarını ekler.
- Üretimi gerçek kaynak parçalara dayandır ve parça ID'sini tut.
- Filtrele: tekrarları temizle, yanıtın parça tarafından desteklendiğini kontrol et (ikinci bir model ya da bir kural), düşük kaliteli öğeleri at.
- Sentetik kayıtları bir sütunda sentetik olarak etiketle; asla gerçek olanlarla sessizce karıştırma.
- Değerlendirme setlerini insan yazımı ya da insan doğrulamalı tut.
- Üreticinin kullanım koşullarının çıktıları senin amacın için kullanmana izin verdiğini kontrol et.

## Köken bilgisi
Yayımlanan her sürüm için şunları kaydet: lisansları ve erişim tarihleriyle kaynak listesi, kod commit'i, parametreler (parça boyutu, eşikler), her adımdaki sayılar, bilinen sorunlar. **Croissant** (Hugging Face, Kaggle ve OpenML tarafından desteklenen, JSON-LD ile ML veri seti metadata'sı) gibi standartlar bunu makinece okunabilir yapar.

@ex
Parçalarının yarısını daha yeni bir model sürümüyle yeniden embedding'e çevirdin ve arama kalitesi düştü. Neden?
@hint
Bir modelden gelen sorgu vektörünü başka bir modelden gelen belge vektörleriyle karşılaştırmayı düşün.
@sol
Farklı modellerin vektörleri farklı uzaylarda yaşar, bu yüzden aralarındaki benzerlikler anlamsızdır. Tüm koleksiyonu tek bir modelle yeniden embedding'e çevir, model adını ve sürümünü metadata'da sakla ve pipeline'ın sürümleri karıştırmayı reddetmesini sağla.

@ex
§data/raw§ ve §data/chunks.jsonl§ için iki aşamalı bir pipeline'la (clean, chunk) DVC kur ve sürüm 1'i daha sonra nasıl yeniden üreteceğini göster.
@hint
§dvc stage add -n clean -d ... -o ... python clean.py§; sonra §git tag§.
@sol
~~~bash
dvc init
dvc add data/raw
dvc stage add -n clean -d clean.py -d data/raw -o data/clean python clean.py
dvc stage add -n chunk -d chunk.py -d data/clean -o data/chunks.jsonl python chunk.py
dvc repro
git add dvc.yaml dvc.lock data/raw.dvc .gitignore && git commit -m "pipeline v1" && git tag data-v1
dvc push
# sonra: git checkout data-v1 && dvc pull   (ya da yeniden oluşturmak için dvc repro)
~~~

@ex
Parçalarından üretilen 2.000 LLM yapımı soru–cevap çifti için bir filtre tasarla. Neyi, hangi sırayla kontrol edersin?
@hint
Önce ucuz kontroller, sona pahalı olanlar.
@sol
(1) Şema ve uzunluk kontrolleri. (2) Değerlendirme setine karşı olanlar dahil birebir ve neredeyse-tekrar temizliği. (3) Yanıt kaynak parça tarafından destekleniyor mu: bir değerlendirici model ya da parçayla dize örtüşmesi. (4) Soru parça olmadan yanıtlanabiliyor mu? Evetse geri getirmeyi test etmez; etiketle. (5) Rastgele 100 tanesinin insan incelemesi; hata oranını tahmin et ve kartta raporla.

@ex
**Terminalde:** DVC chunk aşaman §chunk.size§ ve §chunk.overlap§ değerlerini §params.yaml§'dan okuyor. Parça boyutunu 1200'den 800'e değiştir, DVC'nin neyi yeniden çalıştıracağını gör, yeniden oluştur, etiketli sürüm 1 ile karşılaştır ve sürüm 2 olarak yayımla.
@hint
Parametreleri §dvc stage add -p chunk.size,chunk.overlap ...§ ile tanımla. §dvc status§ güncel olmayan aşamaları gösterir; §dvc params diff§ ve §dvc diff§ herhangi bir Git sürümüyle karşılaştırır.
@sol
~~~bash
# params.yaml'ı düzenle: chunk: {size: 800, overlap: 150}
dvc status                    # bir parametre değiştiği için "chunk" değişti; "clean" değişmedi
dvc repro                     # yalnızca chunk aşamasını yeniden çalıştırır
dvc params diff data-v1
dvc diff data-v1              # hangi veri dosyaları değişti
git add params.yaml dvc.lock
git commit -m "chunks v2: size 800" && git tag data-v2
dvc push
~~~
Artık herkes iki sürümden birini §git checkout data-v1 && dvc pull§ (ya da §data-v2§) ile alabilir.

@ex
**Terminalde:** §release/§ klasörünü Hugging Face Hub'da özel bir veri seti olarak yayımla, sonra sabit bir sürümde yeni bir klasöre tekrar indir ve dosyaların aynı olduğunu kanıtla.
@hint
§hf§ komutunun (§huggingface_hub§'dan; eski sürümler §huggingface-cli§ der) §auth login§, §upload§ ve §download§ alt komutları vardır, her biri §--repo-type dataset§ ile. Dosyaları §SHA256SUMS§ listenle karşılaştır.
@sol
~~~bash
pip install -U huggingface_hub
hf auth login                                          # yazma erişimli bir token yapıştır
hf upload your-name/lab-qa ./release . --repo-type dataset --private
hf download your-name/lab-qa --repo-type dataset --revision main --local-dir /tmp/lab-qa
cd /tmp/lab-qa && sha256sum -c SHA256SUMS
~~~
Atıf yapılabilir bir sürüm için §--revision§ olarak §main§ yerine veri seti sayfasında gösterilen commit hash'ini kullan ve onu makalene ya da raporuna yaz.

@project
Orta seviyedeki belge veri setini sürümlenmiş, yayımlanmış bir varlığa dönüştür: ham dosyalardan §chunks.jsonl§ ve §eval.jsonl§'a giden bir DVC (ya da Hugging Face) pipeline'ı, model metadata'sıyla saklanan embedding'ler, bir kalite raporu (tekrarlar, uzunluk dağılımı, PII denetimi, 100 öğelik insan incelemesi), isteğe bağlı ve açıkça etiketlenmiş sentetik bir eğitim seti ve Hub'da yayımlarsan köken bilgili ve Croissant metadata'lı bir veri kartı. §dvc repro§ (ya da tek bir betik) her şeyi ham veriden yeniden oluşturabilsin.

@res docs | DVC documentation | https://dvc.org/doc | Git ile veri sürümleme ve pipeline'lar.
@res docs | Hugging Face Datasets | https://huggingface.co/docs/datasets/index | Veri setlerini yükleme, işleme ve paylaşma.
@res docs | Sentence Transformers | https://sbert.net/ | Embedding modelleri ve nasıl kullanılacakları.
@res tool | MTEB leaderboard | https://huggingface.co/spaces/mteb/leaderboard | Embedding modellerini göreve ve dile göre karşılaştır.
@res docs | Croissant metadata format | https://github.com/mlcommons/croissant | MLCommons'tan ML veri seti metadata standardı.
@res docs | cleanlab | https://docs.cleanlab.ai/ | Olası etiket hatalarını ve aykırı değerleri bulur.
@res book | Designing Machine Learning Systems (Chip Huyen) | https://huyenchip.com/books/ | Eğitim verisi üzerine 4. bölüm: örnekleme, etiketleme ve sınıf dengesizliği.
@res blog | FineWeb: decanting the web for the finest text data (Hugging Face) | https://huggingface.co/spaces/HuggingFaceFW/blogpost-fineweb-v1 | Büyük bir veri setinin nasıl filtrelendiği ve tekrarlarının temizlendiği, deneylerle.

@check Embedding'ler oluşturuyor, kosinüs benzerliği hesaplıyor ve vektörlerle birlikte model metadata'sı saklıyorum
@check Veriyi DVC ya da Hugging Face Hub ile sürümlüyor ve eski bir sürümü geri yükleyebiliyorum
@check Veri setim tek komutla ham veriden yeniden oluşuyor
@check Her sürüm için kalite metriklerini ve bir insan incelemesini raporluyorum
@check Sentetik veriyi yalnızca dayanak, filtreleme ve açık etiketlemeyle üretiyorum
@check Köken bilgisini kaydediyorum: kaynaklar, lisanslar, kod sürümü ve parametreler
@check Veri seti sürümlerini terminalden DVC ya da hf CLI ile yayımlıyor ve geri yüklüyorum
`
}
});
