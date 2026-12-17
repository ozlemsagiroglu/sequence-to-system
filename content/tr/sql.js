S2S.tr({
id: "sql",
title: "SQL",
blurb: "Tablolara SQL ile soru sor: filtrele, birleştir, topla, pencere fonksiyonlarını kullan ve sorgu planlarını oku. Sunucu gerektirmeyen DuckDB ve SQLite ile pratik yapılır.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal DuckDB ya da SQLite ile yerel bir veritabanı dosyasına SQL çalıştır
@goal Satırları seç, filtrele, sırala ve sınırla
@goal §GROUP BY§ ile topla ve grupları §HAVING§ ile filtrele
@goal İki tabloyu inner ve left join ile birleştir
@goal §NULL§'u doğru ele al

## İki dakikada kurulum
DuckDB, programının içinde ya da tek bir komut satırı dosyası olarak çalışan hızlı bir analitik veritabanıdır. CSV ve Parquet dosyalarını doğrudan okur.
~~~bash
pip install duckdb            # Python paketi
duckdb practice.db            # ya da CLI: bir veritabanı dosyası açar/oluşturur
~~~
~~~sql
-- duckdb isteminin içinde
CREATE TABLE samples AS SELECT * FROM read_csv('samples.tsv');
DESCRIBE samples;
SELECT * FROM samples LIMIT 5;
~~~
Python'dan: §import duckdb; duckdb.sql("SELECT 42").show()§. SQLite (§sqlite3§) zaten Python'un parçasıdır ve temeller için aynı şekilde çalışır.

## Bir sorgunun yapısı
~~~sql
SELECT sample, condition, reads / 1e6 AS reads_m   -- sütunlar ve ifadeler
FROM samples                                       -- tablo
WHERE reads >= 5000000 AND condition <> 'blank'    -- satır filtresi
ORDER BY reads DESC                                -- sıralama
LIMIT 10;                                          -- ilk 10 satır
~~~
SQL bu sırayla yazılır ama şu sırayla **değerlendirilir**: §FROM§ → §WHERE§ → §GROUP BY§ → §HAVING§ → §SELECT§ → §ORDER BY§ → §LIMIT§. Bu yüzden genellikle bir §SELECT§ takma adını (alias) §WHERE§ içinde kullanamazsın.

¦ Operatör ¦ Örnek
¦ karşılaştırma ¦ §reads > 1e6§, §condition = 'treated'§, eşit değil için §<>§
¦ küme ¦ §sample IN ('S01', 'S02')§
¦ aralık ¦ §rin BETWEEN 7 AND 10§ (uçlar dahil)
¦ desen ¦ §gene LIKE 'HLA-%'§ (% herhangi bir metin, _ tek karakter)
¦ eksik ¦ §rin IS NULL§, §rin IS NOT NULL§

## Toplama (aggregation)
~~~sql
SELECT condition,
       count(*)        AS n,
       avg(reads)      AS mean_reads,
       min(rin)        AS min_rin
FROM samples
GROUP BY condition
HAVING count(*) >= 3          -- grupları toplamadan sonra filtrele
ORDER BY n DESC;
~~~
§SELECT§ içindeki her sütun ya §GROUP BY§'da olmalı ya da bir toplama fonksiyonunun içinde.

## Birleştirmeler (join)
~~~sql
SELECT c.gene_id, c.sample, c.count, s.condition
FROM counts AS c
JOIN samples AS s ON c.sample = s.sample;          -- INNER: yalnızca eşleşen satırlar

SELECT s.sample, count(c.gene_id) AS n_genes
FROM samples AS s
LEFT JOIN counts AS c ON c.sample = s.sample       -- her örneği tut
GROUP BY s.sample;
~~~
§INNER JOIN§ her iki tarafta eşleşmesi olan satırları tutar. §LEFT JOIN§ sol tablonun her satırını tutar ve sağ taraftaki eksik sütunları §NULL§ ile doldurur.

!> §NULL§ "bilinmiyor" demektir; bu yüzden §rin = NULL§ asla doğru olmaz; §IS NULL§ kullan. §count(*)§ satırları sayar ama §count(rin)§ NULL'ları atlar ve §avg§ onları yok sayar. Bir §LEFT JOIN§'in sağ tablosu üzerindeki bir §WHERE§ koşulu onu sessizce inner join'e çevirir; böyle koşulları §ON§ ifadesine koy.

@ex
En az 5 milyon okuması olan örnekler için koşulları, örnek sayıları ve ortalama RIN değerleriyle listele; en yüksek ortalama RIN önce gelsin.
@hint
§WHERE§ satırları gruplamadan önce filtreler; takma ada göre §ORDER BY§ yap.
@sol
~~~sql
SELECT condition, count(*) AS n, round(avg(rin), 2) AS mean_rin
FROM samples
WHERE reads >= 5e6
GROUP BY condition
ORDER BY mean_rin DESC;
~~~

@ex
§samples§ içinde olup §counts§'ta hiç satırı olmayan örnekleri bul.
@hint
Eşleşme yoksa §LEFT JOIN§ sağ tarafta §NULL§ verir.
@sol
~~~sql
SELECT s.sample
FROM samples s
LEFT JOIN counts c ON c.sample = s.sample
WHERE c.sample IS NULL;
~~~
Eşdeğeri: §WHERE NOT EXISTS (SELECT 1 FROM counts c WHERE c.sample = s.sample)§.

@ex
Kaç örneğin RIN değeri eksik, ve bu tüm örneklerin yüzde kaçı?
@hint
§count(*)§ ile §count(rin)§'i karşılaştır.
@sol
~~~sql
SELECT count(*) - count(rin)                    AS missing,
       round(100.0 * (count(*) - count(rin)) / count(*), 1) AS pct_missing
FROM samples;
~~~
§100.0§ (ondalıklı) ile çarpmak, SQLite ve PostgreSQL gibi tamsayı bölmesi yapan veritabanlarında bu sorunu önler.

@ex
**Önce terminal.** Yalnızca §sqlite3§ komut satırı aracını kullanarak §samples.tsv§'yi yeni bir §practice.db§ veritabanına yükle, tablonun şemasını göster ve koşul başına örnek sayısını sütun başlıklarıyla yazdır.
@hint
§sqlite3 practice.db§ içinde: §.mode tabs§, sonra §.import samples.tsv samples§ (tablo henüz yoksa ilk satır sütun adları olur), §.schema samples§, §.headers on§. §.quit§ ile çık.
@sol
~~~bash
sqlite3 practice.db
~~~
~~~sql
.mode tabs
.import samples.tsv samples
.schema samples
.headers on
.mode column
SELECT condition, count(*) AS n FROM samples GROUP BY condition;
.quit
~~~
Şemaya bak: her sütun §TEXT§ olarak oluşturuldu. Yani §reads > 1000000§ sayıları değil metinleri karşılaştırır. Ya tabloyu önce tipleriyle oluşturup sonra §.import§ yap, ya da sorgularda §CAST(reads AS INTEGER)§ kullan. DuckDB'nin §read_csv§'si tipleri senin yerine algılar; analiz için rahat olmasının bir nedeni de bu.

@ex
**Önce terminal.** Yukarıdaki alıştırmaların cevaplarını §queries.sql§'e kaydet. Dosyanın tamamını kabuktan çalıştır, sonra etkileşimli bir istem açmadan bir sorgunun sonucunu §by_condition.csv§'ye yaz.
@hint
Bir veritabanı CLI'ı SQL'i standart girdiden okur: §duckdb practice.db < queries.sql§. §-csv§ çıktıyı CSV'ye çevirir, §-c§ tek bir ifade çalıştırıp çıkar; §>§ ile yönlendir.
@sol
~~~bash
duckdb practice.db < queries.sql
duckdb -csv -c "SELECT condition, count(*) AS n
                FROM read_csv('samples.tsv') GROUP BY condition ORDER BY n DESC" \
  > by_condition.csv
head by_condition.csv
~~~
DuckDB TSV dosyasını doğrudan sorgulayabildiği için ikinci komut hiç veritabanı gerektirmez. Sorguları Git altındaki bir §.sql§ dosyasında tutmak, her cevabı tek komutla yeniden çalıştırabilmen demektir.

@project
Palmer Penguins CSV'sini ya da bir GEO örnek açıklama tablosunu indir. Bir DuckDB dosyasına yükle, sonra sekiz numaralı soru ve cevap içeren bir §queries.sql§ dosyası yaz: grup başına sayılar, filtrelenmiş bir ilk-10, §HAVING§'li gruplanmış bir ortalama, oluşturduğun ikinci küçük bir tabloyla (ör. ada → ülke) bir join ve bir NULL kontrolü. §duckdb practice.db < queries.sql§ ile çalıştır.

@res course | SQLBolt | https://sqlbolt.com/ | Tarayıcıda etkileşimli dersler; 1–12. dersleri yap.
@res practice | SQL Murder Mystery (Knight Lab) | https://mystery.knightlab.com/ | Join ve filtrelerle bir cinayet çöz; eğlenceli ve kısa.
@res docs | DuckDB: SQL introduction | https://duckdb.org/docs/stable/sql/introduction | Burada kullanılan lehçenin resmi turu.
@res course | Databases and SQL (Software Carpentry) | https://swcarpentry.github.io/sql-novice-survey/ | Bilimsel bir saha veri setiyle Carpentries dersi.
@res book | Select Star SQL | https://selectstarsql.com/ | Tek bir gerçek veri seti üzerine kurulu ücretsiz etkileşimli kitap.
@res video | Khan Academy: Intro to SQL | https://www.khanacademy.org/computing/computer-programming/sql | Her birinin ardından görevler olan kısa anlatımlı videolar.
@res blog | SQL queries don't start with SELECT (Julia Evans) | https://jvns.ca/blog/2019/10/03/sql-queries-don-t-start-with-select/ | Değerlendirme sırasının tek sayfalık resimli açıklaması.
@res docs | sqlite3 command-line shell | https://sqlite.org/cli.html | .import, .mode, .schema ve .headers gibi nokta komutları.

@check DuckDB'de sorguları CLI'dan ve Python'dan çalıştırırım
@check Bir sorgunun hangi mantıksal sırayla değerlendirildiğini bilirim
@check §GROUP BY§ ile toplar, grupları §HAVING§ ile filtrelerim
@check Inner ve left join arasında bilinçli seçim yaparım
@check Eşleşmeyen satırları left join ya da §NOT EXISTS§ ile bulurum
@check §IS NULL§ kullanır ve toplama fonksiyonlarının NULL'a nasıl davrandığını bilirim
@check Bir TSV'yi terminalden SQLite ya da DuckDB'ye aktarır ve sütun tiplerini kontrol ederim
@check Bir §.sql§ dosyasını çalıştırır ve bir sonucu kabuktan CSV'ye aktarırım
`,

intermediate: String.raw`
@time 8–10 saat
@goal Uzun sorguları CTE'lerle yapılandır
@goal Sıralama, kümülatif toplam ve grup içi karşılaştırmalar için pencere fonksiyonları kullan
@goal §CASE§ ve koşullu toplamalarla koşullu mantık yaz
@goal Sonuçları §UNION ALL§ ve küme işlemleriyle birleştir
@goal Python'dan parametreli SQL çalıştır ve DataFrame olarak geri al

## CTE'ler: adımlarına isim ver
**Common table expression** (§WITH ... AS§) adlandırılmış bir alt sorgudur. Çok adımlı mantığı yukarıdan aşağı okunur hale getirir.
~~~sql
WITH good AS (
    SELECT * FROM samples WHERE reads >= 5e6 AND rin >= 7
),
per_cond AS (
    SELECT condition, count(*) AS n FROM good GROUP BY condition
)
SELECT * FROM per_cond WHERE n >= 3;
~~~

## Pencere fonksiyonları
Bir pencere fonksiyonu, ilişkili bir satır kümesini kullanarak **her satır için** bir değer hesaplar; §GROUP BY§ gibi satırları tek satıra indirmez.
~~~sql
SELECT sample, condition, reads,
       rank()      OVER (PARTITION BY condition ORDER BY reads DESC) AS rnk,
       avg(reads)  OVER (PARTITION BY condition)                     AS cond_mean,
       reads - lag(reads) OVER (ORDER BY run_date)                   AS diff_prev,
       sum(reads)  OVER (ORDER BY run_date
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total
FROM samples;
~~~
¦ Fonksiyon ¦ Verdiği
¦ §row_number()§ ¦ 1, 2, 3 … eşitlik olmadan
¦ §rank()§ / §dense_rank()§ ¦ eşitler aynı sırayı paylaşır; rank boşluk bırakır, dense_rank bırakmaz
¦ §lag(x)§ / §lead(x)§ ¦ önceki / sonraki satırdaki değer
¦ §sum(x) OVER (...)§ ¦ grup toplamı ya da kümülatif toplam
¦ §ntile(4)§ ¦ çeyrek numarası

Grup başına ilk N için pencere bir alt sorguda ya da CTE'de olmalı, ya da DuckDB'nin §QUALIFY§ ifadesi kullanılmalı:
~~~sql
SELECT * FROM samples
QUALIFY row_number() OVER (PARTITION BY condition ORDER BY reads DESC) <= 3;
~~~

## CASE ve koşullu toplama
~~~sql
SELECT condition,
       count(*) FILTER (WHERE rin >= 7)                AS good_rin,   -- DuckDB, PostgreSQL
       sum(CASE WHEN rin < 7 THEN 1 ELSE 0 END)        AS low_rin,    -- her yerde çalışır
       CASE WHEN avg(rin) >= 8 THEN 'high'
            WHEN avg(rin) >= 6 THEN 'medium'
            ELSE 'low' END                             AS quality
FROM samples
GROUP BY condition;
~~~

## Sonuçları üst üste koymak ve karşılaştırmak
§UNION ALL§ aynı sütunlara sahip sorguların satırlarını üst üste koyar; §UNION§ ayrıca tekrarları da kaldırır (daha yavaş). §INTERSECT§ ve §EXCEPT§ her ikisinde ya da yalnızca birincide olan satırları döndürür.
~~~sql
SELECT sample FROM batch1 EXCEPT SELECT sample FROM batch2;   -- yalnızca batch1'de
~~~

## Python'dan güvenli SQL
~~~python
import duckdb, sqlite3
con = duckdb.connect("practice.db")
df = con.execute("SELECT * FROM samples WHERE condition = ? AND reads >= ?",
                 ["treated", 5_000_000]).df()

# DuckDB, kapsamdaki bir pandas DataFrame'ini değişken adıyla sorgulayabilir
meta = df[["sample", "condition"]]
con.sql("SELECT condition, count(*) FROM meta GROUP BY 1").show()
~~~
!> SQL'i asla kullanıcı girdisini bir metne yapıştırarak kurma (§f"... WHERE name = '{name}'"§). Parametre (§?§ yer tutucuları) kullan. Metin birleştirme, tırnak içeren adlarda bozulur ve SQL enjeksiyonuna kapı açar.

@ex
Her koşul için okuma sayısı en yüksek örneği döndür (koşul başına bir satır, eşitlikler örnek adına göre çözülsün).
@hint
Bir CTE içinde §ORDER BY reads DESC, sample§ ile §row_number()§, sonra 1. sırayı tut.
@sol
~~~sql
WITH ranked AS (
  SELECT *, row_number() OVER (PARTITION BY condition
                               ORDER BY reads DESC, sample) AS rn
  FROM samples
)
SELECT * FROM ranked WHERE rn = 1;
~~~

@ex
§runs(run_date, reads)§ tablosu: her çalışmayı okumaların 7 çalışmalık hareketli ortalamasıyla göster.
@hint
Pencere çerçevesi §ROWS BETWEEN 6 PRECEDING AND CURRENT ROW§.
@sol
~~~sql
SELECT run_date, reads,
       avg(reads) OVER (ORDER BY run_date
                        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS ma7
FROM runs
ORDER BY run_date;
~~~
İlk altı satır yediden az değerin ortalamasıdır; bu önemliyse onları filtrele.

@ex
§counts(gene_id, sample, count)§ tablosundan her genin, kendi örneğinin toplam sayımındaki payını (örnek başına yüzde) göster.
@hint
§sum(count) OVER (PARTITION BY sample)§'e böl.
@sol
~~~sql
SELECT gene_id, sample, count,
       100.0 * count / sum(count) OVER (PARTITION BY sample) AS pct_of_sample
FROM counts;
~~~

@ex
**Önce terminal.** Kabuktan, §samples.tsv§'yi doğrudan sorgulayarak her koşulda en çok okumaya sahip üç örneği, bir README'ye yapıştırabileceğin Markdown tablosu olarak yazdır.
@hint
DuckDB'ye, §.mode markdown§ nokta komutunu ve §QUALIFY§'lı bir sorguyu içeren bir here-document (§<<'SQL' ... SQL§) ver.
@sol
~~~bash
duckdb <<'SQL'
.mode markdown
SELECT condition, sample, reads
FROM read_csv('samples.tsv')
QUALIFY row_number() OVER (PARTITION BY condition ORDER BY reads DESC) <= 3
ORDER BY condition, reads DESC;
SQL
~~~
İlk §SQL§'in etrafındaki tırnaklar, kabuğun here-document içindeki hiçbir şeyi genişletmesini engeller.

@ex
**Önce terminal, daha zor.** Bir SQL sonucunu bağımsız bir araçla çapraz kontrol et: koşul başına örnek sayısını bir kez §awk§, bir kez DuckDB ile hesapla ve uyuşmazlığı §diff§ göstersin. Geçici dosya kullanma.
@hint
İki komutun da aynı şekilde sıralanmış §condition,n§ satırları yazdırmasını sağla, sonra process substitution ile karşılaştır: §diff <(cmd1) <(cmd2)§. DuckDB'nin §-noheader§ seçeneği başlık satırını kaldırır.
@sol
~~~bash
diff \
  <(awk -F'\t' 'NR > 1 { n[$2]++ } END { for (c in n) print c "," n[c] }' samples.tsv | sort) \
  <(duckdb -csv -noheader -c "SELECT condition, count(*) FROM read_csv('samples.tsv')
                              GROUP BY condition" | sort)
~~~
Çıktı yoksa ikisi uyuşuyor demektir. Bu, koşulun 2. sütunda olduğunu ve virgül ya da tırnak içermediğini varsayar. Bir sayıyı iki bağımsız yoldan kontrol etmek, yanlış join ve filtreleri yakalayan ucuz bir alışkanlıktır.

@project
Herkese açık NYC TLC taksi yolculuk kayıtlarını ya da biyoloji dokunuşu için tablo olarak dışa aktarılmış Ensembl gen anotasyonunu (BioMart: gene ID, kromozom, başlangıç, bitiş, biyotip) kullan. DuckDB'de CTE'ler ve pencere fonksiyonlarıyla yanıtla: kromozom ve biyotip başına gen sayısı; kromozom başına en uzun 5 gen; her kromozom boyunca protein kodlayan genlerin kümülatif payı; §lead§ kullanarak ardışık genler arasındaki boşluklar. Sorguları §analysis.sql§'e kaydet ve her sonucu CSV'ye yazan bir Python betiğinden çalıştır.

@res docs | DuckDB: Window functions | https://duckdb.org/docs/stable/sql/functions/window_functions | Tüm pencere fonksiyonları ve çerçeve seçenekleri.
@res docs | PostgreSQL tutorial: Window functions | https://www.postgresql.org/docs/current/tutorial-window.html | Pencerelerin en net kısa açıklaması.
@res practice | PostgreSQL Exercises | https://pgexercises.com/ | Join, toplama ve pencereler üzerine derecelendirilmiş alıştırmalar.
@res docs | DuckDB: Friendly SQL | https://duckdb.org/docs/stable/sql/dialect/friendly_sql | QUALIFY, GROUP BY ALL, sütun seçiciler ve diğer zaman kazandıranlar.
@res course | Mode SQL tutorial (advanced) | https://mode.com/sql-tutorial/sql-window-functions | Pratik problemli ücretsiz anlatım.
@res video | CS50's Introduction to Databases with SQL (Harvard) | https://cs50.harvard.edu/sql/ | Sorgulamadan view'lara ve optimizasyona ücretsiz ders videoları ve problem setleri.
@res blog | Modern SQL (Markus Winand) | https://modern-sql.com/ | Pencere fonksiyonları, FILTER ve diğer yeni SQL özellikleri üzerine yazılar, veritabanı destek tablolarıyla.
@res book | The Art of PostgreSQL (Dimitri Fontaine) | https://theartofpostgresql.com/ | Uygulama döngüleri yerine gerçek analitik sorgular yazmak üzerine ücretli kitap.

@check Uzun sorguları adlandırılmış CTE'lere bölerim
@check Pencere fonksiyonlarıyla sıralar ve grup başına ilk N'i seçerim
@check Çerçevelerle kümülatif toplam ve hareketli ortalama hesaplarım
@check Koşullu sayımları §CASE§ ya da §FILTER§ ile yazarım
@check §UNION ALL§, §EXCEPT§ ve §INTERSECT§'i doğru kullanırım
@check SQL metinlerini biçimlendirmek yerine parametre veririm
@check Çok satırlı SQL'i kabuktan bir here-document ile çalıştırırım
@check Bir SQL sonucunu bağımsız bir komut satırı aracıyla çapraz kontrol ederim
`,

advanced: String.raw`
@time 8–10 saat
@goal Anahtarlar ve kısıtlarla normalize tablolar tasarla
@goal Bir sorgu planını oku ve sorgunun neden yavaş olduğunu açıkla
@goal Satır tabanlı depolarda index, analitik depolarda bölümleme (partitioning) kullan
@goal Özyinelemeli (recursive) CTE'ler yaz ve yarı yapılandırılmış (JSON, iç içe) veriyi işle
@goal Bir iş için OLTP ve OLAP veritabanları arasında seçim yap

## Şema tasarımı ve kısıtlar
~~~sql
CREATE TABLE subjects (
    subject_id  VARCHAR PRIMARY KEY,
    sex         VARCHAR CHECK (sex IN ('F', 'M', 'unknown'))
);
CREATE TABLE samples (
    sample_id   VARCHAR PRIMARY KEY,
    subject_id  VARCHAR NOT NULL REFERENCES subjects(subject_id),
    tissue      VARCHAR NOT NULL,
    collected   DATE
);
~~~
**Normalizasyon**, her bilginin bir kez saklanması demektir: deneğin cinsiyeti her örnek satırında tekrarlanmaz, §subjects§'te durur; böylece kendisiyle çelişemez. Analitik tablolar daha sonra hız için çoğu zaman bilerek **denormalize** edilir (veri modelleme konusuna bak). Kısıtlar (§PRIMARY KEY§, §NOT NULL§, §CHECK§, §REFERENCES§) veritabanının hatalı veriyi daha kapıda reddetmesini sağlar.

## Sorgu planlarını okumak
~~~sql
EXPLAIN SELECT ...;          -- optimizerın seçtiği plan
EXPLAIN ANALYZE SELECT ...;  -- çalıştırır ve adım başına gerçek süre ve satır sayısını gösterir
~~~
Şunlara bak: bir arama beklediğin yerde büyük tablolarda tam tablo taramaları; çıktı satır sayısı patlayan join'ler; erken yerine geç uygulanan filtreler; devasa girdiler üzerinde sıralamalar. **Tahmini** satır sayılarını **gerçek** olanlarla karşılaştır: büyük bir fark, optimizerın kötü tahmin ettiği anlamına gelir.

## Index'ler ve bölümler
¦ Sistem tipi ¦ Örnekler ¦ Hızlandırma araçları
¦ satır tabanlı (OLTP) ¦ PostgreSQL, SQLite, MySQL ¦ filtre ve join sütunlarında B-tree index'ler
¦ sütun tabanlı (OLAP) ¦ DuckDB, BigQuery, Snowflake, ClickHouse ¦ daha az sütun oku, tarihe ya da anahtara göre bölümle / kümele, zone map'ler
~~~sql
-- SQLite / PostgreSQL
CREATE INDEX idx_counts_gene ON counts(gene_id);
EXPLAIN QUERY PLAN SELECT * FROM counts WHERE gene_id = 'ENSG00000141510';  -- SQLite

-- DuckDB: bir sütuna göre bölümlenmiş Parquet yaz
COPY counts TO 'counts_parquet' (FORMAT parquet, PARTITION_BY (tissue));
SELECT * FROM read_parquet('counts_parquet/**/*.parquet', hive_partitioning = true)
WHERE tissue = 'liver';     -- yalnızca liver klasörü okunur
~~~
!> Index, satırların küçük bir kısmını seçen sorgulara yardım eder; tablonun çoğunu okuyan bir sorguya yardım etmez (hatta yavaşlatabilir) ve her index eklemeleri yavaşlatır. Index'li bir sütunu bir fonksiyona sarmak (§WHERE lower(gene) = ...§) genellikle index'in kullanılmasını engeller.

## Özyinelemeli CTE'ler
Ontolojiler gibi hiyerarşiler için kullanışlıdır (bir GO terimi ve tüm alt terimleri):
~~~sql
WITH RECURSIVE descendants(term) AS (
    SELECT 'GO:0008150'                       -- başlangıç: biological_process
    UNION
    SELECT e.child FROM edges e
    JOIN descendants d ON e.parent = d.term
)
SELECT count(*) FROM descendants;
~~~
§UNION§ (§UNION ALL§ değil), grafta döngüler ya da tekrarlanan yollar varsa özyinelemenin sonsuza kadar dönmesini engeller.

## İç içe ve JSON veri
~~~sql
SELECT j.id, j.meta->>'$.tissue' AS tissue          -- DuckDB'de JSON'dan metin çıkarma
FROM read_json_auto('records.json') j;

SELECT sample, unnest(string_split(genes, ',')) AS gene   -- liste elemanı başına bir satır
FROM hits;
~~~

## OLTP mi OLAP mi?
**OLTP** veritabanları (PostgreSQL) işlemlerle (transaction) çok sayıda küçük, eşzamanlı okuma ve yazmayı yönetir: bir uygulamanın arka ucu, bir LIMS. **OLAP** motorları (yerelde DuckDB; ölçekte BigQuery, Snowflake, ClickHouse) çok sayıda satırı hızla tarar ve toplar: analiz ve panolar. Yaygın bir desen, operasyonel veriyi PostgreSQL'de tutup raporlama için analitik bir depoya kopyalamaktır.

@ex
§EXPLAIN ANALYZE§, 10 000 satırlık iki tablodan 50 milyon satır üreten bir join gösteriyor. Olası neden nedir ve nasıl doğrularsın?
@hint
Join anahtarları iki tarafta da benzersiz olmadığında ne olduğunu düşün.
@sol
Anahtar her iki tarafta da tekrarlanıyor (çoktan-çoğa join), bu yüzden her eşleşen çift çoğalıyor. Şununla doğrula:
~~~sql
SELECT key, count(*) FROM a GROUP BY key HAVING count(*) > 1 ORDER BY 2 DESC LIMIT 10;
~~~
Bunu her iki tabloda çalıştır, sonra anahtarı düzelt (tekrarları kaldır, önce topla ya da daha fazla sütun üzerinden birleştir).

@ex
Şunlar için tablolar tasarla: denekler, örnekler (her biri bir denekten), dizileme çalışmaları ve hangi örneklerin hangi çalışmada dizilendiği (bir örnek birden fazla çalışmada olabilir). §CREATE TABLE§ ifadelerini yaz.
@hint
Çoktan-çoğa ilişkinin, bileşik birincil anahtarlı kendi tablosu olmalı.
@sol
~~~sql
CREATE TABLE subjects (subject_id VARCHAR PRIMARY KEY);
CREATE TABLE samples  (sample_id VARCHAR PRIMARY KEY,
                       subject_id VARCHAR NOT NULL REFERENCES subjects(subject_id));
CREATE TABLE runs     (run_id VARCHAR PRIMARY KEY, run_date DATE, instrument VARCHAR);
CREATE TABLE run_samples (
    run_id    VARCHAR REFERENCES runs(run_id),
    sample_id VARCHAR REFERENCES samples(sample_id),
    reads     BIGINT CHECK (reads >= 0),
    PRIMARY KEY (run_id, sample_id)
);
~~~

@ex
SQLite'ta §SELECT * FROM variants WHERE chrom = 'chr17' AND pos BETWEEN 7661779 AND 7687538§ 50 milyon satırda yavaş. Hızlandır ve doğrula.
@hint
Sütun sırası önce eşitlik filtresine, sonra aralığa uyan bileşik bir index.
@sol
~~~sql
CREATE INDEX idx_var_chrom_pos ON variants(chrom, pos);
EXPLAIN QUERY PLAN
SELECT * FROM variants WHERE chrom = 'chr17' AND pos BETWEEN 7661779 AND 7687538;
-- beklenen: SEARCH variants USING INDEX idx_var_chrom_pos (chrom=? AND pos>? AND pos<?)
~~~

@ex
**Önce terminal.** §sqlite3§ kabuğunda önceki alıştırmadaki bölge sorgusunu index oluşturmadan önce ve sonra ölç; SQLite her sorgu için planı otomatik yazdırsın.
@hint
İki nokta komutu: §.timer on§ her ifadeden sonra çalışma süresini yazdırır; §.eqp on§ her sonuçtan önce sorgu planını yazdırır.
@sol
~~~bash
sqlite3 variants.db
~~~
~~~sql
.timer on
.eqp on
SELECT count(*) FROM variants WHERE chrom = 'chr17' AND pos BETWEEN 7661779 AND 7687538;
-- plan SCAN variants diyor: her satır okunuyor
CREATE INDEX idx_var_chrom_pos ON variants(chrom, pos);
SELECT count(*) FROM variants WHERE chrom = 'chr17' AND pos BETWEEN 7661779 AND 7687538;
-- plan artık SEARCH ... USING (COVERING) INDEX diyor; "Run Time" satırlarını karşılaştır
~~~

@ex
**Önce terminal, daha zor.** Bir SQLite ve bir DuckDB veritabanının kabuktan eksiksiz, yeniden yüklenebilir yedeğini al ve her birini yeni bir dosyaya nasıl geri yükleyeceğini göster.
@hint
SQLite: §.dump§, şemayı ve veriyi yeniden oluşturan SQL yazar. DuckDB: §EXPORT DATABASE 'dir' (FORMAT parquet)§ şemayı ve tablo başına bir Parquet dosyası yazar; §IMPORT DATABASE 'dir'§ geri yükler.
@sol
~~~bash
# SQLite: düz SQL metni, incelemesi kolay, iyi sıkışır
sqlite3 lims.db .dump | gzip > lims_backup.sql.gz
gunzip -c lims_backup.sql.gz | sqlite3 lims_restored.db
sqlite3 lims_restored.db "SELECT count(*) FROM samples;"

# DuckDB: şema + Parquet dosyaları
duckdb analysis.duckdb -c "EXPORT DATABASE 'backup_2026' (FORMAT parquet)"
duckdb restored.duckdb -c "IMPORT DATABASE 'backup_2026'"
~~~
Bir program yazarken veritabanı dosyasını kopyalamak bozuk bir kopya verebilir; bu komutlar tutarlı bir anlık görüntü üretir. Yalnızca yedeği değil, geri yüklemeyi de mutlaka test et.

@project
PostgreSQL'de (ya da SQLite'ta) hayali bir dizileme çekirdeği için küçük, LIMS tarzı bir veritabanı kur: anahtarları ve kısıtlarıyla denekler, örnekler, kütüphaneler, çalışmalar ve QC metrikleri, artı üretilmiş 1 000 satır veri. On raporlama sorgusu yaz, §EXPLAIN§'in faydalı olduğunu gösterdiği yerlere index ekle ve önce/sonra sürelerini belgele. Sonra tabloları bölümlenmiş Parquet olarak dışa aktar ve aynı raporları DuckDB'de çalıştırıp hızı karşılaştır.

@res book | Use The Index, Luke! (Markus Winand) | https://use-the-index-luke.com/ | Tüm büyük veritabanları için index'ler ve sorgu performansı üzerine ücretsiz kitap.
@res docs | PostgreSQL: Using EXPLAIN | https://www.postgresql.org/docs/current/using-explain.html | Planlar ve satır tahminleri nasıl okunur.
@res docs | SQLite: Query planning | https://www.sqlite.org/queryplanner.html | SQLite'ın index'leri nasıl kullandığı, şemalarla.
@res docs | DuckDB: Partitioned writes and hive partitioning | https://duckdb.org/docs/stable/data/partitioning/hive_partitioning | Parquet üzerinde bölüm budama.
@res book | Designing Data-Intensive Applications (Martin Kleppmann) | https://dataintensive.net/ | 3. bölüm satır ve sütun tabanlı depolamayı ve index'leri anlatır.
@res video | CMU Database Group lectures | https://www.youtube.com/@CMUDatabaseGroup | Veritabanlarının içeride nasıl çalıştığı üzerine tam üniversite dersleri: depolama, index'ler, sorgu yürütme.
@res blog | DuckDB blog | https://duckdb.org/news/ | Sütun tabanlı yürütme, Parquet ve yeni SQL özellikleri üzerine derinlemesine yazılar.

@check Birincil anahtar, yabancı anahtar ve kontrollerle tablolar tasarlarım
@check §EXPLAIN ANALYZE§ çıktısını okur ve satır patlamalarını fark ederim
@check Bir index'in ne zaman işe yarayıp ne zaman yaramadığını bilirim
@check Analitik veriyi bir filtre sütununa göre bölümlerim
@check Bir hiyerarşi için özyinelemeli CTE yazarım
@check OLTP ve OLAP sistemleri arasındaki farkı açıklarım
@check sqlite3 kabuğunda sorguları zamanlar ve planları gösteririm
@check SQLite ve DuckDB veritabanlarını terminalden yedekler ve geri yüklerim
`
}
});
