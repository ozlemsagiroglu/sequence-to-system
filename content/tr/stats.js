S2S.tr({
id: "stats",
title: "Veri çalışmaları için istatistik",
blurb: "Veriyi dürüstçe betimle, belirsizliği nicelendir, farkları test et, çoklu testleri düzelt ve scipy ile statsmodels kullanarak regresyon modelleri kur.",
tiers: {

beginner: String.raw`
@time 8–10 saat
@goal Veriyi uygun merkez ve yayılım ölçüleriyle özetle
@goal Yaygın dağılımları tanı ve örneklem büyüklüğünün neden önemli olduğunu kavra
@goal Bir ortalama için güven aralığı (confidence interval) hesapla ve yorumla
@goal p-değerinin ne olduğunu ve ne olmadığını açıkla
@goal Python'da t-testi ve Mann–Whitney U testi çalıştır ve doğru raporla

## Test etmeden önce betimle
¦ Ölçü ¦ Ne zaman ¦ Python
¦ ortalama, standart sapma (SD) ¦ aşırı aykırı değeri olmayan, aşağı yukarı simetrik veri ¦ §x.mean()§, §x.std()§
¦ medyan, çeyrekler açıklığı (IQR) ¦ çarpık veri, aykırı değerler (okuma sayıları, gelirler) ¦ §x.median()§, §x.quantile([.25, .75])§
¦ sayılar ve oranlar ¦ kategoriler ¦ §value_counts(normalize=True)§
Her zaman önce veriyi çiz (histogram ya da strip grafiği). İki grup aynı ortalama ve SD'ye sahip olup yine de tamamen farklı görünebilir.

> pandas §std()§ örneklem formülünü kullanır (n − 1'e böler); NumPy §np.std§ ise §ddof=1§ vermezsen n'e böler. Örneklemler için n − 1 kullan.

## Karşılaşacağın dağılımlar
- **Normal**: simetrik çan; birçok ölçüm hatası; ifade değerlerinin logaritması çoğu zaman yaklaşık normaldir.
- **Binom**: n denemedeki başarı sayısı (ör. toplam derinlik içinde bir aleli destekleyen okumalar).
- **Poisson**: ortalaması ve varyansı eşit olan nadir olay sayıları; gerçek dizileme sayımları genellikle Poisson'dan **daha fazla** varyans gösterir (aşırı yayılım, overdispersion); RNA-seq araçlarının **negatif binom** kullanmasının nedeni budur.
- **Log-normal**: derişimler gibi pozitif, sağa çarpık değerler; log ölçeğinde analiz et.

## Örnekleme ve standart hata
Deneyi tekrarlasaydın örneklem ortalaman değişirdi. **Standart hata** (SE = SD / √n) bunun ne kadar olduğunu ölçer. **Merkezi limit teoremi**, veri normal olmasa bile çok sayıda bağımsız gözlemin ortalamasının yaklaşık normal dağıldığını söyler; ortalamaların ve t tabanlı aralıkların orta büyüklükte n için makul çalışmasının nedeni budur.

## Güven aralıkları
~~~python
import numpy as np
from scipy import stats

x = df.loc[df["species"] == "Adelie", "body_mass_g"].dropna()
mean, se = x.mean(), stats.sem(x)                     # sem ddof=1 kullanır
lo, hi = stats.t.interval(0.95, df=len(x) - 1, loc=mean, scale=se)
print(f"mean {mean:.0f} g, 95% CI {lo:.0f}–{hi:.0f} g, n = {len(x)}")
~~~
Yorum: bu aralığı üreten yöntem, tekrarlanan deneylerin %95'inde gerçek ortalamayı yakalar. Bu, "gerçek ortalamanın bu belirli aralıkta olma olasılığı %95" demek **değildir** (frekansçı anlamda gerçek ortalama sabittir).

## Hipotez testleri ve p-değerleri
Bir test bir **sıfır hipoteziyle** (null hypothesis) başlar (ör. "ortalamalarda fark yok"). **p-değeri**, **sıfır hipotezi doğru olsaydı** en az gözlenen kadar uç bir sonuç elde etme olasılığıdır.
- Küçük bir p-değeri, verinin sıfır hipotezi altında şaşırtıcı olduğunu söyler. Sıfır hipotezinin doğru olma olasılığını **vermez** ve etkinin ne kadar büyük ya da önemli olduğunu söylemez.
- p > 0.05 "fark yok" kanıtı değildir; çalışma yalnızca çok küçük olabilir.
~~~python
a = df.loc[df["species"] == "Adelie", "body_mass_g"].dropna()
c = df.loc[df["species"] == "Chinstrap", "body_mass_g"].dropna()

stats.ttest_ind(a, c, equal_var=False)        # Welch t-testi: eşit varyans varsayımı yok
stats.mannwhitneyu(a, c, alternative="two-sided")   # sıra tabanlı alternatif
~~~
¦ Durum ¦ Test
¦ iki bağımsız grup, aşağı yukarı normal ya da her birinde n ≥ ~30 ¦ Welch t-testi
¦ iki bağımsız grup, çarpık, küçük ya da sıralı (ordinal) ¦ Mann–Whitney U
¦ aynı denekler iki kez ölçülmüş (önce/sonra) ¦ eşleştirilmiş t-testi (§ttest_rel§) ya da Wilcoxon işaretli sıra testi
¦ üç ya da daha fazla grup ¦ ANOVA (§f_oneway§) ya da Kruskal–Wallis, ardından ikili karşılaştırmalar
¦ iki kategorik değişken ¦ ki-kare (§chi2_contingency§) ya da küçük sayılar için Fisher'ın kesin testi

!> Teknik tekrarları (aynı kütüphanenin iki kez dizilenmesi) tek gözlem say. Onları bağımsız örnekler gibi kullanmak n'i şişirir ve sahte biçimde minicik p-değerleri üretir: buna **sahte tekrarlama** (pseudoreplication) denir.

@ex
Gentoo penguenlerinin vücut kütlesi: medyanı ve IQR'ı, ayrıca ortalamayı %95 güven aralığıyla raporla. Hangi özet veriye daha uygun?
@hint
Önce bir histogram çiz; CI için §stats.t.interval§ kullan.
@sol
~~~python
g = df.loc[df["species"] == "Gentoo", "body_mass_g"].dropna()
q1, q3 = g.quantile([0.25, 0.75])
print(f"median {g.median():.0f} (IQR {q1:.0f}–{q3:.0f})")
lo, hi = stats.t.interval(0.95, len(g) - 1, loc=g.mean(), scale=stats.sem(g))
print(f"mean {g.mean():.0f} (95% CI {lo:.0f}–{hi:.0f}), n = {len(g)}")
~~~
Dağılım aşağı yukarı simetrik; bu yüzden ortalama ± CI uygun bir özettir ve iki özet birbirine çok yakındır.

@ex
Erkek ve dişi Adelie penguenlerinin yüzgeç uzunluğunda farklı olup olmadığını test et. Sonucu tek bir cümleyle raporla.
@hint
Welch t-testi; ortalamaları, farkı, test istatistiğini, df ya da n'i ve p'yi ekle.
@sol
~~~python
ad = df[df["species"] == "Adelie"].dropna(subset=["sex", "flipper_length_mm"])
m = ad.loc[ad["sex"] == "male", "flipper_length_mm"]
f = ad.loc[ad["sex"] == "female", "flipper_length_mm"]
r = stats.ttest_ind(m, f, equal_var=False)
print(m.mean() - f.mean(), r.statistic, r.pvalue, len(m), len(f))
~~~
Örnek cümle: "Erkek Adelie penguenlerinin yüzgeçleri dişilerden ortalama 4.6 mm daha uzundu (Welch t-testi, t = …, n = 73 ve 73, p = …)." Kendi sayılarını doldur.

@ex
Bir meslektaşın grup başına n = 4 ile p = 0.08 buluyor ve "tedavinin etkisi yok" yazıyor. Yanlış olan ne?
@hint
Çok küçük bir örneklemde anlamlı olmayan bir sonuç sana ne söyler?
@sol
Kanıt yokluğu, yokluğun kanıtı değildir. n = 4 ile testin gücü düşüktür; oldukça büyük bir etki kolayca p = 0.08 verebilir. Tahmin edilen farkı güven aralığıyla raporla; aralık geniş olacak ve hem sıfırı hem büyük etkileri içerecektir.

@ex
**Önce terminal.** Python kullanmadan §penguins.csv§'den Gentoo vücut kütlesinin n, ortalama ve örneklem standart sapmasını hesapla (sütunlar: species, island, bill_length_mm, bill_depth_mm, flipper_length_mm, body_mass_g, sex, year; eksik değerler §NA§). Sonra sayıları pandas ile kontrol et.
@hint
awk'ta x ve x² için birikimli toplamlar tut. Örneklem SD'si sqrt((Σx² − (Σx)²/n) / (n − 1)).
@sol
~~~bash
awk -F, '$1 == "Gentoo" && $6 != "NA" { n++; s += $6; ss += $6 * $6 }
         END { m = s / n; sd = sqrt((ss - s * s / n) / (n - 1));
               printf "n=%d mean=%.1f sd=%.1f\n", n, m, sd }' penguins.csv
python -c 'import pandas as pd
x = pd.read_csv("penguins.csv").query("species == \"Gentoo\"")["body_mass_g"].dropna()
print(len(x), round(x.mean(), 1), round(x.std(), 1))'
~~~
İkisi uyuşmalı. Büyük değerlerde bu tek geçişli formül hassasiyet kaybedebilir; pandas daha kararlı bir yöntem kullanır; gerçek işte onu tercih etmenin bir nedeni de budur.

@ex
**Önce terminal, daha zor.** §python compare.py penguins.csv species body_mass_g Adelie Chinstrap§ şeklinde çalıştırdığın ve tek satır yazdıran §compare.py§'yi yaz: iki ortalama, fark, Welch t, p ve grup büyüklükleri. Kabuktan iki farklı çift için çalıştır.
@hint
Beş argüman için §sys.argv§ ya da §argparse§; §stats.ttest_ind(..., equal_var=False)§; f-string ile biçimlendir.
@sol
~~~python
import argparse
import pandas as pd
from scipy import stats

p = argparse.ArgumentParser(description="Welch t-test between two groups.")
for name in ["csv", "group_col", "value_col", "a", "b"]:
    p.add_argument(name)
a = p.parse_args()

df = pd.read_csv(a.csv).dropna(subset=[a.value_col])
x = df.loc[df[a.group_col] == a.a, a.value_col]
y = df.loc[df[a.group_col] == a.b, a.value_col]
r = stats.ttest_ind(x, y, equal_var=False)
print(f"{a.a} {x.mean():.1f} vs {a.b} {y.mean():.1f}: diff {x.mean() - y.mean():.1f}, "
      f"t = {r.statistic:.2f}, p = {r.pvalue:.3g}, n = {len(x)} and {len(y)}")
~~~
~~~bash
python compare.py penguins.csv species body_mass_g Adelie Chinstrap
python compare.py penguins.csv species body_mass_g Adelie Gentoo
~~~
Böyle yeniden kullanılabilir bir betik, rapor cümlelerinin sayıları elle kopyalamaktan değil koddan gelmesini sağlar.

@project
Palmer Penguins verisiyle "Türler vücut kütlesinde farklı mı?" başlıklı kısa bir notebook yaz: tür başına grafikler, betimleyici istatistik tablosu, her tür çifti için uygun bir test (neden seçtiğini belirt), %95 CI'larıyla gram cinsinden fark olarak etki büyüklükleri (effect size) ve beş cümlelik sade dilde bir sonuç.

@res book | OpenIntro Statistics (4th ed.) | https://www.openintro.org/book/os/ | Ücretsiz ders kitabı; 1–7. bölümler bu seviyeyi alıştırmalarla kapsar.
@res course | Seeing Theory | https://seeing-theory.brown.edu/ | Olasılık ve çıkarıma etkileşimli görsel giriş.
@res docs | SciPy statistics tutorial | https://docs.scipy.org/doc/scipy/tutorial/stats.html | §scipy.stats§'ta dağılımlar ve testler.
@res book | Modern Statistics for Modern Biology (Holmes & Huber) | https://www.huber.embl.de/msmb/ | Ücretsiz, biyoloji odaklı; bu seviye için 1–2. bölümler.
@res article | Statistical tests, P values, confidence intervals and power: a guide to misinterpretations (Greenland et al. 2016) | https://doi.org/10.1007/s10654-016-0149-3 | p-değerleri ve CI'ların 25 yaygın yanlış okunuşu.
@res video | StatQuest: Statistics Fundamentals | https://www.youtube.com/playlist?list=PLblh5JKOoLUK0FLuzwntyYI10UQFUhsY9 | Dağılımlar, p-değerleri ve güven aralıkları üzerine kısa, görsel videolar.
@res course | Khan Academy: Statistics and probability | https://www.khanacademy.org/math/statistics-probability | Her kavram için videolu ve alıştırma sorulu ücretsiz ders.
@res book | Statistics Done Wrong (Alex Reinhart) | https://www.statisticsdonewrong.com/ | Ücretsiz çevrimiçi; yayımlanmış araştırmalardaki en yaygın hatalar üzerine kısa bölümler.

@check Verinin şekline göre ortalama/SD ya da medyan/IQR seçerim
@check Standart hatayı ve n ile neden küçüldüğünü açıklarım
@check %95 güven aralığını hesaplar ve doğru yorumlarım
@check p-değerinin ne olduğunu ve ne olmadığına dair iki şeyi açıklarım
@check Welch t-testi, Mann–Whitney ve eşleştirilmiş testler arasında seçim yaparım
@check Bir deney tasarımında sahte tekrarlamayı fark ederim
@check Terminalde hızlı özet istatistikler hesaplar ve çapraz kontrol ederim
@check Kabuktan, rapor cümlesi yazdıran yeniden kullanılabilir bir test betiği çalıştırırım
`,

intermediate: String.raw`
@time 10–12 saat
@goal Etki büyüklüklerini raporla ve örneklem büyüklüğünü planlamak için güç analizi kullan
@goal Bonferroni ve Benjamini–Hochberg ile çoklu test düzeltmesi (multiple testing correction) yap
@goal statsmodels formülleriyle doğrusal regresyon kur ve yorumla
@goal Model varsayımlarını artık (residual) grafikleriyle kontrol et
@goal Formüller uymadığında bootstrap ve permütasyon testlerini kullan

## Etki büyüklükleri ve güç
p-değeri etki büyüklüğünü ve örneklem büyüklüğünü karıştırır; etkinin kendisini raporla.
- CI'lı **ham fark** (verinin biriminde) genellikle en kullanışlısıdır.
- **Cohen's d** = ortalamalar farkı / birleşik SD; kaba rehber 0.2 küçük, 0.5 orta, 0.8 büyük (bağlam bu etiketlerden daha önemlidir).
- Oranlar için **kat değişimi** (fold change) ya da **odds oranı**.

**Güç** (power), belirli büyüklükte bir etki gerçekse onu yakalama olasılığıdır. Veri toplamadan önce n'i planla:
~~~python
from statsmodels.stats.power import TTestIndPower
n = TTestIndPower().solve_power(effect_size=0.5, alpha=0.05, power=0.8)
print(round(n))     # d = 0.5 için grup başına yaklaşık 64
~~~

## Çoklu test
20 000 geni α = 0.05'te test etmek, aslında hiçbir şey farklı değilken yaklaşık 1 000 yanlış pozitif verir.
¦ Yöntem ¦ Kontrol ettiği ¦ Ne zaman
¦ Bonferroni (p × m) ¦ aile bazlı hata oranı: herhangi bir yanlış pozitif olasılığı ¦ az test var, her yanlış pozitif pahalı
¦ Holm ¦ Bonferroni ile aynı, her zaman daha güçlü ¦ Bonferroni yerine tercih et
¦ Benjamini–Hochberg (BH) ¦ yanlış keşif oranı (FDR): keşifler içinde yanlış pozitiflerin beklenen payı ¦ genomik taramalar, çok sayıda test
~~~python
from statsmodels.stats.multitest import multipletests
reject, p_adj, _, _ = multipletests(pvals, alpha=0.05, method="fdr_bh")
~~~
Elle BH: m p-değerini sırala, p(k) ≤ (k / m) × q koşulunu sağlayan en büyük k sırasını bul, 1 … k hipotezlerini reddet. %5 FDR, ortalamada anlamlı dediğin genlerin yaklaşık %5'inin yanlış keşif olduğu anlamına gelir.

!> Genleri testten **önce**, testten bağımsız bir ölçütle (ör. genel ortalama sayım) filtrele; p-değerlerine baktıktan sonra değil. Sonuçları gördükten sonra hangi testlerin düzeltileceğini seçmek düzeltmeyi anlamsız kılar.

## Formüllerle doğrusal regresyon
~~~python
import statsmodels.formula.api as smf
m = smf.ols("body_mass_g ~ flipper_length_mm + C(species) + C(sex)", data=df).fit()
print(m.summary())
m.params, m.conf_int(), m.rsquared
~~~
Katsayıları okumak: tür ve cinsiyet sabit tutulduğunda, her ek mm yüzgeç §m.params["flipper_length_mm"]§ gram daha fazla vücut kütlesiyle ilişkilidir. §C(species)§ bir referans düzeyle (sen ayarlamazsan alfabetik olarak ilki) karşılaştırılan gösterge değişkenleri oluşturur.

### Varsayımları kontrol et
1. Doğrusallık: artıklar-tahmin edilen değerler grafiği eğri göstermez.
2. Sabit varyans: artıkların yayılımı yelpaze gibi açılmaz.
3. Aşağı yukarı normal artıklar: Q–Q grafiği çizgiye yakın (en çok küçük n için önemli).
4. Bağımsızlık: grafikten değil, tasarımdan gelir.
~~~python
import matplotlib.pyplot as plt, statsmodels.api as sm
fig, ax = plt.subplots(1, 2, figsize=(9, 4))
ax[0].scatter(m.fittedvalues, m.resid, s=8); ax[0].axhline(0, c="k", lw=0.8)
sm.qqplot(m.resid, line="45", fit=True, ax=ax[1])
~~~
Regresyon, tasarım (randomizasyon) nedensel bir iddiayı desteklemedikçe nedenselliği değil ilişkiyi gösterir.

## Yeniden örnekleme: bootstrap ve permütasyon
~~~python
rng = np.random.default_rng(1)
# medyan farkı için bootstrap %95 CI
boot = [np.median(rng.choice(a, len(a))) - np.median(rng.choice(c, len(c)))
        for _ in range(10_000)]
np.percentile(boot, [2.5, 97.5])

# ortalamalar farkı için permütasyon testi
res = stats.permutation_test((a, c), lambda x, y: x.mean() - y.mean(),
                             n_resamples=10_000, alternative="two-sided")
res.pvalue
~~~
§scipy.stats.bootstrap§ herhangi bir istatistik için sapma düzeltmeli (BCa) aralıklar verir.

@ex
10 000 geni test ediyorsun ve 600'ünün ham p < 0.05. Hiçbir gen değişmeseydi yalnızca şans eseri kabaca kaç tane beklerdin, ve ne yapmalısın?
@hint
Test sayısını α ile çarp.
@sol
Yaklaşık 500 (10 000 × 0.05). 600 bulgu yalnızca 100 civarında gerçek etki içeriyor olabilir. Benjamini–Hochberg uygula ve bunun yerine düzeltilmiş p (FDR) < 0.05 olan genleri raporla.

@ex
Gentoo ve Adelie vücut kütlesi için Cohen's d'yi ve ortalamalar farkı için bootstrap %95 CI'ı hesapla.
@hint
Birleşik SD = sqrt(((n1−1)s1² + (n2−1)s2²) / (n1+n2−2)). İki örneklemli bir istatistikle §stats.bootstrap§ kullan.
@sol
~~~python
g = df.loc[df.species == "Gentoo", "body_mass_g"].dropna().to_numpy()
a = df.loc[df.species == "Adelie", "body_mass_g"].dropna().to_numpy()
sp = np.sqrt(((len(g)-1)*g.var(ddof=1) + (len(a)-1)*a.var(ddof=1)) / (len(g)+len(a)-2))
d = (g.mean() - a.mean()) / sp
ci = stats.bootstrap((g, a), lambda x, y: x.mean() - y.mean(),
                     n_resamples=10_000).confidence_interval
print(round(d, 2), ci)
~~~

@ex
§body_mass_g ~ flipper_length_mm * C(species)§ modelini kur. Etkileşim terimi neyi test eder?
@hint
§*§ hem ana etkileri hem de çarpımlarını ekler.
@sol
Vücut kütlesinin yüzgeç uzunluğuna göre eğiminin türler arasında farklı olup olmadığını. Açıkça sıfırdan farklı bir §flipper_length_mm:C(species)[T.Gentoo]§ katsayısı, Gentoo eğiminin referans türden (Adelie) farklı olduğu anlamına gelir.

@ex
**Önce terminal.** §pvalue§ sütunu olan sekmeyle ayrılmış bir sonuç dosyasını okuyan, bir §padj§ sütunu (Benjamini–Hochberg) ekleyen ve tabloyu standart çıktıya yazan §bh.py§'yi yaz. Sonra kabukta §padj < 0.05§ olan genleri say.
@hint
§multipletests(p, method="fdr_bh")[1]§ düzeltilmiş p-değerlerini döndürür. p-değeri eksik satırlar düzeltmede atlanmalı ama tabloda kalmalı. awk'ta yeni sütun son alandır, §$NF§.
@sol
~~~python
import sys
import pandas as pd
from statsmodels.stats.multitest import multipletests

df = pd.read_csv(sys.argv[1], sep="\t")
ok = df["pvalue"].notna()
df["padj"] = float("nan")
df.loc[ok, "padj"] = multipletests(df.loc[ok, "pvalue"], method="fdr_bh")[1]
df.to_csv(sys.stdout, sep="\t", index=False)
~~~
~~~bash
python bh.py results.tsv > results_adj.tsv
awk -F'\t' 'NR > 1 && $NF != "" && $NF < 0.05' results_adj.tsv | wc -l
~~~
Eksik değerler boş alan olarak yazılır, §$NF != ""§ testinin nedeni bu; o olmadan awk boş bir alanı 0 sayar ve anlamlı olarak sayar.

@ex
**Önce terminal, daha zor.** d etki büyüklüğü ve grup başına n ile iki normal grup simüle eden, Welch t-testini birçok kez çalıştıran ve §n, d, güç§ değerlerini sekmeyle ayrılmış tek satır olarak yazdıran §sim_power.py§'yi yaz. n = 5, 10, 20, 40 ve 80 için tek bir kabuk döngüsünde çalıştırıp §power.tsv§'ye kaydet ve §TTestIndPower§ ile karşılaştır.
@hint
§np.random.default_rng(seed)§ kullan; b grubunun ortalaması d, SD'si 1. Güç, p < 0.05 olan simülasyonların payıdır. Döngünün tamamını yönlendir: §for ... done > power.tsv§.
@sol
~~~python
import argparse
import numpy as np
from scipy import stats

p = argparse.ArgumentParser()
p.add_argument("--n", type=int, required=True)
p.add_argument("--d", type=float, default=0.5)
p.add_argument("--reps", type=int, default=2000)
p.add_argument("--seed", type=int, default=1)
a = p.parse_args()

rng = np.random.default_rng(a.seed)
x = rng.normal(0, 1, size=(a.reps, a.n))
y = rng.normal(a.d, 1, size=(a.reps, a.n))
pvals = stats.ttest_ind(x, y, axis=1, equal_var=False).pvalue
print(f"{a.n}\t{a.d}\t{(pvals < 0.05).mean():.3f}")
~~~
~~~bash
for n in 5 10 20 40 80; do
  python sim_power.py --n "$n" --d 0.5
done > power.tsv
cat power.tsv
python -c 'from statsmodels.stats.power import TTestIndPower
for n in [5, 10, 20, 40, 80]: print(n, round(TTestIndPower().power(0.5, n, 0.05), 3))'
~~~
Simüle edilen ve analitik güçler bir iki yüzde puanı içinde uyuşmalı (Welch testi, formülün varsaydığı birleşik t-testinden çok az daha güçsüzdür). Formülü olmayan tasarımlar için güç simülasyonla bulunur.

@project
Herkese açık, gen düzeyinde bir diferansiyel ifade sonuç tablosu al (ya da iki gruplu küçük bir GEO ifade matrisinde gen başına t-testleri hesapla). Şunları üret: bir p-değeri histogramı (ve şeklini açıkla), §multipletests§ ile BH düzeltilmiş p-değerleri, %5 ve %10 FDR'de keşif sayısı ve bir volkan grafiği. Sonra bir genin ifadesini koşul artı bir parti (batch) ya da cinsiyet ortak değişkeniyle regresyona sok ve tahminin nasıl değiştiğini tartış.

@res book | OpenIntro Statistics, ch. 8–9 | https://www.openintro.org/book/os/ | Alıştırmalarla regresyon.
@res docs | statsmodels: Fitting models using R-style formulas | https://www.statsmodels.org/stable/example_formulas.html | Formül sözdizimi ve kategorik değişkenler.
@res book | Modern Statistics for Modern Biology, ch. 6 (Testing) | https://www.huber.embl.de/msmb/06-chap.html | Genomik için çoklu test ve FDR anlatımı.
@res article | Controlling the false discovery rate (Benjamini & Hochberg 1995) | https://doi.org/10.1111/j.2517-6161.1995.tb02031.x | Orijinal BH makalesi.
@res article | How to interpret a p-value histogram (David Robinson) | http://varianceexplained.org/statistics/interpreting-pvalue-histogram/ | Kısa, pratik bir tanı aracı.
@res docs | SciPy: Resampling and Monte Carlo methods | https://docs.scipy.org/doc/scipy/tutorial/stats/resampling.html | bootstrap ve permutation_test ayrıntılı.
@res video | Crash Course Statistics | https://www.youtube.com/playlist?list=PL8dPuuaLjXtNM_Y-bUAhblSAdWRnmBUcr | 44 kısa bölüm; p-değerleri, güç ve regresyon bölümleri bu seviyeye uyar.
@res book | Improving Your Statistical Inferences (Daniël Lakens) | https://lakens.github.io/statistical_inferences/ | Etki büyüklükleri, güç, hata oranları ve örneklem büyüklüğü planlaması üzerine ücretsiz çevrimiçi kitap.

@check Yalnızca p-değeri değil, güven aralıklarıyla etki büyüklüklerini raporlarım
@check Örneklem büyüklüğünü güç hesabıyla tahmin ederim
@check BH düzeltmesini uygular ve FDR'nin ne anlama geldiğini açıklarım
@check Kategorik değişkenler dahil, formüllerle regresyon modelleri kurarım
@check Bir modele güvenmeden önce artık grafiklerini kontrol ederim
@check Varsayımlar bozulduğunda bootstrap ya da permütasyon testleri kullanırım
@check Bir betikle düzeltilmiş p-değerleri ekler ve bulguları kabukta sayarım
@check Gücü simülasyonla tahmin eder ve parametre taramalarını bir kabuk döngüsüyle çalıştırırım
`,

advanced: String.raw`
@time 10–12 saat
@goal Sayımlar ve ikili sonuçlar için genelleştirilmiş doğrusal modeller seç
@goal Partileri ve tekrarlı ölçümleri karma modellerle hesaba kat
@goal A/B testlerini ve deneyleri yaygın tuzaklara düşmeden tasarla ve analiz et
@goal Karıştırıcı değişkenleri (confounding) tanı ve nedensel iddialar hakkında akıl yürüt
@goal DESeq2 ve limma'nın arkasındaki istatistiği doğru kullanacak kadar oku

## Genelleştirilmiş doğrusal modeller (GLM)
¦ Sonuç ¦ Model ¦ statsmodels
¦ sürekli, aşağı yukarı normal hatalar ¦ doğrusal regresyon ¦ §smf.ols§
¦ evet/hayır ¦ lojistik regresyon (logit bağlantı) ¦ §smf.logit§ ya da §smf.glm(..., family=sm.families.Binomial())§
¦ sayımlar ¦ Poisson regresyonu (log bağlantı) ¦ §family=sm.families.Poisson()§
¦ aşırı yayılımlı sayımlar ¦ negatif binom ¦ §family=sm.families.NegativeBinomial(alpha=…)§ ya da §smf.negativebinomial§
~~~python
import statsmodels.api as sm, statsmodels.formula.api as smf
m = smf.glm("y ~ treatment + batch", data=d,
            family=sm.families.Poisson(), offset=np.log(d["library_size"])).fit()
np.exp(m.params)        # oran oranları (rate ratios)
~~~
**Offset**, sayımları oranlara (kütüphane büyüklüğü başına sayım) çevirir; DESeq2'nin boyut faktörleriyle (size factors) ele aldığı fikrin aynısıdır. Lojistik katsayıların üsteli alındığında **odds oranları** elde edilir.

## Karma modeller: gruplanmış veri
Aynı hastadan, plakadan ya da partiden gelen ölçümler birbiriyle ilişkilidir. Bir **karma model** (mixed model), gözlemlerin bağımsız olduğunu varsaymak yerine grup başına bir rastgele etki ekler.
~~~python
mm = smf.mixedlm("expression ~ treatment", data=d, groups=d["patient"]).fit()
print(mm.summary())
~~~
!> Tedavi partiyle tamamen karışıksa (tüm tedavi edilen örnekler 1. partide, tüm kontroller 2. partide), hiçbir model ikisini ayıramaz. Bunu tasarım aşamasında, koşulları partilere yayarak düzelt.

## Deneyler ve A/B testleri
1. Birincil metriği, ilgilenilen en küçük etkiyi ve örneklem büyüklüğünü başlamadan **önce** sabitle (güç analizi).
2. Birimleri (kullanıcılar, örnekler) kollara rastgele ata; önemli ortak değişkenlerde dengeyi kontrol et.
3. p 0.05'in altına düştüğünde erken durma ("peeking"): tekrarlanan bakışlar yanlış pozitif oranını %5'in çok üstüne çıkarır. Sabit bir ufuk ya da ara bakışlar için kurulmuş sıralı (sequential) bir tasarım kullan.
4. Randomizasyon biriminde analiz et; kullanıcıları randomize ettiysen sayfa görüntülemelerini bağımsız sayma.
~~~python
from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep
count, nobs = np.array([532, 610]), np.array([10_000, 10_000])
proportions_ztest(count, nobs)
confint_proportions_2indep(count[1], nobs[1], count[0], nobs[0])   # fark için CI
~~~

## Karıştırıcılar ve nedensel düşünme
Bir **karıştırıcı** (confounder) hem maruziyeti hem sonucu etkiler (yaş hem sigara geçmişini hem hastalık riskini etkiler). Regresyonda ona göre düzeltme yapmak yanlılığı ortadan kaldırabilir; bir **çarpıştırıcıya** (collider; ikisinin birden neden olduğu bir şey) göre düzeltme yapmak ise yanlılık yaratabilir. Ortak değişkenleri seçmeden önce basit bir nedensel diyagram (DAG) çiz. Randomizasyon karıştırmayı ortalamada ortadan kaldırır; deneylerin nedensel iddiaları desteklemesinin ve gözlemsel verinin çoğunlukla desteklememesinin nedeni budur.

## RNA-seq araçlarının içindeki istatistik
- **DESeq2** ve **edgeR**, gen başına sayımları negatif binom GLM ile modeller, genler arasında bilgi ödünç alarak yayılımı tahmin eder (büzülme, shrinkage), katsayıları test eder (Wald ya da olabilirlik oranı testleri) ve ardından BH uygular.
- **limma-voom**, sayımları hassasiyet ağırlıklarıyla log-CPM'e dönüştürür ve ılımlaştırılmış t-istatistikleriyle (moderated t) doğrusal modeller kullanır.
- **Tasarım formülü** (§~ batch + condition§) bir regresyon modelidir: bilinen gürültü faktörlerini önceden çıkarmak yerine formüle koy.
- Büzülmüş log fold change'ler (§lfcShrink§), düşük sayımlı genlerde sıralama ve grafik için ham tahminlerden daha iyidir.

@ex
Örnek başına mutasyon sayıyorsun (sayımlar) ve örnek başına dizilenen bölge farklı. Hangi model, ve bölgeyi nasıl eklersin?
@hint
Eşit olmayan maruziyetli sayımlar.
@sol
§offset=np.log(territory)§ ile bir Poisson GLM (varyans ortalamayı aşıyorsa negatif binom). Üsteli alınmış katsayılar mutasyon oranı oranlarıdır.

@ex
Bir A/B testinin panosu her gün kontrol edildi ve ekip 6. günde p = 0.04 olunca durdu. Bu sonuç neden zayıf, ve bir dahaki sefere ne yapardın?
@hint
Birden çok bakış.
@sol
Her bakış bir yanlış pozitif için bir şans daha demektir; bu yüzden gerçek yanlış pozitif oranı %5'in çok üstündedir ve erken durmada etkiler abartılı tahmin edilme eğilimindedir. Bir dahaki sefere örneklem büyüklüğünü güç hesabıyla sabitle ve bir kez analiz et, ya da ara analizler için tasarlanmış sıralı bir yöntem (ör. grup-sıralı sınırlar) kullan.

@ex
Her biri üç zaman noktasında ölçülen on iki fare, tedavi ve kontrol. Tasarıma uyan bir statsmodels modeli yaz.
@hint
Fare içinde tekrarlı ölçümler.
@sol
~~~python
mm = smf.mixedlm("weight ~ C(treatment) * C(time)", data=d,
                 groups=d["mouse_id"]).fit()
~~~
Fare başına rastgele bir kesişim ilişkili ölçümleri hesaba katar; etkileşim, tedavi etkisinin zamanla değişip değişmediğini test eder.

@ex
**Önce terminal.** PyDESeq2 betiğin §run_deseq.py§ bir sunucuda 40 dakika sürüyor. Terminali kapattıktan sonra da çalışmaya devam edecek şekilde başlat, tüm çıktıyı bir log dosyasında tut, ilerlemeyi kontrol et ve başarıyla bitip bitmediğini öğren.
@hint
§nohup command > log 2>&1 &§ onu ayırır ve iki çıktı akışını da yakalar; §tail -f§ logu takip eder; §$?§ son komutun çıkış durumunu tutar. (Terminal konusundaki tmux da diğer iyi seçenektir.)
@sol
~~~bash
nohup python run_deseq.py > deseq.log 2>&1 &
echo $! > deseq.pid           # süreç kimliğini hatırla
tail -f deseq.log             # Ctrl+C takibi durdurur, işi değil
ps -p "$(cat deseq.pid)"      # hâlâ çalışıyor mu?
~~~
Başarıyı ya da başarısızlığı kaydetmek için komutu, çıkış kodu loga düşecek şekilde sar:
~~~bash
nohup sh -c 'python run_deseq.py; echo "exit code $?"' > deseq.log 2>&1 &
~~~
0 çıkış kodu başarı demektir. Paylaşılan bir kümede uzun işleri bunun yerine iş zamanlayıcısı üzerinden gönder (HPC konusuna bak).

@ex
**Önce terminal, daha zor.** §events.tsv§'de sayfa görüntüleme başına bir satır var: §user_id, arm, converted§ (0/1); kullanıcılar randomize edildi ve bir kullanıcı birçok kez görünebilir. Kabuktan, bunu kullanıcı başına bir satıra indir (herhangi bir görüntüleme dönüştüyse dönüşmüş say), kol başına kullanıcıları ve dönüşümleri say, sonra bu sayılarla iki oranlı bir test çalıştır.
@hint
Randomizasyon biriminde analiz et: kullanıcı. awk'ta kullanıcı başına §converted§'ın en büyüğünü tut, sonra kol başına say. Dört sayıyı §python -c§ ile §proportions_ztest§'e ver.
@sol
~~~bash
awk -F'\t' 'NR > 1 { key = $1 "\t" $2; if ($3 > best[key]) best[key] = $3; seen[key] = 1 }
            END { for (k in seen) { split(k, f, "\t"); n[f[2]]++; c[f[2]] += best[k] }
                  for (a in n) print a, n[a], c[a] }' events.tsv | sort
# ör. A 10000 532
#     B 10000 610
python -c 'from statsmodels.stats.proportion import proportions_ztest
print(proportions_ztest([532, 610], [10000, 10000]))'
~~~
Kullanıcılar yerine sayfa görüntülemelerini saymak, aynı kişinin tekrarlanan görüntülemelerini bağımsız sayar ve gerçek bir ek kanıt olmadan p-değerini küçültür.

@project
Parti ya da eşleştirilmiş tasarımlı, herkese açık bir RNA-seq veri setini yeniden analiz et (ör. §airway§ veri seti: dört hücre hattı, tedavi edilmiş ve edilmemiş). DESeq2'yi (R) ya da PyDESeq2'yi (Python) tasarım formülünde hücre hattı terimi olan ve olmayan haliyle kur, %5 FDR'deki gen sayılarını karşılaştır ve farkı açıkla. Modeli bir makalede anlatacağın gibi tek sayfalık bir "yöntemler" bölümü ekle.

@res book | Modern Statistics for Modern Biology, ch. 8 (High-throughput count data) | https://www.huber.embl.de/msmb/08-chap.html | Dizileme için GLM'ler ve negatif binom.
@res book | Regression and Other Stories (Gelman, Hill & Vehtari) | https://avehtari.github.io/ROS-Examples/ | Ücretsiz PDF; pratik regresyon, nedensel çıkarım ve tasarım.
@res docs | statsmodels: Generalized Linear Models | https://www.statsmodels.org/stable/glm.html | GLM aileleri, bağlantılar ve offset'ler.
@res docs | DESeq2 vignette | https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html | Tasarım formülleri, büzülme ve yorumlama.
@res book | Causal Inference: The Mixtape (Scott Cunningham) | https://mixtape.scunning.com/ | Ücretsiz çevrimiçi; DAG'ler ve karıştırıcılar.
@res book | Trustworthy Online Controlled Experiments (Kohavi, Tang & Xu) | https://experimentguide.com/ | Endüstride A/B testleri için başvuru kitabı.
@res video | Statistical Rethinking lectures (Richard McElreath) | https://www.youtube.com/@rmcelreath | Modelleme, nedensel diyagramlar ve çok düzeyli modeller üzerine tam ders serisi.
@res blog | How Not To Run an A/B Test (Evan Miller) | https://www.evanmiller.org/how-not-to-run-an-ab-test.html | "Peeking" sorununun kısa, klasik açıklaması.

@check Sonuç tipine göre OLS, lojistik, Poisson ya da negatif binom modelleri seçerim
@check Eşit olmayan maruziyetli sayımlar için offset kullanırım
@check Tekrarlı ölçümleri ya da partileri karma modellerle modellerim
@check A/B testlerini önceden planlar ve "peeking" yapmam
@check Karıştırıcıları ve çarpıştırıcıları basit bir DAG ile açıklarım
@check Bir DESeq2 ya da limma tasarım formülü yazar ve her terimi açıklarım
@check Uzun analizleri loglarıyla arka planda çalıştırır ve çıkış durumlarını kontrol ederim
@check Ham olay loglarını test etmeden önce randomizasyon birimine indirgerim
`
}
});
