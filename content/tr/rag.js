S2S.tr({
id: "rag",
title: "Retrieval-augmented generation (RAG)",
blurb: "Kendi belgelerinden soru yanıtla: belgeleri parçalara (chunk) böl, ilgili parçaları anahtar kelime ve vektör aramasıyla bul ve modelin yalnızca bu parçalardan, kaynak göstererek yanıt vermesini sağla.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal RAG'in ne olduğunu ve ne zaman fine-tuning'den ya da daha büyük bir prompt'tan iyi olduğunu açıklamak
@goal Belgeleri metadata ile birlikte mantıklı parçalara bölmek
@goal Metni embedding'lere çevirmek ve kosinüs benzerliğiyle benzer parçaları bulmak
@goal Kaynaklarını gösteren basit bir soru-yanıt betiği kurmak

## Tek resimde fikir
1. **İndeksle** (bir kez): belgeleri parçalara böl, her biri için bir embedding (sayılardan oluşan bir vektör) hesapla, sakla.
2. **Getir** (her soruda): soruyu embedding'e çevir, vektörleri en yakın olan parçaları bul.
3. **Üret**: bu parçaları prompt'a koy ve modelden yalnızca onlara dayanarak, kullandığı parçayı belirterek yanıt vermesini iste.

RAG; bilgi **sana aitse** (laboratuvar protokolleri, bir pipeline kılavuzu, derlediğin makaleler), **sık değişiyorsa** ya da bir kaynağa **izlenebilir** olması gerekiyorsa doğru araçtır. Her şey rahatça tek bir prompt'a sığıyorsa belgenin tamamını göndermek daha basit olabilir. Fine-tuning üslubu ve davranışı değiştirir; değişen bilgileri öğretmenin kötü bir yoludur.

## Parçalama (chunking)
Bir parça, tek başına bir soruyu yanıtlayabilmelidir. Çok küçükse bağlamını kaybeder; çok büyükse getirme bulanıklaşır ve prompt'lar pahalanır.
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
¦ Seçim ¦ Tipik başlangıç noktası
¦ Boyut ¦ 500–1.500 karakter (yaklaşık 100–400 token)
¦ Örtüşme (overlap) ¦ %10–20, böylece sınırdaki cümleler kaybolmaz
¦ Sınırlar ¦ başlıklar, paragraflar, liste maddeleri; mümkünse asla tablonun ortasından değil
¦ Metadata ¦ kaynak dosya, bölüm başlığı, sayfa, tarih; kaynak gösterme ve filtreler için bunlara ihtiyacın var

## Embedding'ler
Bir embedding modeli, metni anlamca benzer metinler birbirine yakın düşecek şekilde bir vektöre çevirir. Anthropic bir embedding modeli sunmuyor; yaygın seçenekler §sentence-transformers§ kütüphanesindeki açık modeller (yerelde, ücretsiz çalışır) ya da Voyage AI, OpenAI, Cohere veya Google'ın barındırılan API'leridir.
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
Birkaç bin parça için bir NumPy dizisi gayet iyi bir "vektör veritabanıdır".
!> Sorguları ve belgeleri her zaman **aynı** modelle embedding'e çevir. Modelleri karıştırmak ya da yeniden indekslemeden modeli değiştirmek getirmeyi sessizce bozar.

## Kaynaklarla üretim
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
Geliştirirken getirilen parçaları yanıtla birlikte yazdır; RAG hatalarının çoğu getirme hatasıdır ve onları ancak bakarak görürsün.

@ex
Uzun bir protokol al (ya da nf-core/rnaseq kullanım sayfasını metin olarak kaydet). 300, 1.000 ve 3.000 karakterlik boyutlarla parçala. "Which aligners are supported?" sorusu için hangi boyut en iyi ilk 3 sonucu veriyor?
@hint
§chunk_markdown§ fonksiyonunu farklı §max_chars§ değerleriyle yeniden çalıştır, yeniden encode et ve her biri için en iyi sonuçları yazdır.
@sol
Genellikle orta boy kazanır: 300 karakterlik parçalar seçenek listesini böler ve başlığı kaybeder, 3.000 karakterlik parçalar ise birkaç konuyu karıştırır ve skor sulanır. Asıl mesele, varsayılan bir değere güvenmek yerine sonuçlara bakmaktır.

@ex
§emb @ q§ hesaplamadan önce embedding'leri neden normalize ediyoruz?
@hint
Kosinüs benzerliğinin formülü nedir?
@sol
Kosinüs benzerliği, iç çarpımın vektör uzunluklarının çarpımına bölünmesidir. Her vektörün uzunluğu 1 ise iç çarpım doğrudan kosinüs benzerliğidir; böylece tek bir matris çarpımı tüm parçaları bir seferde puanlar.

@ex
Betiğine belgelerin yanıtlayamayacağı bir soru sor (örneğin hiç bahsetmedikleri bir araç hakkında). Ne olmalı ve bunu nasıl sağlarsın?
@hint
System prompt'a bak.
@sol
Bilmediğini söylemeli. "If the chunks do not contain the answer, say you do not know" talimatı bunu çok daha olası kılar; birkaç kapsam dışı soruyla bunu açıkça test et, çünkü kendinden emin uydurulmuş bir yanıt bir RAG sisteminin en zararlı hatasıdır.

@ex
**Terminal.** Markdown protokollerinden oluşan bir §docs/§ klasörünü indekslemeden önce kabuktan incele: kaç dosya var, toplam kaç kelime var, en büyük üç dosya hangileri ve her dosyada kaç başlık var (parçalayıcın başlıklardan böler).
@hint
§find ... | wc -l§, §cat ... | wc -w§, §wc -c ... | sort -n | tail§ ve dosya başına eşleşen satırları sayan §grep -c '^#'§.
@sol
~~~bash
find docs -name '*.md' | wc -l                    # number of files
cat docs/*.md | wc -w                             # total words
wc -c docs/*.md | sort -n | tail -4               # 3 largest (+ the "total" line)
grep -c '^#' docs/*.md | sort -t: -k2,2n          # headings per file, fewest first
~~~
Binlerce kelime ve sıfır başlık içeren bir dosya yalnızca boyuta göre kesilir; ona başlık eklemeyi ya da farklı bir bölücü kullanmayı düşün. Terminalde geçen iki dakika, daha hiç Python yazmadan kötü bir getirme sonucunu çoğu zaman açıklar.

@ex
**Terminal.** Soru-yanıt betiğini bir komut satırı aracına çevir: §python protocol_qa.py --k 4 --show-chunks "question"§. Ardından §questions.txt§ dosyasındaki her soruyu (her satırda bir soru) bir kabuk döngüsüyle yanıtla ve sonuçları §answers.md§ dosyasına ekle.
@hint
Konumsal bir §question§, §--k§ (int) ve §--show-chunks§ (§action="store_true"§) ile §argparse§. Bash'te §while IFS= read -r q; do ...; done < file§ bir dosyayı boşlukları ve ters eğik çizgileri bozmadan satır satır okur.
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
§"$q"§ ifadesini tırnak içinde yaz: tırnaklar olmadan boşluk içeren bir soru birçok ayrı argümana dönüşür.

@project
Laboratuvarının 5–10 protokolü ya da herkese açık SOP'lar (Markdown veya metin) üzerinde §protocol_qa.py§ geliştir. Metadata ile parçalasın, yerelde embedding hesaplasın, en iyi 4 parçadan köşeli parantezli kaynaklarla yanıt versin ve kullanılan kaynakları yazdırsın. Yanıtı bilinen 10 soru yaz ve kaçını doğru bildiğini, kaç getirme kaçırması gördüğünü kaydet.

@res course | Hugging Face: Semantic search with FAISS | https://huggingface.co/learn/llm-course/chapter5/6 | Embedding'ler ve en yakın komşu araması adım adım.
@res docs | Sentence Transformers | https://sbert.net/ | Embedding modelleri, kullanımı ve model seçimi.
@res docs | Anthropic: Embeddings | https://platform.claude.com/docs/en/build-with-claude/embeddings | Claude'u neden ve nasıl bir embedding sağlayıcısıyla eşleştireceğin.
@res blog | Anthropic: Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Parçalama sorunlarının ve bir çözümün açık anlatımı.
@res practice | MTEB leaderboard | https://huggingface.co/spaces/mteb/leaderboard | Embedding modellerini getirme kıyaslamalarında karşılaştır.
@res video | Transformers, the tech behind LLMs (3Blue1Brown) | https://www.youtube.com/watch?v=wjZofJX0v4M | Kelimelerin nasıl vektöre dönüştüğünün görsel anlatımı.
@res book | Hands-On Large Language Models (Alammar & Grootendorst) | https://www.llm-book.com/ | Çalıştırılabilir kodla anlamsal arama ve RAG bölümleri.
@res blog | Embeddings: what they are and why they matter (Simon Willison) | https://simonwillison.net/2023/Oct/23/embeddings/ | Komut satırı örnekleriyle sade bir rehber.

@check İndeksleme, getirme ve üretme adımlarını ve RAG'in ne zaman doğru seçim olduğunu açıklayabiliyorum
@check Yapıya göre, örtüşmeyle ve kaynak gösterme için metadata ile parçalıyorum
@check Embedding'leri ve kosinüs benzerliğini kendim hesaplıyorum
@check Prompt'um modelin yalnızca parçalardan yanıt vermesini ve onları kaynak göstermesini sağlıyor
@check Kapsam dışı soruları test ediyorum ve sistem bilmediğini söylüyor
@check Yalnızca son yanıtları değil, getirilen parçaları da inceliyorum
@check Bir belge koleksiyonunu indekslemeden önce terminalden inceliyorum
@check Soru-yanıt betiğimi bir soru dosyası üzerinde kabuk döngüsüyle çalıştırıyorum
`,

intermediate: String.raw`
@time 8–10 saat
@goal Vektörleri ve metadata'yı filtreleri olan gerçek bir vektör deposunda saklamak
@goal Anahtar kelime (BM25) ve vektör aramasını reciprocal rank fusion ile birleştirmek
@goal Bir cross-encoder yeniden sıralayıcıyla (reranker) isabeti artırmak
@goal API'nin kendi kaynak gösterme (citations) özelliğini kullanarak her iddianın tam kaynak metne işaret etmesini sağlamak
@goal Getirme kalitesini recall@k ve MRR ile ölçmek

## Vektör depoları
İndeks belleğe sığmadığında, güncelleme gerektirdiğinde ya da paylaşılması gerektiğinde bir depo kullan:
¦ Seçenek ¦ Uygun olduğu durum
¦ NumPy / FAISS ¦ yerel denemeler, bellekte milyonlarca vektöre kadar
¦ Chroma, LanceDB ¦ metadata filtreli basit gömülü veritabanları
¦ PostgreSQL + pgvector ¦ zaten Postgres kullanıyorsan; SQL filtreleri ve join'ler
¦ Qdrant, Weaviate, Milvus, Pinecone ¦ daha büyük servisler, hibrit arama yerleşik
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

## Neden hibrit arama
Vektör araması anlamı bulur ("reduce adapter contamination" ile "trim adapters" eşleşir); anahtar kelime araması ise embedding'lerin çoğu zaman bulanıklaştırdığı tam token'ları bulur (gen sembolleri, §--outSAMtype§ gibi araç bayrakları, örnek ID'leri). İkisini birlikte kullan.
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
Reciprocal rank fusion yalnızca sıraları kullanır; bu yüzden BM25 skorlarını ve kosinüs benzerliklerini karşılaştırılabilir hale getirmen gerekmez.

## Yeniden sıralama (reranking)
İlk aşama getirme hızlıdır ama kabadır. Bir **cross-encoder** sorguyu ve her adayı birlikte okur ve ilgiyi çok daha doğru puanlar; onu yalnızca en iyi 20–50 aday üzerinde çalıştır.
~~~python
from sentence_transformers import CrossEncoder
reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
cands = hybrid(query, k=30)
scores = reranker.predict([(query, c["text"]) for c in cands])
top = [c for _, c in sorted(zip(scores, cands), key=lambda t: -t[0])][:5]
~~~

## API'ye yerleşik kaynak gösterme
Metinde "[2]" istemek yerine her parçayı citations özelliği açık bir document bloğu olarak gönderebilirsin. Yanıt metin bloklarına bölünmüş olarak gelir ve kaynak gösteren bloklar tam alıntılanan kaynak metni ve konumunu taşır.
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
!> Citations ve yapılandırılmış JSON çıktısı aynı istekte birleştirilemez. Kullanım durumuna göre seç: insanların okuyacağı yanıtlar için citations, kodunun tüketeceği veri için yapılandırılmış çıktı.

## Getirmeyi ölç
30–50 soru yaz ve her biri için yanıtı içeren parça(ların) id'sini belirt. Sonra:
¦ Metrik ¦ Anlamı
¦ recall@k ¦ doğru bir parçanın ilk k içinde olduğu soruların oranı
¦ MRR ¦ ilk doğru parçanın sırasının tersinin (1 / sıra) ortalaması (1,0 = hep ilk sırada)
¦ nDCG@k ¦ birden fazla ilgili parça varken doğru parçaları üst sıralarda tutmayı ödüllendirir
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
Bir karar vermeden önce yalnızca vektör, yalnızca BM25, hibrit ve hibrit + rerank yapılandırmalarını aynı set üzerinde karşılaştır.

@ex
Soru-yanıt setinde BM25'in vektör aramasını yendiği üç soru ve kaybettiği üç soru bul. Ortak noktaları ne?
@hint
İki sıralayıcıyı da çalıştır ve ilgili parçanın sırasını karşılaştır.
@sol
BM25 genellikle tam tanımlayıcılarda (gen adları, parametre bayrakları, dosya adları, hata kodları) kazanır; vektör araması ise başka sözcüklerle ifade edilmiş ve kavramsal sorularda kazanır. Biyoinformatik gibi teknik alanlarda hibrit aramanın gerekçesi budur.

@ex
Kullanıcının aramayı belirli bir tarihten sonra güncellenmiş belgelerle sınırlayabilmesi için bir metadata filtresi ekle. Tarih nereden gelmelidir?
@hint
Filtreler, indeksleme sırasında saklanan metadata üzerinde çalışır.
@sol
İndekslerken her parçanın metadata'sına §updated§ (ISO metin ya da tamsayı zaman damgası olarak) kaydet, sonra sorgu zamanında filtrele (tamsayı bir tarihle Chroma'da §where={"updated": {"$gte": 20240101}}§). İndeksleme sırasında saklanmadıysa yeniden indekslemen gerekir.

@ex
recall@5 değerin 0,9 ama kullanıcılar yine de yanlış yanıtlar alıyor. Sistem başka nerede başarısız olabilir?
@hint
Getirme parçayı buldu; sonra ne oluyor?
@sol
Üretim yine de başarısız olabilir: doğru parça oradadır ama dikkat dağıtıcı parçalar arasında gömülüdür, model parçaları yanlış birleştirir ya da onları yok sayıp ezberinden yanıt verir. Sadakati (faithfulness) kontrol et (her iddia kaynak gösterilen bir parçayla destekleniyor mu?) ve citations açıkken daha az sayıda, yeniden sıralanmış parça dene.

@ex
**Terminal.** Her değerlendirme çalıştırması §runs/§ içine §{"config": "hybrid", "k": 5, "recall@k": 0.86, "MRR": 0.71}§ gibi bir dosya kaydetti. Yalnızca §jq§ ve temel komutlarla tüm çalıştırmaların hizalı tek bir tablosunu, en iyi MRR önce gelecek şekilde yazdır.
@hint
§jq -r '[...] | @tsv'§ alanları sekmeyle ayrılmış metne çevirir. Özel karakter içeren anahtarlar tırnak ister: §."recall@k"§. §sort -t$'\t' -k3,3gr§ sekmeyle ayrılmış üçüncü sütuna göre sayısal ve azalan sıralar; §column -t§ hizalar.
@sol
~~~bash
jq -r '[.config, ."recall@k", .MRR] | @tsv' runs/*.json \
  | sort -t$'\t' -k3,3gr \
  | column -t
~~~
Her çalıştırma için küçük bir JSON dosyası tutmak (sayıları bir notebook'a kopyalamak yerine), karşılaştırma tablosunu her zaman yeniden üretebileceğin ve Git'in hangi değişikliğin hangi sayıyı oynattığını tam olarak göstereceği anlamına gelir.

@ex
**Terminal.** §evaluate.py§ betiğini, yapılandırma komut satırından seçilecek şekilde yaz (§--config vector|bm25|hybrid|rerank§, §--qa qa.jsonl§, §-k 5§) ve skorları tek bir JSON satırı olarak yazdırsın. Ardından dört çalıştırma dosyasının hepsini tek bir kabuk döngüsüyle üret.
@hint
Adları arama fonksiyonlarına eşleyen bir §CONFIGS§ sözlüğü tut. Çıktı doğrudan bir dosyaya yönlendirilebilsin diye §json.dumps§ ile yazdır.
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
Artık "karşılaştırmayı yeniden çalıştır", bir README'ye, Makefile'a ya da CI'a koyabileceğin tek bir komut.

@project
§protocol_qa§ projesini RRF'li hibrit getirmeye, bir cross-encoder yeniden sıralayıcıya, metadata filtreli kalıcı bir vektör deposuna ve API citations özelliğine yükselt. 40 soruluk bir değerlendirme seti oluştur ve dört yapılandırma için recall@5 ve MRR değerlerini README'de bir tabloda raporla; sonra bir varsayılan seç ve gerekçelendir.

@res docs | Anthropic: Citations | https://platform.claude.com/docs/en/build-with-claude/citations | Document blokları, citation türleri ve sınırlar.
@res docs | Chroma documentation | https://docs.trychroma.com/ | Koleksiyonlar, metadata filtreleri, kalıcılık.
@res docs | pgvector | https://github.com/pgvector/pgvector | PostgreSQL içinde vektör araması.
@res docs | Sentence Transformers: cross-encoders | https://sbert.net/examples/cross_encoder/applications/README.html | Getir ve yeniden sırala deseni.
@res paper | Reciprocal Rank Fusion (Cormack et al., 2009) | https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf | RRF'nin arkasındaki kısa makale.
@res blog | Practical BM25: the algorithm and its variables (Elastic) | https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables | BM25 skorlarının anlamı ve k1 ile b'nin onları nasıl değiştirdiği.
@res video | RAG From Scratch (LangChain, video series) | https://www.youtube.com/playlist?list=PLfaIDFEXuae2LXbO1_PKyVJiQ23ZztA0x | Sorgu dönüştürme, yönlendirme, indeksleme ve yeniden sıralama üzerine kısa videolar.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | 6. bölüm RAG ve ajanları anlatıyor; repoda özetler ve kaynaklar var.

@check Parçaları metadata ile kalıcı bir depoda indeksliyor ve sorgu zamanında filtreliyorum
@check RRF ile hibrit BM25 + vektör araması uyguladım
@check Adayları bir cross-encoder ile yeniden sıralıyorum ve neden kısa bir listeye uygulandığını biliyorum
@check API citations kullanıyor ve alıntılanan kaynak metni gösteriyorum
@check Etiketli bir soru setinde recall@k ve MRR ölçüyorum
@check Getirme hatalarını üretim hatalarından ayırt edebiliyorum
@check Değerlendirme çalıştırmalarını terminalde jq ile karşılaştırıyorum
@check Değerlendirme betiğim yapılandırmasını komut satırından alıyor, böylece çalıştırmalar tekrarlanabilir
`,

advanced: String.raw`
@time 10–12 saat
@goal Parçaları bağlam, üst belgeler (parent documents) ve yapıya duyarlı ayrıştırma ile iyileştirmek
@goal Sorguları yeniden yazmak ve yönlendirmek; ajan tabanlı getirmenin (agentic retrieval) ne zaman buna değdiğini bilmek
@goal Sadakati ve yanıt kalitesini uçtan uca değerlendirmek
@goal Bir indeksi üretimde güncel, sürümlü ve güvenli tutmak

## Daha iyi parçalar daha iyi modelleri yener
- **Bağlamlı parçalar**: embedding ve BM25 indekslemesinden önce, parçanın nerede durduğunu anlatan bir-iki cümlelik bir özet ekle ("RNA-seq SOP'sinin STAR hizalama bölümünden, two-pass modu hakkında:"). Anthropic bu teknikle getirme hatalarında büyük düşüşler raporladı; bu özetleri üretmek, ucuz bir model ile belgenin tamamının prompt önbelleğine alınmasının iyi bir kullanımıdır.
- **Küçükten büyüğe / üst belgeler**: isabet için küçük parçalar üzerinde ara, ardından bağlam için daha büyük üst bölümü modele gönder.
- **Yapıya duyarlı ayrıştırma**: tablolar, şekiller ve iki sütun içeren PDF'ler gerçek bir ayrıştırıcı gerektirir (örneğin §pymupdf§, §unstructured§ ya da §docling§); kötü metin çıkarımı yaygın ve sessiz bir hatadır.
- Neredeyse aynı parçaları (aynı protokolün sürümleri) **tekilleştir**; yoksa diğer her şeyi dışarıda bırakırlar.

## Sorgu dönüştürme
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
Çoklu sorgu araması karşılaştırma sorularına yardımcı olur ("Bulk RNA-seq SOP'si QC eşiklerinde single-cell olandan nasıl ayrılıyor?"). **HyDE** (soru yerine varsayımsal bir yanıtın embedding'ini kullanmak) sorular kısa, belgeler uzun olduğunda işe yarayabilir; benimsemeden önce ölç.

## Ajan tabanlı getirme
Tek bir sabit getir-sonra-yanıtla adımı yerine modele bir §search(query, filter)§ aracı ver ve birkaç kez aramasına, okumasına ve yeniden aramasına izin ver. Bu, çok adımlı (multi-hop) soruları halleder ama daha pahalıdır ve test edilmesi daha zordur. Varsayılan olarak değil, değerlendirmen sabit pipeline'ların çok adımlı sorularda başarısız olduğunu gösterdiğinde kullan.

## Uçtan uca değerlendirme
¦ Soru ¦ Nasıl kontrol edilir
¦ Doğru kanıt getirildi mi? ¦ etiketli parçalara karşı recall@k / MRR
¦ Yanıt kanıtla destekleniyor mu (sadakat)? ¦ parçalar ve yanıtla bir LLM hakemi ya da iddia iddia kontrol
¦ Soruyu yanıtlıyor mu (ilgi / doğruluk)? ¦ referans yanıt + hakem ya da kodda kesin olgular
¦ Gerektiğinde yanıt vermekten kaçınıyor mu? ¦ kapsam dışı sorular; kendinden emin yanlış yanıtları say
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
Sayılarına güvenmeden önce hakemin kendisini elle etiketlediğin 20–30 vakaya karşı kontrol et ("Yapay zekâ sistemlerini değerlendirmek" konusuna bak).
!> Parça boyutlarını ve prompt'ları ayarlamak için kullandığın aynı sorularla asla değerlendirme yapma. Ayrılmış bir test seti tut; yoksa skorların sistemi olduğundan iyi gösterir.

## Bir indeksi işletmek
- **Her şeyi sürümle**: embedding modelinin adı, parçalama parametreleri, ayrıştırıcı sürümü ve belge hash'leri indeksle birlikte saklansın; herhangi biri değişince yeniden oluştur.
- **Artımlı güncellemeler**: her belgenin hash'ini al; yalnızca değişenleri yeniden parçala ve embedding'e çevir; silinen belgelerin parçalarını sil.
- **Erişim kontrolü**: getirme sırasında kullanıcı izinlerine göre filtrele; model hiç görmediği bir parçayı sızdıramaz.
- **Güvenilmeyen belgeler**: getirilen metin prompt injection girişimleri içerebilir; araçları en aza indir ve getirilen içeriği veri olarak işaretle.
- **İzle**: sorguları, getirilen id'leri, skorları ve kullanıcıların yanıtları yararlı bulup bulmadığını logla; düşük skorlu sorgular hangi belgelerin eksik olduğunu gösterir.

@ex
Bağlamlı parçalamayı uygula: her parça için, belgenin tamamını verip küçük bir modelden tek cümlelik bir bağlam iste, bunu başa ekle ve değerlendirmeni yeniden çalıştır. Maliyeti ne oldu ve ne değişti?
@hint
Belgenin tamamını önbelleğe alınmış bir system bloğuna koy ki her parça isteği yalnızca parça için tam fiyat ödesin.
@sol
§system=[{"type": "text", "text": full_doc, "cache_control": {"type": "ephemeral"}}]§ ve parçayı ve "Give one sentence situating this chunk within the document." talimatını içeren bir user mesajı kullan. Önce ve sonra recall@5 ve MRR değerlerini, ayrıca §usage§ alanından token maliyetini raporla (ilk parçadan sonra girdi token'larının çoğu önbellek okuması olarak görünmelidir).

@ex
Kullanıcılar "Kütüphane hazırlama protokolünün 2. ve 3. sürümü arasında ne değişti?" diye soruyor. Sistemin yalnızca 3. sürümden yanıt veriyor. Neden ve ne düzeltir?
@hint
Bir karşılaştırma sorusu için getirmenin ne döndürdüğünü düşün.
@sol
Tek bir sorgu, sorunun bütününe en çok benzeyen parçaları getirir ve bunlar çoğu zaman tek bir sürümdendir. Çözümler: her sürüm için metadata filtreli bir sorgu üreten sorgu planlama ya da her sürümü açıkça arayan ajan tabanlı getirme; ardından ikisini de kaynak gösteren bir yanıt.

@ex
İndeksin yeniden oluşturulabilmesi, artımlı güncellenebilmesi ve izne göre filtrelenebilmesi için her parça için saklayacağın kaydı tasarla.
@hint
Düşün: kimlik, köken, sürümleme, erişim.
@sol
§chunk_id§, §doc_id§, §doc_sha256§, §doc_version§ ya da §updated§, §section§, §page§, §text§, §context§ (bağlamlıysa), §embedding_model§, §chunker_version§, §acl_groups§ ve vektörün kendisi. Bunlarla değişen belgeleri saptayabilir, eskimiş parçaları silebilir ve sorgu zamanında erişimi uygulayabilirsin.

@ex
**Terminal.** Son indeks oluşturmasından kalma §sha256sum docs/*§ çıktısını §manifest.txt§ olarak tutuyorsun. Yalnızca kabuk araçlarıyla (a) yeni ya da değişmiş dosyaları ve (b) silinmiş dosyaları listele; böylece yalnızca bunların yeniden indekslenmesi ya da silinmesi gereksin.
@hint
Aynı şekilde yeni bir manifest oluştur ve ikisini de sırala. §comm -13 old new§ yalnızca yeni dosyadaki satırları yazdırır. Silinmiş dosyalar için yalnızca dosya adı sütunlarını karşılaştır (§awk '{print $2}'§).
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
Artımlı indekslemenin mantığı tam olarak budur; bunu bir kez kabukta yapmak, Python sürümünü yazmayı ve kontrol etmeyi kolaylaştırır.

@ex
**Terminal.** Literatür asistanın için §curl§ ve §jq§ ile küçük bir derlem (corpus) oluştur: Europe PMC'de bir konu hakkında açık erişimli makaleleri ara, PMC id'lerini kaydet, sonra her birinin tam metnini XML olarak §corpus/§ içine indir. İndirme kaldığı yerden devam edebilmeli ve sunucuyu yormamalı.
@hint
Arama: §query=... AND OPEN_ACCESS:y§, §format=json§ ve §pageSize§ ile §https://www.ebi.ac.uk/europepmc/webservices/rest/search§; id'ler §.resultList.result[].pmcid§ içinde. Tam metin: §.../rest/<PMCID>/fullTextXML§. §curl -G --data-urlencode§ sorguyu kodlar; zaten var olan dosyaları atla; istekler arasında §sleep§ kullan.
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
§curl -f§, HTTP hatalarının bir hata sayfasını makaleymiş gibi kaydetmek yerine başarısız olmasını sağlar. §pmcids.txt§ dosyasını Git'te tut: indeksinin tam olarak hangi belgelerden oluşturulduğunu kaydeder.

@project
Tek bir araştırma sorusu için bir literatür asistanı geliştir: 30–50 açık erişimli makaleyi (PMC Open Access XML ya da PDF'ler) içe al, bölümleri düzgün ayrıştır, bağlamlı parçalar, yeniden sıralamalı hibrit arama, karşılaştırma soruları için sorgu planlama ve API citations kullan. 30 soruluk ayrılmış bir sette getirme metriklerini, sadakat ve yanıt vermekten kaçınma oranlarını raporla ve indeks sürümünü README'de belgele.

@res blog | Anthropic: Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Yöntem, sayılar ve maliyet dengeleri.
@res paper | Lewis et al. 2020: Retrieval-Augmented Generation | https://arxiv.org/abs/2005.11401 | Orijinal RAG makalesi.
@res paper | Gao et al. 2022: HyDE | https://arxiv.org/abs/2212.10496 | Varsayımsal belge embedding'leri.
@res docs | Ragas metrics | https://docs.ragas.io/en/stable/concepts/metrics/ | Kendi metriklerinle karşılaştırmak için hazır sadakat ve bağlam metrikleri.
@res docs | PMC Open Access Subset | https://pmc.ncbi.nlm.nih.gov/tools/openftlist/ | Derlemin için açık erişimli tam metinleri nereden ve nasıl indireceğin.
@res book | Relevant Search (Turnbull & Berryman) | https://www.manning.com/books/relevant-search | Arama ilgisi mühendisliği; iyi sıralamanın ardındaki fikirler doğrudan RAG'e uygulanır.
@res blog | Levels of complexity: RAG applications (Jason Liu) | https://jxnl.co/writing/2024/02/28/levels-of-complexity-rag-applications/ | Basit RAG'den üretim sistemlerine pratik bir yol haritası.

@check Getirmeyi bağlamlı ya da üst belge parçalamasıyla iyileştirdim ve ölçtüm
@check Karşılaştırma ve çok parçalı sorular için sorgu planlama kullanıyorum
@check Ajan tabanlı getirmenin ne zaman maliyetine değdiğini söyleyebiliyorum
@check Sadakati ve yanıt vermekten kaçınmayı ölçüyorum, hakemimi elle doğruladım
@check İndeksim model, parçalayıcı ve belge sürümlerini saklıyor ve artımlı güncelleniyor
@check Getirme erişim kontrolüne uyuyor ve belgeleri güvenilmeyen veri olarak ele alıyor
@check Eklenen, değişen ve silinen belgeleri kabukta checksum'larla saptıyorum
@check Açık erişimli bir derlemi curl ve jq ile, kaldığı yerden devam ederek ve sunucuyu yormadan indirebiliyorum
`
}
});
