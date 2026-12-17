S2S.topic({
id: "model",
title: "Data modelling & warehouses",
blurb: "Design tables that are easy to query and hard to get wrong: normalised sources, star schemas for analysis, and tested transformations with dbt.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Explain primary keys, foreign keys and the grain of a table
@goal Normalise a messy spreadsheet into related tables
@goal Tell facts from dimensions and sketch a star schema
@goal Use DuckDB as a free local warehouse
@goal Explain OLTP versus OLAP databases

## Keys and grain
Every table should answer one question: **what does one row represent?** That is its **grain** ("one row per sample", "one row per gene per sample"). Write it down before you design anything.
- A **primary key** uniquely identifies a row (§sample_id§). It is never null and never repeated.
- A **foreign key** points to a primary key in another table (§samples.patient_id§ → §patients.patient_id§).
- A **composite key** uses several columns together (§sample_id, gene_id§).

## Normalisation: one fact in one place
A typical lab spreadsheet repeats information:
¦ sample_id ¦ patient_id ¦ patient_sex ¦ patient_age ¦ tissue ¦ rin
¦ S001 ¦ P01 ¦ F ¦ 54 ¦ liver ¦ 8.1
¦ S002 ¦ P01 ¦ F ¦ 54 ¦ blood ¦ 7.4
¦ S003 ¦ P02 ¦ M ¦ 61 ¦ liver ¦ 6.9

P01's sex and age are stored twice; if someone fixes one copy, the data contradicts itself. **Normalising** splits it so each fact lives once:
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
Rules of thumb (the first three normal forms, informally): each cell holds one value (no "liver;blood"), every column depends on the whole key, and nothing depends on a non-key column (age depends on the patient, not the sample).

## OLTP versus OLAP
¦ ¦ OLTP (operational) ¦ OLAP (analytical)
¦ Examples ¦ PostgreSQL, MySQL, a LIMS backend ¦ BigQuery, Snowflake, Redshift, DuckDB
¦ Workload ¦ many small reads and writes ¦ few large scans and aggregations
¦ Storage ¦ row-oriented ¦ column-oriented
¦ Schema style ¦ highly normalised ¦ star schemas, wide tables
Apps write to OLTP databases; data is copied into an OLAP warehouse for analysis so heavy queries do not slow the app down.

## Facts and dimensions
In analytics we model around **events or measurements** (facts) described by **context** (dimensions).
- A **fact table** holds measurements at a fixed grain: §fact_expression§ = one row per sample per gene, with §tpm§ and §counts§.
- **Dimension tables** describe the who/what/where/when: §dim_sample§, §dim_gene§, §dim_date§.
- The fact table holds foreign keys to each dimension. Drawn out, it looks like a star, hence **star schema**.
~~~text
            dim_gene
               |
dim_sample -- fact_expression -- dim_date
               |
            dim_batch
~~~

## DuckDB: a warehouse in one file
DuckDB is an analytical database that runs inside Python or its own CLI, with no server. It reads CSV and Parquet directly.
~~~bash
pip install duckdb
~~~
~~~python
import duckdb
con = duckdb.connect("lab.duckdb")          # a file; omit for in-memory
con.sql("CREATE TABLE samples AS SELECT * FROM read_csv('samples.csv')")
con.sql("SELECT tissue, count(*) AS n, avg(rin) FROM samples GROUP BY tissue").show()
~~~
!> A primary key you never check is just a hope. Declare constraints in the database or test them (§SELECT key, count(*) ... HAVING count(*) > 1§ must return nothing).

@ex
State the grain of each table: (a) a VCF loaded row by row, (b) a table of featureCounts output in long format, (c) a sample sheet.
@hint
Ask "one row per what?" Include every column needed to make a row unique.
@sol
(a) one row per variant site (§chrom, pos, ref, alt§), or per site per sample if genotypes are unpivoted. (b) one row per gene per sample. (c) one row per sample (or per sequencing run of a sample if samples were sequenced several times: check before assuming).

@ex
Normalise this sheet: §order_id, order_date, customer_name, customer_email, product, product_price, quantity§.
@hint
Find entities: customers, products, orders, and the lines within an order.
@sol
§customers(customer_id PK, name, email)§, §products(product_id PK, name, price)§, §orders(order_id PK, customer_id FK, order_date)§, §order_lines(order_id FK, product_id FK, quantity, unit_price)§ with key §(order_id, product_id)§. Keep §unit_price§ on the line: prices change, and the price paid is a fact of the order.

@ex
In DuckDB, load two CSVs and write a query that finds samples whose §patient_id§ does not exist in §patients§.
@hint
A left join with a null check on the right side, or §NOT EXISTS§.
@sol
~~~sql
SELECT s.sample_id, s.patient_id
FROM samples s
LEFT JOIN patients p USING (patient_id)
WHERE p.patient_id IS NULL;
~~~

@ex
**In the terminal:** create a database file §lab.duckdb§ from §patients.csv§ and §samples.csv§ using only the DuckDB CLI, then list the tables and show the column types of §samples§.
@hint
§duckdb lab.duckdb§ opens (or creates) a file. Several statements can come from a here-document. Dot-commands such as §.tables§ work there too.
@sol
~~~bash
duckdb lab.duckdb <<'SQL'
CREATE OR REPLACE TABLE patients AS SELECT * FROM read_csv('patients.csv');
CREATE OR REPLACE TABLE samples  AS SELECT * FROM read_csv('samples.csv');
.tables
DESCRIBE samples;
SQL
~~~
§CREATE OR REPLACE§ makes the script safe to run again. Check that the detected types are what you expect (for example §rin§ as §DOUBLE§, not §VARCHAR§).

@ex
**In the terminal:** profile §samples§ with one command, then check the primary key and write any orphan samples (no matching patient) to §orphans.csv§. Finally count the orphans with a shell tool.
@hint
§SUMMARIZE samples§ shows min, max, null percentage and approximate distinct counts per column. The §-csv§ flag makes the CLI print CSV, which you can redirect with §>§.
@sol
~~~bash
duckdb lab.duckdb -c "SUMMARIZE samples"
duckdb lab.duckdb -c "SELECT sample_id, count(*) AS n FROM samples GROUP BY sample_id HAVING n > 1"
duckdb lab.duckdb -csv -c "
  SELECT s.* FROM samples s
  LEFT JOIN patients p USING (patient_id)
  WHERE p.patient_id IS NULL" > orphans.csv
tail -n +2 orphans.csv | wc -l        # skip the header line
~~~
The duplicate query must print no rows. Any orphan is a foreign-key problem to fix in the source or in your cleaning script.

@project
Take a real messy spreadsheet from your work (or a public metadata sheet from GEO/SRA). Write down the grain, draw the normalised tables, create them in DuckDB with keys and checks, and load the data. Document every value you had to fix. Then design (on paper) a star schema for one analytical question.

@res docs | DuckDB documentation | https://duckdb.org/docs/stable/ | SQL reference, CSV/Parquet import and the Python API.
@res book | The Data Warehouse Toolkit (Kimball & Ross) | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/books/data-warehouse-dw-toolkit/ | The classic on dimensional modelling; chapters 1–3 first.
@res docs | Kimball dimensional modelling techniques | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/ | Free glossary of every technique (grain, facts, dimensions, SCDs).
@res course | Data Engineering Zoomcamp: data warehouse | https://github.com/DataTalksClub/data-engineering-zoomcamp/tree/main/03-warehouses-lakehouses | Warehouses, lakehouses, partitioning and clustering.
@res book | Use The Index, Luke | https://use-the-index-luke.com/ | Free book on how indexes and query plans make SQL fast.
@res blog | Kimball: the four-step dimensional design process | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/four-4-step-design-process/ | Business process, grain, dimensions, facts: in that order.
@res video | DuckDB on YouTube | https://www.youtube.com/@duckdb | Official talks and demos, including DuckCon conference sessions.
@res tool | DuckDB command-line client | https://duckdb.org/docs/stable/clients/cli/overview.html | Dot-commands, output modes and running SQL files from the shell.

@check I state the grain of every table before building it
@check I can define primary, foreign and composite keys
@check I normalise a repeated-information spreadsheet into related tables
@check I can explain OLTP versus OLAP
@check I can sketch a star schema with one fact and several dimensions
@check I load CSV or Parquet into DuckDB and query it
@check I build and check a DuckDB database from the terminal with §SUMMARIZE§ and key queries
`,

intermediate: String.raw`
@time 8–10 h
@goal Build a dbt project with sources, staging models and marts
@goal Test models with dbt generic and singular tests
@goal Choose materialisations (view, table, incremental)
@goal Document models and browse lineage
@goal Use surrogate keys and a date dimension

## Why dbt
dbt (data build tool) lets you write each transformation as a §SELECT§ statement in its own file. dbt works out the order from references, creates the tables or views, runs tests and generates documentation. It is the standard "T" in ELT.
~~~bash
python -m venv .venv && source .venv/bin/activate
pip install dbt-duckdb          # dbt-core plus the DuckDB adapter
dbt init lab_dbt                # choose duckdb when asked
cd lab_dbt && dbt debug         # checks the connection
~~~
§~/.dbt/profiles.yml§ tells dbt where the warehouse is:
~~~yaml
lab_dbt:
  target: dev
  outputs:
    dev:
      type: duckdb
      path: lab.duckdb
      threads: 4
~~~

## Project structure
¦ Folder ¦ Purpose ¦ Naming
¦ §models/staging/§ ¦ one model per source table: rename, cast, light cleaning ¦ §stg_<source>__<table>§
¦ §models/intermediate/§ ¦ reusable joins and logic ¦ §int_<what>§
¦ §models/marts/§ ¦ facts and dimensions people query ¦ §fct_<event>§, §dim_<entity>§
¦ §seeds/§ ¦ small static CSVs (lookup tables) ¦ loaded with §dbt seed§
¦ §tests/§ ¦ singular SQL tests ¦ any name

## Sources and staging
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
Downstream models use §{{ ref('stg_lims__samples') }}§ instead of table names. That is how dbt builds the dependency graph.

## Marts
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

## Tests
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
The four built-in generic tests are §unique§, §not_null§, §accepted_values§ and §relationships§. A **singular test** is a SQL file in §tests/§ that returns failing rows:
~~~sql
-- tests/rin_in_range.sql
select * from {{ ref('dim_sample') }} where rin < 0 or rin > 10
~~~
> dbt 1.10+ prefers test arguments nested under §arguments:§ (as above) and the key §data_tests:§; older projects use §tests:§ with arguments directly under the test name. Both still run.

## Commands you will use daily
¦ Command ¦ Does
¦ §dbt build§ ¦ run models, tests, seeds and snapshots in dependency order
¦ §dbt run -s dim_sample+§ ¦ run one model and everything downstream
¦ §dbt test -s stg_lims__samples§ ¦ test one model
¦ §dbt docs generate && dbt docs serve§ ¦ browse documentation and the lineage graph
¦ §dbt compile§ ¦ see the final SQL with Jinja resolved

## Materialisations
- **view** (default): no storage, always fresh, recomputed on every query. Good for staging.
- **table**: rebuilt fully on each run. Good for marts that are queried often.
- **incremental**: only new rows are processed (see Advanced).
- **ephemeral**: inlined as a CTE, never created.
Set per folder in §dbt_project.yml§: §models: lab_dbt: marts: +materialized: table§.

## Surrogate keys and a date dimension
A **surrogate key** is a key you generate (a hash or integer) instead of using the source's own ID. It protects you when two sources reuse the same IDs and makes composite keys simple:
~~~sql
select {{ dbt_utils.generate_surrogate_key(['sample_id', 'gene_id']) }} as expression_key, *
from {{ ref('int_expression_long') }}
~~~
(§dbt_utils§ is a package; add it to §packages.yml§ and run §dbt deps§.) A **date dimension** has one row per day with year, quarter, week and weekday columns, so any fact can be grouped by calendar attributes.

!> Do not put business logic in staging models. Staging is renaming, casting and cleaning; joins and rules belong in intermediate and mart models. Mixing them makes every change touch everything.

@ex
Write a staging model that renames §SampleID§ to §sample_id§, trims spaces, lower-cases §Tissue§ and casts §RIN§ to a number, ignoring unparseable values.
@hint
§try_cast§ in DuckDB returns null instead of failing.
@sol
~~~sql
select
    trim("SampleID")              as sample_id,
    lower(trim("Tissue"))         as tissue,
    try_cast("RIN" as double)     as rin
from {{ source('lims', 'samples') }}
~~~

@ex
Add tests so that §fct_expression§ has no duplicate §(sample_id, gene_id)§ pairs and every §sample_id§ exists in §dim_sample§.
@hint
§unique§ works on one column; test a surrogate key, or use §dbt_utils.unique_combination_of_columns§. Use §relationships§ for the foreign key.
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
A colleague asks why their mart is "slow and always stale". It is materialised as a view on top of five views. What do you suggest?
@hint
Think about where computation happens for a view.
@sol
Every query re-runs the whole chain of five views. Materialise the mart as a §table§ (rebuilt on each §dbt build§, e.g. nightly) or as §incremental§ if it is large. "Stale" probably means the underlying raw data is not being refreshed: add a source freshness check.

@ex
**In the terminal:** using dbt's node selection, (a) list every model downstream of §stg_lims__samples§, (b) build only the staging folder, and (c) print the compiled SQL of §dim_sample§ with all Jinja resolved.
@hint
§dbt ls -s model+§ lists a model and its children. §-s path:models/staging§ selects a folder. §dbt compile§ writes SQL to §target/compiled/§.
@sol
~~~bash
dbt ls -s stg_lims__samples+ --resource-type model
dbt build -s path:models/staging
dbt compile -s dim_sample
cat target/compiled/lab_dbt/models/marts/dim_sample.sql
~~~
Reading the compiled SQL is the fastest way to debug a model: you see exactly which tables §ref()§ and §source()§ resolved to.

@ex
**In the terminal:** §dbt build§ fails because the §unique§ test on §dim_sample.sample_id§ finds duplicates. Find the offending rows without opening a notebook, then explain the most likely cause.
@hint
§dbt show --inline "..."§ runs an ad hoc query through dbt (so §ref()§ works). Alternatively query the DuckDB file directly after dbt has finished.
@sol
~~~bash
dbt test -s dim_sample                       # see which test failed
dbt show --inline "select sample_id, count(*) as n from {{ ref('dim_sample') }} group by 1 having count(*) > 1"
duckdb lab.duckdb -c "select * from dim_sample where sample_id in (select sample_id from dim_sample group by 1 having count(*) > 1) order by sample_id"
~~~
Typical cause: the join to patients fans out because §stg_lims__patients§ has more than one row per §patient_id§ (for example the same patient exported twice). Fix it in staging (deduplicate) and add a §unique§ test on §stg_lims__patients.patient_id§ so it cannot happen silently again.

@project
Build a dbt-duckdb project on your normalised data from the beginner project (or a public dataset such as NYC taxi trips or an expression matrix in long format). Sources, staging, one intermediate and two marts (§dim_*§ and §fct_*§), at least 10 tests including one singular test, descriptions for every mart column, and a screenshot of the lineage graph in the README.

@res docs | dbt documentation | https://docs.getdbt.com/docs/introduction | Concepts, commands and configuration.
@res course | dbt Learn: dbt Fundamentals | https://learn.getdbt.com/courses/dbt-fundamentals | Free official course, about 5 hours.
@res docs | dbt best practices: how we structure our projects | https://docs.getdbt.com/best-practices/how-we-structure/1-guide-overview | The staging, intermediate and marts convention used here.
@res docs | dbt-duckdb adapter | https://github.com/duckdb/dbt-duckdb | Setup and DuckDB-specific features (reading Parquet, external tables).
@res docs | dbt-utils package | https://hub.getdbt.com/dbt-labs/dbt_utils/latest/ | Surrogate keys, combination tests and many helpers.
@res blog | Building a Kimball dimensional model with dbt (dbt blog) | https://docs.getdbt.com/blog/kimball-dimensional-model | Step-by-step star schema built with dbt and DuckDB.
@res practice | jaffle_shop_duckdb | https://github.com/dbt-labs/jaffle_shop_duckdb | Small self-contained dbt project on DuckDB to clone, run and break.
@res course | Data Engineering Zoomcamp: analytics engineering | https://github.com/DataTalksClub/data-engineering-zoomcamp/tree/main/04-analytics-engineering | dbt module with video lectures and homework.

@check I can set up a dbt project and connect it to DuckDB
@check I separate staging, intermediate and mart models
@check I use §source()§ and §ref()§ instead of hard-coded table names
@check I add generic and singular tests and run §dbt build§
@check I choose view, table or ephemeral materialisation deliberately
@check I generate docs and can read the lineage graph
@check I can explain when a surrogate key is useful
@check I select, compile and debug dbt models from the command line
`,

advanced: String.raw`
@time 10–12 h
@goal Track history with slowly changing dimensions (type 1 and type 2) and dbt snapshots
@goal Build incremental models with merge strategies
@goal Choose between star schema, wide tables and data vault for a use case
@goal Optimise warehouse tables with partitioning and clustering
@goal Add contracts, freshness and CI to a dbt project

## Slowly changing dimensions
Attributes change: a sample is re-labelled, a patient's diagnosis is updated. How should history be kept?
¦ Type ¦ Behaviour ¦ Use when
¦ SCD 0 ¦ never change the original value ¦ birth date, original collection site
¦ SCD 1 ¦ overwrite; no history ¦ fixing typos; history is not needed
¦ SCD 2 ¦ add a new row with valid-from and valid-to dates ¦ you must report "as it was at the time"
¦ SCD 3 ¦ keep current and previous value in two columns ¦ rare; one level of history
dbt **snapshots** implement SCD type 2:
~~~yaml
# snapshots/patients_snapshot.yml   (dbt 1.9+ YAML syntax)
snapshots:
  - name: patients_snapshot
    relation: source('lims', 'patients')
    config:
      unique_key: patient_id
      strategy: timestamp
      updated_at: updated_at
~~~
Each run, changed rows get a new version; dbt adds §dbt_valid_from§ and §dbt_valid_to§ (null for the current version). To join a fact to the version valid at the time of the event:
~~~sql
select f.*, p.diagnosis
from {{ ref('fct_visits') }} f
join {{ ref('patients_snapshot') }} p
  on f.patient_id = p.patient_id
 and f.visit_ts >= p.dbt_valid_from
 and (f.visit_ts < p.dbt_valid_to or p.dbt_valid_to is null)
~~~
!> Snapshots only capture what they see when they run. If the source changes twice between runs, the middle version is lost forever. Run snapshots at least as often as the source changes, and start them early: history cannot be recreated later.

## Incremental models
~~~sql
-- models/marts/fct_events.sql
{{ config(materialized='incremental', unique_key='event_id',
          incremental_strategy='merge', on_schema_change='append_new_columns') }}

select event_id, sample_id, event_type, event_ts
from {{ ref('stg_events') }}
{% if is_incremental() %}
  -- only rows newer than what the table already has, with a 3-day lookback for late data
  where event_ts > (select max(event_ts) - interval 3 day from {{ this }})
{% endif %}
~~~
§unique_key§ plus §merge§ makes re-processing the lookback window safe. Rebuild from scratch with §dbt build --full-refresh -s fct_events§ when logic changes. Supported strategies differ by adapter (append, merge, delete+insert, insert_overwrite, microbatch).

## Modelling styles compared
¦ Style ¦ Idea ¦ Strength ¦ Cost
¦ Star schema (Kimball) ¦ facts + conformed dimensions ¦ intuitive, fast BI queries ¦ needs upfront design
¦ One Big Table ¦ fact pre-joined with all attributes ¦ simplest for analysts and ML ¦ duplication, wide rebuilds
¦ Data Vault 2.0 ¦ hubs, links, satellites ¦ auditable, absorbs many changing sources ¦ many tables, needs marts on top
¦ 3NF (Inmon) ¦ normalised enterprise model ¦ consistency ¦ complex queries
A common modern pattern: normalised staging → star schema marts → a few wide tables for dashboards or feature tables for ML.

## Physical design
Columnar warehouses read less data when tables are laid out for typical filters.
- **Partitioning** splits a table by a column (usually a date): queries filtering on it skip other partitions (BigQuery, Spark, Hive-style Parquet folders).
- **Clustering / sort keys** orders data within partitions by frequently filtered columns (§sample_id§, §gene_id§).
- **Pruning** only works if queries filter on those columns directly (not §where cast(ts as string) like '2026%'§).
~~~sql
-- DuckDB: write a mart as Hive-partitioned Parquet for other engines
COPY (select * from fct_events)
TO 'export/fct_events' (FORMAT parquet, PARTITION_BY (event_date));
~~~

## Contracts, freshness and CI
~~~yaml
models:
  - name: dim_sample
    config:
      contract: {enforced: true}       # build fails if columns or types differ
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
In CI (GitHub Actions), run §dbt build§ against a throwaway target for every pull request. Use §dbt build -s state:modified+ --defer --state prod-artifacts/§ ("slim CI") to build only changed models and their children.

@ex
A dashboard shows patient counts by diagnosis for 2024, but numbers changed after diagnoses were updated in 2026. Which modelling change makes 2024 reports stable?
@hint
The report must use the diagnosis that was valid in 2024.
@sol
Keep diagnosis history with SCD type 2 (a dbt snapshot of the patients source), and join facts to the dimension row whose validity interval contains the event date. Reports then reflect "as it was", while a separate current-state view can still show today's values.

@ex
Your incremental model double counts events after a re-run that reprocessed the last 3 days. What is missing?
@hint
Look at the config.
@sol
It has no §unique_key§ (or uses the §append§ strategy), so reprocessed rows are inserted again. Add §unique_key='event_id'§ with a §merge§ or §delete+insert§ strategy so overlapping rows replace existing ones.

@ex
Choose a model for: (a) a BI dashboard on sequencing runs; (b) a feature table for an ML model predicting sample failure; (c) integrating 15 changing source systems with full audit history.
@hint
Match the strengths in the comparison table.
@sol
(a) star schema: §fct_run§ with dimensions for instrument, date, project. (b) one wide table, one row per sample, built from the marts, with features computed only from data available before the label time (no leakage). (c) Data Vault in the integration layer, with star schema marts on top for consumers.

@ex
**In the terminal:** watch SCD type 2 happen. Run the patients snapshot, change one patient's diagnosis in the raw table with the DuckDB CLI, run the snapshot again and show both versions of that patient.
@hint
Close any open DuckDB session first: a DuckDB file accepts only one writing process at a time. With dbt-duckdb, snapshots land in the target schema (§main§) unless you configure another one.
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
You should see two rows: the old diagnosis with a filled §dbt_valid_to§, and the new one with §dbt_valid_to§ null (the current version).

@ex
**In the terminal:** simulate "slim CI" locally. Save the artifacts of a full build as the production state, change one staging model, then list and build only the modified models and everything downstream of them.
@hint
dbt writes §manifest.json§ to §target/§. Copy it somewhere else as the reference state; §state:modified+§ compares the current project with that state.
@sol
~~~bash
dbt build                                   # full build = "production"
rm -rf prod-artifacts && cp -r target prod-artifacts
# ... edit models/staging/stg_lims__samples.sql ...
dbt ls -s state:modified+ --state prod-artifacts
dbt build -s state:modified+ --defer --state prod-artifacts
~~~
§--defer§ lets unchanged parents resolve to the production objects, so only the edited model and its children are rebuilt. This is exactly what a CI job does with the production manifest.

@project
Extend your dbt project: a snapshot (SCD 2) on one dimension with a point-in-time join, an incremental fact with a lookback window and merge, an enforced contract on one mart, source freshness, and a GitHub Actions workflow that runs §dbt build§ on every pull request. Export one mart as partitioned Parquet. Write a short design document explaining grain, keys and history choices.

@res docs | dbt snapshots | https://docs.getdbt.com/docs/build/snapshots | SCD type 2 with timestamp and check strategies.
@res docs | dbt incremental models | https://docs.getdbt.com/docs/build/incremental-models | Strategies, lookbacks and full refreshes.
@res docs | dbt model contracts | https://docs.getdbt.com/docs/mesh/govern/model-contracts | Enforcing column names and types.
@res docs | Kimball: slowly changing dimension techniques | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/type-2/ | Precise definitions of SCD type 2.
@res docs | BigQuery: partitioned tables | https://cloud.google.com/bigquery/docs/partitioned-tables | How partitioning and pruning work in a cloud warehouse.
@res book | Designing Data-Intensive Applications (Kleppmann) | https://dataintensive.net/ | Storage engines and column-oriented storage (chapter 3).
@res docs | dbt: continuous integration | https://docs.getdbt.com/docs/deploy/continuous-integration | How CI jobs use state, deferral and slim builds.
@res tool | AutomateDV | https://automate-dv.readthedocs.io/en/latest/ | dbt package for building Data Vault 2.0 hubs, links and satellites.

@check I can explain SCD types 0–3 and implement type 2 with a dbt snapshot
@check I write point-in-time joins against a snapshot
@check I build incremental models with a unique key and lookback window
@check I can argue for star schema, wide table or data vault for a given case
@check I know how partitioning and clustering reduce scanned data
@check I enforce a contract and source freshness in dbt
@check My dbt project builds and tests in CI on every pull request
@check I can run a state-based "slim" build from the terminal
`
}
});
