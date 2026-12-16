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

@project
Pick a public dataset that updates (for example a daily CSV from a public health or weather portal). Write §etl.py§ with separate §extract§, §transform§ and §load§ functions that downloads the file, cleans types, deduplicates on a key, and writes Parquet atomically. Run it twice and prove in your README that the row count does not change. Log rows in, rows dropped and rows out.

@res course | Data Engineering Zoomcamp (DataTalksClub) | https://github.com/DataTalksClub/data-engineering-zoomcamp | Free, project-based course; module 1–2 cover ingestion and orchestration.
@res docs | pandas IO tools | https://pandas.pydata.org/docs/user_guide/io.html | Reading and writing CSV, Parquet and SQL with all the options.
@res docs | Apache Parquet overview | https://parquet.apache.org/docs/overview/ | How the columnar format is organised.
@res docs | Data Engineering Wiki | https://dataengineering.wiki/ | Community-written definitions of the concepts and tools in this topic.
@res article | How to make data pipelines idempotent (Start Data Engineering) | https://www.startdataengineering.com/post/why-how-idempotent-data-pipeline/ | Worked patterns for safe re-runs: overwrite, delete-insert, merge.

@check I can explain ETL versus ELT with an example
@check My jobs are split into extract, transform and load functions
@check I write outputs via a temporary file and an atomic rename
@check I can say what happens when my job runs twice, and it is safe
@check I choose Parquet for typed tabular outputs and know why
@check My jobs log row counts and fail loudly with a non-zero exit code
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

@project
Extend your beginner project into three layers (§raw/§, §staging/§, a DuckDB §warehouse.duckdb§). Add an incremental load with an overlap window and upsert, a pandera schema between staging and the warehouse, retries for the download, and a §--date§ argument so any day can be re-run. Document a backfill of the last 7 days in the README.

@res docs | pandera documentation | https://pandera.readthedocs.io/en/stable/ | Schemas, checks and lazy validation for dataframes.
@res docs | DuckDB: INSERT and ON CONFLICT | https://duckdb.org/docs/stable/sql/statements/insert.html | Upserts in the local warehouse used here.
@res course | Data Engineering Zoomcamp: workflow orchestration | https://github.com/DataTalksClub/data-engineering-zoomcamp/tree/main/02-workflow-orchestration | Incremental loads and backfills with an orchestrator.
@res docs | tenacity (retrying library) | https://tenacity.readthedocs.io/en/latest/ | Retry decorators with backoff and stop conditions.
@res docs | Databricks: medallion architecture | https://www.databricks.com/glossary/medallion-architecture | Bronze, silver and gold layers explained.

@check I can choose between full, append, watermark and partition loads
@check I implement an upsert or delete-then-insert in one transaction
@check I keep raw data immutable and rebuild downstream tables from it
@check My job validates data with a schema and fails on violations
@check I retry only retryable errors, with backoff
@check My job takes the run date as an argument and can backfill
@check I know why late-arriving data breaks naive watermarks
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

@project
Put your intermediate pipeline under an orchestrator (Dagster or Airflow, run locally with Docker or §dagster dev§). Daily partitions, retries with backoff, a backfill of 30 days, a freshness check and a row-count anomaly check that fails the run. Use Polars or DuckDB so it works on data larger than RAM (generate 50 million synthetic rows to prove it). Write an architecture diagram and a "what happens when..." section (source down, late data, schema change) in the README.

@res docs | Apache Airflow documentation | https://airflow.apache.org/docs/apache-airflow/stable/index.html | Concepts, TaskFlow API, backfills and best practices.
@res docs | Dagster documentation | https://docs.dagster.io/ | Assets, partitions, schedules and asset checks.
@res docs | Prefect documentation | https://docs.prefect.io/ | Flows, tasks, retries and deployments in plain Python.
@res docs | Polars user guide: lazy API | https://docs.pola.rs/user-guide/lazy/ | Query optimisation and streaming larger-than-memory data.
@res book | Designing Data-Intensive Applications (Kleppmann) | https://dataintensive.net/ | Chapters on batch, stream processing and delivery guarantees.
@res docs | Debezium documentation | https://debezium.io/documentation/ | Change data capture from PostgreSQL, MySQL and others.

@check I can build and run a DAG with dependencies and retries in an orchestrator
@check My tasks use the logical date and are safe to backfill
@check I pass references between tasks, not large data
@check I process larger-than-memory data with DuckDB or Polars lazily
@check I can explain at-least-once delivery and how idempotent writes fix duplicates
@check I can explain what CDC is and when to prefer it over polling
@check My pipeline has freshness and volume checks that alert me
`
}
});
