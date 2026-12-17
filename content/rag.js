S2S.topic({
id: "rag",
title: "Retrieval-augmented generation",
blurb: "Answer questions from your own documents: split them into chunks, find the relevant pieces with keyword and vector search, and make the model answer only from those pieces, with citations.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Explain what RAG is and when it beats fine-tuning or a bigger prompt
@goal Split documents into sensible chunks with metadata
@goal Turn text into embeddings and find similar chunks with cosine similarity
@goal Build a minimal question-answering script that cites its sources

## The idea in one picture
1. **Index** (once): split documents into chunks, compute an embedding (a vector of numbers) for each, store them.
2. **Retrieve** (per question): embed the question, find the chunks whose vectors are closest.
3. **Generate**: put those chunks in the prompt and ask the model to answer only from them, naming the chunk it used.

RAG is the right tool when the knowledge is **yours** (lab protocols, a pipeline manual, papers you curate), **changes often**, or must be **traceable** to a source. If everything fits comfortably in one prompt, simply sending the whole document may be simpler. Fine-tuning changes style and behaviour; it is a poor way to teach facts that change.

## Chunking
A chunk should answer a question on its own. Too small and it loses context; too large and retrieval gets vague and prompts get expensive.
~~~python
import re

def chunk_markdown(text, source, max_chars=1500, overlap=200):
    """Split on headings first, then by size with overlap."""
    chunks = []
    sections = re.split(r"\n(?=#{1,3} )", text)       # keep headings with their text
    for sec in sections:
        title = sec.splitlines()[0].lstrip("# ").strip() if sec.strip() else ""
        start = 0
        while start < len(sec):
            piece = sec[start:start + max_chars]
            chunks.append({"text": piece, "source": source, "section": title})
            start += max_chars - overlap
    return chunks
~~~
¦ Choice ¦ Typical starting point
¦ Size ¦ 500–1,500 characters (about 100–400 tokens)
¦ Overlap ¦ 10–20 % so sentences at boundaries are not lost
¦ Boundaries ¦ headings, paragraphs, list items; never mid-table if avoidable
¦ Metadata ¦ source file, section title, page, date; you need these for citations and filters

## Embeddings
An embedding model maps text to a vector so that texts with similar meaning end up close together. Anthropic does not offer an embedding model; common choices are open models from the §sentence-transformers§ library (run locally, free) or hosted APIs from Voyage AI, OpenAI, Cohere or Google.
~~~python
# pip install sentence-transformers numpy
from sentence_transformers import SentenceTransformer
import numpy as np

model = SentenceTransformer("all-MiniLM-L6-v2")          # small, fast, English
texts = [c["text"] for c in chunks]
emb = model.encode(texts, normalize_embeddings=True)       # shape (n_chunks, 384)

def search(query, k=4):
    q = model.encode([query], normalize_embeddings=True)[0]
    scores = emb @ q                                       # cosine similarity (vectors are normalised)
    top = np.argsort(-scores)[:k]
    return [(float(scores[i]), chunks[i]) for i in top]
~~~
For a few thousand chunks, a NumPy array is a perfectly good "vector database".
!> Always embed queries and documents with the **same** model. Mixing models, or changing the model without re-indexing, silently ruins retrieval.

## Generate with sources
~~~python
import anthropic
client = anthropic.Anthropic()

def answer(question):
    hits = search(question)
    context = "\n\n".join(
        f'<chunk id="{i}" source="{c["source"]}" section="{c["section"]}">\n{c["text"]}\n</chunk>'
        for i, (_, c) in enumerate(hits))
    r = client.messages.create(
        model="claude-opus-5-5",
        max_tokens=1500,
        system=("Answer using only the chunks provided. Cite chunk ids in square brackets, "
                "e.g. [2]. If the chunks do not contain the answer, say you do not know."),
        messages=[{"role": "user", "content": f"{context}\n\n<question>{question}</question>"}],
    )
    return "".join(b.text for b in r.content if b.type == "text"), hits
~~~
Print the retrieved chunks alongside the answer while you develop; most RAG failures are retrieval failures, and you only see them by looking.

@ex
Take one long protocol (or the nf-core/rnaseq usage page saved as text). Chunk it with sizes 300, 1,000 and 3,000 characters. For the question "Which aligners are supported?", which size gives the best top-3 results?
@hint
Re-run §chunk_markdown§ with different §max_chars§, re-encode, and print the top hits for each.
@sol
Usually the middle size wins: 300-character chunks split the list of options and lose the heading, while 3,000-character chunks mix several topics so the score is diluted. The point is to look at results, not to trust a default.

@ex
Why do we normalise embeddings before computing §emb @ q§?
@hint
What is the formula for cosine similarity?
@sol
Cosine similarity is the dot product divided by the product of the vector lengths. If every vector has length 1, the dot product is the cosine similarity, so one matrix product scores all chunks at once.

@ex
Ask your script a question the documents cannot answer (for example, about a tool they never mention). What should happen, and how do you make it happen?
@hint
Look at the system prompt.
@sol
It should say it does not know. The instruction "If the chunks do not contain the answer, say you do not know" makes this much more likely; test it explicitly with several out-of-scope questions, because a confident made-up answer is the most harmful failure of a RAG system.

@ex
**Terminal.** Before indexing a folder §docs/§ of Markdown protocols, inspect it from the shell: how many files, how many words in total, which three files are largest, and how many headings each file has (headings are where your chunker splits).
@hint
§find ... | wc -l§, §cat ... | wc -w§, §wc -c ... | sort -n | tail§, and §grep -c '^#'§ which counts matching lines per file.
@sol
~~~bash
find docs -name '*.md' | wc -l                    # number of files
cat docs/*.md | wc -w                             # total words
wc -c docs/*.md | sort -n | tail -4               # 3 largest (+ the "total" line)
grep -c '^#' docs/*.md | sort -t: -k2,2n          # headings per file, fewest first
~~~
A file with thousands of words and zero headings will be cut purely by size; consider adding headings or a different splitter for it. Two minutes in the terminal often explains a bad retrieval result before you write any Python.

@ex
**Terminal.** Turn your QA script into a command-line tool, §python protocol_qa.py --k 4 --show-chunks "question"§, then answer every question in §questions.txt§ (one per line) with a shell loop and append the results to §answers.md§.
@hint
§argparse§ with a positional §question§, §--k§ (int) and §--show-chunks§ (§action="store_true"§). In Bash, §while IFS= read -r q; do ...; done < file§ reads a file line by line without mangling spaces or backslashes.
@sol
~~~python
import argparse
p = argparse.ArgumentParser()
p.add_argument("question")
p.add_argument("--k", type=int, default=4)
p.add_argument("--show-chunks", action="store_true")
a = p.parse_args()

text, hits = answer(a.question, k=a.k)      # pass k through to search()
print(f"## {a.question}\n\n{text}\n")
if a.show_chunks:
    for score, c in hits:
        print(f"- {score:.3f} {c['source']} / {c['section']}")
~~~
~~~bash
while IFS= read -r q; do
  python protocol_qa.py --k 4 --show-chunks "$q" >> answers.md
done < questions.txt
~~~
Quote §"$q"§: without the quotes a question with spaces would become many separate arguments.

@project
Build §protocol_qa.py§ over 5–10 of your lab's protocols or public SOPs (Markdown or text). It should chunk with metadata, embed locally, answer from the top 4 chunks with bracketed citations, and print the sources used. Write 10 questions with known answers and record how many it gets right and how many retrieval misses you see.

@res course | Hugging Face: Semantic search with FAISS | https://huggingface.co/learn/llm-course/chapter5/6 | Embeddings and nearest-neighbour search step by step.
@res docs | Sentence Transformers | https://sbert.net/ | Embedding models, usage and model choice.
@res docs | Anthropic: Embeddings | https://platform.claude.com/docs/en/build-with-claude/embeddings | Why and how to pair Claude with an embedding provider.
@res blog | Anthropic: Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Clear explanation of chunking problems and a fix.
@res practice | MTEB leaderboard | https://huggingface.co/spaces/mteb/leaderboard | Compare embedding models on retrieval benchmarks.
@res video | Transformers, the tech behind LLMs (3Blue1Brown) | https://www.youtube.com/watch?v=wjZofJX0v4M | Visual explanation of how words become vectors.
@res book | Hands-On Large Language Models (Alammar & Grootendorst) | https://www.llm-book.com/ | Chapters on semantic search and RAG with runnable code.
@res blog | Embeddings: what they are and why they matter (Simon Willison) | https://simonwillison.net/2023/Oct/23/embeddings/ | Plain-language guide with command-line examples.

@check I can explain index, retrieve and generate, and when RAG is the right choice
@check I chunk on structure, with overlap and with metadata for citation
@check I compute embeddings and cosine similarity myself
@check My prompt makes the model answer only from the chunks and cite them
@check I test out-of-scope questions and the system says it does not know
@check I inspect retrieved chunks, not just final answers
@check I inspect a document collection from the terminal before indexing it
@check I run my QA script over a file of questions with a shell loop
`,

intermediate: String.raw`
@time 8–10 h
@goal Store vectors and metadata in a real vector store with filters
@goal Combine keyword (BM25) and vector search with reciprocal rank fusion
@goal Improve precision with a cross-encoder reranker
@goal Use API-native citations so every claim points to exact source text
@goal Measure retrieval quality with recall@k and MRR

## Vector stores
When the index outgrows memory, needs updates, or must be shared, use a store:
¦ Option ¦ Good for
¦ NumPy / FAISS ¦ local experiments, up to millions of vectors in memory
¦ Chroma, LanceDB ¦ simple embedded databases with metadata filters
¦ PostgreSQL + pgvector ¦ you already run Postgres; SQL filters and joins
¦ Qdrant, Weaviate, Milvus, Pinecone ¦ larger services, hybrid search built in
~~~python
# pip install chromadb
import chromadb
db = chromadb.PersistentClient(path="index/")
col = db.get_or_create_collection("protocols", metadata={"hnsw:space": "cosine"})
col.add(ids=[f"c{i}" for i in range(len(chunks))],
        documents=[c["text"] for c in chunks],
        embeddings=emb.tolist(),
        metadatas=[{"source": c["source"], "section": c["section"]} for c in chunks])

res = col.query(query_embeddings=[model.encode(q, normalize_embeddings=True).tolist()],
                n_results=5, where={"source": "rnaseq_sop.md"})
~~~

## Why hybrid search
Vector search finds meaning ("reduce adapter contamination" matches "trim adapters"); keyword search finds exact tokens (gene symbols, tool flags such as §--outSAMtype§, sample IDs) that embeddings often blur. Use both.
~~~python
# pip install rank_bm25
from rank_bm25 import BM25Okapi
tokenize = lambda s: re.findall(r"[A-Za-z0-9_.-]+", s.lower())
bm25 = BM25Okapi([tokenize(c["text"]) for c in chunks])

def hybrid(query, k=5, k_rrf=60):
    kw = np.argsort(-bm25.get_scores(tokenize(query)))[:50]
    q = model.encode([query], normalize_embeddings=True)[0]
    vec = np.argsort(-(emb @ q))[:50]
    score = {}
    for ranking in (kw, vec):                      # reciprocal rank fusion
        for rank, idx in enumerate(ranking):
            score[idx] = score.get(idx, 0) + 1 / (k_rrf + rank + 1)
    best = sorted(score, key=score.get, reverse=True)[:k]
    return [chunks[i] for i in best]
~~~
Reciprocal rank fusion only uses ranks, so you do not need to make BM25 scores and cosine similarities comparable.

## Reranking
First-stage retrieval is fast but rough. A **cross-encoder** reads the query and each candidate together and scores relevance much more accurately; run it on the top 20–50 candidates only.
~~~python
from sentence_transformers import CrossEncoder
reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
cands = hybrid(query, k=30)
scores = reranker.predict([(query, c["text"]) for c in cands])
top = [c for _, c in sorted(zip(scores, cands), key=lambda t: -t[0])][:5]
~~~

## Citations built into the API
Instead of asking for "[2]" in text, you can pass each chunk as a document block with citations enabled. The answer comes back split into text blocks, and cited blocks carry the exact quoted source text and its location.
~~~python
docs = [{
    "type": "document",
    "source": {"type": "text", "media_type": "text/plain", "data": c["text"]},
    "title": f'{c["source"]} / {c["section"]}',
    "citations": {"enabled": True},
} for c in top]

r = client.messages.create(
    model="claude-opus-5-5", max_tokens=1500,
    messages=[{"role": "user", "content": docs + [{"type": "text", "text": query}]}],
)
for b in r.content:
    if b.type == "text":
        print(b.text)
        for cit in (b.citations or []):
            print("   source:", cit.document_title, "|", cit.cited_text[:80])
~~~
!> Citations and structured JSON output cannot be combined in one request. Choose per use case: citations for answers people read, structured output for data your code consumes.

## Measure retrieval
Write 30–50 questions and, for each, the id(s) of the chunk(s) that contain the answer. Then:
¦ Metric ¦ Meaning
¦ recall@k ¦ fraction of questions where a correct chunk is in the top k
¦ MRR ¦ mean of 1 / rank of the first correct chunk (1.0 = always first)
¦ nDCG@k ¦ rewards correct chunks near the top when several are relevant
~~~python
def evaluate(search_fn, qa, k=5):
    hits, rr = 0, 0.0
    for item in qa:
        ids = [c["id"] for c in search_fn(item["question"], k=k)]
        ranks = [i for i, cid in enumerate(ids) if cid in item["relevant"]]
        if ranks:
            hits += 1
            rr += 1 / (ranks[0] + 1)
    return {"recall@k": hits / len(qa), "MRR": rr / len(qa)}
~~~
Compare vector-only, BM25-only, hybrid and hybrid + rerank on the same set before deciding anything.

@ex
Find three questions in your QA set where BM25 beats vector search and three where it loses. What do they have in common?
@hint
Run both rankers and compare the rank of the relevant chunk.
@sol
BM25 typically wins on exact identifiers (gene names, parameter flags, file names, error codes) and vector search wins on paraphrases and conceptual questions. This is the argument for hybrid search in technical domains like bioinformatics.

@ex
Add a metadata filter so a user can restrict search to documents updated after a date. Where must the date come from?
@hint
Filters run on metadata stored at indexing time.
@sol
Store §updated§ (as an ISO string or integer timestamp) in each chunk's metadata when indexing, then filter at query time (§where={"updated": {"$gte": 20240101}}§ in Chroma with an integer date). If it was not stored at indexing time, you must re-index.

@ex
Your recall@5 is 0.9 but users still get wrong answers. Where else can the system fail?
@hint
Retrieval found the chunk; what happens next?
@sol
Generation can still fail: the right chunk is present but buried among distractors, the model combines chunks incorrectly, or it ignores them and answers from memory. Check faithfulness (is every claim supported by a cited chunk?) and try fewer, reranked chunks with citations enabled.

@ex
**Terminal.** Each evaluation run saved a file in §runs/§ such as §{"config": "hybrid", "k": 5, "recall@k": 0.86, "MRR": 0.71}§. Print one aligned table of all runs, best MRR first, using §jq§ and coreutils only.
@hint
§jq -r '[...] | @tsv'§ turns fields into tab-separated text. Keys with special characters need quotes: §."recall@k"§. §sort -t$'\t' -k3,3gr§ sorts on the third tab-separated column, numerically, descending; §column -t§ aligns.
@sol
~~~bash
jq -r '[.config, ."recall@k", .MRR] | @tsv' runs/*.json \
  | sort -t$'\t' -k3,3gr \
  | column -t
~~~
Keeping one small JSON file per run (instead of numbers copied into a notebook) means you can always regenerate the comparison table, and Git shows exactly which change moved which number.

@ex
**Terminal.** Write §evaluate.py§ so that a configuration is chosen on the command line (§--config vector|bm25|hybrid|rerank§, §--qa qa.jsonl§, §-k 5§) and the scores are printed as one JSON line. Then produce all four run files with a single shell loop.
@hint
Keep a dictionary §CONFIGS§ that maps names to search functions. Print with §json.dumps§ so the output can be redirected straight into a file.
@sol
~~~python
import argparse, json
from qa import CONFIGS, load_qa, evaluate     # your functions from this lesson

p = argparse.ArgumentParser(description="Score one retrieval configuration.")
p.add_argument("--config", choices=sorted(CONFIGS), required=True)
p.add_argument("--qa", default="qa.jsonl")
p.add_argument("-k", type=int, default=5)
a = p.parse_args()

scores = evaluate(CONFIGS[a.config], load_qa(a.qa), k=a.k)
print(json.dumps({"config": a.config, "k": a.k, **scores}))
~~~
~~~bash
mkdir -p runs
for c in vector bm25 hybrid rerank; do
  python evaluate.py --config "$c" -k 5 > "runs/$c.json"
done
~~~
Now "re-run the comparison" is one command you can put in a README, a Makefile or CI.

@project
Upgrade §protocol_qa§ to hybrid retrieval with RRF, a cross-encoder reranker, a persistent vector store with metadata filters and API citations. Build a 40-question evaluation set and report recall@5 and MRR for four configurations in a table in the README, then pick a default and justify it.

@res docs | Anthropic: Citations | https://platform.claude.com/docs/en/build-with-claude/citations | Document blocks, citation types and limits.
@res docs | Chroma documentation | https://docs.trychroma.com/ | Collections, metadata filters, persistence.
@res docs | pgvector | https://github.com/pgvector/pgvector | Vector search inside PostgreSQL.
@res docs | Sentence Transformers: cross-encoders | https://sbert.net/examples/cross_encoder/applications/README.html | Retrieve and rerank pattern.
@res paper | Reciprocal Rank Fusion (Cormack et al., 2009) | https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf | The short paper behind RRF.
@res blog | Practical BM25: the algorithm and its variables (Elastic) | https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables | What BM25 scores mean and how k1 and b change them.
@res video | RAG From Scratch (LangChain, video series) | https://www.youtube.com/playlist?list=PLfaIDFEXuae2LXbO1_PKyVJiQ23ZztA0x | Short videos on query translation, routing, indexing and reranking.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | Chapter 6 covers RAG and agents; the repo has summaries and resources.

@check I index chunks in a persistent store with metadata and filter at query time
@check I implemented hybrid BM25 + vector search with RRF
@check I rerank candidates with a cross-encoder and know why it is applied to a short list
@check I use API citations and show the quoted source text
@check I measure recall@k and MRR on a labelled question set
@check I can tell retrieval failures from generation failures
@check I compare evaluation runs from the terminal with jq
@check My evaluation script takes its configuration on the command line, so runs are reproducible
`,

advanced: String.raw`
@time 10–12 h
@goal Improve chunks with context, parent documents and structure-aware parsing
@goal Rewrite and route queries, and know when agentic retrieval is worth it
@goal Evaluate faithfulness and answer quality end to end
@goal Keep an index fresh, versioned and safe in production

## Better chunks beat better models
- **Contextual chunks**: prepend a one-or-two sentence summary of where the chunk sits ("From the STAR alignment section of the RNA-seq SOP, about two-pass mode:") before embedding and BM25 indexing. Anthropic reported large drops in retrieval failures with this technique; generating those summaries is a good use of a cheap model plus prompt caching of the full document.
- **Small-to-big / parent documents**: search over small chunks for precision, then send the larger parent section to the model for context.
- **Structure-aware parsing**: PDFs with tables, figures and two columns need a real parser (for example §pymupdf§, §unstructured§ or §docling§); bad text extraction is a common silent failure.
- **Deduplicate** near-identical chunks (versions of the same protocol) or they crowd out everything else.

## Query transformation
~~~python
from pydantic import BaseModel

class Plan(BaseModel):
    queries: list[str]            # 1–4 focused search queries
    source_filter: str | None     # e.g. "protocols", "papers" or None

def plan(question):
    r = client.messages.parse(
        model="claude-haiku-5-5", max_tokens=500, output_format=Plan,
        messages=[{"role": "user", "content":
            "Write up to 4 short search queries that together cover this question, "
            "and choose a source filter if obvious.\n<q>" + question + "</q>"}])
    return r.parsed_output
~~~
Multi-query search helps comparison questions ("How does the bulk RNA-seq SOP differ from the single-cell one on QC thresholds?"). **HyDE** (embedding a hypothetical answer instead of the question) can help when questions are short and documents are long; measure before adopting it.

## Agentic retrieval
Instead of one fixed retrieve-then-answer step, give the model a §search(query, filter)§ tool and let it search several times, read, and search again. This handles multi-hop questions but costs more and is harder to test. Use it when your evaluation shows fixed pipelines failing on multi-step questions, not by default.

## End-to-end evaluation
¦ Question ¦ How to check
¦ Was the right evidence retrieved? ¦ recall@k / MRR against labelled chunks
¦ Is the answer supported by the evidence (faithfulness)? ¦ LLM judge with the chunks and the answer, or claim-by-claim check
¦ Does it answer the question (relevance / correctness)? ¦ reference answer + judge, or exact facts in code
¦ Does it abstain when it should? ¦ out-of-scope questions; count confident wrong answers
~~~python
class Verdict(BaseModel):
    unsupported_claims: list[str]
    faithful: bool

def judge_faithfulness(answer, chunks):
    ctx = "\n\n".join(c["text"] for c in chunks)
    r = client.messages.parse(
        model="claude-opus-5-5", max_tokens=1500, output_format=Verdict,
        messages=[{"role": "user", "content":
            "List every claim in the answer that is NOT supported by the context. "
            "faithful is true only if that list is empty.\n"
            "<context>" + ctx + "</context>\n<answer>" + answer + "</answer>"}])
    return r.parsed_output
~~~
Check the judge itself against 20–30 cases you labelled by hand before trusting its numbers (see "Evaluating AI systems").
!> Never evaluate on the same questions you used to tune chunk sizes and prompts. Keep a held-out set, or your scores will flatter the system.

## Operating an index
- **Version everything**: embedding model name, chunking parameters, parser version and document hashes stored with the index; rebuild when any changes.
- **Incremental updates**: hash each document; re-chunk and re-embed only the changed ones; delete chunks of removed documents.
- **Access control**: filter by user permissions at retrieval time; a model cannot leak a chunk it never sees.
- **Untrusted documents**: retrieved text may contain prompt-injection attempts; keep tools minimal and mark retrieved content as data.
- **Monitor**: log queries, retrieved ids, scores and whether users found answers helpful; low-scoring queries show you where documents are missing.

@ex
Implement contextual chunking: for each chunk, ask a small model for a one-sentence context given the whole document, prepend it, and re-run your evaluation. What does it cost and what changed?
@hint
Put the whole document in a cached system block so each per-chunk request only pays full price for the chunk.
@sol
Use §system=[{"type": "text", "text": full_doc, "cache_control": {"type": "ephemeral"}}]§ and a user message with the chunk and the instruction "Give one sentence situating this chunk within the document." Report recall@5 and MRR before and after, plus the token cost from §usage§ (most input tokens should show as cache reads after the first chunk).

@ex
Users ask "What changed between version 2 and version 3 of the library prep protocol?" Your system answers only from version 3. Why, and what fixes it?
@hint
Think about what retrieval returns for a comparison question.
@sol
A single query retrieves chunks most similar to the whole question, which are often from one version. Fixes: query planning that issues one query per version with a metadata filter, or agentic retrieval that searches each version explicitly, followed by an answer that cites both.

@ex
Design the record you would store for each chunk so that the index can be rebuilt, updated incrementally and filtered by permission.
@hint
Think: identity, provenance, versioning, access.
@sol
§chunk_id§, §doc_id§, §doc_sha256§, §doc_version§ or §updated§, §section§, §page§, §text§, §context§ (if contextual), §embedding_model§, §chunker_version§, §acl_groups§ and the vector itself. With these, you can detect changed documents, delete stale chunks and enforce access at query time.

@ex
**Terminal.** You keep §manifest.txt§, the output of §sha256sum docs/*§ from the last index build. Using shell tools only, list (a) files that are new or changed and (b) files that were removed, so that only those need re-indexing or deleting.
@hint
Make a new manifest the same way and sort both. §comm -13 old new§ prints lines only in the new file. For removed files compare the file-name columns only (§awk '{print $2}'§).
@sol
~~~bash
sha256sum docs/* | sort -k2 > manifest.new
sort -k2 manifest.txt > manifest.old

# (a) new or changed: the (hash, name) pair is not in the old manifest
comm -13 <(sort manifest.old) <(sort manifest.new) | awk '{print $2}'

# (b) removed: the name is not in the new manifest at all
comm -23 <(awk '{print $2}' manifest.old | sort) <(awk '{print $2}' manifest.new | sort)

mv manifest.new manifest.txt      # only after the index update succeeded
~~~
This is exactly the logic of incremental indexing; doing it once in the shell makes the Python version easy to write and to check.

@ex
**Terminal.** Build a small corpus for your literature assistant with §curl§ and §jq§: search Europe PMC for open-access papers on a topic, save their PMC ids, then download each full text as XML into §corpus/§. The download must be resumable and must not hammer the server.
@hint
Search: §https://www.ebi.ac.uk/europepmc/webservices/rest/search§ with §query=... AND OPEN_ACCESS:y§, §format=json§ and §pageSize§; ids are in §.resultList.result[].pmcid§. Full text: §.../rest/<PMCID>/fullTextXML§. §curl -G --data-urlencode§ encodes the query; skip files that already exist; §sleep§ between requests.
@sol
~~~bash
q='"spatial transcriptomics" AND OPEN_ACCESS:y'
curl -s -G "https://www.ebi.ac.uk/europepmc/webservices/rest/search" \
     --data-urlencode "query=$q" -d format=json -d pageSize=50 \
  | jq -r '.resultList.result[] | select(.pmcid != null) | .pmcid' > pmcids.txt

mkdir -p corpus
while read -r id; do
  [ -s "corpus/$id.xml" ] && continue                 # resumable: skip finished files
  curl -sf "https://www.ebi.ac.uk/europepmc/webservices/rest/$id/fullTextXML" \
       -o "corpus/$id.xml" || echo "no full text: $id" >&2
  sleep 0.5                                            # be polite to a free service
done < pmcids.txt
ls corpus | wc -l
~~~
§curl -f§ makes HTTP errors fail instead of saving an error page as if it were a paper. Keep §pmcids.txt§ in Git: it records exactly which documents your index was built from.

@project
Build a literature assistant for one research question: ingest 30–50 open-access papers (PMC Open Access XML or PDFs), parse sections properly, use contextual chunks, hybrid search with reranking, query planning for comparison questions and API citations. Report retrieval metrics, faithfulness and abstention rates on a held-out set of 30 questions, and document the index version in the README.

@res blog | Anthropic: Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Method, numbers and cost trade-offs.
@res paper | Lewis et al. 2020: Retrieval-Augmented Generation | https://arxiv.org/abs/2005.11401 | The original RAG paper.
@res paper | Gao et al. 2022: HyDE | https://arxiv.org/abs/2212.10496 | Hypothetical document embeddings.
@res docs | Ragas metrics | https://docs.ragas.io/en/stable/concepts/metrics/ | Ready-made faithfulness and context metrics to compare with your own.
@res docs | PMC Open Access Subset | https://pmc.ncbi.nlm.nih.gov/tools/openftlist/ | Where and how to download open-access full texts for your corpus.
@res book | Relevant Search (Turnbull & Berryman) | https://www.manning.com/books/relevant-search | Search relevance engineering; the ideas behind good ranking apply directly to RAG.
@res blog | Levels of complexity: RAG applications (Jason Liu) | https://jxnl.co/writing/2024/02/28/levels-of-complexity-rag-applications/ | A practical roadmap from simple RAG to production systems.

@check I improved retrieval with contextual or parent-document chunking and measured it
@check I use query planning for comparison and multi-part questions
@check I can say when agentic retrieval is worth its cost
@check I measure faithfulness and abstention, and validated my judge by hand
@check My index stores model, chunker and document versions and updates incrementally
@check Retrieval respects access control and treats documents as untrusted data
@check I detect added, changed and removed documents with checksums from the shell
@check I can download an open-access corpus with curl and jq, resumably and politely
`
}
});
