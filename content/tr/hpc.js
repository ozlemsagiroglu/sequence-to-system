S2S.tr({
id: "hpc",
title: "HPC ve SLURM",
blurb: "Paylaşılan bir kümeyi doğru kullan: batch işleri gönder, doğru kaynakları iste, yüzlerce örneği job array'lerle çalıştır ve scheduler'ı Nextflow'a yönettir.",
tiers: {

beginner: String.raw`
@time 5–7 sa
@goal Login node, compute node, partition ve scheduler kavramlarını açıkla
@goal Yazılımı environment module'leriyle yükle
@goal sbatch ile bir batch betiği yaz ve gönder
@goal İşleri izle, iptal et ve incele
@goal Veri ve geçici dosyalar için doğru dosya sistemini seç

## Bir küme nasıl düzenlenir
Herkesin paylaştığı bir **login node**'a giriş yaparsın (§ssh user@cluster§). Asıl iş, **scheduler**'dan (çoğu akademik kümede SLURM) isteyerek aldığın **compute node**'larda çalışır. Node'lar farklı sınırları olan **partition**'lara (kuyruklara) ayrılır, örneğin §short§ (≤ 4 sa), §long§, §gpu§, §bigmem§.

!> Login node'da asla ağır iş çalıştırma (hizalama, büyük Python işleri, yüzlerce dosyayı açmak). Bu diğer herkesi yavaşlatır; yöneticiler sürecini sonlandırabilir ya da hesabını askıya alabilir.

## Tipik dosya sistemleri
¦ Konum ¦ Tipik kullanım ¦ Notlar
¦ §$HOME§ ¦ betikler, config'ler ¦ küçük kota, yedekli
¦ proje / grup alanı ¦ ham veri, nihai sonuçlar ¦ daha büyük, bazen yedekli
¦ §/scratch§ ¦ ara dosyalar, Nextflow §work/§ ¦ hızlı ve büyük, yedekli **değil**, genellikle N gün sonra silinir
¦ node üzerindeki §$TMPDIR§ ¦ bir iş sırasındaki geçici dosyalar ¦ iş bitince silinir
Adlar kümeden kümeye değişir: önce kümenin dokümantasyon sayfasını oku. Kotanı kümenin verdiği komutla kontrol et (çoğunlukla §quota -s§ ya da klasörde §df -h§).

## Module'lerle yazılım
~~~bash
module avail                 # neler kurulu
module spider samtools       # arama (Lmod kümeleri)
module load samtools/1.21    # sürümü sabitle
module list                  # neler yüklü
module purge                 # her şeyi kaldır
~~~
Bir araç eksikse root yetkisi istemek yerine bir container (Apptainer) ya da proje alanındaki bir conda ortamı kullan.

## İlk batch betiğin
~~~bash
#!/bin/bash
#SBATCH --job-name=flagstat
#SBATCH --partition=short
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=01:00:00
#SBATCH --output=logs/%x_%j.out
#SBATCH --error=logs/%x_%j.err

set -euo pipefail
module purge
module load samtools/1.21

samtools flagstat -@ "$SLURM_CPUS_PER_TASK" data/sample.bam > results/sample.flagstat.txt
~~~
~~~bash
mkdir -p logs results       # SLURM log klasörünü senin için oluşturmaz
sbatch flagstat.sh          # şunu yazdırır: Submitted batch job 123456
~~~
Log dosya adlarında §%x§ iş adı, §%j§ iş kimliğidir. §#SBATCH§ satırları ilk komuttan önce gelmelidir.

## İşleri izlemek
¦ Komut ¦ Ne gösterir
¦ §squeue --me§ ¦ bekleyen (PD) ve çalışan (R) işlerin
¦ §scancel 123456§ ¦ bir işi iptal et (§scancel -u $USER§ hepsini iptal eder)
¦ §sacct -j 123456 --format=JobID,State,Elapsed,MaxRSS,ExitCode§ ¦ iş bittikten sonra ne olduğu
¦ §seff 123456§ ¦ CPU ve bellek verimliliği özeti (kuruluysa)
¦ §sinfo§ ¦ partition'lar ve durumları
¦ §srun --pty --cpus-per-task=2 --mem=4G --time=01:00:00 bash§ ¦ bir compute node'da etkileşimli kabuk

@ex
8 çekirdek, 32 GB bellek ve 6 saat gerektiren, log'ları iş adıyla §logs/§ içine yazan bir iş için §#SBATCH§ başlığını yaz.
@hint
§--cpus-per-task§, §--mem§, SS:DD:ss biçiminde §--time§, §%x_%j§.
@sol
~~~bash
#!/bin/bash
#SBATCH --job-name=align
#SBATCH --cpus-per-task=8
#SBATCH --mem=32G
#SBATCH --time=06:00:00
#SBATCH --output=logs/%x_%j.out
#SBATCH --error=logs/%x_%j.err
~~~

@ex
İşin saniyeler içinde bitti ve hiçbir çıktı oluşmadı. Sırasıyla neyi kontrol edersin?
@hint
Önce log'lar, sonra accounting.
@sol
1. Bir hata mesajı için §.err§ log'u (eksik module, yazım hatası, dosya bulunamadı). 2. §logs/§ klasörünün var olup olmadığı: yoksa SLURM log yazamaz ve iş sessizce başarısız olabilir. 3. Durum ve çıkış kodu için §sacct -j <id>§ (örneğin §1:0§ ile §FAILED§ ya da §OUT_OF_MEMORY§).

@ex
Bir compute node'da 2 çekirdekle 30 dakikalık etkileşimli bir oturum aç ve kaç çekirdek aldığını kontrol et.
@hint
§srun --pty§ ... §bash§, sonra §nproc§ ya da §echo $SLURM_CPUS_PER_TASK§.
@sol
~~~bash
srun --pty --cpus-per-task=2 --mem=4G --time=00:30:00 bash
nproc
~~~

@ex
Terminalden her partition'ı zaman sınırı, node sayısı, node başına CPU ve bellekle listele; sonra bu sabahtan beri gönderdiğin tüm işleri durumları ve çalışma süreleriyle listele.
@hint
§sinfo -o§ bir biçim dizesi alır (§%P§ partition, §%l§ zaman sınırı, §%D§ node sayısı, §%c§ CPU, §%m§ bellek). §sacct -S§ başlangıç tarihini ayarlar.
@sol
~~~bash
sinfo -o "%P %l %D %c %m"
sacct -S "$(date +%F)" --format=JobID,JobName,Partition,State,Elapsed,ExitCode
~~~

@ex
Sonuçların kümede §/project/mylab/$USER/results/§ içinde. Dizüstünün terminalinden, önce neyin kopyalanacağını önizleyip, bunları devam ettirilebilir şekilde ve ilerlemeyi göstererek eve kopyala. Sonra kümedeki home klasörünün ne kadar yer kapladığını kontrol et.
@hint
Önce §--dry-run§ ile §rsync -avP§; sondaki eğik çizgiye dikkat. §rsync§'i dizüstünde çalıştır; uzakta tek bir komut çalıştırmak için §ssh cluster 'komut'§.
@sol
~~~bash
rsync -avP --dry-run user@cluster:/project/mylab/user/results/ ./results/
rsync -avP user@cluster:/project/mylab/user/results/ ./results/
ssh user@cluster 'du -sh ~'
~~~
§user§ ve §cluster§'ı kendi bilgilerinle (ya da §~/.ssh/config§'teki bir §Host§ takma adıyla) değiştir. Uzak yolu tam yaz: §$USER§'ı dizüstünün kabuğu genişletir ve oradaki kullanıcı adı farklı olabilir.

@project
Kümende (ya da bir Carpentries kursunda kullanılan ücretsiz bir eğitim kümesinde), bir örnek üzerinde bir module ya da Apptainer image'ı ile FastQC çalıştıran, log'ları §logs/§'a, sonuçları proje alanına ve geçici dosyaları §$TMPDIR§'a yazan bir batch betiği yaz. Bir §cluster-notes.md§ dosyasına şunları kaydet: partition'lar ve zaman sınırları, scratch'in yeri ve silme politikası, kotan.

@res course | HPC Carpentry: Introduction to HPC | https://hpc-carpentry.github.io/hpc-intro/ | İş planlama, module'ler ve dosya aktarımı üzerine uygulamalı ders.
@res docs | SLURM quick start | https://slurm.schedmd.com/quickstart.html | Komutlara resmi genel bakış.
@res docs | sbatch manual | https://slurm.schedmd.com/sbatch.html | Tüm seçenekler ve dosya adı desenleri.
@res docs | Lmod user guide | https://lmod.readthedocs.io/en/latest/010_user.html | module spider, load ve koleksiyon kaydetme.
@res docs | HPC Wiki: SLURM | https://hpc-wiki.info/hpc/SLURM | Net, üreticiden bağımsız açıklamalar.
@res video | Slurm Basics (University of Utah CHPC) | https://www.youtube.com/watch?v=49DzPT9HFJM | Bir küme ekibi sbatch, squeue ve sacct'i adım adım anlatıyor.
@res book | The Art of HPC (Victor Eijkhout) | https://theartofhpc.com/ | Paralel bilgisayarların nasıl çalıştığı üzerine ücretsiz ders kitapları; giriş bölümlerini oku.
@res docs | SLURM command summary (PDF) | https://slurm.schedmd.com/pdfs/summary.pdf | İki sayfalık kopya kâğıdı: yazdır.

@check Hangi işin login node'a, hangisinin compute node'a ait olduğunu biliyorum
@check Kümemde home, proje ve scratch'in nerede olduğunu ve sınırlarını biliyorum
@check Sabitlenmiş yazılım sürümlerini module'lerle yüklüyorum
@check Doğru kaynak istekleriyle bir batch betiği gönderiyorum
@check İşleri izliyorum, iptal ediyorum ve sacct çıktısını okuyorum
@check Test için etkileşimli bir oturum başlatıyorum
@check Partition'ları ve iş geçmişimi sinfo ve sacct biçim dizeleriyle kontrol ediyorum
@check Dizüstü ile küme arasında veriyi terminalden rsync ile taşıyorum
`,

intermediate: String.raw`
@time 6–8 sa
@goal Bir betiği birçok örnek üzerinde job array'lerle çalıştır
@goal Kaynak isteklerini gerçek kullanım verisine göre boyutlandır
@goal İşleri bağımlılıklarla zincirle
@goal İşlerde node'a yerel geçici depolama ve container kullan

## Job array'ler: tek betik, çok örnek
~~~bash
#!/bin/bash
#SBATCH --job-name=fastp
#SBATCH --array=1-48%10
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=02:00:00
#SBATCH --output=logs/%x_%A_%a.out

set -euo pipefail
sample=$(sed -n "$\{SLURM_ARRAY_TASK_ID}p" samples.txt)
echo "task $\{SLURM_ARRAY_TASK_ID}: $\{sample}"

apptainer exec /shared/containers/fastp_0.24.0.sif fastp \
  -i "data/$\{sample}_R1.fastq.gz" -I "data/$\{sample}_R2.fastq.gz" \
  -o "trimmed/$\{sample}_R1.fastq.gz" -O "trimmed/$\{sample}_R2.fastq.gz" \
  -w "$SLURM_CPUS_PER_TASK" -j "qc/$\{sample}.json"
~~~
§samples.txt§ her satırda bir örnek adı içerir; N numaralı görev N. satırı okur. §%10§ aynı anda en fazla 10 görev çalışmasını sağlar. Log adlarında §%A§ array iş kimliği, §%a§ görev indeksidir.

## Yalnızca başarısız olanları yeniden gönder
~~~bash
sacct -j 123456 --format=JobID,State --noheader | grep -v COMPLETED
sbatch --array=7,19,33 fastp.sh      # belirli indeksleri yeniden çalıştır
~~~

## İstekleri doğru boyutlandır
Fazla istemek işlerinin daha uzun beklemesine yol açar ve başkalarını engeller; az istemek işlerin öldürülmesine yol açar.
~~~bash
seff 123456_7
sacct -j 123456 --format=JobID%20,Elapsed,TotalCPU,MaxRSS,ReqMem,State
~~~
¦ Belirti ¦ Durum / mesaj ¦ Çözüm
¦ bellek nedeniyle öldürüldü ¦ §OUT_OF_MEMORY§, çıkış 137 ¦ §--mem§'i gözlenen MaxRSS'nin ~%50 üzerine çıkar
¦ zaman sınırında öldürüldü ¦ §TIMEOUT§ ¦ §--time§'ı artır ya da işi böl
¦ CPU verimliliği %25 ¦ seff ¦ araç tüm çekirdekleri kullanmadı: ona §$SLURM_CPUS_PER_TASK§ ver ya da daha az iste
¦ kuyrukta uzun bekleme ¦ §PD (Resources)§ / §(Priority)§ ¦ daha küçük istek, daha kısa süre, başka partition
Pratik kural: önce 2–3 temsilî örnek çalıştır, ölç, sonra tüm grubu gönder.

## Bağımlılıklar
~~~bash
jid=$(sbatch --parsable fastp.sh)
sbatch --dependency=afterok:$jid multiqc.sh     # yalnızca tüm array görevleri başarılıysa
sbatch --dependency=afterany:$jid cleanup.sh    # başarılı ya da değil, bittikten sonra
~~~
İki üç adımdan fazlası için bağımlılıklar kırılganlaşır: bir workflow yöneticisinin karşılığını verdiği nokta budur.

## Hızlı geçici depolama
~~~bash
work="$\{TMPDIR:-/tmp}/$SLURM_JOB_ID"
mkdir -p "$work"
trap 'rm -rf "$work"' EXIT
cp "data/$\{sample}.bam" "$work/"
samtools sort -@ "$SLURM_CPUS_PER_TASK" -T "$work/tmp" -o "$work/sorted.bam" "$work/$\{sample}.bam"
cp "$work/sorted.bam" "results/$\{sample}.sorted.bam"
~~~
Çok sayıda küçük geçici dosya yazan araçlar, node'a yerel diskte paylaşılan bir ağ dosya sistemine göre çok daha hızlı çalışır.

!> Sonuçları iş bitmeden geri kopyala. Node'a yerel §$TMPDIR§ iş bittiğinde, zaman sınırında öldürüldüğünde de dahil olmak üzere silinir.

@ex
200 örneği en fazla 20'si aynı anda olacak şekilde çalıştıran, görev başına bir log dosyası olan bir array betiği başlığı yaz.
@hint
§--array=1-200%20§ ve §%A_%a§.
@sol
~~~bash
#SBATCH --array=1-200%20
#SBATCH --output=logs/%x_%A_%a.out
~~~

@ex
§sacct§ çoğu görev için yaklaşık 5 GB, ikisi için 11 GB MaxRSS gösteriyor; istek §--mem=16G§. §--cpus-per-task=8§ ile CPU verimliliği %24. Bir dahaki sefere ne istersin?
@hint
Maksimumun üzerinde bellek payı; aracın gerçekten kullandığı çekirdekler.
@sol
Yaklaşık §--mem=14G§ (en büyük görev + ~%25 pay) ya da grup için §8G§ isteyip iki büyük örneği daha fazlasıyla yeniden çalıştır. 2 çekirdek iste ya da araca §$SLURM_CPUS_PER_TASK§ thread kullanmasının söylendiğini kontrol et; 8 çekirdeğin %24'ü yaklaşık 2 çekirdek kullandığını gösteriyor.

@ex
Bir hizalama array'i gönder, sonra yalnızca her hizalama başarılı olursa başlayacak bir MultiQC işi gönder.
@hint
§--parsable§ iş kimliğini döndürür.
@sol
~~~bash
jid=$(sbatch --parsable align_array.sh)
sbatch --dependency=afterok:$jid multiqc.sh
~~~

@ex
Terminalde §data/§ içindeki her §*_R1.fastq.gz§'den §samples.txt§ oluştur, sonra betiği düzenlemeden, tam olarak örnek sayısı kadar görevli ve aynı anda en fazla 10 görevli array'i gönder.
@hint
Ek verilmiş §basename§ §_R1.fastq.gz§'yi atar. Komut satırında §sbatch§'e verilen seçenekler §#SBATCH§ satırlarını geçersiz kılar.
@sol
~~~bash
for f in data/*_R1.fastq.gz; do basename "$f" _R1.fastq.gz; done > samples.txt
n=$(wc -l < samples.txt)
echo "$n samples"
sbatch --array=1-"$n"%10 fastp.sh
~~~

@ex
Tüm array bittikten sonra tamamlanmayan her görevi bul ve tam olarak o indeksleri tek bir komut satırıyla yeniden gönder.
@hint
§sacct -X§ görev başına bir satır gösterir (job step'ler olmadan). Array görev kimlikleri §123456_7§ gibidir: awk ile §_§'den böl, sonra §paste -sd,§ ile virgülle birleştir.
@sol
~~~bash
jid=123456
failed=$(sacct -j "$jid" -X --noheader --format=JobID%20,State \
  | awk '$2 != "COMPLETED" { split($1, a, "_"); print a[2] }' | paste -sd, -)
echo "rerun: $failed"
[ -n "$failed" ] && sbatch --array="$failed" fastp.sh
~~~
Önce başarısız görevlerin log'larını kontrol et: bellek yetmediyse komut satırında §--mem§'i de artır.

@project
Tam bir veri setini (20+ örnek), bir örnek listesi okuyan, bir Apptainer image'ı kullanan, geçici dosyaları §$TMPDIR§'a yazan ve görev başına log tutan bir job array ile işle. Önce 3 örnekte kaynakları ölç, sonra isteği ayarla. Bağımlı bir MultiQC işi ekle. İstenen ve kullanılan kaynakları README'de kısa bir tabloda yaz.

@res docs | SLURM job arrays | https://slurm.schedmd.com/job_array.html | İndeksleme, sınırlama ve ortam değişkenleri.
@res docs | sacct manual | https://slurm.schedmd.com/sacct.html | Tüm accounting alanları.
@res course | HPC Carpentry: scheduling and resources | https://hpc-carpentry.github.io/hpc-intro/18-resources.html | Kaynakları verimli kullanmak; job array bölümüne de bak.
@res docs | Apptainer user guide | https://apptainer.org/docs/user/latest/ | İşler içinde container çalıştırmak.
@res docs | SLURM sbatch dependency options | https://slurm.schedmd.com/sbatch.html#OPT_dependency | afterok, afterany, singleton.
@res video | Three ways to use slurm on a high performance computer (Riffomonas) | https://www.youtube.com/watch?v=51SyuTBk72k | Gerçek bir kümede etkileşimli işler, batch betikleri ve array'ler.
@res docs | Running jobs (Digital Research Alliance of Canada) | https://docs.alliancecan.ca/wiki/Running_jobs | Array ve bellek örnekleriyle en iyi herkese açık küme rehberlerinden biri.
@res docs | Scheduler rosetta stone | https://slurm.schedmd.com/rosetta.html | PBS, LSF ve SGE komutlarının SLURM karşılıkları.

@check Birçok örneği bir job array ve örnek listesiyle çalıştırıyorum
@check Yalnızca başarısız array indekslerini yeniden gönderiyorum
@check Bellek ve süreyi sacct ya da seff verisine göre boyutlandırıyorum
@check İşleri --dependency ile zincirliyorum
@check Node'a yerel geçici depolama kullanıyor ve sonuçları geri kopyalıyorum
@check Bir işin neden beklediğini açıklayabiliyorum
@check Örnek listelerini ve array boyutlarını elle değil terminalde üretiyorum
`,

advanced: String.raw`
@time 6–8 sa
@goal Nextflow pipeline'larını SLURM'da uygun bir executor config'iyle çalıştır
@goal Kaynak sınırları olan, yeniden kullanılabilir kurumsal bir config yaz
@goal Paylaşılan container önbelleklerini, kotaları ve work klasörünü yönet
@goal GPU'ları ve çoklu thread'i doğru kullan
@goal Küme çalıştırmalarını tekrarlanabilir ve devam ettirilebilir yap

## Nextflow'un SLURM ile konuşmasını sağla
Nextflow her görev için bir SLURM işi gönderir ve bunları takip eder. Sen yalnızca process başına kaynakları tarif edersin:
~~~groovy
// conf/mycluster.config
process {
    executor       = 'slurm'
    queue          = { task.time <= 4.h ? 'short' : 'long' }
    clusterOptions = '--account=mylab'
    resourceLimits = [cpus: 64, memory: 500.GB, time: 72.h]
}
executor {
    queueSize        = 50
    submitRateLimit  = '10/1min'
    pollInterval     = '30 sec'
}
apptainer {
    enabled    = true
    autoMounts = true
    cacheDir   = '/shared/apptainer_cache'
}
workDir = "/scratch/$\{System.getenv('USER')}/nf-work"
~~~
~~~bash
nextflow run nf-core/sarek -r <release> -profile test -c conf/mycluster.config --outdir results -resume
~~~
§queueSize§ Nextflow'un kuyrukta tuttuğu iş sayısını sınırlar; §submitRateLimit§ scheduler'ı bombardımana tutmasını engeller. Birçok kümenin **nf-core/configs**'ta hazır bir config'i zaten var: önce oraya bak ve §-profile <cluster>§ ile kullan.

## Nextflow ana süreci nerede çalışır
Ana §nextflow run§ süreci tüm çalıştırma boyunca ayakta kalmalıdır. Sitenin kurallarına bağlı olarak yaygın seçenekler:
¦ Seçenek ¦ Ne zaman
¦ §nextflow run§'ı çalıştıran küçük bir batch işi (1–2 CPU, 4–8 GB, uzun zaman sınırı) ¦ en yaygın ve en kibar seçim
¦ login node'da §tmux§ ¦ yalnızca site açıkça izin veriyorsa
¦ kümeye iş gönderen Seqera Platform ¦ kurumun sağlıyorsa
~~~bash
#!/bin/bash
#SBATCH --job-name=nf-head
#SBATCH --cpus-per-task=2
#SBATCH --mem=8G
#SBATCH --time=3-00:00:00
#SBATCH --output=logs/nf-head_%j.out
export NXF_OPTS='-Xms1g -Xmx4g'
module load nextflow    # ya da PATH'indeki sabitlenmiş bir binary
nextflow run main.nf -profile mycluster -resume
~~~

## Depolama düzeni
- §workDir§'i scratch'e koy. Terabaytlarca ara dosya tutabilir.
- Biten çalıştırmaları temizle: §nextflow clean -n -before <run_name>§, sonra §-f§.
- Her kullanıcının aynı image'ları çekmesi yerine grup başına tek bir container önbelleği paylaş (§NXF_APPTAINER_CACHEDIR§).
- Boyutun yanında inode kotalarını da izle: milyonlarca küçük dosya, yer kalsa bile işleri başarısız kılar. §du -sh§ ve §find <dir> | wc -l§ ikisini de gösterir.

!> Birçok kümede scratch yaşa göre silinir. Önbellek silinmişse aylar sonraki bir §-resume§ başarısız olur ve yalnızca §work/§'te duran yayınlanmış sonuçlar kaybolur. Nihai çıktıları her zaman proje depolamasına yayınla.

## GPU'lar ve thread'ler
~~~bash
#SBATCH --partition=gpu
#SBATCH --gres=gpu:1          # ya da sitenin kuralına göre --gpus=1
#SBATCH --cpus-per-task=8
nvidia-smi                    # ne aldığını kontrol et
~~~
Nextflow'da: process içinde §accelerator 1§ artı sitenin GPU partition'ları için §clusterOptions§'ı; Apptainer ile §apptainer.runOptions = '--nv'§ ekle. Çok thread'li araçlara her zaman §$\{task.cpus}§ (Nextflow) ya da §$SLURM_CPUS_PER_TASK§ (düz SLURM) ver. OpenMP ya da BLAS kullanan kütüphaneler aksi halde tüm node'daki her çekirdek için bir thread başlatabilir; §OMP_NUM_THREADS§'i aynı değere ayarla.

## Tekrarlanabilir küme çalıştırmaları
- Pipeline sürümünü (§-r§), araç container'larını ve Nextflow sürümünü sabitle (§NXF_VER=25.10.0 nextflow run ...§).
- Tam komutu, config dosyalarını ve §nextflow log§ çıktısını sonuçlarla birlikte sakla.
- Execution report ve trace'i sakla: çalışma süresini ve kaynakları belgelerler.

@ex
§process_low§ etiketli process'lerin 2 CPU ve 4 GB, §process_high§'ın 16 CPU ve 64 GB istediği ve kümende hiçbir şeyin 32 CPU / 256 GB'ı aşmadığı bir config yaz.
@hint
§process§ kapsamında §withLabel§ seçicileri ve §resourceLimits§.
@sol
~~~groovy
process {
    executor = 'slurm'
    resourceLimits = [cpus: 32, memory: 256.GB, time: 48.h]
    withLabel: 'process_low'  { cpus = 2;  memory = 4.GB }
    withLabel: 'process_high' { cpus = 16; memory = 64.GB }
}
~~~

@ex
Nextflow aynı anda 3.000 iş gönderdi ve yöneticiler şikâyet etti. Neyi değiştirirsin?
@hint
§executor§ kapsamında iki ayar.
@sol
Kuyruktaki işleri sınırlamak için §executor.queueSize§'ı (örneğin 50–100) ve gönderimi yavaşlatmak için §executor.submitRateLimit§'i (örneğin §'10/1min'§ ya da §'50/2min'§) ayarla. Görevler çok küçükse işi daha az sayıda, daha büyük görevlerde toplamayı da düşün.

@ex
Çok thread'li R betiğin 4 CPU istiyor ama node'da §top§ 64 thread gösteriyor. Neden ve nasıl düzeltirsin?
@hint
BLAS / OpenMP kütüphaneleri.
@sol
Optimize edilmiş bir BLAS/OpenMP kütüphanesi varsayılan olarak node'un her çekirdeği için bir thread başlatır. İş betiğinde ya da Nextflow §beforeScript§'inde §OMP_NUM_THREADS§'i (ve örneğin §OPENBLAS_NUM_THREADS§'i) §$SLURM_CPUS_PER_TASK§'e ayarla.

@ex
Scratch kotan çok fazla dosya olduğu konusunda uyarıyor. Terminalden Nextflow work klasörünün boyutunu ve dosya sayısını ölç, sonra en son çalıştırmandan önceki tüm çalıştırmaların önbelleklerini önce önizleyerek sil.
@hint
§du -sh§, §find -type f | wc -l§; §nextflow clean§, §-n§ ve §-f§ ile birlikte §-before <run_name>§'i destekler.
@sol
~~~bash
wd=/scratch/$USER/nf-work
du -sh "$wd"
find "$wd" -type f | wc -l
nextflow log                                  # en son çalıştırmanın adını not et
nextflow clean -n -before <latest_run_name>   # önizleme
nextflow clean -f -before <latest_run_name>
~~~
§nextflow clean§'i pipeline'ı başlattığın klasörden çalıştır: çalıştırma geçmişi (§.nextflow/§) orada durur.

@ex
Uzun bir pipeline çalıştırması başarılı oldu ama bazı görevlerin ancak yeniden denemeden sonra çalıştığından şüpheleniyorsun. Terminalden birden fazla deneme gerektiren her görevi çıkış durumu ve belleğiyle listele.
@hint
§nextflow log <run_name>§ §-f§ ile seçilen trace alanlarını yazdırır ve §-filter§ (bir Groovy ifadesi) ile görev seçer.
@sol
~~~bash
nextflow log <run_name> -f name,attempt,exit,status,memory,peak_rss -filter 'attempt > 1'
~~~
Burada görünen process'ler genellikle daha yüksek bir başlangıç bellek isteğini hak eder; bu da bir sonraki çalıştırmada kuyruk süresinden tasarruf ettirir.

@project
Kümen için §conf/<yourcluster>.config§ yaz: SLURM executor, süreye göre partition seçimi, hesap, kaynak sınırları, paylaşılan önbellekli Apptainer, scratch'te work klasörü ve makul kuyruk sınırları. Bir nf-core pipeline'ının test profilini bununla bir ana iş üzerinden çalıştır. İyi çalışırsa nf-core/configs'a dokümantasyonuyla bir pull request aç (ya da lab'ınla paylaş).

@res docs | Nextflow executors: SLURM | https://www.nextflow.io/docs/latest/executor.html | Executor seçenekleri ve küme ayarları.
@res docs | nf-core/configs | https://github.com/nf-core/configs | Hazır kurumsal config'ler; örnek olarak birkaçını oku.
@res docs | nf-core: running on HPC | https://nf-co.re/docs/usage/getting_started/configuration | Profiller, kaynak sınırları ve özel config'ler.
@res docs | SLURM GPU scheduling (gres) | https://slurm.schedmd.com/gres.html | GPU'ların nasıl istendiği ve ayrıldığı.
@res course | HPC Carpentry lessons | https://www.hpc-carpentry.org/ | Paralellik ve workflow'lar üzerine diğer dersler.
@res video | Using nf-core configs in custom pipelines (bytesize) | https://www.youtube.com/watch?v=zgcrI_0SUgg | Kurumsal config'leri kendi pipeline'larında yeniden kullanmak.
@res video | How nf-core configs work (bytesize #2) | https://www.youtube.com/watch?v=cXBYusdjrc0 | Küme ayarlarının nerede durduğu ve nasıl birleştirildiği.
@res blog | Seqera blog | https://seqera.io/blog/ | Nextflow'u HPC'de ve bulutta ölçekli çalıştırmak üzerine yazılar.

@check Nextflow'u bir executor config'iyle SLURM'da çalıştırıyorum
@check Ana işi sitemin izin verdiği bir şekilde ayakta tutuyorum
@check queueSize ve submitRateLimit ayarlıyorum
@check workDir scratch'te, nihai çıktılar proje depolamasında
@check GPU'ları doğru istiyor ve thread sayılarını kontrol ediyorum
@check Her küme çalıştırmasıyla sürümleri, config'leri ve raporları kaydediyorum
@check Scratch boyutunu ve dosya sayısını izliyor, eski çalıştırmaları güvenle temizliyorum
@check Yeniden denenen görevleri §nextflow log -filter§ ile buluyorum
`
}
});
