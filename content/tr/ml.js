S2S.tr({
id: "ml-basics",
title: "Makine öğrenmesinin temelleri",
blurb: "scikit-learn ile modelleri kendini kandırmadan eğit, değerlendir ve karşılaştır: dürüst bölmeler, pipeline'lar, doğru metrikler ve yüksek boyutlu biyolojik verinin özel tuzakları.",
tiers: {

beginner: String.raw`
@time 8–10 saat
@goal Bir problemi özellikler ve hedefle sınıflandırma ya da regresyon olarak tanımla
@goal Veriyi eğitim ve test kümelerine böl ve nedenini açıkla
@goal scikit-learn'ün fit / predict kalıbıyla bir model eğit ve değerlendir
@goal Basit bir temel modelle (baseline) karşılaştır
@goal Karışıklık matrisi (confusion matrix), doğruluk, kesinlik ve duyarlılığı oku

## Makine öğrenmesi (burada) nedir
**Denetimli öğrenme** örneklerden bir fonksiyon öğrenir: özellikler **X** (bir tablo, örnek başına bir satır) ve bilinen bir hedef **y**. y bir kategoriyse (tümör ve normal) bu **sınıflandırmadır**; bir sayıysa (yaş, ilaç yanıtı) **regresyondur**. Amaç eğitimde kullanılan veride değil, **yeni** veride iyi tahminlerdir.

## scikit-learn kalıbı
Her modelin arayüzü aynıdır: oluştur, eğitim verisinde §fit§, yeni veride §predict§.
~~~python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score, classification_report

df = pd.read_csv("penguins.csv").dropna()
X = df[["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]]
y = df["species"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, stratify=y, random_state=42)

baseline = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
model = LogisticRegression(max_iter=1000).fit(X_train, y_train)

print("baseline", accuracy_score(y_test, baseline.predict(X_test)))
print("model   ", accuracy_score(y_test, model.predict(X_test)))
print(classification_report(y_test, model.predict(X_test)))
~~~
§stratify=y§ sınıf oranlarını iki kümede de aynı tutar; §random_state§ bölmeyi tekrarlanabilir yapar.

## Neden ayrılmış bir test kümesi
Esnek bir model eğitim verisini ezberleyebilir (**aşırı öğrenme**, overfitting): gördüğü satırlarda neredeyse mükemmel, yenilerinde kötü. Test kümesi gelecekteki verinin yerini tutar; bu yüzden son değerlendirmeye kadar dokunulmadan kalmalıdır. Fazla basit bir model **eksik öğrenir** (underfitting): her yerde kötüdür.

## Sınıflandırma sonuçlarını okumak
¦ Metrik ¦ Yanıtladığı soru ¦ Formül
¦ doğruluk (accuracy) ¦ tüm tahminlerin ne kadarı doğru ¦ (TP + TN) / tümü
¦ kesinlik (precision) ¦ pozitif denen örneklerin kaçı gerçekten pozitif? ¦ TP / (TP + FP)
¦ duyarlılık (recall, sensitivity) ¦ gerçek pozitiflerin kaçını bulduk? ¦ TP / (TP + FN)
¦ özgüllük (specificity) ¦ gerçek negatiflerin kaçını doğru eledik? ¦ TN / (TN + FP)
¦ F1 ¦ kesinlik ve duyarlılığın dengesi ¦ 2PR / (P + R)
~~~python
from sklearn.metrics import ConfusionMatrixDisplay
ConfusionMatrixDisplay.from_estimator(model, X_test, y_test)
~~~
Karışıklık matrisinin satırları gerçek sınıflar, sütunları tahmin edilen sınıflardır; köşegen dışındaki hücreler hatalardır ve hangi hataların önemli olduğu kullanıma bağlıdır (taramada bir hastalığı kaçırmak yanlış alarmdan daha kötüdür).

!> Dengesiz veride doğruluk yanıltır: örneklerin %95'i sağlıklıysa, her zaman "sağlıklı" diyen bir model %95 doğrudur ve işe yaramaz. Her zaman bir §DummyClassifier§ ile karşılaştır ve sınıf başına duyarlılığa bak.

## Aynı kalıpla regresyon
~~~python
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
Xr, yr = df[["flipper_length_mm"]], df["body_mass_g"]
Xa, Xb, ya, yb = train_test_split(Xr, yr, test_size=0.25, random_state=0)
reg = LinearRegression().fit(Xa, ya)
mean_absolute_error(yb, reg.predict(Xb)), r2_score(yb, reg.predict(Xb))
~~~
MAE hedefin biriminde (gram) olduğu için açıklaması kolaydır; R², her zaman ortalamayı tahmin etmeye kıyasla açıklanan varyans payıdır.

@ex
Penguen özellikleri üzerinde bir §KNeighborsClassifier§ eğit ve test doğruluğunu lojistik regresyonla karşılaştır. Sonra özellikleri ölçekledikten sonra tekrar dene. Ne değişiyor, ve neden?
@hint
k-en yakın komşu uzaklık kullanır; vücut kütlesi (binlerce gram) gaga derinliğine (onlarca mm) baskın gelir. Yalnızca eğitim verisine fit edilmiş §StandardScaler§ kullan.
@sol
~~~python
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
knn = KNeighborsClassifier(n_neighbors=5).fit(X_train, y_train)
print(knn.score(X_test, y_test))
sc = StandardScaler().fit(X_train)
knn_s = KNeighborsClassifier(n_neighbors=5).fit(sc.transform(X_train), y_train)
print(knn_s.score(sc.transform(X_test), y_test))
~~~
Ölçekleme olmadan uzaklıklar neredeyse tamamen vücut kütlesinden gelir, bu yüzden doğruluk düşer; ölçeklemeden sonra her özellik katkı verir. Orta seviye, pipeline'ların bunu nasıl güvenle yaptığını gösterir.

@ex
Bir hastalık sınıflandırıcısında TP = 40, FN = 10, FP = 30, TN = 920. Doğruluk, kesinlik ve duyarlılığı hesapla. İyi mi?
@hint
Tablodaki formülleri kullan.
@sol
Doğruluk = 960 / 1000 = 0.96; kesinlik = 40 / 70 ≈ 0.57; duyarlılık = 40 / 50 = 0.80. Doğruluk yalnızca negatifler baskın olduğu için harika görünüyor; pozitif çağrıların %43'ü yanlış. Bunun kabul edilebilir olup olmadığı yanlış alarmın maliyetine bağlı.

@ex
Modeller ya da ayarlar arasında seçim yapmak için test kümesini neden asla kullanmamalısın?
@hint
Optimize ettiğin bir tahmine ne olur?
@sol
Test kümesinde en iyi skoru alan modeli seçersen test skoru eğitimin bir parçası olur ve iyimser biçimde yanlı hale gelir. Modelleri bir doğrulama kümesi ya da eğitim verisinde çapraz doğrulama ile seç ve test kümesini en sonda bir kez kullan.

@ex
**Önce terminal.** Penguen özellikleri üzerinde lojistik regresyon eğiten ve test doğruluğunu yazdıran §train.py§'yi yaz; bölme tohumu komut satırından verilsin (§--seed 42§). 1'den 10'a kadar tohumlar için bir kabuk döngüsünde çalıştır. Doğruluk tohumlar arasında ne kadar oynuyor?
@hint
§--seed§ (tip int) ile §argparse§; değeri §train_test_split(..., random_state=args.seed)§'e ver. bash'te: §for s in $(seq 1 10); do ...; done§.
@sol
~~~python
import argparse
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

p = argparse.ArgumentParser()
p.add_argument("--seed", type=int, default=42)
a = p.parse_args()

df = pd.read_csv("penguins.csv").dropna()
X = df[["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]]
y = df["species"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, stratify=y,
                                      random_state=a.seed)
model = LogisticRegression(max_iter=1000).fit(Xtr, ytr)
acc = model.score(Xte, yte)
print(f"{a.seed}\t{acc:.3f}")
~~~
~~~bash
for s in $(seq 1 10); do python train.py --seed "$s"; done | tee seeds.tsv
sort -k2,2n seeds.tsv | sed -n '1p;$p'       # en düşük ve en yüksek doğruluk
~~~
En iyi ve en kötü tohum arasındaki fark, küçük bir veri setinde tek bir bölmenin ne kadar gürültülü olduğunu gösterir. Bir sonraki seviyedeki çapraz doğrulama bu gürültünün ortalamasını alır.

@ex
**Önce terminal, daha zor.** §train.py§'yi, fit edilmiş modeli §joblib§ ile kaydedecek şekilde genişlet. Sonra §python predict.py model.joblib new_penguins.csv > predictions.csv§ şeklinde çalışan ve satır başına bir tahmin edilen tür yazan §predict.py§'yi yaz. Tahmin edilen sınıfları kabukta say.
@hint
§joblib.dump(model, path)§ ve §joblib.load(path)§. Eğitimdekiyle aynı özellik sütunlarını aynı sırayla seç. §cut -d, -f2 | sort | uniq -c§ bir CSV sütununu sayar.
@sol
~~~python
# train.py'nin sonuna
import joblib
joblib.dump(model, "model.joblib")
~~~
~~~python
# predict.py
import sys
import joblib
import pandas as pd

FEATURES = ["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]
model = joblib.load(sys.argv[1])
new = pd.read_csv(sys.argv[2]).dropna(subset=FEATURES)
new["predicted"] = model.predict(new[FEATURES])
new[["predicted"]].rename_axis("row").to_csv(sys.stdout)
~~~
~~~bash
python predict.py model.joblib new_penguins.csv > predictions.csv
tail -n +2 predictions.csv | cut -d, -f2 | sort | uniq -c
~~~
Bir joblib dosyası yüklenirken kod çalıştırır (pickle kullanır); bu yüzden yalnızca kendi oluşturduğun ya da güvendiğin dosyaları yükle ve onları kaydeden scikit-learn sürümüyle yükle.

@project
UCI Breast Cancer Wisconsin (Diagnostic) verisini (§sklearn.datasets.load_breast_cancer§) kullanarak iyi huylu/kötü huylu sınıflandırıcı kur. Tabakalı (stratified) bir eğitim/test bölmesi yap, dummy temel modeli, lojistik regresyonu ve bir karar ağacını karşılaştır, karışıklık matrislerini göster ve burada hangi hata tipinin (yanlış negatif ya da yanlış pozitif) daha önemli olduğunu ve hangi modeli seçeceğini yaz.

@res docs | scikit-learn: Getting started | https://scikit-learn.org/stable/getting_started.html | Birkaç sayfada fit / predict kalıbı, pipeline'lar ve değerlendirme.
@res book | An Introduction to Statistical Learning with Python (ISLP) | https://www.statlearning.com/ | Ücretsiz; 2–4. bölümler bu seviyeyi Python laboratuvarlarıyla kapsar.
@res book | Python Data Science Handbook, ch. 5 | https://jakevdp.github.io/PythonDataScienceHandbook/05.00-machine-learning.html | Ücretsiz; scikit-learn'e açık bir giriş.
@res course | Machine learning in Python with scikit-learn (Inria MOOC) | https://inria.github.io/scikit-learn-mooc/ | scikit-learn geliştiricilerinden ücretsiz kurs.
@res video | StatQuest: Machine learning playlist | https://www.youtube.com/playlist?list=PLblh5JKOoLUICTaGLRoHQDuF_7q2GfuJF | Her kavramın kısa, görsel açıklaması.
@res practice | Kaggle Learn: Intro to Machine Learning | https://www.kaggle.com/learn/intro-to-machine-learning | Tarayıcıda uygulamalı alıştırmalar: ilk modeller, doğrulama, eksik ve aşırı öğrenme.
@res course | Google Machine Learning Crash Course | https://developers.google.com/machine-learning/crash-course | Videolar, etkileşimli görselleştirmeler ve alıştırmalarla ücretsiz kurs.
@res docs | scikit-learn: Model persistence | https://scikit-learn.org/stable/model_persistence.html | Modelleri güvenlik uyarıları dahil güvenle kaydetmek ve yüklemek.

@check Bir görev için özellikleri, hedefi ve problem tipini belirtirim
@check Tabakalı, tekrarlanabilir eğitim/test bölmeleri yaparım
@check Bir modeli her zaman dummy temel modelle karşılaştırırım
@check Karışıklık matrisinden kesinlik ve duyarlılık hesaplarım
@check Aşırı öğrenmeyi ve test kümesine neden dokunulmadığını açıklarım
@check Bir regresyon modelini MAE ve R² ile değerlendiririm
@check Tohum argümanlı bir eğitim betiği çalıştırır ve sonuçları kabukta karşılaştırırım
@check Bir modeli kaydeder ve terminalden yeni veride tahmin yaparım
`,

intermediate: String.raw`
@time 10–12 saat
@goal Performansı çapraz doğrulama (cross-validation) ile tahmin et
@goal Ön işleme sızıntısını önleyen pipeline'lar kur
@goal Karışık sayısal ve kategorik özellikleri ColumnTransformer ile ele al
@goal Hiperparametreleri ızgara ya da rastgele aramayla ayarla
@goal Ağaç topluluklarını kullan ve özellik önemini dikkatle oku

## Çapraz doğrulama
Tek bir eğitim/test bölmesi, özellikle birkaç yüz örnekte gürültülüdür. **k-katlı çapraz doğrulama** k model eğitir, her biri farklı bir katta test edilir ve ortalamayla yayılımı raporlar.
~~~python
from sklearn.model_selection import cross_val_score, StratifiedKFold
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=0)
scores = cross_val_score(model, X_train, y_train, cv=cv, scoring="balanced_accuracy")
print(scores.mean(), scores.std())
~~~

## Pipeline'lar: ön işleme modelin içinde
Ölçekleme, eksik değer doldurma ya da özellik seçimi **yalnızca eğitim katlarından öğrenilmelidir**. Bir §Pipeline§, çapraz doğrulamanın her adımı her eğitim katında yeniden fit etmesini garanti eder.
~~~python
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
pipe = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                     LogisticRegression(max_iter=1000))
cross_val_score(pipe, X_train, y_train, cv=cv)
~~~
!> **Veri sızıntısı** (data leakage): bölmeden önce tüm veri üzerinde ölçeklemek, doldurmak ya da (en kötüsü) özellik seçmek, test satırlarından eğitime bilgi sızdırır. Tüm örneklerde t-testiyle en iyi 50 geni seçip sonra çapraz doğrulama yapmak, saf gürültüde yüksek doğruluk üretebilir. Veriye bağlı her adımı pipeline'ın içine koy.

## Karışık sütun tipleri
~~~python
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
num = ["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]
cat = ["island", "sex"]
pre = ColumnTransformer([
    ("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), num),
    ("cat", make_pipeline(SimpleImputer(strategy="most_frequent"),
                          OneHotEncoder(handle_unknown="ignore")), cat),
])
clf = make_pipeline(pre, LogisticRegression(max_iter=1000))
~~~

## Hiperparametre ayarlama
Hiperparametreler (ağaç derinliği, düzenlileştirme gücü C) öğrenilmez, sen belirlersin. Bunları eğitim kümesinde çapraz doğrulamayla ara:
~~~python
from sklearn.model_selection import GridSearchCV
from sklearn.ensemble import RandomForestClassifier
rf = make_pipeline(pre, RandomForestClassifier(random_state=0))
grid = GridSearchCV(rf, {"randomforestclassifier__n_estimators": [200, 500],
                         "randomforestclassifier__max_depth": [None, 5, 10],
                         "randomforestclassifier__min_samples_leaf": [1, 5]},
                    cv=cv, scoring="balanced_accuracy", n_jobs=-1)
grid.fit(X_train, y_train)
grid.best_params_, grid.best_score_
grid.score(X_test, y_test)          # en sonda, bir kez
~~~
Parametre adları §adımadı__parametre§ biçimindedir; §make_pipeline§ adımları sınıf adının küçük harfli haliyle adlandırır.

## Model aileleri bir bakışta
¦ Model ¦ Güçlü yanları ¦ Dikkat
¦ lojistik / doğrusal regresyon (L1/L2 cezalı) ¦ hızlı, yorumlanabilir katsayılar, güçlü temel model ¦ ölçekleme gerekir; doğrusal sınırlar
¦ k-en yakın komşu ¦ basit, eğitim yok ¦ ölçekleme gerekir; yüksek boyutta yavaş ve zayıf
¦ rastgele orman ¦ az ayar, doğrusal olmayan, karışık özellikleri işler ¦ büyük modeller; safsızlık (impurity) önemleri yanlı
¦ gradyan artırma (§HistGradientBoostingClassifier§, XGBoost, LightGBM) ¦ tablo verisinde genellikle en doğru ¦ daha çok ayar; küçük veride aşırı öğrenir
¦ SVM ¦ çekirdeklerle yüksek boyutta iyi ¦ ölçekleme, büyük n'de yavaş

## Özellik önemi, dikkatle
~~~python
from sklearn.inspection import permutation_importance
r = permutation_importance(grid.best_estimator_, X_test, y_test,
                           n_repeats=20, random_state=0, scoring="balanced_accuracy")
~~~
Permütasyon önemi, bir özellik karıştırıldığında skorun ne kadar düştüğünü ölçer. İlişkili özellikler önemi paylaşır (birini karıştırınca model diğerine yaslanır) ve önem biyolojiyi ya da nedenselliği değil modeli betimler.

@ex
Sızıntıyı iş başında göster: rastgele etiketlerle 100 örnek × 5 000 rastgele özellik üret, tüm veride etiketle en çok ilişkili 20 özelliği seç, sonra lojistik regresyonu çapraz doğrula. Seçimi bir pipeline içinde yaparak tekrarla.
@hint
§SelectKBest(f_classif, k=20)§; etiketler §rng.integers(0, 2, 100)§'den.
@sol
~~~python
import numpy as np
from sklearn.feature_selection import SelectKBest, f_classif
rng = np.random.default_rng(0)
Xn, yn = rng.normal(size=(100, 5000)), rng.integers(0, 2, 100)

Xsel = SelectKBest(f_classif, k=20).fit_transform(Xn, yn)          # YANLIŞ: tüm etiketleri kullanır
print(cross_val_score(LogisticRegression(max_iter=1000), Xsel, yn, cv=5).mean())   # 0.5'in çok üstünde

ok = make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression(max_iter=1000))
print(cross_val_score(ok, Xn, yn, cv=5).mean())                   # olması gerektiği gibi yaklaşık 0.5
~~~

@ex
Penguen pipeline'ın §island§ ve §sex§ kullanıyor. Bunları bir §ColumnTransformer§ ile ekle ve 5 katlı dengeli doğruluğu (balanced accuracy) onlarla ve onlarsız karşılaştır.
@hint
İki pipeline, aynı §cv§ nesnesi.
@sol
~~~python
num_only = make_pipeline(
    ColumnTransformer([("num", make_pipeline(SimpleImputer(), StandardScaler()), num)]),
    LogisticRegression(max_iter=1000))
for name, p in [("numeric", num_only), ("all", clf)]:
    s = cross_val_score(p, df[num + cat], df["species"], cv=cv, scoring="balanced_accuracy")
    print(name, s.mean().round(3), s.std().round(3))
~~~

@ex
Izgara araması en iyi CV skorunu 0.93, test skorunu 0.81 raporluyor. İki makul açıklama ver.
@hint
Şansı ve kümeler arasındaki farkları düşün.
@sol
(1) İyimser seçim: çok sayıda ayar ve küçük veriyle en iyi CV skoru kısmen şanstır. (2) Test kümesi eğitimden farklıdır (farklı parti, merkez ya da zaman), yani dağılım kayması. Katlar arası varyansı ve bölmenin modelin kullanılacağı durumu yansıtıp yansıtmadığını kontrol et.

@ex
**Önce terminal.** §tune.py§'nin rastgele orman ızgara aramasını çalıştırmasını ve her parametre kombinasyonu için bir TSV satırını (parametreler, ortalama CV skoru, SD) §cv_results.tsv§'ye yazmasını sağla. Sonra kabuktan en iyi beş kombinasyonu ve en iyi ile beşinci en iyinin arasındaki farkı göster.
@hint
§grid.cv_results_§ bir sözlüktür; §pd.DataFrame(grid.cv_results_)§ içinde §params§, §mean_test_score§ ve §std_test_score§ sütunları var. Kabukta §sort -t$'\t' -k2,2gr§ ile sırala.
@sol
~~~python
res = pd.DataFrame(grid.cv_results_)[["params", "mean_test_score", "std_test_score"]]
res.to_csv("cv_results.tsv", sep="\t", index=False, header=False, float_format="%.4f")
~~~
~~~bash
python tune.py
sort -t$'\t' -k2,2gr cv_results.tsv | head -n 5 | column -t -s$'\t'
~~~
İlk beş skor birbirinden standart sapmalarından daha az farklıysa "en iyi" ayar açıkça daha iyi değildir; aralarından en basit ya da en hızlısını tercih et.

@ex
**Önce terminal, daha zor.** Izgara araması on dakika sürüyor. Makinenin kaç CPU çekirdeği olduğunu öğren, sonra aramayı §n_jobs=1§ ve §n_jobs=-1§ ile terminalden zamanla ve gördüğün hızlanmayı açıkla.
@hint
§nproc§ (Linux) ya da §sysctl -n hw.ncpu§ (macOS) çekirdek sayısını yazdırır. §tune.py§'ye bir §--jobs§ argümanı ekle. Bir komutu ölçmek için başına §time§ koy.
@sol
~~~bash
nproc                                   # ör. 8
time python tune.py --jobs 1
time python tune.py --jobs -1           # -1 "tüm çekirdekler" demek
~~~
§real§ (duvar saati) sürelerini karşılaştır. Hızlanma çekirdek sayısından azdır, çünkü işin bir kısmı seridir, her işçinin belleğe ve kendisine kopyalanan veriye ihtiyacı vardır ve bilgisayar hyper-thread'leri de çekirdek sayıyor olabilir. Paylaşılan bir sunucuda ya da kümede asla §-1§ kullanma: belirli sayıda çekirdek iste ve tam olarak o sayıyı ver.

@project
Herkese açık bir TCGA alt kümesiyle gen ifadesinden tümör tipini tahmin et (ör. UCI deposundaki "gene expression cancer RNA-Seq" veri seti: 801 örnek × 20 531 gen, beş tümör tipi). Varyans filtreleme, ölçekleme, §SelectKBest§ ve lojistik regresyon içeren bir pipeline kur; k ve C'yi tabakalı 5 katlı CV'de §GridSearchCV§ ile ayarla; test dengeli doğruluğunu ve karışıklık matrisini raporla; son bir fit'ten en önemli genleri listele ve ikisini literatürde kontrol et.

@res docs | scikit-learn: Cross-validation | https://scikit-learn.org/stable/modules/cross_validation.html | Her bölme yöntemi ve neden var olduğu.
@res docs | scikit-learn: Common pitfalls and recommended practices | https://scikit-learn.org/stable/common_pitfalls.html | Sızıntı ve tutarsız ön işleme, örneklerle.
@res docs | scikit-learn: Pipelines and composite estimators | https://scikit-learn.org/stable/modules/compose.html | Pipeline ve ColumnTransformer başvurusu.
@res book | ISLP chapters 5, 6 and 8 | https://www.statlearning.com/ | Yeniden örnekleme, düzenlileştirme ve ağaç yöntemleri.
@res docs | scikit-learn: Permutation feature importance | https://scikit-learn.org/stable/modules/permutation_importance.html | İlişkili özellikler uyarısı dahil.
@res practice | Kaggle Learn: Intermediate Machine Learning | https://www.kaggle.com/learn/intermediate-machine-learning | Eksik değerler, kategorik değişkenler, pipeline'lar, çapraz doğrulama ve sızıntı, alıştırmalarla.
@res video | Applied Machine Learning (Andreas Müller, Columbia) | https://www.cs.columbia.edu/~amueller/comsw4995s20/ | Bir scikit-learn çekirdek geliştiricisinden ders videoları ve slaytlarıyla tam kurs.
@res paper | Model evaluation, model selection, and algorithm selection in machine learning (Raschka 2018) | https://arxiv.org/abs/1811.12808 | Ayırma, CV ve iç içe CV üzerine ücretsiz, kapsamlı derleme.

@check Performansı tabakalı k-katlı çapraz doğrulamayla tahmin ederim
@check Tüm ön işleme ve özellik seçimi bir pipeline içinde yer alır
@check Sızıntıyı rastgele veriyle gösterebilirim
@check Kategorik özellikleri bir ColumnTransformer ile kodlarım
@check Hiperparametreleri CV ile ayarlar ve test kümesine bir kez dokunurum
@check Permütasyon önemini ve sınırlarını yorumlarım
@check CV sonuçlarını bir dosyaya kaydeder ve kabukta sıralarım
@check İşleri zamanlar ve paralel işçi sayısını bilinçli seçerim
`,

advanced: String.raw`
@time 10–14 saat
@goal Dürüst tahminler için iç içe (nested) ve gruplu çapraz doğrulama kullan
@goal Sınıf dengesizliğini metrikler, ağırlıklar ve eşiklerle ele al
@goal Tahmin edilen olasılıkları kalibre et ve karar eşiklerini seç
@goal Biyolojik ve gerçek dünya verisinde parti, hasta ve zaman sızıntısından kaçın
@goal Deneyleri takip et ve bir modeli tekrarlanabilir biçimde paketle

## İç içe çapraz doğrulama
Hiperparametreleri CV ile ayarlayıp aynı CV skorunu raporlarsan tahmin iyimser olur. **İç içe CV** iç döngüde ayarlar, dış döngüde değerlendirir:
~~~python
from sklearn.model_selection import cross_val_score, GridSearchCV, StratifiedKFold
inner = StratifiedKFold(5, shuffle=True, random_state=1)
outer = StratifiedKFold(5, shuffle=True, random_state=2)
tuned = GridSearchCV(pipe, {"logisticregression__C": [0.01, 0.1, 1, 10]}, cv=inner)
nested = cross_val_score(tuned, X, y, cv=outer, scoring="roc_auc")
~~~
İç içe CV, ayrı bir test kümesine yer olmayan küçük omik veri setlerinde özellikle önemlidir.

## Gruplu ve zamana duyarlı bölmeler
Satırlar çoğu zaman bağımsız değildir: hasta başına birkaç örnek, donör başına hücreler, hastane başına ölçümler ya da zamana göre sıralı veri.
¦ Yapı ¦ Bölücü
¦ hasta / donör başına birkaç örnek ¦ §GroupKFold§, §StratifiedGroupKFold§ (§groups=patient_id§)
¦ birkaç merkezden veri, yeni merkezlere genellenmeli ¦ merkeze göre §LeaveOneGroupOut§
¦ zaman serisi ya da zamanla kayan veri ¦ §TimeSeriesSplit§ (geçmişte eğit, gelecekte test et)
!> Bir hastanın örnekleri hem eğitim hem test katlarında görünürse model hastalığı değil hastayı tanıyabilir ve performans yeni hastalarda çöker. Aynısı partilerde de olur: tüm vakalar A partisinde, tüm kontroller B partisinde dizilendiyse model partiyi öğrenebilir. Gruba göre böl ve koşulların partilere yayıldığını kontrol et.

## Omikte boyutluluğun laneti
p = 20 000 gen ve n = 100 örnekle, neredeyse her etiketleme özelliklerin bir doğrusal birleşimiyle kusursuzca ayrılabilir. Savunmalar:
- güçlü düzenlileştirme (§LogisticRegression(penalty="l1", solver="liblinear")§, elastic net),
- özellik seçimi yalnızca CV içinde,
- önce basit modeller; performansın şansın üstünde olduğunu göstermek için temel modelle ve **karıştırılmış etiketlerle** (§permutation_test_score§) karşılaştır,
- yalnızca ortalamayı değil katlar arası varyansı da raporla,
- mümkün olduğunda bağımsız bir kohortta doğrula.

## Dengesiz sınıflar
~~~python
from sklearn.metrics import average_precision_score, roc_auc_score
clf = LogisticRegression(class_weight="balanced", max_iter=1000)
proba = clf.fit(X_train, y_train).predict_proba(X_test)[:, 1]
roc_auc_score(y_test, proba), average_precision_score(y_test, proba)
~~~
- Pozitifler nadirken **ROC AUC** yüksek görünebilir; **kesinlik–duyarlılık AUC'si** (average precision) nadir sınıf için ödünleşimi daha dürüst gösterir. Temel değeri 0.5 değil, pozitif sınıf oranıdır.
- §class_weight="balanced"§ çoğu zaman yeterlidir; yeniden örnekleme (imbalanced-learn ile SMOTE) pipeline'ın içinde olmalı ve yalnızca eğitim katlarına uygulanmalıdır.

## Kalibrasyon ve eşikler
Bir modelin §predict§'i 0.5 eşiği kullanır; bu nadiren doğru çalışma noktasıdır. Eşiği maliyetlerden ya da gereken duyarlılıktan, doğrulama verisinde seç:
~~~python
from sklearn.calibration import CalibratedClassifierCV, CalibrationDisplay
from sklearn.model_selection import TunedThresholdClassifierCV
cal = CalibratedClassifierCV(pipe, method="isotonic", cv=5).fit(X_train, y_train)
CalibrationDisplay.from_estimator(cal, X_test, y_test, n_bins=10)

tuned = TunedThresholdClassifierCV(pipe, scoring="balanced_accuracy").fit(X_train, y_train)
tuned.best_threshold_
~~~
Kalibre olasılıklar, "0.8"in gerçekten yaklaşık %80 oranında doğru olduğu anlamına gelir; olasılıklar kararları besliyorsa bu önemlidir. (§TunedThresholdClassifierCV§ scikit-learn 1.5 ya da daha yenisini gerektirir.)

## Tekrarlanabilir modeller
- Tohumları sabitle, kütüphane sürümlerini (§pip freeze > requirements.txt§) ve veri sürümünü kaydet.
- Fit edilmiş pipeline'ın tamamını kaydet: §joblib.dump(model, "model.joblib")§ (yalnızca güvendiğin dosyaları yükle: pickle kullanır).
- Çalışmaları (parametreler, metrikler, grafikler) MLflow ya da basit bir CSV loguyla takip et.
- Kısa bir **model kartı** yaz: amaçlanan kullanım, veri, alt gruplara göre metrikler, sınırlamalar.

@ex
60 hastadan (hasta başına 5) 300 RNA-seq örneğin var ve yanıtı tahmin etmek istiyorsun. CV düzenini yaz.
@hint
Aynı anda yanıta göre tabakala ve hastaya göre grupla.
@sol
~~~python
from sklearn.model_selection import StratifiedGroupKFold, cross_val_score
cv = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=0)
scores = cross_val_score(pipe, X, y, groups=patient_id, cv=cv, scoring="roc_auc")
~~~
Her hastanın örnekleri tam olarak bir kattadır; böylece model her zaman görmediği hastalarda test edilir.

@ex
Yaygınlığı %2 olan bir hastalık için bir sınıflandırıcının ROC AUC'si 0.90, average precision'ı 0.15. İki sayıyı bir klinisyene açıkla.
@hint
%2 yaygınlıkta temel average precision nedir?
@sol
ROC AUC 0.90: hastalığı olan rastgele bir hasta, rastgele sağlıklı bir hastadan zamanın %90'ında daha yüksek skor alır. 0.02'lik temel değere karşı 0.15 average precision: model pozitifleri sıralamada şanstan yaklaşık yedi kat iyidir, ama pratikte işaretlenen hastaların çoğu yine de sağlıklı olacaktır; bu yüzden tanıdan çok ön elemeye (triyaj) uygundur.

@ex
80 örnek × 10 000 gende 0.85 doğruluğunun şanstan iyi olduğunu kanıtla.
@hint
Aynı pipeline'ı karıştırılmış etiketlerle birçok kez yeniden fit et.
@sol
~~~python
from sklearn.model_selection import permutation_test_score
score, perm_scores, p = permutation_test_score(
    pipe, X, y, cv=StratifiedKFold(5, shuffle=True, random_state=0),
    n_permutations=200, scoring="balanced_accuracy", random_state=0)
print(score, perm_scores.mean(), p)
~~~
Gerçek skor permütasyon dağılımının çok üstündeyse (küçük p), pipeline'ın kendisinde sızıntı olmaması koşuluyla performansın şans olması olası değildir.

@ex
**Önce terminal.** Eğitim betiğin çalışmaları MLflow'a kaydediyor. C = 0.01, 0.1, 1 ve 10 için tek bir kabuk döngüsünde çalıştır, sonra MLflow arayüzünü aç. Betik uzak bir sunucuda çalışıyor: arayüzü kendi tarayıcında nasıl göreceğini göster.
@hint
§mlflow ui§ web arayüzünü varsayılan olarak 5000 portunda başlatır. Bir SSH tüneli (§ssh -L yerel_port:localhost:uzak_port host§) sunucudaki bir portu dizüstü bilgisayarına yönlendirir.
@sol
~~~bash
for c in 0.01 0.1 1 10; do
  python train.py --C "$c"
done
mlflow ui --port 5000          # sunucuda, çalışmaya devam etsin diye tmux içinde
~~~
Dizüstü bilgisayarında:
~~~bash
ssh -N -L 5000:localhost:5000 user@server
# sonra tarayıcında http://localhost:5000 adresini aç
~~~
§-N§ "uzak komut yok, yalnızca port yönlendir" demektir. Arayüz özel kalır: internete hiçbir şey açılmaz.

@ex
**Önce terminal, daha zor.** Eğitimin tekrarlanabilir olduğunu terminalden kanıtla: iki kez çalıştır, metriklerin aynı olduğunu göster ve birinin çalışmayı aynen tekrarlamak için ihtiyaç duyacağı her şeyi kaydet.
@hint
Betik metrikleri bir dosyaya yazsın; §diff§ ya da §sha256sum§ ile karşılaştır. Kod sürümünü §git rev-parse HEAD§, paketleri §pip freeze§ ile kaydet.
@sol
~~~bash
python train.py --seed 0 --out run1
python train.py --seed 0 --out run2
diff run1/metrics.json run2/metrics.json && echo "identical"
sha256sum run1/metrics.json run2/metrics.json

mkdir -p run1/env
git rev-parse HEAD      > run1/env/commit.txt
git status --porcelain  > run1/env/uncommitted.txt   # boş olmalı
pip freeze              > run1/env/requirements.txt
python --version        > run1/env/python.txt 2>&1
sha256sum data/train.csv > run1/env/data.sha256
~~~
İki metrik dosyası farklıysa eksik bir §random_state§'e (model, bölücü, permütasyon önemi) ya da kayan nokta toplamlarının sırasını değiştiren iş parçacıklarına bak. Boş olmayan bir §uncommitted.txt§, commit'in tek başına çalıştırdığın kodu tarif etmediği anlamına gelir.

@project
Herkese açık, çok kohortlu bir veri setinde tekrarlanabilir bir sınıflandırıcı kur (ör. ER durumlu iki GEO meme kanseri kohortu ya da curatedOvarianData / TCGA artı bağımsız bir kohort). İlk kohortta iç içe, gruplu CV kullan, katlar arası varyans ve bir permütasyon testiyle ROC AUC ve average precision raporla, olasılıkları kalibre et, bir eşik seç, sonra ikinci kohortta bir kez değerlendir. Çalışmaları MLflow ile kaydet, pipeline'ı sakla ve kohortlar arasında performansa ne olduğunu da içeren tek sayfalık bir model kartı yaz.

@res docs | scikit-learn: Nested versus non-nested cross-validation | https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html | İç içe olmayan CV'nin ne kadar abarttığını gösterir.
@res docs | scikit-learn: Probability calibration | https://scikit-learn.org/stable/modules/calibration.html | Kalibrasyon eğrileri ve yöntemleri.
@res docs | scikit-learn: Tuning the decision threshold | https://scikit-learn.org/stable/modules/classification_threshold.html | TunedThresholdClassifierCV ve maliyete duyarlı eşikler.
@res article | Ten quick tips for machine learning in computational biology (Chicco 2017) | https://doi.org/10.1186/s13040-017-0155-3 | Biyolojik veri setleri için pratik tuzaklar.
@res article | Leakage and the reproducibility crisis in ML-based science (Kapoor & Narayanan 2023) | https://reproducible.cs.princeton.edu/ | Vaka çalışmalarıyla bir sızıntı sınıflandırması.
@res docs | MLflow tracking quickstart | https://mlflow.org/docs/latest/ml/tracking/quickstart/ | Parametreleri, metrikleri ve modelleri kaydetmek.
@res book | Interpretable Machine Learning (Christoph Molnar) | https://christophm.github.io/interpretable-ml-book/ | Özellik önemi, SHAP ve sınırları üzerine ücretsiz çevrimiçi kitap.
@res docs | imbalanced-learn | https://imbalanced-learn.org/stable/ | scikit-learn pipeline'larına takılan yeniden örnekleme yöntemleri.

@check Aynı veride hem ayarlayıp hem değerlendiriyorsam iç içe CV kullanırım
@check Satırlar bağımsız değilse hastaya, merkeze ya da zamana göre bölerim
@check Yüksek boyutlu veride karıştırılmış etiketlerle karşılaştırırım
@check Nadir sınıflar için kesinlik–duyarlılık metriklerini raporlarım
@check Olasılıkları kalibre eder ve eşikleri bilinçli seçerim
@check Pipeline'ın tamamını sürümleri ve bir model kartıyla kaydederim
@check Deney taramalarını kabuktan çalıştırır ve uzak panoları bir SSH tüneliyle görüntülerim
@check Bir eğitim çalışmasının tekrarlanabilir olduğunu terminalden doğrularım
`
}
});
