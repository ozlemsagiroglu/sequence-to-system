S2S.tr({
id: "nextflow",
title: "Nextflow pipeline'ları",
blurb: "Topluluk pipeline'larını güvenle çalıştır, kendi DSL2 process ve workflow'larını yaz ve bunları test edilmiş, yapılandırılabilir, nf-core tarzı pipeline'lara dönüştür.",
tiers: {

beginner: String.raw`
@time 8–10 sa
@goal Bir nf-core pipeline'ını test profili ve bir container motoruyla çalıştır
@goal Process, channel ve work klasörünü açıkla
@goal Channel'larla bağlı iki process içeren küçük bir DSL2 pipeline'ı yaz
@goal params, publishDir ve -resume kullan
@goal Başarısız bir görevi work klasöründeki dosyalarını okuyarak ayıkla

## Neden bir workflow yöneticisi?
Bir Bash döngüsü adımları sırayla çalıştırır, nelerin bittiğini unutur ve bir kümeye geçtiğinde bozulur. Nextflow her adımın neye ihtiyaç duyduğunu ve **ne** ürettiğini tarif eder; sonra sırayı kendisi çıkarır, bağımsız görevleri paralel çalıştırır, biten işi önbelleğe alır ve aynı kodu dizüstünde, SLURM'da ya da bulutta çalıştırır. Bir kez kurarsın (Java 17 veya üstü gerekir):
~~~bash
curl -s https://get.nextflow.io | bash   # ./nextflow dosyasını oluşturur
mv nextflow ~/bin/                        # PATH'teki herhangi bir klasör
nextflow info                             # sürümü ve Java'yı kontrol et
~~~

## Yazmadan önce çalıştır
İşe gerçek, iyi test edilmiş bir pipeline çalıştırarak başla. Her nf-core pipeline'ı küçücük bir §test§ profiliyle gelir:
~~~bash
nextflow run nf-core/rnaseq -r 3.19.0 -profile test,docker --outdir results
~~~
¦ Parça ¦ Anlamı
¦ §nf-core/rnaseq§ ¦ GitHub'dan çekilen pipeline
¦ §-r 3.19.0§ ¦ tam sürüm: tekrarlanabilirlik için her zaman sabitle
¦ §-profile test,docker§ ¦ yerleşik test verisi + her aracı Docker'da çalıştır (kümelerde §apptainer§ kullan)
¦ §--outdir results§ ¦ bir pipeline parametresi (iki tire)
¦ §-resume§ ¦ bir Nextflow seçeneği (tek tire): önbellekteki sonuçları yeniden kullan

> Tek tire = Nextflow'un kendi seçeneği; iki tire = pipeline parametresi. Bunları karıştırmak en sık yapılan başlangıç hatasıdır.

Çalıştırmadan önce pipeline'ın nf-core sayfasında son sürüm numarasına bak; yukarıdaki yalnızca bir örnek.

## Üç temel fikir
- Bir **process** tek bir komutu sarar (FastQC, bir hizalama, bir Python betiği). Bir girdi üzerindeki her çalıştırması bir **task**'tır ve §work/§ altında kendi klasöründe çalışır.
- Bir **channel**, process'ler arasında akan değerlerin (dosyalar, örnek adları, tuple'lar) kuyruğudur.
- Bir **workflow** bloğu, channel'ları aktararak process'leri birbirine bağlar.

## İlk pipeline'ın
~~~groovy
// main.nf
params.reads  = "data/*_R{1,2}.fastq.gz"
params.outdir = "results"

process FASTQC {
    tag "$\{sample}"
    publishDir "$\{params.outdir}/fastqc", mode: 'copy'
    container 'quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0'

    input:
    tuple val(sample), path(reads)

    output:
    path "*_fastqc.{zip,html}"

    script:
    """
    fastqc -q -t $\{task.cpus} $\{reads}
    """
}

process COUNT_READS {
    tag "$\{sample}"

    input:
    tuple val(sample), path(reads)

    output:
    tuple val(sample), stdout

    script:
    """
    echo \$(( \$(zcat $\{reads[0]} | wc -l) / 4 ))
    """
}

workflow {
    reads_ch = channel.fromFilePairs(params.reads, checkIfExists: true)
    FASTQC(reads_ch)
    COUNT_READS(reads_ch)
    COUNT_READS.out.view { sample, n -> "$\{sample}: $\{n.trim()} reads" }
}
~~~
§nextflow run main.nf -with-docker§ ile çalıştır. Dikkat edilecek noktalar:
- §channel.fromFilePairs§ §[S01, [S01_R1.fastq.gz, S01_R2.fastq.gz]]§ gibi tuple'lar üretir.
- Üç tırnaklı betiğin içinde §$\{reads}§ bir Nextflow değişkenidir; §\$§ ise Bash'e yönelik bir dolar işaretini kaçırır.
- Aynı channel birden fazla process'i besleyebilir.
- §publishDir§ çıktıları §work/§ dışına kopyalar; başka araçları asla doğrudan §work/§'e yönlendirme.

## Bir görev başarısız olduğunda
Nextflow başarısız görevin work klasörünü yazdırır, örneğin §work/3f/a1b2c3…§. Oraya git:
¦ Dosya ¦ İçeriği
¦ §.command.sh§ ¦ çalışan betiğin tam hali (değişkenler doldurulmuş)
¦ §.command.err§ / §.command.out§ ¦ aracın stderr / stdout çıktısı
¦ §.command.log§ ¦ iki akışın birleşimi
¦ §.exitcode§ ¦ çıkış kodu
¦ §.command.run§ ¦ dosyaları hazırlayıp container'ı başlatan sarmalayıcı
Hatayı elle yeniden üretmek için o klasörde §bash .command.run§ çalıştır. Düzelttikten sonra §-resume§ ile tekrar çalıştır: biten görevler önbellekten alınır.

!> §work/§ klasörünü silmek önbelleği de siler, bu yüzden §-resume§ sıfırdan başlar. Eski çalıştırmaları bunun yerine önce §nextflow clean -n§ (deneme), sonra §nextflow clean -f§ ile temizle.

@ex
§nextflow run nextflow-io/hello§ çalıştır. Sonra §-resume§ ile tekrar çalıştır. Çıktıda ne değişiyor ve neden?
@hint
İkinci çalıştırmada §cached§ yazan satırlara bak.
@sol
İkinci çalıştırma görevleri önbellekten gelmiş (cached) olarak gösterir: Nextflow her görevin betiğini ve girdilerini hash'ledi, §work/§ içinde aynı biten görevleri buldu ve onları yeniden çalıştırmak yerine sonuçlarını kullandı.

@ex
§COUNT_READS§'i stdout yerine §<sample>.count.txt§ dosyası üretecek şekilde değiştir ve bu dosyaları §results/counts§ içine yayınla.
@hint
echo çıktısını §$\{sample}§ ile adlandırılmış bir dosyaya yönlendir, çıktı olarak §path "$\{sample}.count.txt"§ tanımla ve bir §publishDir§ satırı ekle.
@sol
~~~groovy
process COUNT_READS {
    tag "$\{sample}"
    publishDir "$\{params.outdir}/counts", mode: 'copy'

    input:
    tuple val(sample), path(reads)

    output:
    tuple val(sample), path("$\{sample}.count.txt")

    script:
    """
    echo \$(( \$(zcat $\{reads[0]} | wc -l) / 4 )) > $\{sample}.count.txt
    """
}
~~~

@ex
Bir çalıştırma FASTQC'de "command not found" hatasıyla başarısız oluyor. İlk nereye bakarsın ve olası neden nedir?
@hint
Aracın nereden gelmesi gerektiğini düşün.
@sol
Görev klasöründeki §.command.err§ dosyasını aç. "command not found" neredeyse her zaman hiçbir container ya da ortamın aktif olmadığı anlamına gelir: çalıştırma §-with-docker§ / §-profile docker§ olmadan başlatılmıştır ya da container direktifi eksiktir, bu yüzden araç senin kendi makinende aranmıştır.

@ex
Terminalde geçmiş çalıştırmalarını listele, sonra en son çalıştırmadaki her görevin adını, durumunu, süresini ve work klasörünü göster. Bir görevin tam betiğini yazdır.
@hint
Argümansız §nextflow log§ çalıştırmaları listeler; bir çalıştırma adı ve §-f§ ile görev başına seçilen alanları yazdırır.
@sol
~~~bash
nextflow log                                   # çalıştırmaları listele; son RUN NAME'i not et
nextflow log <run_name> -f name,status,duration,workdir
cat <workdir_from_output>/.command.sh
~~~

@ex
§work/§ klasörün gigabaytlarca büyüdü. Terminalden boyutunu kontrol et ve en sonuncusu hariç her çalıştırmanın önbelleğini sil; önce önizleme yap.
@hint
Boyut için §du -sh§; §nextflow clean§'in §-n§ (deneme), §-f§ (zorla) ve §-but <run_name>§ seçenekleri var.
@sol
~~~bash
du -sh work/
nextflow log                                   # en son çalıştırmanın adını bul
nextflow clean -n -but <latest_run_name>       # önizleme
nextflow clean -f -but <latest_run_name>       # sil
du -sh work/
~~~
Sakladığın çalıştırma için §-resume§ çalışmaya devam eder.

@project
Eşleşmiş FASTQ dosyalarını alan, her örnek için FastQC'yi ve ardından tüm FastQC zip'leri üzerinde bir kez MultiQC'yi çalıştıran bir §main.nf§ içeren §mini-qc-nf§ adlı bir repo oluştur (FastQC çıktısında §.collect()§ kullan). §params.outdir§'i ayarlayan ve Docker'ı açan bir §nextflow.config§, çalıştırma komutunu içeren bir §README.md§ ve §tests/data§ içinde iki küçük test FASTQ çifti ekle.

@res course | Hello Nextflow (Nextflow training) | https://training.nextflow.io/latest/hello_nextflow/ | Resmi uygulamalı kurs; ücretsiz GitHub Codespaces ortamında yap.
@res docs | Nextflow documentation | https://www.nextflow.io/docs/latest/ | Process, channel, config ve CLI başvurusu.
@res docs | nf-core: running pipelines | https://nf-co.re/docs/usage/getting_started/introduction | Sürüm, profil ve parametre seçimi.
@res practice | nf-core pipelines list | https://nf-co.re/pipelines/ | İşine yakın birini seç ve test profilini çalıştır.
@res video | Where do I start writing my own DSL2 pipeline? (bytesize #24) | https://www.youtube.com/watch?v=Z_uPj7fAes8 | İlk pipeline'ı yapılandırma üzerine kısa konuşma.
@res course | Introduction to workflows with Nextflow and nf-core (Carpentries) | https://carpentries-incubator.github.io/workflows-nextflow/ | Çok sayıda küçük alıştırma içeren, daha yavaş tempolu ders.
@res book | The Turing Way | https://book.the-turing-way.org/ | Tekrarlanabilir araştırma üzerine ücretsiz el kitabı; tekrarlanabilirlik bölümlerini oku.
@res paper | Nextflow enables reproducible computational workflows (2017) | https://doi.org/10.1038/nbt.3820 | Orijinal Nextflow makalesi: önbellek ve container'lar neden önemli.

@check Sabitlenmiş bir sürüm ve test profiliyle bir nf-core pipeline'ı çalıştırıyorum
@check §-resume§ ile §--outdir§ arasındaki farkı biliyorum
@check Process, task, channel ve workflow'u kendi sözlerimle açıklayabiliyorum
@check Dosya çiftlerini okuyan iki process'li bir pipeline yazdım
@check Başarısız bir görevi §.command.sh§ ve §.command.err§ ile ayıklıyorum
@check Sonuçları §work/§'ten okumak yerine publishDir kullanıyorum
@check Geçmiş çalıştırmaları terminalden §nextflow log§ ile inceliyorum
@check Eski çalıştırmaları §work/§'ü elle silmek yerine §nextflow clean§ ile temizliyorum
`,

intermediate: String.raw`
@time 10–12 sa
@goal Örnek metaverisini meta-map deseniyle pipeline boyunca taşı
@goal Veriyi yeniden şekillendirmek, birleştirmek ve gruplamak için temel channel operatörlerini kullan
@goal Bir pipeline'ı modüllere ve adlandırılmış subworkflow'lara böl
@goal Kaynakları, profilleri ve container'ları nextflow.config içinde yapılandır
@goal Görevlerin başarısız olmak yerine daha fazla bellekle yeniden denemesini sağla

## Samplesheet oku, meta map taşı
Gerçek pipeline'lar bir glob ile değil, bir CSV ile başlar. Her öğe §[meta, files]§ olur; §meta§, örnek hakkında bildiğin her şeyi içeren bir map'tir:
~~~groovy
workflow {
    samples = channel.fromPath(params.input, checkIfExists: true)
        .splitCsv(header: true)
        .map { row ->
            def meta = [id: row.sample, condition: row.condition]
            [meta, [file(row.fastq_1, checkIfExists: true), file(row.fastq_2, checkIfExists: true)]]
        }
    samples.view()
}
~~~
Process'ler sonra §tuple val(meta), path(reads)§ tanımlar ve adlar için §$\{meta.id}§ kullanır. Metaveri dosyalarla birlikte gider; böylece örnek adlarını dosya adlarından geri ayıklamana hiç gerek kalmaz.

## Her hafta kullanacağın operatörler
¦ Operatör ¦ Ne yapar ¦ Örnek kullanım
¦ §map§ ¦ her öğeyi dönüştürür ¦ §[meta, file]§ tuple'ları oluşturmak
¦ §filter§ ¦ koşula uyan öğeleri tutar ¦ yalnızca §meta.condition == 'treated'§
¦ §collect§ ¦ tüm öğeleri tek listede toplar ¦ tüm raporlar üzerinde MultiQC
¦ §join§ ¦ iki channel'ı anahtara (ilk öğe) göre eşler ¦ BAM ile indeksi
¦ §groupTuple§ ¦ aynı anahtarı paylaşan öğeleri gruplar ¦ bir örneğin lane'leri
¦ §combine§ ¦ iki channel'ın tüm eşleşmeleri ¦ her örnek × her referans
¦ §mix§ ¦ channel'ları tek channel'da birleştirir ¦ tüm araçların sürümleri
¦ §branch§ ¦ öğeleri adlandırılmış alt channel'lara yönlendirir ¦ single-end ve paired-end
¦ §view§ ¦ öğeleri yazdırır (hata ayıklama) ¦ bağlamadan önce şekli kontrol etmek

~~~groovy
bams    = ALIGN.out.bam        // [meta, bam]
indices = SAMTOOLS_INDEX.out.bai // [meta, bai]
bam_bai = bams.join(indices)   // [meta, bam, bai]

reads.branch { meta, files ->
    single: files.size() == 1
    paired: true
}.set { by_type }
by_type.paired.view()
~~~

!> Queue channel'lar yalnızca öğelerin geliş sırasıyla tüketilebilir ve öğeler sıralı değildir. İki channel'ın konuma göre hizalanacağına asla güvenme: bir anahtar üzerinde §join§ kullan.

## Value channel'lar
Tek bir değerden oluşturulan bir channel (§channel.value(file(params.genome))§ ya da bir process'e verilen düz bir §file(...)§) istendiği kadar okunabilir. Her görevin ihtiyaç duyduğu referanslar ve indeksler için kullan; aksi halde bir queue girdisi ve tek öğeli bir queue girdisi olan bir process yalnızca bir kez çalışır.

## Modüller ve subworkflow'lar
~~~text
main.nf
modules/local/fastqc/main.nf
modules/local/count_reads/main.nf
subworkflows/local/qc.nf
nextflow.config
~~~
~~~groovy
// subworkflows/local/qc.nf
include { FASTQC }  from '../../modules/local/fastqc/main'
include { MULTIQC } from '../../modules/local/multiqc/main'

workflow QC {
    take:
    reads            // channel: [meta, [reads]]

    main:
    FASTQC(reads)
    MULTIQC(FASTQC.out.zip.map { meta, zip -> zip }.collect())

    emit:
    report = MULTIQC.out.report
}
~~~
§main.nf§ içinde: §include { QC } from './subworkflows/local/qc'§ ve §QC(samples)§ çağrısı. Process'lerde çıktıları §emit:§ ile adlandır (§path "*.zip", emit: zip§), böylece çağıranlar §out[1]§ yerine §FASTQC.out.zip§ yazar.

## Yapılandırma
~~~groovy
// nextflow.config
params {
    input  = null
    outdir = "results"
}

process {
    cpus   = 2
    memory = 4.GB
    time   = 1.h
    resourceLimits = [cpus: 16, memory: 64.GB, time: 24.h]

    withName: 'ALIGN' {
        cpus   = 8
        memory = { 16.GB * task.attempt }
        errorStrategy = { task.exitStatus in 137..140 ? 'retry' : 'terminate' }
        maxRetries = 2
    }
}

profiles {
    docker    { docker.enabled = true }
    apptainer { apptainer.enabled = true; apptainer.autoMounts = true }
    test      { params.input = "$\{projectDir}/tests/samplesheet.csv" }
}
~~~
137–140 çıkış kodları genellikle görevin bellek ya da süre nedeniyle öldürüldüğü anlamına gelir; closure yeniden denemede belleği iki katına çıkarır. §resourceLimits§ her isteği sınırlar, böylece bir yeniden deneme asla makinenin ya da kuyruğun sunduğundan fazlasını istemez. §-c my.config§ ve komut satırından gelen ayarlar pipeline'ın kendi config'ini geçersiz kılar.

@ex
§bams§ içinde §[meta, bam]§, §bais§ içinde §[meta, bai]§ var. Görevler hangi sırayla biterse bitsin §[meta, bam, bai]§'yi doğru üret.
@hint
İlk öğe join anahtarıdır.
@sol
~~~groovy
bam_bai = bams.join(bais, failOnMismatch: true)
~~~
§failOnMismatch§ eksik bir eşi sessizce düşürmek yerine hata yapar.

@ex
Örnekler birkaç lane'de dizilendi. Channel §[meta, fastq]§ tutuyor ve §meta.id§ §S01_L001§ gibi. Bir örneğin tüm lane'lerini §[sample_meta, [fastqs]]§ şeklinde grupla.
@hint
§map§ ile §_L§ öncesindeki kısımdan yeni bir anahtar oluştur, sonra §groupTuple§.
@sol
~~~groovy
lanes
    .map { meta, fq -> [[id: meta.id.replaceAll(/_L\d+$/, '')], fq] }
    .groupTuple()
    .view()
~~~
Lane sayısını biliyorsan §groupTuple§'a §size: n§ ver; böylece gruplar tamamlanır tamamlanmaz yayınlanır.

@ex
ALIGN görevin büyük örneklerde öldürülüyor. 8 GB ile başlayıp yeniden denemede büyüyecek, ama asla 32 GB'ı aşmayacak şekilde yapılandır.
@hint
§task.attempt§ ile dinamik direktif, artı §errorStrategy§, §maxRetries§ ve §resourceLimits§.
@sol
~~~groovy
process {
    resourceLimits = [memory: 32.GB]
    withName: 'ALIGN' {
        memory = { 8.GB * task.attempt }
        errorStrategy = 'retry'
        maxRetries = 3
    }
}
~~~
Denemeler 8, 16, 24 ve 32 GB ister.

@ex
Terminalde §data/§ içindeki her §*_R1.fastq.gz§ dosyasından §sample,fastq_1,fastq_2§ sütunlu §samplesheet.csv§ oluştur (mutlak yollarla), sonra her örnek için bir satır olduğunu kontrol et ve tablo olarak göster.
@hint
Bir §for§ döngüsü, §basename§, §realpath§ ve §$\{r1/_R1/_R2}§ ikamesi. §column -s, -t§ CSV sütunlarını hizalar.
@sol
~~~bash
echo "sample,fastq_1,fastq_2" > samplesheet.csv
for r1 in data/*_R1.fastq.gz; do
  s=$(basename "$r1" _R1.fastq.gz)
  echo "$s,$(realpath "$r1"),$(realpath "$\{r1/_R1/_R2}")" >> samplesheet.csv
done
ls data/*_R1.fastq.gz | wc -l        # diskteki örnekler
tail -n +2 samplesheet.csv | wc -l   # tablodaki satırlar: eşleşmeli
column -s, -t samplesheet.csv | less -S
~~~

@ex
Varyant çağırma, §regions.txt§'de listelenen her bölge (satır başına bir bölge) için her örnekte çalışmalı ve bölge bazlı sonuçlar sonra örnek başına birleştirilmeli. Channel mantığını taslak olarak yaz.
@hint
Dosyayı string'lerden oluşan bir channel'a çevir, §combine§ ile her örneği her bölgeyle eşle, sonra §groupTuple§ ile örnek başına topla.
@sol
~~~groovy
regions = channel.fromPath(params.regions)
    .splitText()
    .map { it.trim() }
    .filter { it }

CALL(bam_bai.combine(regions))     // girdi: tuple val(meta), path(bam), path(bai), val(region)
MERGE(CALL.out.vcf.groupTuple())   // [meta, [vcf_region1, vcf_region2, ...]]
~~~
CALL içinde dosya adı olarak §$\{meta.id}.$\{region.replace(':', '_')}.vcf.gz§ kullan ki çıktılar asla çakışmasın. Bölge sayısını biliyorsan §groupTuple(size: n)§ her örneğin, bölgeleri biter bitmez birleşmesini sağlar.

@project
§mini-qc-nf§'yi yeniden düzenle: CSV samplesheet'i meta map'lere oku, her process'i adlandırılmış §emit§ çıktılarıyla §modules/local/<tool>/main.nf§ içine taşı, QC'yi bir subworkflow'a sar, okumaları FastQC'yi besleyen bir trimming adımı (fastp) ekle ve tüm raporları MultiQC'de topla. §docker§, §apptainer§ ve §test§ profillerini, fastp için dinamik bellek kuralını ekle ve samplesheet sütunlarını README'de belgele.

@res docs | Channel operators reference | https://www.nextflow.io/docs/latest/reference/operator.html | Her operatör küçük örneklerle.
@res docs | Nextflow configuration | https://www.nextflow.io/docs/latest/config.html | Öncelik kuralları, process seçicileri ve profiller.
@res course | Nextflow for Science / side quests | https://training.nextflow.io/latest/ | Eğitim portalı: metaveri, bölme ve gruplama, workflow'ların workflow'ları.
@res docs | nf-core pipeline structure | https://nf-co.re/docs/guidelines/pipelines/overview | Gerçek pipeline'ların modül ve subworkflow'ları nasıl düzenlediği.
@res practice | Nextflow patterns | https://nextflow-io.github.io/patterns/ | Sık karşılaşılan channel sorunları için küçük tarifler.
@res video | How nf-core configs work (bytesize #2) | https://www.youtube.com/watch?v=cXBYusdjrc0 | Config dosyaları, profiller ve öncelik sırası.
@res blog | Seqera blog | https://seqera.io/blog/ | Nextflow ekibinden sürüm notları ve nasıl yapılır yazıları.
@res paper | The nf-core framework for community-curated bioinformatics pipelines (2020) | https://doi.org/10.1038/s41587-020-0439-x | nf-core pipeline'larının neden bu şekilde düzenlendiği.

@check Bir samplesheet'i §[meta, files]§ tuple'larına yüklüyorum
@check join, groupTuple, collect ve branch'i tahmin etmeden kullanıyorum
@check Ne zaman value channel gerektiğini biliyorum
@check Bir pipeline'ı modüllere ve take/main/emit içeren bir subworkflow'a böldüm
@check Profiller ve §withName§ kaynak kuralları yazıyorum
@check resourceLimits ile sınırlanmış, artan bellekli yeniden denemeyi yapılandırıyorum
@check Bir pipeline'ın config'ini kodunu değiştirmeden §-c§ ile geçersiz kılabiliyorum
@check Samplesheet'leri terminalden oluşturup kontrol ediyorum
@check İşi §combine§ ile bölgelere dağıtıp §groupTuple§ ile toplayabiliyorum
`,

advanced: String.raw`
@time 12–15 sa
@goal nf-core şablonundan bir pipeline kur ve paylaşılan modülleri yükle
@goal Parametreleri ve samplesheet'leri nf-schema ile doğrula
@goal Modüller ve tüm pipeline için snapshot'lı nf-test testleri yaz
@goal Kodu strict syntax ve nextflow lint ile temiz tut
@goal Kaynak kullanımını ölç ve pipeline'ı bir küme ya da bulut için ayarla

## nf-core şablonundan başla
~~~bash
pip install nf-core              # ya da: conda install -c bioconda nf-core
nf-core pipelines create         # etkileşimli: ad, açıklama, özellikler
cd nf-myqc
nf-core modules list remote | grep fastp
nf-core modules install fastp    # modules/nf-core/fastp + meta.yml + testleri ekler
nf-core pipelines lint           # nf-core kurallarına göre kontrol eder
~~~
Şablon sana CI, bir §nextflow_schema.json§, MultiQC, sürüm raporlama, kurumsal config'ler ve bir test profili verir. Şablon üzerine nf-core'da yayınlamadan özel bir pipeline kurabilirsin; oluştururken ihtiyacın olmayan özellikleri kapatabilirsin.

¦ Komut ¦ Amaç
¦ §nf-core modules install <tool>§ ¦ bir topluluk modülünü pipeline'ına kopyala
¦ §nf-core modules update§ ¦ kurulu modüllerin yeni sürümlerini çek
¦ §nf-core subworkflows install <name>§ ¦ paylaşılan bir subworkflow kur
¦ §nf-core pipelines schema build§ ¦ parametre şemasını oluştur ya da güncelle
¦ §nf-core pipelines lint§ ¦ nf-core kalite kontrollerini çalıştır
¦ §nf-core pipelines sync§ ¦ şablon güncellemelerini pipeline'ına birleştir

## Girdileri nf-schema ile doğrula
~~~groovy
// nextflow.config
plugins {
    id 'nf-schema@2.5.1'   // bir sürüm sabitle; en yenisi için dokümana bak
}
~~~
~~~groovy
// main.nf
include { validateParameters; samplesheetToList } from 'plugin/nf-schema'

workflow {
    validateParameters()
    samples = channel.fromList(
        samplesheetToList(params.input, "assets/schema_input.json")
    )
}
~~~
§nextflow_schema.json§ her parametreyi tanımlar (tip, varsayılan, izin verilen değerler, yardım metni); §assets/schema_input.json§ samplesheet sütunlarını tanımlar (zorunlu, dosya var olmalı, desen). Hatalı girdi böylece çalıştırmanın bir saatinde değil, saniyeler içinde net bir mesajla başarısız olur. Şema ayrıca Seqera Platform'daki parametre formunu ve nf-co.re'deki doküman sayfasını da besler.

## nf-test ile test et
~~~bash
nf-test init
nf-test generate process modules/local/count_reads/main.nf
nf-test test                       # her şeyi çalıştır
nf-test test --update-snapshot     # amaçlanan çıktı değişikliklerini kabul et
~~~
~~~groovy
nextflow_process {
    name "Test COUNT_READS"
    script "modules/local/count_reads/main.nf"
    process "COUNT_READS"

    test("counts reads of a tiny paired sample") {
        when {
            process {
                """
                input[0] = [
                    [id: 'test'],
                    [file("$\{projectDir}/tests/data/test_R1.fastq.gz"),
                     file("$\{projectDir}/tests/data/test_R2.fastq.gz")]
                ]
                """
            }
        }
        then {
            assert process.success
            assert snapshot(process.out).match()
        }
    }
}
~~~
İlk çalıştırma çıktıların checksum'larını içeren bir §.nf.test.snap§ dosyası yazar; sonraki çalıştırmalar bir şey değişirse başarısız olur. Snapshot'ı commit'le. Tarih ya da yol içeren çıktılarda (BAM başlıkları, HTML raporları) yalnızca dosya adı ya da satır sayısı gibi kararlı kısımların snapshot'ını al.

!> Zaman damgası içeren dosyaların snapshot'ları her çalıştırmada başarısız olur. Bir test kararsızsa snapshot'ı her seferinde güncellemek yerine neyin snapshot'ını aldığını düzelt.

## Strict syntax ve lint
Son Nextflow sürümleri daha katı bir dil ayrıştırıcısı ve eskimiş ya da belirsiz kodu (örneğin tanımlarla karışık üst düzey ifadeler ya da eski channel factory yazımları) raporlayan bir §nextflow lint§ komutu içerir.
~~~bash
nextflow lint .            # sorunları raporla
nextflow lint -format .    # dosyaları ayrıca yeniden biçimlendir
~~~
Erkenden benimse: daha yeni dil özellikleri (tipli girdiler, workflow output tanımları) bunun üzerine kurulur. Kullandığın sürüm için dokümandaki "Migrating to strict syntax" sayfasına bak.

## Çıktıları yayınlamak
Her process'teki §publishDir§ her yerde çalışır. Daha yeni Nextflow sürümleri ayrıca **workflow outputs** sunar: giriş workflow'u neyi yayınladığını bildirir ve bir §output {}§ bloğu yolları ve indeks dosyalarını belirler; böylece yayınlama tek tek modüllerin dışında kalır. Nextflow sürümün destekliyorsa yeni pipeline'larda kullan ve tam sözdizimi için dokümanı izle, çünkü sürümler arasında değişti.

## Önce ölç, sonra ayarla
~~~bash
nextflow run . -profile test,docker -with-report report.html \
    -with-timeline timeline.html -with-trace trace.txt
nextflow log                       # geçmiş çalıştırmalar
nextflow log <run_name> -f name,status,realtime,peak_rss
~~~
¦ Rapor ¦ Yanıtladığı soru
¦ execution report ¦ process başına istenen ve kullanılan CPU ve bellek
¦ timeline ¦ çalıştırmanın nerede beklediği; uzun tekil görevler her şeyi tıkar
¦ trace ¦ process başına §cpus§ / §memory§ ayarlamak için ham sayılar

Gerçek kullanımın çok üzerindeki istekleri düşür (işlerin kuyrukta daha uzun beklemesine yol açarlar); sınırlarına yakın olanları artır. Kümelerde ayrıca scheduler'ı boğmamak için §executor.queueSize§ ayarla.

@ex
Samplesheet şemasına, §condition§ sütununun yalnızca §control§ ya da §treated§ olabileceği ve §fastq_1§'in §.fastq.gz§ ile biten var olan bir dosya olması gerektiği kuralını ekle.
@hint
§schema_input.json§ içinde her sütun item nesnesinin bir özelliğidir; §enum§, §format§, §exists§ ve §pattern§ kullan.
@sol
~~~json
"condition": { "type": "string", "enum": ["control", "treated"] },
"fastq_1": {
  "type": "string",
  "format": "file-path",
  "exists": true,
  "pattern": "^\\S+\\.fastq\\.gz$",
  "errorMessage": "fastq_1 must be an existing .fastq.gz file"
}
~~~
Ayrıca §fastq_1§ ve §condition§'ı §"required"§ altında listele.

@ex
MultiQC snapshot'ın her çalıştırmada değişiyor. Bunun yerine neyin snapshot'ını alırsın?
@hint
Çıktının hangi kısımları deterministik?
@sol
Üretilen dosya adlarının listesinin ve kararlı veri dosyalarının içeriğinin snapshot'ını al, örneğin §snapshot(process.out.report.collect { file(it).name }, path(process.out.data[0]).listFiles().findAll { it.name.endsWith('.txt') }.collect { it.name }).match()§, ya da belirli değerler üzerinde assert yap. Zaman damgası gömülü HTML raporunu hash'lemekten kaçın.

@ex
Bir trace, FASTQC'nin 200 görev boyunca 8 GB istediğini ve en fazla 400 MB kullandığını gösteriyor. Neyi, nerede değiştirirsin?
@hint
Modülü değil, yapılandırmayı değiştir.
@sol
Pipeline'ın (ya da kendi §-c§) config'inde: §process { withName: '.*:FASTQC' { memory = 1.GB } }§. Daha düşük istekler scheduler'ın aynı anda daha fazla görev başlatmasını sağlar. §.*:§ öneki, process bir subworkflow içinden çağrıldığında da eşleşmesini sağlar.

@ex
Terminalden yalnızca COUNT_READS modülünün testlerini Docker profiliyle çalıştır, amaçlanan bir çıktı değişikliğini kabul et ve commit'lemeden önce snapshot'ta tam olarak neyin değiştiğini incele.
@hint
§nf-test test <test-dosyası-yolu>§ §--profile§ ve §--update-snapshot§ kabul eder; §git diff§ snapshot dosyalarıyla sınırlandırılabilir.
@sol
~~~bash
nf-test test modules/local/count_reads/tests/main.nf.test --profile docker
nf-test test modules/local/count_reads/tests/main.nf.test --profile docker --update-snapshot
git diff -- '*.nf.test.snap'      # değişen her checksum'ı ya da değeri oku
git add modules/local/count_reads/tests/
git commit -m "Update COUNT_READS snapshot after output format change"
~~~

@ex
§-with-trace§ ile çalıştırdın. Yalnızca terminal araçlarıyla en yüksek tepe belleğe sahip beş görevi listele.
@hint
Varsayılan olarak trace değerleri okunabilir biçimdedir ("1.2 GB") ve kötü sıralanır. Bayt almak için config'te §trace.raw = true§ ayarla, sonra doğru sütunları awk ile başlık adına göre bul.
@sol
~~~bash
# nextflow.config:  trace { enabled = true; raw = true; file = 'trace.txt' }
awk -F'\t' '
  NR == 1 { for (i = 1; i <= NF; i++) { if ($i == "peak_rss") r = i; if ($i == "name") n = i }; next }
  { printf "%.2f GB\t%s\n", $r / 1024^3, $n }
' trace.txt | sort -k1,1nr | head -5
~~~
Sütunları adlarıyla bulmak, trace alanlarını sonradan değiştirsen bile komutun çalışmaya devam etmesini sağlar.

@project
QC pipeline'ını nf-core şablonu üzerine yeniden kur (§nf-core pipelines create§), nf-core/modules'tan fastp, FastQC ve MultiQC'yi yükle, yerel COUNT_READS modülünü nf-test snapshot testiyle ekle, samplesheet'i nf-schema ile doğrula ve §nf-core pipelines lint§ ile §nextflow lint§'in geçmesini sağla. §-with-report§ ile çalıştır ve kaynakları rapora göre ayarla. Her pull request'te §nf-test test§ çalıştıran bir GitHub Actions workflow'u ile bitir.

@res docs | nf-core tools documentation | https://nf-co.re/docs/nf-core-tools | Şablon, modules, subworkflows, schema ve lint komutları.
@res docs | nf-test documentation | https://www.nf-test.com/ | Process, workflow ve pipeline testleri, snapshot'lar.
@res docs | nf-schema plugin | https://nextflow-io.github.io/nf-schema/latest/ | Parametre ve samplesheet doğrulama.
@res docs | Nextflow strict syntax | https://www.nextflow.io/docs/latest/strict-syntax.html | Neyin değiştiği ve nasıl geçiş yapılacağı.
@res course | Hello nf-core (Nextflow training) | https://training.nextflow.io/latest/hello_nf-core/ | nf-core şablonu üzerine adım adım pipeline kurmak.
@res practice | nf-core/modules repository | https://github.com/nf-core/modules | Gerçek modülleri ve testlerini oku; bir tane katkıda bulun.
@res video | nf-core/bytesize: nf-test | https://www.youtube.com/watch?v=K9B7JRkMpQ4 | nf-test testlerini pratikte yazmak ve çalıştırmak.
@res blog | nf-core blog | https://nf-co.re/blog | Şablon sürümleri, araç değişiklikleri ve geçiş rehberleri.

@check nf-core şablonundan bir pipeline oluşturdum ve modüller yükledim
@check Parametreleri ve samplesheet'leri nf-schema ile doğruluyorum
@check Kararlı snapshot'lı nf-test testleri yazdım
@check Pipeline'ım nf-core ve Nextflow lint'ten geçiyor
@check Bir execution report okudum ve kaynakları ona göre ayarladım
@check Testler her pull request'te otomatik çalışıyor
@check Tek tek nf-test dosyalarını çalıştırıp commit'lemeden önce snapshot farklarını inceliyorum
@check Trace dosyalarını terminalde awk ve sort ile analiz ediyorum
`
}
});
