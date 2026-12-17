S2S.tr({
id: "viz",
title: "Veri görselleştirme",
blurb: "Doğru grafiği seç, matplotlib, seaborn ve plotly ile oluştur; dürüst, okunur ve makaleye ya da rapora hazır figürler bitir.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal Sorduğun sorudan yola çıkarak grafik tipi seç
@goal matplotlib'in nesne yönelimli API'siyle (§fig, ax§) figür oluştur
@goal seaborn ile yaygın istatistiksel grafikleri hızla çiz
@goal Eksenleri, birimleri ve başlıkları figür kendi başına anlaşılacak şekilde etiketle
@goal Figürleri doğru boyut ve çözünürlükte kaydet

## Sorudan başla
¦ Soru ¦ Grafik ¦ Kaçın
¦ Tek bir değişken nasıl dağılıyor? ¦ histogram, yoğunluk, kutu ya da keman grafiği artı noktalar ¦ yalnızca ortalamayı gösteren çubuk
¦ Gruplar nasıl karşılaştırılıyor? ¦ aralıklı noktalar, kutu/strip grafiği, sayımlar için çubuk ¦ 3 boyutlu çubuklar
¦ İki sayı nasıl ilişkili? ¦ saçılım grafiği (gerekçesi varsa eğilim çizgisi ekle) ¦ sırasız noktaları birleştirmek
¦ Bir şey zamanla nasıl değişiyor? ¦ çizgi grafik ¦ zaman içinde pasta grafikler
¦ Parçanın bütüne oranı ne? ¦ yığılmış çubuk ya da parça başına bir çubuk ¦ çok dilimli pastalar
¦ Çok sayıda gen × örnek? ¦ ısı haritası (kümelenmiş) ¦ farklı ölçeklerdeki ham değerler

## matplotlib: figür ve eksenler
matplotlib'in iki arayüzü vardır. **Nesne yönelimli** olanı kullan: figürü ve eksenleri açıkça oluştur, sonra eksenler üzerinde metot çağır. Tek panelden çok panele sürprizsiz ölçeklenir.
~~~python
import matplotlib.pyplot as plt
import pandas as pd

df = pd.read_csv("penguins.csv").dropna()

fig, ax = plt.subplots(figsize=(5, 4))           # inç cinsinden boyut
ax.scatter(df["flipper_length_mm"], df["body_mass_g"], s=12, alpha=0.7)
ax.set_xlabel("Flipper length (mm)")
ax.set_ylabel("Body mass (g)")
ax.set_title("Larger flippers, heavier penguins")
fig.tight_layout()
fig.savefig("mass_vs_flipper.png", dpi=300)
~~~

## Birden çok panel
~~~python
fig, axes = plt.subplots(1, 2, figsize=(9, 4), sharey=True)
for ax, (sp, d) in zip(axes, df.groupby("species")):
    ax.hist(d["body_mass_g"], bins=20)
    ax.set_title(sp)
axes[0].set_ylabel("Count")
fig.supxlabel("Body mass (g)")
fig.tight_layout()
~~~
(Bu döngü yalnızca ilk iki türü çizer; üçü için §plt.subplots(1, 3)§ kullan.)

## seaborn: tek satırda istatistiksel grafikler
seaborn uzun formatlı DataFrame'lerle çalışır ve sütunları x, y, renk (§hue§) ve panellere eşler.
~~~python
import seaborn as sns
sns.set_theme(style="ticks")

ax = sns.boxplot(data=df, x="species", y="body_mass_g", color="white")
sns.stripplot(data=df, x="species", y="body_mass_g", size=3, alpha=0.5, ax=ax)

sns.histplot(data=df, x="body_mass_g", hue="species", element="step")
sns.scatterplot(data=df, x="bill_length_mm", y="bill_depth_mm", hue="species")
~~~
Eksen düzeyindeki fonksiyonlar (§boxplot§, §scatterplot§, §histplot§) tek bir matplotlib eksenine çizer; böylece §ax.set_xlabel§ ve benzerlerini yine kullanabilirsin.

## Kaydetmek
- Slaytlar ve belgeler için §dpi=300§'de §.png§; dergiler ve sonradan düzenlemek için §.svg§ ya da §.pdf§ (vektör).
- §figsize§'ı son basılı boyuta ayarla; büyük bir figürü sonradan küçültme, yoksa yazılar minicik kalır.
- §fig.savefig(..., bbox_inches="tight")§ fazla beyaz boşluğu kırpar.

!> Yalnızca ortalamayı gösteren bir çubuk yayılımı ve örneklem büyüklüğünü gizler. Grup başına yaklaşık 20'den az nokta varsa noktaların kendisini göster (strip ya da swarm grafiği), istersen bir kutu grafiğinin üzerine.

@ex
Penguen gaga uzunluğunun 25 kutulu (bin) bir histogramını, birimli eksen etiketleriyle çiz ve 300 dpi PNG olarak kaydet.
@hint
§fig, ax = plt.subplots()§ sonra §ax.hist(..., bins=25)§.
@sol
~~~python
fig, ax = plt.subplots(figsize=(5, 3.5))
ax.hist(df["bill_length_mm"], bins=25, color="0.4")
ax.set_xlabel("Bill length (mm)")
ax.set_ylabel("Number of penguins")
fig.tight_layout()
fig.savefig("bill_hist.png", dpi=300)
~~~

@ex
Vücut kütlesini tür ve cinsiyete göre, tek tek noktalar görünecek şekilde tek bir seaborn figüründe göster.
@hint
§hue="sex"§ artı §dodge=True§ iki cinsiyeti yan yana tutar.
@sol
~~~python
ax = sns.boxplot(data=df, x="species", y="body_mass_g", hue="sex",
                 fill=False, showfliers=False)
sns.stripplot(data=df, x="species", y="body_mass_g", hue="sex",
              dodge=True, size=3, alpha=0.6, ax=ax, legend=False)
ax.set_ylabel("Body mass (g)")
~~~
Her nokta zaten gösterildiğinden §showfliers=False§ aykırı değerlerin iki kez çizilmesini önler.

@ex
Hangi grafiği kullanırdın ve neden: (a) 12 örnek için örnek başına okuma sayısı; (b) 30 örnekte 50 genin ifadesi; (c) bir yıl boyunca günlük dizileme çıktısı?
@hint
Dersin başındaki tabloya bak.
@sol
(a) sıralanmış yatay çubuk grafik (sayımlar, okunur etiketler); (b) ölçeklenmiş değerlerin (gen başına z-skoru) kümelenmiş ısı haritası; (c) çizgi grafik, belki 7 günlük hareketli ortalamayla.

@ex
**Önce terminal.** §python plot_mass.py penguins.csv mass.png --species Gentoo§ şeklinde çalıştırdığın §plot_mass.py§'yi yaz: vücut kütlesi histogramını çizsin (§--species§ verilmezse tüm türler) ve kaydetsin. Terminalden çalıştır ve dosyanın yazıldığını doğrula.
@hint
İki konumsal argüman ve isteğe bağlı §--species§ ile §argparse§. Ekranı olmayan bir sunucuda matplotlib kendiliğinden etkileşimsiz bir backend seçer; §MPLBACKEND=Agg§ ile zorlayabilirsin. §file mass.png§ görüntü boyutunu yazdırır.
@sol
~~~python
import argparse
import matplotlib.pyplot as plt
import pandas as pd

p = argparse.ArgumentParser()
p.add_argument("csv")
p.add_argument("out")
p.add_argument("--species")
a = p.parse_args()

df = pd.read_csv(a.csv).dropna(subset=["body_mass_g"])
if a.species:
    df = df[df["species"] == a.species]
fig, ax = plt.subplots(figsize=(5, 3.5))
ax.hist(df["body_mass_g"], bins=20, color="0.4")
ax.set_xlabel("Body mass (g)")
ax.set_ylabel("Number of penguins")
ax.set_title(a.species or "All species")
fig.tight_layout()
fig.savefig(a.out, dpi=300)
~~~
~~~bash
python plot_mass.py penguins.csv mass_gentoo.png --species Gentoo
file mass_gentoo.png          # ör. PNG image data, 1500 x 1050
~~~

@ex
**Önce terminal, daha zor.** Tür adlarını elle yazmadan, betiğinle her tür için bir histogramı tek bir kabuk komutunda üret, sonra dosyaları boyutlarıyla listele.
@hint
1. sütunun benzersiz değerlerini §tail -n +2 penguins.csv | cut -d, -f1 | sort -u§ ile al ve bir §while read -r sp§ döngüsüne ver.
@sol
~~~bash
tail -n +2 penguins.csv | cut -d, -f1 | sort -u | while read -r sp; do
  python plot_mass.py penguins.csv "mass_$sp.png" --species "$sp"
done
ls -lh mass_*.png
~~~
Tür adları virgül içermediği için burada §cut -d,§ güvenlidir. Betik yavaşlarsa, döngünün her turunda Python'un yeniden başladığını ve matplotlib'i yeniden içe aktardığını hatırla; yüzlerce grafik için döngüyü Python'un içinde kur.

@project
Palmer Penguins verisiyle kısa bir rapor için dört panelli (2 × 2) bir figür üret: türe göre vücut kütlesi dağılımı, türe göre renklendirilmiş gaga uzunluğu-derinliği, ada ve türe göre sayımlar ve cinsiyete göre yüzgeç uzunluğu. Tüm panellerde her tür için tek ve tutarlı bir renk kullan, her ekseni birimiyle etiketle, §ax.text§ ile panel harfleri (A–D) ekle ve hem PNG hem PDF olarak dışa aktar.

@res docs | Matplotlib: Quick start guide | https://matplotlib.org/stable/users/explain/quick_start.html | Figür/eksen modeli ve nesne yönelimli üslup.
@res docs | seaborn tutorial | https://seaborn.pydata.org/tutorial.html | Dağılım, kategorik ve ilişkisel grafiklere resmi giriş.
@res book | Fundamentals of Data Visualization (Claus Wilke) | https://clauswilke.com/dataviz/ | Ücretsiz; grafik seçme ve tasarlama üzerine en iyi rehber.
@res course | Plotting (Software Carpentry, Python novice) | https://swcarpentry.github.io/python-novice-gapminder/09-plotting.html | Alıştırmalı kısa, uygulamalı matplotlib dersi.
@res practice | From Data to Viz | https://www.data-to-viz.com/ | Veri tipinden grafiğe karar ağacı, Python koduyla.
@res video | Corey Schafer: Matplotlib tutorials | https://www.youtube.com/playlist?list=PL-osiE80TeTvipOqomVEeZ1HRrcEvtZB_ | Çizgi, çubuk, histogram, saçılım ve alt grafik temellerini kapsayan video serisi.
@res blog | Effectively using Matplotlib (Practical Business Python) | https://pbpython.com/effective-matplotlib.html | fig/ax üslubunun neden önemli olduğu, çalışılmış bir örnekle.
@res book | Storytelling with Data (Cole Nussbaumer Knaflic) | https://www.storytellingwithdata.com/books | Grafikleri sadeleştirme ve dikkati odaklama üzerine ücretli kitap; aynı sitedeki blog ücretsiz.

@check Grafik tipini alışkanlıkla değil sorudan yola çıkarak seçerim
@check §plt.§ durum makinesi yerine §fig, ax = plt.subplots()§ kullanırım
@check seaborn'da kutu, strip, histogram ve saçılım grafikleri yaparım
@check Kaydettiğim her figürde birimli eksen etiketleri vardır
@check Gruplar küçükse tek tek noktaları gösteririm
@check Figürleri son boyutlarında PNG ve vektör dosyası olarak kaydederim
@check Figürleri terminalden çalıştırılan, argüman alan bir betikle üretirim
@check Bir kabuk döngüsüyle grup başına bir figür üretirim
`,

intermediate: String.raw`
@time 8–10 saat
@goal Rengi amaca uygun ve erişilebilir kullan
@goal seaborn'un figür düzeyindeki fonksiyonları ve objects arayüzüyle panelli (faceted) figürler kur
@goal Kümelenmiş ısı haritalarını ve volkan grafiklerini doğru çiz
@goal Keşif ve paylaşım için plotly ile etkileşimli grafikler yap
@goal Bir projedeki her figür tutarlı görünsün diye stilleri kontrol et

## Amaca uygun renk
¦ Veri ¦ Palet tipi ¦ Örnekler
¦ kategoriler (tür, koşul) ¦ niteliksel (qualitative) ¦ seaborn §"colorblind"§, Okabe–Ito, §tab10§
¦ düşükten yükseğe sıralı değerler ¦ ardışık (sequential) ¦ §viridis§, §mako§, §rocket§
¦ anlamlı bir merkez etrafındaki değerler (log fold change, z-skoru) ¦ ıraksak (diverging) ¦ merkezi 0'a sabitlenmiş §vlag§, §RdBu_r§
- En fazla 6–8 kategorik renk kullan; ötesinde doğrudan etiketle ya da grupla.
- Erkeklerin yaklaşık 12'de 1'i ve kadınların 200'de 1'inde renk görme eksikliği vardır. Yalnızca kırmızı–yeşil zıtlığından kaçın; viridis gibi algısal olarak tekdüze haritalar gri tonlamada da okunur kalır.
- Sürekli veri için asla gökkuşağı (§jet§) renk haritası kullanma: sahte sınırlar oluşturur.

!> Iraksak bir renk haritası anlamlı orta noktaya ortalanmalıdır. §sns.heatmap§'e §center=0§ (ya da §vmin=-m, vmax=m§) ver, yoksa beyaz artık "değişim yok" anlamına gelmez.

## Panelleme: küçük katlar (small multiples)
~~~python
import seaborn as sns
g = sns.relplot(data=df, x="bill_length_mm", y="bill_depth_mm",
                hue="species", col="island", kind="scatter", height=3.2)
g.set_axis_labels("Bill length (mm)", "Bill depth (mm)")
g.savefig("bills_by_island.png", dpi=300)
~~~
Figür düzeyindeki fonksiyonlar (§relplot§, §displot§, §catplot§) kendi figürlerini oluşturur ve bir §FacetGrid§ döndürür; ortak eksenli panellere bölmek için §col§ ve §row§ kullan.

### seaborn objects arayüzü
Grafik grameri (grammar of graphics) ruhunda daha yeni, birleştirilebilir bir API (seaborn ≥ 0.12):
~~~python
import seaborn.objects as so
(so.Plot(df, x="flipper_length_mm", y="body_mass_g", color="species")
   .add(so.Dots(alpha=0.6))
   .add(so.Line(), so.PolyFit(order=1))
   .facet(col="sex")
   .label(x="Flipper length (mm)", y="Body mass (g)")
   .save("objects_demo.png", dpi=300))
~~~

## Isı haritaları ve volkan grafikleri
~~~python
import numpy as np
z = expr.sub(expr.mean(axis=1), axis=0).div(expr.std(axis=1), axis=0)  # gen başına z-skoru
sns.clustermap(z, cmap="vlag", center=0, col_colors=sample_colors,
               figsize=(7, 9), yticklabels=False)

fig, ax = plt.subplots(figsize=(5, 4))
sig = (res["padj"] < 0.05) & (res["log2FoldChange"].abs() >= 1)
ax.scatter(res["log2FoldChange"], -np.log10(res["pvalue"]),
           c=np.where(sig, "#D55E00", "0.7"), s=6)
ax.axvline(-1, ls="--", lw=0.8, c="0.5"); ax.axvline(1, ls="--", lw=0.8, c="0.5")
ax.set_xlabel("log2 fold change"); ax.set_ylabel("-log10 p-value")
~~~
Isı haritasından önce genleri (satırları) ölçekle, yoksa yüksek ifade edilen genler renklere hâkim olur. Volkan grafiğinde y ekseni ham p-değerini gösterse de **düzeltilmiş** p-değeri eşiğine göre renklendir ve bunu lejantta ya da açıklamada belirt.

## plotly ile etkileşimli grafikler
~~~python
import plotly.express as px
fig = px.scatter(df, x="bill_length_mm", y="bill_depth_mm", color="species",
                 hover_data=["island", "sex"], facet_col="island")
fig.write_html("penguins.html", include_plotlyjs="cdn")   # paylaşılabilir tek dosya
fig.show()
~~~
Etkileşimli grafikler keşif (aykırı örneğin hangisi olduğunu görmek için üzerine gel) ve web raporları için harikadır. Makaleler içinse özenle tasarlanmış statik bir figür hâlâ standarttır.

## Tutarlı stil
~~~python
import matplotlib as mpl
mpl.rcParams.update({"font.size": 9, "axes.spines.top": False,
                     "axes.spines.right": False, "savefig.dpi": 300})
species_colors = dict(zip(["Adelie", "Chinstrap", "Gentoo"],
                          sns.color_palette("colorblind", 3)))
sns.scatterplot(data=df, x="bill_length_mm", y="bill_depth_mm",
                hue="species", palette=species_colors)
~~~
Kategoriden renge bir sözlüğü bir kez sabitle ve tekrar kullan; böylece "Gentoo" her figürde aynı renkte olur.

@ex
8 örnekte 40 gen için -6 ile +3 arasında log2 fold change değerlerin var. Beyazın 0 anlamına geldiği ve renk ölçeğinin simetrik olduğu bir ısı haritası çiz.
@hint
Tek başına §center=0§ ölçeği asimetrik bırakır; §vmin§ ve §vmax§'ı en büyük mutlak değerden ayarla.
@sol
~~~python
m = np.abs(lfc.values).max()
sns.heatmap(lfc, cmap="vlag", center=0, vmin=-m, vmax=m,
            cbar_kws={"label": "log2 fold change"})
~~~

@ex
Her tür için vücut kütlesi histogramını kendi panelinde, alt alta dizilmiş ve x eksenini paylaşan tek bir figür yap.
@hint
§row=§ ile §sns.displot§.
@sol
~~~python
g = sns.displot(data=df, x="body_mass_g", row="species",
                height=2, aspect=3, bins=25, facet_kws={"sharex": True})
g.set_axis_labels("Body mass (g)", "Count")
~~~

@ex
Bir DESeq2 sonuç tablosunun, üzerine gelince gen sembolünü gösteren ve çevrimdışı çalışan etkileşimli bir saçılım grafiğini dışa aktar.
@hint
§hover_name§ ve §include_plotlyjs=True§ (kütüphaneyi gömer).
@sol
~~~python
res["neglog10p"] = -np.log10(res["pvalue"])
fig = px.scatter(res, x="log2FoldChange", y="neglog10p", hover_name="symbol",
                 color=res["padj"] < 0.05, labels={"color": "padj < 0.05"})
fig.write_html("volcano.html", include_plotlyjs=True)
~~~

@ex
**Önce terminal.** §results/§ klasöründe §treated_vs_control_results.csv§ gibi dosyalar var. Bir sonuç dosyası alıp yanına PNG yazan §volcano.py§ betiğin var. Tüm volkan grafiklerini tek komutla, aynı anda dördü çalışacak şekilde üret.
@hint
§find results -name '*_results.csv'§ girdileri listeler; §xargs -n 1 -P 4§ betiği dosya başına bir kez, dördü paralel çalıştırır.
@sol
~~~bash
find results -name '*_results.csv' -print0 | xargs -0 -n 1 -P 4 python volcano.py
ls results/*.png
~~~
§-print0§ ve §-0§ adları null karakteriyle ayırır; böylece boşluk içeren yollar da güvenlidir. §volcano.py§ içinde çıktı adını girdiden türet, ör. §Path(sys.argv[1]).with_suffix(".png")§.

@ex
**Önce terminal, daha zor.** Figürleri bir dergiye göndermeden önce, §figures/§ içindeki her PNG'nin 300 dpi'da kaydedildiğini ve hiçbirinin 2 MB'tan büyük olmadığını terminalden kontrol et.
@hint
§find figures -name '*.png' -size +2M§ büyük dosyaları listeler. Çözünürlük için ImageMagick'in §identify -format "%f %x %y\n"§ komutu yazdırır, ya da Pillow ile tek satırlık bir Python çağrısı kullan (§Image.open(p).info.get("dpi")§).
@sol
~~~bash
find figures -name '*.png' -size +2M            # hiçbir şey yazdırmamalı
identify -units PixelsPerInch -format "%f %x %y\n" figures/*.png
# ImageMagick yoksa:
python -c 'import sys; from PIL import Image
for p in sys.argv[1:]: print(p, Image.open(p).info.get("dpi"))' figures/*.png
~~~
matplotlib §savefig§'e verdiğin dpi'ı PNG'ye kaydeder; bu yüzden §(299.9994, 299.9994)§ gibi değerler sorun değildir (saklanan birimin yuvarlanması). dpi kaydı olmayan bir dosya muhtemelen başka bir yolla üretilmiştir ve yeniden oluşturulmalıdır.

@project
§airway§ RNA-seq sonuçlarını (ya da GEO ek dosyalarından yayımlanmış herhangi bir DESeq2 / limma sonuç tablosunu) al. rcParams ve bir renk sözlüğü içeren proje stili bir §plotstyle.py§ modülü yap; sonra ilk 10 genin etiketlendiği bir volkan grafiği, en anlamlı 50 genin (z-skorlu) kümelenmiş ısı haritası, koşula göre renklendirilmiş örneklerin PCA grafiği ve volkan grafiğinin etkileşimli bir HTML sürümünü üret. Tüm figürleri bir renk körlüğü simülatörüyle kontrol et.

@res docs | seaborn: Choosing color palettes | https://seaborn.pydata.org/tutorial/color_palettes.html | Niteliksel, ardışık ve ıraksak paletler ne zaman kullanılır.
@res docs | seaborn objects interface | https://seaborn.pydata.org/tutorial/objects_interface.html | Birleştirilebilir Plot API'si.
@res docs | Matplotlib: Choosing colormaps | https://matplotlib.org/stable/users/explain/colors/colormaps.html | Algısal tekdüzelik grafiklerle anlatılıyor.
@res docs | Plotly Express in Python | https://plotly.com/python/plotly-express/ | Tek çağrıda etkileşimli grafikler; HTML'e aktarma.
@res article | Points of view: Color blindness (Bang Wong, Nature Methods 2011) | https://www.nature.com/articles/nmeth.1618 | Yaygın kullanılan renk körü dostu paletin kaynağı.
@res tool | Coblis colour-blindness simulator | https://www.color-blindness.com/coblis-color-blindness-simulator/ | Bir figür yükle ve kontrol et.
@res video | A Better Default Colormap for Matplotlib (SciPy 2015) | https://www.youtube.com/watch?v=xAoljeRJ3lU | viridis'i tanıtan ve algısal renk haritalarını açıklayan konuşma.
@res blog | Datawrapper: Colors for data vis | https://blog.datawrapper.de/colors/ | Grafiklerde renk seçme ve birleştirme üzerine pratik rehber.

@check Veri tipine göre niteliksel, ardışık ya da ıraksak renk seçerim
@check Iraksak ölçekleri anlamlı değerde ortalarım
@check §relplot§, §displot§ ya da §catplot§ ile panelli figürler kurarım
@check İfade ısı haritası çizmeden önce satırları ölçeklerim
@check Doğru etiketlenmiş bir volkan grafiği çizerim
@check Etkileşimli bir plotly grafiğini HTML olarak dışa aktarırım
@check Proje figürlerim tek bir stili ve renk eşlemesini paylaşır
@check find ve xargs ile toplu figür üretirim
@check Figür dosyalarının boyutunu ve çözünürlüğünü terminalden kontrol ederim
`,

advanced: String.raw`
@time 8–10 saat
@goal Çok panelli yayın figürlerini derginin tam ölçülerinde oluştur
@goal Figürlere kesin açıklamalar ekle ve vektör çıktıda metni düzenlenebilir tut
@goal Belirsizliği dürüstçe görselleştir
@goal Büyük veriyi üst üste binme (overplotting) ya da devasa dosyalar olmadan çiz
@goal Figürleri betiklerden tekrarlanabilir şekilde üret

## Kesin yerleşimler
Dergiler genişlikleri (çoğu zaman tek sütun için yaklaşık 89 mm, çift sütun için 183 mm; dergini kontrol et) ve en küçük yazı boyutlarını (çoğu zaman 5–7 pt) belirtir. En baştan bu birimlerle çalış.
~~~python
import matplotlib.pyplot as plt
mm = 1 / 25.4
fig = plt.figure(figsize=(183 * mm, 110 * mm), layout="constrained")
axd = fig.subplot_mosaic(
    """
    AAB
    CDB
    """
)
for label, ax in axd.items():
    ax.text(-0.1, 1.05, label, transform=ax.transAxes,
            fontsize=8, fontweight="bold", va="bottom", ha="right")
fig.savefig("figure1.pdf")
~~~
§subplot_mosaic§ panelleri bir ASCII taslağından yerleştirir; §layout="constrained"§ karmaşık ızgaralarda boşlukları §tight_layout§'tan çok daha iyi ayarlar.

## Düzenlenebilir kalan vektör çıktı
~~~python
import matplotlib as mpl
mpl.rcParams["pdf.fonttype"] = 42      # TrueType göm: metin Illustrator/Inkscape'te metin kalır
mpl.rcParams["ps.fonttype"] = 42
mpl.rcParams["svg.fonttype"] = "none"  # SVG'de metni metin olarak tut
~~~
Yüz binlerce noktalı saçılım grafiklerinde yalnızca noktaları raster'a çevir: §ax.scatter(..., rasterized=True)§ eksenleri ve metni vektör tutar ama dosyayı küçültür.

## Açıklama ekleme (annotation)
~~~python
ax.annotate("TP53", xy=(x0, y0), xytext=(x0 + 0.5, y0 + 2),
            arrowprops=dict(arrowstyle="-", lw=0.6), fontsize=7)
ax.axhspan(0, 1.3, color="0.92", zorder=0)          # gölgeli arka plan bandı
ax.ticklabel_format(axis="y", style="sci", scilimits=(0, 0))
~~~
Üst üste binen çok sayıda etiket için §adjustText§ paketi onları otomatik olarak ayırır.

## Belirsizliği göstermek
¦ Göster ¦ Anlamı ¦ Açıklamada yaz
¦ standart sapma çubukları ¦ verinin yayılımı ¦ "ortalama ± SD, n = …"
¦ standart hata çubukları ¦ ortalamanın kesinliği ¦ "ortalama ± SEM, n = …" (n ile küçülür)
¦ %95 güven aralığı ¦ ortalamanın makul aralığı ¦ nasıl hesaplandığı (t ya da bootstrap)
¦ ham noktalar + aralık ¦ ikisi de ¦ küçük n için en iyisi
~~~python
sns.pointplot(data=df, x="species", y="body_mass_g",
              errorbar=("ci", 95), n_boot=2000, linestyle="none", capsize=0.2)
~~~
!> Anlamı belirtilmemiş hata çubukları yorumlanamaz: aynı veri için SD, SEM ve %95 CI üç kat ya da daha fazla farklı olabilir. Hangisi olduğunu ve grup başına n'i her zaman belirt.

## Çok fazla nokta
~~~python
ax.hexbin(x, y, gridsize=80, bins="log", cmap="mako")        # noktalar yerine yoğunluk
sns.kdeplot(x=x, y=y, levels=5, color="k", linewidths=0.5, ax=ax)
~~~
Etkileşimli görünümlerde milyonlarca nokta için **datashader** yoğunlukları anında işler. Tek hücre gömmelerinde (UMAP) hücreleri rastgele sırayla çiz ki bir grup diğerinin altında kaybolmasın; ve UMAP'te kümeler arası uzaklıkların anlamlı olmadığını unutma.

## Tekrarlanabilir figürler
- Figür başına bir betik (ya da notebook hücresi); kaydedilmiş sonuçları okur, analizi asla yeniden çalıştırmaz.
- Jitter, bootstrap ve gömmeler için rastgele tohum (seed) belirle.
- Her panelin arkasındaki tam veriyi (kaynak veri) kaydet; pek çok dergi artık bunu istiyor.
- Figürleri pipeline'ında üret (§make figures§ ya da bir Nextflow / Snakemake adımı) ki veri değişince güncellensinler.

@ex
Solda geniş bir A paneli (üçte iki) ve sağda alt alta B ve C panelleri olan çift sütunluk (183 mm × 90 mm) bir figür yap ve düzenlenebilir PDF olarak kaydet.
@hint
§"AAB;AAC"§ gibi bir mozaik (tek satırlık biçimde noktalı virgüller satırları ayırır).
@sol
~~~python
mm = 1 / 25.4
mpl.rcParams["pdf.fonttype"] = 42
fig = plt.figure(figsize=(183 * mm, 90 * mm), layout="constrained")
axd = fig.subplot_mosaic("AAB;AAC")
fig.savefig("fig2.pdf")
~~~

@ex
Bir meslektaşının çubuk grafiği, grup ortalamalarını "hata çubuklarıyla" ve n = 3 ile gösteriyor. Ne sorardın ve neyi yeniden çizerdin?
@hint
Belirsizlik tablosuna bak.
@sol
Çubukların SD mi, SEM mi, CI mı olduğunu ve üç değerin ne olduğunu sor. Grup başına üç tek noktayı, ortalamada yatay bir çizgiyle (ve isteğe bağlı %95 CI ile) yeniden çiz; n'i açıklamada belirt. n = 3 iken %95 CI t = 4.30 kullanır, yani geniştir; çubuk grafiğin yarattığı sorun bunu gizlemesidir.

@ex
500 000 hücrelik bir UMAP 90 MB'lık bir PDF üretiyor. Vektör metni kaybetmeden düzelt.
@hint
Yalnızca saçılım katmanını raster'a çevir.
@sol
~~~python
ax.scatter(umap[:, 0], umap[:, 1], s=0.5, c=colors, rasterized=True, linewidths=0)
fig.savefig("umap.pdf", dpi=300)
~~~
dpi artık yalnızca raster katmana uygulanır; eksenler, etiketler ve lejantlar vektör kalır.

@ex
**Önce terminal.** §make figures§ komutunun §figures/fig1.pdf§'yi yalnızca §scripts/fig1.py§ ya da §results/de.csv§ değiştiğinde yeniden oluşturması için bir §Makefile§ yaz. Çalıştığını nasıl kontrol ettiğini göster.
@hint
Bir kural §hedef: önkoşullar§ şeklindedir ve ardından **sekme ile başlayan** bir tarif satırı gelir. §touch§ bir dosyanın zaman damgasını günceller; make neyin güncel olmadığına buna bakarak karar verir.
@sol
~~~text
figures: figures/fig1.pdf

figures/fig1.pdf: scripts/fig1.py results/de.csv
	mkdir -p figures
	python scripts/fig1.py results/de.csv $@

.PHONY: figures
~~~
~~~bash
make figures          # fig1.pdf'yi oluşturur
make figures          # "Nothing to be done": her şey güncel
touch results/de.csv
make figures          # veri figürden daha yeni olduğu için yeniden oluşturur
~~~
§$@§, make'in hedef dosya için kullandığı addır. Tarif satırları boşlukla değil gerçek bir sekme karakteriyle girintilenmelidir.

@ex
**Önce terminal, daha zor.** Bir derginin üretim ekibi PDF'indeki yazı tiplerinin düzenlenebilir metin olarak gömülmediğini söylüyor. Bunu terminalden kontrol et, düzelt ve düzeltmeyi doğrula.
@hint
§pdffonts file.pdf§ (poppler-utils'ten) bir PDF'teki yazı tiplerini tipleriyle listeler. matplotlib'in varsayılan §pdf.fonttype§ değeri 3'tür ve "Type 3" yazı tipleri üretir.
@sol
~~~bash
pdffonts figure1.pdf     # tip sütunu "Type 3" gösteriyor: glifler küçük programlar olarak çizilmiş
~~~
Figür betiğinin başına §mpl.rcParams["pdf.fonttype"] = 42§ ekle ve yeniden çalıştır:
~~~bash
python scripts/fig1.py results/de.csv figure1.pdf
pdffonts figure1.pdf     # artık "TrueType" (ya da "CID TrueType"), "emb" = yes
~~~
rcParams satırını ortak §plotstyle.py§ dosyana koy ki projedeki tüm figürler bir kerede düzelsin.

@project
Alanından açık erişimli, yayımlanmış bir makalenin ana figürlerinden birini, kaynak verisini kullanarak (birçok Nature ve eLife makalesi bunu sağlar) derginin tam ölçülerinde, tek bir betikle yeniden üret. Sonra yapacağın bir tasarım değişikliği (renk, belirsizlik gösterimi, sıralama) üzerine kısa bir not yaz ve bu iyileştirilmiş sürümü orijinalin yanında üret.

@res docs | Matplotlib: Complex and semantic figure composition (subplot_mosaic) | https://matplotlib.org/stable/users/explain/axes/mosaic.html | Metin taslaklarından yerleşimler.
@res docs | Matplotlib: Constrained layout guide | https://matplotlib.org/stable/users/explain/axes/constrainedlayout_guide.html | Karmaşık ızgaralarda boşlukları otomatik ayarlamak.
@res book | Scientific Visualization: Python + Matplotlib (Nicolas Rougier) | https://github.com/rougier/scientific-visualization-book | Yayın kalitesinde matplotlib üzerine ücretsiz kitap.
@res article | Ten Simple Rules for Better Figures (Rougier et al., PLoS Comput Biol 2014) | https://doi.org/10.1371/journal.pcbi.1003833 | Kısa, çok atıf alan ve pratik.
@res docs | datashader | https://datashader.org/ | Çok büyük veri setlerinin doğru işlenmesi.
@res article | Error bars in experimental biology (Cumming et al., J Cell Biol 2007) | https://pmc.ncbi.nlm.nih.gov/articles/PMC2064100/ | SD, SEM ve CI çubuklarının sana neyi söyleyip neyi söylemediği.
@res blog | Friends Don't Let Friends Make Bad Graphs (Chenxin Li) | https://github.com/cxli233/FriendsDontLetFriends | Biyoloji makalelerindeki yaygın kötü grafiklerin, daha iyi alternatifleriyle resimli listesi.
@res book | The Visual Display of Quantitative Information (Edward Tufte) | https://www.edwardtufte.com/book/the-visual-display-of-quantitative-information/ | Veri-mürekkep oranı, küçük katlar ve grafik dürüstlüğü üzerine klasik kitap.

@check §subplot_mosaic§ ile derginin tam ölçülerinde figürler kurarım
@check PDF ve SVG'lerimde metin düzenlenebilir kalır
@check Her hata çubuğu için SD, SEM ya da CI olduğunu ve n'i belirtirim
@check Büyük nokta bulutlarını raster'a çevirme, hexbin ya da datashader ile ele alırım
@check Belirli noktalara üst üste binmeden açıklama eklerim
@check Her figür, kaydedilmiş sonuçlardan bir betikle ve kaynak veriyle üretilir
@check Figürleri make ile yalnızca girdiler değiştiğinde yeniden oluştururum
@check Göndermeden önce bir PDF'teki yazı tiplerini terminalden kontrol ederim
`
}
});
