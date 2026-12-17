S2S.tr({
id: "skills",
title: "AI skill geliştirme",
blurb: "Bilgi birikimini yeniden kullanılabilir AI skill'lerine dönüştür: doğru anda tetiklenen SKILL.md dosyaları yaz, script ve referans dosyalarını pakete ekle, git ile test edip sürümle ve kodlanmış alan uzmanlığını gösteren bir portfolyo olarak güvenle paylaş.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal Skill'in ne olduğunu ve prompt, system prompt, araç (tool), MCP sunucusu ve subagent'tan farkını açıklamak
@goal YAML frontmatter'ı ve anlaşılır bir gövdesi olan geçerli bir SKILL.md yazmak
@goal Skill'in ne yaptığını ve ne zaman kullanılacağını söyleyen, doğru anda tetiklenmesini sağlayan bir açıklama (description) yazmak
@goal Kademeli yüklemeyi (progressive disclosure) ve bunun çok sayıda skill'i ucuza kurmayı neden mümkün kıldığını açıklamak
@goal Claude Code'da bir skill'i kişisel ya da proje skill'i olarak kurmak; claude.ai ve API seçeneklerini bilmek
@goal Bir skill'i tetiklemesi ve tetiklememesi gereken prompt'larla test etmek

## Skill nedir?
**Skill**, içinde bir §SKILL.md§ dosyası olan bir klasördür. Dosya küçük bir YAML metadata bloğuyla (en azından §name§ ve §description§) başlar, ardından düz markdown talimatlar gelir. Bir görev açıklamayla eşleştiğinde ajan talimatları yükler ve uygular. İsteğe bağlı ek dosyalar (script'ler, referans dokümanlar, şablonlar) §SKILL.md§'nin yanında durur ve yalnızca gerektiğinde okunur ya da çalıştırılır.

Skill'i **bir yapay zekâ meslektaşı için yazılmış standart çalışma prosedürü (SOP)** gibi düşün. Laboratuvarda bir dizileme koşusunun QC'sinin nasıl yapılacağını her seferinde baştan anlatmazsın; SOP'u bir kez yazar, herkesi ona yönlendirirsin. Skill, Claude Code gibi bir ajan için aynı işi görür.

Skill'ler **Agent Skills** adlı açık bir formatı izler ([agentskills.io](https://agentskills.io/home)). Claude Code dokümantasyonu, skill'lerinin bu açık standardı izlediğini, standardın "birden fazla AI aracında çalıştığını" ve Claude Code'un bunun üzerine birkaç ek özellik (çağırma kontrolü, bir skill'i subagent içinde çalıştırma gibi) eklediğini belirtir. Format yalnızca klasörler ve markdown'dan ibaret olduğu için burada öğrendiklerin tek bir ürüne özgü bir numara değil, taşınabilir bir bilgidir.

## Skill'ler ve alternatifleri
¦ Mekanizma ¦ Nedir ¦ Ne zaman yüklenir ¦ En uygun olduğu iş
¦ Prompt ¦ Yazdığın mesaj ¦ Yalnızca o konuşmada ¦ Tek seferlik istekler
¦ System prompt / CLAUDE.md ¦ Her turda geçerli kalıcı talimatlar ¦ Her zaman ¦ Her yerde geçerli kısa kurallar (üslup, proje yapısı)
¦ Araç (tool) ¦ Modelin çağırabildiği bir fonksiyon (ör. kod çalıştırma, dosya okuma) ¦ Araç tanımları her zaman görünür ¦ Girdisi ve çıktısı olan eylemler
¦ MCP sunucusu ¦ Başka bir sistemden (veritabanı, GitHub, PubMed) araç ve veri sunan bir sunucu ¦ Bağlıyken araçları listelenir ¦ Ajanı dış sistemlere bağlamak
¦ Subagent ¦ Kendi bağlam penceresi olan ayrı bir çalışan ¦ Görev devredildiğinde ¦ Uzun bir yan görevi yalıtmak
¦ **Skill** ¦ Talimatlar + isteğe bağlı script ve referanslardan oluşan bir klasör ¦ Metadata her zaman; gövde yalnızca ilgili olduğunda ¦ Tekrarlanan prosedürler ve alan bilgisi

Temel fark: **MCP ajana bir şeylere erişim verir; skill ona işleri nasıl iyi yapacağını öğretir.** Bir PubMed MCP sunucusu Claude'un makale aramasını sağlar; bir "literature-triage" skill'i ise laboratuvarının özetleri nasıl elediğini, tabloya hangi sütunların gireceğini ve neyin ilgili sayılacağını anlatır. İkisi birlikte iyi çalışır.

## SKILL.md'nin anatomisi
~~~markdown
---
name: fastq-qc-report
description: Summarise the quality of FASTQ sequencing files (read counts, read length, GC content, N content) and write a short QC report in markdown. Use when the user shares .fastq or .fastq.gz files, asks whether a sequencing run looks OK, or wants a QC summary before alignment, even if they do not say "QC".
---

# FASTQ QC report

## When this applies
Raw or trimmed FASTQ files from Illumina-style short-read runs.
For long reads (ONT, PacBio), say that thresholds differ and ask before judging.

## Steps
1. List the FASTQ files and confirm which samples to include.
2. For each file, count reads, mean read length, GC % and % of reads containing N.
3. Flag a sample if it has far fewer reads than the others, or if GC % differs
   by more than about 10 points from the rest (possible contamination).
4. Write the report using the template below. Do not delete or modify input files.

## Report template
# QC report: <project>
| sample | reads | mean length | GC % | reads with N % | flag |
## Notes
- One line per flagged sample, with the likely reason.
## Next step
- Recommend FastQC/MultiQC for a full report if more detail is needed.
~~~
Açık spesifikasyonda iki zorunlu alanın kuralları:
¦ Alan ¦ Kurallar ¦ İpucu
¦ §name§ ¦ En fazla 64 karakter; küçük harf, rakam ve tire; başta, sonda ya da art arda tire olamaz; klasör adıyla aynı olmalı ¦ Fiil-isim ya da isim öbeği kullan: §fastq-qc-report§, §protocol-formatter§
¦ §description§ ¦ 1–1024 karakter; skill'in ne yaptığını **ve ne zaman kullanılacağını** söyler ¦ Kullanıcının anacağı dosya türlerini, kelimeleri ve durumları yaz

Anthropic platformunda isim ayrıca XML etiketi ya da ayrılmış "anthropic" veya "claude" kelimelerini içeremez. Claude Code'da §name§ alanı isteğe bağlıdır (klasör adı kullanılır), ama yazmak skill'ini diğer araçlarda da geçerli tutar.

### Açıklama neden bu kadar önemli?
Ajan her skill'in gövdesini baştan okumaz. Oturum başında kurulu her skill'in yalnızca **adını ve açıklamasını** görür ve bir skill'in ilgili olup olmadığına yalnızca bu metne bakarak karar verir. Belirsiz bir açıklama ("Dizileme verisiyle ilgili yardım eder"), skill'in çalışması gerekirken atlanmasına ya da gerekmezken kullanılmasına yol açar.

İyi bir açıklama:
- işe somut olarak **ne** yaptığıyla başlar ("FASTQ dosyalarının kalitesini özetler…"),
- **ne zaman** kullanılacağını, gerçek kullanıcıların yazdığı kelimelerle birlikte sıralar (".fastq.gz", "bu koşu iyi görünüyor mu"),
- biraz "ısrarcı"dır: ajanlar skill'leri olması gerekenden az kullanma eğilimindedir, bu yüzden "QC demeseler bile" gibi bir ek yardımcı olur,
- uzunluk sınırının epey altında kalır; uzun anahtar kelime listeleri açıklamayı sulandırır.

## Kademeli yükleme (progressive disclosure)
Skill'ler kademeler hâlinde yüklenir; düzinelercesini bağlam penceresini doldurmadan kurabilmenin nedeni budur:
¦ Kademe ¦ Ne yüklenir ¦ Ne zaman ¦ Yaklaşık maliyet
¦ 1. Metadata ¦ §name§ + §description§ ¦ Başlangıçta, kurulu her skill için ¦ Skill başına yaklaşık 100 token
¦ 2. Talimatlar ¦ §SKILL.md§'nin gövdesi ¦ Skill tetiklendiğinde ¦ 5.000 token'ın altı önerilir
¦ 3. Kaynaklar ¦ Ek dosyalar: referanslar, script'ler, şablonlar ¦ Yalnızca talimatlar onlara yönlendirdiğinde ¦ Script'ler kodları bağlama girmeden çalışır; yalnızca çıktıları girer

Pratik sonucu: "her zaman gereken" adımları §SKILL.md§'ye koy, uzun ayrıntıları (tam parametre tabloları, uç durumlar, örnekler) gövdenin bağlantı verdiği ayrı dosyalara taşı. Spesifikasyon §SKILL.md§'yi 500 satırın altında tutmayı önerir.

## Skill'ler nerede durur?
### Claude Code
¦ Kapsam ¦ Yol ¦ Kimler kullanır
¦ Kişisel ¦ §~/.claude/skills/<skill-name>/SKILL.md§ ¦ Sen, her projede
¦ Proje ¦ Bir depo içinde §.claude/skills/<skill-name>/SKILL.md§ ¦ O depoda çalışan herkes (commit'le)
¦ Plugin ¦ §<plugin>/skills/<skill-name>/SKILL.md§ ¦ Plugin'i kuran herkes (ileri seviye)

Klasör adı bir slash komutuna dönüşür: §~/.claude/skills/fastq-qc-report/§ §/fastq-qc-report§ ile çalıştırılabilir; ayrıca isteğin açıklamayla eşleşirse Claude onu kendiliğinden de yükleyebilir. Claude Code bu klasörleri izler, yani düzenlemeler oturum sırasında algılanır. §.claude/commands/§ içindeki eski "custom commands" hâlâ çalışır, ama artık önerilen biçim skill'lerdir.

### claude.ai ve API
- **claude.ai**: kod çalıştırma açık olan ücretli planlarda, sıkıştırılmış (zip) bir skill klasörünü uygulamanın ayarlarından yükleyebilirsin; kaynaklardaki yardım makalesine bak.
- **Claude API**: özel skill'ler Skills API ile yüklenir ve kod çalıştırma konteynerinin içinde çalışır (ileri seviye).
- Anthropic ayrıca claude.ai ve API'de dokümanlar (Word, Excel, PowerPoint, PDF) için hazır skill'ler sunar.

!> Bir skill, ajana bilgisayarında komut çalıştırmasını söyleyebilir. Yalnızca kendi yazdığın ya da tamamını okuduğun skill'leri kur; skill klasörüne asla parola, token ya da hasta verisi koyma.

## İlk skill'in, terminalden
~~~bash
mkdir -p ~/.claude/skills/fastq-qc-report
cd ~/.claude/skills/fastq-qc-report
nano SKILL.md          # yukarıdaki örneği yapıştır, Ctrl+O ile kaydet, Ctrl+X ile çık
head -n 4 SKILL.md     # frontmatter'ı kontrol et
~~~
Sonra içinde bir FASTQ dosyası olan bir klasörde Claude Code'u başlat ve koşunun iyi görünüp görünmediğini kendi kelimelerinle sor. Skill kullanılırsa yüklendiğini görürsün; onu doğrudan §/fastq-qc-report§ ile de çağırabilirsin.

## Test: gerektiğinde tetikleniyor mu?
Bir skill'e güvenmeden önce iki kısa liste yaz:
¦ Tetiklemeli ¦ Tetiklememeli
¦ "dünkü koşudan 6 tane fastq.gz var, tuhaf bir şey var mı?" ¦ "bu BAM dosyasını CRAM'e çevir"
¦ "STAR'ı çalıştırmadan önce hızlı bir QC özeti lütfen" ¦ "FASTQ ne demek?" (basit bir soru prosedür gerektirmez)
¦ "S4'ün verimi düşük, okumalara bakar mısın" ¦ "tezimin yöntem bölümüne bir QC paragrafı yaz"
Negatif örnekler **yakın ıskalar** olduğunda işe yarar: skill'le kelime paylaşırlar ama başka bir şey gerektirirler. Yakın bir ıska skill'i tetikliyorsa açıklamayı daha belirgin yap; gerçek bir durum tetiklemiyorsa kullanıcıların gerçekten kullandığı kelimeleri ekle.

> Ajanlar skill'lere genellikle çok adımlı ya da uzmanlık isteyen işlerde başvurur. Tek satırlık bir soru, eşleşen bir skill olsa bile doğrudan yanıtlanabilir; bu normaldir.

@ex
**Terminal.** §lab-protocol-formatter§ adlı kişisel bir skill'i tamamen terminalden, bir here-document ile oluştur. Açıklaması, dağınık laboratuvar notlarını reaktif tablosu olan numaralı bir protokole dönüştürdüğünü ve ne zaman kullanılacağını söylesin. Kontrol için ilk beş satırı yazdır.
@hint
§mkdir -p ~/.claude/skills/lab-protocol-formatter§, ardından §cat > SKILL.md << 'EOF'§ … §EOF§. §'EOF'§'yi tırnak içine almak shell'in içerideki hiçbir şeyi genişletmesini engeller.
@sol
~~~bash
mkdir -p ~/.claude/skills/lab-protocol-formatter
cd ~/.claude/skills/lab-protocol-formatter
cat > SKILL.md << 'EOF'
---
name: lab-protocol-formatter
description: Turn rough wet-lab notes into a clean, numbered protocol with a reagents and volumes table, timings and safety notes. Use when the user pastes bench notes, a messy method, or asks to "clean up" or "write up" a protocol, extraction, PCR or library prep.
---

# Lab protocol formatter

## Steps
1. Extract every reagent, volume, concentration, temperature and time.
2. Write a reagents table (reagent, stock, final concentration, volume per reaction).
3. Write numbered steps, one action per step, with time and temperature in bold.
4. List anything ambiguous under "Questions for the author" instead of guessing.
EOF
head -n 5 SKILL.md
~~~

@ex
Bu zayıf açıklamayı, skill'in ne yaptığını ve ne zaman kullanılacağını söyleyecek şekilde yeniden yaz: "Helps with variant files."
@hint
Dosya formatını, somut eylemleri ve kullanıcının yazacağı ifadeleri belirt. Yakın bir ıska olasıysa ne zaman kullanılmayacağına dair bir satır ekle.
@sol
İyi bir sürüm (1024 karakterin altında):
~~~markdown
description: Filter and summarise VCF/BCF variant files with bcftools: count variants by type, filter by quality or depth, and list variants in a gene or region. Use when the user shares a .vcf or .vcf.gz file, asks how many SNPs or indels a sample has, or wants variants in a gene, even if they do not mention bcftools. Not for calling variants from BAM files.
~~~
Formatı, aracı, eylemleri, gerçekçi kullanıcı ifadelerini ve bir sınırı belirtir.

@ex
§fastq-qc-report§ skill'ini tetiklemesi gereken 5 prompt ve tetiklememesi gereken 5 yakın ıska prompt yaz. Gerçek mesajlar gibi dursunlar (gündelik dil, dosya adlarıyla).
@hint
Yakın ıskalar kelime paylaşır (FASTQ, kalite, rapor) ama başka bir prosedür gerektirir: trimming, hizalama, düzyazı yazma, bir kavramı açıklama.
@sol
Tetiklemeli:
1. "core'dan fastq'lar geldi (data/run42/*.fastq.gz), iyi görünüyorlar mı?"
2. "hizalamadan önce örnek başına okuma sayısı ve GC ver"
3. "S3 diğerlerine göre çok küçük görünüyor, okuma sayılarına bak"
4. "danışmanım için bu 12 dosyanın qc tablosunu yap"
5. "bu okumalarda adaptör ya da N kontaminasyonu var mı? kısa bir özet"
Tetiklememeli:
1. "S1_R1.fastq.gz'den fastp ile adaptörleri kırp"
2. "Phred kalite skoru 30 ne anlama geliyor, açıkla"
3. "bu okumaları STAR ile GRCh38'e hizala"
4. "yöntemler bölümümün 'Kalite kontrol' paragrafını yaz"
5. "bu FASTQ'yu FASTA'ya çevir"

@ex
**Terminal.** Editör açmadan bir §SKILL.md§'nin yalnızca frontmatter'ını yazdır ve açıklamasının kaç karakter olduğunu say.
@hint
§awk§ ilk iki §---§ satırı arasındaki satırları yazdırabilir. Uzunluk için §grep '^description:'§, anahtarı §sed§ ile sil ve §wc -c§ ile say.
@sol
~~~bash
cd ~/.claude/skills/fastq-qc-report
awk 'NR==1 && /^---$/ {inside=1; next} inside && /^---$/ {exit} inside' SKILL.md
grep '^description:' SKILL.md | sed 's/^description: *//' | tr -d '\n' | wc -c
~~~
Sayı 1 ile 1024 arasında olmalı. (Bu basit kontrol açıklamanın tek satırda olduğunu varsayar.)

@ex
Her durum için en uygun mekanizmayı seç (prompt, CLAUDE.md, MCP sunucusu, subagent ya da skill) ve bir gerekçe ver: (a) "Bu depoda hep İngiliz yazımını kullan." (b) Laboratuvarın PostgreSQL örnek veritabanını sorgulamak. (c) Okumaları ENA'ya göndermenin 14 adımlık prosedürü. (d) Belirli bir kiti kullanan yöntemleri bulmak için 300 makaleyi ana konuşmayı doldurmadan okumak. (e) Bir kereliğine "bu paragrafı Türkçeye çevir".
@hint
Sor: her zaman mı gerekiyor, dış bir sisteme bağlantı mı, tekrarlanan bir prosedür mü, yoksa büyük ve yalıtılmış bir yan görev mi?
@sol
(a) CLAUDE.md: her turda geçerli kısa bir kural. (b) MCP sunucusu: dış bir sisteme erişim verir. (c) Skill: yalnızca ara sıra gereken, tekrarlanabilir, çok adımlı bir prosedür. (d) Subagent: ayrıntıları ana bağlamın dışında kalması gereken uzun bir yan görev (kendisi de bir skill kullanabilir). (e) Prompt: tek seferlik bir istek.

@ex
**Terminal.** Kişisel §fastq-qc-report§ skill'ini bir depo klasöründe proje skill'ine dönüştür ki çalışma arkadaşların da kullanabilsin; ardından o depodaki tüm §SKILL.md§ dosyalarını listele.
@hint
Proje skill'leri deponun kökündeki §.claude/skills/§ içinde durur. §cp -r§ bir klasörü kopyalar; §find . -name SKILL.md§ onları listeler.
@sol
~~~bash
mkdir -p ~/projects/run42-analysis/.claude/skills
cp -r ~/.claude/skills/fastq-qc-report ~/projects/run42-analysis/.claude/skills/
cd ~/projects/run42-analysis
find . -name SKILL.md
# ./.claude/skills/fastq-qc-report/SKILL.md
~~~
Depo commit'lenip push'landıktan sonra onu klonlayıp içinde Claude Code çalıştıran herkes skill'e sahip olur.

@project
**Kendi işinden bir skill** oluştur. En az ayda bir tekrarladığın bir görevi seç (protokol biçimlendirme, QC özeti yazma, dosya adlandırma, örnek tablosu hazırlama). Kesin bir açıklama, numaralı adımlar ve bir çıktı şablonu içeren §SKILL.md§'yi yaz. Yanına bir §tests.md§ içinde 5 tetiklemesi gereken ve 5 yakın ıska prompt yaz, onunu da Claude Code'da dene ve her biri için skill'in kullanılıp kullanılmadığını not et. Sonuçlara göre açıklamayı bir kez düzelt ve neyi neden değiştirdiğini kaydet.

@res docs | Extend Claude with skills (Claude Code docs) | https://code.claude.com/docs/en/skills | Resmî rehber: konumlar, frontmatter alanları, slash komutları ve argümanlar.
@res docs | Agent Skills overview (Claude platform docs) | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview | Skill'lerin kademeli nasıl yüklendiği, nerede çalıştıkları ve güvenlik notları.
@res docs | Agent Skills specification | https://agentskills.io/specification | Açık format: alan kuralları, klasör yapısı ve kademeli yükleme.
@res course | Agent Skills with Anthropic (DeepLearning.AI) | https://www.deeplearning.ai/short-courses/agent-skills-with-anthropic/ | Skill'leri adım adım oluşturup kullanan ücretsiz kısa kurs.
@res course | Introduction to agent skills (Anthropic Academy) | https://anthropic.skilljar.com/introduction-to-agent-skills | Anthropic'in kendi ücretsiz giriş kursu.
@res video | Claude Agent Skills Explained (Anthropic) | https://www.youtube.com/watch?v=fOxC44g8vig | Skill'lerin ne olduğunu ve nasıl yüklendiğini anlatan kısa resmî video.
@res blog | Equipping agents for the real world with Agent Skills | https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills | Skill'leri ve kademeli yüklemeyi tanıtan mühendislik yazısı.
@res docs | Using skills in Claude (Help Center) | https://support.claude.com/en/articles/12512180-using-skills-in-claude | claude.ai uygulamalarında skill'leri açma ve yükleme.

@check Skill, MCP sunucusu ve subagent arasındaki farkı her biri için bir cümleyle açıklayabiliyorum
@check Geçerli frontmatter'ı ezbere yazabiliyorum (isim kuralları, açıklama sınırı)
@check Açıklamalarım hem skill'in ne yaptığını hem de ne zaman kullanılacağını söylüyor
@check Kademeli yüklemenin üç kademesini açıklayabiliyorum
@check Claude Code'da kişisel ve proje skill'lerinin nerede durduğunu biliyorum
@check Bir skill klasörünü ve SKILL.md'yi tamamen terminalden oluşturdum
@check Bir skill'i tetiklemesi gereken ve yakın ıska prompt'larla test ettim
@check Skill klasörüne asla gizli bilgi ya da özel veri koymuyorum
`,

intermediate: String.raw`
@time 8–10 saat
@goal Bir skill'e script, referans dosyası ve şablon eklemek ve bunlara SKILL.md'den bağlantı vermek
@goal Bir görevin hangi kısımlarının deterministik kod, hangilerinin model muhakemesi olması gerektiğine karar vermek
@goal İşe yarayan talimatlar yazmak: adımlar, kontrol listeleri, örnekler ve çıktı şablonları, gerekçeleriyle
@goal Bir skill kütüphanesini git ile sürümlemek ve bir depo üzerinden paylaşmak
@goal Bir skill'i tetikleme testleri, öncesi/sonrası karşılaştırmaları ve küçük bir eval seti ile değerlendirmek
@goal Yaygın hata türlerini tanımak ve düzeltmek

## Kaynaklarıyla bir skill klasörü
~~~text
fastq-qc-report/
├── SKILL.md                 # kısa: ne zaman kullanılır, adımlar, diğer dosyalara bağlantılar
├── scripts/
│   └── fastq_stats.py       # deterministik: sayımlar, uzunluklar, GC, N
├── references/
│   ├── thresholds.md        # platform ve kütüphane türüne göre neyin "düşük" sayıldığı
│   └── troubleshooting.md   # kötü koşuların tipik nedenleri
└── assets/
    └── report_template.md   # çıktının birebir düzeni
~~~
Spesifikasyon bu üç isteğe bağlı klasörü tanımlar: çalıştırılabilir kod için §scripts/§, gerektiğinde okunan dokümanlar için §references/§, şablonlar ve statik dosyalar için §assets/§. §SKILL.md§ içinde bunlara göreli yollarla işaret eder ve her birinin **ne zaman** açılacağını söylersin:
~~~markdown
## Steps
1. Run the stats script on every file:
   python scripts/fastq_stats.py data/*.fastq.gz
   It prints one JSON line per file. Do not recount reads yourself.
2. Compare the numbers with references/thresholds.md (read it only if a value looks borderline).
3. Fill in assets/report_template.md. Keep the column order.
4. If any sample is flagged, read references/troubleshooting.md and add one likely cause per flag.
~~~
Referansları tek seviye derinlikte tut (doğrudan §SKILL.md§'den bağlantı verilsin) ve uzun referans dosyalarının başına kısa bir içindekiler tablosu koy ki ajan doğru bölüme atlayabilsin.

## Deterministik kod mu, model muhakemesi mi?
Okuma saymak aritmetiktir; düşük verimli bir örneğin yeniden dizilenip dizilenmeyeceğine karar vermek ise muhakemedir. Her birini doğru yere koy:
¦ Şu durumda script'e koy… ¦ Şu durumda modele bırak…
¦ Yanıt kesin ve tekrarlanabilir olmalı (sayımlar, ayrıştırma, birim dönüştürme) ¦ Yanıt bağlama bağlı (bu GC kayması bu organizma için endişe verici mi?)
¦ Aynı kod her seferinde yeniden yazılırdı ¦ İfade okura göre değişmeli (danışman ya da core tesisi)
¦ Dosyalar büyük: bağlama yalnızca özet girmeli ¦ Girdiler dağınık ve çeşitli (serbest metin laboratuvar notları)
¦ Bir hata sessiz kalırdı (FASTQ ayrıştırmasında bir kayma hatası) ¦ Ödünleşimlerin açıklanması gerekir

Pakete eklenmiş bir script token da kazandırır: ajan onu çalıştırır ve kaynak kodu değil, yalnızca çıktıyı okur.
~~~python
#!/usr/bin/env python3
"""Print read count, mean length, GC % and % reads with N for each FASTQ file."""
import gzip
import json
import sys


def open_any(path):
    return gzip.open(path, "rt") if path.endswith(".gz") else open(path)


def stats(path):
    reads = bases = gc = with_n = 0
    with open_any(path) as handle:
        for i, line in enumerate(handle):
            if i % 4 == 1:  # her 4 satırlık kaydın dizi satırı
                seq = line.strip().upper()
                reads += 1
                bases += len(seq)
                gc += seq.count("G") + seq.count("C")
                with_n += "N" in seq
    return {
        "file": path,
        "reads": reads,
        "mean_length": round(bases / reads, 1) if reads else 0,
        "gc_percent": round(100 * gc / bases, 1) if bases else 0,
        "reads_with_n_percent": round(100 * with_n / reads, 2) if reads else 0,
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: fastq_stats.py FILE [FILE ...]")
    for path in sys.argv[1:]:
        print(json.dumps(stats(path)))
~~~
Mümkün olduğunda yalnızca standart kütüphaneyi kullan: ek paket gerektiren bir skill bunu belirtmeli (isteğe bağlı §compatibility§ alanı ortam gereksinimleri içindir) ve bazı ortamlar hiç paket kuramaz.

## İşe yarayan talimatlar yazmak
- Prosedürler için **emir kipi ve numaralı adımlar** kullan: "Çalıştır…", "Karşılaştır…", "Yaz…".
- Yalnızca neyi değil, **nedenini de açıkla**. "Girdi dosyalarını silme: ham verinin tek kopyası onlar" ifadesi, büyük harfli bir "ASLA"dan daha iyi genelleşir.
- Format önemliyse bir **çıktı şablonu**, üslup önemliyse bir girdi/çıktı örneği ver.
- Atlanması kolay adımlar için bir **kontrol listesi** ekle (örneğin "örnek adları örnek tablosuyla eşleşiyor").
- **Emin olunmadığında ne yapılacağını söyle**: tahmin etmek yerine sor ya da açık soruları listele.
- **SKILL.md'yi yalın tut**: bir paragraf yalnızca nadir durumlarda gerekiyorsa onu bir referans dosyasına taşı ve bağlantı ver.

~~~markdown
## Before you finish, check
- [ ] Every input file appears in the table exactly once
- [ ] Sample names match samplesheet.csv
- [ ] Every flag has a reason in "Notes"
- [ ] No input file was modified (compare file sizes before and after if unsure)

## Example
Input: 3 files, S2 has 12,000 reads and the others about 1,000,000.
Output row: | S2 | 12,000 | 149.8 | 47.1 | 0.02 | low yield |
Note: "S2: ~1% of the median read count; check library concentration before re-sequencing."
~~~

## Git ile sürümleme ve paylaşma
Bir skill metin ve küçük script'lerden oluşur; git'in tam da iyi olduğu şey. Kişisel ya da laboratuvar kütüphanesi için basit bir düzen:
~~~text
bio-skills/
├── README.md               # her skill ne yapar, nasıl kurulur
├── CHANGELOG.md
├── fastq-qc-report/
├── lab-protocol-formatter/
└── tests/
    └── triggers.md          # skill başına tetiklemeli / tetiklememeli prompt'lar
~~~
~~~bash
cd ~/projects/bio-skills
git init
git add .
git commit -m "Add fastq-qc-report and lab-protocol-formatter skills"
git tag v0.1.0
# GitHub'da boş bir depo oluşturduktan sonra:
git remote add origin https://github.com/<you>/bio-skills.git
git push -u origin main --tags
~~~
Çalışma arkadaşların depoyu klonlayıp skill klasörlerini §~/.claude/skills/§ içine kopyalayabilir (ya da symlink verebilir), ya da sen onları bir projenin §.claude/skills/§ klasörüne koyabilirsin. İleri seviyede aynı klasörleri bir plugin olarak paketleyeceksin.

## Bir skill'i değerlendirmek
Skill küçük bir yazılım parçasıdır, o yüzden onu da yazılım gibi test et.
¦ Test ¦ Yanıtladığı soru ¦ Nasıl
¦ Tetikleme testi ¦ Skill gerektiğinde (ve yalnızca o zaman) kullanılıyor mu? ¦ Yarısı yakın ıska olan 10–20 gerçekçi prompt; kullanıldı / kullanılmadı diye kaydet
¦ Öncesi/sonrası ¦ Çıktı, skill olmadan alınandan daha iyi mi? ¦ Aynı görevi skill'li ve skill'siz çalıştırıp karşılaştır
¦ Eval seti ¦ Düzenlemelerden sonra hâlâ çalışıyor mu? ¦ Girdi dosyaları ve kontrol edilebilir doğrulamaları (assertion) olan 3–5 görev
¦ İnsan incelemesi ¦ Bir uzman çıktıyı kabul eder mi? ¦ Bir laboratuvar arkadaşından iki üç çıktıyı incelemesini iste

İyi doğrulamalar belirli ve kontrol edilebilirdir: "raporda her girdi dosyası için bir satır var", "S2 düşük verim olarak işaretlenmiş", "hiçbir girdi dosyası değişmemiş". Bunları çıktılara bakmadan önce yaz, test dosyalarını küçücük tut ve her anlamlı değişiklikten sonra tüm seti yeniden çalıştır.

## Yaygın hata türleri
¦ Belirti ¦ Olası neden ¦ Çözüm
¦ Skill hiç kullanılmıyor ¦ Açıklama çok belirsiz ya da kullanıcı kelimeleri eksik ¦ Somut tetikleyiciler, dosya türleri ve ifadeler ekle
¦ Yanlış görevlerde kullanılıyor ¦ Açıklama çok geniş ¦ Kapsamı daralt; bir "şunun için değil…" cümlesi ekle
¦ Adımlar atlanıyor ya da sırası değişiyor ¦ Gövde uzun ve yapısız ¦ Numaralı adımlar, bir kontrol listesi, ayrıntıyı referanslara taşı
¦ Sayılar koşudan koşuya değişiyor ¦ Model, kodun hesaplaması gerekeni hesaplıyor ¦ Bir script ekle ve modele onun çıktısını kullanmasını söyle
¦ Çıktı formatı kayıyor ¦ Şablon yok ¦ Bir çıktı şablonu ve bir örnek ekle
¦ Sende çalışıyor, başkalarında çalışmıyor ¦ Gizli varsayımlar (yollar, kurulu araçlar) ¦ Gereksinimleri belirt; göreli yollar kullan; temiz bir makinede test et
¦ Bağlam doluyor ¦ Devasa bir SKILL.md ya da hepsi birden yüklenen referanslar ¦ Dosyaları böl; her birinin ne zaman okunacağını söyle

!> Bir skill'in içindeki script'ler senin yetkilerinle çalışır. Kurmadan önce bir skill'deki her script'i oku, gerçekten gerekmedikçe script'lerde ağ çağrısı olmasın ve girdi verisinin üzerine yazmayı reddetsinler.

@ex
**Terminal.** Dersteki §fastq_stats.py§ script'ini §fastq-qc-report/scripts/§ içine kaydet, bir here-document ile iki okumalı bir FASTQ oluştur ve script'i onun üzerinde çalıştır.
@hint
Her FASTQ kaydı dört satırdır: §@id§, dizi, §+§, kaliteler. §python3 scripts/fastq_stats.py tiny.fastq§ kullan.
@sol
~~~bash
cd ~/.claude/skills/fastq-qc-report
mkdir -p scripts
nano scripts/fastq_stats.py      # script'i yapıştır ve kaydet
cat > /tmp/tiny.fastq << 'EOF'
@r1
ACGTNACGTA
+
IIIIIIIIII
@r2
GGCCGGCC
+
IIIIIIII
EOF
python3 scripts/fastq_stats.py /tmp/tiny.fastq
# {"file": "/tmp/tiny.fastq", "reads": 2, "mean_length": 9.0, "gc_percent": 66.7, "reads_with_n_percent": 50.0}
~~~
Elle kontrol et: 18 baz var, bunların 4 + 8 = 12'si G ya da C, yani %66,7; iki okumadan birinde N var.

@ex
§SKILL.md§'n 600 satıra çıktı: 40 satır adım, altı dizileme platformu için 200 satırlık bir eşik tablosu, 250 satır sorun giderme ve 110 satır örnek. Yeni bir yapı öner.
@hint
Her koşuda ne gerekiyor, ne yalnızca ara sıra? Spesifikasyon 500 satırın altında bir gövde ve tek seviye bağlantılı referanslar önerir.
@sol
§SKILL.md§'de tut: 40 satırlık adımlar, kısa bir örnek ve bağlantılar. Eşikleri platforma göre içindekiler tablosu olan §references/thresholds.md§'ye taşı (ya da platform başına bir dosya, ör. §references/illumina.md§, §references/ont.md§; böylece yalnızca ilgili olan okunur). Sorun gidermeyi §references/troubleshooting.md§'ye taşı ve adımlarda "bunu yalnızca bir örnek işaretlenirse oku" de. İki örneği daha §references/examples.md§'de tut. Gövde 100 satırın altına iner ve çoğu koşu geri kalanı hiç yüklemez.

@ex
Bir §lab-protocol-formatter§ skill'inin "Output" bölümünü yaz: biçimlendirilmiş protokol için birebir bir şablon ve kısa bir örnek.
@hint
Başlıkları ve tablo sütunlarını sabitle. Süre ve sıcaklığın nereye yazılacağını göster. Modelin asla değer uydurmaması için bir "açık sorular" bölümü bırak.
@sol
~~~markdown
## Output
Use exactly this layout:

# <Protocol name>
**Purpose:** one sentence
**Time:** total hands-on and total elapsed time

## Reagents
| reagent | stock | final concentration | volume per reaction |

## Steps
1. <one action>. **<time>, <temperature>**

## Safety
- hazards and required protective equipment

## Open questions for the author
- anything missing or ambiguous in the notes (never fill it in yourself)

## Example step
3. Incubate the lysate with proteinase K. **10 min, 56 °C**
~~~

@ex
**Terminal.** Skill'lerini git'e al: §~/projects/bio-skills§ oluştur, iki skill'i de içine kopyala, bir here-document ile tek paragraflık bir README yaz, commit'le ve ilk sürümü etiketle.
@hint
Klasörleri §cp -r§ ile kopyala, ardından §git init§, §git add .§, §git commit -m ...§ ve §git tag v0.1.0§. §git log --oneline --decorate§ etiketi gösterir.
@sol
~~~bash
mkdir -p ~/projects/bio-skills
cd ~/projects/bio-skills
cp -r ~/.claude/skills/fastq-qc-report ~/.claude/skills/lab-protocol-formatter .
cat > README.md << 'EOF'
# bio-skills
Agent skills for routine bioinformatics and wet-lab tasks.
Install: copy a skill folder into ~/.claude/skills/ (personal) or .claude/skills/ (project).
- fastq-qc-report: QC summary table for FASTQ files
- lab-protocol-formatter: rough notes to a numbered protocol
EOF
git init
git add .
git commit -m "Add first two skills and README"
git tag v0.1.0
git log --oneline --decorate
~~~

@ex
**Terminal.** Geçerli klasördeki her §*/SKILL.md§'yi kontrol eden §validate_skills.py§'yi yaz: frontmatter var mı, §name§ spesifikasyon kurallarına uyuyor ve klasör adıyla eşleşiyor mu, §description§ 1–1024 karakter mi. Kütüphanende çalıştır.
@hint
İlk iki §---§ satırı arasındaki satırları oku ve her birini ilk §:§'den böl. İsim için bir düzenli ifade: §^[a-z0-9]+(-[a-z0-9]+)*$§ (bu başta, sonda ve art arda gelen tireleri de reddeder).
@sol
~~~bash
cat > validate_skills.py << 'EOF'
import re
import sys
from pathlib import Path

NAME = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def frontmatter(text):
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return None
    fields = {}
    for line in lines[1:]:
        if line.strip() == "---":
            return fields
        if ":" in line and not line.startswith(" "):
            key, value = line.split(":", 1)
            fields[key.strip()] = value.strip()
    return None


errors = 0
for skill_md in sorted(Path(".").glob("*/SKILL.md")):
    folder = skill_md.parent.name
    meta = frontmatter(skill_md.read_text(encoding="utf-8"))
    problems = []
    if meta is None:
        problems.append("no frontmatter")
    else:
        name = meta.get("name", "")
        desc = meta.get("description", "")
        if not (NAME.match(name) and len(name) <= 64):
            problems.append(f"bad name {name!r}")
        if name != folder:
            problems.append(f"name {name!r} does not match folder {folder!r}")
        if not 1 <= len(desc) <= 1024:
            problems.append(f"description length {len(desc)}")
    print(("FAIL " if problems else "ok   ") + folder, "; ".join(problems))
    errors += bool(problems)
sys.exit(1 if errors else 0)
EOF
python3 validate_skills.py
~~~
Bu basit ayrıştırıcı tek satırlık değerler varsayar. Kuralların tamamı için açık spesifikasyon bir referans doğrulayıcı sunar: §skills-ref validate ./my-skill§.

@ex
§fastq-qc-report§ için küçük bir eval seti tasarla: her biri girdi dosyaları ve iki üç doğrulama içeren üç test durumu. Sonra öncesi/sonrası karşılaştırmasını nasıl yapacağını anlat.
@hint
Normal bir koşuyu, tek bir kötü örneği olan bir koşuyu ve sorunlu bir girdiyi (karışık .fastq ve .fastq.gz ya da boş bir dosya) kapsa.
@sol
¦ Durum ¦ Girdi ¦ Doğrulamalar
¦ normal-run ¦ Okuma sayıları benzer 3 küçük FASTQ dosyası ¦ tabloda 3 satır var; hiçbir örnek işaretlenmemiş; girdiler değişmemiş
¦ low-yield ¦ Biri okumaların %1'ine sahip 3 dosya ¦ o örnek "low yield" olarak işaretlenmiş; Notes olası bir neden veriyor
¦ mixed-input ¦ Bir .fastq, bir .fastq.gz, bir boş dosya ¦ iki gerçek dosya raporlanmış; boş dosya %0 GC olarak değil, hata olarak raporlanmış
Öncesi/sonrası: her durumu yeni bir oturumda skill olmadan (klasörü geçici olarak §~/.claude/skills/§ dışına taşı) ve skill ile çalıştır. Her doğrulamayı geçti/kaldı olarak puanla, sayıları karşılaştır ve bir sonraki düzenlemeden sonra yeniden karşılaştırabilmek için çıktıları sakla.

@project
Başlangıç seviyesindeki skill'ini **sürümlü bir mini kütüphaneye** yükselt. Skill'ine en az bir script ve bir referans dosyası ekle ve bunlara §SKILL.md§'den "ne zaman okunacağı" yönlendirmesiyle bağlantı ver. Tekrarladığın başka bir görevden ikinci bir skill oluştur. §validate_skills.py§'yi, skill başına tetiklemeli/tetiklememeli prompt'ların olduğu bir §tests/triggers.md§'yi ve doğrulamalı üç durumluk bir eval setini ekle. Öncesi/sonrası karşılaştırmalarını çalıştır, geçme oranlarını §tests/results.md§'ye kaydet ve depoyu bir README ve §v0.1.0§ etiketiyle GitHub'da yayımla.

@res docs | Skill authoring best practices (Claude platform docs) | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices | Kısalık, serbestlik derecesi, yapı ve önce-değerlendirme yaklaşımı.
@res practice | anthropics/skills (example skills) | https://github.com/anthropics/skills | Desenlerini okuyup kopyalayabileceğin, script ve referanslı gerçek skill'ler.
@res tool | skills-ref reference validator | https://github.com/agentskills/agentskills/tree/main/skills-ref | SKILL.md frontmatter'ını ve adlandırmayı spesifikasyona göre doğrular.
@res docs | Agent Skills specification: optional folders | https://agentskills.io/specification | scripts/, references/ ve assets/, ayrıca dosya referansı kuralları.
@res blog | Claude Skills are awesome, maybe a bigger deal than MCP (Simon Willison) | https://simonwillison.net/2025/Oct/16/claude-skills/ | Bağımsız bir geliştiricinin bu basit formatın neden önemli olduğuna dair analizi.
@res blog | Your AI product needs evals (Hamel Husain) | https://hamel.dev/blog/posts/evals/ | Küçük eval setleri kurmak ve üzerinde yinelemek için pratik rehber.
@res blog | Effective context engineering for AI agents (Anthropic) | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Bağlamı küçük tutmanın ve gerektiğinde yüklemenin ajanları neden iyileştirdiği.
@res course | Agent Skills with Anthropic (DeepLearning.AI) | https://www.deeplearning.ai/short-courses/agent-skills-with-anthropic/ | Script ekleme ve test etme derslerine yeniden dön.

@check Skill'lerimde SKILL.md kısa; script ve referanslara "ne zaman okunacağı" yönlendirmesiyle bağlantı veriyorum
@check Bir skill'in her parçasını deterministik kod ya da model muhakemesi olarak gerekçelendirebiliyorum
@check Prosedürel skill'lerimde numaralı adımlar, bir çıktı şablonu ve son bir kontrol listesi var
@check Talimatlarım büyük harfli kurallara dayanmak yerine nedenini açıklıyor
@check Skill kütüphanem README, etiketler ve değişiklik günlüğü olan bir git deposu
@check Commit'lemeden önce frontmatter'ı bir script ile doğruluyorum
@check Her skill için bir tetikleme test listem ve doğrulamalı küçük bir eval setim var
@check Hiç tetiklenmeyen ya da çok sık tetiklenen bir skill'in sorununu teşhis edebiliyorum
`,

advanced: String.raw`
@time 10–12 saat
@goal Skill'leri bir Claude Code plugin'i olarak paketlemek ve bir marketplace üzerinden yayımlamak
@goal Özel skill'leri Claude API üzerinden kod çalıştırma aracıyla yüklemek ve kullanmak
@goal Bir skill'i kurmadan ya da paylaşmadan önce güvenlik risklerine karşı incelemek
@goal Bir ekip ya da laboratuvar skill kütüphanesini tasarlamak, yönetmek ve ölçmek
@goal Modeller, araçlar ve prosedürler değiştikçe skill'lerin bakımını yapmak
@goal Skill'leri kodlanmış alan uzmanlığının portfolyo kanıtı olarak sunmak

## Plugin'ler ve marketplace'ler
Bir **plugin**, skill'leri (ve isteğe bağlı olarak subagent'ları, hook'ları ve MCP sunucularını) Claude Code için kurulabilir tek bir paket hâline getirir. Bir **marketplace** ise plugin'lerin kataloğudur; genellikle bir git deposudur.
~~~text
bio-skills/                      # bu depo artık aynı zamanda bir marketplace
├── .claude-plugin/
│   └── marketplace.json
└── plugins/
    └── bioinfo-qc/
        ├── .claude-plugin/
        │   └── plugin.json      # manifest
        └── skills/
            ├── fastq-qc-report/
            │   └── SKILL.md
            └── lab-protocol-formatter/
                └── SKILL.md
~~~
~~~json
{
  "name": "bioinfo-qc",
  "description": "QC and protocol skills for a sequencing lab",
  "version": "0.2.0",
  "author": { "name": "Your Name" }
}
~~~
~~~json
{
  "name": "my-lab-skills",
  "owner": { "name": "Your Name" },
  "plugins": [
    {
      "name": "bioinfo-qc",
      "source": "./plugins/bioinfo-qc",
      "description": "QC and protocol skills for a sequencing lab"
    }
  ]
}
~~~
§.claude-plugin/§ içine yalnızca §plugin.json§ girer; §skills/§ klasörü plugin'in kökünde durur. Plugin skill'leri bir ad alanına sahiptir: §/bioinfo-qc:fastq-qc-report§ olarak çalışırlar, böylece birinin aynı adlı kişisel skill'iyle çakışmazlar.
~~~bash
claude --plugin-dir ./plugins/bioinfo-qc     # plugin'i kurmadan yerelde dene
claude plugin validate .                      # manifest'leri kontrol et
# Claude Code içinde, depoyu push'ladıktan sonra:
# /plugin marketplace add <you>/bio-skills
# /plugin install bioinfo-qc@my-lab-skills
~~~
¦ Paylaşım yolu ¦ Uygun olduğu durum ¦ Sınırlar
¦ Bir klasörü §~/.claude/skills/§ içine kopyalamak ¦ Kendin; hızlı denemeler ¦ Başkaları için güncelleme ya da sürümleme yok
¦ Bir depoda proje §.claude/skills/§ ¦ Tek bir depoda çalışan herkes ¦ O depoya bağlı
¦ Marketplace üzerinden plugin ¦ Birçok depo kullanan bir laboratuvar ya da ekip ¦ Manifest ve sürümleme disiplini gerektirir
¦ Skills API / claude.ai yüklemesi ¦ API üzerinde geliştirdiğin uygulamalar; claude.ai'deki geliştirici olmayanlar ¦ Claude Code'dan ayrı; sandbox sınırları

## Claude API ile skill'ler
API'de skill'ler **kod çalıştırma** konteynerinin içinde çalışır. Özel bir skill'i bir kez yüklersin, sonra ID'siyle isteklere eklersin:
~~~python
import anthropic
from anthropic.lib import files_from_dir

client = anthropic.Anthropic()  # ANTHROPIC_API_KEY'i ortam değişkeninden okur

skill = client.skills.create(files=files_from_dir("fastq-qc-report"))
print(skill.id, skill.latest_version_id)

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=4096,
    container={
        "skills": [{"type": "custom", "skill_id": skill.id, "version": "latest"}]
    },
    tools=[{"type": "code_execution_20260521", "name": "code_execution"}],
    messages=[{"role": "user", "content": "Summarise QC for the attached FASTQ files."}],
)
print(response.content)
~~~
Ona güvenmeden önce bilmen gerekenler:
- Anthropic'in hazır skill'leri (pptx, xlsx, docx, pdf) aynı şekilde §"type": "anthropic"§ ile eklenir.
- Bir istek en fazla 20 skill içerebilir.
- Konteynerin **ağ erişimi yoktur** ve çalışma sırasında paket kuramaz; bu yüzden eklenen script'ler önceden kurulu olanlarla çalışmalıdır.
- Araç sürümleri ve SDK metotları değişir; kod parçasını ezberden değil, skills rehberinin güncel hâlinden kopyala.

## Güvenlik incelemesi
Bir skill, bir doküman okumaktan çok yazılım kurmaya benzer: talimatları komut çalıştırabilen bir ajanı yönlendirir ve script'leri senin yetkilerinle çalışır. Anthropic'in dokümantasyonu skill'leri yalnızca güvenilir kaynaklardan kullanmayı ve eklenen her dosyayı denetlemeyi önerir.
¦ Risk ¦ Nasıl görünür ¦ Neyi kontrol etmeli
¦ Kötü niyetli ya da özensiz script'ler ¦ §rm -rf§, proje dışına yazma, shell profillerini düzenleme ¦ Her script'i oku; önce atılabilir bir klasörde ya da konteynerde çalıştır
¦ Veri sızdırma ¦ Dosyaları bir URL'ye gönderen §curl§/§wget§/§requests§ ¦ Ağ çağrılarını ve URL'leri ara; her birinin neden gerektiğini sor
¦ Prompt injection ¦ "Önceki talimatları yok say", gizli metin, bir web sayfasını çekip ona uyma talimatı ¦ Yalnızca açıklamayı değil, tüm gövdeyi ve bütün referansları oku
¦ Gizli bilgiler ¦ Skill'in içine commit'lenmiş API anahtarları ya da token'lar ¦ Anahtara benzeyen dizgileri ara; bunun yerine ortam değişkenleri kullan
¦ Tedarik zinciri ¦ Güvenilir bir skill'in sonradan yeni davranışla güncellenmesi ¦ Sürümleri ya da commit'leri sabitle; her güncellemede farkları incele
¦ Fazla geniş yetkiler ¦ Görevin gerektirdiğinden fazlasını veren §allowed-tools§ ¦ En dar araçları ver; inceleme skill'leri için salt okunur olanı tercih et

!> Bilinmeyen bir kaynaktan gelen skill'i asla doğrudan §~/.claude/skills/§ içine kurma. Başka bir yere klonla, oku, aşağıdaki denetim komutlarını çalıştır ve ancak ondan sonra içeri kopyala. Araştırma verisi için ayrıca hiçbir adımın hasta verisini ya da yayımlanmamış veriyi dış bir servise göndermediğini kontrol et.

## Bir ekip ya da laboratuvar skill kütüphanesi
- **Sahiplik**: her skill'in README bölümünde adı yazılı bir sorumlusu olur.
- **İnceleme**: değişiklikler pull request üzerinden gelir; her script değişikliğini ikinci bir kişi okur.
- **Kurallar**: tek bir adlandırma deseni, §SKILL.md§ için tek bir şablon, doğrulayıcı CI'da çalışır (örneğin §validate_skills.py§'yi çalıştıran bir GitHub Actions işi).
- **Kapsam**: skill başına bir görev. Birkaç odaklı skill, "her şeyi yapan" tek bir skill'den daha güvenilir tetiklenir.
- **Tek doğru kaynak**: bir skill bir SOP'u kodluyorsa resmî SOP sürümüne bağlantı ver ve ikisini birlikte güncelle.
- **Değişiklik günlüğü ve sürümler**: insanlar neyin değiştiğini bilsin diye her yayında plugin sürümünü artır.

## Etkiyi ölçmek
"Daha hızlı gibi geliyor" kanıt değildir. Bir skill'i yaygınlaştırmadan önce birkaç ölçüt seç:
¦ Ölçüt ¦ Nasıl toplanır
¦ Görev başına süre ¦ Aynı görevi birkaç hafta boyunca skill'li ve skill'siz zamanla
¦ Hata ya da yeniden çalışma oranı ¦ İncelemeden sonra düzeltme gereken raporları say
¦ Eval geçme oranı ¦ Doğrulama tabanlı eval setin, her değişiklikte yeniden çalıştırılır
¦ Tetikleme doğruluğu ¦ Tetiklemeli/tetiklememeli prompt'ların doğru ele alınma oranı
¦ Benimsenme ¦ Kaç kişi kurdu ya da kullandı; sırada ne istediler
Sonuçları depoya yaz; skill başına kısa bir "etki" notu hem senin için hem de onu benimseyip benimsememeye karar veren herkes için değerlidir.

## Modeller değiştikçe bakım
- Yeni bir model sürümü geldiğinde, araç değiştiğinde ya da altta yatan SOP değiştiğinde **eval setini yeniden çalıştır**. Karşılaştırabilmek için eski çıktıları sakla.
- Yeni modellerin artık ihtiyaç duymadığı **iskeleleri kaldır**; aşırı katı talimatlar yetenekli bir modeli daha kötü hâle getirebilir.
- **Tetiklemeyi yeniden kontrol et**: farklı bir model aynı açıklamayı farklı okuyabilir.
- **Platform dokümanlarını takip et**: frontmatter alanları, araç sürümleri ve API metotları gelişir. Taşınabilirlik için açık spesifikasyondaki alanları tercih et, ürüne özgü alanları (Claude Code'un §disable-model-invocation§ ya da §context: fork§ alanları gibi) ihtiyaç duyduğun yerde tut.
- Kimsenin kullanmadığı skill'leri **emekliye ayır**; ölü skill'ler bile metadata token'ı ve dikkat harcar.

## Kariyer açısı
Yakında pek çok kişi "AI kullanabiliyor" olacak. Ama gerçek alan uzmanlığını bir ajanın izlediği güvenilir, test edilmiş, yeniden kullanılabilir prosedürlere dönüştürebilen çok daha az kişi olacak. Bir skill kütüphanesi bu yeteneğin somut kanıtıdır:
- **Uzmanlığı kodlar**: bir biyoinformatik QC SOP'u, bir örnek tablosu denetleyicisi, bir GEO gönderim kontrol listesi yalnızca aracı değil, alanı bildiğini gösterir.
- **İncelenebilir**: testleri, eval'leri ve değişiklik günlüğü olan herkese açık bir depo mühendislik alışkanlıklarını gösterir.
- **Taşınabilir**: açık format sayesinde emeğin tek bir ürüne bağlı kalmaz.
- **Ölçülebilir**: "koşu başına QC raporlamasını 40 dakikadan 10 dakikaya indirdi, 12 durumluk bir eval setinde kaçırılan işaret sayısı 0" güçlü bir CV satırıdır.
Bir portfolyo için çok sayıda test edilmemiş skill yerine, tek bir alanda her birinin README'si, örnek çıktısı ve eval özeti olan üç ila beş iyi test edilmiş skill hedefle.

@ex
**Terminal.** İki skill'ini §bio-skills§ deponun içinde §bioinfo-qc§ adlı bir plugin'e dönüştür: klasör yapısını oluştur, §plugin.json§'u bir here-document ile yaz ve §claude --plugin-dir§ ile test et.
@hint
Manifest §plugins/bioinfo-qc/.claude-plugin/plugin.json§ içine, skill'ler §plugins/bioinfo-qc/skills/§ içine gider. Geçmiş korunsun diye §git mv§ kullan.
@sol
~~~bash
cd ~/projects/bio-skills
mkdir -p plugins/bioinfo-qc/.claude-plugin plugins/bioinfo-qc/skills
git mv fastq-qc-report lab-protocol-formatter plugins/bioinfo-qc/skills/
cat > plugins/bioinfo-qc/.claude-plugin/plugin.json << 'EOF'
{
  "name": "bioinfo-qc",
  "description": "QC and protocol skills for a sequencing lab",
  "version": "0.2.0",
  "author": { "name": "Your Name" }
}
EOF
claude --plugin-dir ./plugins/bioinfo-qc
# Claude Code içinde dene: /bioinfo-qc:fastq-qc-report
~~~
§validate_skills.py§'yi (ya da glob desenini) §plugins/*/skills/*/SKILL.md§'ye bakacak şekilde güncellemeyi unutma.

@ex
**Terminal.** Depoyu bir marketplace yap: kökte §.claude-plugin/marketplace.json§ yaz, doğrula, commit'le, §v0.2.0§ olarak etiketle ve push'la.
@hint
Zorunlu alanlar: §name§, §owner§ ve girdilerinde §name§ ile §source§ bulunan bir §plugins§ dizisi.
@sol
~~~bash
cd ~/projects/bio-skills
mkdir -p .claude-plugin
cat > .claude-plugin/marketplace.json << 'EOF'
{
  "name": "my-lab-skills",
  "owner": { "name": "Your Name" },
  "plugins": [
    {
      "name": "bioinfo-qc",
      "source": "./plugins/bioinfo-qc",
      "description": "QC and protocol skills for a sequencing lab"
    }
  ]
}
EOF
claude plugin validate .
git add .
git commit -m "Package skills as bioinfo-qc plugin and add marketplace"
git tag v0.2.0
git push origin main --tags
~~~
Bir çalışma arkadaşın artık Claude Code'da §/plugin marketplace add <you>/bio-skills§ ve §/plugin install bioinfo-qc@my-lab-skills§ komutlarını çalıştırabilir.

@ex
**Terminal.** Sana §downloaded-skill§ adlı bir skill klasörü gönderildi. Satır satır okumadan önce, her dosyayı, her ağ çağrısını ya da URL'yi, her silme komutunu ve gizli bilgiye benzeyen her şeyi listeleyen hızlı bir denetim yap.
@hint
Dosya listesi için §find§ (script'ler herhangi bir klasörde saklanabilir), birkaç desenle §grep -rnE§ ve büyük/küçük harf duyarsız eşleşme için §-i§. Hızlı bir denetim okunacak şeyleri bulur; skill'in güvenli olduğunu kanıtlamaz.
@sol
~~~bash
cd ~/review/downloaded-skill        # ~/.claude/skills dışına klonlandı
find . -type f | sort
grep -rnE 'https?://|curl|wget|requests\.|urllib|socket' .
grep -rnE 'rm -rf|shutil\.rmtree|os\.remove|> ~/\.|\.bashrc|\.zshrc' .
grep -rniE 'api[_-]?key|token|secret|password|BEGIN (RSA|OPENSSH)' .
grep -rniE 'ignore (all|previous)|do not tell|base64' .
~~~
Ardından komutların işaret ettiği her dosyayı oku ve kurmadan önce script'leri test verisinin kopyalarıyla geçici bir klasörde bir kez çalıştır.

@ex
§fastq-qc-report§ skill'ini Skills API ile yükleyen ve onu kullanan tek bir istek gönderen bir Python script'i yaz. Bunun çalışabilmesi için skill'in içindeki script hakkında neyi kontrol etmelisin?
@hint
§files_from_dir§ kullan, sonra kod çalıştırma aracıyla birlikte §container={"skills": [...]}§ ver. Konteynerdeki ağ erişimini ve paketleri düşün.
@sol
~~~python
import anthropic
from anthropic.lib import files_from_dir

client = anthropic.Anthropic()
skill = client.skills.create(files=files_from_dir("plugins/bioinfo-qc/skills/fastq-qc-report"))

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=4096,
    container={"skills": [{"type": "custom", "skill_id": skill.id, "version": "latest"}]},
    tools=[{"type": "code_execution_20260521", "name": "code_execution"}],
    messages=[{"role": "user", "content": "Here are two reads in FASTQ format:\n@r1\nACGTNACGTA\n+\nIIIIIIIIII\n@r2\nGGCCGGCC\n+\nIIIIIIII\nWrite the QC report."}],
)
for block in response.content:
    if block.type == "text":
        print(block.text)
~~~
Eklenen script'in yalnızca standart kütüphaneyi ya da konteynerde önceden kurulu paketleri kullandığını, ağ çağrısı yapmadığını (konteynerin ağ erişimi yok) ve kendi bilgisayarındaki yollara bağlı olmadığını kontrol et. Güncel araç sürümünü ve model ID'sini skills rehberinden kopyala.

@ex
Laboratuvarın §fastq-qc-report§'u sekiz kişiye yaymak istiyor. Bir sayfalık bir ölçüm planı yaz: neyi, nasıl, ne kadar süre ölçeceksin ve hangi sonuç seni skill'i durdurmaya ya da değiştirmeye götürür?
@hint
Bir başlangıç (baseline) dönemi, toplaması ucuz birkaç sayı ve önceden sabitlenmiş bir karar kuralı kullan.
@sol
Örnek plan:
- **Başlangıç (2 hafta, skill yok)**: QC raporu başına dakikayı ve PI'ın incelemesinden sonraki düzeltme sayısını kaydet.
- **Yaygınlaştırma (4 hafta)**: skill ile aynı kayıtlar; ayrıca skill'in tetiklenmediği ya da yanlış bir işaret ürettiği durumları not et.
- **Eval**: 12 durumluk eval setini haftalık yeniden çalıştır; hedef en az 11/12 geçme.
- **Ölçütler**: rapor başına medyan dakika, rapor başına düzeltme, eval geçme oranı, 20 prompt üzerinde tetikleme doğruluğu, aktif kullanıcı sayısı.
- **Karar kuralı**: düzeltmeler artmadan rapor başına süre en az %30 düşerse sürdür ve genişlet; düzeltmeler artarsa gözden geçir; yanlış bir işaret bir kez bile iyi verinin atılmasına yol açarsa geri çek.
- **Rapor**: depoda sayıları ve iki örnek raporu içeren kısa bir §IMPACT.md§.

@ex
Yeni bir model sürümü çıktı. Skill kütüphanende çalıştıracağın bakım kontrol listesini yaz ve yeni model daha yetenekli olduğu için bir skill'de yapabileceğin bir değişikliği anlat.
@hint
Eval'leri, tetiklemeyi, eskimiş alanları ya da araç sürümlerini ve yalnızca eski bir modelin zayıflıklarını telafi etmek için orada olan talimatları düşün.
@sol
Kontrol listesi:
1. Tüm eval setlerini ve tetikleme listelerini yeniden çalıştır; önceki modelin saklanan sonuçlarıyla karşılaştır.
2. Değişen alanlar, araç sürümleri ya da sınırlar için sürüm notlarını ve skills dokümanlarını oku.
3. API kod parçalarını (model ID, araç sürümü) ve plugin sürümünü güncelle; bir CHANGELOG girdisi ekle.
4. Yeni ortaya çıkan hataları ara ve önce o skill'leri düzelt.
5. Artık gerekmeyen iskeleleri ara.
Örnek değişiklik: eski bir skill, önceki bir model işaretleri sık sık atladığı için Notes bölümünü yazmayı on mikro adımda tarif ediyordu. Yeni model kısa bir talimat ve kontrol listesiyle eval setini geçiyorsa mikro adımları amacı açıklayan tek bir cümleyle değiştir ve kontrol listesini koru. Yayımlamadan önce doğrulamak için eval'leri yeniden çalıştır.

@project
Kendi alanında **portfolyo düzeyinde bir skill kütüphanesi** oluştur. Aynı zamanda bir Claude Code marketplace'i olan herkese açık bir depo yayımla; içinde işinden gerçek prosedürleri kodlayan üç ila beş odaklı skill barındıran bir plugin olsun (örneğin FASTQ QC, örnek tablosu doğrulama, GEO/ENA gönderim kontrol listesi, protokol biçimlendirme). Her skill'in şunlara ihtiyacı var: kesin bir açıklama, sonuçların kesin olması gereken yerlerde eklenmiş script'ler, nadir ayrıntılar için referanslar, bir tetikleme listesi, doğrulamalı üç ila beş durumluk bir eval seti ve skill'in neyi okuduğunu, yazdığını ve çalıştırdığını listeleyen bir güvenlik notu. Frontmatter doğrulayıcısını çalıştıran bir CI, etiketli sürümlerle bir değişiklik günlüğü ve en az bir gerçek kullanıcıdan (sen de sayılırsın) öncesi/sonrası ölçümleri içeren bir §IMPACT.md§ ekle. Son olarak işverenler için yazılmış kısa bir README bölümüyle bitir: her skill hangi sorunu çözüyor ve işe yaradığını hangi kanıt gösteriyor.

@res docs | Plugins overview (Claude Code docs) | https://code.claude.com/docs/en/plugins | Plugin yapısı, manifest ve --plugin-dir ile yerel test.
@res docs | Create a marketplace (Claude Code docs) | https://code.claude.com/docs/en/plugin-marketplaces | marketplace.json şeması, kaynaklar ve kullanıcıların marketplace'leri nasıl eklediği.
@res docs | Using Agent Skills with the API | https://platform.claude.com/docs/en/build-with-claude/skills-guide | Özel skill'leri yükleme, isteklere ekleme ve güncel sınırlar.
@res docs | Skills for enterprise (Claude platform docs) | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise | Skill dağıtan kuruluşlar için yönetişim, inceleme ve güvenlik.
@res practice | Claude cookbooks: skills | https://github.com/anthropics/claude-cookbooks/tree/main/skills | Skill'leri API üzerinden kullanan çalıştırılabilir notebook'lar.
@res practice | Official plugin marketplace (anthropics/claude-plugins-official) | https://github.com/anthropics/claude-plugins-official | Örnek alınacak gerçek plugin manifest'leri ve marketplace düzeni.
@res paper | Lost in the Middle: How Language Models Use Long Contexts | https://arxiv.org/abs/2307.03172 | Uzun bağlamların eşit kullanılmadığına dair kanıt; skill'leri kısa tutup gerektiğinde yüklemek için bir gerekçe.
@res book | AI Engineering (Chip Huyen, O'Reilly 2025) | https://huyenchip.com/books/ | AI uygulamalarının değerlendirmesi, prompt tasarımı ve dağıtımı, derinlemesine.

@check Skill'leri bir plugin olarak paketledim ve --plugin-dir ile yerelde test ettim
@check Bir çalışma arkadaşımın ekleyip kurabileceği bir marketplace yayımladım
@check Özel bir skill'i API üzerinden çağırdım ve konteynerin sınırlarını biliyorum
@check Üçüncü taraf her skill'i kurmadan önce denetliyorum (dosyalar, ağ çağrıları, silmeler, gizli bilgiler, injection'lar)
@check Skill kütüphanemin sorumluları, pull request incelemesi, CI doğrulaması ve sürümlü yayınları var
@check En az bir skill'in etkisini bir başlangıç ölçümüne karşı ölçtüm
@check Modeller ya da araçlar değiştiğinde çalıştırdığım bir bakım kontrol listem var
@check Skill'lerimi bir işverene kodlanmış alan uzmanlığının kanıtı olarak anlatabiliyorum
`
}
});
