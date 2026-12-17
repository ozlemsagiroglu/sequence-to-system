S2S.tr({
id: "sdk",
title: "Ajan geliştirmek",
blurb: "Tek bir model çağrısından planlayan, araç çağıran ve işini kontrol eden bir ajana (agent) geç: ajan döngüsü, iyi araç tasarımı, MCP sunucuları, ajan SDK'ları, guardrail'ler ve insan onayı.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal Bir iş akışını (workflow) bir ajandan ayırt etmek ve yeterli olduğunda daha basit olanı seçmek
@goal Yaygın iş akışı desenlerini ve her birinin ne zaman uygun olduğunu sayabilmek
@goal Ajan döngüsünü kendin yazmak: çağır, araçları çalıştır, sonuçları döndür, tekrarla
@goal Açık bir adı, açıklaması ve şeması olan küçük bir araç tasarlamak
@goal Adım sayısına ve maliyete kesin bir sınır koymak

## İş akışı mı, ajan mı?
Bir **iş akışı**, modeli sabit noktalarda çağıran, senin yazdığın koddur: önce bilgi çıkar, sonra sınıflandır, sonra özetle. Bir **ajan** ise sıradaki aracı ve işin ne zaman bittiğini **modelin** belirlediği bir döngüdür. Ajanlar açık uçlu görevlerin üstesinden gelir ama daha pahalıdır, daha uzun sürer ve test edilmesi daha zordur. İşe yarayan en basit şeyle başla:
1. İyi bir prompt'la tek bir çağrı.
2. Birkaç çağrıdan oluşan bir iş akışı.
3. Bir ajan; yalnızca adımların sayısı ve sırası önceden gerçekten bilinemiyorsa.

### Bilmeye değer iş akışı desenleri
¦ Desen ¦ Nedir ¦ Biyoinformatik örneği
¦ Prompt zincirleme ¦ sabit sıra, bir çağrının çıktısı sonrakine girer ¦ bir makaleden yöntemleri çıkar, sonra bunları bir Nextflow params dosyasına dönüştür
¦ Yönlendirme (routing) ¦ ucuz bir çağrı girdiyi sınıflandırır ve uzmanlaşmış bir prompt'a gönderir ¦ bir destek sorusunu "pipeline hatası", "istatistik" ya da "erişim talebi"ne yönlendir
¦ Paralelleştirme ¦ girdinin parçaları üzerinde birkaç çağrı, sonuçlar birleştirilir ¦ 40 özeti aynı anda özetle, sonra birleştir
¦ Orkestratör–işçiler ¦ bir model görevi böler, işçiler parçaları yapar, orkestratör birleştirir ¦ bir pipeline'ın her modülünü incele, sonra tek bir rapor yaz
¦ Değerlendirici–iyileştirici ¦ bir çağrı yazar, diğeri eleştirir, tekrarla ¦ bir yöntem bölümü taslağı yaz, gerçek parametrelerle karşılaştır, düzelt
Bu adlar Anthropic'in "Building effective agents" yazısından gelir; konu hakkındaki en iyi kısa okumadır.

## Ajan döngüsü
~~~python
import json, subprocess, anthropic
client = anthropic.Anthropic()

TOOLS = [{
    "name": "count_reads",
    "description": ("Count reads in a gzipped FASTQ file in the data/ folder. "
                    "Returns an integer. Use for questions about sequencing depth."),
    "input_schema": {
        "type": "object",
        "properties": {"filename": {"type": "string", "description": "file name inside data/, e.g. S01_R1.fastq.gz"}},
        "required": ["filename"],
        "additionalProperties": False,
    },
}, {
    "name": "list_files",
    "description": "List FASTQ files in the data/ folder.",
    "input_schema": {"type": "object", "properties": {}, "additionalProperties": False},
}]

def run(name, args):
    import os, gzip
    if name == "list_files":
        return "\n".join(sorted(f for f in os.listdir("data") if f.endswith(".fastq.gz")))
    if name == "count_reads":
        path = os.path.join("data", os.path.basename(args["filename"]))   # stay inside data/
        with gzip.open(path, "rt") as fh:
            return str(sum(1 for _ in fh) // 4)
    raise ValueError(f"unknown tool {name}")

messages = [{"role": "user", "content": "Which sample has the fewest reads?"}]
for step in range(10):                                   # hard step limit
    r = client.messages.create(model="claude-opus-5-5", max_tokens=4000,
                               tools=TOOLS, messages=messages)
    messages.append({"role": "assistant", "content": r.content})
    if r.stop_reason != "tool_use":
        break
    results = []
    for b in r.content:
        if b.type == "tool_use":
            print("->", b.name, b.input)
            try:
                results.append({"type": "tool_result", "tool_use_id": b.id, "content": run(b.name, b.input)})
            except Exception as e:
                results.append({"type": "tool_result", "tool_use_id": b.id,
                                "content": f"Error: {e}", "is_error": True})
    messages.append({"role": "user", "content": results})

print("".join(b.text for b in r.content if b.type == "text"))
~~~
Bütün fikir bu. Framework'ler yalnızca bu döngüyü sarmalar.

## Araç tasarlamak
Araçlar bir model için arayüzdür; onları, sana soru soramayacak yeni bir iş arkadaşı için fonksiyon tasarlar gibi tasarla.
- **Az sayıda anlamlı araç**, çok sayıda küçük araçtan iyidir. §count_reads(filename)§, §open_file§ + §read_line§ + §count§ üçlüsünden daha iyidir.
- **Açıklamalar** aracın ne zaman kullanılacağını, ne döndürdüğünü, birimlerini ve sınırlarını söyler.
- **Girdiler kodunda doğrulanır** (yollar bir klasörün içinde kalır, sayılar aralık içindedir).
- **Hatalar bilgilendiricidir**: "File S99_R1.fastq.gz not found; available: S01..S12" mesajı modelin toparlanmasını sağlar.
- **Çıktılar kısadır**: 50 MB log değil, yanıtı döndür. Kırp ve kırptığını söyle.
!> Bir araç **senin** izinlerinle çalışır. Rastgele kabuk komutları çalıştıran bir araç, modelin (ve girdisine metin enjekte edebilen herkesin) senin yapabildiğin her şeyi yapmasına izin verir. Dar kapsamlı, salt okunur araçlarla başla.

@ex
§qc/<sample>_fastqc.txt§ dosyasının ilk 20 satırını döndüren bir §read_qc_summary(sample)§ aracı ekle. Ajana "Which samples failed per-base quality?" diye sor ve araç çağrılarını izle.
@hint
Yolu oluşturmadan önce §sample§ değerini §^S\d{2}$§ gibi bir düzenli ifadeyle doğrula.
@sol
~~~python
import re
def read_qc_summary(sample):
    if not re.fullmatch(r"S\d{2}", sample):
        raise ValueError("sample must look like S01")
    with open(f"qc/{sample}_fastqc.txt") as fh:
        return "".join(fh.readlines()[:20])
~~~
Şemasını §TOOLS§ listesine, bir dalını da §run§ fonksiyonuna ekle. Önce bir §list_files§ çağrısı, ardından muhtemelen paralel birkaç §read_qc_summary§ çağrısı bekle.

@ex
Bu görevlerden hangisi bir ajan, hangisi bir iş akışı gerektirir? (a) 200 özetin her birini üç cümlede özetlemek. (b) Dün geceki pipeline çalışmasının neden başarısız olduğunu log ve yapılandırma dosyalarını okuyarak bulmak. (c) Bir örnek tablosunu (sample sheet) bir biçimden diğerine dönüştürmek.
@hint
Adımların sırasını önceden yazabilir misin?
@sol
(a) iş akışı (paralel tekil çağrılar), (c) sade kod ya da tek bir çağrı, (b) iyi bir ajan örneği: okunacak dosyalar, önceki dosyaların ortaya koyduklarına bağlıdır.

@ex
Ajanın bazen §list_files§ çağırarak sonsuza kadar dönüyor. İki çözüm söyle.
@hint
Biri döngü kodunda, biri araçta ya da prompt'ta.
@sol
Kesin adım sınırını koru (ve sınıra ulaşıldığında açık bir mesajla dur) ve araç sonucunu daha yararlı yap; örneğin dosya boyutlarını da ekle ki model tekrar bakmak zorunda kalmasın ya da system prompt'ta dosya listesinin görev boyunca değişmediğini belirt.

@ex
**Terminal.** Bir görevi ajana vermeden önce onu kendin yapabildiğinden emin ol; yoksa yanıtını kontrol edemezsin. §data/*.fastq.gz§ için "Which sample has the fewest reads?" sorusunu tek bir kabuk döngüsüyle yanıtla; okuma sayısına göre sıralanmış, sekmeyle ayrılmış bir tablo yazdır.
@hint
Dosyalar üzerinde döngü kur, satırları §zcat ... | wc -l§ ile say, §$(( ))§ ile 4'e böl, §printf§ ile §ad<TAB>sayı§ yazdır, sonra §sort -t$'\t' -k2,2n§.
@sol
~~~bash
for f in data/*.fastq.gz; do
  n=$(( $(zcat "$f" | wc -l) / 4 ))
  printf '%s\t%d\n' "$(basename "$f")" "$n"
done | sort -t$'\t' -k2,2n | head -3
~~~
Bu çıktıyı sakla: ajanın yanıtını karşılaştıracağın doğru cevap budur. Doğrulayamadığın bir ajana güvenemezsin.

@ex
**Terminal.** Ajan betiğine bir komut satırı arayüzü ver (§python depth_agent.py --max-steps 10 "question"§) ve her araç çağrısını bir JSON satırı (§step§, §tool§, §input§) olarak §agent_log.jsonl§ dosyasına eklesin. Sonra §jq§ ile araç başına çağrı sayısını say ve aynı girdiyle tekrarlanan çağrıları bul (döngüye girmenin işareti).
@hint
Log dosyasını ekleme kipinde aç ve her §tool_use§ bloğu için §json.dumps({...}) + "\n"§ yaz. Tekrarlar için her satırı sıkıştırılmış bir §[tool, input]§ çiftine çevir ve §sort | uniq -d§ kullan.
@sol
~~~python
import argparse, json
p = argparse.ArgumentParser()
p.add_argument("question")
p.add_argument("--max-steps", type=int, default=10)
a = p.parse_args()

messages = [{"role": "user", "content": a.question}]
with open("agent_log.jsonl", "a") as log:
    for step in range(a.max_steps):
        r = client.messages.create(model="claude-opus-5-5", max_tokens=4000,
                                   tools=TOOLS, messages=messages)
        messages.append({"role": "assistant", "content": r.content})
        if r.stop_reason != "tool_use":
            break
        results = []
        for b in r.content:
            if b.type == "tool_use":
                log.write(json.dumps({"step": step, "tool": b.name, "input": b.input}) + "\n")
                results.append({"type": "tool_result", "tool_use_id": b.id,
                                "content": run(b.name, b.input)})
        messages.append({"role": "user", "content": results})
~~~
~~~bash
jq -r '.tool' agent_log.jsonl | sort | uniq -c | sort -nr     # calls per tool
jq -c '[.tool, .input]' agent_log.jsonl | sort | uniq -d       # repeated identical calls
~~~
Gerçek bir betikte, tek bir hatalı çağrı çalıştırmayı çökertmesin diye derste olduğu gibi araç hatalarını da yakala.

@project
§depth_agent.py§ geliştir: FASTQ ve FastQC çıktılarından oluşan bir klasör üzerinde üç salt okunur aracı (dosyaları listele, okumaları say, QC özetini oku) olan bir ajan. "Which samples have under 10 million reads or failed adapter content?" gibi soruları yanıtlamalı, her araç çağrısını yazdırmalı, 15 adımdan sonra durmalı ve toplam token'ları raporlamalı. README'ye hangi kısımların sade bir iş akışı olabileceğini yaz.

@res blog | Building effective agents (Anthropic) | https://www.anthropic.com/engineering/building-effective-agents | İş akışları ile ajanlar ve beş desen.
@res docs | Tool use overview | https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview | Araç tanımlamak ve istek–sonuç döngüsü.
@res blog | Writing effective tools for agents (Anthropic) | https://www.anthropic.com/engineering/writing-tools-for-agents | Araçlar nasıl tasarlanır ve test edilir.
@res course | Hugging Face Agents Course | https://huggingface.co/learn/agents-course/unit0/introduction | Ajanlara ücretsiz ve framework'ten bağımsız bir giriş.
@res video | Tips for building AI agents (Anthropic) | https://www.youtube.com/watch?v=LP5OCa20Zpg | Anthropic mühendisleri ajanların ne zaman işe yaradığını ve küçük başlamayı anlatıyor.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | 6. bölüm ajanları, araçları ve planlamayı anlatıyor; repoda özetler var.
@res blog | Agents (Chip Huyen) | https://huyenchip.com/2025/01/07/agents.html | Araçlar, planlama ve hata türleri üzerine uzun, açık bir deneme.

@check Bir iş akışı ile bir ajan arasındaki farkı açıklayabiliyorum
@check Beş iş akışı desenini her birine bir örnekle sayabiliyorum
@check Adım sınırı olan bir ajan döngüsünü elle yazdım
@check Araçlarımın açık açıklamaları, doğrulanmış girdileri ve yardımcı hata mesajları var
@check Ajanlara dar kapsamlı, salt okunur araçlarla başlıyorum
@check Geliştirirken her araç çağrısını yazdırıp okuyorum
@check Bir görevi ajana vermeden önce yanıtını kontrol edebilmek için onu terminalde elle yapabiliyorum
@check Araç çağrılarını JSON satırları olarak logluyor ve jq ile döngü arıyorum
`,

intermediate: String.raw`
@time 8–10 saat
@goal Elle yazılmış bir döngü yerine bir SDK tool runner'ı kullanmak
@goal Kendi araçlarını bir MCP sunucusuyla sunmak ve bir istemciden kullanmak
@goal Riskli eylemler için insan onayı eklemek
@goal Adımlar ve oturumlar arasında durumu ve belleği bilinçli olarak tutmak
@goal Girdilere, araç argümanlarına ve çıktılara guardrail'ler eklemek

## Tool runner: döngüyü SDK yönetsin
Anthropic Python SDK'sı tipli bir fonksiyondan şemayı üretebilir ve döngüyü senin yerine çalıştırabilir (bir beta yardımcısı):
~~~python
import anthropic
from anthropic import beta_tool

client = anthropic.Anthropic()

@beta_tool
def count_reads(filename: str) -> str:
    """Count reads in a gzipped FASTQ file inside data/.

    Args:
        filename: file name inside data/, e.g. S01_R1.fastq.gz
    """
    import gzip, os
    with gzip.open(os.path.join("data", os.path.basename(filename)), "rt") as fh:
        return str(sum(1 for _ in fh) // 4)

runner = client.beta.messages.tool_runner(
    model="claude-opus-5-5",
    max_tokens=4000,
    tools=[count_reads],
    messages=[{"role": "user", "content": "How many reads are in S01_R1.fastq.gz?"}],
)
for message in runner:          # one message per turn, until the model is done
    print(message.stop_reason)
~~~
Docstring açıklamaya, tip ipuçları (type hints) şemaya dönüşür; bu yüzden onları özenle yaz.

## MCP: yeniden kullanılabilir bir sunucu olarak araçlar
**Model Context Protocol**, modelleri araçlara ve verilere bağlamak için açık bir standarttır. Sunucuyu bir kez yazarsın; her MCP istemcisi (Claude Desktop, Claude Code, IDE'ler, kendi ajanın) onu kullanabilir.
~~~python
# pip install "mcp[cli]"
# server.py
from mcp.server.fastmcp import FastMCP
import csv

mcp = FastMCP("sample-sheet")

@mcp.tool()
def find_samples(condition: str) -> list[str]:
    """Return sample IDs whose condition column equals the given value."""
    with open("samples.csv") as fh:
        return [r["sample"] for r in csv.DictReader(fh) if r["condition"] == condition]

@mcp.resource("samples://sheet")
def sheet() -> str:
    """The full sample sheet as CSV text."""
    return open("samples.csv").read()

if __name__ == "__main__":
    mcp.run()          # stdio transport by default
~~~
MCP Inspector ile test et (§mcp dev server.py§), sonra bir istemciye kaydet. Örneğin Claude Code'da: §claude mcp add sample-sheet -- python server.py§.
¦ MCP kavramı ¦ Anlamı
¦ Tool ¦ modelin çağırabileceği bir eylem (şeması olan bir fonksiyon)
¦ Resource ¦ istemcinin bağlama yükleyebileceği salt okunur veri
¦ Prompt ¦ kullanıcının seçebileceği yeniden kullanılabilir bir prompt şablonu
¦ Transport ¦ stdio (yerel süreç) ya da streamable HTTP (uzak sunucu)
!> Bir MCP sunucusu kurmak, başkasının kodunu senin izinlerinle çalıştırmak ve araç açıklamalarını modelinin bağlamına sokmak demektir. Güvendiğin sunucuları kullan, sürümleri sabitle ve hangi araçları sunduklarını oku.

## Döngüde insan
Onayı prompt'a değil, **eyleme** koy. Elle yazılmış bir döngüde riskli bir aracı çalıştırmadan önce dur:
~~~python
RISKY = {"delete_files", "submit_job", "send_email"}

def execute(block):
    if block.name in RISKY:
        print(f"Agent wants to run {block.name} with {block.input}")
        if input("Approve? [y/N] ").strip().lower() != "y":
            return {"type": "tool_result", "tool_use_id": block.id,
                    "content": "The user declined this action.", "is_error": True}
    return {"type": "tool_result", "tool_use_id": block.id, "content": run(block.name, block.input)}
~~~
Tool runner kullanırken kontrolü araç fonksiyonunun içine koy, çünkü runner fonksiyonu her zaman çağırır.

## Durum ve bellek
- **Bir görev içinde**: mesaj listesi durumdur. Taşmaması için araç çıktılarını kısa tut.
- **Görevler arasında**: eski konuşmaları yeniden oynatmak yerine önemli olanı bir dosyaya ya da veritabanına yaz (bir §notes.md§, kararların JSON'u) ve ajana onu okuyacak bir araç ver.
- **Kodundaki yapılandırılmış durum** (hangi örneklerin işlendiği, iş ID'leri), modelden hatırlamasını istemekten daha güvenilirdir.

## Guardrail'ler
¦ Nerede ¦ Örnekler
¦ Girdi ¦ ajanın amacı dışındaki istekleri reddet; belgelerdeki şüpheli talimatları ayıkla ya da işaretle
¦ Araç argümanları ¦ §strict: True§ ile şemalar, yol izin listeleri, sayısal aralıklar, deneme (dry-run) bayrakları
¦ Araç izinleri ¦ salt okunur kimlik bilgileri, izole (sandbox) çalışma dizini, gerekmedikçe ağ yok
¦ Çıktı ¦ biçimi doğrula, iddiaları araç sonuçlarıyla karşılaştır, çıktıdaki gizli bilgileri engelle
¦ Bütçe ¦ adım sınırı, token ya da zaman bütçesi, açık bir mesajla dur

@ex
Elle yazdığın §depth_agent§ ajanını tool runner'a dönüştür. Fonksiyonlarında neyi değiştirmen gerekti?
@hint
Runner şemaları tip ipuçlarından ve docstring'lerden üretir.
@sol
Her araç; tipli argümanları, bir docstring özeti ve bir §Args:§ bölümü olan bir §@beta_tool§ fonksiyonuna dönüştü; elle yazılmış §TOOLS§ listesi ve döngü ortadan kalktı. Doğrulama ve hata mesajları hâlâ fonksiyonların içinde.

@ex
Gen sembollerinden, kromozomlardan ve açıklamalardan oluşan yerel bir TSV'den okuyan tek bir §gene_info(symbol)§ aracı olan bir MCP sunucusu yaz. Bir MCP istemcisine bağla ve iki gen gerektiren bir soru sor.
@hint
FastMCP örneğini kopyala; bir dict döndür; bağlamadan önce test etmek için §mcp dev server.py§ kullan.
@sol
~~~python
from mcp.server.fastmcp import FastMCP
import csv
mcp = FastMCP("genes")
GENES = {r["symbol"]: r for r in csv.DictReader(open("genes.tsv"), delimiter="\t")}

@mcp.tool()
def gene_info(symbol: str) -> dict:
    """Chromosome and short description for a human gene symbol (HGNC)."""
    g = GENES.get(symbol.upper())
    return g if g else {"error": f"{symbol} not found"}

if __name__ == "__main__":
    mcp.run()
~~~

@ex
Ajanın SLURM işleri gönderebiliyor. Bir iş arkadaşının kullanmasına izin vermeden önce ekleyeceğin guardrail'leri listele.
@hint
Kimin onayladığını, sınırları ve ajanın neye dokunabileceğini düşün.
@sol
Her §sbatch§ çağrısı için betiğin tamamını gösteren insan onayı; partition'lar ve en fazla kaynaklar (CPU, bellek, süre) için bir izin listesi; dışına çıkamayacağı bir çalışma dizini; oturum başına iş sayısı sınırı; gönderilen her iş ID'sinin loglanması; ve daha geniş erişime ihtiyaç duymaması için iş durumunu kontrol eden salt okunur bir araç.

@ex
**Terminal.** MCP sunucun Inspector'da çalışıyor; ama hata ayıklamak için bir §print("loaded", len(GENES))§ satırı ekledikten sonra istemci sunucuyla konuşamadığını bildiriyor. Neden ve terminalden nasıl düzeltip yeniden kontrol edersin?
@hint
stdio transport ile sunucunun standart çıktısından ne geçer?
@sol
stdio ile istemci ve sunucu, protokol mesajlarını sunucunun **standart çıktısı** üzerinden alıp verir; fazladan her §print§ bu akışı bozar. Tanılama bilgisini bunun yerine standart hataya gönder:
~~~python
import sys, logging
logging.basicConfig(stream=sys.stderr, level=logging.INFO)
logging.info("loaded %d genes", len(GENES))     # or print(..., file=sys.stderr)
~~~
~~~bash
mcp dev server.py                               # test again in the Inspector
claude mcp add genes -- python server.py        # register with Claude Code (one example client)
claude mcp list                                 # list configured servers and their status
~~~
Komut satırı araçlarında uyguladığın stdout/stderr disiplini burada kesin bir zorunluluktur.

@ex
**Terminal.** Onay istemin §input()§ kullanıyor. Bir iş arkadaşın ajanı bir cron işinden çalıştırıyor (§python agent.py "..." < /dev/null§) ve riskli bir araç ilk istendiğinde §EOFError§ ile çöküyor. Terminalde bir insan yokken onayları güvenli hale getir ve önceden onaylanmış araçlara komut satırından izin ver (§--approve submit_job§).
@hint
§sys.stdin.isatty()§ birinin yazıp yazmadığını söyler. Varsayılan olarak reddet; güvenli başarısızlık "eylem çalıştırıldı" değil, "eylem reddedildi"dir.
@sol
~~~python
import argparse, sys
p = argparse.ArgumentParser()
p.add_argument("question")
p.add_argument("--approve", action="append", default=[],
               help="tool names approved in advance (repeatable)")
args = p.parse_args()

def approved(block):
    if block.name not in RISKY or block.name in args.approve:
        return True
    if not sys.stdin.isatty():                   # nobody there to ask
        print(f"denied {block.name}: no interactive terminal", file=sys.stderr)
        return False
    print(f"Agent wants to run {block.name} with {block.input}", file=sys.stderr)
    return input("Approve? [y/N] ").strip().lower() == "y"
~~~
§approved§ false döndüğünde, derste olduğu gibi "kullanıcı reddetti" araç sonucunu döndür. Önceden onay açık, araç bazında ve komutta görünür olmalı; böylece cron satırının kendisi gözetimsiz ne olabileceğini belgeler.

@project
Laboratuvar araçlarını bir MCP sunucusu olarak paketle: örnek tablosu araması, okuma sayıları, QC özetleri ve yalnızca bir iş betiği yazıp çalıştırmadan önce onay isteyen bir §submit_job§ aracı. Onu bir MCP istemcisinden ve kendi tool-runner betiğinden kullan; README'de her aracı, izinlerini ve guardrail'lerini belgele.

@res docs | Model Context Protocol | https://modelcontextprotocol.io/ | Spesifikasyon, kavramlar ve hızlı başlangıçlar.
@res docs | MCP Python SDK | https://github.com/modelcontextprotocol/python-sdk | FastMCP sunucuları, transport'lar ve Inspector.
@res docs | Anthropic SDK for Python | https://github.com/anthropics/anthropic-sdk-python | Tool runner ve yardımcılar; README'ye ve örneklere bak.
@res docs | Strict tool use | https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use | Şemaya uygunluğu garanti edilen araç argümanları.
@res course | Anthropic: Introduction to MCP | https://anthropic.skilljar.com/introduction-to-model-context-protocol | Python sunucusu adım adım anlatılan ücretsiz kurs.
@res tool | MCP Inspector | https://github.com/modelcontextprotocol/inspector | MCP sunucularını etkileşimli olarak test et ve hata ayıkla.
@res video | Building Agents with Model Context Protocol (Anthropic workshop) | https://www.youtube.com/watch?v=kQmXtrmQ5Zg | MCP kavramları, sunucuları ve istemcileri üzerine tam bir atölye.
@res blog | LLM Powered Autonomous Agents (Lilian Weng) | https://lilianweng.github.io/posts/2023-06-23-agent/ | Planlama, bellek ve araç kullanımı, araştırma kaynaklarıyla.

@check Bir tool runner kullanabiliyor ve üretilen şemalar için iyi docstring'ler yazabiliyorum
@check Bir MCP sunucusu kurup test ettim ve bir istemciye bağladım
@check Ajanlarımdaki riskli eylemler açık insan onayı gerektiriyor
@check Görev durumunu modelin belleğine güvenmek yerine kodda ya da dosyalarda tutuyorum
@check Girdi, araç, izin, çıktı ve bütçe düzeyinde guardrail'ler ekliyorum
@check Yalnızca güvendiğim ve ne yapabildiğini bildiğim MCP sunucularını kuruyorum
@check MCP sunucularını terminalden çalıştırıp hata ayıklıyorum ve stdio sunucularında stdout'u temiz tutuyorum
@check Onay istemlerim terminalde kimse yokken varsayılan olarak reddediyor
`,

advanced: String.raw`
@time 10–12 saat
@goal Yerleşik araçları, izinleri ve hook'ları olan tam bir ajan altyapısı (harness) üzerine kurmak: Claude Agent SDK
@goal Uzun süren ajanlarda bağlamı yönetmek
@goal Birden fazla ajanın ne zaman buna değdiğine karar vermek ve devirleri (hand-off) tasarlamak
@goal Bir ajanı güvenle yayına almak: izolasyon (sandboxing), gizli bilgiler, bütçeler ve gözlemlenebilirlik

## Ajan altyapıları (harness)
Döngüyü yazmak kolaydır; iyi bir **altyapı** (dosya araçları, kabuk, arama, izinler, bağlam yönetimi, alt ajanlar, oturumlar) yazmak çok iş ister. Seçenekler:
¦ Yaklaşım ¦ Senin yazdığın ¦ Uygun olduğu durum
¦ Elle döngü ya da SDK tool runner ¦ araçlar ve (isteğe bağlı) döngü ¦ kendi araçlarınla dar kapsamlı ajanlar
¦ Claude Agent SDK ¦ bir prompt ve seçenekler; Claude Code altyapısını ve yerleşik araçları getirir ¦ kendin barındırdığın kodlama, dosya ve araştırma ajanları
¦ Barındırılan ajanlar (ör. Claude Managed Agents) ¦ ajan yapılandırması ve araç sonuçların ¦ döngüyü ya da sandbox'ı barındırmak istemediğinde
¦ Framework'ler (LangGraph, smolagents, OpenAI Agents SDK, Pydantic AI) ¦ kendi soyutlamalarında graflar ya da ajanlar ¦ çok sağlayıcılı kurulumlar, ekibin mevcut tercihi

### Birkaç satırda Claude Agent SDK
~~~python
# pip install claude-agent-sdk
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions

async def main():
    options = ClaudeAgentOptions(
        system_prompt="You audit Nextflow pipelines for reproducibility problems.",
        allowed_tools=["Read", "Grep", "Glob"],        # read-only
        cwd="my-pipeline/",
        max_turns=30,
    )
    async for message in query(prompt="List processes without a pinned container.",
                               options=options):
        print(message)

anyio.run(main)
~~~
İzin kipleri, hook'lar (her araç çağrısından önce ya da sonra loglamak veya engellemek için çalışan kod), MCP sunucuları ve alt ajanlar gibi seçenekler için güncel SDK dokümanına bak; bunlar hızla gelişiyor.

## Uzun çalışmalarda bağlam yönetimi
Uzun ajan çalışmaları bağlamı araç çıktısıyla doldurur. Kabaca tercih sırasına göre teknikler:
- Araçların daha az şey döndürmesini sağla (özetler, sayılar, bir notla birlikte ilk N satır).
- Ajanın bir dosyaya not yazıp yeniden okumasına izin ver (basit, incelenebilir bellek).
- Okuma ağırlıklı alt görevler için alt ajanlar kullan; böylece yalnızca vardıkları sonuçlar geri döner.
- Sunucu tarafı compaction ya da eski araç sonuçlarının temizlenmesi gibi sağlayıcı özelliklerini kullan.

## Birden fazla ajan: yalnızca gerektiğinde
Çok ajanlı sistemler, iş **bağımsız** parçalara bölündüğünde (on kaynağı ara, on iki modülü incele) ya da çok farklı araçlar gerektiğinde yardımcı olur. Birkaç kat daha fazla token harcarlar ve her devir bilgi kaybettirir.
- Her alt ajana kendi başına anlaşılır bir brif ver: amaç, girdiler, ne döndüreceği, hangi biçimde.
- Konuşma dökümleri değil, yapılandırılmış sonuçlar (JSON ya da kısa bir rapor) döndür.
- Okuma ağırlıklı işçiler için daha ucuz, birleştirmek için daha güçlü bir model kullan.
- Ek karmaşıklığı tutmadan önce aynı görevlerde tek bir ajanla karşılaştırarak ölç.
!> Yaygın bir hata: bir orkestratör bir görevi devreder, kendinden emin bir özet alır ve onu kontrol etmeden aktarır. Yanlış bir sonucun pahalıya patlayacağı her yere doğrulama (testler, bir kaynağı yeniden okuma, bir gözden geçirme adımı) koy.

## Güvenle yayına almak
¦ Konu ¦ Uygulama
¦ Etki alanı (blast radius) ¦ yalnızca ihtiyaç duyduğu klasörler ve ağla bir konteyner ya da sanal makinede çalıştır
¦ Gizli bilgiler ¦ çalışma anında bir secret manager'dan enjekte et; asla prompt'larda, ajanın okuduğu dosyalarda ya da loglarda değil
¦ İzinler ¦ salt okunur ve yazma araçlarını ayır; geri alınamaz ya da dışarıya dönük eylemler için onay
¦ Bütçeler ¦ en fazla tur, token bütçesi, gerçek zaman sınırı, harcama uyarıları
¦ Gözlemlenebilirlik ¦ her model ve araç çağrısını girdileri, çıktıları, token'ları ve süresiyle izle (OpenTelemetry ya da bir tracing aracı)
¦ Değerlendirme ¦ prompt'lardaki, araçlardaki ya da modeldeki her değişiklikte çalışan bir görev seti ("Yapay zekâ sistemlerini değerlendirmek" konusuna bak)

@ex
Agent SDK örneğini, yalnızca okuma araçlarıyla, pipeline repolarından birinde çalıştır. Sonra bir yazma aracı ve her düzenlemeden önce soran bir hook ya da izin kuralı ekle. Davranış nasıl değişti?
@hint
İzin kipleri ve hook'lar için SDK dokümanına bak; ilk çalıştırmayı salt okunur tut.
@sol
Salt okunur çalıştırma bir rapor üretir ama hiçbir şeyi değiştiremez. Bir düzenleme aracı ve bir onay kuralıyla, önerilen her değişikliği uygulanmadan önce görürsün; birini reddetmek ajanın planını uyarlamasına ya da açıklama yapmasına yol açmalı. Onay adımının istemediğin bir değişikliği durdurduğu bir vakayı kaydet.

@ex
Bir ajanın nf-core tarzı bir pipeline'ın 15 modülünü incelemesini istiyorsun. Tek ajanlı bir tasarım ve çok ajanlı bir tasarım taslağı çiz. Hangisini önce denerdin ve nasıl karar verirdin?
@hint
Bağlam boyutunu, maliyeti, modüllerin bağımsızlığını ve kaliteyi nasıl ölçeceğini düşün.
@sol
Tek ajan: modülleri sırayla inceleyen ve notları bir dosyaya yazan, Read/Grep araçlı tek bir döngü. Çok ajan: her modülü sabit bir inceleme kontrol listesi ve JSON çıktısıyla bir işçiye atayan, sonra birleştiren bir orkestratör. Önce tek ajanı dene; bağlamı taşarsa ya da sonraki modüllerde kalite düşerse geç ve ikisini de bildiğin sorunlara karşı aynı modüllerde karşılaştır.

@ex
Kötü bir sonucu bir hafta sonra ayıklayabilmek için her ajan çalıştırmasında neyi loglayacağını listele.
@hint
Çalıştırmanın sessizce başarısız olduğunu düşün. Onu yeniden oynatmak için neye ihtiyacın olurdu?
@sol
Çalıştırma id'si, zaman damgaları, model ve ayarlar, system prompt sürümü, araç tanımları sürümü, girdileri ve (kırpılmış) çıktılarıyla her mesaj ve araç çağrısı, hatalar, onaylar ve sonuçları, adım başına token kullanımı ve maliyet, son yanıt ve varsa kullanıcı geri bildirimi.

@ex
**Terminal.** Denetçi ajanını bir konteynerde çalıştır: pipeline'ı okuyabilsin ama değiştiremesin, root yerine senin kullanıcınla çalışsın ve API anahtarını, anahtar komutta, imajda ya da kabuk geçmişinde görünmeden alsın.
@hint
§docker run§ seçenekleri: salt okunur bağlama için §-v host:container:ro§, §-u "$(id -u):$(id -g)"§, §--tmpfs /tmp§ ile birlikte §--read-only§ ve değersiz §-e VAR§; bu, §VAR§ değerini mevcut ortamından kopyalar.
@sol
~~~bash
docker run --rm \
  --read-only --tmpfs /tmp \
  -u "$(id -u):$(id -g)" \
  -e ANTHROPIC_API_KEY \
  -v "$PWD/my-pipeline:/work:ro" \
  -v "$PWD/reports:/reports" \
  -w /work \
  auditor:latest python /app/audit.py --out /reports/audit.md
~~~
Yalnızca §reports/§ yazılabilir. Ajanın API'ye ulaşmak için yine de ağ erişimine ihtiyacı var; bunu tek bir sunucuyla sınırlamak bir güvenlik duvarı ya da proxy kuralı gerektirir ve güvenilmeyen içerik okuyan her şey için bir sonraki adımdır.

@ex
**Terminal.** Tracing sistemin her model çağrısı için §traces.jsonl§ dosyasına bir JSON satırı yazıyor: §{"run_id": "...", "step": 3, "in": 5120, "out": 410, "tool": "Grep"}§. §jq§ ile her çalıştırma için şunları üret: adım sayısı, toplam girdi ve çıktı token'ları ve milyon girdi / çıktı token'ı başına 4 $ / 20 $ fiyatla dolar cinsinden maliyet; en pahalı çalıştırma önce.
@hint
§jq -s 'group_by(.run_id) | map({...})'§, sonra bir maliyet alanı ekle ve §sort_by(-.usd)§ kullan.
@sol
~~~bash
jq -s 'group_by(.run_id)
       | map({run: .[0].run_id, steps: length,
              in: (map(.in) | add), out: (map(.out) | add)})
       | map(. + {usd: (((.in * 4) + (.out * 20)) / 1e6)})
       | sort_by(-.usd)' traces.jsonl
~~~
Bunu prompt'lardaki, araçlardaki ya da modeldeki her değişiklikten sonra çalıştır. Birdenbire iki kat adım atan bir çalıştırma genellikle çok fazla metin döndüren bir araçtan ya da ajanın toparlanmasına yardım etmeyen bir hata mesajından kaynaklanır.

@project
Claude Agent SDK (ya da seçtiğin bir altyapı) ile bir "pipeline denetçisi" ajanı geliştir: varsayılan olarak salt okunur, yeniden üretilebilirlik sorunları için bir kontrol listesi (sabitlenmemiş konteynerler, eksik §publishDir§ kipleri, sabit kodlanmış yollar, eksik test profili), büyük repolar için alt ajanlar, Markdown bir rapor, tam tracing ve bilinen sorunları olan üç repodan oluşan bir görev seti. Bulunan sorunların precision ve recall değerlerini ve denetim başına maliyeti raporla.

@res docs | Claude Agent SDK overview | https://code.claude.com/docs/en/agent-sdk/overview | Yerleşik araçlar, izinler, hook'lar, oturumlar ve alt ajanlar.
@res blog | Effective context engineering for AI agents (Anthropic) | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Uzun süren ajanları odaklı tutmak.
@res blog | How we built our multi-agent research system (Anthropic) | https://www.anthropic.com/engineering/multi-agent-research-system | Çok ajanın ne zaman karşılığını verdiğine dair gerçek dersler.
@res docs | LangGraph | https://langchain-ai.github.io/langgraph/ | Graf tabanlı ajan framework'ü, karşılaştırma için yararlı.
@res docs | OpenTelemetry for Python | https://opentelemetry.io/docs/languages/python/ | Model ve araç çağrıları için standart tracing.
@res video | How we build effective agents (Barry Zhang, Anthropic) | https://www.youtube.com/watch?v=D7_ipDqhtwk | Ajanları basit tutmak ve ajan gibi düşünmek üzerine bir konuşma.
@res paper | ReAct: reasoning and acting in language models (Yao et al., 2022) | https://arxiv.org/abs/2210.03629 | Düşün, eyle, gözlemle döngüsünün arkasındaki makale.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | Ajan değerlendirmesi, hata türleri ve üretim kaygıları.

@check Bir ajan altyapısının temel döngüye neler kattığını açıklayabiliyorum
@check Claude Agent SDK ya da benzeri bir altyapı üzerinde kısıtlı araçlarla bir ajan geliştirdim
@check Bağlamı kısa araç çıktıları, not dosyaları ya da alt ajanlarla yönetiyorum
@check Çok ajanlı tasarımların lehine ya da aleyhine ölçümlerle tartışabiliyorum
@check Yayındaki ajanlarım izole, enjekte edilen gizli bilgiler, bütçeler ve onaylarla çalışıyor
@check Her ajan çalıştırması sonradan ayıklanabilecek kadar iyi izleniyor
@check Ajanları salt okunur bağlamalar, root olmayan bir kullanıcı ve ortamdan aktarılan anahtarla bir konteynerde çalıştırıyorum
@check İz (trace) dosyalarından çalıştırma başına adım, token ve maliyeti jq ile hesaplıyorum
`
}
});
