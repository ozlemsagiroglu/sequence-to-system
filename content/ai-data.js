S2S.topic({
id: "ai-data",
title: "AI-ready datasets",
blurb: "Turn raw tables and documents into documented, clean, versioned datasets that models and agents can use safely: data cards, deduplication, PII handling, chunking, JSONL and embeddings.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Explain what makes a dataset "AI-ready" beyond being clean
@goal Write a dataset card (datasheet) covering origin, contents, uses and limits
@goal Apply the FAIR principles and choose a license
@goal Clean a tabular dataset reproducibly and record every change
@goal Split data into train, validation and test sets without leakage

## What "AI-ready" means
A dataset is ready for AI when someone else (or a model pipeline) can use it **correctly** without asking you questions. That needs:
- **Clean, consistent values**: types, units, categories and missing values handled the same way everywhere.
- **Documentation**: where it came from, what each field means, known problems, intended uses.
- **Legal and ethical clearance**: license, consent, no unexpected personal data.
- **Reproducibility**: the cleaning code and a version identifier, so results can be traced.
- **A machine-friendly format**: Parquet or JSON Lines with a schema, not a spreadsheet with merged cells.

## Dataset cards and datasheets
"Datasheets for Datasets" (Gebru et al.) proposed answering a standard set of questions for every dataset; Hugging Face **dataset cards** are a practical version: a §README.md§ with YAML metadata at the top.
~~~markdown
---
license: cc-by-4.0
language: [en]
task_categories: [tabular-classification]
size_categories: [1K<n<10K]
---
# Liver RNA-seq QC metrics

## Dataset summary
QC metrics for 2,314 liver RNA-seq libraries sequenced 2021–2025 at <lab>.

## Fields
| field | type | description |
| sample_id | string | anonymised ID, S0001–S2314 |
| rin | float | RNA integrity number, 1–10; null if not measured |
| passed_qc | bool | label: library passed manual QC |

## Collection and processing
How samples were collected, which pipeline version computed the metrics, what was removed and why.

## Intended uses and limitations
Training QC classifiers. Not suitable for clinical decisions. Brain tissue is absent.

## Personal and sensitive information
No direct identifiers. Ages are binned to 10-year groups.
~~~

## FAIR principles
¦ Principle ¦ Means ¦ In practice
¦ Findable ¦ others can discover it ¦ persistent identifier (DOI), rich metadata, indexed in a repository
¦ Accessible ¦ can be retrieved by standard means ¦ HTTPS download, clear access conditions (even if restricted)
¦ Interoperable ¦ works with other data and tools ¦ open formats, standard vocabularies (ontologies, units)
¦ Reusable ¦ can be reused correctly ¦ license, provenance, detailed documentation
Zenodo gives free DOIs for datasets and code; Hugging Face Hub is the common home for ML datasets.

## Licensing
¦ License ¦ Allows ¦ Note
¦ CC0 ¦ anything ¦ public domain dedication
¦ CC BY 4.0 ¦ anything with attribution ¦ common for open data
¦ CC BY-NC ¦ non-commercial only ¦ blocks many companies from using it
¦ ODbL ¦ share-alike for databases ¦ used by OpenStreetMap
¦ Custom / data use agreement ¦ what the agreement says ¦ typical for clinical data
!> "Publicly downloadable" does not mean "free to use for training". Check the license and terms of every source, and keep a record. Data from human participants also needs consent that covers the new use.

## Reproducible cleaning
Never clean by hand in a spreadsheet. Write a script that reads the raw file and writes the clean one, so every change is visible and repeatable:
~~~python
import pandas as pd
raw = pd.read_csv("raw/qc_metrics.csv", dtype=str)
df = raw.copy()
df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
df["rin"] = pd.to_numeric(df["rin"].replace({"NA": None, "n/a": None, "-": None}), errors="coerce")
df["tissue"] = df["tissue"].str.strip().str.lower().replace({"lvr": "liver"})
df = df.drop_duplicates()
print(f"rows: {len(raw)} -> {len(df)}; rin missing: {df['rin'].isna().mean():.1%}")
df.to_parquet("clean/qc_metrics.parquet", index=False)
~~~

## Splits without leakage
A model is evaluated on a **test** set it never saw. **Leakage** is any way test information reaches training, making results look better than they are.
- Split by **group** when rows are related: all samples from one patient go in the same split (§GroupShuffleSplit§ in scikit-learn).
- Split by **time** when predicting the future: train on older data, test on newer.
- Remove **near-duplicates** across splits (see Intermediate).
- Fix the random seed and save the split assignment as a column.

@ex
Your dataset has 3 samples per patient. A random 80/20 row split gives 0.95 accuracy; a patient-level split gives 0.78. Which number do you report, and why?
@hint
Which split matches how the model will be used on new patients?
@sol
Report 0.78. With a row split, samples from the same patient appear in both training and test, so the model can recognise the patient rather than learn the general pattern. New patients are never in the training data, so the patient-level split estimates real performance.

@ex
Write the "Intended uses and limitations" and "Personal information" sections of a dataset card for a dataset of your own.
@hint
Who should not use it? What populations, tissues or time periods are missing? What could identify a person?
@sol
A good answer names concrete limits ("only European-ancestry donors; only Illumina NovaSeq; RIN measured with two different instruments before and after 2023") and concrete protections ("dates shifted per patient; ages binned; free-text notes removed"), not general phrases like "use responsibly".

@ex
Create a group-aware train/test split and save the assignment.
@hint
§sklearn.model_selection.GroupShuffleSplit§ with §groups=df["patient_id"]§.
@sol
~~~python
from sklearn.model_selection import GroupShuffleSplit
gss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
train_idx, test_idx = next(gss.split(df, groups=df["patient_id"]))
df["split"] = "train"
df.loc[df.index[test_idx], "split"] = "test"
assert not set(df.loc[df.split == "train", "patient_id"]) & set(df.loc[df.split == "test", "patient_id"])
~~~

@ex
**In the terminal:** check your saved split for leakage and balance without opening Python: rows and patients per split, the share of §passed_qc§ in each, and any patient that appears in more than one split.
@hint
The DuckDB CLI reads Parquet directly. §count(DISTINCT split) > 1§ per patient finds leaks. Cast a boolean to an integer to average it.
@sol
~~~bash
duckdb <<'SQL'
SELECT split, count(*) AS rows, count(DISTINCT patient_id) AS patients,
       round(avg(passed_qc::INTEGER), 3) AS pass_rate
FROM 'clean/qc_metrics.parquet' GROUP BY ALL ORDER BY split;

SELECT patient_id FROM 'clean/qc_metrics.parquet'
GROUP BY patient_id HAVING count(DISTINCT split) > 1;
SQL
~~~
The second query must return no rows. Very different pass rates between splits are worth a sentence in the dataset card.

@ex
**In the terminal:** before you publish, create a checksum manifest so anyone can verify they have exactly your files. Then simulate a corrupted download and show that verification catches it.
@hint
§sha256sum files > SHA256SUMS§ writes the manifest; §sha256sum -c SHA256SUMS§ checks it (on macOS: §shasum -a 256§). Work on a copy when you simulate corruption.
@sol
~~~bash
cd release/
sha256sum *.parquet README.md > SHA256SUMS
sha256sum -c SHA256SUMS                 # every line: OK

cp -r ../release /tmp/check && cd /tmp/check
echo "x" >> qc_metrics.parquet           # damage one file
sha256sum -c SHA256SUMS                 # qc_metrics.parquet: FAILED
~~~
Publish §SHA256SUMS§ next to the data and mention it in the card. Zenodo and the Hugging Face Hub also show checksums, but a manifest travels with the files.

@project
Pick a public dataset in your field (for example a GEO series' metadata plus a processed matrix). Write §clean.py§, produce a Parquet file with a saved, group-aware split column, and write a full dataset card (summary, fields table, collection, processing, intended uses, limitations, personal information, license, citation). Publish it on Zenodo or the Hugging Face Hub if the license allows; otherwise keep it in a private repository.

@res paper | Datasheets for Datasets (Gebru et al.) | https://arxiv.org/abs/1803.09010 | The questions every dataset should answer.
@res docs | Hugging Face: dataset cards | https://huggingface.co/docs/hub/datasets-cards | Card structure and YAML metadata.
@res docs | GO FAIR: FAIR principles | https://www.go-fair.org/fair-principles/ | The 15 sub-principles explained.
@res docs | Creative Commons licenses | https://creativecommons.org/licenses/ | What each license allows.
@res docs | scikit-learn: cross-validation and group splits | https://scikit-learn.org/stable/modules/cross_validation.html | Group, stratified and time-series splitters.
@res paper | The FAIR Guiding Principles (Wilkinson et al., 2016) | https://www.nature.com/articles/sdata201618 | The original open-access paper defining FAIR.
@res course | Hugging Face LLM course: the Datasets library | https://huggingface.co/learn/llm-course/chapter5/1 | Free chapter on loading, cleaning and sharing datasets.
@res video | Hugging Face on YouTube | https://www.youtube.com/@HuggingFace | Official tutorials, including Hub and Datasets walkthroughs.

@check I can list what makes a dataset AI-ready beyond clean values
@check I wrote a dataset card with uses, limitations and personal-information sections
@check I can explain the four FAIR principles with examples
@check I check the license and consent of every source I use
@check All my cleaning is in a script, never by hand
@check I split data by group or time when rows are related
@check I check splits and publish checksums from the terminal
`,

intermediate: String.raw`
@time 8–10 h
@goal Remove exact and near-duplicate records and documents
@goal Detect and remove or mask personal information
@goal Parse documents to text and split them into chunks with metadata
@goal Write JSON Lines datasets for fine-tuning and evaluation
@goal Validate records against a schema

## Deduplication
Duplicates inflate some examples, bias models and leak between splits.
- **Exact**: identical after normalisation (lower-case, trimmed whitespace). Hash each record and drop repeats.
- **Near-duplicate**: almost identical (a document with a changed footer). Use MinHash with locality-sensitive hashing (LSH) on word shingles.
~~~python
import hashlib, re
def norm(t): return re.sub(r"\s+", " ", t.lower()).strip()
seen, unique = set(), []
for doc in docs:
    h = hashlib.sha256(norm(doc["text"]).encode()).hexdigest()
    if h not in seen:
        seen.add(h); unique.append(doc)
~~~
~~~python
from datasketch import MinHash, MinHashLSH
def mh(text, k=5):
    m = MinHash(num_perm=128)
    words = text.lower().split()
    for i in range(max(1, len(words) - k + 1)):
        m.update(" ".join(words[i:i + k]).encode())
    return m

lsh = MinHashLSH(threshold=0.8, num_perm=128)   # ~80% Jaccard similarity
keep = []
for i, doc in enumerate(unique):
    m = mh(doc["text"])
    if not lsh.query(m):                         # nothing similar kept yet
        lsh.insert(str(i), m); keep.append(doc)
~~~

## Personal information (PII)
Names, e-mail addresses, phone numbers, addresses, ID numbers, exact dates of birth, and in health data also medical record numbers and rare diagnoses combined with location. Options:
¦ Technique ¦ Example ¦ Reversible?
¦ Removal ¦ drop the free-text notes column ¦ no
¦ Masking ¦ "Call me at [PHONE]" ¦ no
¦ Pseudonymisation ¦ patient name → P0042 (key kept separately) ¦ yes, with the key
¦ Generalisation ¦ age 54 → 50–59; postcode → region ¦ no
¦ Date shifting ¦ all dates of one patient moved by the same random offset ¦ no
Microsoft Presidio combines regular expressions and named-entity recognition to find and anonymise PII:
~~~python
from presidio_analyzer import AnalyzerEngine
from presidio_anonymizer import AnonymizerEngine
text = "Patient John Smith (john@example.org) was seen on 3 May."
results = AnalyzerEngine().analyze(text=text, language="en")
print(AnonymizerEngine().anonymize(text=text, analyzer_results=results).text)
# Patient <PERSON> (<EMAIL_ADDRESS>) was seen on <DATE_TIME>.
~~~
!> Automatic PII detection misses things (unusual names, IDs in odd formats, identifiers in other languages). Treat it as a first pass, sample the output by hand, and remember that pseudonymised data is still personal data under GDPR.

## Documents to chunks
Retrieval and many agent tasks work on **chunks**: passages small enough to embed and fit into a prompt, large enough to make sense alone.
1. **Parse** to text, keeping structure: headings, tables, page numbers (tools: §pypdf§, §pymupdf§, Docling, Unstructured).
2. **Clean**: remove repeated headers and footers, fix hyphenation, normalise whitespace.
3. **Split**: by structure first (sections, paragraphs), then by length with a small overlap.
4. **Attach metadata**: source, title, section, page, date, license, a stable chunk ID.
~~~python
def chunk(text, size=1200, overlap=200):
    """Split on paragraph boundaries into chunks of about size characters."""
    paras, chunks, cur = [p.strip() for p in text.split("\n\n") if p.strip()], [], ""
    for p in paras:
        if cur and len(cur) + len(p) > size:
            chunks.append(cur)
            cur = cur[-overlap:]                     # carry a little context over
        cur = (cur + "\n\n" + p).strip()
    if cur: chunks.append(cur)
    return chunks

records = [{"id": f"{doc_id}-{i:04d}", "text": c, "source": path, "section": sec}
           for i, c in enumerate(chunk(text))]
~~~
Typical starting sizes are 200–800 tokens with 10–20% overlap; tune them with retrieval evaluation (see the RAG topic).

## JSON Lines
One JSON object per line: streamable, appendable and the standard input for fine-tuning and evaluation tools.
~~~json
{"id": "q-0001", "messages": [{"role": "user", "content": "What does RIN measure?"}, {"role": "assistant", "content": "RNA integrity, on a scale from 1 (degraded) to 10 (intact)."}]}
{"id": "q-0002", "messages": [{"role": "user", "content": "Is RIN 4 acceptable for RNA-seq?"}, {"role": "assistant", "content": "Usually not for poly-A selection; consider rRNA depletion protocols."}]}
~~~
~~~json
{"id": "ev-001", "input": "Which gene encodes p53?", "expected": "TP53", "tags": ["genetics", "easy"]}
~~~
Exact field names depend on the tool (chat "messages" lists are the common fine-tuning format; evaluation sets usually have input, expected output and tags). Write with §json.dumps(obj, ensure_ascii=False)§ one per line, and read back with §pd.read_json(path, lines=True)§.

## Validate every record
~~~python
from pydantic import BaseModel, Field
class Chunk(BaseModel):
    id: str
    text: str = Field(min_length=50, max_length=6000)
    source: str
    section: str | None = None

bad = []
with open("chunks.jsonl", encoding="utf-8") as f:
    for n, line in enumerate(f, 1):
        try: Chunk.model_validate_json(line)
        except Exception as e: bad.append((n, str(e)[:120]))
print(len(bad), "invalid lines")
~~~

@ex
Why must deduplication happen **before** the train/test split, and what goes wrong otherwise?
@hint
Think about a document and its near-copy ending up on different sides.
@sol
If near-duplicates are split across train and test, the model has effectively seen test examples during training, so test scores are inflated (leakage). Deduplicate the whole corpus first, then split, ideally grouping by source as well.

@ex
Write a function that masks e-mail addresses and phone-number-like strings with regular expressions, and list two kinds of PII it will miss.
@hint
§re.sub§ with a simple e-mail pattern and a digit-run pattern.
@sol
~~~python
import re
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"\+?\d[\d\s().-]{7,}\d")
def mask(t): return PHONE.sub("[PHONE]", EMAIL.sub("[EMAIL]", t))
~~~
It misses names, addresses, record numbers in unusual formats and indirect identifiers (rare disease plus small town). It may also mask non-PII numbers such as long accession IDs, so check samples by hand.

@ex
Convert a folder of Markdown files into §chunks.jsonl§ with one chunk per §##§ section, each with §id§, §source§, §section§ and §text§.
@hint
Split on lines that start with §## §; keep the heading text as §section§.
@sol
~~~python
import json, re
from pathlib import Path
with open("chunks.jsonl", "w", encoding="utf-8") as out:
    for p in Path("docs").glob("*.md"):
        parts = re.split(r"(?m)^## ", p.read_text(encoding="utf-8"))
        for i, part in enumerate(parts):
            title, _, body = part.partition("\n") if i else ("(intro)", "", part)
            if body.strip():
                rec = {"id": f"{p.stem}-{i:03d}", "source": str(p), "section": title.strip(), "text": body.strip()}
                out.write(json.dumps(rec, ensure_ascii=False) + "\n")
~~~

@ex
**In the terminal:** get to know §chunks.jsonl§ with §jq§: how many records, how many chunks per source (top 10), which IDs are duplicated, and which chunks are shorter than 50 characters?
@hint
§jq -r '.field'§ prints one raw value per record; combine with §sort§, §uniq -c§ and §uniq -d§. §select(...)§ keeps only matching records; §-c§ prints them compactly.
@sol
~~~bash
wc -l chunks.jsonl
jq -r '.source' chunks.jsonl | sort | uniq -c | sort -nr | head
jq -r '.id' chunks.jsonl | sort | uniq -d                  # should print nothing
jq -c 'select((.text | length) < 50) | {id, text}' chunks.jsonl | head
~~~
These four commands catch most broken exports in seconds, before any Python code runs.

@ex
**In the terminal:** classify every line of §chunks.jsonl§ as valid, invalid JSON or missing a required field (§id§, §text§), and count exact duplicate texts after normalising case and whitespace.
@hint
§jq -R§ reads each line as a raw string; §try (fromjson ...) catch "..."§ handles broken lines. §gsub("\\s+"; " ")§ and §ascii_downcase§ normalise text so each record prints on one line.
@sol
~~~bash
jq -R -r 'try (fromjson | if has("id") and has("text") then "ok" else "missing-field" end)
          catch "invalid-json"' chunks.jsonl | sort | uniq -c

jq -r '.text | gsub("\\s+"; " ") | ascii_downcase' chunks.jsonl | sort | uniq -d | wc -l
~~~
The first command should print only an §ok§ count. The second gives the number of texts that occur more than once: remove those before you split or embed.

@project
Build a document dataset for a future assistant: collect 50–200 documents you are allowed to use (protocols, SOPs, open-access papers, documentation). Parse, clean, deduplicate (exact and MinHash), mask PII, chunk with metadata, validate with Pydantic, and write §chunks.jsonl§. Also write 30 question–answer pairs as §eval.jsonl§ with the chunk IDs that contain each answer. Add a dataset card with counts at each step.

@res docs | Microsoft Presidio | https://microsoft.github.io/presidio/ | PII detection and anonymisation for text and images.
@res docs | datasketch: MinHash LSH | https://ekzhu.com/datasketch/lsh.html | Near-duplicate detection at scale.
@res docs | Docling | https://docling-project.github.io/docling/ | Converts PDF, DOCX and HTML into structured text, including tables.
@res docs | JSON Lines format | https://jsonlines.org/ | The one-object-per-line convention.
@res docs | Pydantic | https://docs.pydantic.dev/latest/ | Schema validation for records.
@res paper | Deduplicating Training Data Makes Language Models Better (Lee et al.) | https://arxiv.org/abs/2107.06499 | Evidence for why deduplication matters.
@res blog | Chunking strategies for LLM applications (Pinecone) | https://www.pinecone.io/learn/chunking-strategies/ | Fixed, structural and semantic chunking compared.
@res tool | jq manual | https://jqlang.org/manual/ | Filters, select, regular expressions and error handling for JSON in the terminal.

@check I remove exact duplicates with hashing and near-duplicates with MinHash
@check I deduplicate before splitting
@check I can choose between removal, masking, pseudonymisation and generalisation for PII
@check I review automatic PII detection results by hand
@check I parse documents and chunk them by structure with metadata and stable IDs
@check I write and read JSON Lines and validate every record
@check I inspect and validate JSONL files with jq in the terminal
`,

advanced: String.raw`
@time 10–12 h
@goal Create and compare embeddings and know their limits
@goal Version datasets with DVC or the Hugging Face Hub and tie them to code
@goal Measure dataset quality with automated checks and human review
@goal Build synthetic data responsibly and filter it
@goal Publish a dataset with provenance, a card and a reproducible pipeline

## Embeddings in one page
An **embedding** is a vector of numbers (for example 384 or 1024 values) representing the meaning of a text, so that similar texts have vectors pointing in similar directions. Similarity is usually measured with **cosine similarity**.
~~~python
from sentence_transformers import SentenceTransformer
model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")   # small, runs on a laptop
texts = ["RNA integrity number", "RIN score of the library", "Docker container image"]
emb = model.encode(texts, normalize_embeddings=True)   # unit vectors
print(emb @ emb.T)     # dot product = cosine similarity for unit vectors
~~~
¦ Choice ¦ Consider
¦ Model ¦ domain (biomedical vs general), language, size, license; check the MTEB leaderboard
¦ Dimension ¦ more dimensions cost more storage; many models allow truncation
¦ Input length ¦ text beyond the model's maximum is silently cut off
¦ Hosted API vs local ¦ quality and convenience vs cost, privacy and reproducibility
!> Embeddings from different models (or versions of one model) are not comparable. Store the model name and version with every vector, and re-embed everything when you switch.

Embeddings also help **curate** data: cluster them to find topics, spot near-duplicates that MinHash misses (paraphrases), and find outliers.

## Versioning data
Git is not made for large files. Two common solutions:
~~~bash
# DVC: data versioned alongside code, stored in S3, GCS, SSH or a local cache
pip install "dvc[s3]"
dvc init
dvc add data/chunks.jsonl            # creates data/chunks.jsonl.dvc (small pointer file)
git add data/chunks.jsonl.dvc data/.gitignore
git commit -m "chunks v1"
dvc remote add -d store s3://my-lab-data-2026/dvc
dvc push                             # uploads the data
git tag data-v1
# later, anyone can: git checkout data-v1 && dvc pull
~~~
~~~python
# Hugging Face Hub: datasets are git repositories with large-file storage
from datasets import load_dataset
ds = load_dataset("json", data_files={"train": "train.jsonl", "test": "test.jsonl"})
ds.push_to_hub("your-name/lab-qa", private=True)
again = load_dataset("your-name/lab-qa", revision="main")   # or a commit hash
~~~
DVC can also define a **pipeline** (§dvc.yaml§ stages with inputs and outputs) so §dvc repro§ re-runs only the steps whose inputs changed, which gives you provenance from raw data to final dataset.

## Measuring dataset quality
¦ Check ¦ How
¦ Schema and ranges ¦ Pydantic, pandera, Great Expectations
¦ Duplicates and leakage ¦ hash and MinHash across splits; embedding similarity
¦ Label quality ¦ inter-annotator agreement (Cohen's kappa); confident learning (cleanlab) to flag likely mislabels
¦ Coverage and balance ¦ counts by class, source, time, subgroup
¦ Text quality ¦ length distribution, language ID, encoding errors, boilerplate ratio
¦ Human review ¦ read a random sample of at least 50–100 records every release
Report these numbers in the dataset card for each version.

## Synthetic data
Language models can generate questions, answers or paraphrases to enlarge small datasets. Done carelessly, this adds errors, repetition and the generator's biases.
- Ground generation in real source chunks and keep the chunk ID.
- Filter: deduplicate, check the answer is supported by the chunk (a second model or a rule), drop low-quality items.
- Label synthetic records as synthetic in a column; never mix them silently with real ones.
- Keep evaluation sets human-written or human-verified.
- Check the generator's terms of use permit using outputs for your purpose.

## Provenance
For every released version, record: source list with licenses and access dates, code commit, parameters (chunk size, thresholds), counts at each step, known issues. Standards such as **Croissant** (ML dataset metadata in JSON-LD, supported by Hugging Face, Kaggle and OpenML) make this machine-readable.

@ex
You re-embedded half of your chunks with a newer model version and search quality dropped. Why?
@hint
Compare a query vector from one model with document vectors from another.
@sol
Vectors from different models live in different spaces, so similarities between them are meaningless. Re-embed the whole collection with one model, store the model name and version in metadata, and make the pipeline refuse to mix versions.

@ex
Set up DVC for §data/raw§ and §data/chunks.jsonl§ with a two-stage pipeline (clean, chunk) and show how to reproduce version 1 later.
@hint
§dvc stage add -n clean -d ... -o ... python clean.py§; then §git tag§.
@sol
~~~bash
dvc init
dvc add data/raw
dvc stage add -n clean -d clean.py -d data/raw -o data/clean python clean.py
dvc stage add -n chunk -d chunk.py -d data/clean -o data/chunks.jsonl python chunk.py
dvc repro
git add dvc.yaml dvc.lock data/raw.dvc .gitignore && git commit -m "pipeline v1" && git tag data-v1
dvc push
# later: git checkout data-v1 && dvc pull   (or dvc repro to rebuild)
~~~

@ex
Design a filter for 2,000 LLM-generated question–answer pairs built from your chunks. What would you check, in which order?
@hint
Cheap checks first, expensive ones last.
@sol
(1) Schema and length checks. (2) Exact and near-duplicate removal, including against the evaluation set. (3) Answer supported by the source chunk: a grader model or string overlap with the chunk. (4) Question answerable without the chunk? If yes, it does not test retrieval; tag it. (5) Human review of a random 100; estimate the error rate and report it in the card.

@ex
**In the terminal:** your DVC chunk stage reads §chunk.size§ and §chunk.overlap§ from §params.yaml§. Change the chunk size from 1200 to 800, see what DVC would re-run, rebuild, compare with the tagged version 1 and release it as version 2.
@hint
Declare parameters with §dvc stage add -p chunk.size,chunk.overlap ...§. §dvc status§ shows outdated stages; §dvc params diff§ and §dvc diff§ compare with any Git revision.
@sol
~~~bash
# edit params.yaml: chunk: {size: 800, overlap: 150}
dvc status                    # "chunk" is changed because a parameter changed; "clean" is not
dvc repro                     # re-runs only the chunk stage
dvc params diff data-v1
dvc diff data-v1              # which data files changed
git add params.yaml dvc.lock
git commit -m "chunks v2: size 800" && git tag data-v2
dvc push
~~~
Anyone can now get either version with §git checkout data-v1 && dvc pull§ (or §data-v2§).

@ex
**In the terminal:** publish your §release/§ folder as a private dataset on the Hugging Face Hub, then download it again at a fixed revision into a new folder and prove the files are identical.
@hint
The §hf§ command (from §huggingface_hub§; older versions call it §huggingface-cli§) has §auth login§, §upload§ and §download§, each with §--repo-type dataset§. Compare files with your §SHA256SUMS§ manifest.
@sol
~~~bash
pip install -U huggingface_hub
hf auth login                                          # paste a token with write access
hf upload your-name/lab-qa ./release . --repo-type dataset --private
hf download your-name/lab-qa --repo-type dataset --revision main --local-dir /tmp/lab-qa
cd /tmp/lab-qa && sha256sum -c SHA256SUMS
~~~
For a citable version, use the commit hash shown on the dataset page as §--revision§ instead of §main§, and write it in your paper or report.

@project
Turn your intermediate document dataset into a versioned, published asset: a DVC (or Hugging Face) pipeline from raw files to §chunks.jsonl§ and §eval.jsonl§, embeddings stored with model metadata, a quality report (duplicates, length distribution, PII audit, 100-item human review), an optional synthetic training set clearly labelled, and a dataset card with provenance and Croissant metadata if you publish on the Hub. Make §dvc repro§ (or one script) rebuild everything from raw.

@res docs | DVC documentation | https://dvc.org/doc | Data versioning and pipelines with Git.
@res docs | Hugging Face Datasets | https://huggingface.co/docs/datasets/index | Loading, processing and sharing datasets.
@res docs | Sentence Transformers | https://sbert.net/ | Embedding models and how to use them.
@res tool | MTEB leaderboard | https://huggingface.co/spaces/mteb/leaderboard | Compare embedding models by task and language.
@res docs | Croissant metadata format | https://github.com/mlcommons/croissant | ML dataset metadata standard from MLCommons.
@res docs | cleanlab | https://docs.cleanlab.ai/ | Finds likely label errors and outliers.
@res book | Designing Machine Learning Systems (Chip Huyen) | https://huyenchip.com/books/ | Chapter 4 on training data: sampling, labelling and class imbalance.
@res blog | FineWeb: decanting the web for the finest text data (Hugging Face) | https://huggingface.co/spaces/HuggingFaceFW/blogpost-fineweb-v1 | How a large dataset was filtered and deduplicated, with ablations.

@check I create embeddings, compute cosine similarity and store model metadata with vectors
@check I version data with DVC or the Hugging Face Hub and can restore an old version
@check My dataset rebuilds from raw with one command
@check I report quality metrics and a human review for each release
@check I generate synthetic data only with grounding, filtering and clear labelling
@check I record provenance: sources, licenses, code version and parameters
@check I release and restore dataset versions from the terminal with DVC or the hf CLI
`
}
});
