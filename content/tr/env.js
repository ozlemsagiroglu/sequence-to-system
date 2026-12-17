S2S.tr({
id: "env",
title: "Ortamlar ve paketler",
blurb: "Araçları sistemini bozmadan kur, her projeye kendi ortamını ver ve sürümleri sabitle ki bir analiz seneye de aynı şekilde çalışsın.",
tiers: {

beginner: String.raw`
@time 4–6 sa
@goal Her projenin neden kendi ortamına ihtiyacı olduğunu açıkla
@goal conda/mamba ortamları oluştur, etkinleştir ve sil
@goal Biyoinformatik araçlarını bioconda'dan, Python paketlerini pip ile kur
@goal Bir ortamı dosyaya aktar ve yeniden oluştur
@goal Gerçekte hangi python'un veya aracın çalıştığını bul

## Neden ortamlar?
A projesi samtools 1.17 ve Python 3.10 istiyor; B projesi yalnızca Python 3.12 ile çalışan bir araç istiyor. Her şeyi tek bir yere kurmak çakışmalarla biter. Bir **ortam** (environment), kendi yorumlayıcısı ve paketleri olan ayrı bir klasördür; aralarında tek komutla geçiş yaparsın. Kural: **her projeye bir ortam**, ve asla sistem Python'una veya conda'nın §base§ ortamına kurulum yapma.

## conda, mamba, Miniforge, pip: kim ne yapar
¦ Araç ¦ Ne kurar ¦ Notlar
¦ conda ¦ kanallardan her tür yazılım (Python, R, C araçları) ¦ klasik araç; çözücüsü artık hızlı libmamba
¦ mamba ¦ conda ile aynı paketler ¦ daha hızlı, birebir yerine geçen araç; aynı komutlar
¦ Miniforge ¦ conda + mamba içeren minimal kurulum programı ¦ varsayılan olarak topluluk kanalı conda-forge'u kullanır; önerilen
¦ pip ¦ PyPI'dan Python paketleri ¦ sadece Python; bir ortamın içinde kullan
¦ venv ¦ sadece Python ortamları ¦ Python'un içinde gelir
> Tam Anaconda dağıtımı yerine **Miniforge** kur: küçüktür, varsayılan olarak conda-forge'u kullanır ve Anaconda'nın büyük kurumlar için ticari koşullarından kaçınır.

## Kanallar ve bioconda
Biyoinformatik araçları **bioconda** kanalındadır ve bu kanal **conda-forge**'a bağımlıdır. Bir kez, bu sırayla ayarla:
~~~bash
conda config --add channels bioconda
conda config --add channels conda-forge
conda config --set channel_priority strict
~~~
(§--add§ bir kanalı en üste koyar; böylece bioconda'nın istediği gibi en yüksek öncelik conda-forge'da olur.)

## Günlük komutlar
~~~bash
mamba create -n rnaseq python=3.12 samtools fastqc multiqc   # yeni ortam
mamba activate rnaseq            # veya: conda activate rnaseq
mamba install -c bioconda salmon # sonradan araç ekle
mamba list                       # neler kurulu
mamba env list                   # tüm ortamlar
mamba deactivate
mamba env remove -n rnaseq       # bir ortamı sil
~~~

## Kaydet ve yeniden oluştur
~~~bash
mamba env export --from-history > environment.yml   # sadece senin istediklerin
mamba env create -f environment.yml                  # başka yerde yeniden kur
~~~
~~~yaml
name: rnaseq
channels:
  - conda-forge
  - bioconda
dependencies:
  - python=3.12
  - samtools=1.21
  - fastqc
  - pip
  - pip:
      - pysam
~~~
§environment.yml§'yi Git'e commit'le; ortam klasörünün kendisini asla commit'leme.

## Hangisi çalışıyor?
~~~bash
which python samtools      # tam yollar: ortamının içini göstermeli
python -c "import sys; print(sys.executable)"
samtools --version | head -1
~~~
!> Bir ortam "etkin" olduğu halde §which python§ §/usr/bin/python§ gösteriyorsa shell kurulumun bozuktur (çoğunlukla §conda init§ hiç çalıştırılmamıştır). Önce bunu düzelt; düzeltene kadar diğer her şey kafa karıştırıcı olacak.

@ex
Python 3.12, fastqc ve multiqc içeren §qc§ adında bir ortam oluştur, §fastqc§'nin oradan geldiğini kontrol et ve ortamı §environment.yml§'ye kaydet.
@hint
§mamba create -n ... -c conda-forge -c bioconda ...§, sonra §which fastqc§ ve §env export --from-history§.
@sol
~~~bash
mamba create -n qc -c conda-forge -c bioconda python=3.12 fastqc multiqc
mamba activate qc
which fastqc        # .../envs/qc/bin/fastqc
mamba env export --from-history > environment.yml
~~~

@ex
Bir meslektaşın sana §environment.yml§ gönderiyor. Ortamını yeniden oluştur ve betiğini çalıştır.
@hint
Tek komut ortamı oluşturur; sonra dosyanın içinde yazan adı etkinleştir.
@sol
~~~bash
mamba env create -f environment.yml
mamba activate <dosyadaki-ad>
python their_script.py
~~~

@ex
§pip install pandas§ çalıştırdın ve "externally-managed-environment" hatası aldın. Ne oldu ve ne yapmalısın?
@hint
§pip§'in hangi Python'a ait olduğuna bak.
@sol
**Sistem** Python'unu kullanıyordun; modern Linux dağıtımları ve Homebrew onu korur (PEP 668). Bunu §--break-system-packages§ ile aşma. Bir conda ortamını etkinleştir veya bir venv oluştur (§python -m venv .venv && source .venv/bin/activate§) ve oraya kur.

@ex
Terminalde: bioconda'nın sunduğu samtools sürümlerini bul, eski bir sürümü geçici bir ortama kur, ortamı etkinleştirmeden sürümünü doğrula, sonra ortamı sil.
@hint
§mamba search§ sürümleri listeler. §conda run -n NAME command§ bir komutu ortamı etkinleştirmeden onun içinde çalıştırır.
@sol
~~~bash
mamba search -c conda-forge -c bioconda samtools | tail -5
mamba create -y -n old-samtools -c conda-forge -c bioconda samtools=1.15
conda run -n old-samtools samtools --version | head -1
mamba env remove -y -n old-samtools
~~~

@ex
Diskin doluyor. Terminalden tüm ortamları listele ve her birinin ne kadar yer kapladığını, en büyüğü en sonda olacak şekilde göster.
@hint
§mamba env list§ yolları gösterir. §du -sh§ klasör boyutlarını verir, §sort -h§ insan okunur boyutları sıralar.
@sol
~~~bash
mamba env list
du -sh ~/miniforge3/envs/* | sort -h
~~~
Artık gerekmeyen ortamları §mamba env remove -n NAME§ ile sil, sonra paket önbelleğini boşaltmak için §mamba clean --all§ çalıştır.

@project
Miniforge'u kur, bioconda kanallarını ayarla ve şimdiye kadarki her projen için bir ortam oluştur. Her projenin repository'sine bir §environment.yml§ ve README'sine bir "Kurulum" bölümü ekle. Dosyanın eksiksiz olduğunu kanıtlamak için bir ortamı sil ve dosyadan yeniden oluştur.

@res docs | Miniforge | https://github.com/conda-forge/miniforge | Kurulum programı ve kurulum talimatları.
@res docs | Bioconda: usage | https://bioconda.github.io/ | Kanal ayarları ve paket arama.
@res docs | Conda user guide: managing environments | https://docs.conda.io/projects/conda/en/stable/user-guide/tasks/manage-environments.html | Tüm ortam komutları açıklamalı.
@res course | Introduction to Conda for (Data) Scientists (Carpentries Incubator) | https://carpentries-incubator.github.io/introduction-to-conda-for-data-scientists/ | Uygulamalı ders.
@res docs | Python venv | https://docs.python.org/3/library/venv.html | Python'a gömülü, sadece Python için seçenek.
@res docs | mamba user guide | https://mamba.readthedocs.io/en/latest/user_guide/mamba.html | Komutlar ve conda'dan farkları.
@res blog | Conda: Myths and Misconceptions (Jake VanderPlas) | https://jakevdp.github.io/blog/2016/08/25/conda-myths-and-misconceptions/ | Eski ama conda ile pip farkının hâlâ en net açıklaması.
@res blog | Python Virtual Environments: A Primer (Real Python) | https://realpython.com/python-virtual-environments-a-primer/ | Bir venv'in gerçekte ne olduğu, klasör klasör.

@check Her projeye bir ortam ayırıyorum, base'e hiçbir şey kurmuyorum
@check Biyoinformatik araçlarını doğru kanal sırasıyla bioconda'dan kuruyorum
@check Bir ortamı environment.yml'ye aktarıp yeniden oluşturuyorum
@check Gerçekte neyin çalıştığını which ve --version ile kontrol ediyorum
@check pip'in neden sistem Python'una kurulum yapmayı reddettiğini biliyorum
@check Mevcut sürümleri arıyor ve belirli bir sürümü kurabiliyorum
@check Başka bir ortamdaki bir aracı §conda run§ ile çalıştırıyorum
`,

intermediate: String.raw`
@time 5–7 sa
@goal Python projelerini venv, pip ve pyproject.toml ile yönet
@goal Hızlı ve kilitli Python ortamları için uv kullan
@goal Sürüm belirteçlerini ve semantik sürümlemeyi anla
@goal Tekrarlanabilir sonuçlar için lock dosyalarıyla tam sürümleri sabitle
@goal conda ve pip'i güvenle birlikte kullan

## Sadece Python projeleri: venv + pip
~~~bash
python -m venv .venv               # proje klasöründe oluştur
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
pip install pandas matplotlib
pip freeze > requirements.txt      # kurulu her şeyin tam sürümleri
pip install -r requirements.txt    # yeniden oluştur
~~~
Şüphedeysen §python -m pip§ kullan: pip'in çalıştırdığın Python'a ait olmasını garanti eder.

## Bağımlılıkları pyproject.toml'de bildirmek
~~~toml
[project]
name = "rnaseq-tools"
version = "0.2.0"
requires-python = ">=3.10"
dependencies = [
    "pandas>=2.1",
    "pysam>=0.22,<0.24",
    "typer",
]

[project.optional-dependencies]
dev = ["pytest", "ruff"]
~~~
§pyproject.toml§ kodunun neye **ihtiyaç duyduğunu** (aralıklar) söyler; bir lock dosyası birlikte **test edilmiş** tam sürümleri kaydeder.

## Sürüm belirteçleri
¦ Belirteç ¦ Anlamı
¦ §==2.2.3§ ¦ tam olarak bu sürüm
¦ §>=2.1§ ¦ 2.1 veya daha yeni
¦ §>=2.1,<3§ ¦ 2.1'den itibaren herhangi bir 2.x
¦ §~=2.2§ ¦ uyumlu sürüm: §>=2.2, <3§
¦ §~=2.2.0§ ¦ §>=2.2.0, <2.3§
Semantik sürümleme (MAJOR.MINOR.PATCH): yeni bir MAJOR kodunu bozabilir; MINOR özellik ekler; PATCH hata düzeltir. Birçok bilimsel paket buna sıkı sıkıya uymaz; bu yüzden kilitlersin.

## uv: Python projeleri için tek hızlı araç
uv (Astral'dan) pip, venv, pip-tools ve pyenv'in yerini tek, çok hızlı bir araçla alır:
~~~bash
uv init my-analysis && cd my-analysis   # pyproject.toml oluşturur
uv add pandas "pysam>=0.22"             # bağımlılık ekler, uv.lock'u günceller
uv add --dev pytest ruff
uv run python analysis.py               # proje ortamı içinde çalıştırır
uv sync                                 # .venv'i uv.lock ile birebir eşitle
uv python install 3.12                  # bir Python sürümü edin
uvx ruff check .                        # bir aracı kurmadan çalıştır
~~~
§pyproject.toml§ ve §uv.lock§'u commit'le. uv'si olan herkes §uv sync§ ile aynı ortamı elde eder.

## conda ortamlarını kilitlemek
Gevşek sürümlü bir §environment.yml§ seneye farklı çözülür. Seçenekler:
- §mamba env export > env.lock.yml§: işletim sistemin için tam sürümler ve build'ler.
- **conda-lock**: §conda-lock -f environment.yml -p linux-64 -p osx-arm64§ çok platformlu bir lock dosyası oluşturur; §conda-lock install -n proj conda-lock.yml§ ile kur.
- **pixi**: conda paketlerini kullanan, projede §pixi.toml§ + §pixi.lock§ tutan ve conda dünyası için uv gibi çalışan daha yeni, proje tabanlı bir araç.

## conda ve pip'i karıştırmak
Kurabildiğin her şeyi önce conda ile kur, pip paketlerini en sona bırak ve pip paketlerini §environment.yml§ içinde §pip:§ altına yaz. pip paketlerinden **sonra** conda paketi kurmak onların üzerine sessizce yazabilir.
!> conda'nın §base§ ortamında asla §pip install§ çalıştırma ve asla §sudo pip install§ yapma. İkisi de onarması zor, bozuk kurulumlara yol açar.

@ex
uv ile pandas'a bağımlı ve pytest'i dev bağımlılığı olan yeni bir Python projesi başlat. Hangi dosyalar Git'e girmeli?
@hint
§uv init§, §uv add§, §uv add --dev§. Hangi dosyaların ortaya çıktığına bak.
@sol
~~~bash
uv init gc-report && cd gc-report
uv add pandas
uv add --dev pytest
uv run pytest
~~~
§pyproject.toml§, §uv.lock§ ve §.python-version§'ı commit'le; §.venv/§'i §.gitignore§'a ekle.

@ex
§numpy~=1.26§ hangi aralığa izin verir, §numpy~=1.26.0§ hangisine?
@hint
§~=§ son bileşeni düşürür ve o aralıktaki her şeye izin verir.
@sol
§~=1.26§ §>=1.26, <2.0§ demektir. §~=1.26.0§ §>=1.26.0, <1.27§ demektir (sadece patch güncellemeleri).

@ex
Betiğin dizüstünde çalışıyor ama kümede farklı bir pandas sürümüyle hata veriyor. Ortamı Linux ve macOS (Apple Silicon) çalıştıran iki makinede de tekrarlanabilir yap.
@hint
Her platform için bir lock dosyası; conda-lock (veya pixi) ikisini birden oluşturabilir.
@sol
~~~bash
conda-lock -f environment.yml -p linux-64 -p osx-arm64
conda-lock install -n analysis conda-lock.yml
~~~
Saf Python projelerinde §uv.lock§ zaten platformlar arasıdır.

@ex
Terminalde, etkin bir ortamın içindeyken: kurulu pandas sürümünü yazdır, nereye kurulduğunu ve neye bağımlı olduğunu göster ve daha yeni sürümü olan paketleri listele.
@hint
§pip show§ sürümü, konumu ve gereksinimleri yazdırır. §pip list§'in bir §--outdated§ seçeneği var.
@sol
~~~bash
python -c "import pandas; print(pandas.__version__)"
python -m pip show pandas          # Version, Location, Requires
python -m pip list --outdated
~~~
Bir uv projesinde karşılıkları §uv pip show pandas§ ve §uv tree --outdated§'dır.

@ex
Matplotlib gerektiren tek dosyalık bir yardımcı betik istiyorsun, §plot_depth.py§, ama koca bir proje oluşturmadan. uv ile bağımlılığı betiğin içine kaydet ve çalıştır.
@hint
uv satır içi betik metadata'sını (PEP 723) destekler: §uv add --script FILE PACKAGE§ dosyanın en üstüne küçük bir §# /// script§ bloğu yazar.
@sol
~~~bash
uv add --script plot_depth.py matplotlib
head -6 plot_depth.py
# # /// script
# # requires-python = ">=3.12"
# # dependencies = [
# #     "matplotlib",
# # ]
# # ///
uv run plot_depth.py depth.txt
~~~
uv betiği her çalıştırdığında matplotlib içeren, önbelleğe alınmış geçici bir ortam oluşturur; paylaşmak için dosyanın kendisi yeterlidir.

@project
Bir Python projesini commit'lenmiş bir §uv.lock§ ile §pyproject.toml§ + uv'ye, araç ağırlıklı (samtools vb.) bir projeyi conda-lock veya pixi ile kilitli bir conda ortamına dönüştür. Her README'de ortamı yeniden oluşturan tek komutu yaz ve bunu temiz bir clone üzerinde test et.

@res docs | uv documentation | https://docs.astral.sh/uv/ | Projeler, lock dosyaları, Python sürümleri ve araçlar.
@res docs | Python Packaging Guide: dependency specifiers | https://packaging.python.org/en/latest/specifications/dependency-specifiers/ | Sürüm aralıklarının tam anlamı.
@res docs | Writing your pyproject.toml | https://packaging.python.org/en/latest/guides/writing-pyproject-toml/ | Resmi rehber.
@res docs | conda-lock | https://conda.github.io/conda-lock/ | conda için çok platformlu lock dosyaları.
@res docs | pixi | https://pixi.sh/latest/ | conda paketleri ve lock dosyalarıyla proje ortamları.
@res docs | PEP 723: inline script metadata | https://peps.python.org/pep-0723/ | Betiğin içine yazılan bağımlılıkların arkasındaki standart.
@res blog | Managing Python Projects With uv (Real Python) | https://realpython.com/python-uv/ | Eksiksiz bir uv projesinin adım adım anlatımı.
@res blog | Hypermodern Python (Claudio Jolowicz) | https://cjolowicz.github.io/posts/hypermodern-python-01-setup/ | Modern bir Python proje kurulumu üzerine makale dizisi; bazı araç seçimleri değişti, fikirler değişmedi.

@check venv oluşturuyor ve python -m pip ile kuruyorum
@check Bağımlılıkları pyproject.toml'de makul aralıklarla bildiriyorum
@check Paket eklemek için uv kullanıyor ve uv.lock'u commit'liyorum
@check ~= ve <,>= gibi sürüm belirteçlerini doğru okuyorum
@check Bir conda ortamını birden fazla platform için kilitliyorum
@check conda ve pip'i doğru sırayla karıştırıyorum
@check Kurulu ve güncel olmayan paketleri terminalden inceliyorum
@check Satır içi bağımlılıkları olan tek dosyalık betikleri §uv run§ ile çalıştırıyorum
`,

advanced: String.raw`
@time 5–7 sa
@goal Tekrarlanabilirliği işletim sistemi, araçlar, paketler ve veri seviyesinde tasarla
@goal Lock dosyaları, container'lar ve iş akışı seviyesindeki ortamlar arasında seçim yap
@goal Kendi paketini ve bir bioconda tarifini oluşturup yayınla
@goal Bağımlılık çakışmalarını ve bozuk ortamları ayıkla

## Tekrarlanabilirlik katmanları
¦ Katman ¦ Neyle sabitlenir ¦ Örnek
¦ işletim sistemi ve C kütüphaneleri ¦ container imajı ¦ §FROM ubuntu:24.04§ veya bir digest
¦ araçlar (samtools, STAR) ¦ conda lock, container ¦ §samtools=1.21=h50ea8bc_0§
¦ Python/R paketleri ¦ uv.lock, renv.lock, conda lock ¦ §pandas==2.2.3§
¦ senin kodun ¦ Git commit'i veya tag ¦ §v1.2.0§
¦ referans veri ¦ checksum'lar, sürümlü URL'ler ¦ GENCODE sürümü, §md5sum§
¦ rastgele tohumlar ve parametreler ¦ ayar dosyaları ¦ §params.yml§
Bir sonuç ancak her katman kaydedilmişse tekrarlanabilirdir. Lock dosyaları paketleri kapsar; **container**'lar işletim sistemi katmanını ekler (Container konusuna bak); Nextflow gibi iş akışı yöneticileri her adıma bir conda ortamı veya container bağlar.

## İş akışı adımı başına ortamlar
Pipeline'lar tek dev bir ortamdan kaçınır: her process küçük, özel bir ortam alır. Nextflow'da:
~~~groovy
process FASTQC {
    conda "bioconda::fastqc=0.12.1"
    container "quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0"
    // ...
}
~~~
Her bioconda paketi BioContainers'da (§quay.io/biocontainers§) otomatik olarak eşleşen bir container alır; böylece aynı sürüm conda, Docker veya Apptainer ile çalışabilir.

## Çakışmaları ayıklamak
~~~bash
mamba create -n test --dry-run python=3.12 tool-a tool-b   # kurmadan çözümü gör
mamba repoquery depends -n proj samtools                   # neye ihtiyacı var
mamba repoquery whoneeds -n proj htslib                    # kim ona ihtiyaç duyuyor
pip check                                                  # bozuk Python gereksinimleri
uv tree                                                    # bir uv projesinin bağımlılık ağacı
~~~
Sırasıyla stratejiler: gereksiz sabitlemeleri gevşet; çakışan araçları ayrı ortamlara böl; sorunlu araç için bir container kullan; son çare olarak bir container içinde kaynaktan derle.
!> "Bu sırayla kurarsam çalışıyor" tekrarlanabilir değildir. Bir ortam yalnızca elle yapılan adımlardan sonra çalışıyorsa, o adımları bir container tarifine veya lock dosyasına kaydet.

## Kendi kodunu yayınlamak
- **PyPI**: §uv build§ (veya §python -m build§) ile derle, §uv publish§ veya twine ile yükle. API token saklamak yerine GitHub Actions'tan **trusted publishing** kullan.
- **Bioconda**: bioconda-recipes repository'sine pull request ile bir tarif (§meta.yaml§ veya daha yeni §recipe.yaml§) ekle; CI onu derler ve container otomatik oluşturulur.
~~~yaml
# bir PyPI paketi için sadeleştirilmiş bioconda meta.yaml
package:
  name: seqtools
  version: "0.3.0"
source:
  url: https://pypi.io/packages/source/s/seqtools/seqtools-0.3.0.tar.gz
  sha256: <sha256 of the tarball>
build:
  noarch: python
  number: 0
  script: python -m pip install . --no-deps -vv
  run_exports:
    - {{ pin_subpackage("seqtools", max_pin="x.x") }}
requirements:
  host: [python >=3.10, pip, hatchling]
  run: [python >=3.10]
test:
  commands: [seqtools --help]
about:
  home: https://github.com/you/seqtools
  license: MIT
  summary: Small sequence utilities
~~~

## Temizlik
~~~bash
mamba clean --all          # önbellekteki paket arşivlerini sil (çoğu zaman GB'larca)
uv cache clean
du -sh ~/miniforge3/pkgs ~/.cache/uv
~~~
Kümelerde ortamları ve önbellekleri küçük bir home kotasına değil, bir proje veya scratch dosya sistemine koy: §conda config --add envs_dirs /project/me/envs§ ve §--add pkgs_dirs§.

@ex
İki araç aynı ortama kurulamıyor çünkü aynı kütüphanenin uyumsuz sürümlerine ihtiyaç duyuyorlar. Devam etmenin üç yolunu say.
@hint
Katmanlar halinde düşün: ortamlar, container'lar, pipeline adımları.
@sol
1. Her aracı kendi ortamına koy ve ayrı ayrı çağır (veya §conda run -n env tool§ ile).
2. Her aracın BioContainers imajını kullan.
3. Bir iş akışı yöneticisinde her process'e farklı bir ortam veya container bağla. Gereksiz bir sürüm sabitlemesini gevşetmek de sorunu çözebilir.

@ex
Birinin iki yıl sonra bir figürü yeniden üretebilmesi için tutacağın kaydı yaz.
@hint
Katmanlar tablosunu baştan sona geç.
@sol
Kodun Git tag'i; §uv.lock§ / conda lock dosyası; digest'iyle container imajı (§image@sha256:...§); sürüm numaraları ve checksum'larıyla referans genom ve anotasyon adları; parametre dosyası; rastgele tohum; tam komut; ve çalışma anında üretilen, araç sürümlerini listeleyen bir §versions.yml§.

@ex
Kümedeki home dizinin dolu. §du§, §~/miniforge3/pkgs§'nin 30 GB olduğunu gösteriyor. Şimdi düzelt ve bir dahaki sefere önle.
@hint
Önbelleği temizle; envs ve pkgs dizinlerini proje depolamasına taşı.
@sol
~~~bash
mamba clean --all -y
conda config --add pkgs_dirs /project/me/conda/pkgs
conda config --add envs_dirs /project/me/conda/envs
~~~

@ex
§proj§ ortamının **birebir** kopyasını (aynı paket build'leri) başka bir Linux makinesinde, sadece dosyalar ve terminal kullanarak oluştur.
@hint
§mamba list --explicit§ her paketin URL'sini yazar; böyle bir dosya §create --file§'a verilebilir. Sadece aynı platformda çalışır.
@sol
~~~bash
mamba list -n proj --explicit --md5 > proj-linux-64.txt
# dosyayı diğer makineye kopyala, sonra:
mamba create -n proj --file proj-linux-64.txt
~~~
Hiçbir çözücü çalışmaz: tam olarak aynı paketler indirilir ve checksum'ları doğrulanır. Birden fazla platform için conda-lock veya pixi kullan.

@ex
Bir GENCODE anotasyonu indirdin. Yayınlanan checksum dosyasına karşı doğrula ve sonucu tekrarlanabilirlik notların için kaydet; hepsini terminalden yap.
@hint
GENCODE indirmelerinin yanında bir §MD5SUMS§ dosyası yayınlar. §md5sum -c§ dosyaları böyle bir listeye karşı kontrol eder; §grep§ ihtiyacın olan satırı seçer.
@sol
~~~bash
wget https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_46/MD5SUMS
grep 'gencode.v46.annotation.gtf.gz' MD5SUMS | md5sum -c -
# gencode.v46.annotation.gtf.gz: OK
md5sum gencode.v46.annotation.gtf.gz >> data/CHECKSUMS.md5
~~~
Ensembl ise eski §sum§ komutuyla üretilmiş §CHECKSUMS§ dosyaları yayınlar; orada §sum FILE§ ile karşılaştır.

@project
§seqtools§'u (Python konusundan) bir GitHub Actions trusted-publishing iş akışıyla TestPyPI'a yayınla, sonra onun için bioconda tarzı bir tarif yaz ve §conda build§ veya §rattler-build§ ile yerelde test et. Bir analiz repository'sine yukarıdaki tablodaki altı katmanın hepsini kaydeden bir REPRODUCIBILITY.md ekle.

@res docs | Bioconda: contributing a recipe | https://bioconda.github.io/contributor/index.html | Yeni tarifler için iş akışı ve kurallar.
@res docs | BioContainers | https://biocontainers.pro/ | Her bioconda paketi için otomatik oluşturulan container'lar.
@res docs | Python Packaging Guide: publishing with GitHub Actions | https://packaging.python.org/en/latest/guides/publishing-package-distribution-releases-using-github-actions-ci-cd-workflows/ | Adım adım trusted publishing.
@res docs | conda-build documentation | https://docs.conda.io/projects/conda-build/en/stable/ | Tarifler ve derlemeler.
@res book | The Turing Way: reproducible environments | https://book.the-turing-way.org/reproducible-research/renv | Ortam araçlarının kavramları ve artı-eksileri.
@res paper | Bioconda: sustainable and comprehensive software distribution (Nature Methods, 2018) | https://doi.org/10.1038/s41592-018-0046-7 | Bioconda neden var ve nasıl çalışıyor.
@res paper | Ten Simple Rules for Reproducible Computational Research (PLOS Comp Biol, 2013) | https://doi.org/10.1371/journal.pcbi.1003285 | Kısa bir klasik; kuralların çoğu sürümleri kaydetmekle ilgili.
@res tool | rattler-build | https://rattler.build/latest/ | Yeni recipe.yaml conda tarif formatı için hızlı derleyici.

@check Tekrarlanabilirlik katmanlarını ve her birinin nasıl sabitlendiğini sayabiliyorum
@check Her pipeline adımına kendi ortamını veya container'ını veriyorum
@check Bir çakışmayı dry run ve bağımlılık sorgularıyla ayıklıyorum
@check Bir paketi derleyip (Test)PyPI'a yükledim
@check Bir conda tarifi yazdım ve yerelde test ettim
@check Kümelerde ortamları ve önbellekleri küçük home kotasının dışında tutuyorum
@check Bir ortamı explicit spec dosyasından birebir kopyalıyorum
@check Referans verinin checksum'larını terminalden doğrulayıp kaydediyorum
`
}
});
