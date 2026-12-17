S2S.tr({
id: "etl",
title: "ETL/ELT pipeline'ları",
blurb: "Veriyi kaynaklardan temiz, doğrulanmış tablolara düzenli olarak taşı; bir işi yeniden çalıştırmak asla satırları çoğaltmasın ya da kaybetmesin.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal Extract, transform ve load adımlarını ve ETL ile ELT arasındaki farkı açıklamak
@goal Bir kaynağı okuyan, temizleyen ve Parquet yazan küçük bir Python işi yazmak
@goal Bir işi idempotent yapmak: iki kez çalıştırmak, bir kez çalıştırmakla aynı sonucu versin
@goal Bir çıktı için CSV, Parquet ve veritabanı tablosu arasında seçim yapmak
@goal Hatalar sonradan teşhis edilebilsin diye bir işin ne yaptığını loglamak

## ETL ne demek
Neredeyse her veri işinin üç adımı vardır:
1. **Extract** (çıkar): veriyi bir kaynaktan oku (bir API, bir CSV dışa aktarımı, bir LIMS veritabanı, bir sekanslama run klasörü).
2. **Transform** (dönüştür): tipleri düzelt, sütunları yeniden adlandır, tekrarları at, referans verilerle birleştir, türetilmiş alanları hesapla.
3. **Load** (yükle): sonucu başkalarının sorgulayabileceği bir yere yaz (Parquet dosyaları, PostgreSQL, bir veri ambarı).

**ETL**'de yüklemeden önce dönüştürürsün. **ELT**'de önce ham veriyi yüklersin, sonra ambarın içinde SQL ile dönüştürürsün (dbt böyle çalışır). Ham veri saklandığı ve mantık değiştiğinde dönüşümler yeniden çalıştırılabildiği için analitikte varsayılan yaklaşım ELT oldu.

¦ ¦ ETL ¦ ELT
¦ Dönüşümler nerede çalışır ¦ Python/Spark işinde ¦ ambarın içinde (SQL)
¦ Ham veri saklanır mı? ¦ çoğu zaman hayır ¦ evet, bir "raw" katmanında
¦ Tipik araçlar ¦ Python, pandas, Spark ¦ Fivetran/Airbyte + dbt + ambar
¦ Uygun olduğu yer ¦ SQL dışı ağır işlemler, dosyalar ¦ analitik tablolar, çok sayıda kullanıcı

## Düz Python ile ilk iş
~~~python
# etl_samples.py: ham LIMS dışa aktarımı -> temiz Parquet
import logging
from pathlib import Path
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("etl")

RAW = Path("data/raw/lims_export.csv")
OUT = Path("data/clean/samples.parquet")

def extract(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path, dtype=str)          # önce her şeyi metin olarak oku
    log.info("extracted %d rows from %s", len(df), path)
    return df

def transform(df: pd.DataFrame) -> pd.DataFrame:
    df = df.rename(columns=str.lower).rename(columns={"sample id": "sample_id"})
    df["sample_id"] = df["sample_id"].str.strip().str.upper()
    df["collected"] = pd.to_datetime(df["collected"], errors="coerce")
    df["rin"] = pd.to_numeric(df["rin"], errors="coerce")
    df = df.dropna(subset=["sample_id"]).drop_duplicates("sample_id", keep="last")
    return df

def load(df: pd.DataFrame, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    df.to_parquet(tmp, index=False)            # önce geçici dosyaya yaz...
    tmp.replace(path)                          # ...sonra atomik olarak yer değiştir
    log.info("loaded %d rows to %s", len(df), path)

if __name__ == "__main__":
    load(transform(extract(RAW)), OUT)
~~~
Üç küçük fonksiyonu test etmek ve hata ayıklamak, tek uzun bir betikten daha kolaydır. Önce §dtype=str§ ile okuyup sonra açıkça dönüştürmek, pandas'ın yanlış tahmin etmesini önler (örneğin §00123§ gibi örnek ID'lerini 123 sayısına çevirmesini).

## İdempotentlik: en önemli özellik
Bir iş, aynı girdiyle yeniden çalıştırıldığında aynı çıktıyı veriyorsa **idempotent**tir. İşler sürekli çöker ve yeniden çalıştırılır; yeniden çalıştırma aynı satırları tekrar ekliyorsa sayıların sessizce ikiye katlanır.
- Ekleme (append) yerine çıktının tamamının (ya da bir bölümünün) üzerine yaz.
- Geçici bir dosyaya yaz, sonra yeniden adlandır: okuyanlar yarım yazılmış bir dosya görmez.
- Yüklemeden önce doğal bir anahtara (§sample_id§) göre tekrarları temizle.
- Veritabanlarında §INSERT ... ON CONFLICT DO UPDATE§ ("upsert") ya da §MERGE§ kullan.

!> En yaygın ETL hatası, bir hatadan sonra yeniden çalıştırılan bir işin içindeki §df.to_csv("out.csv", mode="a")§ satırıdır. Her zaman sor: bu iki kez çalışırsa ne olur?

## Neden Parquet
¦ Format ¦ Güçlü yanları ¦ Zayıf yanları
¦ CSV ¦ insan okuyabilir, evrensel ¦ tip yok, yavaş, belirsiz tırnaklama ve kodlamalar
¦ Parquet ¦ sütunsal, tipli, sıkıştırılmış, filtrelemesi hızlı ¦ insan okuyamaz
¦ JSON Lines ¦ iç içe kayıtlar, akış ¦ büyük, tipler yine gevşek
¦ Veritabanı tablosu ¦ eşzamanlı erişim, kısıtlar ¦ sunucu gerekir (SQLite/DuckDB hariç)

Parquet her sütunu tipiyle birlikte bir arada saklar; bu yüzden 50 sütunlu bir dosyanın üç sütununu okumak yalnızca o üçünü okur. 1 GB'lık bir CSV, Parquet olarak çoğu zaman 100–200 MB'tır.
~~~python
pd.read_parquet("data/clean/samples.parquet", columns=["sample_id", "rin"])
~~~

## Loglama ve çıkış kodları
Ne olduğunu (giren satırlar, çıkan satırlar, atılan satırlar ve nedeni) §print§ ile değil §logging§ ile yazdır. Beklenmedik hatalar betiği çökertsin: sıfırdan farklı bir çıkış kodu, zamanlayıcının işin başarısız olduğunu anlamasının yoludur. İşin tamamını asla §try: ... except: pass§ içine sarma.

## Terminalden çalıştır ve incele
Yalnızca bir editördeki düğmeye basarak çalıştırabildiğin bir iş henüz gerçek bir iş değildir. Onu kabuktan çalıştır, çıkış kodunu kontrol et ve çıktıya DuckDB komut satırı aracıyla bak; bu araç CSV ve Parquet dosyalarını Python'a yüklemeden doğrudan sorgular:
~~~bash
python etl_samples.py; echo "exit code: $?"      # 0 = başarılı
duckdb -c "DESCRIBE SELECT * FROM 'data/clean/samples.parquet'"     # sütunlar ve tipler
duckdb -c "SELECT count(*), count(DISTINCT sample_id) FROM 'data/clean/samples.parquet'"
duckdb -c "SELECT * FROM 'data/raw/lims_export.csv' LIMIT 5"        # ham dosyaya göz at
~~~
CLI'ı DuckDB web sitesinden (tek bir dosya) ya da paket yöneticinle kur. Aynı sorgular §duckdb§'nin etkileşimli kabuğunda da çalışır; çıkmak için §.quit§ yaz.

@ex
İşin her günün dışa aktarımını §all_samples.csv§ dosyasına ekliyor. Dün yarıda çöktü ve yeniden çalıştırdın. Ne yanlış gitti ve tasarımı nasıl düzeltirsin?
@hint
Çökmeden önce yazılan satırları, sonra yeniden çalıştırmanın onları tekrar yazdığını düşün.
@sol
Çökmeden önce yazılan satırlar tekrar yazıldı, yani çoğaldılar. Çözüm: işi idempotent yap. Ya her seferinde çıktının tamamını tüm ham dışa aktarımlardan yeniden oluştur (üzerine yaz), ya da her günü §samples/date=2026-12-15.parquet§ gibi kendi dosyasına yaz ve yalnızca o günün dosyasının üzerine yaz. §sample_id§'ye göre tekrarları temizle ve geçici dosya artı yeniden adlandırma ile yaz.

@ex
§orders.csv§ dosyasını oku, yalnızca §amount§ değeri pozitif olan satırları tut, §order_date§'i tarihe çevir ve §orders.parquet§ yaz. Kaç satır atıldığını logla.
@hint
§pd.to_numeric(..., errors="coerce")§ hatalı değerleri NaN yapar; filtrelemeden önceki ve sonraki uzunlukları karşılaştır.
@sol
~~~python
import logging, pandas as pd
logging.basicConfig(level=logging.INFO)
df = pd.read_csv("orders.csv", dtype=str)
n0 = len(df)
df["amount"] = pd.to_numeric(df["amount"], errors="coerce")
df["order_date"] = pd.to_datetime(df["order_date"], errors="coerce")
df = df[(df["amount"] > 0) & df["order_date"].notna()]
logging.info("dropped %d of %d rows", n0 - len(df), n0)
df.to_parquet("orders.parquet", index=False)
~~~

@ex
Aynı tablonun CSV ve Parquet olarak diskteki boyutunu ve okuma süresini karşılaştır.
@hint
§os.path.getsize§ ve §time.perf_counter()§; §numpy.random§ ile bir milyon satırlık tablo oluştur.
@sol
~~~python
import os, time, numpy as np, pandas as pd
df = pd.DataFrame({"id": np.arange(1_000_000),
                   "x": np.random.rand(1_000_000),
                   "grp": np.random.choice(list("ABCD"), 1_000_000)})
df.to_csv("t.csv", index=False); df.to_parquet("t.parquet", index=False)
for f in ["t.csv", "t.parquet"]:
    t = time.perf_counter(); pd.read_csv(f) if f.endswith("csv") else pd.read_parquet(f)
    print(f, os.path.getsize(f) // 1024, "KB", round(time.perf_counter() - t, 2), "s")
~~~

@ex
**Terminalde:** işinin idempotent olduğunu kanıtla. Kabuktan iki kez çalıştır ve satır sayısının ve farklı anahtar sayısının aynı kaldığını göster.
@hint
Çalıştırmayı bir §duckdb -c§ sayım sorgusuyla zincirle, iki kez. §&&§ bir sonraki komutu yalnızca önceki başarılı olduysa çalıştırır.
@sol
~~~bash
python etl_samples.py && duckdb -c "SELECT count(*) AS rows, count(DISTINCT sample_id) AS keys FROM 'data/clean/samples.parquet'"
python etl_samples.py && duckdb -c "SELECT count(*) AS rows, count(DISTINCT sample_id) AS keys FROM 'data/clean/samples.parquet'"
~~~
İki çalıştırma da aynı sayıları yazdırmalı ve §rows§, §keys§'e eşit olmalı (örnek başına bir satır). İkinci çalıştırma daha fazla satır gösteriyorsa iş bir yerde ekleme yapıyordur.

@ex
**Terminalde:** herhangi bir dönüşüm yazmadan önce ham dışa aktarım §data/raw/lims_export.csv§ dosyasının profilini çıkar: kaç satır var, hangi tissue değerleri ne sıklıkla geçiyor ve kaç satırda örnek ID'si boş? Tırnaklama basit kalsın diye DuckDB CLI'ı bir here-document ile kullan.
@hint
§duckdb <<'SQL' ... SQL§ birden çok ifadeyi standart girdiden gönderir. Boşluk içeren sütun adları SQL'de çift tırnak ister: §"sample id"§. §GROUP BY ALL§, toplanmayan tüm sütunlara göre gruplar.
@sol
~~~bash
duckdb <<'SQL'
SELECT count(*) AS n_rows FROM 'data/raw/lims_export.csv';
SELECT tissue, count(*) AS n FROM 'data/raw/lims_export.csv' GROUP BY ALL ORDER BY n DESC;
SELECT count(*) AS empty_ids FROM 'data/raw/lims_export.csv'
WHERE "sample id" IS NULL OR trim("sample id") = '';
SQL
~~~
Çıktı, tek satır pandas yazmadan önce hangi temizlik kurallarına ihtiyacın olduğunu söyler (örneğin "Liver", "liver " ve "lvr" değerlerinin hepsinin görünmesi).

@project
Güncellenen herkese açık bir veri seti seç (örneğin bir halk sağlığı ya da hava durumu portalından günlük bir CSV). Dosyayı indiren, tipleri temizleyen, bir anahtara göre tekrarları temizleyen ve Parquet'i atomik olarak yazan, ayrı §extract§, §transform§ ve §load§ fonksiyonları olan §etl.py§ yaz. İki kez çalıştır ve README'nde satır sayısının değişmediğini kanıtla. Giren, atılan ve çıkan satırları logla.

@res course | Data Engineering Zoomcamp (DataTalksClub) | https://github.com/DataTalksClub/data-engineering-zoomcamp | Ücretsiz, projeye dayalı kurs; 1–2. modüller veri alma ve orkestrasyonu kapsar.
@res docs | pandas IO tools | https://pandas.pydata.org/docs/user_guide/io.html | CSV, Parquet ve SQL okuma-yazma, tüm seçenekleriyle.
@res docs | Apache Parquet overview | https://parquet.apache.org/docs/overview/ | Sütunsal formatın nasıl düzenlendiği.
@res docs | Data Engineering Wiki | https://dataengineering.wiki/ | Bu konudaki kavram ve araçların topluluk tarafından yazılmış tanımları.
@res blog | How to make data pipelines idempotent (Start Data Engineering) | https://www.startdataengineering.com/post/why-how-idempotent-data-pipeline/ | Güvenli yeniden çalıştırma için örnekli kalıplar: overwrite, delete-insert, merge.
@res video | DataTalksClub on YouTube | https://www.youtube.com/@DataTalksClub | Kayıtlı Zoomcamp dersleri ve atölyeleri; kursla birlikte 1. modül videolarını izle.
@res book | The Data Engineering Cookbook (Andreas Kretz) | https://github.com/andkret/Cookbook | Ücretsiz kitap: veri mühendisleri için kavramlar, araçlar ve öğrenme planları.
@res tool | DuckDB command-line client | https://duckdb.org/docs/stable/clients/cli/overview.html | CSV ve Parquet dosyalarını doğrudan terminalden sorgula.

@check ETL ile ELT farkını bir örnekle açıklayabiliyorum
@check İşlerim extract, transform ve load fonksiyonlarına bölünmüş
@check Çıktıları geçici dosya ve atomik yeniden adlandırma ile yazıyorum
@check İşim iki kez çalışırsa ne olacağını söyleyebiliyorum ve iş güvenli
@check Tipli tablo çıktıları için Parquet seçiyorum ve nedenini biliyorum
@check İşlerim satır sayılarını logluyor ve sıfırdan farklı çıkış koduyla açıkça başarısız oluyor
@check İşimi kabuktan çalıştırıp çıktısını DuckDB CLI ile inceliyorum
`,

intermediate: String.raw`
@time 8–10 saat
@goal Veriyi bir watermark ya da bölümler (partition) kullanarak artımlı yüklemek
@goal Veriyi kullanıcılara ulaşmadan önce şema kontrolleriyle doğrulamak
@goal Bir veritabanına ekleme yerine upsert ile yüklemek
@goal Kararsız kaynaklar için yeniden deneme (retry) mantığı yazmak
@goal Raw, staging ve clean katmanlarını ayırmak

## Tam ve artımlı yükleme
**Tam yükleme** (full load) her çalışmada her şeyi yeniden okur. Basittir, idempotenttir ve milyonlarca satıra kadar sorun yoktur. **Artımlı yükleme** (incremental load), son çalışmadan beri değişeni işler; bunun için bir **watermark** (önceden yüklenmiş en büyük §updated_at§) ya da bir **partition** (bir gün, bir sekanslama run'ı) kullanır.
~~~python
import duckdb
con = duckdb.connect("warehouse.duckdb")
con.execute("""CREATE TABLE IF NOT EXISTS orders (
    order_id INTEGER PRIMARY KEY, amount DOUBLE, updated_at TIMESTAMP)""")

# 1. watermark'ı oku
wm = con.execute("SELECT coalesce(max(updated_at), TIMESTAMP '1970-01-01') FROM orders").fetchone()[0]

# 2. kaynaktan yalnızca daha yeni satırları çıkar
new = con.execute("SELECT * FROM read_parquet('raw/orders/*.parquet') WHERE updated_at > ?", [wm]).df()

# 3. upsert: yeni anahtarları ekle, mevcutları güncelle
con.register("new_rows", new)
con.execute("""INSERT INTO orders SELECT order_id, amount, updated_at FROM new_rows
               ON CONFLICT (order_id) DO UPDATE SET
                 amount = excluded.amount, updated_at = excluded.updated_at""")
~~~
!> Watermark'lar, eski bir zaman damgasıyla geç gelen satırları ve kaynakta silinen satırları kaçırır. Küçük bir örtüşme penceresi (son günü yeniden oku) artı upsert kullan ve sapmaları yakalamak için periyodik bir tam yeniden yükleme planla.

¦ Strateji ¦ Ne zaman kullanılır ¦ Risk
¦ Tam yeniden yükleme ¦ küçük tablolar, boyut tabloları ¦ maliyet boyutla büyür
¦ Yalnızca ekleme ¦ değişmeyen olaylar (loglar, sensör okumaları) ¦ anahtar yoksa yeniden çalıştırmada tekrarlar
¦ Watermark + upsert ¦ güvenilir §updated_at§ olan değişebilir satırlar ¦ geç veri, kalıcı silmeler
¦ Partition üzerine yazma ¦ doğal olarak tarihe ya da run'a göre gruplanan veri ¦ doğru partition'ları yeniden çalıştırmak gerekir

## Katmanlar: raw, staging, clean
- **raw** (bronze): kaynağın birebir kopyası, asla düzenlenmez. Geçmişi yeniden oynatmanı sağlar.
- **staging** (silver): tipli, yeniden adlandırılmış, tekrarları temizlenmiş; kaynak başına bir tablo.
- **clean/marts** (gold): birleştirilmiş, iş kullanımına hazır, insanların sorguladığı tablolar.
Ham veriyi değiştirilemez tut; böylece aşağıdaki her tablo ondan yeniden oluşturulabilir.

## Yüklemeden önce doğrulama
Bir panoya ulaşan hatalı veri, başarısız bir işten çok daha pahalıdır. Şemayı ve kuralları kodda kontrol et. pandera, pandas (ve Polars) dataframe'lerini doğrular:
~~~python
import pandera.pandas as pa

schema = pa.DataFrameSchema({
    "sample_id": pa.Column(str, pa.Check.str_matches(r"^S\d{3}$"), unique=True),
    "rin": pa.Column(float, pa.Check.in_range(0, 10), nullable=True),
    "tissue": pa.Column(str, pa.Check.isin(["liver", "brain", "blood"])),
}, strict=True)                     # beklenmeyen ek sütunlarda başarısız ol

clean = schema.validate(df, lazy=True)   # lazy: tüm hataları bir kerede raporla
~~~
Diğer seçenekler: Great Expectations, Soda, dbt testleri (ambarın içinde) ya da çok küçük işler için düz §assert§ ifadeleri.

## Geri çekilmeli (backoff) yeniden denemeler
API'ler zaman aşımına uğrar ve hız sınırı uygular. Birkaç kez, her seferinde daha uzun bekleyerek ve yalnızca yeniden denemede başarılı olabilecek hatalar için yeniden dene.
~~~python
import time, requests

def get_json(url, tries=4):
    for attempt in range(tries):
        try:
            r = requests.get(url, timeout=30)
            if r.status_code in (429, 500, 502, 503, 504):
                raise requests.HTTPError(f"retryable {r.status_code}")
            r.raise_for_status()           # 429 dışındaki 4xx: yeniden deneme
            return r.json()
        except (requests.ConnectionError, requests.Timeout, requests.HTTPError):
            if attempt == tries - 1:
                raise
            time.sleep(2 ** attempt)       # 1, 2, 4 saniye
~~~
§tenacity§ kütüphanesi aynı davranışı bir dekoratör olarak sunar.

## Sabitler değil, yapılandırma
Yolları, tarihleri ve kimlik bilgilerini komut satırı argümanlarından ya da ortam değişkenlerinden oku, asla koda gömme. §--date 2026-12-15§ alan bir iş herhangi bir gün için yeniden çalıştırılabilir (backfill tam olarak budur).
~~~python
import argparse, os
p = argparse.ArgumentParser()
p.add_argument("--date", required=True)
args = p.parse_args()
db_url = os.environ["DB_URL"]       # sırlar koddan değil ortamdan gelir
~~~

@ex
Bir günlük veriyi yükleyen bir fonksiyon yaz: o günün satırlarını hedef tablodan silsin, sonra yeni satırları eklesin; hepsi tek bir transaction içinde.
@hint
DuckDB ve PostgreSQL §BEGIN; ... COMMIT;§ destekler. §WHERE event_date = ?§ ile sil.
@sol
~~~python
def load_day(con, df, day):
    con.register("incoming", df)
    con.execute("BEGIN TRANSACTION")
    try:
        con.execute("DELETE FROM events WHERE event_date = ?", [day])
        con.execute("INSERT INTO events SELECT * FROM incoming")
        con.execute("COMMIT")
    except Exception:
        con.execute("ROLLBACK")
        raise
~~~
Partition başına önce silip sonra eklemek idempotenttir: bir günü yeniden çalıştırmak onu değiştirir.

@ex
Başlangıç projene benzersiz bir anahtar, makul sayısal aralıklar ve izin verilen kategoriler isteyen bir pandera şeması ekle. Bir kontrol başarısız olduğunda iş de başarısız olsun.
@hint
§schema.validate(df, lazy=True)§ her hatayı listeleyen §SchemaErrors§ fırlatır; yukarı yayılmasına izin ver.
@sol
Anahtarda §unique=True§, sayılarda §pa.Check.in_range§ ve kategorilerde §pa.Check.isin§ olan bir §pa.DataFrameSchema§ tanımla; §load§'dan önce §transform§ içinde §schema.validate(df, lazy=True)§ çağır. Bir ham satırı geçersiz bir değere çevirip işin okunabilir bir hatayla sıfırdan farklı kodla çıktığını doğrulayarak test et.

@ex
Watermark işin 40 satırı kaçırdı. Bu satırların §updated_at§ değeri, geldikleri andaki watermark'tan iki saat daha eski. Açıkla ve düzelt.
@hint
Kaynak satırları orijinal zaman damgasıyla geç yazdı.
@sol
Bunlar geç gelen satırlardır. Bir örtüşme penceresini yeniden oku: §WHERE updated_at > watermark - INTERVAL 1 DAY§ ve yeniden okumayı güvenli kılmak için upsert'e güven. İsteğe bağlı olarak alım zamanını ayrıca izle (§_loaded_at§) ve haftalık tam satır sayısı mutabakatı ekle.

@ex
**Terminalde:** işin §--date YYYY-MM-DD§ alıyor. Son 7 günü en eskiden başlayarak backfill eden ve ilk başarısız günde açık bir mesajla duran bir Bash döngüsü yaz.
@hint
§seq 7 -1 1§ geriye doğru sayar. GNU §date -d "-3 day" +%F§ üç gün önceki tarihi yazdırır (macOS'ta: §date -v-3d +%F§). §||§ sağ tarafı yalnızca sol taraf başarısız olursa çalıştırır.
@sol
~~~bash
#!/usr/bin/env bash
set -euo pipefail
for i in $(seq 7 -1 1); do
  d=$(date -d "-$i day" +%F)            # macOS: d=$(date -v-"$i"d +%F)
  echo "loading $d"
  python etl.py --date "$d" || { echo "backfill failed on $d" >&2; exit 1; }
done
~~~
Her gün önce silip sonra ekleyerek yüklendiği için, hatayı düzelttikten sonra döngüyü yeniden çalıştırman yeterli.

@ex
**Terminalde:** §warehouse.duckdb§ içindeki §orders§ tablosunda tekrarlanan §order_id§ değerleri varsa ya da hiç satır yoksa başarısız olan (sıfırdan farklı çıkış kodu) §check_warehouse.sh§ betiğini yaz. Böylece bir zamanlayıcı her yüklemeden sonra onu çalıştırabilir.
@hint
§duckdb file.duckdb -noheader -list -c "..."§, §$(...)§ ile yakalayabileceğin çıplak bir değer yazdırır. Sayıları §[ "$n" -gt 0 ]§ ile karşılaştır.
@sol
~~~bash
#!/usr/bin/env bash
set -euo pipefail
db=warehouse.duckdb
q() { duckdb "$db" -noheader -list -c "$1"; }

rows=$(q "SELECT count(*) FROM orders")
dups=$(q "SELECT count(*) FROM (SELECT order_id FROM orders GROUP BY order_id HAVING count(*) > 1)")

[ "$rows" -gt 0 ] || { echo "orders is empty" >&2; exit 1; }
[ "$dups" -eq 0 ] || { echo "$dups duplicated order_id values" >&2; exit 1; }
echo "ok: $rows rows, no duplicate keys"
~~~
§bash check_warehouse.sh && echo passed§ olarak çalıştır. Aynı kontroller ileride dbt testlerine dönüşür (veri modelleme konusuna bak).

@project
Başlangıç projeni üç katmana genişlet (§raw/§, §staging/§ ve bir DuckDB §warehouse.duckdb§). Örtüşme pencereli ve upsert'li artımlı yükleme, staging ile ambar arasında bir pandera şeması, indirme için yeniden denemeler ve herhangi bir günün yeniden çalıştırılabilmesi için bir §--date§ argümanı ekle. README'de son 7 günün backfill'ini belgele.

@res docs | pandera documentation | https://pandera.readthedocs.io/en/stable/ | Dataframe'ler için şemalar, kontroller ve lazy doğrulama.
@res docs | DuckDB: INSERT and ON CONFLICT | https://duckdb.org/docs/stable/sql/statements/insert.html | Burada kullanılan yerel ambarda upsert'ler.
@res course | Data Engineering Zoomcamp: workflow orchestration | https://github.com/DataTalksClub/data-engineering-zoomcamp/tree/main/02-workflow-orchestration | Bir orkestratörle artımlı yüklemeler ve backfill'ler.
@res docs | tenacity (retrying library) | https://tenacity.readthedocs.io/en/latest/ | Backoff ve durma koşullu yeniden deneme dekoratörleri.
@res docs | Databricks: medallion architecture | https://www.databricks.com/glossary/medallion-architecture | Bronze, silver ve gold katmanlarının açıklaması.
@res blog | What are the types of data quality checks? (Start Data Engineering) | https://www.startdataengineering.com/post/types-of-dq-checks/ | Hangi kontrolleri pipeline'ın neresinde çalıştırmalı.
@res book | Patterns of Data Engineering (Simon Späti) | https://www.dedp.online/ | Tekrarlayan veri mühendisliği kalıpları ve ne zaman kullanılacakları üzerine ücretsiz çevrimiçi kitap.

@check Tam, ekleme, watermark ve partition yüklemeleri arasında seçim yapabiliyorum
@check Tek bir transaction içinde upsert ya da önce silip sonra ekleme uyguluyorum
@check Ham veriyi değiştirilemez tutuyor ve aşağıdaki tabloları ondan yeniden oluşturuyorum
@check İşim veriyi bir şemayla doğruluyor ve ihlallerde başarısız oluyor
@check Yalnızca yeniden denenebilir hataları, backoff ile yeniden deniyorum
@check İşim çalışma tarihini argüman olarak alıyor ve backfill yapabiliyor
@check Geç gelen verinin basit watermark'ları neden bozduğunu biliyorum
@check Kabuktan bir tarih aralığını backfill ediyor ve ilk hatada duruyorum
`,

advanced: String.raw`
@time 10–12 saat
@goal İşleri bir orkestratörle (Airflow, Dagster ya da Prefect) bir DAG olarak düzenlemek
@goal Backfill, yeniden deneme, uyarı ve veri tazeliği için tasarlamak
@goal Belleğe sığmayan veriyi DuckDB, Polars ya da Spark ile işlemek
@goal Veritabanlarından değişiklikleri yakalamak (CDC) ve teslim garantileri üzerine akıl yürütmek
@goal Pipeline'ları veri kalitesi ve tazelik kontrolleriyle izlemek

## Orkestratörler ne ekler
Bir cron işi bir komutu bir saatte çalıştırır. Bir orkestratör ayrıca **bağımlılıkları** (B, A'dan sonra çalışır), **yeniden denemeleri**, geçmiş tarihler için **backfill'leri**, görev başına **logları**, **uyarıları** ve neyin çalıştığını gösteren bir arayüzü bilir.

¦ Araç ¦ Temel fikir ¦ Notlar
¦ Apache Airflow ¦ veri aralığına göre zamanlanan görev DAG'ları ¦ iş ilanlarında en yaygın olanı; Airflow 3 2025'te çıktı
¦ Dagster ¦ görevler değil, yazılımla tanımlanmış **asset**'ler (tablolar) ¦ güçlü lineage, test ve partition'lar
¦ Prefect ¦ flow ve task olarak Python fonksiyonları ¦ hafif, başlaması kolay
¦ Nextflow / Snakemake ¦ dosya tabanlı bilimsel iş akışları ¦ biyoinformatik için mükemmel, SaaS kaynakları için daha az

TaskFlow API'siyle bir Airflow DAG'ı:
~~~python
from datetime import datetime, timedelta
from airflow.sdk import dag, task

@dag(schedule="@daily", start_date=datetime(2026, 1, 1), catchup=False,
     default_args={"retries": 3, "retry_delay": timedelta(minutes=5)})
def orders_pipeline():

    @task
    def extract(ds=None):            # ds = mantıksal tarih, örn. "2026-12-15"
        return f"raw/orders/date={ds}.parquet"

    @task
    def transform(path: str) -> str:
        ...                           # doğrula ve staging'e yaz
        return path.replace("raw", "staging")

    @task
    def load(path: str):
        ...                           # bu partition için önce sil sonra ekle

    load(transform(extract()))

orders_pipeline()
~~~
Aynı fikir Dagster'da; burada adımları değil, istediğin tabloları tanımlarsın:
~~~python
import dagster as dg

@dg.asset
def raw_orders() -> None: ...

@dg.asset(deps=[raw_orders])
def clean_orders() -> None: ...
~~~
> Her görev "bugün" yerine kendi **mantıksal tarihini** (veri aralığını) kullanmalı. Geçen Mart'ın backfill'inin geçen Mart'ın verisini üretmesini sağlayan budur.

!> Büyük veriyi görevler arasında orkestratör üzerinden geçirme (Airflow XCom onu metadata veritabanında saklar). Yolları ya da tablo adlarını geçir; veriyi depolamada tut.

## Backfill'ler ve yeniden çalıştırmalar
- Her şeyi yeniden çalıştırdığın birime göre (gün, run ID) bölümle.
- Bir görev yalnızca kendi partition'ının girdisini okumalı ve yalnızca kendi partition'ının çıktısının üzerine yazmalı.
- Airflow: §airflow backfill create --dag-id orders_pipeline --from-date 2026-03-01 --to-date 2026-03-31§ (Airflow 3 sözdizimi; eski sürümler §airflow dags backfill§ kullanıyordu).
- Kaynakları aşırı yüklememek için backfill sırasında eşzamanlılığı sınırla.

## Belleğe sığmayan veri
¦ Araç ¦ Model ¦ İdeal kullanım
¦ DuckDB ¦ süreç içi SQL motoru, Parquet/CSV'den akışla okur ¦ tek makinede yüzlerce GB'a kadar
¦ Polars ¦ lazy sorgu optimizasyonlu DataFrame API'si ¦ Python'da hızlı tek makine dönüşümleri
¦ Apache Spark ¦ dağıtık küme motoru ¦ terabaytlar, çok sayıda makine
~~~python
import polars as pl
(pl.scan_parquet("raw/events/*.parquet")        # lazy: henüz hiçbir şey okunmadı
   .filter(pl.col("status") == "ok")
   .group_by("sample_id").agg(pl.len().alias("n"))
   .sink_parquet("staging/event_counts.parquet"))  # diske akışla yazar
~~~
Motorların ihtiyaç duymadığı klasörleri atlayabilmesi için dosyaları Hive tarzı klasörlerle tarihe göre bölümle (§date=2026-12-15/part-0.parquet§).

## Değişiklik yakalama ve teslim garantileri
**CDC** (change data capture), §updated_at§ ile yoklamak yerine eklemeleri, güncellemeleri ve silmeleri akış halinde almak için bir veritabanının değişiklik günlüğünü okur (örneğin Debezium aracılığıyla PostgreSQL mantıksal replikasyonu). Silmeleri yakalar ve neredeyse gerçek zamanlıdır.
- **At-most-once**: bir mesaj kaybolabilir, asla çoğalmaz.
- **At-least-once**: asla kaybolmaz, çoğalabilir (olağan varsayılan).
- **Exactly-once** etkisi: at-least-once teslim artı idempotent, anahtarlı yazmalar. Buna göre tasarla.

## Gözlemlenebilirlik
- **Tazelik**: en yeni satır beklenenden eskiyse uyar.
- **Hacim**: bugünün satır sayısı olağan aralıktan çok uzaksa uyar.
- **Şema**: sütunlar ortaya çıktığında, kaybolduğunda ya da tip değiştirdiğinde uyar.
- **Lineage**: bozuk bir kaynaktan hangi aşağı akış tablolarının etkilendiğini bil (Dagster ve OpenLineage bunu yapar).

@ex
"§datetime.now()§ kullanarak dün gece yarısından beri her şeyi işle" diyen bir görevi backfill için güvenli olacak şekilde yeniden yaz.
@hint
Duvar saati zamanını görevin mantıksal tarihiyle ya da veri aralığıyla değiştir.
@sol
Partition tarihini parametre olarak al (Airflow §ds§ ya da §data_interval_start§, Dagster partition anahtarı ya da bir §--date§ argümanı), yalnızca §raw/date={ds}/§ oku ve yalnızca §staging/date={ds}/§ üzerine yaz. Böylece 2026-03-05 için bir çalıştırma, ne zaman çalışırsa çalışsın hep aynı sonucu üretir.

@ex
Kaynağın at-least-once teslim ediyor ve tekrarlanan olaylar görüyorsun. Son tabloyu nasıl doğru yaparsın?
@hint
Olay başına benzersiz bir anahtar bul ya da oluştur ve yükleme sırasında ona göre tekrarları temizle.
@sol
Olayın doğal anahtarını kullan (bir olay ID'si ya da kaynak, anahtar alanlar ve zaman damgasının hash'i) ve bir upsert ile ya da SQL'de §QUALIFY row_number() OVER (PARTITION BY event_id ORDER BY _loaded_at DESC) = 1§ ile yükle. Teslim at-least-once kalır; yazma idempotent olur ve bu da exactly-once bir sonuç verir.

@ex
§orders§ içindeki en yeni §updated_at§ 26 saatten eskiyse başarısız olan bir tazelik kontrolü yaz.
@hint
§max(updated_at)§ değerini §now() - INTERVAL 26 HOUR§ ile karşılaştır ve eskiyse hata fırlat.
@sol
~~~python
import duckdb
con = duckdb.connect("warehouse.duckdb")
stale = con.execute("""SELECT max(updated_at) < now() - INTERVAL 26 HOUR FROM orders""").fetchone()[0]
if stale:
    raise RuntimeError("orders is stale: no updates in the last 26 hours")
~~~
dbt'de aynı kontrol, bir source üzerindeki §freshness§ bloğudur.

@ex
**Terminalde:** §orders_pipeline§ DAG'ını web arayüzü olmadan yerelde çalıştır. DAG'ları listele, 2026-12-15 için tek bir görevi kendi başına çalıştır, sonra o tarih için tüm DAG'ı çalıştır.
@hint
§airflow standalone§ yerel bir örnek başlatır (giriş bilgilerini yazdırır). §airflow dags test§ tüm DAG'ı terminalinde bir kez çalıştırır; §airflow tasks test§ durum kaydetmeden tek bir görevi çalıştırır, geliştirme sırasında idealdir.
@sol
~~~bash
export AIRFLOW_HOME=~/airflow          # yapılandırma, loglar ve dags/ burada
cp orders_pipeline.py ~/airflow/dags/
airflow dags list | grep orders_pipeline
airflow tasks test orders_pipeline extract 2026-12-15
airflow dags test orders_pipeline 2026-12-15
~~~
Terminalde yazdırılan görev loglarını oku. §dags list§ DAG'ını göstermiyorsa §airflow dags list-import-errors§ çalıştır: dosyadaki bir sözdizimi ya da import hatası olağan nedendir.

@ex
**Terminalde:** DuckDB CLI ile tarihe göre bölümlenmiş Parquet olarak 50 milyon sentetik olay üret, sonra 1 GB bellek sınırıyla Aralık ayı için örnek başına olayları say. Her iki adımın süresini ölç.
@hint
§range(n)§ satır üretir; §COPY ... TO 'dir' (FORMAT parquet, PARTITION_BY (date))§ Hive klasörleri yazar; §SET memory_limit = '1GB'§ DuckDB'yi daha fazla RAM kullanmak yerine diske taşmaya zorlar. Komutların başına §time§ ekle.
@sol
~~~bash
time duckdb -c "
COPY (
  SELECT range AS event_id,
         'S' || lpad((range % 1000)::VARCHAR, 4, '0') AS sample_id,
         DATE '2026-11-15' + (range % 30)::INTEGER AS date
  FROM range(50000000)
) TO 'raw/events' (FORMAT parquet, PARTITION_BY (date));"

ls raw/events | head -3                      # date=2026-11-15 ... klasörleri

time duckdb -c "
SET memory_limit = '1GB';
COPY (
  SELECT sample_id, count(*) AS n
  FROM read_parquet('raw/events/*/*.parquet', hive_partitioning = true)
  WHERE date >= DATE '2026-12-01'
  GROUP BY ALL
) TO 'staging/event_counts_dec.parquet' (FORMAT parquet);"
~~~
Partition sütunu üzerindeki filtre, DuckDB'nin Kasım klasörlerini tamamen atlamasını sağlar; sorgunun başına §EXPLAIN ANALYZE§ ekleyerek bunu doğrulayabilirsin.

@project
Orta seviye pipeline'ını bir orkestratörün altına koy (Dagster ya da Airflow, yerelde Docker ya da §dagster dev§ ile). Günlük partition'lar, backoff'lu yeniden denemeler, 30 günlük bir backfill, bir tazelik kontrolü ve çalışmayı başarısız kılan bir satır sayısı anomali kontrolü. RAM'den büyük verilerde çalışsın diye Polars ya da DuckDB kullan (kanıtlamak için 50 milyon sentetik satır üret). README'ye bir mimari diyagramı ve bir "şu olursa ne olur..." bölümü (kaynak çöktü, geç veri, şema değişikliği) yaz.

@res docs | Apache Airflow documentation | https://airflow.apache.org/docs/apache-airflow/stable/index.html | Kavramlar, TaskFlow API'si, backfill'ler ve en iyi uygulamalar.
@res docs | Dagster documentation | https://docs.dagster.io/ | Asset'ler, partition'lar, zamanlamalar ve asset kontrolleri.
@res docs | Prefect documentation | https://docs.prefect.io/ | Düz Python'da flow'lar, task'lar, yeniden denemeler ve dağıtımlar.
@res docs | Polars user guide: lazy API | https://docs.pola.rs/user-guide/lazy/ | Sorgu optimizasyonu ve belleğe sığmayan verinin akışla işlenmesi.
@res book | Designing Data-Intensive Applications (Kleppmann) | https://dataintensive.net/ | Toplu (batch) ve akış işleme ile teslim garantileri üzerine bölümler.
@res docs | Debezium documentation | https://debezium.io/documentation/ | PostgreSQL, MySQL ve diğerlerinden değişiklik yakalama.
@res book | Data Pipelines with Apache Airflow, 2nd ed. (Manning) | https://www.manning.com/books/data-pipelines-with-apache-airflow-second-edition | Airflow pipeline'ları kurma ve test etme üzerine kitap uzunluğunda rehber.
@res blog | Astronomer Learn guides | https://www.astronomer.io/docs/learn | Pratik Airflow yazıları: backfill'ler, test, dinamik görevler.

@check Bir orkestratörde bağımlılıkları ve yeniden denemeleri olan bir DAG kurup çalıştırabiliyorum
@check Görevlerim mantıksal tarihi kullanıyor ve backfill için güvenli
@check Görevler arasında büyük veri değil, referans geçiriyorum
@check Belleğe sığmayan veriyi DuckDB ya da Polars ile lazy olarak işliyorum
@check At-least-once teslimi ve idempotent yazmaların tekrarları nasıl düzelttiğini açıklayabiliyorum
@check CDC'nin ne olduğunu ve yoklamaya göre ne zaman tercih edileceğini açıklayabiliyorum
@check Pipeline'ımda beni uyaran tazelik ve hacim kontrolleri var
@check DAG'ları ve tekil görevleri zamanlamadan önce komut satırından test ediyorum
`
}
});
