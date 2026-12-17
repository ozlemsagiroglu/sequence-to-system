S2S.topic({
id: "etl",
title: "ETL/ELT pipelines",
blurb: "Move data from sources into clean, validated tables on a schedule, so that re-running a job never duplicates or loses rows.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Explain extract, transform and load, and the difference between ETL and ELT
@goal Write a small Python job that reads a source, cleans it and writes Parquet
@goal Make a job idempotent: running it twice gives the same result as running it once
@goal Choose between CSV, Parquet and a database table for a given output
@goal Log what a job did so failures can be diagnosed later

## What ETL means
Almost every data job has three steps:
1. **Extract**: read data from a source (an API, a CSV export, a LIMS database, a sequencing run folder).
2. **Transform**: fix types, rename columns, drop duplicates, join reference data, compute derived fields.
3. **Load**: write the result somewhere others can query it (Parquet files, PostgreSQL, a warehouse).

In **ETL** you transform before loading. In **ELT** you load the raw data first, then transform inside the warehouse with SQL (this is how dbt works). ELT has become the default for analytics because raw data is kept and transformations can be re-run when logic changes.

¦ ¦ ETL ¦ ELT
¦ Where transforms run ¦ in your Python/Spark job ¦ inside the warehouse (SQL)
¦ Raw data kept? ¦ often not ¦ yes, in a "raw" layer
¦ Typical tools ¦ Python, pandas, Spark ¦ Fivetran/Airbyte + dbt + warehouse
¦ Good for ¦ heavy non-SQL processing, files ¦ analytics tables, many consumers

## A first job in plain Python
~~~python
# etl_samples.py: raw LIMS export -> clean Parquet
import logging
from pathlib import Path
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("etl")

RAW = Path("data/raw/lims_export.csv")
OUT = Path("data/clean/samples.parquet")

def extract(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path, dtype=str)          # read everything as text first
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
    df.to_parquet(tmp, index=False)            # write to a temp file...
    tmp.replace(path)                          # ...then swap atomically
    log.info("loaded %d rows to %s", len(df), path)

if __name__ == "__main__":
    load(transform(extract(RAW)), OUT)
~~~
Three small functions are easier to test and debug than one long script. Reading as §dtype=str§ first and converting explicitly avoids pandas guessing wrong (for example, turning sample IDs like §00123§ into the number 123).

## Idempotency: the most important property
A job is **idempotent** if running it again with the same input gives the same output. Jobs fail and get re-run all the time; if a re-run appends the same rows again, your counts silently double.
- Overwrite the whole output (or one partition of it) instead of appending.
- Write to a temporary file, then rename: readers never see a half-written file.
- Deduplicate on a natural key (§sample_id§) before loading.
- In databases, use §INSERT ... ON CONFLICT DO UPDATE§ (an "upsert") or §MERGE§.

!> The most common ETL bug is §df.to_csv("out.csv", mode="a")§ inside a job that is re-run after a failure. Always ask: what happens if this runs twice?

## Why Parquet
¦ Format ¦ Strengths ¦ Weaknesses
¦ CSV ¦ human-readable, universal ¦ no types, slow, ambiguous quoting and encodings
¦ Parquet ¦ columnar, typed, compressed, fast to filter ¦ not human-readable
¦ JSON Lines ¦ nested records, streaming ¦ large, types still loose
¦ Database table ¦ concurrent access, constraints ¦ needs a server (except SQLite/DuckDB)

Parquet stores each column together with its type, so reading three columns of a 50-column file reads only those three. A 1 GB CSV is often 100–200 MB as Parquet.
~~~python
pd.read_parquet("data/clean/samples.parquet", columns=["sample_id", "rin"])
~~~

## Logging and exit codes
Print what happened (rows in, rows out, rows dropped and why) with §logging§, not §print§. Let unexpected exceptions crash the script: a non-zero exit code is how a scheduler knows the job failed. Never wrap the whole job in §try: ... except: pass§.

## Run and inspect from the terminal
A job you can only run by pressing a button in an editor is not a job yet. Run it from the shell, check its exit code, and look at the output with the DuckDB command-line tool, which queries CSV and Parquet files directly without loading them into Python:
~~~bash
python etl_samples.py; echo "exit code: $?"      # 0 = success
duckdb -c "DESCRIBE SELECT * FROM 'data/clean/samples.parquet'"     # columns and types
duckdb -c "SELECT count(*), count(DISTINCT sample_id) FROM 'data/clean/samples.parquet'"
duckdb -c "SELECT * FROM 'data/raw/lims_export.csv' LIMIT 5"        # peek at the raw file
~~~
Install the CLI from the DuckDB website (one binary) or with your package manager. The same queries work inside §duckdb§'s interactive shell; type §.quit§ to leave.

@ex
Your job appends each day's export to §all_samples.csv§. Yesterday it crashed halfway and you re-ran it. What went wrong, and how do you fix the design?
@hint
Think about rows written before the crash, then written again by the re-run.
@sol
Rows written before the crash were written again, so they are duplicated. Fix: make the job idempotent. Either rebuild the full output from all raw exports each time (overwrite), or write each day to its own file such as §samples/date=2026-12-15.parquet§ and overwrite only that day's file. Deduplicate on §sample_id§ and write via a temporary file plus rename.

@ex
Read §orders.csv§, keep only rows with a positive §amount§, convert §order_date§ to dates and write §orders.parquet§. Log how many rows were dropped.
@hint
§pd.to_numeric(..., errors="coerce")§ turns bad values into NaN; compare lengths before and after filtering.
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
Compare the size on disk and the read time of the same table as CSV and as Parquet.
@hint
§os.path.getsize§ and §time.perf_counter()§; make a table with a million rows using §numpy.random§.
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
**In the terminal:** prove that your job is idempotent. Run it twice from the shell and show that the row count and the number of distinct keys stay the same.
@hint
Chain the run with a §duckdb -c§ count query, twice. §&&§ runs the next command only if the previous one succeeded.
@sol
~~~bash
python etl_samples.py && duckdb -c "SELECT count(*) AS rows, count(DISTINCT sample_id) AS keys FROM 'data/clean/samples.parquet'"
python etl_samples.py && duckdb -c "SELECT count(*) AS rows, count(DISTINCT sample_id) AS keys FROM 'data/clean/samples.parquet'"
~~~
Both runs must print identical numbers, and §rows§ must equal §keys§ (one row per sample). If the second run shows more rows, the job appends somewhere.

@ex
**In the terminal:** before writing any transform, profile the raw export §data/raw/lims_export.csv§: how many rows, which tissue values occur and how often, and how many rows have an empty sample ID? Use the DuckDB CLI with a here-document so quoting stays simple.
@hint
§duckdb <<'SQL' ... SQL§ sends several statements on standard input. Column names with spaces need double quotes in SQL: §"sample id"§. §GROUP BY ALL§ groups by every non-aggregated column.
@sol
~~~bash
duckdb <<'SQL'
SELECT count(*) AS n_rows FROM 'data/raw/lims_export.csv';
SELECT tissue, count(*) AS n FROM 'data/raw/lims_export.csv' GROUP BY ALL ORDER BY n DESC;
SELECT count(*) AS empty_ids FROM 'data/raw/lims_export.csv'
WHERE "sample id" IS NULL OR trim("sample id") = '';
SQL
~~~
The output tells you which cleaning rules you need (for example "Liver", "liver " and "lvr" all appearing) before you write a single line of pandas.

@project
Pick a public dataset that updates (for example a daily CSV from a public health or weather portal). Write §etl.py§ with separate §extract§, §transform§ and §load§ functions that downloads the file, cleans types, deduplicates on a key, and writes Parquet atomically. Run it twice and prove in your README that the row count does not change. Log rows in, rows dropped and rows out.

@res course | Data Engineering Zoomcamp (DataTalksClub) | https://github.com/DataTalksClub/data-engineering-zoomcamp | Free, project-based course; module 1–2 cover ingestion and orchestration.
@res docs | pandas IO tools | https://pandas.pydata.org/docs/user_guide/io.html | Reading and writing CSV, Parquet and SQL with all the options.
@res docs | Apache Parquet overview | https://parquet.apache.org/docs/overview/ | How the columnar format is organised.
@res docs | Data Engineering Wiki | https://dataengineering.wiki/ | Community-written definitions of the concepts and tools in this topic.
@res blog | How to make data pipelines idempotent (Start Data Engineering) | https://www.startdataengineering.com/post/why-how-idempotent-data-pipeline/ | Worked patterns for safe re-runs: overwrite, delete-insert, merge.
@res video | DataTalksClub on YouTube | https://www.youtube.com/@DataTalksClub | Recorded Zoomcamp lectures and workshops; watch the module 1 videos alongside the course.
@res book | The Data Engineering Cookbook (Andreas Kretz) | https://github.com/andkret/Cookbook | Free book: concepts, tools and learning plans for data engineers.
@res tool | DuckDB command-line client | https://duckdb.org/docs/stable/clients/cli/overview.html | Query CSV and Parquet files straight from the terminal.

@check I can explain ETL versus ELT with an example
@check My jobs are split into extract, transform and load functions
@check I write outputs via a temporary file and an atomic rename
@check I can say what happens when my job runs twice, and it is safe
@check I choose Parquet for typed tabular outputs and know why
@check My jobs log row counts and fail loudly with a non-zero exit code
@check I run my job from the shell and inspect its output with the DuckDB CLI
`,

intermediate: String.raw`
@time 8–10 h
@goal Load data incrementally using a watermark or partitions
@goal Validate data with schema checks before it reaches consumers
@goal Load into a database with upserts instead of appends
@goal Write retry logic for flaky sources
@goal Separate raw, staging and clean layers

## Full versus incremental loads
A **full load** re-reads everything every run. It is simple and idempotent, and fine up to millions of rows. An **incremental load** only processes what changed since the last run, using a **watermark** (the largest §updated_at§ already loaded) or a **partition** (one day, one sequencing run).
~~~python
import duckdb
con = duckdb.connect("warehouse.duckdb")
con.execute("""CREATE TABLE IF NOT EXISTS orders (
    order_id INTEGER PRIMARY KEY, amount DOUBLE, updated_at TIMESTAMP)""")

# 1. read the watermark
wm = con.execute("SELECT coalesce(max(updated_at), TIMESTAMP '1970-01-01') FROM orders").fetchone()[0]

# 2. extract only newer rows from the source
new = con.execute("SELECT * FROM read_parquet('raw/orders/*.parquet') WHERE updated_at > ?", [wm]).df()

# 3. upsert: insert new keys, update existing ones
con.register("new_rows", new)
con.execute("""INSERT INTO orders SELECT order_id, amount, updated_at FROM new_rows
               ON CONFLICT (order_id) DO UPDATE SET
                 amount = excluded.amount, updated_at = excluded.updated_at""")
~~~
!> Watermarks miss rows that arrive late with an old timestamp, and rows deleted at the source. Use a small overlap window (re-read the last day) plus an upsert, and schedule a periodic full reload to catch drift.

¦ Strategy ¦ When to use ¦ Risk
¦ Full reload ¦ small tables, dimension tables ¦ cost grows with size
¦ Append-only ¦ immutable events (logs, sensor readings) ¦ duplicates on re-run unless keyed
¦ Watermark + upsert ¦ mutable rows with reliable §updated_at§ ¦ late data, hard deletes
¦ Partition overwrite ¦ data naturally grouped by date or run ¦ must re-run the right partitions

## Layers: raw, staging, clean
- **raw** (bronze): exact copy of the source, never edited. Lets you replay history.
- **staging** (silver): typed, renamed, deduplicated, one table per source.
- **clean/marts** (gold): joined, business-ready tables that people query.
Keep raw data immutable; every downstream table can then be rebuilt from it.

## Validation before loading
Bad data that reaches a dashboard is much more expensive than a failed job. Check schema and rules in code. pandera validates pandas (and Polars) dataframes:
~~~python
import pandera.pandas as pa

schema = pa.DataFrameSchema({
    "sample_id": pa.Column(str, pa.Check.str_matches(r"^S\d{3}$"), unique=True),
    "rin": pa.Column(float, pa.Check.in_range(0, 10), nullable=True),
    "tissue": pa.Column(str, pa.Check.isin(["liver", "brain", "blood"])),
}, strict=True)                     # fail on unexpected extra columns

clean = schema.validate(df, lazy=True)   # lazy: report all failures at once
~~~
Other options: Great Expectations, Soda, dbt tests (in the warehouse), or plain §assert§ statements for tiny jobs.

## Retries with backoff
APIs time out and rate-limit. Retry a few times, waiting longer each time, and only for errors that can succeed on retry.
~~~python
import time, requests

def get_json(url, tries=4):
    for attempt in range(tries):
        try:
            r = requests.get(url, timeout=30)
            if r.status_code in (429, 500, 502, 503, 504):
                raise requests.HTTPError(f"retryable {r.status_code}")
            r.raise_for_status()           # 4xx other than 429: do not retry
            return r.json()
        except (requests.ConnectionError, requests.Timeout, requests.HTTPError):
            if attempt == tries - 1:
                raise
            time.sleep(2 ** attempt)       # 1, 2, 4 seconds
~~~
The §tenacity§ library gives the same behaviour as a decorator.

## Configuration, not constants
Read paths, dates and credentials from command-line arguments or environment variables, never hard-code them. A job that takes §--date 2026-12-15§ can be re-run for any day (that is what a backfill is).
~~~python
import argparse, os
p = argparse.ArgumentParser()
p.add_argument("--date", required=True)
args = p.parse_args()
db_url = os.environ["DB_URL"]       # secrets from the environment, not the code
~~~

@ex
Write a function that loads one day of data: it deletes that day's rows from the target table, then inserts the new rows, in one transaction.
@hint
DuckDB and PostgreSQL support §BEGIN; ... COMMIT;§. Delete with §WHERE event_date = ?§.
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
Delete-then-insert per partition is idempotent: re-running a day replaces it.

@ex
Add a pandera schema to your beginner project that requires a unique key, sensible numeric ranges and allowed categories. Make the job fail when a check fails.
@hint
§schema.validate(df, lazy=True)§ raises §SchemaErrors§ listing every failure; let it propagate.
@sol
Define §pa.DataFrameSchema§ with §unique=True§ on the key, §pa.Check.in_range§ on numbers and §pa.Check.isin§ on categories; call §schema.validate(df, lazy=True)§ inside §transform§ before §load§. Test it by editing a raw row to an invalid value and confirming the job exits non-zero with a readable error.

@ex
Your watermark job missed 40 rows. Their §updated_at§ is two hours older than the watermark at the time they arrived. Explain and fix.
@hint
The source wrote the rows late with the original timestamp.
@sol
These are late-arriving rows. Re-read an overlap window: §WHERE updated_at > watermark - INTERVAL 1 DAY§, and rely on the upsert to make re-reading safe. Optionally track ingestion time separately (§_loaded_at§) and add a weekly full reconciliation of row counts.

@ex
**In the terminal:** your job takes §--date YYYY-MM-DD§. Write a Bash loop that backfills the last 7 days, oldest first, and stops with a clear message at the first failing day.
@hint
§seq 7 -1 1§ counts down. GNU §date -d "-3 day" +%F§ prints the date three days ago (on macOS: §date -v-3d +%F§). §||§ runs the right side only when the left side fails.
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
Because each day is loaded with delete-then-insert, you can simply run the loop again after fixing the failure.

@ex
**In the terminal:** write §check_warehouse.sh§ that fails (non-zero exit code) if the §orders§ table in §warehouse.duckdb§ has duplicate §order_id§ values or no rows at all. A scheduler can then run it after every load.
@hint
§duckdb file.duckdb -noheader -list -c "..."§ prints a bare value you can capture with §$(...)§. Compare numbers with §[ "$n" -gt 0 ]§.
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
Run it as §bash check_warehouse.sh && echo passed§. The same checks become dbt tests later (see the data modelling topic).

@project
Extend your beginner project into three layers (§raw/§, §staging/§, a DuckDB §warehouse.duckdb§). Add an incremental load with an overlap window and upsert, a pandera schema between staging and the warehouse, retries for the download, and a §--date§ argument so any day can be re-run. Document a backfill of the last 7 days in the README.

@res docs | pandera documentation | https://pandera.readthedocs.io/en/stable/ | Schemas, checks and lazy validation for dataframes.
@res docs | DuckDB: INSERT and ON CONFLICT | https://duckdb.org/docs/stable/sql/statements/insert.html | Upserts in the local warehouse used here.
@res course | Data Engineering Zoomcamp: workflow orchestration | https://github.com/DataTalksClub/data-engineering-zoomcamp/tree/main/02-workflow-orchestration | Incremental loads and backfills with an orchestrator.
@res docs | tenacity (retrying library) | https://tenacity.readthedocs.io/en/latest/ | Retry decorators with backoff and stop conditions.
@res docs | Databricks: medallion architecture | https://www.databricks.com/glossary/medallion-architecture | Bronze, silver and gold layers explained.
@res blog | What are the types of data quality checks? (Start Data Engineering) | https://www.startdataengineering.com/post/types-of-dq-checks/ | Which checks to run, and where in the pipeline.
@res book | Patterns of Data Engineering (Simon Späti) | https://www.dedp.online/ | Free online book on recurring data engineering patterns and when to use them.

@check I can choose between full, append, watermark and partition loads
@check I implement an upsert or delete-then-insert in one transaction
@check I keep raw data immutable and rebuild downstream tables from it
@check My job validates data with a schema and fails on violations
@check I retry only retryable errors, with backoff
@check My job takes the run date as an argument and can backfill
@check I know why late-arriving data breaks naive watermarks
@check I backfill a date range from the shell and stop at the first failure
`,

advanced: String.raw`
@time 10–12 h
@goal Orchestrate jobs as a DAG with an orchestrator (Airflow, Dagster or Prefect)
@goal Design for backfills, retries, alerting and data freshness
@goal Process data larger than memory with DuckDB, Polars or Spark
@goal Capture changes from databases (CDC) and reason about delivery guarantees
@goal Monitor pipelines with data quality and freshness checks

## Orchestrators: what they add
A cron job runs a command at a time. An orchestrator also knows **dependencies** (B runs after A), **retries**, **backfills** for past dates, **logs** per task, **alerts** and a UI showing what ran.

¦ Tool ¦ Central idea ¦ Notes
¦ Apache Airflow ¦ DAGs of tasks, scheduled by data interval ¦ most common in job ads; Airflow 3 released 2025
¦ Dagster ¦ software-defined **assets** (the tables), not tasks ¦ strong lineage, testing and partitions
¦ Prefect ¦ Python functions as flows and tasks ¦ lightweight, easy to start
¦ Nextflow / Snakemake ¦ file-based scientific workflows ¦ excellent for bioinformatics, less for SaaS sources

An Airflow DAG with the TaskFlow API:
~~~python
from datetime import datetime, timedelta
from airflow.sdk import dag, task

@dag(schedule="@daily", start_date=datetime(2026, 1, 1), catchup=False,
     default_args={"retries": 3, "retry_delay": timedelta(minutes=5)})
def orders_pipeline():

    @task
    def extract(ds=None):            # ds = logical date, e.g. "2026-12-15"
        return f"raw/orders/date={ds}.parquet"

    @task
    def transform(path: str) -> str:
        ...                           # validate and write staging
        return path.replace("raw", "staging")

    @task
    def load(path: str):
        ...                           # delete-then-insert this partition

    load(transform(extract()))

orders_pipeline()
~~~
The same idea in Dagster, where you declare the tables you want rather than the steps:
~~~python
import dagster as dg

@dg.asset
def raw_orders() -> None: ...

@dg.asset(deps=[raw_orders])
def clean_orders() -> None: ...
~~~
> Each task must use its **logical date** (the data interval) rather than "today". That is what makes a backfill of last March produce last March's data.

!> Do not pass large data between tasks through the orchestrator (Airflow XCom stores it in the metadata database). Pass paths or table names; keep data in storage.

## Backfills and reruns
- Partition everything by the unit you re-run (day, run ID).
- A task should read only its partition's input and overwrite only its partition's output.
- Airflow: §airflow backfill create --dag-id orders_pipeline --from-date 2026-03-01 --to-date 2026-03-31§ (Airflow 3 syntax; older versions used §airflow dags backfill§).
- Limit concurrency during backfills so you do not overload sources.

## Larger than memory
¦ Tool ¦ Model ¦ Sweet spot
¦ DuckDB ¦ in-process SQL engine, streams from Parquet/CSV ¦ up to hundreds of GB on one machine
¦ Polars ¦ DataFrame API with a lazy query optimizer ¦ fast single-machine transforms in Python
¦ Apache Spark ¦ distributed cluster engine ¦ terabytes, many machines
~~~python
import polars as pl
(pl.scan_parquet("raw/events/*.parquet")        # lazy: nothing read yet
   .filter(pl.col("status") == "ok")
   .group_by("sample_id").agg(pl.len().alias("n"))
   .sink_parquet("staging/event_counts.parquet"))  # streams to disk
~~~
Partition files by date with Hive-style folders (§date=2026-12-15/part-0.parquet§) so engines skip folders they do not need.

## Change data capture and delivery guarantees
**CDC** reads a database's change log (for example PostgreSQL logical replication, via Debezium) to stream inserts, updates and deletes, instead of polling with §updated_at§. It captures deletes and is near real-time.
- **At-most-once**: a message may be lost, never duplicated.
- **At-least-once**: never lost, may be duplicated (the usual default).
- **Exactly-once** effect: at-least-once delivery plus idempotent, keyed writes. Design for this.

## Observability
- **Freshness**: alert when the newest row is older than expected.
- **Volume**: alert when today's row count is far from the usual range.
- **Schema**: alert when columns appear, disappear or change type.
- **Lineage**: know which downstream tables are affected by a broken source (Dagster and OpenLineage do this).

@ex
Rewrite a "process everything since yesterday at midnight using §datetime.now()§" task so it is safe to backfill.
@hint
Replace the wall-clock time with the task's logical date or data interval.
@sol
Take the partition date as a parameter (Airflow §ds§ or §data_interval_start§, Dagster partition key, or a §--date§ argument), read only §raw/date={ds}/§ and overwrite only §staging/date={ds}/§. A run for 2026-03-05 then always produces the same result, whenever it runs.

@ex
Your source delivers at-least-once and you see duplicate events. How do you make the final table correct?
@hint
Find or build a unique key per event and deduplicate on it at load time.
@sol
Use the event's natural key (an event ID, or a hash of source, key fields and timestamp) and load with an upsert or with §QUALIFY row_number() OVER (PARTITION BY event_id ORDER BY _loaded_at DESC) = 1§ in SQL. The delivery stays at-least-once; the write becomes idempotent, which gives an exactly-once result.

@ex
Write a freshness check that fails if the newest §updated_at§ in §orders§ is more than 26 hours old.
@hint
Compare §max(updated_at)§ with §now() - INTERVAL 26 HOUR§ and raise if stale.
@sol
~~~python
import duckdb
con = duckdb.connect("warehouse.duckdb")
stale = con.execute("""SELECT max(updated_at) < now() - INTERVAL 26 HOUR FROM orders""").fetchone()[0]
if stale:
    raise RuntimeError("orders is stale: no updates in the last 26 hours")
~~~
In dbt the same check is a §freshness§ block on a source.

@ex
**In the terminal:** run the §orders_pipeline§ DAG locally without the web UI. List the DAGs, run one task on its own for 2026-12-15, then run the whole DAG for that date.
@hint
§airflow standalone§ starts a local instance (it prints the login). §airflow dags test§ runs a whole DAG once in your terminal; §airflow tasks test§ runs one task without recording state, which is ideal while developing.
@sol
~~~bash
export AIRFLOW_HOME=~/airflow          # where config, logs and dags/ live
cp orders_pipeline.py ~/airflow/dags/
airflow dags list | grep orders_pipeline
airflow tasks test orders_pipeline extract 2026-12-15
airflow dags test orders_pipeline 2026-12-15
~~~
Read the task logs printed in the terminal. If §dags list§ does not show your DAG, run §airflow dags list-import-errors§: a syntax or import error in the file is the usual cause.

@ex
**In the terminal:** generate 50 million synthetic events as date-partitioned Parquet with the DuckDB CLI, then count events per sample for December with a memory limit of 1 GB. Time both steps.
@hint
§range(n)§ generates rows; §COPY ... TO 'dir' (FORMAT parquet, PARTITION_BY (date))§ writes Hive folders; §SET memory_limit = '1GB'§ forces DuckDB to spill to disk instead of using more RAM. Prefix commands with §time§.
@sol
~~~bash
time duckdb -c "
COPY (
  SELECT range AS event_id,
         'S' || lpad((range % 1000)::VARCHAR, 4, '0') AS sample_id,
         DATE '2026-11-15' + (range % 30)::INTEGER AS date
  FROM range(50000000)
) TO 'raw/events' (FORMAT parquet, PARTITION_BY (date));"

ls raw/events | head -3                      # date=2026-11-15 ... folders

time duckdb -c "
SET memory_limit = '1GB';
COPY (
  SELECT sample_id, count(*) AS n
  FROM read_parquet('raw/events/*/*.parquet', hive_partitioning = true)
  WHERE date >= DATE '2026-12-01'
  GROUP BY ALL
) TO 'staging/event_counts_dec.parquet' (FORMAT parquet);"
~~~
The filter on the partition column lets DuckDB skip the November folders entirely, which you can confirm by prefixing the query with §EXPLAIN ANALYZE§.

@project
Put your intermediate pipeline under an orchestrator (Dagster or Airflow, run locally with Docker or §dagster dev§). Daily partitions, retries with backoff, a backfill of 30 days, a freshness check and a row-count anomaly check that fails the run. Use Polars or DuckDB so it works on data larger than RAM (generate 50 million synthetic rows to prove it). Write an architecture diagram and a "what happens when..." section (source down, late data, schema change) in the README.

@res docs | Apache Airflow documentation | https://airflow.apache.org/docs/apache-airflow/stable/index.html | Concepts, TaskFlow API, backfills and best practices.
@res docs | Dagster documentation | https://docs.dagster.io/ | Assets, partitions, schedules and asset checks.
@res docs | Prefect documentation | https://docs.prefect.io/ | Flows, tasks, retries and deployments in plain Python.
@res docs | Polars user guide: lazy API | https://docs.pola.rs/user-guide/lazy/ | Query optimisation and streaming larger-than-memory data.
@res book | Designing Data-Intensive Applications (Kleppmann) | https://dataintensive.net/ | Chapters on batch, stream processing and delivery guarantees.
@res docs | Debezium documentation | https://debezium.io/documentation/ | Change data capture from PostgreSQL, MySQL and others.
@res book | Data Pipelines with Apache Airflow, 2nd ed. (Manning) | https://www.manning.com/books/data-pipelines-with-apache-airflow-second-edition | Book-length guide to building and testing Airflow pipelines.
@res blog | Astronomer Learn guides | https://www.astronomer.io/docs/learn | Practical Airflow articles: backfills, testing, dynamic tasks.

@check I can build and run a DAG with dependencies and retries in an orchestrator
@check My tasks use the logical date and are safe to backfill
@check I pass references between tasks, not large data
@check I process larger-than-memory data with DuckDB or Polars lazily
@check I can explain at-least-once delivery and how idempotent writes fix duplicates
@check I can explain what CDC is and when to prefer it over polling
@check My pipeline has freshness and volume checks that alert me
@check I test DAGs and single tasks from the command line before scheduling them
`
}
});
