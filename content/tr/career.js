S2S.tr({
id: "portfolio",
title: "Portfolyo ve GitHub profili",
blurb: "Öğrendiklerini herkese açık, okunabilir kanıtlara dönüştür: temiz repolar, kim olduğunu anlatan bir profil ve insanların çalıştırabileceği birkaç proje.",
tiers: {

beginner: String.raw`
@time 3–4 sa
@goal Kim olduğunu ve ne geliştirdiğini anlatan bir GitHub profil README'si kur
@goal Bir yabancının kodunu beş dakikada çalıştırabileceği bir proje README'si yaz
@goal Bir lisans seç; gizli bilgileri ve özel veriyi herkese açık repolardan uzak tut
@goal En iyi repolarını sabitle (pin)

## İşe alımcılar aslında neye bakıyor
Çoğu değerlendirici bir profile bir iki dakika ayırır. Profil sayfasını açar, sabitlenmiş repoların adlarını ve açıklamalarını okur, birine tıklar ve README'sinin üst kısmını okur. README onları ikna etmedikçe nadiren kod okurlar. Bu yüzden emek sırası: **profil metni → sabitlenmiş repolar → README → kod kalitesi**.

## Profil README'si
Adı tam olarak kullanıcı adın olan herkese açık bir repo oluştur; onun §README.md§ dosyası profilinde görünür.
~~~markdown
# Hi, I'm Ayşe

Bioinformatician moving towards data engineering. I build reproducible
pipelines (Nextflow, Docker, SLURM) and clean, tested Python for data work.

**Currently:** learning dbt and Airflow; building an RNA-seq QC pipeline.

**Selected projects**
- [mini-qc-nf](link) – Nextflow QC pipeline with nf-test tests and CI
- [variant-report](link) – Python package that summarises VCFs into tidy tables

**Contact:** LinkedIn · email
~~~
Kısa tut. Rozetler, animasyonlu grafikler ve uzun teknoloji logosu duvarları gürültü ekler.

## İşe yarayan bir README
¦ Bölüm ¦ Yanıtladığı soru
¦ başlık + tek cümlelik açıklama ¦ bu nedir?
¦ örnek çıktı (tablo, grafik, ekran görüntüsü) ¦ neden umursayayım?
¦ hızlı başlangıç (kopyala-yapıştır komutlar) ¦ nasıl çalıştırırım?
¦ girdiler ve çıktılar ¦ neye ihtiyaç duyar, ne üretir?
¦ nasıl çalışır (kısa) ¦ adımlar / tasarım nedir?
¦ testler / CI rozeti ¦ güvenebilir miyim?
¦ lisans ¦ kullanabilir miyim?

!> Asla hasta verisi, yayımlanmamış lab verisi, kimlik bilgileri ya da §.env§ dosyaları push'lama. Herkese açık veri setleri (SRA, nf-core test verisi, Kaggle, kamu açık verileri) ve bir §.gitignore§ kullan. Bir gizli bilgi push'landıysa hemen iptal et; commit'i silmek yetmez.

## Lisans ve düzen
- GitHub'ın "Add file → Create new file → LICENSE" şablonuyla bir lisans ekle (kod için MIT ya da Apache-2.0 yaygındır).
- Tek satırlık bir repo açıklaması yaz ve topic'ler ekle (§nextflow§, §bioinformatics§, §data-engineering§).
- Yarım kalmış denemeleri arşivle ya da özel yap; beş güçlü repo kırk zayıf repodan iyidir.

@ex
Bir klasördeki her FASTQ dosyası için okuma sayan bir betiğin README'sinin ilk beş satırını yaz.
@hint
Başlık, tek cümle, örnek çıktı, tek komut.
@sol
~~~markdown
# fastq-counts
Counts reads and mean read length for every FASTQ file in a folder and writes a TSV.

    ./count_reads.sh data/raw > counts.tsv

| sample | reads | mean_length |
~~~

@ex
Mevcut repolarında bir değerlendiricinin olumsuz işaret olarak görebileceği üç şeyi listele.
@hint
Veri, gizli bilgiler, boş README'ler, hatalı notebook'lar, commit'lenmiş büyük dosyalar.
@sol
Örnek yanıt: yalnızca "Initial commit" içeren ve README'si olmayan bir repo; son hücreleri hata gösteren bir notebook; 300 MB BAM dosyası içeren commit'lenmiş bir §results/§ klasörü. Düzeltme: README'ler ekle, notebook'ları temizle ya da yeniden çalıştır, veriyi kaldır ve bir §.gitignore§ ekle.

@ex
Bugün kullanacağın profil tek cümlesini 25 kelimeden kısa yaz.
@hint
Şu anki kimliğin + yönün + somut araçlar.
@sol
"Bioinformatician building reproducible data pipelines in Nextflow and Python; moving into data engineering with SQL, dbt and cloud storage." (Türkçe profil için: "Nextflow ve Python ile tekrarlanabilir veri pipeline'ları kuran biyoinformatikçi; SQL, dbt ve bulut depolamayla veri mühendisliğine geçiyor.")

@ex
Profil reposunu tamamen terminalden GitHub CLI ile oluştur: yarat, klonla, README'yi yaz, commit'le ve push'la.
@hint
Bir kez §gh auth login§ ile giriş yap. §gh repo create <name> --public --add-readme --clone§ tek adımda oluşturup klonlar; repo adı kullanıcı adınla aynı olmalı.
@sol
~~~bash
gh auth login                                   # bilgisayar başına bir kez
gh repo create <username> --public --add-readme --clone \
  --description "Profile README"
cd <username>
nano README.md                                  # profil metnini yaz
git add README.md
git commit -m "Write profile README"
git push
gh repo view --web                              # kontrol için tarayıcıda aç
~~~

@ex
Eski bir repoyu herkese açık yapmadan önce, geçmişi de dahil olmak üzere büyük dosyalar ve olası gizli bilgiler için terminalden kontrol et.
@hint
§git ls-files§ izlenen dosyaları listeler; §du -h§ boyut verir. §git grep§ izlenen dosyalarda arar; §git log -p§ geçmişteki her değişikliği gösterir.
@sol
~~~bash
git ls-files -z | xargs -0 du -h | sort -h | tail -10        # izlenen en büyük dosyalar
git grep -n -I -i -E 'api[_-]?key|secret|password|token' || echo "nothing in current files"
git log -p | grep -n -i -E 'api[_-]?key|secret|password|token' | head
git log --all --format='%h %s' -- '*.env' '*.bam' '*.fastq.gz'   # bu tür dosyalar hiç commit'lendi mi?
~~~
Geçmişte hassas bir şey çıkarsa önce gizli bilgiyi iptal et; sonra geçmişi yeniden yaz (örneğin git filter-repo ile) ya da eski geçmiş olmadan yeni bir repo yayınla.

@project
Profil README'ni oluştur, 2–4 repo sabitle (bu sitedeki terminal ve Nextflow projelerinle başla), her birine açıklama, topic'ler, lisans ve yukarıdaki tabloya uyan bir README ver. Projeyi bilmeyen bir arkadaşından yalnızca README'ye bakarak çalıştırmasını iste ve nerede takıldığını not et.

@res docs | Managing your profile README | https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-github-profile/customizing-your-profile/managing-your-profile-readme | Resmi talimatlar.
@res guide | Make a README | https://www.makeareadme.com/ | Kısa rehber ve şablon.
@res tool | Choose a license | https://choosealicense.com/ | Lisansların sade dille karşılaştırması.
@res docs | Pinning items to your profile | https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-github-profile/customizing-your-profile/pinning-items-to-your-profile | Repolar nasıl sabitlenir.
@res tool | GitHub CLI manual | https://cli.github.com/manual/ | Terminalden repo, release ve pull request oluştur.
@res video | How to level up your GitHub profile README | https://www.youtube.com/watch?v=DWFs6aqknqw | Temel bir profilden cilalı bir profile adım adım.
@res book | Show Your Work! (Austin Kleon) | https://austinkleon.com/show-your-work/ | Devam eden işini paylaşmak üzerine kısa kitap.
@res paper | Ten simple rules for documenting scientific software (2018) | https://doi.org/10.1371/journal.pcbi.1006561 | İyi bir README ve dokümanın neleri içerdiği.

@check Profil README'm kim olduğumu, ne geliştirdiğimi ve bana nasıl ulaşılacağını söylüyor
@check Açıklamalı ve topic'li 2–4 repo sabitledim
@check Sabitlenen her reponun hızlı başlangıç ve örnek çıktı içeren bir README'si var
@check Sabitlenen her reponun bir lisansı ve .gitignore'u var
@check Hiçbir herkese açık repoda özel veri ya da gizli bilgi yok
@check Başka biri projelerimden birini yalnızca README'den çalıştırdı
@check Repoları terminalden git ve gh ile oluşturup push'luyorum
`,

intermediate: String.raw`
@time 6–10 sa
@goal İstediğin işe uyan 3 vitrin projesi planla
@goal Projeleri ortamlar, testler ve CI ile tekrarlanabilir yap
@goal Her proje için kısa bir vaka çalışması tarzı yazı yaz
@goal Basit bir kişisel site yayınla

## Projeleri hedef role göre seç
¦ Hedef rol ¦ Güçlü vitrin projesi ¦ Gösterdiği
¦ pipeline / biyoinformatik mühendisi ¦ nf-test, container'lar, CI ve küme config'i olan nf-core tarzı bir pipeline ¦ tekrarlanabilirlik, test, ölçekleme
¦ veri analisti ¦ açık bir veri setinin uçtan uca analizi: SQL + pandas + net grafikler + 1 sayfalık bulgular ¦ sorudan içgörüye, iletişim
¦ veri mühendisi ¦ açık bir API'yi warehouse'a yükleyen, dbt ile modelleyen, zamanlanmış, veri testleri olan pipeline ¦ veri alımı, modelleme, kalite
¦ AI ajan geliştirici ¦ gerçek bir doküman seti üzerinde değerlendirme setiyle birlikte RAG ya da araç kullanan ajan ¦ kaynağa dayandırma, değerlendirme, mühendislik
Biyolojiyi yeni alanla birleştiren bir proje (örneğin herkese açık GEO metaverisinin dbt modeli, nf-core dokümanları üzerinde soru yanıtlayan bir ajan) akılda kalır ve geçmişini avantaja çevirir.

## Tekrarlanabilirlik sinyalleri
- Sabitlenmiş sürümlü bir ortam dosyası (§pyproject.toml§ / §environment.yml§ / Dockerfile).
- Küçük veri üzerinde bir dakikadan kısa sürede çalışan §make test§ ya da §pytest§.
- GitHub Actions'tan yeşil bir CI rozeti.
- Sürüm tag'li release'ler ve bir §CHANGELOG.md§.
- Bir §CITATION.cff§ dosyası ve araştırma kodu için bir GitHub release'inden Zenodo DOI'si.

## Vaka çalışmasını yaz
Her vitrin reposu kısa bir yazı alır (README'de ya da sitende):
1. **Problem**: iş ya da araştırma terimleriyle bir paragraf.
2. **Veri**: kaynak, boyut, lisans.
3. **Yaklaşım**: diyagram ya da madde madde adımlar; temel tasarım seçimleri ve nedenleri.
4. **Sonuç**: bir sayı, bir grafik ya da öncesi/sonrası ("48 örnekte çalışma süresi 9 sa → 40 dk").
5. **Sırada ne yapardım**: muhakemeni gösterir.

> Sayılar iddiaları inandırıcı kılar: işlenen örnekler, günlük satır sayısı, test kapsamı, değerlendirme doğruluğu, çalıştırma başına maliyet.

## Basit bir site
GitHub Pages bir repoyu ücretsiz olarak web sitesi şeklinde sunar. Tek bir sayfa (hakkımda, görselli 3 proje, bağlantılar, CV PDF'i) yeterlidir. Quarto, MkDocs ya da düz HTML hepsi olur; gerçekten bakımını yapacağını seç.

!> Sitenin başlı başına bir projeye dönüşmesine izin verme. Güçlü projeleri olan sade bir sayfa, boş ama güzel bir sayfadan iyidir.

@ex
Ana hedef rolün için üç vitrin projeni seç ve her biri için göstereceğin sonucu tek cümleyle yaz.
@hint
Tabloyu kullan; her cümleyi ölçülebilir bir sonuçla bitir.
@sol
Veri mühendisliği için örnek: 1. "ENA run metaverisinin dbt modelleri ve 25 veri testiyle her gün DuckDB/BigQuery'ye alınması." 2. "48 örneklik QC'yi 9 saatten 40 dakikaya indiren, CI'lı Nextflow QC pipeline'ı." 3. "nf-core dokümanları üzerinde, 60 soruda %85 doğru yanıtla değerlendirilmiş RAG asistanı."

@ex
Bu sonuç satırını etkiyi gösterecek şekilde yeniden yaz: "RNA-seq için bir pipeline yaptım."
@hint
Kim kullandı, ne kadar veri, ne iyileşti.
@sol
"4 lab üyesinin kullandığı, container'lı bir Nextflow RNA-seq pipeline'ı kurdum; otomatik yeniden denemelerle SLURM'da 300 örnek işledi ve elle yeniden çalıştırmaları haftalıktan sıfıra indirdi."

@ex
Bir Python analiz reposunu atıf yapılabilir ve kolay kurulabilir hale getirmek için hangi dosyaları eklersin?
@hint
Paketleme, atıf, lisans, sürüm.
@sol
§pyproject.toml§ (bağımlılıklar, giriş noktaları), §LICENSE§, §CITATION.cff§, §CHANGELOG.md§, DOI için Zenodo'da arşivlenmiş tag'li bir GitHub release'i ve CI'ın çalıştırdığı bir §tests/§ klasörü.

@ex
Bir projenin §v0.1.0§ sürümünü terminalden yayınla: annotated bir tag, push'lanmış, ve otomatik oluşturulan notlarla bir GitHub release'i.
@hint
§git tag -a§, §git push origin <tag>§, §gh release create <tag> --generate-notes§.
@sol
~~~bash
git switch main && git pull
git tag -a v0.1.0 -m "First public version"
git push origin v0.1.0
gh release create v0.1.0 --title "v0.1.0" --generate-notes
gh release view v0.1.0
~~~
Repo Zenodo'ya bağlıysa bu release otomatik olarak bir DOI alır.

@ex
Bir proje için minimal bir §CITATION.cff§ yaz ve terminalde doğrula.
@hint
Zorunlu anahtarlar: §cff-version§, §message§, §title§, §authors§. §cffconvert§ Python paketinin bir §--validate§ seçeneği var.
@sol
~~~yaml
cff-version: 1.2.0
message: "If you use this software, please cite it as below."
title: "mini-qc-nf: a small Nextflow QC pipeline"
version: 0.1.0
date-released: 2026-12-01
authors:
  - family-names: "Yilmaz"
    given-names: "Ayse"
    orcid: "https://orcid.org/0000-0000-0000-0000"
repository-code: "https://github.com/<username>/mini-qc-nf"
license: MIT
~~~
~~~bash
pip install cffconvert
cffconvert --validate
~~~
Örnek adı ve ORCID'i kendininkiyle değiştir. GitHub bunun ardından bir "Cite this repository" düğmesi gösterir.

@project
Bir vitrin projesini "portfolyo kalitesine" getir: sabitlenmiş ortam, testler, CI rozeti, release tag'i, sonuç sayısı ve bir grafik içeren vaka çalışması yazısı. Ona, profiline ve CV'ne bağlantı veren tek sayfalık bir siteyi GitHub Pages'te yayınla.

@res docs | GitHub Pages | https://pages.github.com/ | Kişisel site için ücretsiz barındırma.
@res tool | Quarto websites | https://quarto.org/docs/websites/ | Markdown ve notebook'lardan site oluştur.
@res docs | Citation File Format | https://citation-file-format.github.io/ | Reponu atıf yapılabilir hale getir.
@res docs | Referencing and citing content (GitHub + Zenodo) | https://docs.github.com/en/repositories/archiving-a-github-repository/referencing-and-citing-content | Bir GitHub release'i için DOI al.
@res practice | TidyTuesday datasets | https://github.com/rfordatascience/tidytuesday | Analiz projeleri için haftalık açık veri setleri.
@res book | The Good Research Code Handbook | https://goodresearch.dev/ | Araştırma kodunu temiz bir projeye dönüştürmek üzerine ücretsiz, kısa kitap.
@res paper | Ten simple rules for making research software more robust (2017) | https://doi.org/10.1371/journal.pcbi.1005412 | Portfolyo kalite çıtası olarak da işe yarayan kontrol listesi.
@res docs | gh release create | https://cli.github.com/manual/gh_release_create | Terminalden release.

@check Hedef rolüme uyan üç vitrin projesi seçtim
@check Her vitrin projesinde sabitlenmiş ortam, testler ve CI var
@check Her vitrin projesinin ölçülebilir sonuçlu bir vaka çalışması yazısı var
@check Tek sayfalık bir kişisel site yayınladım
@check Projelerimin sürümlü release'leri var
@check Release'leri terminalden tag'leyip yayınlıyorum
@check Vitrin projelerimde geçerli bir CITATION.cff var
`,

advanced: String.raw`
@time sürekli, haftada 2 sa
@goal Köklü açık kaynak projelere katkıda bulun
@goal Öğrendiklerini yazılarla ya da konuşmalarla herkese açık paylaş
@goal Portfolyonu hafif bir rutinle güncel tut

## Upstream'e katkı
Bilinen projelere birleştirilmiş (merge) katkılar, gerçek bir kod tabanında inceleme sürecinden geçerek çalışabildiğinin güçlü kanıtıdır.
- **nf-core**: nf-core/modules'a bir modül ekle ya da güncelle, dokümanları düzelt ya da kümeni nf-core/configs'a ekle. nf-core Slack'ine katıl ve katkı rehberini izle; hackathon'lar dostça bir başlangıçtır.
- **Veri araçları**: pandas, dbt paketleri, Polars ya da DuckDB'de doküman düzeltmeleri ve küçük hatalar. "good first issue" etiketlerine bak.
- **AI araçları**: ajan projende kullandığın kütüphanelerde örnekler, entegrasyonlar ya da hata düzeltmeleri.
İş akışı: §CONTRIBUTING.md§'yi oku → üstlenmek için bir issue'ya yorum yaz → küçük bir pull request → incelemeye hızlı ve nazikçe yanıt ver.

## Herkese açık öğren
- Biten her proje için kısa bir yazı: problem, öğrendiğin şaşırtıcı bir şey, bir grafik.
- Lab toplantısında, yerel bir meetup'ta, nf-core bytesize'da ya da bir konferansta kısa bir konuşma.
- Derlenmiş bir "notlar" reposu (komutlar, desenler, çözümler) kendi başına yararlı bir portfolyo öğesi olabilir.

> Bir hata ve çözümü hakkında yazmak, çoğu zaman cilalı bir başarı hikâyesinden daha ikna edicidir.

## Bakım rutini (aylık, 30 dakika)
1. Profildeki "Currently" satırını güncelle.
2. Eskimiş her şeyi arşivle; en iyi işleri yeniden sabitle.
3. CI'ın hâlâ yeşil olduğunu ve bağımlılıkların kurulduğunu kontrol et.
4. En yeni sonucu CV'ne ve LinkedIn'e ekle.

!> Aktivite grafikleri kimseyi işe aldırmaz. Boş günlük commit'lerden kaçın; birkaç anlamlı, birleştirilmiş pull request çok daha fazla şey söyler.

@ex
Kullandığın projelerde iki "good first issue" bileti bul ve her birini düzeltmek için ne öğrenmen gerektiğini yaz.
@hint
GitHub'da projenin issue'larında §label:"good first issue" is:open§ ile ara.
@sol
Örnek: kullandığın bir araç için modül eklemeyi isteyen bir nf-core/modules issue'su (gerekenler: modül şablonu, nf-test snapshot'ı); belirsiz bir parametre için pandas doküman issue'su (gerekenler: doküman derleme, numpydoc biçimi).

@ex
Projelerinden biri hakkında 600 kelimelik bir blog yazısının taslağını çıkar.
@hint
Kanca, problem, yaklaşım, bir grafik, ders, bağlantı.
@sol
1. Kanca: "QC'miz 9 saat sürüyordu; şimdi 40 dakika." 2. Problem ve kısıtlar. 3. Diyagramla 3 adımda yaklaşım. 4. Öncesi/sonrası çalışma süresi grafiği. 5. Bir ders (örneğin §-resume§ ile önbellekleme). 6. Repo bağlantısı ve sırada ne deneyeceğin.

@ex
Küçük bir doküman düzeltmesi için pull request açıklamasını yaz.
@hint
Ne, neden, nasıl test edildi, ilgili issue.
@sol
"Fixes #1234. The docs said §--min_len§ defaults to 20; the code uses 15 (§main.nf§ line 42). Updated the parameter table and the schema description. Checked by building the docs locally and running §nf-core pipelines lint§." (Çoğu proje İngilizce açıklama bekler.)

@ex
Python projelerindeki açık "good first issue" biletlerini tarayıcı açmadan terminalden bul.
@hint
§gh search issues§ §--label§, §--state§, §--language§ ve §--limit§ destekler.
@sol
~~~bash
gh search issues --label "good first issue" --state open --language python --limit 20
gh search issues --label "good first issue" --state open --owner nf-core --limit 20
gh issue view <number> --repo <owner/repo>      # birini terminalde oku
~~~

@ex
Bir projeye tamamen terminalden bir doküman pull request'i aç: fork'la, klonla, branch aç, commit'le, push'la ve pull request'i oluştur.
@hint
§gh repo fork <owner/repo> --clone§ §origin§'i (senin fork'un) ve §upstream§'i ayarlar. §gh pr create --fill§ commit mesajını açıklama olarak kullanır.
@sol
~~~bash
gh repo fork <owner>/<repo> --clone
cd <repo>
git switch -c docs-fix-min-len
nano docs/usage.md                     # değişikliği yap
git add docs/usage.md
git commit -m "docs: correct default of --min_len (15, not 20)"
git push -u origin docs-fix-min-len
gh pr create --fill --repo <owner>/<repo>
gh pr view --web
~~~
Projenin CONTRIBUTING dosyasını izle: bazı projeler pull request'lerin bir §dev§ branch'ine açılmasını ister (§--base dev§ ekle).

@project
Harici bir açık kaynak projeye bir pull request'ini birleştirt ve bir vitrin projesi hakkında bir yazı (blog yazısı, konuşma ya da uzun README) yayınla. İkisini de profiline ve CV'ne ekle.

@res docs | nf-core contributing guide | https://nf-co.re/docs/contributing | Modüller, pipeline'lar, config'ler ve hackathon'lar.
@res guide | How to contribute to open source | https://opensource.guide/how-to-contribute/ | Proje bulmak ve ilk katkıyı yapmak.
@res practice | Good first issues | https://goodfirstissue.dev/ | Yeni başlayanlara uygun, derlenmiş issue'lar.
@res docs | GitHub flow | https://docs.github.com/en/get-started/using-github/github-flow | Branch, pull request, inceleme, merge.
@res practice | First Contributions | https://github.com/firstcontributions/first-contributions | Fork → branch → pull request akışını bir alıştırma reposunda prova et.
@res book | Working in Public (Nadia Eghbal) | https://press.stripe.com/working-in-public | Açık kaynak toplulukları ve bakımcılar gerçekte nasıl çalışır.
@res blog | Learn in public (swyx) | https://www.swyx.io/learn-in-public | Öğrendiğini paylaşmak üzerine klasik deneme.

@check Harici bir projeye en az bir pull request'im birleştirildi
@check İşim hakkında bir yazı yayınladım ya da konuşma yaptım
@check Portfolyomu her ay gözden geçirip güncelliyorum
@check Profilim boş aktivite yerine yakın tarihli, anlamlı işler gösteriyor
@check Issue'ları terminalden gh ile arıyor ve pull request açıyorum
@check Fork'umu upstream projeyle senkron tutuyorum
@check Pull request açmadan önce projenin CONTRIBUTING rehberini izliyorum
`
}
});

