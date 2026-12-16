S2S.topic({
id: "pandas",
title: "pandas & data wrangling",
blurb: "Load, clean, reshape, join and summarise tables in Python, then scale up with faster engines when pandas gets slow.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Load CSV, TSV and Excel files into a DataFrame and inspect them
@goal Select rows and columns with §loc§, §iloc§ and boolean masks
@goal Create new columns and handle missing values
@goal Sort, count and summarise with §value_counts§ and §describe§
@goal Save a cleaned table back to disk

## DataFrames and Series
A **DataFrame** is a table: named columns, each a **Series** with one data type, sharing a row **index**. Think of it as a spreadsheet you control with code, so every step is repeatable.
~~~python
import pandas as pd

df = pd.read_csv("samples.tsv", sep="\t")   # TSV: tab separator
df.head()          # first 5 rows
df.shape           # (rows, columns)
df.dtypes          # type of each column
df.info()          # types + non-null counts + memory
df.describe()      # summary of numeric columns
df.columns.tolist()
~~~

## Reading files well
¦ Need ¦ Argument
¦ tab-separated ¦ §sep="\t"§
¦ skip comment lines ¦ §comment="#"§
¦ treat "NA", "-" as missing ¦ §na_values=["NA", "-"]§
¦ only some columns ¦ §usecols=["sample", "condition"]§
¦ force a type ¦ §dtype={"sample": "string"}§
¦ use a column as index ¦ §index_col="gene_id"§
¦ gzipped file ¦ nothing: §read_csv("x.tsv.gz")§ detects it
¦ Excel sheet ¦ §pd.read_excel("x.xlsx", sheet_name="Sheet1")§ (needs openpyxl)

## Selecting data
~~~python
df["condition"]                       # one column -> Series
df[["sample", "condition"]]           # several columns -> DataFrame
df.loc[0:4, ["sample", "reads"]]      # by LABEL (end included)
df.iloc[0:5, 0:2]                     # by POSITION (end excluded)
df[df["reads"] > 1_000_000]           # boolean mask
df[(df["condition"] == "treated") & (df["reads"] > 1e6)]   # use & | ~, with brackets
df.query("condition == 'treated' and reads > 1e6")         # same, as a string
df[df["sample"].isin(["S01", "S02"])]
~~~
!> Use §&§, §|§ and §~§ (not §and§, §or§, §not§) to combine masks, and wrap each condition in brackets. §df[a > 1 & b < 2]§ is parsed wrongly because §&§ binds tighter than §>§.

## New columns and missing values
~~~python
df["reads_M"] = df["reads"] / 1e6
df["passed"] = df["reads"] >= 5e6
df["batch"] = df["sample"].str.slice(0, 3)       # string methods via .str

df.isna().sum()                     # missing per column
df = df.dropna(subset=["condition"])  # drop rows missing a key column
df["rin"] = df["rin"].fillna(df["rin"].median())
~~~
Most methods return a **new** object: write §df = df.dropna()§. Avoid §inplace=True§; it is being phased out and makes code harder to read.

## Counting and summarising
~~~python
df["condition"].value_counts()               # counts per level
df["condition"].value_counts(normalize=True) # proportions
df.sort_values("reads", ascending=False).head(10)
df["reads"].mean(), df["reads"].median()
df.to_csv("samples_clean.tsv", sep="\t", index=False)
~~~

@ex
Load §samples.tsv§, then print how many samples have fewer than 2 million reads, and their IDs.
@hint
Build a boolean mask on §df["reads"] < 2e6§; §.sum()§ on a mask counts §True§ values.
@sol
~~~python
low = df["reads"] < 2e6
print(low.sum())
print(df.loc[low, "sample"].tolist())
~~~

@ex
The column §tissue§ has values like " Liver", "liver" and "LIVER ". Normalise them to lower case without spaces, then count each tissue.
@hint
Chain string methods: §.str.strip()§ then §.str.lower()§.
@sol
~~~python
df["tissue"] = df["tissue"].str.strip().str.lower()
df["tissue"].value_counts()
~~~

@ex
Show the three "treated" samples with the highest read counts, using only sorting and boolean masks.
@hint
Filter first, then §sort_values§, then §head(3)§.
@sol
~~~python
(df[df["condition"] == "treated"]
   .sort_values("reads", ascending=False)
   .head(3))
~~~
In the intermediate level you will do this for every condition at once with §groupby§.

@project
Download the Palmer Penguins data (§https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv§). In a notebook or script: report shape and dtypes, count missing values per column, drop rows with no body mass, add §mass_kg§, count penguins per species and island, and save the cleaned table. Write three sentences describing what you found.

@res book | Python for Data Analysis, 3rd ed. (Wes McKinney) | https://wesmckinney.com/book/ | Free online by the creator of pandas; chapters 5–7 match this level.
@res docs | pandas: 10 minutes to pandas | https://pandas.pydata.org/docs/user_guide/10min.html | Official quick tour.
@res docs | pandas getting started tutorials | https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html | Short, illustrated tutorials on reading, selecting and new columns.
@res course | Data Analysis and Visualization in Python for Ecologists (Data Carpentry) | https://datacarpentry.github.io/python-ecology-lesson/ | Hands-on lesson with real survey data.
@res book | Python Data Science Handbook, ch. 3 (Jake VanderPlas) | https://jakevdp.github.io/PythonDataScienceHandbook/03.00-introduction-to-pandas.html | Free; clear explanation of indexes.

@check I load TSV and gzipped files with the right separator and missing-value markers
@check I explain the difference between §loc§ and §iloc§
@check I combine boolean conditions with §&§ and §|§ correctly
@check I count missing values and decide whether to drop or fill
@check I clean text columns with §.str§ methods
@check I save a cleaned table without the index column
`,

intermediate: String.raw`
@time 8–10 h
@goal Summarise groups with §groupby§ and named aggregations
@goal Join tables with §merge§ and check the result
@goal Reshape between wide and long format with §melt§ and §pivot_table§
@goal Work with categorical, string and date columns efficiently
@goal Write readable method chains

## Split, apply, combine
§groupby§ splits rows into groups, applies a function to each and combines the results.
~~~python
summary = (
    df.groupby("condition")
      .agg(n=("sample", "size"),
           mean_reads=("reads", "mean"),
           median_rin=("rin", "median"))
      .reset_index()
)

# add a group statistic back to every row (same length as df)
df["reads_vs_group"] = df["reads"] / df.groupby("condition")["reads"].transform("mean")

# top 3 per group
df.sort_values("reads", ascending=False).groupby("condition").head(3)
~~~
¦ Method ¦ Returns ¦ Use for
¦ §agg§ ¦ one row per group ¦ summaries
¦ §transform§ ¦ same shape as input ¦ normalising within groups
¦ §filter§ ¦ subset of rows ¦ keep groups that meet a rule
¦ §apply§ ¦ anything ¦ last resort; slow and hard to predict

## Joining tables
~~~python
counts = pd.read_csv("counts_long.tsv", sep="\t")      # gene, sample, count
meta   = pd.read_csv("samples.tsv", sep="\t")          # sample, condition, ...

merged = counts.merge(meta, on="sample", how="left",
                      validate="many_to_one", indicator=True)
merged["_merge"].value_counts()     # rows with no metadata show as "left_only"
~~~
§validate§ raises an error if the key is not unique where you expect it to be; §indicator=True§ shows which side each row came from. Both catch silent mistakes.

!> A join on a key with duplicates multiplies rows. Always compare §len()§ before and after a merge. If the row count grows unexpectedly, the key is not unique.

## Wide and long
Count matrices are **wide** (genes × samples). Plotting and modelling tools usually want **long** (tidy) data: one row per observation.
~~~python
wide = pd.read_csv("counts.tsv", sep="\t", index_col="gene_id")
long = (wide.reset_index()
            .melt(id_vars="gene_id", var_name="sample", value_name="count"))

back = long.pivot_table(index="gene_id", columns="sample",
                        values="count", aggfunc="sum", fill_value=0)
~~~
Use §pivot§ when each index/column pair appears once; §pivot_table§ when duplicates must be aggregated.

## Types that save memory and bugs
~~~python
df["condition"] = df["condition"].astype("category")
df["date"] = pd.to_datetime(df["date"], format="%Y-%m-%d")
df["month"] = df["date"].dt.to_period("M")
df["sample"] = df["sample"].astype("string")
df.memory_usage(deep=True)
~~~
Category columns store each label once; on a column with a few repeated values in millions of rows this cuts memory many times over and also fixes the order of levels in plots.

## Method chains
~~~python
result = (
    pd.read_csv("samples.tsv", sep="\t")
      .dropna(subset=["condition"])
      .assign(reads_M=lambda d: d["reads"] / 1e6)
      .query("reads_M >= 5")
      .groupby("condition", observed=True)["reads_M"].median()
)
~~~
§assign§ with a §lambda§ refers to the DataFrame at that point in the chain. Chains read top to bottom like a recipe and leave no half-finished variables behind.

@ex
From a long table §counts§ (gene_id, sample, count) and §meta§ (sample, condition), compute mean count per gene per condition, as a wide table with one column per condition.
@hint
Merge, then §groupby(["gene_id", "condition"])§, then §unstack§ (or use §pivot_table§ directly).
@sol
~~~python
out = (counts.merge(meta, on="sample", validate="many_to_one")
             .pivot_table(index="gene_id", columns="condition",
                          values="count", aggfunc="mean"))
~~~

@ex
Keep only genes that have a count of at least 10 in at least 3 samples, starting from the wide matrix §wide§ (genes × samples).
@hint
§(wide >= 10)§ is a boolean DataFrame; §.sum(axis=1)§ counts per row.
@sol
~~~python
keep = (wide >= 10).sum(axis=1) >= 3
filtered = wide.loc[keep]
print(f"{keep.sum()} of {len(keep)} genes kept")
~~~

@ex
After §a.merge(b, on="id")§ your table has more rows than §a§. Write two lines that find the cause.
@hint
Look for duplicated keys in §b§.
@sol
~~~python
dups = b[b["id"].duplicated(keep=False)].sort_values("id")
print(dups)
~~~
Then decide: drop exact duplicates, aggregate them, or fix the source data. Add §validate="many_to_one"§ so the problem cannot return silently.

@project
Use the GTEx or any public RNA-seq count matrix with sample metadata (for example the §airway§ dataset exported from Bioconductor, or a GEO series matrix). Build a tidy table with one row per gene × sample including metadata; filter low-count genes; compute CPM per sample (§count / library size × 1e6§); summarise median CPM per gene per condition; export both the tidy and summary tables. Write it as one script with method chains and a §main()§ function.

@res book | Python for Data Analysis, ch. 8 and 10 | https://wesmckinney.com/book/data-wrangling.html | Joins, reshaping and group operations in depth.
@res docs | pandas: Group by user guide | https://pandas.pydata.org/docs/user_guide/groupby.html | agg, transform and filter explained with examples.
@res docs | pandas: Merge, join and concatenate | https://pandas.pydata.org/docs/user_guide/merging.html | Every join option, with diagrams.
@res docs | pandas: Reshaping and pivot tables | https://pandas.pydata.org/docs/user_guide/reshaping.html | melt, pivot, stack and unstack.
@res article | Tidy Data (Hadley Wickham, J. Stat. Softw. 2014) | https://www.jstatsoft.org/article/view/v059i10 | The paper behind the long-format idea.
@res practice | Effective pandas exercises (pandas-exercises) | https://github.com/guipsamora/pandas_exercises | Graded exercises with solutions on real datasets.

@check I summarise groups with named aggregations
@check I know when to use §transform§ instead of §agg§
@check I merge with §validate§ and check row counts afterwards
@check I convert between wide and long format in both directions
@check I use categorical and datetime types where they fit
@check I write multi-step cleaning as a readable method chain
`,

advanced: String.raw`
@time 10–12 h
@goal Explain Copy-on-Write and avoid chained-assignment bugs
@goal Make pandas code fast with vectorisation and the right dtypes
@goal Handle data larger than memory with chunks, Parquet, Polars or DuckDB
@goal Validate DataFrames with a schema before analysis

## Copy-on-Write (CoW)
In **pandas 3.0** Copy-on-Write is the default (in pandas 2.x you can switch it on with §pd.options.mode.copy_on_write = True§). Every object derived from another behaves as a copy: changing it never changes the parent. The practical consequences:
~~~python
sub = df[df["reads"] > 1e6]
sub["flag"] = True          # changes sub only, never df; no warning needed

# chained assignment never works under CoW:
df[df["reads"] > 1e6]["flag"] = True        # does NOT modify df
# write it as a single loc call instead:
df.loc[df["reads"] > 1e6, "flag"] = True
~~~
Copies are made lazily, only when something is written, so CoW also avoids many unnecessary defensive §.copy()§ calls.

> pandas 3.0 also uses a dedicated string dtype (§str§) by default for text columns, backed by PyArrow when it is installed. Code comparing §dtype == object§ to find text columns should use §pd.api.types.is_string_dtype§ instead.

## Speed: vectorise first
¦ Approach ¦ Relative speed ¦ Note
¦ column arithmetic, §np.where§, §.str§, §.dt§ ¦ fastest ¦ runs in compiled code
¦ §groupby§ with built-in names (§"mean"§) ¦ fast ¦ avoid passing Python lambdas
¦ §.map(dict)§ ¦ fast ¦ lookups
¦ §.apply(func, axis=1)§ ¦ slow ¦ a Python call per row
¦ §for i, row in df.iterrows()§ ¦ slowest ¦ almost never needed
~~~python
import numpy as np
df["status"] = np.where(df["reads"] >= 5e6, "pass", "fail")
df["level"] = pd.cut(df["rin"], bins=[0, 6, 8, 10], labels=["low", "mid", "high"])
df["group"] = df["sample"].map(sample_to_group)
~~~
Measure before optimising: §%timeit§ in Jupyter, or §python -m cProfile -s cumtime script.py§.

## Bigger data
~~~python
# 1. read only what you need, in chunks
totals = None
for chunk in pd.read_csv("big.tsv.gz", sep="\t", usecols=["gene", "count"],
                         chunksize=1_000_000):
    part = chunk.groupby("gene")["count"].sum()
    totals = part if totals is None else totals.add(part, fill_value=0)

# 2. store as Parquet: columnar, compressed, keeps dtypes
df.to_parquet("table.parquet")       # needs pyarrow
pd.read_parquet("table.parquet", columns=["gene", "count"])
~~~

### Polars: a lazy, multi-threaded DataFrame library
~~~python
import polars as pl
out = (
    pl.scan_parquet("table.parquet")          # lazy: nothing read yet
      .filter(pl.col("count") > 0)
      .group_by("gene")
      .agg(pl.col("count").sum().alias("total"))
      .collect()                              # optimised plan runs here
)
~~~

### DuckDB: SQL directly on files and DataFrames
~~~python
import duckdb
duckdb.sql("""
    SELECT gene, sum(count) AS total
    FROM 'table.parquet'
    GROUP BY gene ORDER BY total DESC LIMIT 10
""").df()
~~~
Rule of thumb: pandas for tables that fit comfortably in memory (up to a few GB) and for the wide library support; Polars or DuckDB when data is larger, when you want speed from all cores, or when queries read naturally as SQL.

!> §float64§ cannot hold large integer IDs exactly beyond 2^53, and a missing value in an §int64§ column historically turned the column into floats. Use nullable dtypes (§"Int64"§, §"string"§, §"boolean"§) or §dtype_backend="pyarrow"§ in §read_csv§ to keep types honest.

## Validate before you analyse
~~~python
import pandera.pandas as pa

schema = pa.DataFrameSchema({
    "sample":    pa.Column(str, unique=True),
    "condition": pa.Column(str, pa.Check.isin(["control", "treated"])),
    "reads":     pa.Column(int, pa.Check.ge(0)),
    "rin":       pa.Column(float, pa.Check.in_range(0, 10), nullable=True),
})
schema.validate(df)        # raises a clear error listing failing rows
~~~
A schema at the start of a script turns "the plot looks odd" into "row 41 has condition 'Treated'".

@ex
This code raises no error but §df§ is unchanged. Why, and how do you fix it? §df[df.gene == "TP53"]["count"] = 0§
@hint
Two indexing steps in a row create an intermediate object.
@sol
The first §[...]§ returns a new object; the assignment changes that temporary object. Under Copy-on-Write this never propagates to §df§. Use one §loc§ call:
~~~python
df.loc[df["gene"] == "TP53", "count"] = 0
~~~

@ex
Replace this loop with vectorised code: for each row, §score = log2(count + 1)§ if §count > 0§ else §0§.
@hint
§np.log2§ works on whole columns; §np.where§ picks between two arrays.
@sol
~~~python
df["score"] = np.where(df["count"] > 0, np.log2(df["count"] + 1), 0.0)
~~~
(Here §log2(0 + 1) = 0§ anyway, so §np.log2(df["count"] + 1)§ alone is equivalent.)

@ex
A 20 GB gzipped TSV has columns §sample, gene, count§. Get the total count per sample without loading it all. Give a DuckDB and a Polars answer.
@hint
DuckDB can query a gzipped CSV by name with §read_csv§; Polars has §scan_csv§.
@sol
~~~python
duckdb.sql("""SELECT sample, sum(count) AS total
              FROM read_csv('big.tsv.gz', delim='\t', header=true)
              GROUP BY sample""").df()

(pl.scan_csv("big.tsv.gz", separator="\t")
   .group_by("sample").agg(pl.col("count").sum())
   .collect(engine="streaming"))
~~~
A gzipped text file cannot be split for parallel reading or skipped through by column, so convert it once to Parquet; every later query becomes much faster.

@project
Take a large public table (for example the GTEx gene TPM file, several GB, or a gnomAD summary TSV). Convert it once to Parquet; then answer the same three questions (top genes by median, per-tissue counts, a filtered subset) with pandas, Polars and DuckDB. Time each with §time.perf_counter§, report memory with §/usr/bin/time -v§ (Linux) and write a short table comparing them. Add a pandera schema for the cleaned output.

@res docs | pandas: Copy-on-Write | https://pandas.pydata.org/docs/user_guide/copy_on_write.html | Official explanation, migration notes and examples.
@res docs | pandas: Enhancing performance / scaling to large datasets | https://pandas.pydata.org/docs/user_guide/scale.html | Chunking, dtypes and other engines.
@res docs | Polars user guide | https://docs.pola.rs/user-guide/ | Expressions, lazy API and streaming.
@res docs | DuckDB Python API | https://duckdb.org/docs/stable/clients/python/overview | Querying DataFrames and files with SQL.
@res docs | pandera documentation | https://pandera.readthedocs.io/en/stable/ | DataFrame schemas and checks.
@res book | Effective Pandas (Matt Harrison) | https://github.com/mattharrison/effective_pandas_book | Book companion repo; method chaining style throughout.

@check I explain what Copy-on-Write changes and why chained assignment fails
@check I replace row loops and §apply§ with vectorised operations
@check I profile code before trying to speed it up
@check I store intermediate tables as Parquet with sensible dtypes
@check I run the same query in Polars or DuckDB when pandas is too slow
@check I validate input tables with a schema
`
}
});
