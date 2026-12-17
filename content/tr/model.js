S2S.tr({
id: "model",
title: "Veri modelleme ve veri ambarları",
blurb: "Sorgulaması kolay, yanlış kullanması zor tablolar tasarla: normalize kaynaklar, analiz için yıldız şemalar ve dbt ile test edilen dönüşümler.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal Birincil anahtarları, yabancı anahtarları ve bir tablonun tanecikliğini (grain) açıklamak
@goal Dağınık bir tabloyu ilişkili tablolara normalize etmek
@goal Fact ile dimension'ı ayırt etmek ve bir yıldız şema çizmek
@goal DuckDB'yi ücretsiz yerel bir veri ambarı olarak kullanmak
@goal OLTP ile OLAP veritabanlarının farkını açıklamak

## Anahtarlar ve taneciklik
Her tablo tek bir soruyu yanıtlamalı: **bir satır neyi temsil ediyor?** Bu, tablonun **tanecikliğidir** (grain): "örnek başına bir satır", "örnek başına gen başına bir satır". Herhangi bir şey tasarlamadan önce bunu yaz.
- **Birincil anahtar** (primary key) bir satırı benzersiz olarak tanımlar (§sample_id§). Asla boş değildir ve asla tekrarlanmaz.
- **Yabancı anahtar** (foreign key) başka bir tablodaki birincil anahtarı gösterir (§samples.patient_id§ → §patients.patient_id§).
- **Bileşik anahtar** (composite key) birden çok sütunu birlikte kullanır (§sample_id, gene_id§).

## Normalizasyon: bir bilgi tek bir yerde
Tipik bir laboratuvar tablosu bilgiyi tekrarlar:
¦ sample_id ¦ patient_id ¦ patient_sex ¦ patient_age ¦ tissue ¦ rin
¦ S001 ¦ P01 ¦ F ¦ 54 ¦ liver ¦ 8.1
¦ S002 ¦ P01 ¦ F ¦ 54 ¦ blood ¦ 7.4
¦ S003 ¦ P02 ¦ M ¦ 61 ¦ liver ¦ 6.9

P01'in cinsiyeti ve yaşı iki kez saklanıyor; biri bir kopyayı düzeltirse veri kendisiyle çelişir. **Normalize etmek**, her bilgi bir kez yaşasın diye tabloyu böler:
~~~sql
CREATE TABLE patients (
    patient_id VARCHAR PRIMARY KEY,
    sex        VARCHAR CHECK (sex IN ('F', 'M', 'unknown')),
    age        INTEGER
);
CREATE TABLE samples (
    sample_id  VARCHAR PRIMARY KEY,
    patient_id VARCHAR NOT NULL REFERENCES patients(patient_id),
    tissue     VARCHAR NOT NULL,
    rin        DOUBLE
);
~~~
Pratik kurallar (ilk üç normal form, gayriresmi olarak): her hücre tek bir değer tutar ("liver;blood" yok), her sütun anahtarın tamamına bağlıdır ve hiçbir şey anahtar olmayan bir sütuna bağlı değildir (yaş örneğe değil hastaya bağlıdır).

## OLTP ve OLAP
¦ ¦ OLTP (operasyonel) ¦ OLAP (analitik)
¦ Örnekler ¦ PostgreSQL, MySQL, bir LIMS arka ucu ¦ BigQuery, Snowflake, Redshift, DuckDB
¦ İş yükü ¦ çok sayıda küçük okuma ve yazma ¦ az sayıda büyük tarama ve toplama
¦ Depolama ¦ satır odaklı ¦ sütun odaklı
¦ Şema tarzı ¦ yüksek derecede normalize ¦ yıldız şemalar, geniş tablolar
Uygulamalar OLTP veritabanlarına yazar; ağır sorgular uygulamayı yavaşlatmasın diye veri analiz için bir OLAP ambarına kopyalanır.

## Fact'ler ve dimension'lar
Analitikte, **bağlamla** (dimension'lar) tanımlanan **olaylar ya da ölçümler** (fact'ler) etrafında modelleriz.
- Bir **fact tablosu** ölçümleri sabit bir taneciklikte tutar: §fact_expression§ = örnek başına gen başına bir satır, §tpm§ ve §counts§ ile.
- **Dimension tabloları** kim/ne/nerede/ne zaman sorularını tanımlar: §dim_sample§, §dim_gene§, §dim_date§.
- Fact tablosu her dimension'a giden yabancı anahtarları tutar. Çizildiğinde bir yıldıza benzer, adı da buradan gelir: **yıldız şema** (star schema).
~~~text
            dim_gene
               |
dim_sample -- fact_expression -- dim_date
               |
            dim_batch
~~~

## DuckDB: tek dosyada bir ambar
DuckDB, Python içinde ya da kendi CLI'ında sunucusuz çalışan analitik bir veritabanıdır. CSV ve Parquet'i doğrudan okur.
~~~bash
pip install duckdb
~~~
~~~python
import duckdb
con = duckdb.connect("lab.duckdb")          # bir dosya; bellek içi için boş bırak
con.sql("CREATE TABLE samples AS SELECT * FROM read_csv('samples.csv')")
con.sql("SELECT tissue, count(*) AS n, avg(rin) FROM samples GROUP BY tissue").show()
~~~
!> Hiç kontrol etmediğin bir birincil anahtar yalnızca bir umuttur. Kısıtları veritabanında tanımla ya da test et (§SELECT key, count(*) ... HAVING count(*) > 1§ hiçbir şey döndürmemeli).

@ex
Her tablonun tanecikliğini belirt: (a) satır satır yüklenmiş bir VCF, (b) uzun formatta featureCounts çıktısı tablosu, (c) bir örnek tablosu (sample sheet).
@hint
"Ne başına bir satır?" diye sor. Bir satırı benzersiz yapmak için gereken her sütunu dahil et.
@sol
(a) varyant konumu başına bir satır (§chrom, pos, ref, alt§) ya da genotipler açılmışsa konum başına örnek başına bir satır. (b) örnek başına gen başına bir satır. (c) örnek başına bir satır (örnekler birkaç kez sekanslandıysa örneğin sekanslama run'ı başına: varsaymadan önce kontrol et).

@ex
Bu tabloyu normalize et: §order_id, order_date, customer_name, customer_email, product, product_price, quantity§.
@hint
Varlıkları bul: müşteriler, ürünler, siparişler ve bir siparişin içindeki satırlar.
@sol
§customers(customer_id PK, name, email)§, §products(product_id PK, name, price)§, §orders(order_id PK, customer_id FK, order_date)§, §order_lines(order_id FK, product_id FK, quantity, unit_price)§; anahtar §(order_id, product_id)§. §unit_price§'ı satırda tut: fiyatlar değişir ve ödenen fiyat siparişin bir bilgisidir.

@ex
DuckDB'de iki CSV yükle ve §patient_id§ değeri §patients§ içinde bulunmayan örnekleri bulan bir sorgu yaz.
@hint
Sağ tarafta null kontrolü olan bir left join ya da §NOT EXISTS§.
@sol
~~~sql
SELECT s.sample_id, s.patient_id
FROM samples s
LEFT JOIN patients p USING (patient_id)
WHERE p.patient_id IS NULL;
~~~

@ex
**Terminalde:** yalnızca DuckDB CLI kullanarak §patients.csv§ ve §samples.csv§ dosyalarından §lab.duckdb§ adlı bir veritabanı dosyası oluştur, sonra tabloları listele ve §samples§'ın sütun tiplerini göster.
@hint
§duckdb lab.duckdb§ bir dosyayı açar (ya da oluşturur). Birden çok ifade bir here-document'tan gelebilir. §.tables§ gibi nokta komutları orada da çalışır.
@sol
~~~bash
duckdb lab.duckdb <<'SQL'
CREATE OR REPLACE TABLE patients AS SELECT * FROM read_csv('patients.csv');
CREATE OR REPLACE TABLE samples  AS SELECT * FROM read_csv('samples.csv');
.tables
DESCRIBE samples;
SQL
~~~
§CREATE OR REPLACE§ betiği yeniden çalıştırmayı güvenli kılar. Algılanan tiplerin beklediğin gibi olduğunu kontrol et (örneğin §rin§ için §VARCHAR§ değil §DOUBLE§).

@ex
**Terminalde:** §samples§'ın profilini tek komutla çıkar, sonra birincil anahtarı kontrol et ve yetim örnekleri (eşleşen hastası olmayan) §orphans.csv§ dosyasına yaz. Son olarak yetimleri bir kabuk aracıyla say.
@hint
§SUMMARIZE samples§ her sütun için min, max, null yüzdesi ve yaklaşık farklı değer sayısını gösterir. §-csv§ bayrağı CLI'ın CSV yazdırmasını sağlar; bunu §>§ ile yönlendirebilirsin.
@sol
~~~bash
duckdb lab.duckdb -c "SUMMARIZE samples"
duckdb lab.duckdb -c "SELECT sample_id, count(*) AS n FROM samples GROUP BY sample_id HAVING n > 1"
duckdb lab.duckdb -csv -c "
  SELECT s.* FROM samples s
  LEFT JOIN patients p USING (patient_id)
  WHERE p.patient_id IS NULL" > orphans.csv
tail -n +2 orphans.csv | wc -l        # başlık satırını atla
~~~
Tekrar sorgusu hiç satır yazdırmamalı. Her yetim, kaynakta ya da temizlik betiğinde düzeltilmesi gereken bir yabancı anahtar sorunudur.

@project
İşinden gerçek bir dağınık tablo al (ya da GEO/SRA'dan herkese açık bir metadata tablosu). Tanecikliği yaz, normalize tabloları çiz, bunları DuckDB'de anahtarlar ve kontrollerle oluştur ve veriyi yükle. Düzeltmek zorunda kaldığın her değeri belgele. Sonra bir analitik soru için (kâğıt üzerinde) bir yıldız şema tasarla.

@res docs | DuckDB documentation | https://duckdb.org/docs/stable/ | SQL referansı, CSV/Parquet içe aktarma ve Python API'si.
@res book | The Data Warehouse Toolkit (Kimball & Ross) | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/books/data-warehouse-dw-toolkit/ | Boyutsal modelleme üzerine klasik; önce 1–3. bölümler.
@res docs | Kimball dimensional modelling techniques | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/ | Her tekniğin ücretsiz sözlüğü (grain, fact, dimension, SCD).
@res course | Data Engineering Zoomcamp: data warehouse | https://github.com/DataTalksClub/data-engineering-zoomcamp/tree/main/03-warehouses-lakehouses | Ambarlar, lakehouse'lar, partitioning ve clustering.
@res book | Use The Index, Luke | https://use-the-index-luke.com/ | İndekslerin ve sorgu planlarının SQL'i nasıl hızlandırdığı üzerine ücretsiz kitap.
@res blog | Kimball: the four-step dimensional design process | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/four-4-step-design-process/ | İş süreci, taneciklik, dimension'lar, fact'ler: bu sırayla.
@res video | DuckDB on YouTube | https://www.youtube.com/@duckdb | DuckCon konferans oturumları dahil resmi konuşmalar ve demolar.
@res tool | DuckDB command-line client | https://duckdb.org/docs/stable/clients/cli/overview.html | Nokta komutları, çıktı modları ve kabuktan SQL dosyası çalıştırma.

@check Her tabloyu kurmadan önce tanecikliğini belirtiyorum
@check Birincil, yabancı ve bileşik anahtarları tanımlayabiliyorum
@check Bilgi tekrarlayan bir tabloyu ilişkili tablolara normalize ediyorum
@check OLTP ile OLAP farkını açıklayabiliyorum
@check Bir fact ve birkaç dimension içeren bir yıldız şema çizebiliyorum
@check CSV ya da Parquet'i DuckDB'ye yükleyip sorgulayabiliyorum
@check Terminalden §SUMMARIZE§ ve anahtar sorgularıyla bir DuckDB veritabanı kurup kontrol ediyorum
`,

intermediate: String.raw`
@time 8–10 saat
@goal Source'lar, staging modelleri ve mart'larla bir dbt projesi kurmak
@goal Modelleri dbt'nin generic ve singular testleriyle test etmek
@goal Materialization seçmek (view, table, incremental)
@goal Modelleri belgelemek ve lineage'ı incelemek
@goal Surrogate anahtarlar ve bir tarih dimension'ı kullanmak

## Neden dbt
dbt (data build tool), her dönüşümü kendi dosyasında bir §SELECT§ ifadesi olarak yazmanı sağlar. dbt sırayı referanslardan çıkarır, tabloları ya da view'ları oluşturur, testleri çalıştırır ve dokümantasyon üretir. ELT'deki standart "T"dir.
~~~bash
python -m venv .venv && source .venv/bin/activate
pip install dbt-duckdb          # dbt-core artı DuckDB adaptörü
dbt init lab_dbt                # sorulduğunda duckdb seç
cd lab_dbt && dbt debug         # bağlantıyı kontrol eder
~~~
§~/.dbt/profiles.yml§ dbt'ye ambarın nerede olduğunu söyler:
~~~yaml
lab_dbt:
  target: dev
  outputs:
    dev:
      type: duckdb
      path: lab.duckdb
      threads: 4
~~~

## Proje yapısı
¦ Klasör ¦ Amaç ¦ Adlandırma
¦ §models/staging/§ ¦ kaynak tablo başına bir model: yeniden adlandırma, tip dönüştürme, hafif temizlik ¦ §stg_<source>__<table>§
¦ §models/intermediate/§ ¦ yeniden kullanılabilir birleştirmeler ve mantık ¦ §int_<what>§
¦ §models/marts/§ ¦ insanların sorguladığı fact'ler ve dimension'lar ¦ §fct_<event>§, §dim_<entity>§
¦ §seeds/§ ¦ küçük statik CSV'ler (arama tabloları) ¦ §dbt seed§ ile yüklenir
¦ §tests/§ ¦ singular SQL testleri ¦ herhangi bir ad

## Source'lar ve staging
~~~yaml
# models/staging/_sources.yml
version: 2
sources:
  - name: lims
    schema: raw
    tables:
      - name: samples
      - name: patients
~~~
~~~sql
-- models/staging/stg_lims__samples.sql
select
    upper(trim(sample_id))        as sample_id,
    patient_id,
    lower(tissue)                 as tissue,
    try_cast(rin as double)       as rin,
    cast(collected as date)       as collected_date
from {{ source('lims', 'samples') }}
~~~
Aşağı akış modelleri tablo adları yerine §{{ ref('stg_lims__samples') }}§ kullanır. dbt bağımlılık grafiğini böyle kurar.

## Mart'lar
~~~sql
-- models/marts/dim_sample.sql
select
    s.sample_id,
    s.patient_id,
    s.tissue,
    s.rin,
    p.sex,
    p.age
from {{ ref('stg_lims__samples') }} s
left join {{ ref('stg_lims__patients') }} p using (patient_id)
~~~

## Testler
~~~yaml
# models/marts/_marts.yml
version: 2
models:
  - name: dim_sample
    description: "One row per sample."
    columns:
      - name: sample_id
        description: "LIMS sample identifier, upper case."
        data_tests: [unique, not_null]
      - name: tissue
        data_tests:
          - accepted_values:
              arguments:
                values: ['liver', 'brain', 'blood']
      - name: patient_id
        data_tests:
          - relationships:
              arguments:
                to: ref('stg_lims__patients')
                field: patient_id
~~~
Dört yerleşik generic test §unique§, §not_null§, §accepted_values§ ve §relationships§'tir. Bir **singular test**, §tests/§ içinde hatalı satırları döndüren bir SQL dosyasıdır:
~~~sql
-- tests/rin_in_range.sql
select * from {{ ref('dim_sample') }} where rin < 0 or rin > 10
~~~
> dbt 1.10+ test argümanlarının §arguments:§ altında iç içe yazılmasını (yukarıdaki gibi) ve §data_tests:§ anahtarını tercih eder; eski projeler §tests:§ kullanır ve argümanları doğrudan test adının altına yazar. İkisi de hâlâ çalışır.

## Günlük kullanacağın komutlar
¦ Komut ¦ Ne yapar
¦ §dbt build§ ¦ modelleri, testleri, seed'leri ve snapshot'ları bağımlılık sırasıyla çalıştırır
¦ §dbt run -s dim_sample+§ ¦ bir modeli ve aşağı akışındaki her şeyi çalıştırır
¦ §dbt test -s stg_lims__samples§ ¦ bir modeli test eder
¦ §dbt docs generate && dbt docs serve§ ¦ dokümantasyonu ve lineage grafiğini gösterir
¦ §dbt compile§ ¦ Jinja çözülmüş son SQL'i gösterir

## Materialization'lar
- **view** (varsayılan): depolama yok, her zaman güncel, her sorguda yeniden hesaplanır. Staging için iyidir.
- **table**: her çalışmada tamamen yeniden oluşturulur. Sık sorgulanan mart'lar için iyidir.
- **incremental**: yalnızca yeni satırlar işlenir (İleri seviyeye bak).
- **ephemeral**: bir CTE olarak satır içine gömülür, hiç oluşturulmaz.
§dbt_project.yml§ içinde klasör başına ayarlanır: §models: lab_dbt: marts: +materialized: table§.

## Surrogate anahtarlar ve bir tarih dimension'ı
**Surrogate anahtar**, kaynağın kendi ID'sini kullanmak yerine senin ürettiğin bir anahtardır (bir hash ya da tamsayı). İki kaynak aynı ID'leri yeniden kullandığında seni korur ve bileşik anahtarları basitleştirir:
~~~sql
select {{ dbt_utils.generate_surrogate_key(['sample_id', 'gene_id']) }} as expression_key, *
from {{ ref('int_expression_long') }}
~~~
(§dbt_utils§ bir pakettir; onu §packages.yml§'e ekle ve §dbt deps§ çalıştır.) Bir **tarih dimension'ı** gün başına bir satır ve yıl, çeyrek, hafta ve haftanın günü sütunları içerir; böylece herhangi bir fact takvim özelliklerine göre gruplanabilir.

!> İş mantığını staging modellerine koyma. Staging; yeniden adlandırma, tip dönüştürme ve temizliktir; birleştirmeler ve kurallar intermediate ve mart modellerine aittir. Bunları karıştırmak her değişikliğin her şeye dokunmasına yol açar.

@ex
§SampleID§'yi §sample_id§ olarak yeniden adlandıran, boşlukları kırpan, §Tissue§'yu küçük harfe çeviren ve ayrıştırılamayan değerleri yok sayarak §RIN§'i sayıya dönüştüren bir staging modeli yaz.
@hint
DuckDB'de §try_cast§ başarısız olmak yerine null döndürür.
@sol
~~~sql
select
    trim("SampleID")              as sample_id,
    lower(trim("Tissue"))         as tissue,
    try_cast("RIN" as double)     as rin
from {{ source('lims', 'samples') }}
~~~

@ex
§fct_expression§ içinde tekrarlanan §(sample_id, gene_id)§ çifti olmamasını ve her §sample_id§'nin §dim_sample§ içinde bulunmasını sağlayan testler ekle.
@hint
§unique§ tek sütunda çalışır; bir surrogate anahtarı test et ya da §dbt_utils.unique_combination_of_columns§ kullan. Yabancı anahtar için §relationships§ kullan.
@sol
~~~yaml
models:
  - name: fct_expression
    data_tests:
      - dbt_utils.unique_combination_of_columns:
          arguments:
            combination_of_columns: [sample_id, gene_id]
    columns:
      - name: sample_id
        data_tests:
          - not_null
          - relationships:
              arguments:
                to: ref('dim_sample')
                field: sample_id
~~~

@ex
Bir meslektaşın mart'ının neden "yavaş ve hep bayat" olduğunu soruyor. Mart, beş view'ın üzerine kurulmuş bir view olarak materialize edilmiş. Ne önerirsin?
@hint
Bir view için hesaplamanın nerede yapıldığını düşün.
@sol
Her sorgu beş view'lık zincirin tamamını yeniden çalıştırır. Mart'ı bir §table§ olarak (her §dbt build§'de, örneğin her gece yeniden oluşturulur) ya da büyükse §incremental§ olarak materialize et. "Bayat" muhtemelen alttaki ham verinin yenilenmediği anlamına gelir: bir source tazelik kontrolü ekle.

@ex
**Terminalde:** dbt'nin düğüm seçimini kullanarak (a) §stg_lims__samples§'ın aşağı akışındaki her modeli listele, (b) yalnızca staging klasörünü build et ve (c) §dim_sample§'ın tüm Jinja'sı çözülmüş derlenmiş SQL'ini yazdır.
@hint
§dbt ls -s model+§ bir modeli ve alt modellerini listeler. §-s path:models/staging§ bir klasörü seçer. §dbt compile§ SQL'i §target/compiled/§ içine yazar.
@sol
~~~bash
dbt ls -s stg_lims__samples+ --resource-type model
dbt build -s path:models/staging
dbt compile -s dim_sample
cat target/compiled/lab_dbt/models/marts/dim_sample.sql
~~~
Derlenmiş SQL'i okumak bir modelde hata ayıklamanın en hızlı yoludur: §ref()§ ve §source()§'un tam olarak hangi tablolara çözüldüğünü görürsün.

@ex
**Terminalde:** §dbt build§, §dim_sample.sample_id§ üzerindeki §unique§ testi tekrarlar bulduğu için başarısız oluyor. Bir notebook açmadan sorunlu satırları bul, sonra en olası nedeni açıkla.
@hint
§dbt show --inline "..."§ dbt üzerinden geçici bir sorgu çalıştırır (böylece §ref()§ çalışır). Alternatif olarak dbt işini bitirdikten sonra DuckDB dosyasını doğrudan sorgula.
@sol
~~~bash
dbt test -s dim_sample                       # hangi testin başarısız olduğunu gör
dbt show --inline "select sample_id, count(*) as n from {{ ref('dim_sample') }} group by 1 having count(*) > 1"
duckdb lab.duckdb -c "select * from dim_sample where sample_id in (select sample_id from dim_sample group by 1 having count(*) > 1) order by sample_id"
~~~
Tipik neden: §stg_lims__patients§ içinde §patient_id§ başına birden çok satır olduğu için (örneğin aynı hasta iki kez dışa aktarılmış) hastalarla birleştirme satırları çoğaltır. Bunu staging'de düzelt (tekrarları temizle) ve sessizce yeniden olmasın diye §stg_lims__patients.patient_id§ üzerine bir §unique§ testi ekle.

@project
Başlangıç projesindeki normalize veriler üzerinde (ya da NYC taksi yolculukları veya uzun formatta bir ifade matrisi gibi herkese açık bir veri seti üzerinde) bir dbt-duckdb projesi kur. Source'lar, staging, bir intermediate ve iki mart (§dim_*§ ve §fct_*§), en az biri singular olmak üzere en az 10 test, her mart sütunu için açıklamalar ve README'de lineage grafiğinin bir ekran görüntüsü.

@res docs | dbt documentation | https://docs.getdbt.com/docs/introduction | Kavramlar, komutlar ve yapılandırma.
@res course | dbt Learn: dbt Fundamentals | https://learn.getdbt.com/courses/dbt-fundamentals | Ücretsiz resmi kurs, yaklaşık 5 saat.
@res docs | dbt best practices: how we structure our projects | https://docs.getdbt.com/best-practices/how-we-structure/1-guide-overview | Burada kullanılan staging, intermediate ve marts düzeni.
@res docs | dbt-duckdb adapter | https://github.com/duckdb/dbt-duckdb | Kurulum ve DuckDB'ye özgü özellikler (Parquet okuma, harici tablolar).
@res docs | dbt-utils package | https://hub.getdbt.com/dbt-labs/dbt_utils/latest/ | Surrogate anahtarlar, kombinasyon testleri ve birçok yardımcı.
@res blog | Building a Kimball dimensional model with dbt (dbt blog) | https://docs.getdbt.com/blog/kimball-dimensional-model | dbt ve DuckDB ile adım adım kurulan bir yıldız şema.
@res practice | jaffle_shop_duckdb | https://github.com/dbt-labs/jaffle_shop_duckdb | Klonlayıp çalıştırabileceğin ve bozabileceğin küçük, kendi kendine yeten bir dbt-DuckDB projesi.
@res course | Data Engineering Zoomcamp: analytics engineering | https://github.com/DataTalksClub/data-engineering-zoomcamp/tree/main/04-analytics-engineering | Video dersler ve ödevlerle dbt modülü.

@check Bir dbt projesi kurup DuckDB'ye bağlayabiliyorum
@check Staging, intermediate ve mart modellerini ayırıyorum
@check Gömülü tablo adları yerine §source()§ ve §ref()§ kullanıyorum
@check Generic ve singular testler ekleyip §dbt build§ çalıştırıyorum
@check View, table ya da ephemeral materialization'ı bilinçli olarak seçiyorum
@check Dokümantasyon üretip lineage grafiğini okuyabiliyorum
@check Bir surrogate anahtarın ne zaman faydalı olduğunu açıklayabiliyorum
@check dbt modellerini komut satırından seçiyor, derliyor ve hata ayıklıyorum
`,

advanced: String.raw`
@time 10–12 saat
@goal Yavaş değişen dimension'larla (tip 1 ve tip 2) ve dbt snapshot'larıyla geçmişi izlemek
@goal Merge stratejileriyle incremental modeller kurmak
@goal Bir kullanım durumu için yıldız şema, geniş tablo ve data vault arasında seçim yapmak
@goal Ambar tablolarını partitioning ve clustering ile optimize etmek
@goal Bir dbt projesine contract'lar, tazelik ve CI eklemek

## Yavaş değişen dimension'lar
Özellikler değişir: bir örnek yeniden etiketlenir, bir hastanın tanısı güncellenir. Geçmiş nasıl tutulmalı?
¦ Tip ¦ Davranış ¦ Ne zaman kullanılır
¦ SCD 0 ¦ orijinal değeri asla değiştirme ¦ doğum tarihi, orijinal toplama yeri
¦ SCD 1 ¦ üzerine yaz; geçmiş yok ¦ yazım hatalarını düzeltmek; geçmişe gerek yok
¦ SCD 2 ¦ geçerlilik başlangıç ve bitiş tarihli yeni bir satır ekle ¦ "o zamanki haliyle" raporlaman gerekiyor
¦ SCD 3 ¦ güncel ve önceki değeri iki sütunda tut ¦ nadir; tek seviyelik geçmiş
dbt **snapshot**'ları SCD tip 2'yi uygular:
~~~yaml
# snapshots/patients_snapshot.yml   (dbt 1.9+ YAML sözdizimi)
snapshots:
  - name: patients_snapshot
    relation: source('lims', 'patients')
    config:
      unique_key: patient_id
      strategy: timestamp
      updated_at: updated_at
~~~
Her çalışmada değişen satırlar yeni bir sürüm alır; dbt §dbt_valid_from§ ve §dbt_valid_to§ ekler (güncel sürüm için null). Bir fact'i olay anında geçerli olan sürümle birleştirmek için:
~~~sql
select f.*, p.diagnosis
from {{ ref('fct_visits') }} f
join {{ ref('patients_snapshot') }} p
  on f.patient_id = p.patient_id
 and f.visit_ts >= p.dbt_valid_from
 and (f.visit_ts < p.dbt_valid_to or p.dbt_valid_to is null)
~~~
!> Snapshot'lar yalnızca çalıştıkları anda gördüklerini yakalar. Kaynak iki çalışma arasında iki kez değişirse aradaki sürüm sonsuza dek kaybolur. Snapshot'ları en az kaynağın değiştiği sıklıkta çalıştır ve erken başlat: geçmiş sonradan yeniden oluşturulamaz.

## Incremental modeller
~~~sql
-- models/marts/fct_events.sql
{{ config(materialized='incremental', unique_key='event_id',
          incremental_strategy='merge', on_schema_change='append_new_columns') }}

select event_id, sample_id, event_type, event_ts
from {{ ref('stg_events') }}
{% if is_incremental() %}
  -- yalnızca tablodakinden yeni satırlar, geç veri için 3 günlük geriye bakışla
  where event_ts > (select max(event_ts) - interval 3 day from {{ this }})
{% endif %}
~~~
§unique_key§ artı §merge§, geriye bakış penceresini yeniden işlemeyi güvenli kılar. Mantık değiştiğinde §dbt build --full-refresh -s fct_events§ ile sıfırdan yeniden oluştur. Desteklenen stratejiler adaptöre göre değişir (append, merge, delete+insert, insert_overwrite, microbatch).

## Modelleme tarzlarının karşılaştırması
¦ Tarz ¦ Fikir ¦ Güçlü yanı ¦ Maliyeti
¦ Yıldız şema (Kimball) ¦ fact'ler + ortak dimension'lar ¦ sezgisel, hızlı BI sorguları ¦ önceden tasarım gerekir
¦ One Big Table ¦ tüm özelliklerle önceden birleştirilmiş fact ¦ analistler ve ML için en basiti ¦ tekrar, geniş yeniden oluşturmalar
¦ Data Vault 2.0 ¦ hub'lar, link'ler, satellite'lar ¦ denetlenebilir, değişen birçok kaynağı emer ¦ çok sayıda tablo, üstte mart'lar gerekir
¦ 3NF (Inmon) ¦ normalize kurumsal model ¦ tutarlılık ¦ karmaşık sorgular
Yaygın modern kalıp: normalize staging → yıldız şema mart'lar → panolar için birkaç geniş tablo ya da ML için özellik tabloları.

## Fiziksel tasarım
Sütunsal ambarlar, tablolar tipik filtrelere göre yerleştirildiğinde daha az veri okur.
- **Partitioning** bir tabloyu bir sütuna (genelde bir tarih) göre böler: o sütunda filtreleyen sorgular diğer bölümleri atlar (BigQuery, Spark, Hive tarzı Parquet klasörleri).
- **Clustering / sıralama anahtarları** veriyi bölümlerin içinde sık filtrelenen sütunlara göre sıralar (§sample_id§, §gene_id§).
- **Budama** (pruning) yalnızca sorgular bu sütunlarda doğrudan filtrelediğinde çalışır (§where cast(ts as string) like '2026%'§ gibi değil).
~~~sql
-- DuckDB: bir mart'ı diğer motorlar için Hive bölümlü Parquet olarak yaz
COPY (select * from fct_events)
TO 'export/fct_events' (FORMAT parquet, PARTITION_BY (event_date));
~~~

## Contract'lar, tazelik ve CI
~~~yaml
models:
  - name: dim_sample
    config:
      contract: {enforced: true}       # sütunlar ya da tipler farklıysa build başarısız olur
    columns:
      - name: sample_id
        data_type: varchar
        constraints: [{type: not_null}]
sources:
  - name: lims
    config:
      freshness:
        warn_after: {count: 24, period: hour}
        error_after: {count: 48, period: hour}
      loaded_at_field: _loaded_at
~~~
CI'da (GitHub Actions), her pull request için geçici bir hedefe karşı §dbt build§ çalıştır. Yalnızca değişen modelleri ve alt modellerini build etmek için §dbt build -s state:modified+ --defer --state prod-artifacts/§ kullan ("slim CI").

@ex
Bir pano 2024 için tanıya göre hasta sayılarını gösteriyor, ancak tanılar 2026'da güncellendikten sonra sayılar değişti. 2024 raporlarını hangi modelleme değişikliği sabit tutar?
@hint
Rapor 2024'te geçerli olan tanıyı kullanmalı.
@sol
Tanı geçmişini SCD tip 2 ile tut (patients kaynağının bir dbt snapshot'ı) ve fact'leri, geçerlilik aralığı olay tarihini içeren dimension satırıyla birleştir. Böylece raporlar "o zamanki hali" yansıtır; ayrı bir güncel durum view'ı ise bugünün değerlerini göstermeye devam edebilir.

@ex
Incremental modelin, son 3 günü yeniden işleyen bir yeniden çalıştırmadan sonra olayları iki kez sayıyor. Ne eksik?
@hint
Yapılandırmaya bak.
@sol
§unique_key§ yok (ya da §append§ stratejisi kullanılıyor), bu yüzden yeniden işlenen satırlar tekrar ekleniyor. Örtüşen satırların mevcutların yerini alması için §merge§ ya da §delete+insert§ stratejisiyle §unique_key='event_id'§ ekle.

@ex
Şunlar için bir model seç: (a) sekanslama run'ları üzerine bir BI panosu; (b) örnek başarısızlığını tahmin eden bir ML modeli için özellik tablosu; (c) 15 değişen kaynak sistemi tam denetim geçmişiyle entegre etmek.
@hint
Karşılaştırma tablosundaki güçlü yanları eşleştir.
@sol
(a) yıldız şema: cihaz, tarih, proje dimension'larıyla §fct_run§. (b) mart'lardan oluşturulan, örnek başına bir satırlık tek geniş tablo; özellikler yalnızca etiket zamanından önce mevcut olan verilerden hesaplanır (sızıntı yok). (c) entegrasyon katmanında Data Vault, kullanıcılar için üstünde yıldız şema mart'lar.

@ex
**Terminalde:** SCD tip 2'nin gerçekleşmesini izle. Patients snapshot'ını çalıştır, DuckDB CLI ile ham tabloda bir hastanın tanısını değiştir, snapshot'ı yeniden çalıştır ve o hastanın iki sürümünü göster.
@hint
Önce açık bir DuckDB oturumu varsa kapat: bir DuckDB dosyası aynı anda yalnızca bir yazan süreci kabul eder. dbt-duckdb ile snapshot'lar, başka bir şema yapılandırmadıkça hedef şemaya (§main§) düşer.
@sol
~~~bash
dbt snapshot
duckdb lab.duckdb -c "UPDATE raw.patients SET diagnosis = 'T2D', updated_at = now() WHERE patient_id = 'P01'"
dbt snapshot
duckdb lab.duckdb -c "
  SELECT patient_id, diagnosis, dbt_valid_from, dbt_valid_to
  FROM main.patients_snapshot
  WHERE patient_id = 'P01'
  ORDER BY dbt_valid_from"
~~~
İki satır görmelisin: §dbt_valid_to§ dolu olan eski tanı ve §dbt_valid_to§ null olan yenisi (güncel sürüm).

@ex
**Terminalde:** "slim CI"ı yerelde simüle et. Tam bir build'in artifact'larını production durumu olarak kaydet, bir staging modelini değiştir, sonra yalnızca değiştirilen modelleri ve aşağı akışlarındaki her şeyi listele ve build et.
@hint
dbt §manifest.json§'u §target/§ içine yazar. Onu referans durum olarak başka bir yere kopyala; §state:modified+§ mevcut projeyi bu durumla karşılaştırır.
@sol
~~~bash
dbt build                                   # tam build = "production"
rm -rf prod-artifacts && cp -r target prod-artifacts
# ... models/staging/stg_lims__samples.sql dosyasını düzenle ...
dbt ls -s state:modified+ --state prod-artifacts
dbt build -s state:modified+ --defer --state prod-artifacts
~~~
§--defer§, değişmemiş üst modellerin production nesnelerine çözülmesini sağlar; böylece yalnızca düzenlenen model ve alt modelleri yeniden oluşturulur. Bir CI işi production manifest'iyle tam olarak bunu yapar.

@project
dbt projeni genişlet: bir dimension üzerinde nokta-zamanlı (point-in-time) birleştirmeli bir snapshot (SCD 2), geriye bakış pencereli ve merge'lü bir incremental fact, bir mart üzerinde zorunlu bir contract, source tazeliği ve her pull request'te §dbt build§ çalıştıran bir GitHub Actions iş akışı. Bir mart'ı bölümlenmiş Parquet olarak dışa aktar. Taneciklik, anahtar ve geçmiş tercihlerini açıklayan kısa bir tasarım belgesi yaz.

@res docs | dbt snapshots | https://docs.getdbt.com/docs/build/snapshots | Timestamp ve check stratejileriyle SCD tip 2.
@res docs | dbt incremental models | https://docs.getdbt.com/docs/build/incremental-models | Stratejiler, geriye bakışlar ve tam yenilemeler.
@res docs | dbt model contracts | https://docs.getdbt.com/docs/mesh/govern/model-contracts | Sütun adlarını ve tiplerini zorunlu kılmak.
@res docs | Kimball: slowly changing dimension techniques | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/type-2/ | SCD tip 2'nin kesin tanımları.
@res docs | BigQuery: partitioned tables | https://cloud.google.com/bigquery/docs/partitioned-tables | Bir bulut ambarında partitioning ve budamanın nasıl çalıştığı.
@res book | Designing Data-Intensive Applications (Kleppmann) | https://dataintensive.net/ | Depolama motorları ve sütun odaklı depolama (3. bölüm).
@res docs | dbt: continuous integration | https://docs.getdbt.com/docs/deploy/continuous-integration | CI işlerinin state, defer ve slim build'leri nasıl kullandığı.
@res tool | AutomateDV | https://automate-dv.readthedocs.io/en/latest/ | Data Vault 2.0 hub, link ve satellite'ları kurmak için dbt paketi.

@check SCD tip 0–3'ü açıklayabiliyor ve tip 2'yi bir dbt snapshot'ıyla uygulayabiliyorum
@check Bir snapshot'a karşı nokta-zamanlı birleştirmeler yazıyorum
@check Benzersiz anahtar ve geriye bakış pencereli incremental modeller kuruyorum
@check Belirli bir durum için yıldız şema, geniş tablo ya da data vault'u gerekçelendirebiliyorum
@check Partitioning ve clustering'in taranan veriyi nasıl azalttığını biliyorum
@check dbt'de bir contract ve source tazeliği zorunlu kılıyorum
@check dbt projem her pull request'te CI'da build ve test ediliyor
@check Terminalden state tabanlı bir "slim" build çalıştırabiliyorum
`
}
});
