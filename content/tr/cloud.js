S2S.tr({
id: "cloud",
title: "Bulut temelleri",
blurb: "Veriyi nesne depolamada sakla, dakikalık kiraladığın hesaplama gücünü çalıştır, her programa yalnızca ihtiyaç duyduğu izinleri ver ve faturayı kontrol altında tut. Derinlemesine AWS; GCP ve Azure karşılıklarıyla.",
tiers: {

beginner: String.raw`
@time 6–8 saat
@goal Bölgeleri, nesne depolamayı, hesaplamayı ve yönetilen servisleri açıklamak
@goal Ana AWS servislerini GCP ve Azure karşılıklarıyla eşleştirmek
@goal Bir hesabı güvenli şekilde kurmak: MFA, root anahtarı yok, bütçe uyarısı
@goal AWS CLI ile bir bucket oluşturmak ve veri yükleyip indirmek
@goal Depolama ve veri aktarımının ne kadar tutacağını tahmin etmek

## "Bulut" sana ne verir
Başkasının bilgisayarlarını bir API üzerinden saniye bazında kiralamak. En çok kullanacağın parçalar:
- **Nesne depolama** (S3): "bucket"lar içindeki dosyalar ("nesneler"), §s3://bucket/key§ olarak adreslenir. Pratikte sınırsız, çok dayanıklı, ama normal bir dosya sistemi değil.
- **Hesaplama**: sanal makineler (EC2), yönetilen kümelerde konteynerler, toplu iş kuyrukları (AWS Batch), sunucusuz fonksiyonlar (Lambda).
- **Yönetilen servisler**: başkasının işlettiği veritabanları, ambarlar, kuyruklar ve AI API'leri.
- **Kimlik ve erişim yönetimi** (IAM): kim hangi kaynağa ne yapabilir.
Her şey bir **bölgede** (region) yaşar (§eu-central-1§ = Frankfurt). Veriyi ve hesaplamayı aynı bölgede tut: daha hızlıdır, aktarım ücretlerinden kaçınırsın ve veri koruma kuralları (KVKK, GDPR, hasta verisi) açısından önemlidir.

¦ İhtiyaç ¦ AWS ¦ Google Cloud ¦ Azure
¦ Nesne depolama ¦ S3 ¦ Cloud Storage ¦ Blob Storage
¦ Sanal makineler ¦ EC2 ¦ Compute Engine ¦ Virtual Machines
¦ Toplu iş kuyruğu ¦ AWS Batch ¦ Batch ¦ Azure Batch
¦ Sunucusuz fonksiyonlar ¦ Lambda ¦ Cloud Run functions ¦ Azure Functions
¦ Konteynerler (sunucusuz) ¦ ECS on Fargate ¦ Cloud Run ¦ Container Apps
¦ Kubernetes ¦ EKS ¦ GKE ¦ AKS
¦ Veri ambarı ¦ Redshift / Athena ¦ BigQuery ¦ Synapse / Fabric
¦ Kimlik ¦ IAM ¦ IAM ¦ Entra ID + RBAC
¦ Genomik iş akışları ¦ AWS HealthOmics ¦ (Batch + Nextflow) ¦ (Batch + Nextflow)

## Hesabı güvenli kur
1. Root kullanıcı için çok faktörlü kimlik doğrulamayı (MFA) aç, sonra root kullanmayı bırak.
2. **IAM Identity Center** (tek oturum açma) üzerinden yalnızca ihtiyacın olan izinlere sahip günlük bir kullanıcı oluştur.
3. E-posta uyarılı bir **bütçe** oluştur (Billing and Cost Management → Budgets), örneğin 10 USD'de.
4. Root kullanıcı için asla erişim anahtarı oluşturma ve anahtarları asla Git'e commit etme.
!> Herkese açık bir GitHub deposunda sızan erişim anahtarları, botlar tarafından dakikalar içinde bulunur ve pahalı makineler başlatmak için kullanılır. Kısa ömürlü SSO kimlik bilgileri kullan; bir anahtar sızarsa hemen devre dışı bırak.

## AWS CLI
~~~bash
# AWS CLI v2'yi kur (işletim sistemin için dokümana bak), sonra:
aws configure sso                 # IAM Identity Center üzerinden giriş yap
aws sts get-caller-identity       # ben kimim? (her zaman önce bunu kontrol et)

aws s3 mb s3://my-lab-data-2026 --region eu-central-1   # bucket oluştur (adlar küreseldir)
aws s3 cp results.tsv s3://my-lab-data-2026/project1/
aws s3 ls s3://my-lab-data-2026/project1/
aws s3 sync data/raw/ s3://my-lab-data-2026/project1/raw/ --dryrun   # önizleme
aws s3 sync data/raw/ s3://my-lab-data-2026/project1/raw/
aws s3 cp s3://my-lab-data-2026/project1/results.tsv .
~~~
§aws s3 sync§ rsync gibidir: yalnızca yeni ya da değişmiş dosyaları kopyalar. Gerçek klasörler olmadığına dikkat et: §project1/raw/§ yalnızca nesne anahtarının bir önekidir.

## Depolama sınıfları ve maliyet temelleri
¦ S3 sınıfı ¦ Ne için ¦ Kabaca
¦ Standard ¦ sık kullanılan veri ¦ GB-ay başına yaklaşık 0,023 USD (us-east-1)
¦ Intelligent-Tiering ¦ erişim örüntüsü bilinmeyen veri ¦ nesneleri otomatik olarak daha ucuz katmanlara taşır
¦ Glacier Instant / Flexible ¦ nadiren okunan arşivler ¦ çok daha ucuz depolama, geri alma ücretleri
¦ Glacier Deep Archive ¦ yıllarca saklaman gereken ham FASTQ ¦ en ucuzu; geri alma saatler sürer
Fatura üç parçadan oluşur: **depolama** (GB-ay), **istekler** (bin işlem başına) ve internete **veri çıkışı** (çoğu zaman GB başına yaklaşık 0,09 USD). Yükleme ücretsizdir; 2 TB'lık bir veri setini indirmek değildir. Fiyatlar bölgeye göre değişir ve zamanla değişir: her zaman resmi fiyat sayfalarını ve AWS Pricing Calculator'ı kontrol et.

@ex
Başka bir ülkedeki bir iş birlikçinin her ay S3 bucket'ından 500 GB BAM dosyasına ihtiyacı var. Hangi maliyet baskın olur ve ne yapabilirsin?
@hint
Faturanın üç parçasına bak.
@sol
Veri çıkışı (GB başına yaklaşık 0,09 USD ile ayda kabaca 45 USD), 500 GB'ı Standard'da saklamaktan (yaklaşık 11,5 USD) daha büyüktür. Seçenekler: yalnızca ihtiyaç duydukları türetilmiş dosyaları paylaş (VCF'ler, sayımlar), aynı bölgede hesaplama çalıştırmalarına izin ver ya da aktarımı onların hesabı ödesin diye "Requester Pays" kullan.

@ex
CLI ile bir bucket oluştur, bir klasör yükle, listele, sonra bucket'ı tamamen sil.
@hint
§aws s3 rb§ bir bucket'ı kaldırır; §--force§ önce içeriği siler.
@sol
~~~bash
aws s3 mb s3://yourname-test-2026 --region eu-central-1
aws s3 sync ./demo s3://yourname-test-2026/demo/
aws s3 ls --recursive --human-readable --summarize s3://yourname-test-2026/
aws s3 rb s3://yourname-test-2026 --force
~~~

@ex
Karşılıkları doldur: AWS Batch, S3, Lambda için Google Cloud ve Azure.
@hint
Karşılaştırma tablosunu kullan, sonra bir satırı resmi karşılaştırma sayfasıyla kontrol et.
@sol
Batch → Google Cloud Batch / Azure Batch; S3 → Cloud Storage / Blob Storage; Lambda → Cloud Run functions / Azure Functions.

@ex
**Terminalde:** bir komut §AccessDenied§ ile başarısız oluyor. Herhangi bir izni değiştirmeden önce CLI'ının gerçekte hangi kimliği, profili ve bölgeyi kullandığını bul ve oturumun geri kalanı için §lab§ profiline geç.
@hint
§aws configure list§ her ayarın nereden geldiğini gösterir (ortam, yapılandırma dosyası). §AWS_PROFILE§ sonraki her komut için adlandırılmış bir profil seçer.
@sol
~~~bash
aws configure list                  # kullanılan profil, kimlik bilgisi kaynağı ve bölge
aws configure list-profiles         # ~/.aws/config içindeki tüm profiller
export AWS_PROFILE=lab              # bundan sonra bu profili kullan
aws sso login                       # süresi dolduysa SSO oturumunu yenile
aws sts get-caller-identity --query Arn --output text
aws configure get region
~~~
Çoğu zaman "izin sorunu" yalnızca yanlış profil ya da bölgedir (bucket §eu-central-1§'de yaşıyor, CLI §us-east-1§'i gösteriyor).

@ex
**Terminalde:** §s3://my-lab-data-2026/project1/§ altındaki toplam boyutu raporla ve en büyük beş nesnesini, en büyüğü önce olacak şekilde listele.
@hint
§aws s3 ls --recursive --summarize§ sonda toplamları yazdırır. Sıralama için §aws s3api list-objects-v2§, §sort_by§ ve §reverse§ içeren bir JMESPath §--query§ kabul eder.
@sol
~~~bash
aws s3 ls s3://my-lab-data-2026/project1/ --recursive --human-readable --summarize | tail -n 2

aws s3api list-objects-v2 --bucket my-lab-data-2026 --prefix project1/ \
  --query "reverse(sort_by(Contents, &Size))[:5].[Key, Size]" --output table
~~~
CLI burada sayfalamayı senin yerine halleder. §s3api§'deki boyutlar bayt cinsindendir.

@project
Ücretsiz katmanda bir AWS hesabı oluştur (ya da kurumununkini kullan), güvenli hale getir (MFA, SSO kullanıcısı, 5 USD bütçe uyarısı), sonra bir sonuç klasörünü önce dry run ile S3'e senkronize eden ve saklanan toplam boyutu yazdıran §upload.sh§ yaz. README'de 1 TB FASTQ'yu Standard'da ve Deep Archive'da tutmanın aylık maliyetini, kullandığın fiyat sayfalarının linkleriyle tahmin et.

@res docs | AWS CLI: using high-level S3 commands | https://docs.aws.amazon.com/cli/latest/userguide/cli-services-s3-commands.html | Örneklerle cp, sync, ls, mb ve rb.
@res docs | Amazon S3 user guide | https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html | Bucket'lar, nesneler, depolama sınıfları ve izinler.
@res docs | AWS Budgets | https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html | Harcamadan önce uyarı kur.
@res tool | AWS Pricing Calculator | https://calculator.aws/ | Depolama, hesaplama ve aktarım maliyetini tahmin et.
@res docs | Google Cloud: compare AWS and Azure services | https://cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison | Üç bulut arasında resmi servis eşleştirmesi.
@res course | AWS Skill Builder | https://skillbuilder.aws/ | Ücretsiz resmi kurslar; "AWS Cloud Practitioner Essentials" ile başla.
@res video | Amazon Web Services on YouTube | https://www.youtube.com/@AmazonWebServices | Resmi eğitimler ve konferans konuşmaları; S3 ve IAM temellerini ara.
@res blog | Last Week in AWS | https://www.lastweekinaws.com/ | Haftalık bülten ve blog; özellikle AWS maliyetleri ve fatura sürprizlerinde iyi.

@check Nesne depolama ile normal bir dosya sistemi arasındaki farkı açıklayabiliyorum
@check S3, EC2, Batch ve Lambda'nın GCP ve Azure adlarını biliyorum
@check Hesabımda MFA, bir SSO kullanıcısı ve bütçe uyarısı var
@check CLI ile S3'e veri kopyalıyor ve senkronize ediyorum, dry run kullanarak
@check Bir veri seti için depolama ve aktarım maliyetini tahmin edebiliyorum
@check Erişim anahtarlarını asla koda ya da Git'e koymuyorum
@check İzinlerde hata ayıklamadan önce kimliğimi, profilimi ve bölgemi CLI'dan kontrol ediyorum
`,

intermediate: String.raw`
@time 8–10 saat
@goal En az ayrıcalıklı IAM politikaları yazmak ve anahtarlar yerine rolleri kullanmak
@goal Bir EC2 instance'ını başlatmak, ona bağlanmak ve kapatmak
@goal Bir instance tipi seçmek ve spot instance'ları güvenle kullanmak
@goal boto3 ile Python'dan S3'e erişmek
@goal Maliyeti kontrol etmek için yaşam döngüsü kuralları ve etiketler uygulamak

## Pratikte IAM
- Bir **politika** (policy), kaynaklar üzerinde izin verilen (ya da reddedilen) eylemlerin bir JSON belgesidir.
- Bir **kullanıcı** (user), uzun süreli kimlik bilgilerine sahip bir kişi ya da programdır (programlar için kaçın).
- Bir **rol** (role), bir kişinin, bir EC2 instance'ının ya da bir Batch işinin **üstlendiği** ve geçici kimlik bilgileri aldığı izinler kümesidir. Her yerde rolleri tercih et.
- **En az ayrıcalık** (least privilege): yalnızca gereken eylemleri, yalnızca gereken kaynaklar üzerinde ver.
~~~json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListProjectPrefix",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::my-lab-data-2026",
      "Condition": {"StringLike": {"s3:prefix": ["project1/*"]}}
    },
    {
      "Sid": "ReadWriteProjectObjects",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::my-lab-data-2026/project1/*"
    }
  ]
}
~~~
§ListBucket§'in bucket ARN'sine, §GetObject§'in ise nesne ARN'lerine (§/*§ ile) uygulandığına dikkat et. Bunları karıştırmak, bir politikanın "çalışmamasının" en yaygın nedenidir.
!> Bir uygulama için asla §"Action": "*"§ ile §"Resource": "*"§ kullanma. Ayrıca gerçekten veri yayımlamıyorsan S3 **Block Public Access**'i açık tut (varsayılan).

## EC2: bir öğleden sonralık makine
~~~bash
# herkese açık bir SSM parametresiyle güncel bir Amazon Linux 2023 imaj ID'si bul
AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \
      --query Parameter.Value --output text)

aws ec2 create-key-pair --key-name lab-key --query KeyMaterial --output text > lab-key.pem
chmod 400 lab-key.pem

aws ec2 run-instances --image-id "$AMI" --instance-type t3.large --key-name lab-key \
  --iam-instance-profile Name=lab-s3-access \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=project,Value=project1}]'

aws ec2 describe-instances --filters Name=tag:project,Values=project1 \
  --query 'Reservations[].Instances[].[InstanceId,State.Name,PublicIpAddress]' --output table

ssh -i lab-key.pem ec2-user@<public-ip>
aws ec2 terminate-instances --instance-ids i-0123456789abcdef0   # işin bitince
~~~
Instance profile bir rol ekler; böylece makinedeki kod hiçbir anahtar olmadan S3'ü okuyabilir. **Durdurulmuş** (stopped) instance'lar disklerinin ücretini ödemeye devam eder; **sonlandırılmış** (terminated) olanlar yok olur. SSH'ye izin veren bir güvenlik grubu bunu yalnızca senin IP'ne açmalı; ya da SSH yerine Session Manager kullan.

## Instance seçmek
¦ Aile ¦ Neye göre optimize ¦ Biyoinformatik örneği
¦ t, m (genel) ¦ dengeli CPU ve bellek ¦ küçük betikler, notebook'lar
¦ c (hesaplama) ¦ çok sayıda CPU ¦ hizalama, varyant çağırma
¦ r, x (bellek) ¦ bol RAM ¦ genom birleştirme, büyük tek hücre nesneleri
¦ g, p (GPU) ¦ GPU'lar ¦ derin öğrenme, GPU ile basecalling
¦ i (depolama) ¦ hızlı yerel NVMe ¦ yoğun geçici I/O
**Spot instance**'lar boş kapasiteyi büyük indirimle (çoğu zaman %60–90) kullanır ama iki dakikalık uyarıyla geri alınabilir. Yeniden başlayabilen işler için kullan: toplu işler ve yeniden denemeli pipeline görevleri. **Savings Plans / reserved instance**'lar sürekli açık kullanımın fiyatını düşürür.

## boto3: Python'dan S3
~~~python
import boto3
s3 = boto3.client("s3")             # kimlik bilgileri SSO profilinden ya da rolden gelir

s3.upload_file("counts.tsv", "my-lab-data-2026", "project1/counts.tsv")

paginator = s3.get_paginator("list_objects_v2")      # 1000'den fazla nesne sayfalama ister
for page in paginator.paginate(Bucket="my-lab-data-2026", Prefix="project1/"):
    for obj in page.get("Contents", []):
        print(obj["Key"], obj["Size"])

url = s3.generate_presigned_url("get_object",          # geçici paylaşım linki
        Params={"Bucket": "my-lab-data-2026", "Key": "project1/counts.tsv"},
        ExpiresIn=3600)
~~~
pandas ve DuckDB §s3://§ yollarını doğrudan okuyabilir (pandas §s3fs§ üzerinden; DuckDB §httpfs§ uzantısı üzerinden).

## Yaşam döngüsü kuralları ve etiketler
~~~json
{"Rules": [{
  "ID": "archive-raw-fastq",
  "Filter": {"Prefix": "project1/raw/"},
  "Status": "Enabled",
  "Transitions": [{"Days": 30, "StorageClass": "DEEP_ARCHIVE"}],
  "AbortIncompleteMultipartUpload": {"DaysAfterInitiation": 7}
}]}
~~~
~~~bash
aws s3api put-bucket-lifecycle-configuration --bucket my-lab-data-2026 \
  --lifecycle-configuration file://lifecycle.json
~~~
Her kaynağı §project§ ve §owner§ ile **etiketle**, sonra Cost Explorer kimin ne harcadığını göstersin diye bunları maliyet dağıtım etiketi (cost allocation tag) olarak etkinleştir.

@ex
Bir programın §s3://refs-bucket/genomes/§ altındaki her şeyi okumasına (ama yazmamasına ya da silmemesine) ve o öneki listelemesine izin veren bir politika yaz.
@hint
İki ifade: önek koşullu, bucket üzerinde §s3:ListBucket§; nesne ARN'si üzerinde §s3:GetObject§.
@sol
~~~json
{"Version": "2012-10-17", "Statement": [
  {"Effect": "Allow", "Action": "s3:ListBucket",
   "Resource": "arn:aws:s3:::refs-bucket",
   "Condition": {"StringLike": {"s3:prefix": ["genomes/*"]}}},
  {"Effect": "Allow", "Action": "s3:GetObject",
   "Resource": "arn:aws:s3:::refs-bucket/genomes/*"}
]}
~~~

@ex
8 saatlik birleştirme (assembly) işin 256 GB RAM gerektiriyor. Spot'ta çalıştırdın ve 6 saat sonra kesildi. Neyi değiştirmelisin?
@hint
İş kaldığı yerden devam edebilir mi? On-demand'ın maliyeti, 6 saati tekrar tekrar kaybetmeye kıyasla ne olur?
@sol
Checkpoint alamayan uzun bir iş spot için kötü bir seçimdir. On-demand çalıştır (bellek optimize r ailesinden bir instance) ya da işi devam ettirilebilir yap (S3'e checkpoint) ve spot'u koru. Spot'u örnek başına hizalama gibi kısa, yeniden denenebilir görevler için sakla.

@ex
boto3 ile bir önek altındaki 1 GB'tan büyük tüm nesneleri listele ve toplam boyutlarını GB olarak yazdır.
@hint
Paginator'ı kullan ve §1024**3§'ü aşan §obj["Size"]§ değerlerini topla.
@sol
~~~python
import boto3
s3 = boto3.client("s3"); total = 0
for page in s3.get_paginator("list_objects_v2").paginate(Bucket="my-lab-data-2026", Prefix="project1/"):
    for o in page.get("Contents", []):
        if o["Size"] > 1024**3:
            print(o["Key"]); total += o["Size"]
print(round(total / 1024**3, 1), "GB")
~~~

@ex
**Terminalde:** "unutulan kaynaklar" taraması yap. Hesabında etkin olan her bölgede, çalışan ya da durdurulmuş instance'ları ve hiçbir şeye bağlı olmayan EBS volume'larını listele.
@hint
§aws ec2 describe-regions --query "Regions[].RegionName" --output text§ bölge adlarını verir; bunlar üzerinde döngü kur ve §--region§ geçir. Bağlı olmayan volume'ların durumu §available§'dır.
@sol
~~~bash
for r in $(aws ec2 describe-regions --query "Regions[].RegionName" --output text); do
  echo "== $r"
  aws ec2 describe-instances --region "$r" \
    --filters Name=instance-state-name,Values=running,stopped \
    --query "Reservations[].Instances[].[InstanceId, InstanceType, State.Name]" --output text
  aws ec2 describe-volumes --region "$r" --filters Name=status,Values=available \
    --query "Volumes[].[VolumeId, Size, CreateTime]" --output text
done
~~~
Listelenen her şey para harcıyor. Durdurulmuş instance'lar volume'larının ücretini ödemeye devam eder ve bağlı olmayan volume'lar hiçbir şey yapmadan tam ücret öder.

@ex
**Terminalde:** 1. alıştırmadaki salt okunur politikayı bir role eklemeden önce CLI'dan IAM politika simülatörüyle test et: bir genom dosyası üzerinde §GetObject§'e izin verilmeli, §PutObject§ ve §DeleteObject§ reddedilmeli.
@hint
§aws iam simulate-custom-policy§, §file://§ ile verdiğin bir politika belgesini listelediğin eylemler ve kaynak ARN'leri için değerlendirir.
@sol
~~~bash
aws iam simulate-custom-policy \
  --policy-input-list file://refs-read.json \
  --action-names s3:GetObject s3:PutObject s3:DeleteObject \
  --resource-arns arn:aws:s3:::refs-bucket/genomes/hg38.fa \
  --query "EvaluationResults[].[EvalActionName, EvalDecision]" --output table
~~~
Beklenen: §s3:GetObject allowed§, diğer ikisi §implicitDeny§. Politikaları bu şekilde test etmek, onları dağıtıp bir işin başarısız olmasını beklemekten çok daha hızlıdır.

@project
Bir proje öneki için en az ayrıcalıklı S3 politikasına sahip bir rol oluştur, o rolle etiketlenmiş bir EC2 instance'ı başlat, küçük bir analiz çalıştır (örneğin S3'ten çekilen dosyalar üzerinde FastQC, sonuçlar boto3 ile geri yüklenir), sonra instance'ı sonlandır. Ham veriyi 30 gün sonra arşivleyen bir yaşam döngüsü kuralı ekle. Her komutu, politikayı ve Cost Explorer'daki gerçek maliyeti belgele.

@res docs | IAM policies and permissions | https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies.html | Politika yapısı ve değerlendirme mantığı.
@res docs | IAM security best practices | https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html | Roller, geçici kimlik bilgileri ve en az ayrıcalık.
@res docs | Amazon EC2 instance types | https://aws.amazon.com/ec2/instance-types/ | Aileler ve boyutlar.
@res docs | Boto3 S3 guide | https://boto3.amazonaws.com/v1/documentation/api/latest/guide/s3.html | Yüklemeler, indirmeler, paginator'lar ve presigned URL'ler.
@res docs | S3 lifecycle configuration | https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html | Geçişler ve süre dolumları.
@res tool | IAM policy simulator | https://policysim.aws.amazon.com/ | Bir politikanın neye izin verdiğini kullanmadan önce test et.
@res practice | flAWS | http://flaws.cloud/ | Gerçek S3 ve IAM yanlış yapılandırmaları ve saldırganların bunları nasıl kullandığı üzerine ücretsiz uygulamalı oyun.
@res blog | AWS Security Blog | https://aws.amazon.com/blogs/security/ | IAM, en az ayrıcalık ve veri koruma üzerine resmi yazılar.

@check En az ayrıcalıklı politikalar yazıyorum ve bucket ile nesne ARN'leri farkını biliyorum
@check Erişim anahtarları yerine roller ve instance profile'lar kullanıyorum
@check CLI'dan EC2 instance'larını başlatıyor, etiketliyor, bağlanıyor ve sonlandırıyorum
@check CPU, bellek ya da GPU iş yükleri için instance aileleri seçiyorum
@check Spot instance'ların ne zaman iyi ya da kötü bir seçim olduğunu biliyorum
@check Python'dan S3'ü sayfalı listelemeyle okuyup yazıyorum
@check Bir yaşam döngüsü kuralı ve maliyet dağıtım etiketleri yapılandırdım
@check Bir kabuk döngüsüyle bölgeler arasında unutulmuş instance ve volume'ları buluyorum
`,

advanced: String.raw`
@time 10–12 saat
@goal Nextflow pipeline'larını S3 work dizinli AWS Batch üzerinde çalıştırmak
@goal Altyapıyı Terraform ile kod olarak tanımlamak
@goal Bir genomik iş yükü için güvenli, maliyet bilinçli bir mimari tasarlamak
@goal Maliyetleri izlemek, sahiplerine atamak ve korkuluklar (guardrail) koymak
@goal Yönetilen alternatifleri bilmek (Seqera Platform, AWS HealthOmics, Google Batch)

## AWS Batch üzerinde Nextflow
AWS Batch, konteyner işlerini bir **iş kuyruğundan** (job queue) bir **hesaplama ortamında** (compute environment; senin için başlatıp durdurduğu EC2 ya da spot instance'lar) çalıştırır. Nextflow her process'i bir Batch işi olarak gönderir ve ara dosyaları S3'te saklar.
~~~groovy
// nextflow.config
profiles {
  awsbatch {
    process.executor = 'awsbatch'
    process.queue    = 'nf-spot-queue'
    workDir          = 's3://my-lab-nf-work/work'
    aws.region       = 'eu-central-1'
    aws.batch.cliPath = '/home/ec2-user/miniconda/bin/aws'  // yalnızca AMI'n CLI'ı bu şekilde içeriyorsa
    process.errorStrategy = { task.exitStatus in [137, 143] ? 'retry' : 'terminate' }
    process.maxRetries = 3
  }
}
~~~
~~~bash
nextflow run nf-core/rnaseq -r 3.19.0 -profile awsbatch \
  --input s3://my-lab-data-2026/project1/samplesheet.csv \
  --outdir s3://my-lab-data-2026/project1/results \
  --genome GRCh38 -resume
~~~
Bugün daha basiti: Seqera'nın **Wave**'i ile birlikte **Fusion**'ı etkinleştir; böylece görevler S3'ü, imajın içinde AWS CLI olmadan yerel bir dosya sistemiymiş gibi okuyup yazar (§fusion.enabled = true§, §wave.enabled = true§). 137 ve 143 çıkış kodları genellikle görevin öldürüldüğü (bellek ya da spot geri alımı) anlamına gelir, bu yüzden bunları yeniden denemek mantıklıdır.
!> S3 work dizini her çalışmada büyür ve asla otomatik olarak temizlenmez. §work/§ nesnelerinin birkaç gün sonra süresini dolduran bir yaşam döngüsü kuralı ekle ve nihai sonuçları ayrı bir öneke kopyala.

## Kod olarak altyapı
Konsolda tıklamak öğrenmek için uygundur, ama tekrarlanabilir değildir. Terraform (ya da açık kaynak çatalı OpenTofu) kaynakları incelediğin ve sürümlediğin dosyalarda tanımlar:
~~~hcl
terraform {
  required_providers { aws = { source = "hashicorp/aws", version = "~> 6.0" } }
}
provider "aws" { region = "eu-central-1" }

resource "aws_s3_bucket" "work" {
  bucket = "my-lab-nf-work"
  tags   = { project = "project1", owner = "me" }
}

resource "aws_s3_bucket_lifecycle_configuration" "work" {
  bucket = aws_s3_bucket.work.id
  rule {
    id     = "expire-work"
    status = "Enabled"
    filter { prefix = "work/" }
    expiration { days = 7 }
  }
}
~~~
~~~bash
terraform init      # provider'ları indir
terraform plan      # neyin değişeceğini göster: her seferinde oku
terraform apply     # değişiklikleri yap
terraform destroy   # bu yapılandırmanın oluşturduğu her şeyi kaldır
~~~
Birden fazla kişi çalıştığında Terraform state'ini uzakta sakla (bir S3 backend'i) ve state dosyalarını asla commit etme: sır içerebilirler.

## Bir genomik proje için referans mimari
¦ Konu ¦ Tercih
¦ Durağan veri ¦ S3, şifreleme açık (varsayılan SSE-S3 ya da daha sıkı kontrol için SSE-KMS), Block Public Access, sonuçlar için sürümleme
¦ Hesaplama ¦ spot kuyruğu ve on-demand yedek kuyruğu olan AWS Batch
¦ Ağ ¦ özel alt ağlar; S3 trafiği NAT ücretlerinden kaçsın diye bir S3 gateway endpoint
¦ Erişim ¦ insanlar için SSO, işler için roller, proje başına bir önek ya da bucket
¦ Denetim ¦ CloudTrail açık, loglar ayrı bir hesapta ya da bucket'ta tutulur
¦ Maliyet ¦ etiketler, proje başına bütçeler, work ve ham veride yaşam döngüsü
¦ Hassas veri ¦ bölge ve servis seçmeden önce onam ve mevzuatı (KVKK, GDPR, HIPAA) kontrol et

## Alışkanlık olarak maliyet kontrolü
- **Cost Explorer**'ı aç ve her hafta etikete göre gruplayarak bak.
- **AWS Budgets** eylemleri, bir eşik aşıldığında bildirim gönderebilir ya da kısıtlayıcı politikalar uygulayabilir.
- NAT gateway'ler, boşta duran load balancer'lar, bağlı olmayan EBS volume'ları ve unutulan GPU instance'ları klasik sürpriz faturalardır.
- Dalgalı pipeline'lar için spot + sıfıra otomatik ölçekleme (Batch min vCPU = 0), boştayken hiçbir şey ödememen demektir.

## Yönetilen alternatifler
¦ Seçenek ¦ Ne ekler
¦ Seqera Platform ¦ Nextflow çalıştırmalarını herhangi bir bulutta ya da HPC'de başlatır ve izler; Batch ortamlarını senin için oluşturur
¦ AWS HealthOmics ¦ yönetilen iş akışı çalıştırmaları (Nextflow, WDL, CWL) ve genomik için optimize depolama
¦ Google Cloud Batch ¦ Cloud Storage work dizinli Nextflow executor'ı §google-batch§
¦ Azure Batch ¦ Blob Storage'lı Nextflow executor'ı §azurebatch§

@ex
Batch üzerindeki bir Nextflow çalıştırması, spot'ta birkaç dakika sonra 137 ile çıkan görevlerle başarısız oluyor. İki olası nedeni ve her birini ele alan yapılandırmayı listele.
@hint
137 = SIGKILL ile öldürüldü.
@sol
(1) Bellek yetersizliği: yeniden denemede belleği artır, örneğin §errorStrategy 'retry'§ ile §memory = { 8.GB * task.attempt }§. (2) Spot geri alımı: §maxRetries§ ile 137/143'te yeniden dene ve gerekirse son deneme için bir on-demand kuyruğu tut (Batch, §aws.batch.maxSpotAttempts§ ile de yeniden deneyebilir).

@ex
Sürümlemesi açık ve herkese açık erişimi engellenmiş özel bir S3 bucket'ı için Terraform yaz.
@hint
Ayrı kaynaklar: §aws_s3_bucket_versioning§ ve §aws_s3_bucket_public_access_block§.
@sol
~~~hcl
resource "aws_s3_bucket" "results" { bucket = "my-lab-results-2026" }

resource "aws_s3_bucket_versioning" "results" {
  bucket = aws_s3_bucket.results.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_public_access_block" "results" {
  bucket                  = aws_s3_bucket.results.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
~~~

@ex
Aylık faturan 300 USD arttı ve bunun çoğu "NAT Gateway data processing". Ne oldu ve nasıl düzeltirsin?
@hint
Özel alt ağlardaki Batch instance'ları S3'ten veri indiriyor.
@sol
Özel alt ağlardan S3'e giden trafik, işlenen GB başına ücret alan bir NAT gateway'den geçti. S3 trafiği NAT'ı atlasın diye özel alt ağların yönlendirme tablolarına bir S3 gateway VPC endpoint'i (ücretsiz) ekle. Ayrıca önbelleğe alınabilecek ya da aynı bölgedeki ECR'den sunulabilecek konteyner imajı çekmelerini de kontrol et.

@ex
**Terminalde:** sonuç bucket'ı için tam ve dikkatli bir Terraform döngüsünden geç: biçimlendir, doğrula, bir planı dosyaya kaydet, tam olarak o planı uygula, Terraform'un artık neyi yönettiğini listele, sonra bucket'ı yeniden adlandır ve yeni planın ne dediğini oku.
@hint
§terraform plan -out=tfplan§ planı kaydeder; §terraform apply tfplan§ onu tekrar sormadan uygular. Bir planda §~§ yerinde güncelleme, §-/+§ ise silip yeniden oluşturma demektir.
@sol
~~~bash
terraform fmt && terraform validate
terraform plan -out=tfplan
terraform apply tfplan
terraform state list
# düzenle: bucket = "my-lab-results-2026-v2"
terraform plan
~~~
Bir S3 bucket'ını yerinde yeniden adlandırmak mümkün değildir, bu yüzden plan §-/+ ... must be replaced§ gösterir: eski bucket (ve §force_destroy§ ile içeriği) silinir. Her apply'dan önce planlarda "replace" ve "destroy" satırlarını okumak, veri kaybını önleyen alışkanlıktır.

@ex
**Terminalde:** AWS Batch üzerindeki bir Nextflow çalıştırması hatalarla bitti. Hangi görevlerin hangi çıkış koduyla başarısız olduğunu bul, sonra başarısız bir görevin hata çıktısını doğrudan S3'ten oku.
@hint
§nextflow log§ çalıştırmaları listeler; bir çalıştırma adıyla görevleri listeler, §-f§ alanları seçer ve §-F§ filtreler. Her görevin work dizininde §.command.err§ ve §.command.log§ bulunur.
@sol
~~~bash
nextflow log                                           # çalıştırma adını bul, örn. tiny_curie
nextflow log tiny_curie -f name,status,exit,workdir -F 'status == "FAILED"'
aws s3 cp s3://my-lab-nf-work/work/3f/1a2b3c.../.command.err -    # "-" terminale yazdırır
aws batch list-jobs --job-queue nf-spot-queue --job-status FAILED \
  --query "jobSummaryList[].[jobName, statusReason]" --output table
~~~
Batch §statusReason§ alanı, host'un geri alınıp alınmadığını (spot) ya da konteynerin kendi kendine çıkıp çıkmadığını söyler; §.command.err§ ise aracın kendisinin neden başarısız olduğunu söyler.

@project
Terraform ile bir S3 work bucket'ı (7 günde süresi dolan), bir sonuç bucket'ı (sürümlü, özel), minimum 0 vCPU'lu spot üzerinde bir Batch hesaplama ortamı, bir iş kuyruğu ve IAM rollerini oluştur. Üzerinde §nf-core/rnaseq -profile test§ çalıştır, sonra §terraform destroy§. Cost Explorer'dan toplam maliyeti raporla ve mimariyi README'de çiz. (Batch ortamını oluşturmak için Seqera Platform'un ücretsiz katmanını kullanmak kabul edilebilir bir kestirmedir; neyi oluşturduğunu açıkla.)

@res docs | Nextflow: Amazon Web Services | https://www.nextflow.io/docs/latest/aws.html | Batch executor, S3 work dizinleri ve gerekli izinler.
@res docs | AWS Batch user guide | https://docs.aws.amazon.com/batch/latest/userguide/what-is-batch.html | Hesaplama ortamları, iş kuyrukları ve spot.
@res course | Terraform: Get started on AWS | https://developer.hashicorp.com/terraform/tutorials/aws-get-started | Resmi uygulamalı eğitim.
@res docs | Seqera: Fusion file system | https://docs.seqera.io/fusion | Fusion'ın görevlerin S3'ü yerel dosya sistemi gibi kullanmasını nasıl sağladığı.
@res docs | AWS Well-Architected: cost optimization pillar | https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html | Bulut maliyetlerini kontrol altında tutmanın ilkeleri ve uygulamaları.
@res docs | AWS HealthOmics | https://docs.aws.amazon.com/omics/latest/dev/what-is-healthomics.html | Genomik için yönetilen iş akışları.
@res book | Terraform: Up & Running (Yevgeniy Brikman) | https://www.terraformupandrunning.com/ | Terraform üzerine standart kitap: state, modüller, test ve ekip iş akışları.
@res blog | Seqera blog | https://seqera.io/blog/ | Bulutta Nextflow çalıştırma, Fusion, Wave ve maliyet ayarı üzerine yazılar.

@check AWS Batch (ya da başka bir bulut toplu iş servisi) üzerinde nesne depolama work dizinli bir Nextflow pipeline'ı çalıştırdım
@check Spot kesintilerini ve bellek kaynaklı sonlandırmaları yeniden denemelerle ele alıyorum
@check Bulut kaynaklarını Terraform plan ve apply ile oluşturup yok ediyorum
@check Bir genomik proje için depolama, hesaplama, ağ ve erişim tasarlayabiliyorum
@check Yaygın sürpriz maliyetleri (NAT, boştaki kaynaklar, work dizinleri) açıklayıp önleyebiliyorum
@check Yönetilen seçenekleri ve ne zaman zaman kazandırdıklarını biliyorum
@check Terraform planlarında yeniden oluşturmaları okuyor ve başarısız bulut görevlerinde terminalden hata ayıklıyorum
`
}
});
