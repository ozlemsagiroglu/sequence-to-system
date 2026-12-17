S2S.tr({
id: "containers",
title: "Container'lar: Docker ve Apptainer",
blurb: "Araçları ve bağımlılıklarını paketle; böylece bir analiz dizüstünde, paylaşılan bir kümede ve bulutta aynı şekilde çalışsın.",
tiers: {

beginner: String.raw`
@time 5–7 sa
@goal Image, container, registry ve tag kavramlarını açıkla
@goal Bir biyoinformatik aracını kurmadan, herkese açık bir container'dan çalıştır
@goal Verini bir container'a bağla (mount) ve sonuçları geri al
@goal Yaygın araçlar için güvenilir, sürümlü image'lar bul

## Container'ların çözdüğü sorun
"Benim makinemde çalışıyor" genellikle farklı bir araç sürümü, eksik bir kütüphane ya da farklı bir işletim sistemi demektir. Bir **container image** bir programı ihtiyaç duyduğu her şeyle birlikte paketler: kütüphaneler, sistem araçları, minimal bir Linux. Bir **container** bir image'ın çalışan kopyasıdır. Image'lar **registry**'lerde (Docker Hub, quay.io, GitHub Container Registry) durur ve §name:tag§ ile tanımlanır, örneğin §quay.io/biocontainers/samtools:1.21--h50ea8bc_0§.
¦ Terim ¦ Benzetme
¦ image ¦ dondurulmuş, salt okunur bir kurulum paketi
¦ container ¦ o image'ın çalışan bir örneği
¦ tag ¦ sürüm etiketi (§1.21§, §latest§)
¦ registry ¦ image'lar için uygulama mağazası
¦ volume / bind mount ¦ bilgisayarınla container arasında paylaşılan klasör

**Docker Desktop** (macOS/Windows; Windows'ta WSL 2 kullanır) ya da Docker Engine (Linux) kur. Kümeler genellikle root yetkisi gerektirmediği için bunun yerine **Apptainer** (eski adıyla Singularity) kullanır; bu konu orta seviyede işleniyor.

## Hiç kurmadığın bir aracı çalıştır
~~~bash
docker run --rm quay.io/biocontainers/samtools:1.21--h50ea8bc_0 samtools --version
~~~
§--rm§ container çıkınca onu siler. İlk çalıştırma image'ı indirir (pull); sonraki çalıştırmalar anında başlar.

## Dosyalarını içeri al, dışarı çıkar
Bir klasör bağlamadıkça container yalnızca kendi dosya sistemini görür:
~~~bash
docker run --rm \
  -v "$PWD":/data -w /data \
  -u "$(id -u)":"$(id -g)" \
  quay.io/biocontainers/samtools:1.21--h50ea8bc_0 \
  samtools flagstat sample.bam > sample.flagstat.txt
~~~
¦ Seçenek ¦ Anlamı
¦ §-v "$PWD":/data§ ¦ mevcut klasörü içeride §/data§ olarak bağla
¦ §-w /data§ ¦ o klasörde başla
¦ §-u "$(id -u)":"$(id -g)"§ ¦ kendi kullanıcın olarak çalış; çıktı dosyaları root'a ait olmasın
¦ §-it§ ¦ etkileşimli terminal (container içinde §bash§ için)
¦ §--platform linux/amd64§ ¦ Apple Silicon Mac'lerde Intel sürümünü zorla

!> Container içinde bağlı klasör dışına yazılan her şey container silinince kaybolur. Sonuçları her zaman bağlı yola yaz.

## İyi image'lar nerede bulunur
- **BioContainers** (quay.io/biocontainers): her Bioconda paketi için §version--build§ etiketli bir image.
- **Seqera Containers**: istediğin Conda/PyPI paket karışımından talep üzerine image oluşturur.
- Diller ve veritabanları için Docker Hub'daki resmi image'lar (§python:3.12-slim§, §postgres:16§).
§latest§ yerine belirli bir tag tercih et: §latest§ sessizce değişir ve tekrarlanabilirliği bozar.

## Günlük komutlar
~~~bash
docker images                 # bu makinedeki image'lar
docker ps -a                  # durmuş olanlar dahil container'lar
docker run --rm -it python:3.12-slim bash   # içeride etrafa bak
docker system df              # disk kullanımı
docker system prune           # durmuş container'ları ve sahipsiz image'ları sil
~~~

@ex
FastQC'yi kurmadan bir BioContainers image'ından §fastqc --version§ çalıştır.
@hint
Tag'i quay.io/biocontainers/fastqc ya da bioconda'da ara; sonra §docker run --rm <image> fastqc --version§.
@sol
~~~bash
docker run --rm quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0 fastqc --version
~~~

@ex
Bir aracı container'da çalıştırdın ve çıktı dosyası bilgisayarında yok. İki olası nedeni say.
@hint
Bağlamaları ve yolları düşün.
@sol
1. §-v§ ile hiçbir klasör bağlanmadı, bu yüzden dosya container içinde yazıldı ve onunla birlikte silindi. 2. Araç bağlı klasörün dışındaki bir yola yazdı (örneğin §/data/results§ yerine §/results§ gibi mutlak bir yol).

@ex
Mevcut klasörün §/work§ altında erişilebilir olduğu, bir container içinde etkileşimli bir Python 3.12 kabuğu aç.
@hint
§-it§, §-v§, §-w§ ve §python:3.12-slim§ image'ı.
@sol
~~~bash
docker run --rm -it -v "$PWD":/work -w /work python:3.12-slim python
~~~

@ex
Terminalde: sabitlenmiş samtools image'ını çek, boyutunu göster, bir kez çalıştır, sonra image'ı sil ve gittiğini doğrula.
@hint
§docker pull§, §docker images <name>§, §docker rmi§.
@sol
~~~bash
img=quay.io/biocontainers/samtools:1.21--h50ea8bc_0
docker pull "$img"
docker images quay.io/biocontainers/samtools     # SIZE sütunu
docker run --rm "$img" samtools --version | head -1
docker rmi "$img"
docker images quay.io/biocontainers/samtools     # artık boş liste
~~~

@ex
BAM dosyaların mevcut klasör altındaki §data/§ içinde. §data/S01.bam§'deki hizalanmış okumaları bir container'daki samtools ile say ve sayıyı bilgisayarında §results/S01.mapped.txt§ dosyasına kaydet.
@hint
Mevcut klasörü bağla, çalışma klasörünü ayarla ve §samtools view -c -F 4§ kullan (flag 4 = hizalanmamış). Yönlendirmeyi container içinde ya da dışında yapabilirsin: yol bağlıysa ikisi de çalışır.
@sol
~~~bash
mkdir -p results
docker run --rm -v "$PWD":/data -w /data -u "$(id -u)":"$(id -g)" \
  quay.io/biocontainers/samtools:1.21--h50ea8bc_0 \
  samtools view -c -F 4 data/S01.bam > results/S01.mapped.txt
cat results/S01.mapped.txt
~~~
Burada §>§ yönlendirmesini senin kendi kabuğun yapar, bu yüzden dosya doğrudan bilgisayarına yazılır.

@project
Bir FASTQ klasörü üzerinde FastQC'yi ve ardından MultiQC'yi yalnızca container'larla (yerel kurulum olmadan), sabitlenmiş image tag'leri ve §-u§ seçeneğiyle çalıştıran bir §run_qc.sh§ yaz. Hangi image'ları ve tag'leri kullandığını ve onları nerede bulduğunu bir README'de not et.

@res course | Docker getting started | https://docs.docker.com/get-started/ | Resmi giriş: image'lar, container'lar, volume'lar.
@res course | Reproducible computational environments using containers (Carpentries) | https://carpentries-incubator.github.io/docker-introduction/ | Araştırmacılara yönelik ders.
@res tool | BioContainers | https://biocontainers.pro/ | Biyoinformatik araçları için image ara.
@res tool | Seqera Containers | https://seqera.io/containers/ | Conda ya da PyPI paketlerinden saniyeler içinde image oluştur.
@res docs | docker run reference | https://docs.docker.com/reference/cli/docker/container/run/ | docker run'ın tüm seçenekleri.
@res video | Docker Tutorial for Beginners (TechWorld with Nana) | https://www.youtube.com/watch?v=3c-iBn73dDE | Üç saatlik tam kurs; şimdilik ilk saati izle.
@res book | Docker Deep Dive (Nigel Poulton) | https://nigelpoulton.com/books/ | Docker kavramları üzerine anlaşılır, düzenli güncellenen kitap.
@res paper | Recommendations for packaging and containerizing bioinformatics software (2018) | https://doi.org/10.12688/f1000research.15140.2 | BioContainers ve Bioconda'nın birbirine nasıl oturduğu.

@check Image, container, tag ve registry'yi açıklayabiliyorum
@check Bir aracı sabitlenmiş bir BioContainers image'ından çalıştırıyorum
@check Veriyi §-v§ ile bağlıyorum ve çıktı dosyaları bana ait oluyor
@check Etrafa bakmak için bir container içinde kabuk açıyorum
@check Analiz işlerinde §latest§ tag'lerinden kaçınıyorum
@check Kullanılmayan image'ları ve container'ları temizliyorum
@check Image çekme, listeleme ve silme komutlarını bakmadan terminalden kullanıyorum
`,

intermediate: String.raw`
@time 7–9 sa
@goal Kendi betiklerin ve bağımlılıkları için bir Dockerfile yaz
@goal Derlemeleri hızlı ve image'ları küçük tutmak için katman önbelleğini ve .dockerignore'u kullan
@goal Image'ları GitHub Container Registry'ye gönder
@goal Aynı image'ı bir kümede Apptainer ile çalıştır

## İlk Dockerfile'ın
~~~dockerfile
FROM python:3.12-slim

# sistem paketleri: tek katman, apt önbelleğini temizle
RUN apt-get update \
 && apt-get install -y --no-install-recommends procps \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/
ENTRYPOINT ["python", "-m", "src.qc_summary"]
~~~
~~~bash
docker build -t qc-summary:0.1.0 .
docker run --rm -v "$PWD":/data qc-summary:0.1.0 /data/counts.tsv
~~~
§procps§, Nextflow'un container içinde görev metriklerini toplamak için ihtiyaç duyduğu §ps§ komutunu sağlar; slim image'larda genellikle yoktur.

## Katmanlar ve önbellek nasıl çalışır
Her talimat bir katman oluşturur. Yeniden derlediğinde Docker, girdileri değişen ilk talimata kadar katmanları yeniden kullanır. Talimatları en az değişenden en sık değişene doğru sırala:
¦ Sıra ¦ Talimat ¦ Ne zaman değişir
¦ 1 ¦ §FROM§ temel image ¦ nadiren
¦ 2 ¦ sistem paketleri ¦ nadiren
¦ 3 ¦ §COPY requirements.txt§ + kurulum ¦ bağımlılıklar değişince
¦ 4 ¦ §COPY src/§ ¦ her kod düzenlemesinde
Bağımlılıkları kurmadan önce tüm projeyi kopyalamak, her kod değişikliğinde tam yeniden kuruluma yol açar.

Büyük ya da gizli dosyaların derlemeye hiç ulaşmaması için bir §.dockerignore§ ekle:
~~~text
.git
data/
results/
work/
*.fastq.gz
.env
~~~

## Image içinde Conda ortamları
Biyoinformatik araç setleri için micromamba ve bir ortam dosyasından derle:
~~~dockerfile
FROM mambaorg/micromamba:2-debian12-slim
COPY --chown=$MAMBA_USER:$MAMBA_USER environment.yml /tmp/env.yml
RUN micromamba install -y -n base -f /tmp/env.yml && micromamba clean -a -y
~~~
§environment.yml§'de sürümleri sabitle (§samtools=1.21§) ya da bir lock dosyası kullan; böylece aynı Dockerfile gelecek yıl da aynı image'ı üretir.

## Image'ları GHCR'de paylaş
~~~bash
echo "$GITHUB_TOKEN" | docker login ghcr.io -u <username> --password-stdin
docker tag qc-summary:0.1.0 ghcr.io/<username>/qc-summary:0.1.0
docker push ghcr.io/<username>/qc-summary:0.1.0
~~~
Token'ın §write:packages§ yetkisine ihtiyacı var. Başkalarının (ya da bir kümenin) giriş yapmadan çekmesi gerekiyorsa paketi GitHub ayarlarından herkese açık yap.

!> Bir Dockerfile'a asla şifre, API anahtarı ya da token koyma ve bir §.env§ dosyasını image'a kopyalama. Image'ı çeken herkes, sonraki katmanlarda silinmiş dosyalar dahil her katmanı okuyabilir.

## Kümelerde Apptainer
Apptainer senin kullanıcınla çalışır, home klasörünü otomatik bağlar ve Docker image'larını tek bir §.sif§ dosyasına çevirir:
~~~bash
apptainer pull qc.sif docker://ghcr.io/<username>/qc-summary:0.1.0
apptainer exec qc.sif python -m src.qc_summary counts.tsv
apptainer exec --bind /scratch/$USER:/scratch qc.sif ls /scratch
apptainer shell qc.sif          # etkileşimli kabuk
~~~
¦ Docker ¦ Apptainer
¦ §docker run image cmd§ ¦ §apptainer exec image.sif cmd§
¦ §-v host:container§ ¦ §--bind host:container§ (home ve mevcut klasör varsayılan olarak bağlı)
¦ varsayılan olarak root çalışır ¦ senin kullanıcınla çalışır
¦ image'lar bir daemon'ın deposunda ¦ image'lar düz §.sif§ dosyaları
§APPTAINER_CACHEDIR§'i büyük bir diske ayarla; home klasöründeki varsayılan konum kotaları hızla doldurur.

@ex
Bu Dockerfile her kod değişikliğinden sonra tüm paketleri yeniden kuruyor. Sırayı düzelt: §FROM python:3.12-slim§ / §COPY . /app§ / §RUN pip install -r /app/requirements.txt§.
@hint
Önce yalnızca requirements dosyasını kopyala.
@sol
~~~dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
~~~

@ex
Image'ın 2.3 GB. Kontrol edilecek üç şeyi say.
@hint
Temel image, paket önbellekleri, build context.
@sol
1. Temel image: tam bir dağıtım yerine §-slim§ ya da micromamba tabanı kullan. 2. Önbellekler: aynı §RUN§ satırında pip için §--no-cache-dir§, §rm -rf /var/lib/apt/lists/*§, §micromamba clean -a -y§. 3. Build context: eksik bir §.dockerignore§ veriyi, §.git§'i ya da §work/§'ü image'a kopyalayabilir. Katmanları §docker history <image>§ ile incele.

@ex
GHCR image'ını bir kümede, §/scratch/$USER/proj§ içindeki veri §/data§ altında erişilebilir olacak şekilde çalıştır.
@hint
§apptainer pull§, sonra §exec --bind§.
@sol
~~~bash
apptainer pull qc.sif docker://ghcr.io/<username>/qc-summary:0.1.0
apptainer exec --bind /scratch/$USER/proj:/data qc.sif \
  python -m src.qc_summary /data/counts.tsv
~~~

@ex
Terminalden image'ının en büyük üç katmanını ve her birini oluşturan talimatı bul.
@hint
§docker history§ §--human=false§ (bayt cinsinden boyut), §--no-trunc§ ve bir §--format§ şablonu kabul eder.
@sol
~~~bash
docker history --human=false --no-trunc \
  --format '{{.Size}}\t{{.CreatedBy}}' qc-summary:0.1.0 \
  | sort -nr | head -3
~~~
Olağan şüpheliler önbelleği temizlenmeyen bir paket kurulumu ya da veriyi de içeri çeken bir §COPY . .§'dir.

@ex
Dockerfile'ını hadolint ile (kendi container'ından çalıştırarak) denetle, sonra iki tipik uyarıyı düzelt: sabitlenmemiş apt paketleri ve pip önbelleği.
@hint
hadolint Dockerfile'ı standart girdiden okur: §docker run --rm -i hadolint/hadolint < Dockerfile§. DL3008 kuralı apt sürüm sabitlemesi ister; DL3042 §--no-cache-dir§ ister.
@sol
~~~bash
docker run --rm -i hadolint/hadolint < Dockerfile
~~~
~~~dockerfile
# tam sürümü şununla bul: apt-cache policy procps (temel image içinde)
RUN apt-get update \
 && apt-get install -y --no-install-recommends procps=2:4.0.2-3 \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir -r requirements.txt
~~~
Yukarıdaki sürüm dizesi bir örnek; kendi temel image'ın için §apt-cache policy§'nin bildirdiğini kullan. hadolint hiçbir şey yazdırmayana kadar yeniden çalıştır.

@project
QC özet betiğini container'a koy: önbelleğe alınmış bağımlılık katmanı olan bir Dockerfile, §.dockerignore§, sabitlenmiş sürümler, bir §--help§ giriş noktası. Bir sürüm tag'iyle GHCR'ye gönder, sonra Apptainer ile çalıştır (bir kümede ya da WSL/Linux içinde Apptainer ile) ve iki komutu da README'de belgele.

@res docs | Dockerfile reference | https://docs.docker.com/reference/dockerfile/ | Her talimatın açıklaması.
@res docs | Docker build best practices | https://docs.docker.com/build/building/best-practices/ | Önbellek, küçük image'lar, sabitleme.
@res docs | Working with the GitHub Container registry | https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry | Giriş, push, görünürlük.
@res docs | Apptainer user guide | https://apptainer.org/docs/user/latest/ | pull, exec, bind ve definition dosyaları.
@res docs | micromamba Docker images | https://micromamba-docker.readthedocs.io/en/latest/ | Container'larda Conda ortamları.
@res video | Container solution for HPC: Singularity/Apptainer (CECI) | https://www.youtube.com/watch?v=9015kJyMBcw | Kümelerde Apptainer'ı bir HPC ekibi anlatıyor.
@res paper | Ten simple rules for writing Dockerfiles for reproducible data science (2020) | https://doi.org/10.1371/journal.pcbi.1008316 | Kısa, pratik ve araştırma odaklı.
@res tool | hadolint | https://github.com/hadolint/hadolint | Her kural için açıklaması olan Dockerfile denetleyicisi.

@check Bağımlılıkları koddan önce önbelleğe alan bir Dockerfile yazdım
@check .dockerignore kullanıyorum ve gizli bilgileri image'ların dışında tutuyorum
@check Temel image'ın ve paketlerin sürümlerini sabitledim
@check GHCR'ye sürümlü bir image gönderdim
@check Aynı image'ı Apptainer ile --bind kullanarak çalıştırdım
@check Apptainer'ın image'ları nerede önbelleğe aldığını ve bunu nasıl taşıyacağımı biliyorum
@check Büyük katmanları §docker history§ ile buluyorum
@check Dockerfile'larım hadolint'ten geçiyor
`,

advanced: String.raw`
@time 8–10 sa
@goal Multi-stage build ve root olmayan bir kullanıcıyla küçük, güvenli image'lar oluştur
@goal Çok mimarili image'lar derle ve onları digest ile sabitle
@goal Derlemeleri ve güvenlik açığı taramalarını GitHub Actions'ta otomatikleştir
@goal Container'ları Nextflow pipeline'ları içinde doğru kullan
@goal Docker yoksa bir Apptainer definition dosyası yaz

## Multi-stage build'ler
Ağır bir aşamada derle ya da kur, sonuçları yalnızca ince bir aşamaya kopyala:
~~~dockerfile
FROM python:3.12 AS build
WORKDIR /src
COPY pyproject.toml .
COPY src/ src/
RUN pip wheel --no-cache-dir --wheel-dir /wheels .

FROM python:3.12-slim
RUN useradd --create-home --uid 1000 app
COPY --from=build /wheels /wheels
RUN pip install --no-cache-dir /wheels/* && rm -rf /wheels
USER app
ENTRYPOINT ["qc-summary"]
~~~
Derleyiciler ve başlık dosyaları ilk aşamada kalır. §USER app§, ele geçirilmiş bir sürecin container içinde root olmaması demektir.

## Tekrarlanabilirlik: tag ve digest
Bir tag yeni bir image'a taşınabilir; bir **digest** (§sha256:…§) taşınamaz. Yayınlanan analizler için digest'i kaydet ya da sabitle:
~~~bash
docker buildx imagetools inspect python:3.12-slim   # digest'i gösterir
# FROM python:3.12-slim@sha256:<digest>
~~~
Dependabot ya da Renovate gibi araçlar sabitlenmiş digest'leri pull request'lerle güncelleyebilir; yani sabitlemek hiç güncellememek demek değildir.

## Çok mimarili image'lar
Apple Silicon dizüstüler ve birçok bulut makinesi ARM'dir; çoğu küme x86'dır. İkisini de derle:
~~~bash
docker buildx create --use
docker buildx build --platform linux/amd64,linux/arm64 \
  -t ghcr.io/<username>/qc-summary:0.2.0 --push .
~~~

## CI'da derle, tara ve gönder
~~~yaml
# .github/workflows/image.yml
name: image
on:
  push:
    tags: ["v*"]
permissions:
  contents: read
  packages: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: $\{{ github.actor }}
          password: $\{{ secrets.GITHUB_TOKEN }}
      - uses: docker/metadata-action@v5
        id: meta
        with:
          images: ghcr.io/$\{{ github.repository }}
      - uses: docker/build-push-action@v6
        with:
          push: true
          tags: $\{{ steps.meta.outputs.tags }}
          platforms: linux/amd64,linux/arm64
~~~
Kritik açıklarda işi başarısız kılan bir tarayıcı adımı ekle (örneğin Trivy ya da Docker Scout). Her action'ın güncel ana sürümünü GitHub sayfasından kontrol et.

## Nextflow'da container'lar
~~~groovy
process SAMTOOLS_FLAGSTAT {
    container 'quay.io/biocontainers/samtools:1.21--h50ea8bc_0'

    input:
    tuple val(meta), path(bam)

    output:
    tuple val(meta), path("*.flagstat")

    script:
    """
    samtools flagstat $\{bam} > $\{meta.id}.flagstat
    """
}
~~~
¦ Ayar ¦ Nerede ¦ Etkisi
¦ §docker.enabled = true§ ¦ config / §-profile docker§ ¦ her görevi Docker'da çalıştır
¦ §apptainer.enabled = true§ ¦ config ¦ Apptainer ile çalıştır (bir kez çeker ve dönüştürür)
¦ §apptainer.cacheDir§ ya da §NXF_APPTAINER_CACHEDIR§ ¦ config / ortam ¦ §.sif§ dosyaları için ortak klasör
¦ §docker.runOptions = '-u $(id -u):$(id -g)'§ ¦ config ¦ dosyalar sana ait olur
¦ §wave.enabled = true§ ¦ config ¦ Wave, bir modülün Conda ortamından anında container oluşturur
Process başına bir container (tek araç, sabitlenmiş) dev bir image'dan iyidir: daha küçük indirmeler, bağımsız güncellemeler ve nf-core modül image'larını yeniden kullanabilirsin.

!> Nextflow'un image içinde §bash§ ve §ps§'e ihtiyacı var. Çok minimal image'lar (distroless, bazı Alpine derlemeleri) görevlerin kafa karıştırıcı hatalarla başarısız olmasına ya da metriklerin eksik kalmasına yol açar.

## Apptainer definition dosyaları
~~~text
Bootstrap: docker
From: mambaorg/micromamba:2-debian12-slim

%files
    environment.yml /opt/env.yml

%post
    micromamba install -y -n base -f /opt/env.yml
    micromamba clean -a -y

%environment
    export PATH=/opt/conda/bin:$PATH

%runscript
    exec qc-summary "$@"
~~~
§apptainer build qc.sif qc.def§ ile derle (root ya da birçok kümenin izin verdiği §--fakeroot§ gerekir). Docker image'larını CI'da derleyip çekmeyi tercih et; definition dosyalarını bunu yapamadığında kullan.

@ex
Bir Dockerfile'ı, son image UID 1000'e sahip root olmayan bir kullanıcıyla çalışacak ve yine de §/app/output§'a yazabilecek şekilde değiştir.
@hint
§USER§'dan önce §useradd§, §mkdir§ ve §chown§.
@sol
~~~dockerfile
RUN useradd --create-home --uid 1000 app \
 && mkdir -p /app/output && chown app:app /app/output
USER app
~~~

@ex
Bir meslektaşın pipeline'ı 2024'te §samtools:latest§ kullanmış ve sonuçlar şimdi farklı. Gelecekteki çalıştırmaları nasıl tekrarlanabilir yaparsın ve eski sürümü nasıl geri getirebilirsin?
@hint
Tag ve digest farkı, çalıştırma kayıtları.
@sol
Pipeline'da sürümlü bir tag ya da daha iyisi bir digest sabitle. Eski image'ı geri getirmek için digest'i Nextflow'un §.nextflow.log§ / trace dosyasında ya da ilk çalıştırmanın execution report'unda veya Apptainer önbelleğinde (§.sif§ dosyaları image'ı saklar) ara; registry hâlâ tutuyorsa §@sha256:§ digest'iyle çek.

@ex
Nextflow görevlerin özel bir image içinde "ps: command not found" uyarıları veriyor ve metrikler eksik. Düzelt.
@hint
Debian'da §ps§'i hangi paket sağlar?
@sol
Image'a §procps§ ekle: §RUN apt-get update && apt-get install -y --no-install-recommends procps && rm -rf /var/lib/apt/lists/*§. Sonra yeniden derle ve tag'i artır.

@ex
Terminalde §ghcr.io/<username>/qc-summary:0.2.0§ olarak gönderdiğin image'ın digest'ini bul ve aracı tag yerine digest ile çalıştır.
@hint
Çektikten sonra §docker inspect --format '{{index .RepoDigests 0}}' <image>§ §name@sha256:…§ yazdırır. §docker buildx imagetools inspect§ çekmeden gösterir.
@sol
~~~bash
img=ghcr.io/<username>/qc-summary:0.2.0
docker pull "$img"
ref=$(docker inspect --format '{{index .RepoDigests 0}}' "$img")
echo "$ref"                       # ghcr.io/<username>/qc-summary@sha256:...
docker run --rm "$ref" --help
~~~
§$ref§'i analiz notlarına ya da Nextflow config'ine kaydet; tam olarak bu baytları tanımlar.

@ex
Image'ını Trivy'nin container'ıyla, kritik bir açık bulunduğunda komut hatayla çıkacak şekilde tara ve çıkış kodunu yazdır.
@hint
Trivy'nin yerel bir image'ı okumak için Docker daemon'ına erişmesi gerekir (§-v /var/run/docker.sock:/var/run/docker.sock§). Seçenekler: §--severity CRITICAL --exit-code 1§.
@sol
~~~bash
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
  aquasec/trivy image --severity CRITICAL --exit-code 1 qc-summary:0.2.0   # gerçek kullanımda bir Trivy tag'i sabitle
echo "exit code: $?"              # 0 = kritik bulgu yok, 1 = bulgu var
~~~
Bir CI işini başarısız kılan da aynı çıkış kodudur. Bulguları temel image'ı ya da etkilenen paketi güncelleyerek düzelt, sonra yeniden tara.

@project
QC aracı image'ını bir sürüm sürecine dönüştür: multi-stage build, root olmayan kullanıcı, digest ile sabitlenmiş temel image, sürüm tag'lerinde GitHub Actions'ta çok mimarili derleme, kritik sorunlarda başarısız olan bir Trivy taraması ve yayınlanan image'ı kullanan bir Nextflow modülü. README'de Docker, Apptainer ve Nextflow ile nasıl çalıştırılacağını belgele.

@res docs | Multi-stage builds | https://docs.docker.com/build/building/multi-stage/ | Desenlerle resmi rehber.
@res docs | Multi-platform builds | https://docs.docker.com/build/building/multi-platform/ | buildx ve QEMU'nun açıklaması.
@res docs | Nextflow containers | https://www.nextflow.io/docs/latest/container.html | Docker, Apptainer, Wave ayarları.
@res tool | Trivy | https://trivy.dev/ | Image'lar ve repolar için açık kaynak tarayıcı.
@res docs | Apptainer definition files | https://apptainer.org/docs/user/latest/definition_files.html | Bir .def dosyasının her bölümü.
@res video | Complete Docker Course: from beginner to pro (DevOps Directive) | https://www.youtube.com/watch?v=RqTEHSBrYFw | Sonraki bölümler multi-stage build, güvenlik ve CI'ı kapsıyor.
@res docs | OWASP Docker Security Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html | Container sıkılaştırma kuralları kontrol listesi.
@res blog | 10 Docker image security best practices (Snyk) | https://snyk.io/blog/10-docker-image-security-best-practices/ | Örnekli pratik açıklamalar.

@check Multi-stage build ve root olmayan kullanıcı kullanıyorum
@check Bir image digest'ini bulup sabitleyebiliyorum
@check buildx ile çok mimarili image'lar derliyorum
@check CI, sürüm tag'lerinde image'ımı derliyor, tarıyor ve gönderiyor
@check Nextflow process'lerimin her biri tek bir sabitlenmiş araç container'ı kullanıyor
@check Bir Apptainer definition dosyası yazıp derleyebiliyorum
@check Bir image'ı terminalden digest ile çalıştırıyorum
@check Image'ları yerelde Trivy ile tarıyorum ve çıkış kodunu anlıyorum
`
}
});
