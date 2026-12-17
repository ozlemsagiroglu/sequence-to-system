S2S.tr({
id: "pandas",
title: "pandas ve veri düzenleme",
blurb: "Python'da tabloları yükle, temizle, yeniden şekillendir, birleştir ve özetle; pandas yavaşladığında daha hızlı motorlara geç.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal CSV, TSV ve Excel dosyalarını bir DataFrame'e yükleyip incele
@goal §loc§, §iloc§ ve boolean maskelerle satır ve sütun seç
@goal Yeni sütunlar oluştur ve eksik değerleri ele al
@goal §value_counts§ ve §describe§ ile sırala, say ve özetle
@goal Temizlenmiş tabloyu diske geri kaydet

## DataFrame ve Series
**DataFrame** bir tablodur: adlandırılmış sütunlardan oluşur; her sütun tek veri tipine sahip bir **Series**'tir ve hepsi aynı satır **index**'ini paylaşır. Kodla yönettiğin bir elektronik tablo gibi düşün; böylece her adım tekrarlanabilir olur.
~~~python
import pandas as pd

df = pd.read_csv("samples.tsv", sep="\t")   # TSV: sekme ayırıcı
df.head()          # ilk 5 satır
df.shape           # (satır, sütun)
df.dtypes          # her sütunun tipi
df.info()          # tipler + boş olmayan sayıları + bellek
df.describe()      # sayısal sütunların özeti
df.columns.tolist()
~~~

## Dosyaları doğru okumak
¦ İhtiyaç ¦ Argüman
¦ sekmeyle ayrılmış ¦ §sep="\t"§
¦ yorum satırlarını atla ¦ §comment="#"§
¦ "NA" ve "-" değerlerini eksik say ¦ §na_values=["NA", "-"]§
¦ yalnızca bazı sütunlar ¦ §usecols=["sample", "condition"]§
¦ tipi zorla ¦ §dtype={"sample": "string"}§
¦ bir sütunu index yap ¦ §index_col="gene_id"§
¦ gzip'li dosya ¦ hiçbir şey: §read_csv("x.tsv.gz")§ kendisi anlar
¦ Excel sayfası ¦ §pd.read_excel("x.xlsx", sheet_name="Sheet1")§ (openpyxl gerekir)

## Veri seçmek
~~~python
df["condition"]                       # tek sütun -> Series
df[["sample", "condition"]]           # birkaç sütun -> DataFrame
df.loc[0:4, ["sample", "reads"]]      # ETİKETLE (son dahil)
df.iloc[0:5, 0:2]                     # KONUMLA (son hariç)
df[df["reads"] > 1_000_000]           # boolean maske
df[(df["condition"] == "treated") & (df["reads"] > 1e6)]   # & | ~ kullan, parantezle
df.query("condition == 'treated' and reads > 1e6")         # aynısı, metin olarak
df[df["sample"].isin(["S01", "S02"])]
~~~
!> Maskeleri birleştirmek için §and§, §or§, §not§ değil §&§, §|§ ve §~§ kullan ve her koşulu paranteze al. §df[a > 1 & b < 2]§ yanlış yorumlanır, çünkü §&§ işlemi §>§'den önce yapılır.

## Yeni sütunlar ve eksik değerler
~~~python
df["reads_M"] = df["reads"] / 1e6
df["passed"] = df["reads"] >= 5e6
df["batch"] = df["sample"].str.slice(0, 3)       # .str ile metin metotları

df.isna().sum()                     # sütun başına eksik
df = df.dropna(subset=["condition"])  # anahtar sütunu eksik satırları at
df["rin"] = df["rin"].fillna(df["rin"].median())
~~~
Çoğu metot **yeni** bir nesne döndürür: §df = df.dropna()§ yaz. §inplace=True§ kullanmaktan kaçın; aşamalı olarak kaldırılıyor ve kodu okumayı zorlaştırıyor.

## Saymak ve özetlemek
~~~python
df["condition"].value_counts()               # düzey başına sayı
df["condition"].value_counts(normalize=True) # oranlar
df.sort_values("reads", ascending=False).head(10)
df["reads"].mean(), df["reads"].median()
df.to_csv("samples_clean.tsv", sep="\t", index=False)
~~~

@ex
§samples.tsv§'yi yükle; 2 milyondan az okuması (read) olan kaç örnek olduğunu ve kimliklerini yazdır.
@hint
§df["reads"] < 2e6§ ile bir boolean maske oluştur; bir maskede §.sum()§ §True§ değerlerini sayar.
@sol
~~~python
low = df["reads"] < 2e6
print(low.sum())
print(df.loc[low, "sample"].tolist())
~~~

@ex
§tissue§ sütununda " Liver", "liver" ve "LIVER " gibi değerler var. Bunları boşluksuz küçük harfe çevir, sonra her dokuyu say.
@hint
Metin metotlarını zincirle: önce §.str.strip()§, sonra §.str.lower()§.
@sol
~~~python
df["tissue"] = df["tissue"].str.strip().str.lower()
df["tissue"].value_counts()
~~~

@ex
Yalnızca sıralama ve boolean maskeler kullanarak okuma sayısı en yüksek üç "treated" örneği göster.
@hint
Önce filtrele, sonra §sort_values§, sonra §head(3)§.
@sol
~~~python
(df[df["condition"] == "treated"]
   .sort_values("reads", ascending=False)
   .head(3))
~~~
Orta seviyede bunu §groupby§ ile tüm koşullar için tek seferde yapacaksın.

@ex
**Önce terminal.** §samples.tsv§'yi Python'a yüklemeden önce kabuktan kontrol et: kaç veri satırı var, sütun adları neler ve her satırda aynı sayıda sekmeyle ayrılmış alan var mı?
@hint
§wc -l§ satırları sayar (başlığı çıkar). §head -n 1 | tr '\t' '\n'§ sütun adlarını alt alta listeler. §awk -F'\t' '{print NF}' | sort | uniq -c§ satır başına alan sayısını sayar.
@sol
~~~bash
echo $(( $(wc -l < samples.tsv) - 1 ))          # veri satırları
head -n 1 samples.tsv | tr '\t' '\n' | cat -n   # numaralı sütun adları
awk -F'\t' '{print NF}' samples.tsv | sort | uniq -c   # tek satır = tutarlı
~~~
Son komut birden fazla satır yazdırıyorsa bazı satırlarda fazla ya da eksik sekme vardır; §read_csv§ ya hata verir ya da değerleri yanlış sütunlara kaydırır. Ardından pandas'ta §df.shape§'i kontrol et: satır sayısı tutmalı.

@ex
**Önce terminal.** Temizleme adımlarını, terminalden §python clean_samples.py samples.tsv clean.tsv --min-reads 2000000§ şeklinde çalıştırdığın §clean_samples.py§ betiğine dönüştür. Koşulu olmayan satırları atsın, doku sütununu normalleştirsin, okuma eşiğinin altındaki örnekleri çıkarsın ve kaç satır kaldığını yazdırsın.
@hint
İki konumsal argüman ve §type=float§ olan bir seçenekle §argparse§ kullan. İşi bir §main()§ fonksiyonuna koy ve §if __name__ == "__main__":§ altında çağır.
@sol
~~~python
import argparse
import pandas as pd

def main():
    p = argparse.ArgumentParser(description="Clean a sample sheet.")
    p.add_argument("infile")
    p.add_argument("outfile")
    p.add_argument("--min-reads", type=float, default=0)
    args = p.parse_args()

    df = pd.read_csv(args.infile, sep="\t")
    n0 = len(df)
    df = df.dropna(subset=["condition"])
    df["tissue"] = df["tissue"].str.strip().str.lower()
    df = df[df["reads"] >= args.min_reads]
    df.to_csv(args.outfile, sep="\t", index=False)
    print(f"kept {len(df)} of {n0} rows")

if __name__ == "__main__":
    main()
~~~
~~~bash
python clean_samples.py samples.tsv clean.tsv --min-reads 2e6
python clean_samples.py --help      # yardım metnini argparse senin için yazar
head -n 3 clean.tsv
~~~
§--min-reads§ seçeneğinin §args.min_reads§ olduğuna dikkat et: argparse tireleri alt çizgiye çevirir.

@project
Palmer Penguins verisini indir (§https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv§). Bir notebook ya da betikte: boyutu ve veri tiplerini raporla, sütun başına eksik değerleri say, vücut kütlesi olmayan satırları at, §mass_kg§ sütunu ekle, tür ve ada göre penguenleri say ve temizlenmiş tabloyu kaydet. Bulduklarını üç cümleyle anlat.

@res book | Python for Data Analysis, 3rd ed. (Wes McKinney) | https://wesmckinney.com/book/ | pandas'ın yaratıcısından ücretsiz çevrimiçi kitap; 5–7. bölümler bu seviyeye denk.
@res docs | pandas: 10 minutes to pandas | https://pandas.pydata.org/docs/user_guide/10min.html | Resmi hızlı tur.
@res course | Data Analysis and Visualization in Python for Ecologists (Data Carpentry) | https://datacarpentry.github.io/python-ecology-lesson/ | Gerçek saha verisiyle uygulamalı ders.
@res book | Python Data Science Handbook, ch. 3 (Jake VanderPlas) | https://jakevdp.github.io/PythonDataScienceHandbook/03.00-introduction-to-pandas.html | Ücretsiz; index kavramını açıkça anlatır.
@res video | Corey Schafer: pandas tutorials | https://www.youtube.com/playlist?list=PL-osiE80TeTsWmV9i9c58mdDCSskIFdDS | Veri yüklemeden gruplamaya net bir video serisi; kendi hızında izle.
@res practice | Kaggle Learn: Pandas | https://www.kaggle.com/learn/pandas | Tarayıcıda çalışan alıştırmalı kısa dersler.
@res blog | pandas cookbook (Julia Evans) | https://github.com/jvns/pandas-cookbook | Gerçek, dağınık veri setleri üzerinde samimi notebook'lar.
@res tool | pandas cheat sheet (PDF) | https://pandas.pydata.org/Pandas_Cheat_Sheet.pdf | Resmi iki sayfalık özet; yanında dursun.

@check TSV ve gzip'li dosyaları doğru ayırıcı ve eksik değer işaretleriyle yüklerim
@check §loc§ ile §iloc§ arasındaki farkı açıklarım
@check Boolean koşulları §&§ ve §|§ ile doğru birleştiririm
@check Eksik değerleri sayar, atmaya mı doldurmaya mı karar veririm
@check Metin sütunlarını §.str§ metotlarıyla temizlerim
@check Temizlenmiş tabloyu index sütunu olmadan kaydederim
@check Bir dosyayı yüklemeden önce satırlarını, sütunlarını ve alan sayılarını terminalde kontrol ederim
@check Kendi temizleme betiğimi terminalden komut satırı argümanlarıyla çalıştırırım
`,

intermediate: String.raw`
@time 8–10 saat
@goal §groupby§ ve adlandırılmış toplamalarla grupları özetle
@goal Tabloları §merge§ ile birleştir ve sonucu kontrol et
@goal §melt§ ve §pivot_table§ ile geniş ve uzun format arasında dönüştür
@goal Kategorik, metin ve tarih sütunlarıyla verimli çalış
@goal Okunabilir metot zincirleri yaz

## Böl, uygula, birleştir
§groupby§ satırları gruplara böler, her gruba bir fonksiyon uygular ve sonuçları birleştirir.
~~~python
summary = (
    df.groupby("condition")
      .agg(n=("sample", "size"),
           mean_reads=("reads", "mean"),
           median_rin=("rin", "median"))
      .reset_index()
)

# grup istatistiğini her satıra geri ekle (df ile aynı uzunlukta)
df["reads_vs_group"] = df["reads"] / df.groupby("condition")["reads"].transform("mean")

# grup başına ilk 3
df.sort_values("reads", ascending=False).groupby("condition").head(3)
~~~
¦ Metot ¦ Döndürdüğü ¦ Kullanım
¦ §agg§ ¦ grup başına bir satır ¦ özetler
¦ §transform§ ¦ girdiyle aynı şekil ¦ grup içinde normalleştirme
¦ §filter§ ¦ satırların bir alt kümesi ¦ bir kuralı sağlayan grupları tutma
¦ §apply§ ¦ her şey ¦ son çare; yavaş ve davranışı öngörmesi zor

## Tabloları birleştirmek
~~~python
counts = pd.read_csv("counts_long.tsv", sep="\t")      # gene, sample, count
meta   = pd.read_csv("samples.tsv", sep="\t")          # sample, condition, ...

merged = counts.merge(meta, on="sample", how="left",
                      validate="many_to_one", indicator=True)
merged["_merge"].value_counts()     # metaverisi olmayan satırlar "left_only" görünür
~~~
§validate§, anahtarın benzersiz olmasını beklediğin tarafta benzersiz değilse hata verir; §indicator=True§ her satırın hangi taraftan geldiğini gösterir. İkisi de sessiz hataları yakalar.

!> Tekrarlanan değerler içeren bir anahtar üzerinden birleştirme satırları çoğaltır. Bir merge'den önce ve sonra §len()§ değerlerini mutlaka karşılaştır. Satır sayısı beklenmedik şekilde artıyorsa anahtar benzersiz değildir.

## Geniş ve uzun
Sayım matrisleri **geniştir** (genler × örnekler). Grafik ve modelleme araçları genellikle **uzun** (tidy) veri ister: her gözlem için bir satır.
~~~python
wide = pd.read_csv("counts.tsv", sep="\t", index_col="gene_id")
long = (wide.reset_index()
            .melt(id_vars="gene_id", var_name="sample", value_name="count"))

back = long.pivot_table(index="gene_id", columns="sample",
                        values="count", aggfunc="sum", fill_value=0)
~~~
Her index/sütun çifti bir kez geçiyorsa §pivot§, tekrarların toplanması gerekiyorsa §pivot_table§ kullan.

## Bellekten ve hatalardan tasarruf ettiren tipler
~~~python
df["condition"] = df["condition"].astype("category")
df["date"] = pd.to_datetime(df["date"], format="%Y-%m-%d")
df["month"] = df["date"].dt.to_period("M")
df["sample"] = df["sample"].astype("string")
df.memory_usage(deep=True)
~~~
Kategori sütunları her etiketi bir kez saklar; milyonlarca satırda az sayıda tekrar eden değer içeren bir sütunda bu, belleği kat kat azaltır ve grafiklerde düzeylerin sırasını da sabitler.

## Metot zincirleri
~~~python
result = (
    pd.read_csv("samples.tsv", sep="\t")
      .dropna(subset=["condition"])
      .assign(reads_M=lambda d: d["reads"] / 1e6)
      .query("reads_M >= 5")
      .groupby("condition", observed=True)["reads_M"].median()
)
~~~
§lambda§ ile kullanılan §assign§, zincirin o noktasındaki DataFrame'e başvurur. Zincirler bir tarif gibi yukarıdan aşağı okunur ve geride yarım kalmış değişkenler bırakmaz.

@ex
Uzun tablo §counts§ (gene_id, sample, count) ve §meta§ (sample, condition) üzerinden her gen için koşul başına ortalama sayımı, her koşul ayrı sütun olacak şekilde geniş tablo olarak hesapla.
@hint
Birleştir, sonra §groupby(["gene_id", "condition"])§, sonra §unstack§ (ya da doğrudan §pivot_table§ kullan).
@sol
~~~python
out = (counts.merge(meta, on="sample", validate="many_to_one")
             .pivot_table(index="gene_id", columns="condition",
                          values="count", aggfunc="mean"))
~~~

@ex
Geniş matris §wide§'tan (genler × örnekler) başlayarak, en az 3 örnekte en az 10 sayımı olan genleri tut.
@hint
§(wide >= 10)§ bir boolean DataFrame'dir; §.sum(axis=1)§ satır başına sayar.
@sol
~~~python
keep = (wide >= 10).sum(axis=1) >= 3
filtered = wide.loc[keep]
print(f"{keep.sum()} of {len(keep)} genes kept")
~~~

@ex
§a.merge(b, on="id")§ sonrasında tablon §a§'dan daha fazla satıra sahip. Nedeni bulan iki satır yaz.
@hint
§b§ içinde tekrarlanan anahtarlara bak.
@sol
~~~python
dups = b[b["id"].duplicated(keep=False)].sort_values("id")
print(dups)
~~~
Sonra karar ver: birebir tekrarları at, onları topla ya da kaynak veriyi düzelt. Sorunun sessizce geri dönmemesi için §validate="many_to_one"§ ekle.

@ex
**Önce terminal.** Argüman olarak verilen bir örnek tablosunu okuyan ve koşul başına özeti (n, ortalama okuma, medyan RIN) TSV olarak **standart çıktıya** yazdıran §summarise.py§ betiğini yaz; böylece bir pipe içinde kullanılabilsin: §python summarise.py samples.tsv | column -t§.
@hint
§df.to_csv(sys.stdout, sep="\t", index=False)§ dosya yerine terminale yazar. İnsanlara yönelik mesajlar tabloya karışmasın diye §sys.stderr§'e gitmeli.
@sol
~~~python
import sys
import pandas as pd

def main(path):
    df = pd.read_csv(path, sep="\t")
    out = (df.groupby("condition", as_index=False)
             .agg(n=("sample", "size"),
                  mean_reads=("reads", "mean"),
                  median_rin=("rin", "median")))
    out.to_csv(sys.stdout, sep="\t", index=False, float_format="%.2f")
    print(f"{len(df)} samples read", file=sys.stderr)

if __name__ == "__main__":
    main(sys.argv[1])
~~~
~~~bash
python summarise.py samples.tsv | column -t
python summarise.py samples.tsv > summary.tsv     # stderr satırı yine ekranda görünür
python summarise.py samples.tsv | sort -t$'\t' -k3,3nr | head -n 3
~~~
Dosya okuyup standart çıktıya temiz TSV yazan betikler, terminal konusundaki Unix araçları gibi §sort§, §head§, §grep§ ve birbirleriyle birleştirilebilir.

@ex
**Önce terminal, daha zor.** §counts_long.tsv§ (gene_id, sample, count) dosyasını §samples.tsv§ (sample, ...) ile birleştirmeden önce, birleştirmenin kaç satır üretmesi gerektiğini yalnızca kabuk araçlarıyla tahmin et, sonra tahmini pandas'ta kontrol et. Ayrıca §samples.tsv§'de birden fazla geçen örnek kimliklerini listele.
@hint
Benzersiz anahtarlı çoktan-bire (many-to-one) bir left join'de sonuç, sol tablo kadar satıra sahip olur. §cut -f1 | sort | uniq -d§ birden fazla geçen değerleri yazdırır. Başlığı §tail -n +2§ ile atlamayı unutma.
@sol
~~~bash
tail -n +2 counts_long.tsv | wc -l                 # birleştirme sonrası beklenen satır
tail -n +2 samples.tsv | cut -f1 | sort | uniq -d  # tekrarlanan örnek kimlikleri: boş çıkmalı
~~~
~~~python
merged = counts.merge(meta, on="sample", how="left", validate="many_to_one")
assert len(merged) == len(counts)
~~~
§uniq -d§ kimlik yazdırıyorsa §validate="many_to_one"§ hata verir; istediğin de budur: bir şey analiz etmeden önce örnek tablosunu düzelt.

@project
GTEx ya da örnek metaverisi olan herhangi bir herkese açık RNA-seq sayım matrisi kullan (ör. Bioconductor'dan dışa aktarılmış §airway§ veri seti ya da bir GEO series matrix). Metaveri dahil, her gen × örnek için bir satırdan oluşan tidy bir tablo kur; düşük sayımlı genleri filtrele; örnek başına CPM hesapla (§count / library size × 1e6§); koşul başına her genin medyan CPM'ini özetle; hem tidy hem özet tabloyu dışa aktar. Hepsini metot zincirleri ve bir §main()§ fonksiyonu olan tek bir betik olarak yaz.

@res book | Python for Data Analysis, ch. 8 and 10 | https://wesmckinney.com/book/data-wrangling.html | Birleştirme, yeniden şekillendirme ve grup işlemleri ayrıntılı.
@res docs | pandas: Group by user guide | https://pandas.pydata.org/docs/user_guide/groupby.html | agg, transform ve filter örneklerle anlatılıyor.
@res docs | pandas: Merge, join and concatenate | https://pandas.pydata.org/docs/user_guide/merging.html | Tüm birleştirme seçenekleri, şemalarla.
@res docs | pandas: Reshaping and pivot tables | https://pandas.pydata.org/docs/user_guide/reshaping.html | melt, pivot, stack ve unstack.
@res article | Tidy Data (Hadley Wickham, J. Stat. Softw. 2014) | https://www.jstatsoft.org/article/view/v059i10 | Uzun format fikrinin arkasındaki makale.
@res practice | Effective pandas exercises (pandas-exercises) | https://github.com/guipsamora/pandas_exercises | Gerçek veri setlerinde çözümlü, derecelendirilmiş alıştırmalar.
@res blog | Modern pandas (Tom Augspurger) | https://tomaugspurger.net/posts/modern-1-intro/ | Bir pandas geliştiricisinden metot zincirleme, index ve tidy veri üzerine klasik blog serisi.
@res video | Data School (Kevin Markham) | https://www.youtube.com/@dataschool | Kısa pandas soru-cevap videoları; kanalda groupby, merge ve reshape ara.

@check Grupları adlandırılmış toplamalarla özetlerim
@check §agg§ yerine ne zaman §transform§ kullanacağımı bilirim
@check §validate§ ile birleştirir, ardından satır sayılarını kontrol ederim
@check Geniş ve uzun format arasında her iki yönde dönüştürürüm
@check Uygun yerlerde kategorik ve tarih-saat tipleri kullanırım
@check Çok adımlı temizliği okunabilir bir metot zinciri olarak yazarım
@check Pipe'larda çalışsın diye standart çıktıya TSV yazan betikler yazarım
@check Birleştirme satır sayısını anahtar benzersizliğini terminalde kontrol ederek tahmin ederim
`,

advanced: String.raw`
@time 10–12 saat
@goal Copy-on-Write'ı açıkla ve zincirleme atama hatalarından kaçın
@goal pandas kodunu vektörleştirme ve doğru veri tipleriyle hızlandır
@goal Belleğe sığmayan veriyi parçalar, Parquet, Polars ya da DuckDB ile işle
@goal Analizden önce DataFrame'leri bir şemayla doğrula

## Copy-on-Write (CoW)
**pandas 3.0**'da Copy-on-Write varsayılandır (pandas 2.x'te §pd.options.mode.copy_on_write = True§ ile açabilirsin). Başka bir nesneden türetilen her nesne bir kopya gibi davranır: onu değiştirmek asla üst nesneyi değiştirmez. Pratik sonuçları:
~~~python
sub = df[df["reads"] > 1e6]
sub["flag"] = True          # yalnızca sub değişir, df asla; uyarıya gerek yok

# zincirleme atama CoW altında hiçbir zaman çalışmaz:
df[df["reads"] > 1e6]["flag"] = True        # df'i DEĞİŞTİRMEZ
# bunun yerine tek bir loc çağrısıyla yaz:
df.loc[df["reads"] > 1e6, "flag"] = True
~~~
Kopyalar tembel (lazy) yapılır, yalnızca bir şey yazıldığında; böylece CoW pek çok gereksiz, önlem amaçlı §.copy()§ çağrısını da ortadan kaldırır.

> pandas 3.0 metin sütunları için varsayılan olarak özel bir string veri tipi (§str§) de kullanır; PyArrow kuruluysa onunla desteklenir. Metin sütunlarını bulmak için §dtype == object§ karşılaştırması yapan kod bunun yerine §pd.api.types.is_string_dtype§ kullanmalı.

## Hız: önce vektörleştir
¦ Yaklaşım ¦ Göreli hız ¦ Not
¦ sütun aritmetiği, §np.where§, §.str§, §.dt§ ¦ en hızlı ¦ derlenmiş kodda çalışır
¦ yerleşik adlarla §groupby§ (§"mean"§) ¦ hızlı ¦ Python lambda'ları vermekten kaçın
¦ §.map(dict)§ ¦ hızlı ¦ eşleme tabloları
¦ §.apply(func, axis=1)§ ¦ yavaş ¦ satır başına bir Python çağrısı
¦ §for i, row in df.iterrows()§ ¦ en yavaş ¦ neredeyse hiç gerekmez
~~~python
import numpy as np
df["status"] = np.where(df["reads"] >= 5e6, "pass", "fail")
df["level"] = pd.cut(df["rin"], bins=[0, 6, 8, 10], labels=["low", "mid", "high"])
df["group"] = df["sample"].map(sample_to_group)
~~~
Optimize etmeden önce ölç: Jupyter'de §%timeit§, ya da §python -m cProfile -s cumtime script.py§.

## Daha büyük veri
~~~python
# 1. yalnızca gerekeni, parça parça oku
totals = None
for chunk in pd.read_csv("big.tsv.gz", sep="\t", usecols=["gene", "count"],
                         chunksize=1_000_000):
    part = chunk.groupby("gene")["count"].sum()
    totals = part if totals is None else totals.add(part, fill_value=0)

# 2. Parquet olarak sakla: sütun tabanlı, sıkıştırılmış, tipleri korur
df.to_parquet("table.parquet")       # pyarrow gerekir
pd.read_parquet("table.parquet", columns=["gene", "count"])
~~~

### Polars: tembel, çok iş parçacıklı bir DataFrame kütüphanesi
~~~python
import polars as pl
out = (
    pl.scan_parquet("table.parquet")          # tembel: henüz hiçbir şey okunmadı
      .filter(pl.col("count") > 0)
      .group_by("gene")
      .agg(pl.col("count").sum().alias("total"))
      .collect()                              # optimize edilmiş plan burada çalışır
)
~~~

### DuckDB: dosyalar ve DataFrame'ler üzerinde doğrudan SQL
~~~python
import duckdb
duckdb.sql("""
    SELECT gene, sum(count) AS total
    FROM 'table.parquet'
    GROUP BY gene ORDER BY total DESC LIMIT 10
""").df()
~~~
Pratik kural: belleğe rahatça sığan tablolar (birkaç GB'a kadar) ve geniş kütüphane desteği için pandas; veri daha büyükse, tüm çekirdeklerden hız istiyorsan ya da sorgular doğal olarak SQL gibi okunuyorsa Polars veya DuckDB.

!> §float64§, 2^53'ün üzerindeki büyük tamsayı kimlikleri tam olarak tutamaz; ayrıca §int64§ bir sütundaki tek bir eksik değer eskiden sütunu ondalıklı sayıya çevirirdi. Tiplerin doğru kalması için null değer alabilen tipler (§"Int64"§, §"string"§, §"boolean"§) ya da §read_csv§'de §dtype_backend="pyarrow"§ kullan.

## Analizden önce doğrula
~~~python
import pandera.pandas as pa

schema = pa.DataFrameSchema({
    "sample":    pa.Column(str, unique=True),
    "condition": pa.Column(str, pa.Check.isin(["control", "treated"])),
    "reads":     pa.Column(int, pa.Check.ge(0)),
    "rin":       pa.Column(float, pa.Check.in_range(0, 10), nullable=True),
})
schema.validate(df)        # hatalı satırları listeleyen açık bir hata verir
~~~
Betiğin başındaki bir şema, "grafik tuhaf görünüyor" durumunu "41. satırın koşulu 'Treated'" bilgisine çevirir.

@ex
Bu kod hata vermiyor ama §df§ değişmiyor. Neden, ve nasıl düzeltirsin? §df[df.gene == "TP53"]["count"] = 0§
@hint
Art arda iki indeksleme adımı bir ara nesne oluşturur.
@sol
İlk §[...]§ yeni bir nesne döndürür; atama bu geçici nesneyi değiştirir. Copy-on-Write altında bu asla §df§'e yansımaz. Tek bir §loc§ çağrısı kullan:
~~~python
df.loc[df["gene"] == "TP53", "count"] = 0
~~~

@ex
Bu döngüyü vektörleştirilmiş kodla değiştir: her satır için §count > 0§ ise §score = log2(count + 1)§, değilse §0§.
@hint
§np.log2§ tüm sütunlar üzerinde çalışır; §np.where§ iki dizi arasından seçer.
@sol
~~~python
df["score"] = np.where(df["count"] > 0, np.log2(df["count"] + 1), 0.0)
~~~
(Burada zaten §log2(0 + 1) = 0§ olduğundan tek başına §np.log2(df["count"] + 1)§ eşdeğerdir.)

@ex
20 GB'lık gzip'li bir TSV'nin §sample, gene, count§ sütunları var. Hepsini yüklemeden örnek başına toplam sayımı bul. Bir DuckDB bir de Polars cevabı ver.
@hint
DuckDB gzip'li bir CSV'yi adıyla §read_csv§ üzerinden sorgulayabilir; Polars'ta §scan_csv§ var.
@sol
~~~python
duckdb.sql("""SELECT sample, sum(count) AS total
              FROM read_csv('big.tsv.gz', delim='\t', header=true)
              GROUP BY sample""").df()

(pl.scan_csv("big.tsv.gz", separator="\t")
   .group_by("sample").agg(pl.col("count").sum())
   .collect(engine="streaming"))
~~~
Gzip'li bir metin dosyası paralel okuma için bölünemez ve sütun bazında atlanarak okunamaz; bu yüzden onu bir kez Parquet'e çevir; sonraki her sorgu çok daha hızlı olur.

@ex
**Önce terminal.** §big.tsv.gz§'yi DuckDB komut satırı aracıyla (Python olmadan) Parquet'e çevir, sonra Parquet dosyasının sütun adlarını ve tiplerini ve satır sayısını yazdır.
@hint
CLI, §duckdb -c "..."§ ile tek bir ifade çalıştırır. §COPY (SELECT ...) TO 'file.parquet' (FORMAT parquet)§ Parquet yazar; §DESCRIBE§ şemayı gösterir.
@sol
~~~bash
duckdb -c "COPY (SELECT * FROM read_csv('big.tsv.gz', delim='\t', header=true))
           TO 'big.parquet' (FORMAT parquet)"
duckdb -c "DESCRIBE SELECT * FROM 'big.parquet'"
duckdb -c "SELECT count(*) FROM 'big.parquet'"
ls -lh big.tsv.gz big.parquet           # dosya boyutlarını karşılaştır
~~~
Algılanan tiplerin doğru olduğunu kontrol et (sayımlar tamsayı, kimlikler metin). Değilse §read_csv§'ye §types={'count': 'BIGINT'}§ ver.

@ex
**Önce terminal, daha zor.** §report.py§ dört dakika sürüyor. Terminalden, zamanı hangi fonksiyonların harcadığını ve çalışmanın en yüksek bellek ihtiyacını bul, sonra ilk değiştireceğin şeyi söyle.
@hint
§python -m cProfile -s cumtime script.py§ fonksiyonları toplam süreye göre sıralar. Linux'ta §/usr/bin/time -v§ "Maximum resident set size" (KB cinsinden en yüksek bellek) yazdırır; macOS'ta §/usr/bin/time -l§ kullan.
@sol
~~~bash
python -m cProfile -s cumtime report.py 2>&1 | head -n 25
/usr/bin/time -v python report.py 2>&1 | grep -E "Maximum resident|Elapsed"
~~~
Profilin üst kısmını oku: zamanın çoğu §apply§ ya da §iterrows§ altındaysa o adımı vektörleştir; §read_csv§ içindeyse daha az sütun oku (§usecols§), tipleri belirt ya da girdiyi bir kez Parquet'e çevir. En yüksek bellek makinenin RAM'ine yakınsa parça parça oku ya da ağır sorguyu DuckDB veya Polars'a taşı.

@project
Büyük, herkese açık bir tablo al (ör. birkaç GB'lık GTEx gen TPM dosyası ya da bir gnomAD özet TSV'si). Bir kez Parquet'e çevir; sonra aynı üç soruyu (medyana göre en yüksek genler, doku başına sayılar, filtrelenmiş bir alt küme) pandas, Polars ve DuckDB ile yanıtla. Her birini §time.perf_counter§ ile zamanla, belleği §/usr/bin/time -v§ (Linux) ile raporla ve onları karşılaştıran kısa bir tablo yaz. Temizlenmiş çıktı için bir pandera şeması ekle.

@res docs | pandas: Copy-on-Write | https://pandas.pydata.org/docs/user_guide/copy_on_write.html | Resmi açıklama, geçiş notları ve örnekler.
@res docs | Polars user guide | https://docs.pola.rs/user-guide/ | İfadeler, tembel API ve akış (streaming).
@res docs | pandera documentation | https://pandera.readthedocs.io/en/stable/ | DataFrame şemaları ve kontrolleri.
@res book | Effective Pandas (Matt Harrison) | https://github.com/mattharrison/effective_pandas_book | Kitabın yardımcı deposu; baştan sona metot zincirleme üslubu.
@res docs | What's new in pandas 3.0 | https://pandas.pydata.org/docs/whatsnew/v3.0.0.html | Sürüm notları: Copy-on-Write, string tipi ve diğer uyumsuz değişiklikler.
@res blog | Modern Polars (Kevin Heavey) | https://kevinheavey.github.io/modern-polars/ | pandas ve Polars kodunu yan yana karşılaştıran ücretsiz çevrimiçi kitap.
@res docs | DuckDB command-line client | https://duckdb.org/docs/stable/clients/cli/overview | Terminalden doğrudan dosyalar üzerinde SQL çalıştırmak.
@res video | DuckDB on YouTube | https://www.youtube.com/@duckdb | DuckDB ekibinden konuşmalar ve demolar.

@check Copy-on-Write'ın neyi değiştirdiğini ve zincirleme atamanın neden başarısız olduğunu açıklarım
@check Satır döngülerini ve §apply§'ı vektörleştirilmiş işlemlerle değiştiririm
@check Hızlandırmaya çalışmadan önce kodun profilini çıkarırım
@check Ara tabloları uygun veri tipleriyle Parquet olarak saklarım
@check pandas çok yavaş kaldığında aynı sorguyu Polars ya da DuckDB'de çalıştırırım
@check Girdi tablolarını bir şemayla doğrularım
@check Python yazmadan DuckDB CLI ile dosyaları dönüştürür ve incelerim
@check Bir betiğin çalışma süresini ve en yüksek bellek kullanımını terminalden ölçerim
`
}
});