S2S.tr({
id: "position",
title: "Konumlanma ve iş arama",
blurb: "Biyoinformatik deneyimini veri ve AI rollerinin diline çevir, odaklı bir CV yaz, teknik mülakatlara ve ev ödevi görevlerine hazırlan.",
tiers: {

beginner: String.raw`
@time 3–4 sa
@goal Bir ya da iki hedef rol seç ve bu rollerin gerçek ilanlarını oku
@goal Biyoinformatik işini aktarılabilir becerilere çevir
@goal Eylemi ve sonucu gösteren CV maddeleri yaz

## Bir hedef seç, sonra 20 iş ilanı oku
"Veri" birbirinden çok farklı işleri kapsar. Hangi bir ya da iki role yöneldiğine karar ver, sonra 20 gerçek ilan topla ve tekrar tekrar görünen becerileri say.
¦ Rol ¦ Günlük iş ¦ Genellikle istenen temel beceriler
¦ biyoinformatik / pipeline mühendisi ¦ genomik pipeline'ları kurmak ve çalıştırmak ¦ Python, Bash, Nextflow/Snakemake, container'lar, HPC/bulut
¦ veri analisti ¦ iş sorularını veriyle yanıtlamak ¦ SQL, tablolar, Python ya da R, BI araçları, istatistik, iletişim
¦ veri mühendisi ¦ güvenilir veri pipeline'ları ve warehouse'lar kurmak ¦ SQL, Python, orkestrasyon, dbt, bulut, veri modelleme
¦ analytics engineer ¦ warehouse verisini modellemek ve test etmek ¦ SQL, dbt, test, dokümantasyon
¦ ML / AI mühendisi (ajanlar, LLM uygulamaları) ¦ LLM özellikleri, RAG, ajanlar kurmak ¦ Python, API'ler, retrieval, değerlendirme, yazılım mühendisliği
Her beceriyi "var", "kısmen", "yok" olarak işaretle. "Yok" sütunu bu sitedeki çalışma planın olur.

## Deneyimini çevir
Biyoinformatik, veri mühendisliği fikirlerinin çoğunu farklı adlar altında zaten içerir:
¦ Yaptığın ¦ Veri ekiplerinin söyleyişi
¦ Nextflow/Snakemake pipeline'ı yazdım ¦ çok adımlı bir veri pipeline'ı kurdum ve orkestre ettim
¦ dizileme çalıştırmalarının QC'si ¦ veri kalitesi kontrolleri ve izleme
¦ birkaç kaynaktan örnek metaverisini birleştirdim ¦ veri entegrasyonu ve temizleme
¦ SLURM'da iş çalıştırdım ¦ paylaşılan hesaplama üzerinde dağıtık batch işleme
¦ diferansiyel ifade analizi ¦ istatistiksel analiz ve hipotez testi
¦ makaleler için grafikler ¦ veri görselleştirme ve sonuçların iletilmesi

## İşe yarayan maddeler
Kalıp: **eylem fiili + ne + nasıl/araç + ölçülebilir sonuç**.
- Zayıf: "RNA-seq analizinden sorumluydum."
- Güçlü: "SLURM'da 300 örnek işleyen ve teslim süresini 2 haftadan 2 güne indiren, container'lı bir Nextflow RNA-seq pipeline'ı kurdum."

!> Dokunduğun her aracı listeleme. 40 maddelik bir beceri listesi "hiçbir şeyde uzman değil" diye okunur. Mülakatta konuşabileceğin şeyleri listele.

@ex
Yeniden yaz: "Tek hücre verisinin analizini yaptım."
@hint
Fiil, ölçek, araç, sonuç.
@sol
"14 donörden 120.000 tek hücreyi Scanpy ile analiz ettim, tekrarlanabilir bir QC ve kümeleme iş akışı kurdum ve bir makalede raporlanan, hastalıkla ilişkili 3 hücre durumu belirledim."

@ex
Hedef rolün için 10 iş ilanı topla ve en sık geçen beş beceriyi listele.
@hint
Gereksinimleri bir metin dosyasına kopyala ve say.
@sol
Veri mühendisi için örnek: SQL (10/10), Python (9/10), AWS/GCP/Azure gibi bir bulut platformu (8/10), Airflow gibi orkestrasyon (6/10), dbt (5/10).

@ex
Mevcut CV'ndeki iki satırı veri ekibi diline çevir.
@hint
Çeviri tablosunu kullan.
@sol
"Lab'ın varyant çağırma iş akışının bakımını yaptım" → "Otomatik QC kontrolleriyle ayda 2 TB işleyen, üretimdeki bir batch veri pipeline'ının bakımını yaptım."

@ex
20 iş ilanını §ads/§ içinde metin dosyaları olarak kaydettin. Terminalde, şu becerilerin her birinden kaç ilanın bahsettiğini say: sql, python, airflow, dbt, spark, docker, aws, gcp, azure.
@hint
§grep -l§ eşleşen dosyaları listeler, §-i§ büyük/küçük harfi yok sayar, §-w§ tam kelime eşler. Beceriler üzerinde döngü kur ve dosyaları §wc -l§ ile say.
@sol
~~~bash
for s in sql python airflow dbt spark docker aws gcp azure; do
  printf "%-8s %s\n" "$s" "$(grep -l -i -w "$s" ads/*.txt | wc -l)"
done | sort -k2,2nr
~~~
Tüm eşleşmeleri değil dosyaları saymak, önemli olan "kaç ilan bunu istiyor" sorusunu yanıtlar.

@ex
Ana hedef rolün için CV'nin en üstündeki üç satırlık özeti yaz.
@hint
1. satır: şu an kim olduğun ve nereye yöneldiğin. 2. satır: kanıt (ölçek, araçlar). 3. satır: sırada ne yapmak istediğin.
@sol
"Genomik veri pipeline'ları kurup çalıştırmada 4 yıllık deneyimi olan biyoinformatikçi (Nextflow, Python, SLURM). Container'lı, test edilmiş iş akışları ve otomatik QC ile 2.000'den fazla dizileme örneği işledi. Bunu veri mühendisliğinde uygulamak istiyor: güvenilir veri alımı, SQL modelleme ve bulut pipeline'ları." (Başvurduğun ilan İngilizceyse özeti de İngilizce yaz.)

@project
Bir "hedef rol" belgesi oluştur: seçtiğin rol(ler), 20 iş ilanından beceri matrisi (var / kısmen / yok), eylem–sonuç kalıbıyla yeniden yazılmış en güçlü 10 maddén ve bu sitede sırada çalışacağın üç konu.

@res guide | Tech Interview Handbook: resume | https://www.techinterviewhandbook.org/resume/ | Teknik roller için ücretsiz, pratik CV rehberi.
@res guide | roadmap.sh: data engineer | https://roadmap.sh/data-engineer | İş ilanlarıyla karşılaştırmak için beceri haritası.
@res guide | roadmap.sh: AI engineer | https://roadmap.sh/ai-engineer | LLM/ajan rolleri için beceri haritası.
@res guide | Harvard career services: resume guide | https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/ | Eylem fiilleri ve biçim örnekleri.
@res book | Build a Career in Data Science (Robinson & Nolis) | https://www.manning.com/books/build-a-career-in-data-science | İş arama, mülakatlar ve bir veri rolündeki ilk aylar.
@res video | What is a data pipeline? (ByteByteGo) | https://www.youtube.com/watch?v=kGT4PcTEPP8 | Veri ekiplerinin kullandığı kelime hazinesi, birkaç dakikada.

@check Bir ya da iki hedef rol seçtim
@check En az 20 gerçek iş ilanından bir beceri matrisi oluşturdum
@check Biyoinformatik işimi veri ekibi diliyle anlatabiliyorum
@check CV maddelerim eylem + araç + sonuç kalıbına uyuyor
@check Beceri listem yalnızca mülakatta konuşabileceğim şeyleri içeriyor
@check Kayıtlı iş ilanlarındaki becerileri bir terminal döngüsüyle sayıyorum
@check CV'm hedef rolüme yönelik üç satırlık bir özetle başlıyor
`,

intermediate: String.raw`
@time 5–8 sa
@goal Tek sayfalık, hedefe yönelik bir CV yaz ve her başvuruya uyarla
@goal Davranışsal mülakatlar için STAR yöntemiyle hikâyeler hazırla
@goal SQL ve Python eleme sorularını zaman baskısı altında çalış

## Hedefe yönelik CV
- Tek sayfa (kıdemli roller için iki), başvuru takip sistemlerinden geçen sade bir düzen: düzen için tablo yok, görsel içinde metin yok, standart başlıklar.
- Üstte: ad, role odaklı bir başlık ("Bioinformatician → Data Engineer: Python, SQL, Nextflow, cloud"), GitHub ve site bağlantıları.
- İş unvanların henüz hedef rolle örtüşmüyorsa projeler bölümü üste yakın.
- Her başvuruda becerileri ve maddeleri ilanın ifadelerini yansıtacak şekilde yeniden sırala; hiçbir şey uydurmadan.

## Davranışsal sorular: STAR
**S**ituation (durum), **T**ask (görev), **A**ction (eylem), **R**esult (sonuç). Uyarlayabileceğin 6–8 hikâye hazırla:
¦ Tema ¦ Örnek soru
¦ çatışma / anlaşmazlık ¦ Bir meslektaşınla anlaşamadığın bir zamanı anlat.
¦ başarısızlık ¦ Bir hatanı ve sonrasında neyi değiştirdiğini anlat.
¦ belirsizlik ¦ Gereksinimleri belirsiz bir projeyi anlat.
¦ etki ¦ En gurur duyduğun iş hangisi?
¦ hızlı öğrenme ¦ Yeni bir aracı ne zaman hızla öğrendin?
¦ paydaş iletişimi ¦ Teknik bir sonucu uzman olmayanlara açıkla.
Her hikâyeyi iki dakikanın altında tut; zamanın çoğunu **Action**'a ayır ("biz" değil, senin yaptığın) ve **Result**'ı bir sayıyla bitir.

## Teknik elemeler
¦ Rol ¦ Tipik eleme ¦ Neyle çalışılır
¦ analist ¦ SQL (join, GROUP BY, window function), küçük bir vaka ¦ SQL alıştırmaları, vaka soruları
¦ veri mühendisi ¦ SQL, Python ile veri işleme, pipeline tasarımı tartışması ¦ SQL + sistem tasarımı temelleri
¦ pipeline mühendisi ¦ Bash/Python görevi, workflow tasarımı, bir pipeline'ı ayıklama ¦ kendi Nextflow projelerin
¦ AI mühendisi ¦ Python kodlama, LLM uygulama tasarımı, değerlendirme soruları ¦ RAG/ajan projen
Zamanlayıcıyla ve sesli düşünerek çalış. Muhakemeni açıklamak, nihai yanıt kadar önemlidir.

!> Ayrıntısıyla açıklayamayacağın bir deneyimi asla iddia etme. Mülakatçılar CV satırlarının üzerine gider; açığa çıkan tek bir abartı geri kalan her şeyi boşa çıkarır.

@ex
"Kurduğun bir şeyin bozulduğu bir zamanı anlat" sorusu için bir STAR hikâyesi yaz.
@hint
Durum (1 cümle), görev, üç eylem, sayısal bir sonuç, sonrasında neyi değiştirdiğin.
@sol
S: Bir küme güncellemesinden sonra varyant çağırma pipeline'ımız örneklerin %20'sinde başarısız olmaya başladı. T: Pipeline benim sorumluluğumdaydı ve bir hafta sonraki veri dondurmadan önce düzeltmem gerekiyordu. A: Başarısız görevlerin log'larını okudum, bellek yetersizliği deseni buldum, artan bellekle yeniden denemeler ekledim, container'ları sabitledim ve CI'a bir test veri seti ekledim. R: Tüm örnekler iki gün içinde geçti; sonraki altı ayda hiç başarısızlık olmadı ve CI testi daha sonraki iki bozucu değişikliği yakaladı.

@ex
10 dakikanın altında çöz: §orders(customer_id, order_date, amount)§ tablosunda her müşterinin en büyük siparişini ve tarihini bul.
@hint
Window function §ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...)§.
@sol
~~~sql
SELECT customer_id, order_date, amount
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC) AS rn
  FROM orders
) t
WHERE rn = 1;
~~~

@ex
Ana hedef rolün için CV'ne role odaklı bir başlık yaz.
@hint
Şu anki kimlik + hedef + 3–4 temel beceri.
@sol
"Bioinformatics data engineer: Python, SQL, Nextflow, Docker, AWS. Building reliable, tested data pipelines."

@ex
Zamanlı Bash elemesi (5 dakika), terminalde: §reads.fastq.gz§ içindeki en yaygın üç okuma uzunluğunu her birinin kaç kez geçtiğiyle yazdır.
@hint
Dizi satırları 2. satırdan başlayarak her 4. satırdır: §awk 'NR % 4 == 2'§. Sonra §sort | uniq -c | sort -nr§.
@sol
~~~bash
zcat reads.fastq.gz | awk 'NR % 4 == 2 { print length($0) }' \
  | sort -n | uniq -c | sort -k1,1nr | head -3
~~~
§uniq -c§'den önce neden §sort§ gelmesi gerektiğini sesli söyle: §uniq§ yalnızca art arda gelen aynı satırları birleştirir.

@ex
Zamanlı Python elemesi (10 dakika): §{"sample": "S01", "condition": "treated", "reads": 1200000}§ gibi sözlüklerden oluşan bir liste verildiğinde, koşul başına toplam okumayı büyükten küçüğe sıralı döndür ve okuması eksik kayıtları atla. Terminalde bir dosyadan çalıştır.
@hint
Toplamlar için bir §dict§ (ya da §collections.Counter§); §sorted(..., key=..., reverse=True)§. Bir hatalı kayıt içeren küçük bir listeyle test et.
@sol
~~~python
# screen.py
from collections import Counter

def reads_per_condition(records):
    totals = Counter()
    for r in records:
        if r.get("reads") is None:
            continue
        totals[r["condition"]] += r["reads"]
    return sorted(totals.items(), key=lambda kv: kv[1], reverse=True)

if __name__ == "__main__":
    data = [
        {"sample": "S01", "condition": "treated", "reads": 1_200_000},
        {"sample": "S02", "condition": "control", "reads": 900_000},
        {"sample": "S03", "condition": "treated", "reads": 1_100_000},
        {"sample": "S04", "condition": "control", "reads": None},
    ]
    print(reads_per_condition(data))   # [('treated', 2300000), ('control', 900000)]
~~~
~~~bash
python screen.py
~~~

@project
Tek sayfalık bir temel CV ve iki gerçek iş ilanı için iki uyarlanmış sürüm hazırla. Altı STAR hikâyesi yaz. Üç zamanlı alıştırma elemesi (SQL ya da Python) yap ve tekrar etmen gerekenleri not et.

@res guide | Tech Interview Handbook: behavioral interviews | https://www.techinterviewhandbook.org/behavioral-interview/ | Soru listeleri ve STAR örnekleri.
@res practice | SQLZoo | https://sqlzoo.net/wiki/SQL_Tutorial | SELECT'ten window function'lara ücretsiz etkileşimli SQL alıştırması.
@res practice | DataLemur | https://datalemur.com/ | Gerçek şirketlerden SQL ve veri mülakat soruları.
@res practice | StrataScratch | https://www.stratascratch.com/ | Veri analisti ve mühendisi mülakat problemleri.
@res book | Ace the Data Science Interview | https://www.acethedatascienceinterview.com/ | SQL, istatistik, ürün ve davranışsal sorulardan oluşan soru bankası.
@res video | The STAR method explained | https://www.youtube.com/watch?v=ofywQY7_Y4E | Davranışsal yanıtlar örneklerle nasıl kurgulanır.
@res course | Mode SQL tutorial | https://mode.com/sql-tutorial | Analist bağlamında, temellerden window function'lara ücretsiz SQL kursu.

@check Tek sayfalık bir temel CV'm var ve her başvuruya uyarlıyorum
@check Sayısal sonuçlu altı STAR hikâyesi hazırladım
@check Window function'lı zamanlı SQL problemleri çözdüm
@check CV'mdeki her satırı derinlemesine açıklayabiliyorum
@check Zamanlı Bash ve Python elemelerini terminalde, muhakememi sesli açıklayarak çözdüm
@check Elemeleri otomatik tamamlama ya da AI yardımı olmadan çalışıyorum
@check CV'mi en az iki gerçek iş ilanına göre uyarladım
`,

advanced: String.raw`
@time 6–10 sa
@goal Ev ödevi görevlerini ve sistem tasarımı konuşmalarını yönet
@goal Yalnızca soğuk başvurular yerine ağ kurma ve referansları kullan
@goal Teklifleri değerlendir ve pazarlık yap

## Ev ödevi görevleri
Onları küçük, profesyonel bir proje gibi ele al:
1. Brifingi iki kez oku; açık gereksinimleri ve varsayımları listele. Bir şey belirsizse bir kez e-postayla sor.
2. Önerilen süre sınırına uy; fazla inşa etmek yerine daha fazla zamanın olsa ne yapacağını not et.
3. README (nasıl çalıştırılır, kararlar, ödünleşimler, sınırlamalar), çekirdek mantık için testler ve sabitlenmiş bağımlılıklar içeren bir repo teslim et.
4. Tek komutla çalışmasını sağla (§make run§, §docker compose up§ ya da §nextflow run§).

## Tasarım mülakatları
Tipik sorular: "Dizileme çalıştırma metaverisini her gün alan bir pipeline tasarla", "İç dokümanlar için bir RAG asistanı tasarla". Yanıtını şöyle yapılandır:
¦ Adım ¦ Neleri kapsar
¦ netleştir ¦ kullanıcılar, veri hacmi, gecikme, güncellik, bütçe
¦ üst düzey tasarım ¦ kutular: kaynaklar → veri alımı → depolama → dönüşüm → sunum
¦ veri modeli ¦ ana tablolar ya da dokümanlar, anahtarlar, bölümleme
¦ güvenilirlik ¦ yeniden denemeler, idempotency, izleme, veri testleri, backfill'ler
¦ ödünleşimler ¦ batch ve streaming, yönetilen ve kendi barındırdığın, maliyet
¦ değerlendirme ¦ çalıştığını nasıl bildiğin (metrikler, testler, LLM sistemleri için eval'ler)

## İşe yarayan ağ kurma
- İşe alımların çoğu insanlar üzerinden olur. İstediğin rollerdeki kişilere iş talebiyle değil, somut bir soruyla ulaş.
- Topluluklar: nf-core Slack, yerel veri meetup'ları, dbt Community, katkıda bulunduğun açık kaynak projeler.
- Faydalı bir konuşmanın ardından kısa bir teşekkür ve daha sonra ilerlemenle ilgili bir güncelleme, bağlantıyı canlı tutar.

## Teklifler
Rol ve konum için maaş aralıklarını araştır (herkese açık maaş verileri, meslektaşlar, işe alımcılar). Toplam ücreti karşılaştır: maaş, prim, emeklilik, uzaktan çalışma politikası, eğitim bütçesi, vize desteği. Karar vermek için süre istemek ve belirli bir rakam ve gerekçeyle bir kez kibarca pazarlık yapmak normaldir.

!> Tek bir başvuru için 30 saatini ücretsiz bir ev ödevine harcama. Beklenen süreyi sormak ya da daha kısa bir kapsam önermek makuldür.

@ex
Şunun için (yalnızca maddeler halinde) bir tasarım taslağı çıkar: "Herkese açık dizileme çalıştırma metaverisini her gün al ve analistler için sorgulanabilir yap."
@hint
Tasarım adımları tablosunu kullan.
@sol
Netleştir: günde ~50 bin yeni çalıştırma, günlük güncellik, analistler için SQL erişimi. Veri alımı: ENA API'sini çağıran zamanlanmış bir iş (Airflow/GitHub Actions), tarihe göre bölümlenmiş ham JSON'u nesne depolamaya yazar. Dönüşüm: bir warehouse'ta (BigQuery/DuckDB) staged ve mart tablolarına dbt modelleri. Güvenilirlik: tarih başına idempotent yüklemeler, yeniden denemeler, veri testleri (benzersiz run ID'leri, boş olmayan accession'lar), hatalarda uyarı, backfill komutu. Ödünleşim: günlük batch yeterli; streaming fayda sağlamadan maliyet ekler.

@ex
Beğendiğin bir şirkette hedef rolünde çalışan birine 4 cümlelik bir mesaj yaz.
@hint
Kim olduğun, neden özellikle o kişi, somut bir soru, az çaba isteyen bir rica.
@sol
"Merhaba Deniz, veri mühendisliğine geçen bir biyoinformatikçiyim ve meetup'taki dbt testleri konuşmanı çok beğendim. Herkese açık dizileme metaverisi üzerinde bir dbt projesi kuruyorum ve ekibinizin hangi testleri CI'da, hangilerini üretimde çalıştıracağına nasıl karar verdiğini merak ediyorum. Önümüzdeki haftalarda 15 dakikan olursa görüşünü duymak isterim. Her durumda konuşmayı paylaştığın için teşekkürler."

@ex
Bir teklif araştırdığın aralığın altında. Kısa bir pazarlık yanıtı taslağı yaz.
@hint
Heves, rakam, gerekçe, esneklik.
@sol
"Teşekkür ederim; rol ve ekip için çok heyecanlıyım. Sorumluluklara ve bu şehirdeki veri mühendisleri için piyasa verilerine dayanarak X civarında bir brüt maaş bekliyordum. Buna ulaşmak için esneklik var mı? Eğitim bütçesi ya da uzaktan çalışma günleri gibi paketin diğer kısımlarını konuşmaya da açığım."

@ex
Şunun için (yalnızca maddeler halinde) bir tasarım taslağı çıkar: "Lab üyelerinin ıslak lab ve analiz protokollerimiz hakkındaki sorularını yanıtlayan bir RAG asistanı."
@hint
Aynı yapı: netleştir, üst düzey tasarım, veri modeli, güvenilirlik, ödünleşimler, değerlendirme. Yetkileri ve atıfları düşün.
@sol
Netleştir: ~30 kullanıcı, ~400 protokol dokümanı (PDF, Markdown), yanıtlar protokole ve sürümüne atıf yapmalı; bazı dokümanlar kısıtlı. Tasarım: metni çıkaran, bölüm başlıklarına göre bölen, parçaları metaveriyle (protokol id, sürüm, bölüm, erişim grubu) ve embedding'lerle bir vektör deposunda saklayan bir veri alım işi; kullanıcının erişim grubuna göre filtrelenmiş hibrit arama (anahtar kelime + vektör) ile retrieval; LLM yalnızca getirilen parçalardan atıflarla yanıt verir. Güvenilirlik: doküman değişince yeniden indeksle, eski sürümleri aranabilir ama etiketli tut, soruları ve yanıtları kaydet. Ödünleşimler: yönetilen vektör veritabanı ya da pgvector'lü Postgres (küçük ölçekte pgvector yeterli). Değerlendirme: beklenen kaynak bölümleriyle 50 gerçek soru; her değişiklikten önce retrieval isabet oranını ve yanıt doğruluğunu ölç.

@ex
Bir ev ödevini göndermeden önce, bir yabancının onu çalıştırabileceğini terminalden kanıtla: geçici bir klasörde temiz bir klon, tek komutla çalıştırma, testler ve linter.
@hint
§mktemp -d§ boş bir klasör verir; §git clone§ ile klonla; kendi README'ndeki komutları tam yazıldığı gibi kullan.
@sol
~~~bash
tmp=$(mktemp -d)
git clone https://github.com/<username>/<take-home-repo>.git "$tmp/check"
cd "$tmp/check"
make run          # ya da README'nin söz verdiği tek komut
make test         # ya da: pytest -q
ruff check .      # ya da kullandığın linter
git status        # yanlışlıkla izlenmeyen üretilmiş dosya kalmamalı
~~~
Burada bir şey başarısız olursa değerlendirici için de başarısız olurdu: README'yi ya da kodu düzelt, sonra tekrarla.

@project
Bir süre sınırı içinde deneme amaçlı bir ev ödevi yap (örneğin testleri ve README'si olan küçük bir ETL) ve birinden incelemesini iste. İki tasarım mülakatını sesli prova et. Hedef rolündeki kişilerle beş bilgi edinme görüşmesi yap ve öğrendiklerini yaz.

@res guide | Tech Interview Handbook: negotiation | https://www.techinterviewhandbook.org/negotiation/ | Teklifler için metinler ve ilkeler.
@res book | Designing Data-Intensive Applications (Kleppmann) | https://dataintensive.net/ | Veri sistemi tasarımı tartışmaları için standart başvuru kaynağı.
@res guide | System design primer | https://github.com/donnemartin/system-design-primer | Ücretsiz tasarım mülakatı temelleri.
@res community | dbt Community | https://www.getdbt.com/community | Analytics ve veri mühendisleri için Slack ve meetup'lar.
@res blog | Salary negotiation: make more money, be more valued (Patrick McKenzie) | https://www.kalzumeus.com/2012/01/23/salary-negotiation/ | Teklif pazarlığı üzerine en bilinen deneme.
@res video | ByteByteGo system design channel | https://www.youtube.com/@ByteByteGo | Sistem tasarımı yapı taşlarının kısa animasyonlu açıklamaları.
@res tool | levels.fyi | https://www.levels.fyi/ | Şirket, seviye ve konuma göre kitle kaynaklı ücret verileri.

@check README, testler ve tek komutla çalıştırma içeren bir ev ödevi teslim ettim
@check Bir veri ya da LLM sistem tasarımı yanıtını sesli olarak yapılandırabiliyorum
@check En az beş bilgi edinme görüşmesi yaptım
@check Maaş aralıklarını araştırdım ve kibarca pazarlık yapabiliyorum
@check Her ev ödevini göndermeden önce terminalde temiz bir klondan doğruluyorum
@check Değerlendirme dahil en az iki tasarım yanıtını yazılı olarak çıkardım
@check Konuştuğum kişilerin listesini tutuyor ve birkaç hafta sonra takip ediyorum
`
}
});
