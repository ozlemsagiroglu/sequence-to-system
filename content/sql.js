S2S.topic({
id: "sql",
title: "SQL",
blurb: "Ask questions of tables with SQL: filter, join, aggregate, use window functions and read query plans. Practised with DuckDB and SQLite, which need no server.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Run SQL against a local database file with DuckDB or SQLite
@goal Select, filter, sort and limit rows
@goal Aggregate with §GROUP BY§ and filter groups with §HAVING§
@goal Combine two tables with an inner and a left join
@goal Handle §NULL§ correctly

## Setting up in two minutes
DuckDB is a fast analytical database that runs inside your program or as a single command-line binary. It reads CSV and Parquet files directly.
~~~bash
pip install duckdb            # Python package
duckdb practice.db            # or the CLI: opens/creates a database file
~~~
~~~sql
-- inside the duckdb prompt
CREATE TABLE samples AS SELECT * FROM read_csv('samples.tsv');
DESCRIBE samples;
SELECT * FROM samples LIMIT 5;
~~~
From Python: §import duckdb; duckdb.sql("SELECT 42").show()§. SQLite (§sqlite3§) is already part of Python and works the same way for the basics.

## The shape of a query
~~~sql
SELECT sample, condition, reads / 1e6 AS reads_m   -- columns and expressions
FROM samples                                       -- table
WHERE reads >= 5000000 AND condition <> 'blank'    -- row filter
ORDER BY reads DESC                                -- sort
LIMIT 10;                                          -- first 10 rows
~~~
SQL is written in this order but **evaluated** as: §FROM§ → §WHERE§ → §GROUP BY§ → §HAVING§ → §SELECT§ → §ORDER BY§ → §LIMIT§. That is why you usually cannot use a §SELECT§ alias inside §WHERE§.

¦ Operator ¦ Example
¦ comparison ¦ §reads > 1e6§, §condition = 'treated'§, §<>§ for not equal
¦ set ¦ §sample IN ('S01', 'S02')§
¦ range ¦ §rin BETWEEN 7 AND 10§ (inclusive)
¦ pattern ¦ §gene LIKE 'HLA-%'§ (% any text, _ one character)
¦ missing ¦ §rin IS NULL§, §rin IS NOT NULL§

## Aggregating
~~~sql
SELECT condition,
       count(*)        AS n,
       avg(reads)      AS mean_reads,
       min(rin)        AS min_rin
FROM samples
GROUP BY condition
HAVING count(*) >= 3          -- filter groups, after aggregation
ORDER BY n DESC;
~~~
Every column in §SELECT§ must either be in §GROUP BY§ or inside an aggregate function.

## Joins
~~~sql
SELECT c.gene_id, c.sample, c.count, s.condition
FROM counts AS c
JOIN samples AS s ON c.sample = s.sample;          -- INNER: only matching rows

SELECT s.sample, count(c.gene_id) AS n_genes
FROM samples AS s
LEFT JOIN counts AS c ON c.sample = s.sample       -- keep every sample
GROUP BY s.sample;
~~~
§INNER JOIN§ keeps rows with a match on both sides. §LEFT JOIN§ keeps every row of the left table and fills missing right-side columns with §NULL§.

!> §NULL§ means "unknown", so §rin = NULL§ is never true; use §IS NULL§. §count(*)§ counts rows, but §count(rin)§ skips NULLs, and §avg§ ignores them. A §WHERE§ condition on the right table of a §LEFT JOIN§ silently turns it into an inner join; put such conditions in the §ON§ clause instead.

@ex
List conditions with their number of samples and mean RIN, only for samples with at least 5 million reads, highest mean RIN first.
@hint
§WHERE§ filters rows before grouping; §ORDER BY§ the alias.
@sol
~~~sql
SELECT condition, count(*) AS n, round(avg(rin), 2) AS mean_rin
FROM samples
WHERE reads >= 5e6
GROUP BY condition
ORDER BY mean_rin DESC;
~~~

@ex
Find samples in §samples§ that have no rows at all in §counts§.
@hint
A §LEFT JOIN§ gives §NULL§ on the right side when there is no match.
@sol
~~~sql
SELECT s.sample
FROM samples s
LEFT JOIN counts c ON c.sample = s.sample
WHERE c.sample IS NULL;
~~~
Equivalent: §WHERE NOT EXISTS (SELECT 1 FROM counts c WHERE c.sample = s.sample)§.

@ex
How many samples have a missing RIN value, and what share of all samples is that?
@hint
§count(*)§ versus §count(rin)§.
@sol
~~~sql
SELECT count(*) - count(rin)                    AS missing,
       round(100.0 * (count(*) - count(rin)) / count(*), 1) AS pct_missing
FROM samples;
~~~
Multiplying by §100.0§ (a decimal) avoids integer division in databases that do it, such as SQLite and PostgreSQL.

@ex
**Terminal first.** Using only the §sqlite3§ command-line tool, load §samples.tsv§ into a new database §practice.db§, show the table's schema, and print the number of samples per condition with column headers.
@hint
Inside §sqlite3 practice.db§: §.mode tabs§ then §.import samples.tsv samples§ (the first line becomes the column names when the table does not exist yet), §.schema samples§, §.headers on§. Leave with §.quit§.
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
Look at the schema: every column was created as §TEXT§. So §reads > 1000000§ would compare text, not numbers. Either create the table with types first and then §.import§, or use §CAST(reads AS INTEGER)§ in queries. DuckDB's §read_csv§ detects types for you, which is one reason it is pleasant for analysis.

@ex
**Terminal first.** Save your answers to the exercises above in §queries.sql§. Run the whole file from the shell, then write the result of one query to §by_condition.csv§ without opening an interactive prompt.
@hint
A database CLI reads SQL from standard input: §duckdb practice.db < queries.sql§. §-csv§ switches output to CSV and §-c§ runs one statement and exits; redirect with §>§.
@sol
~~~bash
duckdb practice.db < queries.sql
duckdb -csv -c "SELECT condition, count(*) AS n
                FROM read_csv('samples.tsv') GROUP BY condition ORDER BY n DESC" \
  > by_condition.csv
head by_condition.csv
~~~
DuckDB can query the TSV file directly, so the second command needs no database at all. Keeping queries in a §.sql§ file under Git means you can rerun every answer in one command.

@project
Download the Palmer Penguins CSV or a GEO sample annotation table. Load it into a DuckDB file, then write a §queries.sql§ file with eight numbered questions and answers: counts per group, a filtered top-10, a grouped average with §HAVING§, a join with a second small table you create (e.g. island → country), and a NULL check. Run it with §duckdb practice.db < queries.sql§.

@res course | SQLBolt | https://sqlbolt.com/ | Interactive lessons in the browser; do lessons 1–12.
@res practice | SQL Murder Mystery (Knight Lab) | https://mystery.knightlab.com/ | Solve a crime with joins and filters; fun and short.
@res docs | DuckDB: SQL introduction | https://duckdb.org/docs/stable/sql/introduction | Official tour of the dialect used here.
@res course | Databases and SQL (Software Carpentry) | https://swcarpentry.github.io/sql-novice-survey/ | Carpentries lesson using a scientific survey dataset.
@res book | Select Star SQL | https://selectstarsql.com/ | Free interactive book built around one real dataset.
@res video | Khan Academy: Intro to SQL | https://www.khanacademy.org/computing/computer-programming/sql | Short video talk-throughs with challenges after each one.
@res blog | SQL queries don't start with SELECT (Julia Evans) | https://jvns.ca/blog/2019/10/03/sql-queries-don-t-start-with-select/ | One-page illustrated explanation of the evaluation order.
@res docs | sqlite3 command-line shell | https://sqlite.org/cli.html | Dot-commands such as .import, .mode, .schema and .headers.

@check I run queries in DuckDB from the CLI and from Python
@check I know the logical order in which a query is evaluated
@check I aggregate with §GROUP BY§ and filter groups with §HAVING§
@check I choose between inner and left joins deliberately
@check I find unmatched rows with a left join or §NOT EXISTS§
@check I use §IS NULL§ and know how aggregates treat NULL
@check I import a TSV into SQLite or DuckDB from the terminal and check the column types
@check I run a §.sql§ file and export a result to CSV from the shell
`,

intermediate: String.raw`
@time 8–10 h
@goal Structure long queries with CTEs
@goal Use window functions for ranking, running totals and comparisons within groups
@goal Write conditional logic with §CASE§ and conditional aggregates
@goal Combine results with §UNION ALL§ and set operations
@goal Query SQL from Python with parameters and get DataFrames back

## CTEs: name your steps
A **common table expression** (§WITH ... AS§) is a named subquery. It makes multi-step logic readable top to bottom.
~~~sql
WITH good AS (
    SELECT * FROM samples WHERE reads >= 5e6 AND rin >= 7
),
per_cond AS (
    SELECT condition, count(*) AS n FROM good GROUP BY condition
)
SELECT * FROM per_cond WHERE n >= 3;
~~~

## Window functions
A window function computes a value **for every row** using a set of related rows, without collapsing them like §GROUP BY§ does.
~~~sql
SELECT sample, condition, reads,
       rank()      OVER (PARTITION BY condition ORDER BY reads DESC) AS rnk,
       avg(reads)  OVER (PARTITION BY condition)                     AS cond_mean,
       reads - lag(reads) OVER (ORDER BY run_date)                   AS diff_prev,
       sum(reads)  OVER (ORDER BY run_date
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total
FROM samples;
~~~
¦ Function ¦ Gives
¦ §row_number()§ ¦ 1, 2, 3 … with no ties
¦ §rank()§ / §dense_rank()§ ¦ ties share a rank; rank leaves gaps, dense_rank does not
¦ §lag(x)§ / §lead(x)§ ¦ value from the previous / next row
¦ §sum(x) OVER (...)§ ¦ group total or running total
¦ §ntile(4)§ ¦ quartile number

Top N per group needs the window in a subquery or CTE, or DuckDB's §QUALIFY§ clause:
~~~sql
SELECT * FROM samples
QUALIFY row_number() OVER (PARTITION BY condition ORDER BY reads DESC) <= 3;
~~~

## CASE and conditional aggregation
~~~sql
SELECT condition,
       count(*) FILTER (WHERE rin >= 7)                AS good_rin,   -- DuckDB, PostgreSQL
       sum(CASE WHEN rin < 7 THEN 1 ELSE 0 END)        AS low_rin,    -- works everywhere
       CASE WHEN avg(rin) >= 8 THEN 'high'
            WHEN avg(rin) >= 6 THEN 'medium'
            ELSE 'low' END                             AS quality
FROM samples
GROUP BY condition;
~~~

## Stacking and comparing results
§UNION ALL§ stacks rows from queries with the same columns; §UNION§ also removes duplicates (slower). §INTERSECT§ and §EXCEPT§ return rows in both or only in the first.
~~~sql
SELECT sample FROM batch1 EXCEPT SELECT sample FROM batch2;   -- only in batch1
~~~

## SQL from Python safely
~~~python
import duckdb, sqlite3
con = duckdb.connect("practice.db")
df = con.execute("SELECT * FROM samples WHERE condition = ? AND reads >= ?",
                 ["treated", 5_000_000]).df()

# DuckDB can query a pandas DataFrame in scope by its variable name
meta = df[["sample", "condition"]]
con.sql("SELECT condition, count(*) FROM meta GROUP BY 1").show()
~~~
!> Never build SQL by pasting user input into a string (§f"... WHERE name = '{name}'"§). Use parameters (§?§ placeholders). String-building breaks on names with quotes and opens the door to SQL injection.

@ex
For each condition, return the sample with the highest read count (one row per condition, ties broken by sample name).
@hint
§row_number()§ with §ORDER BY reads DESC, sample§ inside a CTE, then keep rank 1.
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
Table §runs(run_date, reads)§: show each run with a 7-run moving average of reads.
@hint
Window frame §ROWS BETWEEN 6 PRECEDING AND CURRENT ROW§.
@sol
~~~sql
SELECT run_date, reads,
       avg(reads) OVER (ORDER BY run_date
                        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS ma7
FROM runs
ORDER BY run_date;
~~~
The first six rows average fewer than seven values; filter them out if that matters.

@ex
Show each gene's share of its sample's total count (a per-sample percentage) from §counts(gene_id, sample, count)§.
@hint
Divide by §sum(count) OVER (PARTITION BY sample)§.
@sol
~~~sql
SELECT gene_id, sample, count,
       100.0 * count / sum(count) OVER (PARTITION BY sample) AS pct_of_sample
FROM counts;
~~~

@ex
**Terminal first.** From the shell, print the three samples with the most reads in each condition as a Markdown table you can paste into a README, querying §samples.tsv§ directly.
@hint
Feed DuckDB a here-document (§<<'SQL' ... SQL§) containing the dot-command §.mode markdown§ and a query with §QUALIFY§.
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
The quotes around the first §SQL§ stop the shell from expanding anything inside the here-document.

@ex
**Terminal first, harder.** Cross-check a SQL result with an independent tool: compute the number of samples per condition once with §awk§ and once with DuckDB, and let §diff§ show any disagreement. No temporary files.
@hint
Make both commands print §condition,n§ lines sorted the same way, then compare them with process substitution: §diff <(cmd1) <(cmd2)§. DuckDB's §-noheader§ drops the header line.
@sol
~~~bash
diff \
  <(awk -F'\t' 'NR > 1 { n[$2]++ } END { for (c in n) print c "," n[c] }' samples.tsv | sort) \
  <(duckdb -csv -noheader -c "SELECT condition, count(*) FROM read_csv('samples.tsv')
                              GROUP BY condition" | sort)
~~~
No output means both agree. This assumes condition is column 2 and has no commas or quotes. Checking a number two independent ways is a cheap habit that catches wrong joins and filters.

@project
Use the public NYC TLC trip records or, for a biology twist, the Ensembl gene annotation exported as a table (BioMart: gene ID, chromosome, start, end, biotype). In DuckDB answer with CTEs and window functions: genes per chromosome and biotype; the 5 longest genes per chromosome; the cumulative share of protein-coding genes along each chromosome; gaps between consecutive genes using §lead§. Save queries in §analysis.sql§ and run them from a Python script that writes each result to CSV.

@res docs | DuckDB: Window functions | https://duckdb.org/docs/stable/sql/functions/window_functions | Every window function and frame option.
@res docs | PostgreSQL tutorial: Window functions | https://www.postgresql.org/docs/current/tutorial-window.html | The clearest short explanation of windows.
@res practice | PostgreSQL Exercises | https://pgexercises.com/ | Graded exercises on joins, aggregates and windows.
@res docs | DuckDB: Friendly SQL | https://duckdb.org/docs/stable/sql/dialect/friendly_sql | QUALIFY, GROUP BY ALL, column selectors and other time-savers.
@res course | Mode SQL tutorial (advanced) | https://mode.com/sql-tutorial/sql-window-functions | Free walk-through with practice problems.
@res video | CS50's Introduction to Databases with SQL (Harvard) | https://cs50.harvard.edu/sql/ | Free lecture videos and problem sets, from querying to views and optimisation.
@res blog | Modern SQL (Markus Winand) | https://modern-sql.com/ | Articles on window functions, FILTER and other newer SQL features, with database support tables.
@res book | The Art of PostgreSQL (Dimitri Fontaine) | https://theartofpostgresql.com/ | Paid book on writing real analytical queries instead of application loops.

@check I break long queries into named CTEs
@check I rank and pick top N per group with window functions
@check I compute running totals and moving averages with frames
@check I write conditional counts with §CASE§ or §FILTER§
@check I use §UNION ALL§, §EXCEPT§ and §INTERSECT§ correctly
@check I pass parameters instead of formatting SQL strings
@check I run multi-line SQL from the shell with a here-document
@check I cross-check a SQL result with an independent command-line tool
`,

advanced: String.raw`
@time 8–10 h
@goal Design normalised tables with keys and constraints
@goal Read a query plan and explain why a query is slow
@goal Use indexes in row stores and partitioning in analytical stores
@goal Write recursive CTEs and handle semi-structured (JSON, nested) data
@goal Choose between OLTP and OLAP databases for a job

## Schema design and constraints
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
**Normalisation** means each fact is stored once: subject sex lives in §subjects§, not repeated in every sample row, so it cannot disagree with itself. Analytical tables are often deliberately **denormalised** later for speed (see the data modelling topic). Constraints (§PRIMARY KEY§, §NOT NULL§, §CHECK§, §REFERENCES§) make the database reject bad data at the door.

## Reading query plans
~~~sql
EXPLAIN SELECT ...;          -- the plan the optimiser chose
EXPLAIN ANALYZE SELECT ...;  -- runs it and shows real time and row counts per step
~~~
Look for: full table scans on large tables where you expected a lookup; joins whose output row count explodes; filters applied late instead of early; sorts on huge inputs. Compare the **estimated** row counts with the **actual** ones: a big mismatch means the optimiser is guessing badly.

## Indexes and partitions
¦ System type ¦ Examples ¦ Speed-up tools
¦ row store (OLTP) ¦ PostgreSQL, SQLite, MySQL ¦ B-tree indexes on filter and join columns
¦ column store (OLAP) ¦ DuckDB, BigQuery, Snowflake, ClickHouse ¦ read fewer columns, partition / cluster by date or key, zone maps
~~~sql
-- SQLite / PostgreSQL
CREATE INDEX idx_counts_gene ON counts(gene_id);
EXPLAIN QUERY PLAN SELECT * FROM counts WHERE gene_id = 'ENSG00000141510';  -- SQLite

-- DuckDB: write Parquet partitioned by a column
COPY counts TO 'counts_parquet' (FORMAT parquet, PARTITION_BY (tissue));
SELECT * FROM read_parquet('counts_parquet/**/*.parquet', hive_partitioning = true)
WHERE tissue = 'liver';     -- only the liver folder is read
~~~
!> An index helps queries that select a small fraction of rows; it does not help (and can slow down) a query that reads most of the table, and every index slows down inserts. Wrapping an indexed column in a function (§WHERE lower(gene) = ...§) usually prevents its use.

## Recursive CTEs
Useful for hierarchies such as ontologies (a GO term and all its descendants):
~~~sql
WITH RECURSIVE descendants(term) AS (
    SELECT 'GO:0008150'                       -- start: biological_process
    UNION
    SELECT e.child FROM edges e
    JOIN descendants d ON e.parent = d.term
)
SELECT count(*) FROM descendants;
~~~
§UNION§ (not §UNION ALL§) stops the recursion from looping forever if the graph has cycles or repeated paths.

## Nested and JSON data
~~~sql
SELECT j.id, j.meta->>'$.tissue' AS tissue          -- DuckDB JSON extraction as text
FROM read_json_auto('records.json') j;

SELECT sample, unnest(string_split(genes, ',')) AS gene   -- one row per list element
FROM hits;
~~~

## OLTP or OLAP?
**OLTP** databases (PostgreSQL) handle many small, concurrent reads and writes with transactions: an app's back end, a LIMS. **OLAP** engines (DuckDB locally; BigQuery, Snowflake, ClickHouse at scale) scan and aggregate many rows fast: analysis and dashboards. A common pattern is to keep operational data in PostgreSQL and copy it into an analytical store for reporting.

@ex
§EXPLAIN ANALYZE§ shows a join producing 50 million rows from two tables of 10 000 rows. What is the likely cause and how do you confirm it?
@hint
Think about what happens when join keys are not unique on either side.
@sol
The key is duplicated on both sides (a many-to-many join), so each matching pair multiplies. Confirm with
~~~sql
SELECT key, count(*) FROM a GROUP BY key HAVING count(*) > 1 ORDER BY 2 DESC LIMIT 10;
~~~
on both tables, then fix the key (deduplicate, aggregate first, or join on more columns).

@ex
Design tables for: subjects, samples (each from one subject), sequencing runs, and which samples were sequenced in which run (a sample can be in several runs). Write the §CREATE TABLE§ statements.
@hint
The many-to-many relation needs its own table with a composite primary key.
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
In SQLite, §SELECT * FROM variants WHERE chrom = 'chr17' AND pos BETWEEN 7661779 AND 7687538§ is slow on 50 million rows. Speed it up and verify.
@hint
A composite index whose column order matches the equality filter then the range.
@sol
~~~sql
CREATE INDEX idx_var_chrom_pos ON variants(chrom, pos);
EXPLAIN QUERY PLAN
SELECT * FROM variants WHERE chrom = 'chr17' AND pos BETWEEN 7661779 AND 7687538;
-- expect: SEARCH variants USING INDEX idx_var_chrom_pos (chrom=? AND pos>? AND pos<?)
~~~

@ex
**Terminal first.** In the §sqlite3§ shell, measure the region query from the previous exercise before and after creating the index, and have SQLite print the plan automatically for every query.
@hint
Two dot-commands: §.timer on§ prints run time after each statement; §.eqp on§ prints the query plan before each result.
@sol
~~~bash
sqlite3 variants.db
~~~
~~~sql
.timer on
.eqp on
SELECT count(*) FROM variants WHERE chrom = 'chr17' AND pos BETWEEN 7661779 AND 7687538;
-- plan says SCAN variants: every row is read
CREATE INDEX idx_var_chrom_pos ON variants(chrom, pos);
SELECT count(*) FROM variants WHERE chrom = 'chr17' AND pos BETWEEN 7661779 AND 7687538;
-- plan now says SEARCH ... USING (COVERING) INDEX; compare the "Run Time" lines
~~~

@ex
**Terminal first, harder.** Make a complete, re-loadable backup of a SQLite database and of a DuckDB database from the shell, and show how to restore each into a fresh file.
@hint
SQLite: §.dump§ writes SQL that recreates schema and data. DuckDB: §EXPORT DATABASE 'dir' (FORMAT parquet)§ writes the schema plus one Parquet file per table; §IMPORT DATABASE 'dir'§ loads it.
@sol
~~~bash
# SQLite: plain SQL text, easy to inspect, compresses well
sqlite3 lims.db .dump | gzip > lims_backup.sql.gz
gunzip -c lims_backup.sql.gz | sqlite3 lims_restored.db
sqlite3 lims_restored.db "SELECT count(*) FROM samples;"

# DuckDB: schema + Parquet files
duckdb analysis.duckdb -c "EXPORT DATABASE 'backup_2026' (FORMAT parquet)"
duckdb restored.duckdb -c "IMPORT DATABASE 'backup_2026'"
~~~
Copying a database file while a program is writing to it can give a corrupt copy; these commands produce a consistent snapshot. Always test a restore, not just the backup.

@project
Build a small LIMS-style database for a fictional sequencing core in PostgreSQL (or SQLite): subjects, samples, libraries, runs and QC metrics with keys and constraints, plus 1 000 rows of generated data. Write ten reporting queries, add indexes where §EXPLAIN§ shows they help, and document the before/after timings. Then export the tables to partitioned Parquet and run the same reports in DuckDB, comparing speed.

@res book | Use The Index, Luke! (Markus Winand) | https://use-the-index-luke.com/ | Free book on indexes and query performance, for all major databases.
@res docs | PostgreSQL: Using EXPLAIN | https://www.postgresql.org/docs/current/using-explain.html | How to read plans and row estimates.
@res docs | SQLite: Query planning | https://www.sqlite.org/queryplanner.html | How SQLite uses indexes, with diagrams.
@res docs | DuckDB: Partitioned writes and hive partitioning | https://duckdb.org/docs/stable/data/partitioning/hive_partitioning | Partition pruning on Parquet.
@res book | Designing Data-Intensive Applications (Martin Kleppmann) | https://dataintensive.net/ | Chapter 3 explains row vs column storage and indexes.
@res video | CMU Database Group lectures | https://www.youtube.com/@CMUDatabaseGroup | Full university courses on how databases work inside: storage, indexes, query execution.
@res blog | DuckDB blog | https://duckdb.org/news/ | Deep dives on columnar execution, Parquet and new SQL features.

@check I design tables with primary keys, foreign keys and checks
@check I read §EXPLAIN ANALYZE§ output and spot row explosions
@check I know when an index helps and when it does not
@check I partition analytical data by a filter column
@check I write a recursive CTE for a hierarchy
@check I explain the difference between OLTP and OLAP systems
@check I time queries and show plans in the sqlite3 shell
@check I back up and restore SQLite and DuckDB databases from the terminal
`
}
});
