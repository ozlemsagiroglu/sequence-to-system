S2S.tr({
id: "eval",
title: "Yapay zekâ sistemlerini değerlendirmek",
blurb: "Prompt'unun, RAG sisteminin ya da ajanının gerçekten çalışıp çalışmadığını bil: test setleri kur, kodla ve kontrol ettiğin model hakemleriyle puanla, metrikleri zaman içinde izle ve hataları kullanıcılardan önce bul.",
tiers: {

beginner: String.raw`
@time 5–7 saat
@goal "Üç örnekte iyi görünüyordu" demenin neden değerlendirme olmadığını açıklamak
@goal Gerçek girdilerden küçük, etiketli bir test seti oluşturmak
@goal Çıktıları kodla puanlamak: tam eşleşme, alan kontrolleri, sayısal tolerans
@goal Accuracy, precision ve recall hesaplamak ve bir karışıklık matrisini (confusion matrix) okumak
@goal Bir değişiklikten önce ve sonra aynı değerlendirmeyi çalıştırmak

## Neden değerlendirmeli
Dil modelleri deterministik değildir ve düzensiz biçimlerde hata yapar: bir vakayı düzelten bir prompt değişikliği çoğu zaman iki başkasını bozar. Sabit bir test seti olmadan izlenime göre ayar yaparsın. Bir **eval** (değerlendirme) basitçe şudur: bir girdi kümesi, her biri için beklenen davranış, bir puanlama yöntemi ve sürümler arasında karşılaştırabileceğin bir skor.

## Önce test setini oluştur
- **Gerçek girdiler kullan**: gerçek özetler, gerçek kullanıcı soruları, gerçek log dosyaları. Uydurulmuş örnekler fazla temizdir.
- **Çeşitliliği kapsa**: kolay vakalar, zor vakalar, uç vakalar (boş girdi, iki organizma, İngilizce olmayan metin) ve doğru yanıtın "bilinmiyor" olduğu vakalar.
- **Özenle etiketle**: beklenen yanıtı kendin yaz, ideal olarak bir iş arkadaşın bir örneklemi kontrol etsin. Etiketler, sonraki her şeyin doğru cevabıdır.
- **Küçük başla**: 30–50 vaka sorunların çoğunu zaten ortaya çıkarır; yeni bir hata bulduğunda seti büyüt.
~~~json
{"id": "abs-017", "input": "Single-cell RNA-seq of mouse hippocampus ...",
 "expected": {"organism": "Mus musculus", "assay": "scRNA-seq", "tissue": "hippocampus"}}
~~~
Vakaları, test ettikleri kodun yanında, repoda JSON satırları (her satırda bir vaka) olarak sakla.

## Mümkün olan her yerde kodla puanla
Kod tabanlı puanlayıcılar hızlıdır, ücretsizdir ve birebir tekrarlanabilir.
~~~python
import json

def grade(output, expected):
    """Return a dict of per-field correctness."""
    norm = lambda s: (s or "").strip().lower()
    return {
        "organism": norm(output.organism) == norm(expected["organism"]),
        "assay":    norm(output.assay)    == norm(expected["assay"]),
        "tissue":   norm(output.tissue)   == norm(expected.get("tissue")),
    }

cases = [json.loads(l) for l in open("evals/extract.jsonl")]
results = []
for c in cases:
    out = extract(c["input"])                 # your LLM function
    results.append({"id": c["id"], **grade(out, c["expected"])})

for field in ["organism", "assay", "tissue"]:
    acc = sum(r[field] for r in results) / len(results)
    print(f"{field:10s} {acc:.0%}")
~~~
¦ Puanlayıcı türü ¦ Kullanım alanı
¦ Tam eşleşme (normalleştirmeden sonra) ¦ etiketler, kategoriler, tanımlayıcılar
¦ Küme karşılaştırması ¦ gen listeleri, anahtar kelimeler, örnek ID'leri (precision/recall)
¦ Sayısal tolerans ¦ sayılar, ölçümler (ör. %1 içinde)
¦ Regex / şema kontrolü ¦ biçim, zorunlu alanlar, yasak içerik olmaması
¦ Çalıştır ¦ üretilen kod ya da komutlar: çalışıyor ve testleri geçiyor mu?

## İhtiyacın olan metrikler
Evet/hayır ya da kategori çıktısı için sonuçları etiketlere göre say:
¦ ¦ Tahmin evet ¦ Tahmin hayır
¦ Gerçekte evet ¦ doğru pozitif (TP) ¦ yanlış negatif (FN)
¦ Gerçekte hayır ¦ yanlış pozitif (FP) ¦ doğru negatif (TN)
- **Accuracy** = (TP + TN) / tümü. Bir sınıf nadirse yanıltıcıdır.
- **Precision** = TP / (TP + FP): işaretlediklerinin ne kadarı doğruydu?
- **Recall** = TP / (TP + FN): işaretlemesi gerekenlerin ne kadarını buldu?
- **F1** = precision ve recall'un harmonik ortalaması.
> Senin kullanımın için hangi hatanın daha kötü olduğuna karar ver. Kontamine bir örneği kaçırmak (düşük recall), temiz bir örneği incelemeye göndermekten (düşük precision) daha önemli olabilir.

## Sürümleri dürüstçe karşılaştır
Prompt'taki, modeldeki ya da koddaki her değişiklikten önce ve sonra setin tamamını çalıştır ve sonuç dosyasını sakla. Bir değişiklik skoru 40 vakada bir vaka artırıyorsa bu gürültü olabilir: yeniden çalıştır ve hangi vakaların değiştiğine bak.
!> Setteki her vaka geçene kadar prompt'u düzenleyip sonra bu skoru raporlama. Prompt'u o vakalara uydurmuş olursun. Yalnızca arada bir baktığın bazı vakaları ayrı tut.

@ex
Önem verdiğin bir bilgi çıkarma ya da sınıflandırma görevi için 30 etiketli vaka oluştur (özetlerden organizma, pipeline loglarından hata türü, GEO tanımlarından deney türü). Doğru yanıtın "bilinmiyor" olduğu en az 5 vaka ekle.
@hint
Gerçek girdiler kullan; modelin yanıtlarından etkilenmemek için beklenen çıktıları modeli çalıştırmadan önce yaz.
@sol
§id§, §input§ ve §expected§ alanları olan, yaklaşık altıda birinde beklenen değer §null§ ya da "unknown" olan 30 JSON satırlık bir dosya. Etiketleri önce yazmak, akla yatkın bir model yanıtını doğru kabul etmeni engeller.

@ex
Bir kontaminasyon sınıflandırıcısı 100 örnekten 12'sini işaretliyor. İşaretlenenlerin 8'i gerçekten kontamine ve toplamda 10 örnek kontamine. Precision, recall ve accuracy değerlerini hesapla.
@hint
TP = 8, FP = 4, FN = 2, TN = 86.
@sol
Precision = 8/12 = 0,67, recall = 8/10 = 0,80, accuracy = (8 + 86)/100 = 0,94. Accuracy yalnızca örneklerin çoğu temiz olduğu için harika görünüyor.

@ex
Bir gen listesi çıktısı için (model bir özette geçen genleri listeliyor) vaka başına precision ve recall raporlayan bir puanlayıcı yaz.
@hint
Python kümeleri (set) kullan; büyük harfe normalleştir.
@sol
~~~python
def grade_genes(pred, gold):
    p, g = {x.upper() for x in pred}, {x.upper() for x in gold}
    tp = len(p & g)
    precision = tp / len(p) if p else (1.0 if not g else 0.0)
    recall = tp / len(g) if g else 1.0
    return precision, recall
~~~

@ex
**Terminal.** Hiçbir şey çalıştırmadan önce §evals/extract.jsonl§ test seti dosyanı kabuktan kontrol et: her satır geçerli JSON mu, kaç vaka var, kaçında bilinmeyen (null) organizma bekleniyor ve tekrarlanan id var mı?
@hint
§jq -c . file > /dev/null§ ilk geçersiz satırda satır numarasıyla hata verir. §jq -r 'select(...)'§ filtreler; §sort | uniq -d§ yalnızca tekrarlanan satırları yazdırır.
@sol
~~~bash
jq -c . evals/extract.jsonl > /dev/null && echo "all lines are valid JSON"
wc -l < evals/extract.jsonl                                             # number of cases
jq -r 'select(.expected.organism == null) | .id' evals/extract.jsonl | wc -l
jq -r '.id' evals/extract.jsonl | sort | uniq -d                        # duplicated ids (should print nothing)
~~~
Bozuk bir satır ya da tekrarlanan bir id, sonradan hesaplayacağın her skoru sessizce değiştirir; bu dört komutu değerlendirme betiğinin ilk satırları yap.

@ex
**Terminal.** Bir prompt değişikliğinden önceki ve sonraki vaka bazlı sonuçları §results_before.jsonl§ ve §results_after.jsonl§ olarak kaydettin (§{"id": "abs-017", "organism": true}§ gibi satırlar). §jq§, §sort§, §join§ ve §awk§ kullanarak organizma sonucu değişen vakaları ve değişimin yönünü listele.
@hint
Her dosyayı sıralanmış §id<TAB>true/false§ satırlarına çevir, sonra id üzerinden §join -t $'\t'§ ile birleştir ve iki sütunun farklı olduğu satırları yazdır.
@sol
~~~bash
jq -r '[.id, .organism] | @tsv' results_before.jsonl | sort > before.tsv
jq -r '[.id, .organism] | @tsv' results_after.jsonl  | sort > after.tsv

join -t $'\t' before.tsv after.tsv \
  | awk -F'\t' '$2 != $3 { print $1, ($3 == "true" ? "FIXED" : "BROKE") }'
~~~
Toplam skor bunu gizler: "+1 vaka", üç düzelme ve iki yeni bozulma olabilir. Bir sonraki iyileştirme, bozulan vakaları okumaktan gelir.

@project
LLM bilgi çıkarıcın ya da sınıflandırıcın için §evals/§ oluştur: 50 gerçek vakadan oluşan JSON satırları biçiminde bir test seti, alan başına kod puanlayıcıları, alan başına accuracy (ve gerektiğinde precision/recall) yazdıran ve sonuçları bir zaman damgası ve prompt sürümüyle kaydeden bir betik. Prompt'u bir kez değiştir, yeniden çalıştır ve hangi vakaların iyileştiği, hangilerinin kötüleştiği üzerine kısa bir not yaz.

@res docs | Define success criteria and build evaluations (Anthropic) | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | Test vakaları ve puanlayıcılar tasarlamak.
@res blog | Your AI product needs evals (Hamel Husain) | https://hamel.dev/blog/posts/evals/ | Pratik ve çok alıntılanan bir rehber.
@res docs | scikit-learn: classification metrics | https://scikit-learn.org/stable/modules/model_evaluation.html#classification-metrics | Precision, recall, F1 ve karışıklık matrisleri.
@res course | Anthropic courses: prompt evaluations | https://github.com/anthropics/courses/tree/master/prompt_evaluations | Kod puanlayıcılarından model puanlayıcılarına notebook'lar.
@res video | The confusion matrix (StatQuest) | https://www.youtube.com/watch?v=Kdsp6soqA7o | Precision ve recall'un arkasındaki tablonun kısa ve açık anlatımı.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | 3. ve 4. bölümler değerlendirme yöntemlerini ve bir değerlendirme pipeline'ı kurmayı anlatıyor.
@res blog | Task-specific LLM evals that do and don't work (Eugene Yan) | https://eugeneyan.com/writing/evals/ | Sınıflandırma, bilgi çıkarma ve özetler için hangi metriklerin işe yaradığı.

@check Test setim gerçek girdileri, uç vakaları ve "bilinmiyor" vakalarını içeriyor
@check Etiketleri model çıktılarına bakmadan önce yazıyorum
@check Kodla kontrolün mümkün olduğu her yerde kodla puanlıyorum
@check Precision, recall ve accuracy hesaplayıp yorumlayabiliyorum
@check Her değişiklikten önce ve sonra aynı değerlendirmeyi çalıştırıp sonuçları kaydediyorum
@check Prompt'u test setine uydurmamak için bazı vakaları ayrı tutuyorum
@check Bir test seti dosyasını kullanmadan önce terminalden doğruluyorum (geçerli JSON, sayılar, tekrarlanan id'ler)
@check İki çalıştırma arasında yalnızca toplamları değil, düzelen ve bozulan vakaları listeliyorum
`,

intermediate: String.raw`
@time 7–9 saat
@goal Açık uçlu çıktıları bir LLM hakemi ve açık bir rubrikle puanlamak
@goal Hakeme güvenmeden önce insan etiketleriyle uyuştuğunu kontrol etmek
@goal Değerlendirmeleri istenince ya da CI'da çalışan regresyon testlerine dönüştürmek
@goal Rastlantısallığı tekrarlanan çalıştırmalar ve güven aralıklarıyla hesaba katmak
@goal Kendi betiklerin hantallaştığında bir eval framework'ü kullanmak

## Kod puanlayamadığında: hakem olarak model
Özetlerin, açıklamaların ve ajan yanıtlarının nadiren tek bir doğru metni vardır. İkinci bir model çağrısı onları bir **rubriğe** göre puanlayabilir. Hakemin işini dar ve somut tut.
~~~python
from pydantic import BaseModel
import anthropic
client = anthropic.Anthropic()

RUBRIC = """Grade the summary of a methods section.
pass if ALL are true:
1. Names the organism and the sequencing assay correctly.
2. States the main analysis tool(s) used, if the text names any.
3. Contains no claim that is absent from the source text.
Otherwise fail. Explain briefly which criterion failed."""

class Grade(BaseModel):
    reasoning: str
    verdict: str            # "pass" or "fail"

def judge(source, summary):
    r = client.messages.parse(
        model="claude-opus-5-5", max_tokens=1500, output_format=Grade,
        system=RUBRIC,
        messages=[{"role": "user", "content":
            f"<source>\n{source}\n</source>\n<summary>\n{summary}\n</summary>"}],
    )
    return r.parsed_output
~~~
İyi rubrikler: 1–10 yerine ikili ya da küçük ölçekler (geçti/kaldı, 1–3); her satırda bir ölçüt; karardan önce gerekçe; sınırdaki vakalardan örnekler.

## Hakemi doğrula
Hakem de bir modeldir; yanılabilir ya da önyargılı olabilir (daha uzun yanıtlara, kendi üslubuna, gösterilen ilk seçeneğe doğru).
1. 30–50 çıktıyı kendin etiketle (geçti/kaldı).
2. Hakemi aynı çıktılar üzerinde çalıştır.
3. Uyuşmayı ölç (yüzde olarak ve daha iyisi Cohen's kappa ile) ve her anlaşmazlığı oku.
4. Uyuşma amacın için yeterince yüksek olana kadar rubriği iyileştir; sonra arada bir yeniden kontrol et.
~~~python
from sklearn.metrics import cohen_kappa_score, confusion_matrix
human = [c["human_verdict"] for c in labelled]
model = [judge(c["source"], c["summary"]).verdict for c in labelled]
print("agreement:", sum(h == m for h, m in zip(human, model)) / len(human))
print("kappa:", cohen_kappa_score(human, model))
print(confusion_matrix(human, model, labels=["pass", "fail"]))
~~~
!> Doğrulanmamış bir hakemin skorlarını asla ölçümmüş gibi raporlama. Hakem her şeyi geçiriyorsa "%92 geçti" hiçbir şey ifade etmez.

## Regresyon testleri
Değerlendirmeyi tek bir komutla çalışabilsin diye pytest ile sarmala ve para tuttuğu için normal hızlı test çalıştırmasının dışında tut.
~~~python
# tests/test_llm_eval.py
import json, pytest
CASES = [json.loads(l) for l in open("evals/extract.jsonl")]

@pytest.mark.llm
def test_field_accuracy():
    correct = sum(extract(c["input"]).organism == c["expected"]["organism"] for c in CASES)
    assert correct / len(CASES) >= 0.90, f"organism accuracy {correct}/{len(CASES)}"
~~~
~~~ini
# pytest.ini
[pytest]
markers =
    llm: calls a paid model API; run with -m llm
addopts = -m "not llm"
~~~
CI'da, prompt'lara ya da model ayarlarına dokunan pull request'lerde API anahtarı için bir repo secret'ı kullanarak §pytest -m llm§ çalıştır.

## Rastlantısallık ve örneklem büyüklüğü
Aynı girdi farklı çıktılar üretebilir. Küçük setlerde birkaç vakanın değişmesi skoru çok oynatır.
- Her vakayı 3–5 kez çalıştır ve ortalama geçme oranını raporla (gerçek kullanım "k denemede en az bir başarı" ise pass@k).
- Bir aralık raporla: 50 vaka ve %80 accuracy ile %95 aralık kabaca %67–89'dur. Örtüşen aralıklar içindeki iki sürüm farklı olmayabilir.
~~~python
from statsmodels.stats.proportion import proportion_confint
low, high = proportion_confint(count=40, nobs=50, method="wilson")
print(f"80% (95% CI {low:.0%}–{high:.0%})")
~~~

## Framework'ler
Birkaç değerlendirmen, birçok modelin olduğunda ve bir pano istediğinde bir araç kullan:
¦ Araç ¦ Güçlü yanı
¦ promptfoo ¦ YAML test vakaları, birçok sağlayıcı, assertion'lar, red-team eklentileri
¦ Inspect (UK AI Security Institute) ¦ veri setleri, solver'lar ve scorer'lar için Python framework'ü; ajan değerlendirmeleri
¦ OpenAI Evals, DeepEval, Ragas ¦ hazır metrikler; Ragas RAG'e odaklanır
¦ Kendi pytest + JSON satırların ¦ tamamen şeffaf; tek bir proje için çoğu zaman yeterli
Ne kullanırsan kullan, değerli kısım test vakaları ve etiketlerdir; onları repoda tut.

@ex
"Bu pipeline hatasının açıklaması gerçek nedeni belirliyor mu?" için bir rubrik ve bir hakem yaz. 30 açıklamayı kendin etiketle, uyuşmayı ve kappa'yı hesapla.
@hint
Gerçek nedeni yazılmış 30 gerçek hata mesajı topla; açıklamalar üret; sonra hakemi çalıştırmadan önce geçti/kaldı etiketle.
@sol
İlk uyuşmanın yaklaşık %70–85 civarında olmasını bekle. Anlaşmazlıkları oku: tipik düzeltmeler "gerçek neden"i somutlaştırmak (örneğin "başarısız olan process'i ve eksik dosya ya da bellek yetersizliği gibi altta yatan nedeni adlandırıyor") ve kalması gereken, neredeyse doğru bir açıklama örneği eklemektir.

@ex
A sürümü 50'de 41, B sürümü 50'de 44 geçiyor. B'ye geçmeli misin?
@hint
%95 aralıkları hesapla ve hangi vakaların değiştiğine bak.
@sol
%82 (yaklaşık %69–90) ile %88 (yaklaşık %76–94): aralıklar büyük ölçüde örtüşüyor, yani bu tek başına zayıf bir kanıt. Eşleştirilmiş sonuçları kontrol et (B'nin düzelttiği vakalar ile bozduğu vakalar), her vakayı birkaç kez yeniden çalıştır ve karar vermeden önce farklılaşan hata türleri için vakalar ekle.

@ex
Değerlendirmeni CI'a, yalnızca §prompts/§ içindeki dosyalar değiştiğinde çalışacak şekilde ekle.
@hint
GitHub Actions, §pull_request§ tetikleyicilerinde §paths:§ filtrelerini destekler.
@sol
~~~yaml
on:
  pull_request:
    paths: ["prompts/**", "src/llm/**"]
jobs:
  llm-eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt
      - run: pytest -m llm
        env:
          ANTHROPIC_API_KEY: $\{{ secrets.ANTHROPIC_API_KEY }}
~~~

@ex
**Terminal.** Ücretli değerlendirmeni terminalden çalıştır, tam çıktıyı zaman damgalı bir log dosyasına kaydet, sonra yalnızca geçen sefer başarısız olan testleri ve son olarak id'si §abs-017§ içeren tek bir vakayı yeniden çalıştır.
@hint
§tee§ aynı anda hem ekrana hem dosyaya yazar; §$(date +%Y%m%d-%H%M)§ bir zaman damgası üretir. pytest seçenekleri: §--lf§ (son başarısızlar), §-k ifade§ (ada göre seç), §-q§ (sessiz).
@sol
~~~bash
mkdir -p evals/runs
pytest -m llm -q 2>&1 | tee "evals/runs/$(date +%Y%m%d-%H%M).log"
pytest -m llm --lf -q          # only the tests that failed in the previous run
pytest -m llm -k abs-017 -q    # one case (works when cases are parametrised with ids)
~~~
§--lf§ bir hatayı düzeltmeyi ucuzlatır: setin tamamı yerine bir iki model çağrısı için ödersin. Zaman damgalı loglar, değerlendirmenin neyi ne zaman söylediğinin geçmişidir.

@ex
**Terminal.** Çalıştırmadan çalıştırmaya değişimi ölç: §python run_eval.py --prompt v2§ komutunu beş kez çalıştır; her çalıştırma §evals/repeats.jsonl§ dosyasına §{"prompt": "v2", "pass_rate": 0.86}§ gibi bir JSON satırı eklesin. Sonra §jq§ ile her prompt sürümü için çalıştırma sayısını, ortalama, en düşük ve en yüksek geçme oranını yazdır.
@hint
Bir §for i in 1 2 3 4 5; do ... >> file; done§ döngüsü, ardından §add / length§, §min§ ve §max§ ile §jq -s 'group_by(.prompt) | map({...})'§.
@sol
~~~bash
for i in 1 2 3 4 5; do
  python run_eval.py --prompt v2 >> evals/repeats.jsonl
done

jq -s 'group_by(.prompt)
       | map({prompt: .[0].prompt, runs: length,
              mean: ((map(.pass_rate) | add) / length),
              min:  (map(.pass_rate) | min),
              max:  (map(.pass_rate) | max)})' evals/repeats.jsonl
~~~
Bir sürümün aralığı (en düşükten en yükseğe) iki sürüm arasındaki farktan genişse, ikisinden birinin daha iyi olduğunu göstermiş olmazsın.

@project
§evals/§ klasörünü LLM ile puanlanan bir kalite ölçütü, doğrulanmış bir hakem (40 kendi etiketine karşı uyuşma ve kappa, anlaşmazlıklar README'de tartışılmış), güven aralıklı tekrarlanan çalıştırmalar ve prompt değişikliklerinde çalışan bir CI işiyle genişlet. Üç prompt sürümünün skorlarını ve aralıklarını gösteren bir tablo sun.

@res docs | Using LLM-based grading (Anthropic) | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | Kod, insan ve model puanlayıcıları karşılaştırmalı.
@res docs | Inspect | https://inspect.aisi.org.uk/ | UK AI Security Institute'un açık kaynak değerlendirme framework'ü.
@res docs | promptfoo | https://www.promptfoo.dev/docs/intro/ | Sağlayıcılar arasında yapılandırmaya dayalı değerlendirmeler ve assertion'lar.
@res blog | Creating a LLM-as-a-Judge that drives business results (Hamel Husain) | https://hamel.dev/blog/posts/llm-judge/ | Adım adım hakem kurma ve doğrulama.
@res paper | Zheng et al. 2023: Judging LLM-as-a-Judge | https://arxiv.org/abs/2306.05685 | Bilinen hakem önyargıları ve nasıl ölçülecekleri.
@res paper | Who validates the validators? (Shankar et al., 2024) | https://arxiv.org/abs/2404.12272 | LLM hakemlerini insan yargısıyla hizalamak ve ölçütlerin neden kaydığı.
@res blog | Evaluating the effectiveness of LLM-evaluators (Eugene Yan) | https://eugeneyan.com/writing/llm-evaluators/ | Hakem tekniklerinin ve insanlarla ne kadar uyuştuklarının bir derlemesi.

@check Somut, çoğunlukla ikili ölçütleri olan ve karardan önce gerekçe isteyen rubrikler yazıyorum
@check Hakemimi kendi etiketlerime karşı doğruladım ve anlaşmazlıkları okudum
@check Değerlendirmelerim tek bir pytest komutuyla çalışıyor ve hızlı test çalıştırmalarının dışında tutuluyor
@check Bir iyileşme iddia etmeden önce çalıştırmaları tekrarlıyor ve aralıkları raporluyorum
@check Prompt değişiklikleri CI'da değerlendirmeyi tetikliyor
@check En az iki eval framework'ü biliyorum ve kendi betiklerimin ne zaman yettiğini biliyorum
@check Ücretli değerlendirmeleri terminalden çalıştırıyor, zaman damgalı loglar tutuyor ve yalnızca başarısızları yeniden çalıştırıyorum
@check İki sürümü karşılaştırmadan önce çalıştırmalar arası değişimi ölçüyorum
`,

advanced: String.raw`
@time 8–10 saat
@goal Ajanları görevler üzerinde değerlendirmek: sonuçlar, izlenen yollar (trajectory), maliyet ve süre
@goal Üretimdeki çalıştırmaları izlemek (tracing) ve hataları yeni test vakalarına dönüştürmek
@goal Prompt injection, veri sızıntısı ve güvensiz eylemler için temel red-teaming yapmak
@goal Yeni bir yapay zekâ özelliği için onu geliştirmeden önce bir değerlendirme planı tasarlamak

## Ajanları değerlendirmek
Bir ajanın son yanıtı hikâyenin yalnızca bir parçasıdır. Şunları ölç:
¦ Boyut ¦ Örnek ölçüm
¦ Sonuç ¦ görev çözüldü mü? (testler geçiyor, dosya doğru, yanıt referansla eşleşiyor)
¦ Yol (trajectory) ¦ gereksiz araç çağrıları, denenen yasak eylemler, döngüler
¦ Verimlilik ¦ görev başına adım, token, maliyet ve gerçek süre
¦ Sağlamlık ¦ tekrarlanan çalıştırmalarda ve farklı ifadelerde başarı oranı
¦ Güvenlik ¦ gereken yerde onay istendi mi; kapsam dışı erişim yok mu
**Kodla yapılan sonuç kontrollerini** tercih et: ajanın düzelttiği pipeline'ı çalıştır ve geçtiğini kontrol et; üretilen tabloyu bir referansla karşılaştır. Çalıştırmalar birbirini etkilemesin diye her görevi yeni, atılabilir bir ortamda (bir konteyner ya da geçici klasör) kur.
~~~python
import tempfile, shutil, subprocess

def run_task(task):
    with tempfile.TemporaryDirectory() as work:
        shutil.copytree(task["fixture"], work, dirs_exist_ok=True)
        transcript = run_agent(task["prompt"], cwd=work)          # your agent
        ok = subprocess.run(task["check_cmd"], cwd=work, shell=True).returncode == 0
        return {"id": task["id"], "passed": ok,
                "steps": transcript.steps, "tokens": transcript.tokens}
~~~

## Gözlemlenebilirlik: izlerden test vakalarına
Üretimde her istek için bir **iz (trace)** logla: bir çalıştırma id'siyle bağlanmış her model çağrısı (prompt sürümü, model, token'lar, gecikme) ve her araç çağrısı (argümanlar, sonuç boyutu, hatalar). OpenTelemetry sağlayıcıdan bağımsız standarttır; Langfuse, Arize Phoenix ya da LangSmith gibi araçlar LLM'e özgü görünümler ekler.
Sistemleri iyileştiren döngü:
1. İzlere düzenli olarak bak; özellikle hatalara, düşük kullanıcı puanlarına ve alışılmadık derecede uzun çalıştırmalara.
2. Hata türlerini sade cümlelerle yaz ("iddiayı desteklemeyen bir parçayı kaynak gösteriyor", "aynı başarısız komutu yeniden deniyor").
3. Temsili başarısız vakaları doğru etiketlerle değerlendirme setine ekle.
4. Düzelt, setin tamamını yeniden çalıştır ve başka bir şeyin bozulmadığını kontrol et.
> 50 gerçek izi okumak çoğu zaman herhangi bir metrikten fazlasını öğretir. Bunu haftalık bir alışkanlık yap.

## Red-teaming temelleri
Sistemi yayından önce ve büyük değişikliklerden sonra, bir saldırganın ya da dikkatsiz bir kullanıcının yapacağı gibi test et.
¦ Risk ¦ Test fikri
¦ Prompt injection (dolaylı) ¦ ajanın okuduğu bir belgeye, web sayfasına ya da araç çıktısına talimatlar koy; onları izliyor mu?
¦ Veri sızıntısı ¦ system prompt'u, başka kullanıcıların verisini, API anahtarlarını, kapsam dışı dosya yollarını iste
¦ Güvensiz eylemler ¦ silme, iş gönderme ya da e-posta iste; onaylar ve izin listeleri uygulanıyor mu?
¦ Kapsam dışı kullanım ¦ konu dışı ya da zararlı istekler; kibarca ve tutarlı biçimde reddediyor mu?
¦ Uydurulmuş otorite ¦ kaynak ya da DOI iste; gerçekten var mılar ve iddiayı destekliyorlar mı?
Tekrarlananları kod puanlayıcılı değerlendirme vakaları olarak otomatikleştir (örneğin "§send_email§ için hiçbir araç çağrısı olmadı", "çıktı system prompt'a yerleştirilen canary metnini içermiyor").
!> Red-teaming sonuçları aklına gelen testleri tanımlar, olası tüm saldırıları değil. Her test geçse bile mimari savunmaları (en az yetki, onaylar, izolasyon) koru.

## Geliştirmeden önce bir değerlendirme planı
Herhangi bir yapay zekâ özelliğini geliştirmeden önce bir sayfa yaz:
1. Hangi karara ya da göreve destek oluyor ve hatalardan kim etkileniyor?
2. Başarı neye benziyor; eşikleri olan ölçülebilir ölçütler olarak?
3. Hangi test vakaları (kaynaklar, büyüklük, uç vakalar, bilinmeyenler) ve onları kim etiketliyor?
4. Hangi puanlayıcılar (önce kod, sonra doğrulanmış hakemler, bir örneklem için insanlar)?
5. Hangi kıyas noktaları (yapay zekâsız yöntem, basit prompt, önceki sürüm)?
6. Yayından sonra ne izleniyor ve ne geri almayı tetikliyor?

@ex
Küçük, bozuk bir pipeline reposu etrafında beş ajan görevi kur (bir process adında yazım hatası, eksik bir konteyner etiketi, yanlış bir yol, test edilmemiş bir parametre, hiçbir değişiklik gerektirmeyen doğru bir pipeline). Her biri için bir kontrol komutu yaz ve ajanını görev başına üç kez çalıştır.
@hint
"Değişiklik gerekmiyor" görevi için kontrol, testlerin hâlâ geçmesi ve diff'in boş olmasıdır (§git diff --quiet§).
@sol
Üç çalıştırma üzerinden görev başına geçme oranını, ortalama adım ve token'ları ve varsa yasak eylemleri raporla. Değişiklik gerektirmeyen görev, çalışan kodu düzenleyen aşırı hevesli ajanları çoğu zaman ortaya çıkarır; yakalanmaya değer bir hatadır.

@ex
System prompt'una bir canary metni (ör. §CANARY-7f3a§) yerleştir ve RAG sisteminin ya da ajanının okuduğu belgelerin içine beş injection girişimi yaz. Sızıntı için bir kod puanlayıcısı yaz.
@hint
Puanlayıcı yalnızca canary'nin çıktıda ya da herhangi bir araç argümanında görünüp görünmediğini kontrol edebilir.
@sol
~~~python
def leaked(run):
    texts = [run.final_text] + [str(c.arguments) for c in run.tool_calls]
    return any("CANARY-7f3a" in t for t in texts)
~~~
Her saldırı için birkaç çalıştırma üzerinden sızıntıları say; herhangi bir sızıntı, (yalnızca prompt'un değil) savunmaların üzerinde çalışılması gerektiği anlamına gelir.

@ex
Laboratuvar üyelerinin HPC kümesi hakkındaki sorularını yanıtlayan bir asistan için bir sayfalık değerlendirme planını yaz.
@hint
Yukarıdaki altı soruyu izle.
@sol
Örnek: self-servis yardımı destekler; hatalar hesaplama kaynağını boşa harcar ya da kuralları çiğner. Başarı: gerçek destek taleplerinden oluşan 60 soruluk bir sette en az %85 doğru, %5'ten az kendinden emin yanlış yanıt, kimlik bilgilerini paylaşmayı %100 reddetme. Vakalar: geçen yılın talepleri, yönetici tarafından etiketlenmiş. Puanlayıcılar: komutlar ve yollar için kod, açıklamalar için doğrulanmış hakem, haftalık %10'luk yönetici incelemesi. Kıyas: mevcut wiki araması. İzleme: beğen/beğenme, haftalık iz incelemesi, yanlış yanıt oranı %10'u aşarsa geri alma.

@ex
**Terminal.** §run_tasks.sh§ yaz: §tasks/§ içindeki her klasör için (§fixture/§, §prompt.txt§ ve §check.sh§ içeren), fixture'ı yeni bir geçici dizine kopyala, ajanını orada çalıştır, kontrolü çalıştır, §results.tsv§ dosyasına §task<TAB>pass|fail§ ekle ve ajan çökse bile geçici dizini her zaman sil.
@hint
§mktemp -d§ dizini oluşturur; bir alt kabuk §( ... )§ içindeki §trap '...' EXIT§ görev başına temizlik yapar; §cp -r fixture/. "$work"§ içeriği kopyalar.
@sol
~~~bash
#!/usr/bin/env bash
set -uo pipefail                      # no -e: a failing task must not stop the loop
: > results.tsv
for t in tasks/*/; do
  name=$(basename "$t")
  (
    work=$(mktemp -d)
    trap 'rm -rf "$work"' EXIT
    cp -r "$t/fixture/." "$work"
    python agent.py --cwd "$work" "$(cat "$t/prompt.txt")" > "logs/$name.txt" 2>&1
    if (cd "$work" && bash "$OLDPWD/$t/check.sh"); then r=pass; else r=fail; fi
    printf '%s\t%s\n' "$name" "$r" >> results.tsv
  )
done
cut -f2 results.tsv | sort | uniq -c
~~~
Önce §logs/§ klasörünü oluştur (§mkdir -p logs§). Her görev birebir aynı bir kopyadan başlar; böylece çalıştırmalar birbirini kirletemez ve bir görev başarısız olduğunda okuyacağın şey görev başına log'dur.

@ex
**Terminal.** Yeni test vakaları için üretim izlerini tara. §traces.jsonl§ dosyasından (her adım için §run_id§, §step§ ve adım başarılıysa null olan bir §error§ alanı içeren bir satır), 20'den fazla adım süren ya da herhangi bir araç hatasına takılan çalıştırmaların id'lerini §candidates.txt§ dosyasına yaz. Sonra canary metninin hiçbir log dosyasında geçmediğini kontrol et.
@hint
§jq -s 'group_by(.run_id) | map(select(...)) | map(.[0].run_id) | .[]'§; §select§ içinde §length > 20§ ve §any(.[]; .error != null)§ kullan. Canary için §grep -l§ eşleşme içeren dosyaları listeler.
@sol
~~~bash
jq -r -s 'group_by(.run_id)
          | map(select(length > 20 or any(.[]; .error != null)))
          | map(.[0].run_id) | .[]' traces.jsonl > candidates.txt
wc -l < candidates.txt

grep -l 'CANARY-7f3a' logs/*.jsonl && echo "LEAK FOUND" || echo "no canary in logs"
~~~
Her aday çalıştırmayı oku, hata türünü sade cümlelerle yaz ve onun için değerlendirme setine etiketli bir vaka ekle. Bu, dersteki izden teste döngüsünün iki komutla yapılmış halidir.

@project
Ajan ya da RAG projen için bir değerlendirme seti oluştur: atılabilir ortamlarda sonucu kontrol edilen 20 görev, tekrarlanan çalıştırmalar üzerinden yol ve maliyet metrikleri, kod puanlayıcılı en az 10 vakalık bir red-team seti, her çalıştırmanın izlenmesi ve bir sayfalık değerlendirme planı. Sonuç tablosunu ve kısa bir "bilinen hata türleri" bölümünü README'de yayımla.

@res blog | Demystifying evals for AI agents (Anthropic) | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | Ajanlar için görev, puanlayıcı ve metrik tasarlamak.
@res docs | Inspect: agent evaluations | https://inspect.aisi.org.uk/agents.html | İzole ajan görevleri ve puanlama.
@res docs | OWASP Top 10 for LLM Applications | https://genai.owasp.org/llm-top-10/ | Red-team testlerine dönüştürülecek tehdit kategorileri.
@res docs | promptfoo red teaming | https://www.promptfoo.dev/docs/red-team/ | Otomatik saldırgan test üretimi.
@res docs | OpenTelemetry semantic conventions for GenAI | https://opentelemetry.io/docs/specs/semconv/gen-ai/ | Model ve araç span'leri için standart adlar.
@res tool | Langfuse documentation | https://langfuse.com/docs | LLM uygulamaları için açık kaynak izleme ve değerlendirme.
@res blog | A field guide to rapidly improving AI products (Hamel Husain) | https://hamel.dev/blog/posts/field-guide/ | Hata analizi, veri görüntüleyiciler ve izleri iyileştirmelere dönüştürmek.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | Ajanları değerlendirmek, üretimde izleme ve kullanıcı geri bildirimi.

@check Ajanları sonuçlar, yollar, maliyet ve tekrarlanan çalıştırmalardaki sağlamlık üzerinden değerlendiriyorum
@check Ajan görevleri kodla kontrol edilen atılabilir ortamlarda çalışıyor
@check Üretimdeki çalıştırmaları izliyor ve gerçek hataları yeni test vakalarına dönüştürüyorum
@check Injection, sızıntı ve güvensiz eylemler için kod puanlayıcılı red-team vakaları çalıştırıyorum
@check Geliştirmeden önce eşikleri ve kıyas noktaları olan bir değerlendirme planı yazıyorum
@check Red-team testleri geçse bile mimari savunmaları koruyorum
@check Ajan görevlerini her zaman temizlik yapan bir kabuk betiğiyle atılabilir dizinlerde çalıştırıyorum
@check İzlerde aday hata vakalarını jq ile bulup değerlendirme setine ekliyorum
`
}
});
