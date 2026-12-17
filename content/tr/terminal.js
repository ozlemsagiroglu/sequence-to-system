S2S.tr({
id: "terminal",
title: "Terminal ve shell",
blurb: "Terminalini kur, dosya gezginine uzanmayı bırak, büyük biyolojik dosyaları incele, küçük araçları pipe'larla birleştir ve güvenli şekilde hata veren Bash script'leri yaz.",
tiers: {

beginner: String.raw`
@time 8–10 saat
@goal Windows'ta (WSL) ya da macOS'ta bir Bash terminali kurmak ve nano ile dosya düzenlemek
@goal Mutlak ve göreli yollarla dosya sisteminde dolaşmak
@goal Dosya gezgini olmadan dosya ve klasör oluşturmak, kopyalamak, taşımak ve silmek
@goal Büyük metin ve gzip dosyalarının içine editör açmadan bakmak
@goal Komutları pipe ve yönlendirme ile birleştirmek, dosya izinlerini okumak
@goal Herhangi bir komutun yardımına kendi başına ulaşmak

## Terminal neden önemli?
Neredeyse her biyoinformatik aracı, her hesaplama kümesi ve her bulut makinesi bir shell üzerinden yönetilir. Tıklamak on dosya için işe yarar; yazmak on bin dosya için işe yarar, script olarak kaydedilebilir ve seneye birebir tekrarlanabilir. Bu seviyenin amacı komut ezberlemek değil, terminali dosyalarla çalışmanın **varsayılan** yolu yapmak. Yaklaşık iki hafta yavaş gelir, sonra her dosya gezgininden hızlı hale gelir.

## Terminalini kur
### Windows: WSL2 + Ubuntu
PowerShell'i **yönetici olarak** aç ve şunu çalıştır:
~~~powershell
wsl --install
~~~
İstendiğinde bilgisayarı yeniden başlat. Bu komut varsayılan olarak Ubuntu ile WSL2'yi kurar; ilk açılışta bir Linux kullanıcı adı ve parola seçersin (parola §sudo§ içindir, yazarken ekranda hiçbir şey görünmez). Microsoft Store'dan **Windows Terminal**'i kur ve açılır menüden "Ubuntu"yu seç. Sonra sistemi bir kez güncelle:
~~~bash
sudo apt update && sudo apt upgrade -y
~~~
¦ Ne yapmak istiyorsun… ¦ Bunu yap
¦ Linux'tan Windows dosyalarına ulaşmak ¦ §cd /mnt/c/Users/<kullanici-adin>/Desktop§
¦ Windows Gezgini'nden Linux dosyalarına ulaşmak ¦ adres çubuğuna §\\wsl$\Ubuntu§ (ya da §\\wsl.localhost\Ubuntu§) yaz
¦ bulunduğun Linux klasörünü Gezgin'de açmak ¦ §explorer.exe .§
¦ klasörü VS Code'da açmak ¦ §code .§ (önce VS Code'a "WSL" eklentisini kur)
> Projeleri §/mnt/c§ altında değil, Linux ev klasöründe (§~/projects/...§) tut. Windows/Linux sınırının ötesindeki dosya erişimi çok daha yavaştır; FASTQ boyutundaki verilerde bu fark hissedilir.

### macOS
**Terminal**'i (ya da iTerm2'yi) aç. Varsayılan shell zsh'tir ve bu sayfadaki her şey için Bash ile neredeyse aynıdır; bir eğitim ısrar ederse §bash§ yazarak geçiş yapabilirsin. Komut satırı geliştirici araçlarını §xcode-select --install§ ile kur, ek araçlar için Homebrew (§brew install ...§) kullan.

### Terminalden çıkmadan dosya düzenle: nano
§nano notes.md§ bir dosyayı açar (yoksa oluşturur). Kısayollar ekranın altında yazar; §^§ Ctrl demektir.
¦ Tuşlar ¦ İşlem
¦ Ctrl+O, sonra Enter ¦ kaydet ("write out")
¦ Ctrl+X ¦ çık (gerekirse kaydetmeyi sorar)
¦ Ctrl+W ¦ ara
¦ Ctrl+K / Ctrl+U ¦ satırı kes / yapıştır
¦ Alt+U ¦ geri al

## Tek paragrafta shell
Terminal bir penceredir; **shell** (genellikle Bash ya da zsh) onun içinde çalışan, yazdığını okuyup çalıştıran ve sonucu yazdıran programdır. Her komutun şekli aynıdır: §komut -seçenekler argümanlar§. §ls -lh data/§ içinde komut §ls§, §-lh§ iki kısa seçenek (uzun format, okunabilir boyutlar), §data/§ ise argümandır. İmlecin önündeki §me@laptop:~/proj$§ gibi metin **prompt**'tur: kullanıcı, makine, bulunduğun klasör. Eğitimlerde baştaki §$§ "bunu yaz" demektir; §$§ işaretinin kendisini yazma.

## Neredeyim, burada ne var?
~~~bash
pwd                 # bulunduğun klasörü yazdır
ls                  # dosyaları listele
ls -lah             # uzun liste, gizli dosyalar dahil, okunabilir boyutlar
cd data/raw         # bir klasöre gir (göreli yol)
cd /home/me/proj    # mutlak yol: / ile başlar
cd ..               # bir üst klasör
cd ~                # ev klasörün (sadece cd de olur)
cd -                # bir önceki klasöre dön
~~~
§/§ ile başlayan yollar **mutlak**tır; diğer her şey bulunduğun yere **göreli**dir. §.§ bulunduğun klasör, §..§ üst klasör, §~§ ev klasörün.

## Saatler kazandıran klavye kısayolları
¦ Tuşlar ¦ Ne yapar
¦ Tab ¦ dosya ya da komut adını tamamlar; iki kez basınca seçenekleri listeler
¦ Yukarı / Aşağı ¦ önceki komutlarda gezinir
¦ Ctrl+R ¦ geçmişte arar: eski komutun bir kısmını yaz, daha eski eşleşmeler için tekrar Ctrl+R
¦ Ctrl+A / Ctrl+E ¦ satırın başına / sonuna gider
¦ Ctrl+W / Ctrl+U ¦ önceki kelimeyi / imlecin önündeki her şeyi siler
¦ Ctrl+C ¦ çalışan komutu (ya da yarım yazılmış satırı) iptal eder
¦ Ctrl+D ¦ girdinin sonu; boş prompt'ta shell'i kapatır
¦ Ctrl+L ¦ ekranı temizler (§clear§ ile aynı)
¦ §!!§ ¦ son komutu tekrarlar, ör. §sudo !!§
¦ §!$§ ¦ önceki komutun son argümanı, ör. §mkdir results§ sonra §cd !$§

## Tıklamaların yerine komutlar
¦ Dosya gezgininde… ¦ Terminalde
¦ bir klasörü açarsın ¦ §cd klasor§
¦ içinde ne olduğuna boyutlarıyla bakarsın ¦ §ls -lh§ (boyuta göre sıralı: §ls -lhS§)
¦ yeni klasör oluşturursun ¦ §mkdir -p results/qc§
¦ dosyayı yeniden adlandırırsın ¦ §mv old.txt new.txt§
¦ dosya / klasör kopyalarsın ¦ §cp a.txt b.txt§ / §cp -r refs/ refs_backup/§
¦ başka klasöre taşırsın ¦ §mv *.bam alignments/§
¦ silersin ¦ §rm dosya§ / §rm -r klasor§ (geri dönüşüm kutusu yok)
¦ adına göre dosya ararsın ¦ §find . -name '*.vcf.gz'§
¦ dosyaların içinde ararsın ¦ §grep -rn 'BRCA1' notes/§
¦ klasörün ne kadar büyük olduğuna bakarsın ¦ §du -sh data/§
¦ boş disk alanına bakarsın ¦ §df -h .§
¦ arşiv açarsın ¦ §unzip x.zip§ ya da §tar -xzf x.tar.gz§
¦ dosya indirirsin ¦ §curl -LO https://...§ ya da §wget https://...§
¦ varsayılan programla açarsın ¦ §explorer.exe dosya§ (WSL) ya da §open dosya§ (macOS)

## Oluşturma, kopyalama, taşıma, silme
~~~bash
mkdir -p results/qc/fastqc     # -p üst klasörleri de oluşturur, varsa hata vermez
touch notes.md                 # boş bir dosya oluştur
cp sample.fastq.gz backup/     # dosya kopyala
cp -r refs/ refs_backup/       # klasörü içeriğiyle kopyala
mv old_name.txt new_name.txt   # yeniden adlandır (ya da taşı)
rm unwanted.txt                # sil: geri dönüşüm kutusu yok
rm -r tmp/                     # klasörü ve içeriğini sil
~~~
!> §rm§ kalıcıdır. §rm -r something*§ çalıştırmadan önce §ls something*§ çalıştır ve neyle eşleştiğini oku. Öğrenirken §-i§ ekle (§rm -ri§), her silmeden önce sorsun.

## Küçük test dosyalarını kendin oluştur
Pratik için gerçek veriye ihtiyacın yok. Bir **here-document** birkaç satırı bir dosyaya yazar:
~~~bash
cat > tiny.fastq <<'EOF'
@read1
ACGTNACGTA
+
IIIIIIIIII
@read2
GGGCCCAAAT
+
IIIIIIIIII
EOF
gzip -k tiny.fastq        # tiny.fastq.gz oluşturur, orijinali de tutar
~~~
İki §EOF§ satırı arasındaki her şey dosyaya gider. İlk §'EOF'§ işaretini tırnak içine almak, shell'in içerideki §$§ işaretlerini değiştirmesini engeller.

## Dosyaların içine bakmak
¦ Komut ¦ Ne yapar ¦ Tipik kullanım
¦ §head -n 8 file§ ¦ ilk 8 satır ¦ başlığa ya da ilk FASTQ okumalarına bakmak
¦ §tail -n 20 file§ ¦ son 20 satır ¦ log dosyasının sonu
¦ §tail -f log.txt§ ¦ büyüyen dosyayı izler ¦ çalışan bir işi takip etmek
¦ §less file§ ¦ kaydırarak oku; §/kelime§ arar, §q§ çıkar ¦ herhangi bir büyük dosya
¦ §less -S file§ ¦ uzun satırları kaydırmadan göster ¦ geniş tablolar, VCF
¦ §wc -l file§ ¦ satır sayar ¦ kayıt sayısı
¦ §zcat file.gz | head§ ¦ gzip'i açmadan okur ¦ FASTQ, VCF
¦ §cut -f 1,3 file.tsv§ ¦ sekmeyle ayrılmış 1. ve 3. sütunları tutar ¦ tablolar
¦ §cut -d, -f 2 file.csv§ ¦ virgülle ayrılmış dosyanın sütunları ¦ CSV
¦ §sort§, §uniq -c§ ¦ satırları sıralar; art arda tekrar eden satırları sayar ¦ sayımlar

Bir FASTQ kaydı tam 4 satırdır, yani okuma sayısı satır ÷ 4'tür:
~~~bash
echo $(( $(zcat sample_R1.fastq.gz | wc -l) / 4 ))
~~~
(macOS'ta §zcat§ yerine §gzcat§ ya da §gzip -cd§ kullan.)

## Pipe ve yönlendirme
Pipe (§|§) bir komutun çıktısını bir sonrakine gönderir. Böyle birleştirilen küçük araçlar gerçek soruları yanıtlayabilir:
~~~bash
# Hangi kromozomlarda en çok varyant var?
grep -v '^#' calls.vcf | cut -f 1 | sort | uniq -c | sort -k1,1nr | head
~~~
Soldan sağa oku: başlık satırlarını at, 1. sütunu tut, sırala, aynı satır gruplarını say, sayıya göre sırala (sayısal, ters), ilk 10'u göster. Pipe'ları **adım adım** kur: ilk komutu §| head§ ile çalıştır, çıktıya bak, sonra bir sonraki adımı ekle.

¦ Sembol ¦ Anlamı
¦ §> out.txt§ ¦ çıktıyı dosyaya yaz (üzerine yazar!)
¦ §>> out.txt§ ¦ dosyanın sonuna ekle
¦ §2> err.txt§ ¦ hata mesajlarını dosyaya yaz
¦ §&> all.txt§ ¦ çıktı ve hataları tek dosyaya (Bash)
¦ §< in.txt§ ¦ dosyayı girdi olarak kullan

## Joker karakterler
§*§ herhangi karakterlerle, §?§ tam olarak bir karakterle, §[12]§ listelenenlerden biriyle eşleşir. §ls *_R1.fastq.gz§ tüm read-1 dosyalarını listeler. Deseni komut çalışmadan önce **shell** genişletir; bu yüzden §echo *.txt§ bir desenin neyle eşleşeceğini gösterir. Süslü parantez liste üretir: §mkdir -p proj/{data,results,scripts}§.

## İzinler: ls -l çıktısını okumak
~~~text
-rwxr-xr--  1 me  lab  1.2K Mar 3 10:15 run_qc.sh
drwxr-x---  4 me  lab  4.0K Mar 3 10:10 data
~~~
İlk karakter türdür (§-§ dosya, §d§ klasör, §l§ link). Ardından **kullanıcı** (sahip), **grup** ve **diğerleri** için üçer §rwx§ grubu gelir: okuma, yazma, çalıştırma. Bir klasör için "çalıştırma", "içine girebilir" demektir.
~~~bash
chmod +x run_qc.sh        # script'i çalıştırılabilir yap
./run_qc.sh               # bulunduğun klasörden çalıştır
chmod 600 ~/.ssh/id_ed25519   # özel anahtar: sadece sen okuyup yazabilirsin
chmod -R g+r shared/      # gruba okuma izni ver, alt klasörlerle birlikte
~~~
Bir script'i çalıştırırken "Permission denied" görmek neredeyse her zaman çalıştırma izninin eksik olduğu ya da sahibi olmadığın bir yere yazmaya çalıştığın anlamına gelir.

## Ortam değişkenleri ve PATH
~~~bash
echo $HOME              # ev klasörün
echo $PATH              # komutların arandığı klasörler, : ile ayrılmış
which python            # "python" yazınca hangi dosya çalışıyor
export GENOME=~/refs/GRCh38.fa    # bu oturum için bir değişken
~~~
§fastqc§ yazdığında shell, §$PATH§ içindeki klasörlere soldan sağa bakar. Kendi script'lerini her yerden çalıştırmak için onları §~/bin§ içine koy ve bu klasörü başlangıç dosyanda PATH'e ekle (Bash için §~/.bashrc§, zsh için §~/.zshrc§):
~~~bash
mkdir -p ~/bin
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc        # yeni terminal açmadan yeniden yükle
~~~

## AI olmadan yardım bulmak
- §man ls§: tam kılavuz (§q§ ile çık, §/desen§ ile ara).
- §ls --help§: çoğu GNU aracı için kısa özet.
- §type cmd§ ya da §which cmd§: gerçekte neyin çalışacağı.
- §tldr tar§: sık kullanılan komutlar için topluluk örnekleri (§tldr§ istemcisini kur ya da web sitesini kullan).
- [explainshell.com](https://explainshell.com/) herhangi bir komut satırını parçalarına ayırır.

## Günlük 15 dakikalık alıştırma
Üç hafta boyunca her iş günü bunu yap. Terminali doğal hissettiren şey bilgi değil, alışkanlıktır.
1. **3 dk, gezin:** terminali projende aç, listele, iki alt klasöre gir ve §cd -§ ile geri dön, §du -sh *§ ile boyutlara bak.
2. **5 dk, tek soru:** bir dosya hakkındaki gerçek bir soruyu pipe ile yanıtla (kaç okuma var, hangi örnekte en çok satır var, hangi genler iki kez geçiyor).
3. **4 dk, tek seçenek:** bugün kullandığın bir komutun §man§ sayfasını aç ve bilmediğin bir seçeneği dene.
4. **3 dk, not al:** komutu ve tek satırlık açıklamasını §~/cheatsheet.md§ dosyasına ekle (§nano ~/cheatsheet.md§ ya da §echo "..." >> ~/cheatsheet.md§).
> İlk iki haftanın kuralı: her dosya işlemi (oluşturma, yeniden adlandırma, taşıma, kopyalama, silme, arşiv açma, indirme) terminalde yapılır. Kendini dosya gezginini açarken yakalarsan kapat ve komutu yukarıdaki tabloda bul.

@ex
**Isınma.** Dosya gezgini kullanmadan: ev klasörüne git, §practice/day1§ oluştur, içine gir ve bulunduğun yerin tam yolunu yazdır.
@hint
§cd§, §mkdir -p§, §cd§, §pwd§. Az önce oluşturduğun klasöre girmek için §cd !$§ kullanabilirsin.
@sol
~~~bash
cd ~
mkdir -p practice/day1
cd practice/day1
pwd
~~~

@ex
§project/data/raw§, §project/results§ ve §project/scripts§ klasörlerini **tek** komutla oluştur, sonra tüm klasörleri göster.
@hint
§mkdir -p§ birden çok yol kabul eder, süslü parantez genişletmesi §{a,b}§ bunları üretir. §find project -type d§ klasörleri yazdırır.
@sol
~~~bash
mkdir -p project/{data/raw,results,scripts}
find project -type d
~~~

@ex
Dersteki iki okumalı §tiny.fastq§ dosyasını here-document ile oluştur, §gzip -k§ ile sıkıştır ve §.gz§ dosyasındaki okumaları tek komutla say.
@hint
Her okuma dört satırdır. Açılmış akışın satırlarını §wc -l§ ile say ve §$(( ))§ ile 4'e böl.
@sol
~~~bash
echo $(( $(zcat tiny.fastq.gz | wc -l) / 4 ))    # 2 yazdırır
~~~

@ex
Başlık satırı §sample<TAB>condition§ olan ve beş örnek içeren (üç "control", iki "treated") bir §samples.tsv§ oluştur. Sonra her koşulda kaç örnek olduğunu yazdır.
@hint
Here-document içinde gerçek bir sekme yazabilirsin (ya da §printf§ ile §\t§ kullan). Başlığı §tail -n +2§ ile atla, sonra §cut -f 2 | sort | uniq -c§.
@sol
~~~bash
printf "sample\tcondition\nS1\tcontrol\nS2\tcontrol\nS3\ttreated\nS4\tcontrol\nS5\ttreated\n" > samples.tsv
tail -n +2 samples.tsv | cut -f 2 | sort | uniq -c
#       3 control
#       2 treated
~~~

@ex
Ev klasöründeki dosyaları boyuta göre (en büyük önce) okunabilir boyutlarla listele, sonra içindeki en büyük üç klasörü bul.
@hint
§ls -lhS§ dosyaları boyuta göre sıralar. Klasörler için §du -sh *§ boyutları verir; bunu §sort -h§ (okunabilir sayısal sıralama) ve §tail -n 3§ ile birleştir.
@sol
~~~bash
cd ~
ls -lhS
du -sh */ | sort -h | tail -n 3
~~~

@ex
nano ile "Hello from the terminal" ve bugünün tarihini yazdıran bir §hello.sh§ yaz. §./hello.sh§ olarak çalıştır. İzinleri düzeltmeden önce hangi hatayı görürsün ve nasıl düzeltirsin?
@hint
İlk satır §#!/usr/bin/env bash§, sonra iki §echo§ satırı; §date§ tarihi yazdırır. Çalıştırma iznini ekleyene kadar "Permission denied" görürsün.
@sol
~~~bash
nano hello.sh
# nano içinde şunu yaz:
#   #!/usr/bin/env bash
#   echo "Hello from the terminal"
#   date
# Ctrl+O, Enter ile kaydet; Ctrl+X ile çık
./hello.sh            # bash: ./hello.sh: Permission denied
chmod +x hello.sh
./hello.sh
~~~

@ex
§hello.sh§ dosyasını **her** klasörden sadece §hello.sh§ yazarak çalıştırılabilir yap. Shell'in hangi dosyayı bulduğunu kontrol et.
@hint
§~/bin§ oluştur, script'i oraya taşı, §~/bin§ klasörünü §~/.bashrc§ (ya da §~/.zshrc§) içinde PATH'e ekle, yeniden yükle, sonra §which§ kullan.
@sol
~~~bash
mkdir -p ~/bin
mv hello.sh ~/bin/
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
cd /tmp && hello.sh
which hello.sh        # /home/<sen>/bin/hello.sh
~~~

@ex
§ls tiny.fastq missing.txt§ çalıştır. Normal çıktıyı §out.txt§, hatayı §err.txt§ içine tek komutla kaydet ve iki dosyayı da göster. Sonra tekrar et ve ikisini de §all.log§ sonuna ekle.
@hint
§>§ standart çıktıyı, §2>§ standart hatayı yönlendirir; §&>>§ ikisini birden ekler (Bash).
@sol
~~~bash
ls tiny.fastq missing.txt > out.txt 2> err.txt
cat out.txt     # tiny.fastq
cat err.txt     # ls: cannot access 'missing.txt': No such file or directory
ls tiny.fastq missing.txt &>> all.log
~~~

@project
Küçük, herkese açık bir FASTQ dosyasını (örneğin [nf-core test veri setlerinden](https://github.com/nf-core/test-datasets)) yalnızca terminali kullanarak (§curl -LO§) indir. Yeni bir proje klasöründe nano ile şunları içeren bir §notes.md§ yaz: okuma sayısı, ilk okumanın uzunluğu (§head -n 2 | tail -n 1 | tr -d '\n' | wc -c§) ve en sık görülen beş ilk-10-baz dizisi (§awk 'NR % 4 == 2' | cut -c 1-10 | sort | uniq -c | sort -nr | head -5§). Kullandığın her komutu yanıtının altına yapıştır. Projenin tamamını bir kez bile dosya gezgini açmadan yap.

@res course | The Unix Shell (Software Carpentry) | https://swcarpentry.github.io/shell-novice/ | Standart uygulamalı ders; örnek verisiyle 1–5. bölümleri yap.
@res practice | Command line basics (sandbox.bio) | https://sandbox.bio/tutorials/terminal-basics | Tarayıcıda biyoinformatik dosyalarıyla gerçek bir terminal: kurulum gerekmez.
@res book | The Linux Command Line (William Shotts) | https://linuxcommand.org/tlcl.php | Ücretsiz kitap; 1. kısım bu seviyenin tamamını derinlemesine anlatır.
@res video | The Missing Semester: Course overview + the shell | https://missing.csail.mit.edu/2020/course-shell/ | MIT dersi (video ve notlar); iyi bir ikinci anlatım.
@res course | Ryan's Linux Tutorial | https://ryanstutorials.net/linuxtutorial/ | Küçük alıştırmalı kısa, sade sayfalar; tekrar için ideal.
@res book | Bite Size Command Line! (Julia Evans) | https://wizardzines.com/zines/bite-size-command-line/ | Resimli kitapçık; her sayfada bir komut. Ücretli ama çok iyi bir başvuru kaynağı.
@res docs | Install WSL (Microsoft) | https://learn.microsoft.com/en-us/windows/wsl/install | Sorun gidermeyi de içeren resmi kurulum rehberi.
@res tool | tldr pages | https://tldr.sh/ | Sık kullanılan komutlar için man sayfalarından kısa, pratik örnekler.

@check Terminalim kurulu (WSL Ubuntu ya da macOS) ve proje dosyalarımın nerede durduğunu biliyorum
@check Mutlak ve göreli yol arasındaki farkı açıklayabiliyorum
@check Terminalden tereddüt etmeden klasör oluşturup yeniden adlandırıyor, taşıyor ve siliyorum
@check Tab tamamlamayı ve Ctrl+R'yi her gün kullanıyorum
@check nano ile bir dosyayı düzenleyip kaydediyorum
@check gzip'li bir FASTQ'daki okumaları tek komutla sayıyorum
@check Bir sütunu saymak için cut, sort ve uniq ile pipe kurabiliyorum
@check §>§ işaretinin ne zaman üzerine yazdığını biliyor, eklemek için §>>§ kullanıyorum
@check §ls -l§ izinlerini okuyor ve "Permission denied" hatasını §chmod +x§ ile düzeltiyorum
@check İnternette aramadan önce seçeneklere §man§ ya da §--help§ ile bakıyorum
`,

intermediate: String.raw`
@time 10–12 saat
@goal grep ve düzenli ifadelerle metin aramak
@goal awk ile sütunları filtrelemek, yeniden düzenlemek ve özetlemek
@goal sed ile akışları düzenlemek
@goal FASTA, FASTQ, GTF, BED ve VCF dosyaları hakkındaki gerçek soruları komut satırından yanıtlamak
@goal Dosyaları bulmak ve her biri üzerinde bir komut çalıştırmak
@goal Argüman ve döngü içeren küçük, yeniden kullanılabilir bir Bash script'i yazmak

## Alıştırma dosyalarını oluştur
Bunları bir kez oluştur; bu seviyedeki tüm örnekler ve alıştırmalar bunları kullanır.
~~~bash
mkdir -p ~/practice/int && cd ~/practice/int

cat > seqs.fa <<'EOF'
>geneA some description
ATGGCGTACG
TTAGC
>geneB
ATGAAATTTGGGCCC
>geneC another one
ATGNNNACGT
EOF

printf "chr1\t100\t600\tpeak1\nchr1\t1000\t3500\tpeak2\nchr2\t50\t250\tpeak3\nchrX\t700\t2700\tpeak4\n" > peaks.bed

printf "##fileformat=VCFv4.2\n#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\nchr1\t120\t.\tA\tG\t50\tPASS\tDP=30\nchr1\t900\t.\tAT\tA\t20\tPASS\tDP=12\nchr2\t75\t.\tC\tT\t99\tPASS\tDP=45\nchrX\t1500\t.\tG\tC,T\t35\tPASS\tDP=20\n" > calls.vcf

printf 'chr1\tensembl\tgene\t100\t900\t.\t+\t.\tgene_id "G1"; gene_name "TP53";\nchr1\tensembl\texon\t100\t300\t.\t+\t.\tgene_id "G1"; gene_name "TP53";\nchr2\tensembl\tgene\t50\t400\t.\t-\t.\tgene_id "G2"; gene_name "BRCA1";\nchrX\tensembl\tgene\t600\t3000\t.\t+\t.\tgene_id "G3"; gene_name "XIST";\n' > genes.gtf
~~~

## grep: satır bulmak
~~~bash
grep -c '^>' seqs.fa                   # FASTA başlıklarını say
grep -v '^#' calls.vcf | head          # yorum satırlarını at
grep -i 'error' run.log                # büyük/küçük harf duyarsız
grep -n 'TP53' genes.gtf               # satır numaralarını göster
grep -E 'chr(1|2)\b' peaks.bed         # genişletilmiş regex: alternatifler
grep -w 'TP53' genes.txt               # yalnızca tam kelime
grep -r 'TODO' scripts/                # bir klasörde alt klasörlerle birlikte ara
grep -o 'gene_name "[^"]*"' genes.gtf  # yalnızca eşleşen kısmı yazdır
~~~
Desenleri tek tırnak içine al; böylece shell §*§, §$§ ya da §!§ karakterlerine dokunmaz.

### Düzenli ifadelerin temelleri
¦ Desen ¦ Eşleştiği şey
¦ §^§ / §$§ ¦ satır başı / sonu
¦ §.§ ¦ herhangi bir karakter
¦ §*§ §+§ §?§ ¦ önceki öğeden 0+, 1+, 0 ya da 1 (§+§ ve §?§ için §-E§ gerekir)
¦ §[ACGT]§ ¦ bu karakterlerden biri; §[^ACGT]§ diğer her şey
¦ §\b§ ¦ kelime sınırı (GNU grep)
¦ §(a|b)§ ¦ a ya da b (§-E§ ile)
¦ §{3}§ ¦ önceki öğeden tam üç tane (§-E§ ile)

## awk: sütunlar ve koşullar
awk bir dosyayı satır satır okur, her satırı §$1§, §$2§ … alanlarına böler ve §koşul { eylem }§ çalıştırır.
~~~bash
# QUAL > 30 (6. sütun) olan varyantları tut, başlıkları atla
awk -F'\t' '!/^#/ && $6 > 30' calls.vcf

# BED aralıklarının toplam ve ortalama uzunluğu
awk -F'\t' '{ len = $3 - $2; sum += len } END { print NR, sum, sum/NR }' peaks.bed

# ilişkisel dizi ile kromozom başına sayım
awk -F'\t' '!/^#/ { n[$1]++ } END { for (c in n) print c, n[c] }' calls.vcf

# başlığı ve 2. sütunu "treated" olan satırları yazdır
awk -F'\t' 'NR == 1 || $2 == "treated"' samples.tsv

# sütunların sırasını değiştir ve çıktıda sekmeleri koru
awk -F'\t' -v OFS='\t' '{ print $4, $1, $2, $3 }' peaks.bed
~~~
§-F'\t'§ girdi ayırıcısını, §OFS§ çıktı ayırıcısını belirler; §NR§ satır numarası, §NF§ alan sayısıdır; §END§ son satırdan sonra bir kez çalışır.

## sed: akışta değiştirme
~~~bash
sed 's/chr//' peaks.bed                  # her satırdaki ilk "chr"
sed 's/\.fastq\.gz$//' names.txt         # bir son eki kaldır
sed -n '1,5p' file                       # yalnızca 1–5. satırları yazdır
sed '/^$/d' file                         # boş satırları sil
sed -i.bak 's/old/new/g' config.txt      # yerinde düzenle, .bak kopyası tut
~~~
!> Yedek son eki olmadan §sed -i§ dosyayı geri alınamaz şekilde yeniden yazar. Önce §-i§ olmadan test et. macOS'ta §sed -i§ bir argüman ister: §sed -i '' 's/a/b/' file§.

## Biyolojik dosya formatlarına hızlı bakış
¦ Format ¦ Yapı ¦ Koordinatlar ¦ Hızlı bakış
¦ FASTA ¦ §>id açıklama§ sonra dizi satırları (bölünmüş olabilir) ¦ yok ¦ §grep -c '^>'§
¦ FASTQ ¦ 4 satır: §@id§, dizi, §+§, kaliteler ¦ yok ¦ satır ÷ 4
¦ BED ¦ sekmeyle ayrılmış: kromozom, başlangıç, bitiş, … ¦ 0 tabanlı başlangıç, bitiş hariç ¦ §awk '{s+=$3-$2} END{print s}'§
¦ GTF/GFF ¦ 9 sekmeli sütun; öznitelikler 9. sütunda ¦ 1 tabanlı, bitiş dahil ¦ §cut -f3 | sort | uniq -c§
¦ VCF ¦ §##§ meta satırları, §#CHROM§ başlığı, her konum için bir satır ¦ 1 tabanlı ¦ §grep -vc '^#'§
!> BED ile GTF/VCF konumları farklı sayar. BED'deki §chr1 99 200§ aralığı, 1 tabanlı araçlardaki §chr1:100-200§ ile aynı bazlardır. Buradaki bir-eksik/bir-fazla (off-by-one) hataları genomikteki en yaygın hatalar arasındadır.

## find ve xargs
~~~bash
find data/ -name '*.fastq.gz' -size +100M      # büyük FASTQ dosyaları
find . -name '*.tmp' -mtime +7 -delete         # 7 günden eski tmp dosyaları
find data/ -name '*.fastq.gz' | xargs -n 1 -P 4 md5sum > checksums.md5
md5sum -c checksums.md5                        # daha sonra doğrula
~~~
§xargs -P 4§ aynı anda dört işlem çalıştırır; daha fazla CPU çekirdeği kullanmanın ucuz bir yolu. Dosya adlarında boşluk olabilecekse §find ... -print0 | xargs -0 ...§ kullan.

## Değişkenler, döngüler ve koşullar
~~~bash
sample="S01"
echo "Processing $\{sample}"              # süslü parantez adı metinden ayırır
for f in data/*_R1.fastq.gz; do
  base=$(basename "$f" _R1.fastq.gz)       # klasörü ve son eki at
  echo "$base"
done
if [[ -s "results/$\{sample}.bam" ]]; then   # -s: var ve boş değil
  echo "done already"
fi
while read -r id; do                      # bir dosyanın satırları üzerinde döngü
  echo "sample: $id"
done < ids.txt
~~~
Değişkenleri her zaman çift tırnak içine al (§"$f"§): yoksa boşluk içeren dosya adları birden çok argümana bölünür.

## İlk gerçek script'in
~~~bash
#!/usr/bin/env bash
# count_reads.sh: bir klasördeki her FASTQ için okuma sayısını yazdırır
set -euo pipefail

dir="$\{1:?usage: count_reads.sh <folder>}"   # ilk argüman, zorunlu

printf "sample\treads\n"
for f in "$dir"/*.fastq.gz; do
  n=$(( $(zcat "$f" | wc -l) / 4 ))
  printf "%s\t%d\n" "$(basename "$f" .fastq.gz)" "$n"
done
~~~
§chmod +x count_reads.sh§ sonra §./count_reads.sh data/raw > counts.tsv§ ile çalıştır. §set -euo pipefail§ script'i ilk hatada, tanımsız değişkenlerde ve pipe içindeki hatalarda durdurur.

@ex
§seqs.fa§ içindeki dizi kimliklerini §>§ işareti ve açıklama olmadan listele.
@hint
§grep '^>'§ başlıkları tutar; §cut -d' ' -f1§ ilk kelimeyi tutar; §sed 's/^>//'§ §>§ işaretini kaldırır.
@sol
~~~bash
grep '^>' seqs.fa | cut -d' ' -f1 | sed 's/^>//'
# geneA
# geneB
# geneC
~~~

@ex
§seqs.fa§ içindeki her dizinin uzunluğunu yazdır. Dikkat: §geneA§ iki satıra bölünmüş.
@hint
awk'ta başlık satırında önceki kimliği ve uzunluğu yazdır, sonra sıfırla; diğer satırlarda §length($0)§ ekle. Sonuncuyu §END§ içinde yazdır.
@sol
~~~bash
awk '/^>/ { if (id) print id "\t" len; id = substr($1, 2); len = 0; next }
     { len += length($0) }
     END { if (id) print id "\t" len }' seqs.fa
# geneA 15, geneB 15, geneC 10
~~~

@ex
§calls.vcf§ içindeki SNP'leri (REF ve ALT'ın ikisi de tam bir baz) say. Sonra indel'leri say.
@hint
§length($4) == 1 && length($5) == 1§; §#§ ile başlayan satırları atla. İndel'de REF ve ALT uzunlukları farklıdır (basit, tek ALT'lı konumlar için).
@sol
~~~bash
awk -F'\t' '!/^#/ && length($4) == 1 && length($5) == 1' calls.vcf | wc -l   # 2
awk -F'\t' '!/^#/ && $5 !~ /,/ && length($4) != length($5)' calls.vcf | wc -l  # 1
~~~
Çok alelli konum (§C,T§) iki sayımın da dışında kalır; hızlı bir bakış için genellikle istenen budur.

@ex
§peaks.bed§ içinden yalnızca 1000 bp'den uzun aralıkları tut ve bunları §chr1:1001-3500§ gibi 1 tabanlı bölge metinleri olarak yaz.
@hint
Uzunluk §$3 - $2§. BED başlangıcı 0 tabanlıdır, bu yüzden başlangıca 1 ekle; bitiş aynı kalır.
@sol
~~~bash
awk -F'\t' '$3 - $2 > 1000 { print $1 ":" $2 + 1 "-" $3 }' peaks.bed
# chr1:1001-3500
# chrX:701-2700
~~~

@ex
§genes.gtf§ içinden kromozom başına **gen** sayısını (3. sütun "gene") bul ve tüm gen adlarını alfabetik sırayla listele.
@hint
§$3 == "gene"§ koşulu ve bir dizi ile awk. Adlar için §grep -o 'gene_name "[^"]*"'§, sonra §cut -d'"' -f2§ ve §sort -u§.
@sol
~~~bash
awk -F'\t' '$3 == "gene" { n[$1]++ } END { for (c in n) print c, n[c] }' genes.gtf
awk -F'\t' '$3 == "gene"' genes.gtf | grep -o 'gene_name "[^"]*"' | cut -d'"' -f2 | sort -u
# BRCA1  TP53  XIST
~~~

@ex
Bulunduğun klasördeki §S01.R1.fq.gz§ gibi her dosyayı §S01_R1.fastq.gz§ olarak yeniden adlandır. Önce planlanan komutları yazdır, sonra çalıştır. (Test dosyalarını §touch S01.R1.fq.gz S01.R2.fq.gz S02.R1.fq.gz S02.R2.fq.gz§ ile oluştur.)
@hint
§*.R[12].fq.gz§ üzerinde döngü kur; yeni adı §sed -E§ ile üret; deneme çalıştırması (dry run) için §mv§ önüne §echo§ koy.
@sol
~~~bash
for f in *.R[12].fq.gz; do
  new=$(echo "$f" | sed -E 's/\.(R[12])\.fq\.gz$/_\1.fastq.gz/')
  echo mv "$f" "$new"      # çıktı doğru görünce "echo"yu kaldır
done
~~~

@ex
§data/§ içindeki tüm §*_R1.fastq.gz§ dosyalarından, mutlak yollarla §sample,fastq_1,fastq_2§ sütunlu bir §samples.csv§ örnek tablosu oluştur. (Test dosyalarını §mkdir -p data && touch data/A_R1.fastq.gz data/A_R2.fastq.gz data/B_R1.fastq.gz data/B_R2.fastq.gz§ ile oluştur.)
@hint
§realpath§ mutlak yol verir. R2 adını §$\{r1/_R1/_R2}§ ile türet.
@sol
~~~bash
echo "sample,fastq_1,fastq_2" > samples.csv
for r1 in data/*_R1.fastq.gz; do
  r2="$\{r1/_R1/_R2}"
  s=$(basename "$r1" _R1.fastq.gz)
  echo "$s,$(realpath "$r1"),$(realpath "$r2")" >> samples.csv
done
cat samples.csv
~~~
Pek çok nf-core pipeline'ının beklediği girdi formatı tam olarak budur.

@ex
§fasta_stats.sh§ yaz: tek argüman olarak bir FASTA dosyası alsın ve dizi sayısını, toplam uzunluğu ve ortalama uzunluğu yazdırsın. Argüman eksikse kullanım mesajı yazdırmalı, dosya yoksa hata vermeli.
@hint
§$\{1:?usage...}§ eksik argümanı yakalar; §[[ -f "$fa" ]] || { echo ... >&2; exit 1; }§ dosyayı kontrol eder. awk uzunluk mantığını yeniden kullan ve toplamları §END§ içinde hesapla.
@sol
~~~bash
#!/usr/bin/env bash
set -euo pipefail
fa="$\{1:?usage: fasta_stats.sh <file.fa>}"
[[ -f "$fa" ]] || { echo "not found: $fa" >&2; exit 1; }
awk '/^>/ { n++; next } { total += length($0) }
     END { printf "sequences\t%d\ntotal_bp\t%d\nmean_bp\t%.1f\n", n, total, (n ? total/n : 0) }' "$fa"
~~~

@project
Bir FASTQ klasörü alıp örnek adı, okuma sayısı, ortalama okuma uzunluğu ve §N§ içeren okumaların yüzdesini TSV olarak yazan bir §qc_summary.sh§ yaz. §set -euo pipefail§ kullan, klasörün var olduğunu kontrol et, yanlış argümanda kullanım mesajı yazdır ve 40 satırın altında tut. Here-document ile oluşturduğun küçük dosyalarda test et. Örnek bir çalıştırmayı gösteren kısa bir README ile birlikte bir GitHub reposuna koy.

@res course | The Unix Shell: loops, scripts and finding things | https://swcarpentry.github.io/shell-novice/05-loop.html | Carpentries 5–7. bölümler.
@res book | The AWK Programming Language (2nd ed., 2023) | https://awk.dev/ | Dilin yaratıcılarından; günlük iş için yalnızca 1. bölüm yeterli.
@res book | Data Science at the Command Line (2nd ed.) | https://jeroenjanssens.com/dsatcl/ | Ücretsiz çevrimiçi kitap: CSV araçları, pipe'lar ve tek satırlık komutları araca dönüştürmek.
@res video | Missing Semester: Data wrangling | https://missing.csail.mit.edu/2020/data-wrangling/ | Gerçek loglar üzerinde grep, sed, awk ve düzenli ifadeler dersi.
@res docs | GNU grep manual | https://www.gnu.org/software/grep/manual/grep.html | Düzenli ifade ayrıntıları ve tüm seçenekler.
@res docs | GNU sed manual | https://www.gnu.org/software/sed/manual/sed.html | Bol örnekli başvuru kaynağı.
@res practice | Bioinformatics one-liners (Stephen Turner) | https://github.com/stephenturner/oneliners | Okuyup çalıştırıp yeniden yazmak için gerçek tek satırlık komutlar.
@res tool | ShellCheck | https://www.shellcheck.net/ | Bir script yapıştır, olası hataları açıklasın.

@check grep ile çapalar, karakter sınıfları ve §-E§ kullanarak dosyalarda arama yapıyorum
@check awk ile satırları filtreliyor, toplam ya da sayım hesaplıyorum
@check Bölünmüş diziler dahil FASTA dizi uzunluklarını hesaplıyorum
@check BED (0 tabanlı) ile 1 tabanlı koordinatlar arasında tereddüt etmeden dönüşüm yapıyorum
@check GTF sütunundan grep -o ya da awk ile öznitelik çekiyorum
@check Çok sayıda dosyayı önce deneme çalıştırmasıyla güvenle yeniden adlandırıyorum
@check §find§ komutunu §-name§, §-size§ ya da §-mtime§ ile kullanıp sonuçlar üzerinde işlem yapıyorum
@check Değişkenleri tırnak içine alıyorum ve bunun neden önemli olduğunu biliyorum
@check Argümanlı, döngülü ve §set -euo pipefail§ içeren, ShellCheck'ten geçen bir script yazdım
`,

advanced: String.raw`
@time 12–14 saat
@goal Fonksiyonlar, argüman ayrıştırma, trap ve hata mesajlarıyla sağlam Bash yazmak
@goal Özel komut satırı araçlarını (seqkit, samtools, bcftools, bedtools) pipe'larda kullanmak
@goal İşleri paralel çalıştırmak ve oturumu kapattıktan sonra da çalışır tutmak
@goal ssh anahtarları, ssh config, rsync ve tmux ile uzak sunucularda çalışmak
@goal Process substitution kullanmak ve Bash'ten Python'a ne zaman geçileceğini bilmek

## Sağlam script'ler
~~~bash
#!/usr/bin/env bash
set -euo pipefail
IFS=$'\n\t'

log() { printf '[%(%F %T)T] %s\n' -1 "$*" >&2; }   # zaman damgalı, stderr'e
die() { log "ERROR: $*"; exit 1; }

usage() {
  cat <<EOF
Usage: $(basename "$0") -i <input_dir> -o <out_dir> [-t threads] [-n]
  -n  dry run: print what would be done
EOF
  exit 1
}

threads=4
dry=0
while getopts ":i:o:t:nh" opt; do
  case $opt in
    i) in_dir=$OPTARG ;;
    o) out_dir=$OPTARG ;;
    t) threads=$OPTARG ;;
    n) dry=1 ;;
    h|*) usage ;;
  esac
done
[[ -n "$\{in_dir:-}" && -n "$\{out_dir:-}" ]] || usage
[[ -d "$in_dir" ]] || die "input folder not found: $in_dir"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT      # script hata verse bile temizlenir

mkdir -p "$out_dir"
log "using $threads threads, tmp=$tmp, dry=$dry"
~~~
Ana fikirler: hatalar stderr'e gider (§>&2§), böylece çıktı dosyalarını kirletmez; §trap ... EXIT§ temizliği her zaman çalıştırır; §$\{var:-}§, §set -u§ altında bir şeyin tanımlı olup olmadığını kontrol ederken "unbound variable" hatasını önler.

!> §set -e§ şaşırtıcı istisnalara sahiptir: §if§ koşullarının içinde, §&&§ ya da §||§ öncesindeki komutlarda veya bu yerlerden çağrılan fonksiyonlarda tetiklenmez. Önemli komutları açıkça kontrol et.

## Özel araçlar elle yazılmış awk'tan iyidir
Gerçek veride formatları anlayan araçları kullan (bioconda'dan conda/mamba ile kur):
¦ Görev ¦ Komut
¦ FASTA/FASTQ özeti (sayı, uzunluklar, N50) ¦ §seqkit stats -a *.fastq.gz§
¦ Kimliğe göre dizi çekmek ¦ §seqkit grep -f ids.txt seqs.fa > subset.fa§
¦ BAM'de birincil hizalanmış okumaları saymak ¦ §samtools view -c -F 0x904 sample.bam§
¦ Bir bölgedeki okumalar (indeksli BAM) ¦ §samtools view -c sample.bam chr1:1000000-2000000§
¦ VCF'te SNP saymak ¦ §bcftools view -H -v snps calls.vcf.gz | wc -l§
¦ Kaliteye göre filtrelemek ¦ §bcftools view -i 'QUAL>30' -Oz -o pass.vcf.gz calls.vcf.gz§
¦ Genlerle örtüşen pikler ¦ §bedtools intersect -a peaks.bed -b genes.bed -u§
¦ BED dosyasını sıralamak ¦ §sort -k1,1 -k2,2n peaks.bed§
§-F 0x904§ hizalanmamış (0x4), ikincil (0x100) ve ek (0x800) hizalamaları çıkarır; böylece her okuma bir kez sayılır. Bu araçların hepsi stdin'den okuyup stdout'a yazar, dolayısıyla pipe'larla birleşir.

## Process substitution ve here-doc'lar
~~~bash
# iki sıralı kimlik listesini geçici dosya olmadan karşılaştır
comm -12 <(cut -f1 a.tsv | sort -u) <(cut -f1 b.tsv | sort -u)

# iki VCF'in başlıklarını karşılaştır
diff <(bcftools view -h a.vcf.gz) <(bcftools view -h b.vcf.gz)
~~~
§<(cmd)§ bir komutun çıktısını bir dosya adı gibi gösterir.

## Paralel çalışma
~~~bash
# xargs: aynı anda 8 iş
ls data/*_R1.fastq.gz | xargs -P 8 -I{} sh -c 'fastqc -q {} -o qc/'

# GNU parallel: daha açık sözdizimi, loglar ve devam ettirilebilir çalıştırmalar
parallel -j 8 --joblog jobs.log --resume \
  'fastqc -q {} -o qc/' ::: data/*.fastq.gz
~~~
GNU parallel'in §--joblog§ ve §--resume§ seçenekleri yalnızca başarısız ya da eksik işleri yeniden başlatmanı sağlar. Birkaç adımdan fazlası için bir iş akışı yöneticisi (Nextflow) daha iyi bir araçtır.

## Uzaktan çalışma
~~~bash
ssh user@server                      # giriş yap
ssh-keygen -t ed25519                # bir kez anahtar oluştur
ssh-copy-id user@server              # yükle: artık parola yok
rsync -avP data/ user@server:proj/data/     # kopyala, devam ettirilebilir, ilerlemeyi gösterir
rsync -avP --dry-run results/ backup/       # büyük eşitlemeleri her zaman önce önizle
~~~
§ssh hpc§ yazmanın yeterli olması için sunucuları §~/.ssh/config§ dosyasına ekle:
~~~text
Host hpc
    HostName login.cluster.example.org
    User myname
    IdentityFile ~/.ssh/id_ed25519
~~~
§rsync§ sondaki eğik çizgi kuralı: §src/§ içeriği kopyalar, §src§ klasörün kendisini kopyalar.

### tmux ile işleri çalışır tut
¦ İşlem ¦ Tuşlar / komut
¦ adlı yeni oturum ¦ §tmux new -s qc§
¦ ayrıl (çalışmaya devam etsin) ¦ Ctrl+b sonra d
¦ oturumları listele ¦ §tmux ls§
¦ yeniden bağlan ¦ §tmux attach -t qc§
¦ paneli böl ¦ Ctrl+b sonra % (yan yana) ya da " (alt alta)
¦ paneller arasında geç ¦ Ctrl+b sonra bir ok tuşu

## Bash'i ne zaman bırakmalı
Metin listelerinin ötesinde veri yapılarına, gerçek hata yönetimine, ondalıklı hesaplamaya ya da yaklaşık 100 satırdan uzun bir koda ihtiyaç duyduğunda Python'a geç. Bash yapıştırıcıdır; başka programları çalıştırmakta mükemmel, programlama dili olmakta zayıftır.

@ex
Komut adları alan ve eksik olanların hepsini listeleyen açık bir mesajla çıkan bir §check_tools§ fonksiyonu yaz; ör. §check_tools samtools fastqc bwa§.
@hint
§command -v name >/dev/null 2>&1§ komut varsa başarılı olur. Eksik olanları bir dizide topla.
@sol
~~~bash
check_tools() {
  local missing=()
  for t in "$@"; do
    command -v "$t" >/dev/null 2>&1 || missing+=("$t")
  done
  if (( $\{#missing[@]} )); then
    echo "Missing tools: $\{missing[*]}" >&2
    exit 1
  fi
}
~~~

@ex
§trap§ temizliğinin gerçekten çalıştığını göster: geçici bir klasör oluşturan, yolunu yazdıran ve sonra bilerek §false§ ile hata veren bir script yaz. Script bittikten sonra klasörün silindiğini kontrol et.
@hint
§tmp=$(mktemp -d)§, §trap 'rm -rf "$tmp"' EXIT§, §set -e§, sonra §false§. Hata vermeden önce yolu kaydet ve sonra kontrol et.
@sol
~~~bash
cat > trap_demo.sh <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
echo "$tmp" > last_tmp.txt   # yolu daha sonra kontrol etmek için kaydet
touch "$tmp/partial_result"
false                      # bilerek oluşturulan hata
EOF
bash trap_demo.sh; echo "exit code: $?"      # exit code: 1
[[ -d "$(cat last_tmp.txt)" ]] && echo "still there" || echo "temp folder was removed"
~~~

@ex
§metadata.tsv§ dosyasında (1. sütun, başlıklı) bulunan ama §data/§ içinde FASTQ dosyası (§<id>_R1.fastq.gz§) olmayan örnek kimliklerini listele. Geçici dosya kullanma.
@hint
İki sıralı liste ve §comm -23§ (yalnızca ilk listede olan satırlar), process substitution ile.
@sol
~~~bash
comm -23 \
  <(tail -n +2 metadata.tsv | cut -f1 | sort -u) \
  <(ls data/ | sed -n 's/_R1\.fastq\.gz$//p' | sort -u)
~~~

@ex
Bir varyant çağırma çalıştırmasından önce, bir VCF'teki kromozom adlarının referans indeksiyle (§ref.fa.fai§, adlar 1. sütunda) eşleştiğini kontrol et. Yalnızca birinde geçen adları yazdır.
@hint
§comm -3§ iki girdiden birine özgü satırları yazdırır. §.fai§ ve VCF gövdesi üzerinde §cut -f1§ kullan.
@sol
~~~bash
comm -3 \
  <(cut -f1 ref.fa.fai | sort -u) \
  <(grep -v '^#' calls.vcf | cut -f1 | sort -u)
~~~
Tipik bulgu §1§ ile §chr1§ adlandırma farkıdır: boş sonuçların klasik nedeni.

@ex
Bir script, bir URL listesini indirmeli, her birini en fazla 3 kez denemeli ve hâlâ başarısız olan olursa tüm çalıştırmayı durdurmalı. Taslağını çıkar.
@hint
§curl -fsSL --retry 3§ yeniden denemeleri halleder; §-f§ HTTP hatalarını sıfır olmayan çıkış koduna çevirir. URL'leri §while read -r url§ ile oku.
@sol
~~~bash
set -euo pipefail
mkdir -p downloads
while read -r url; do
  [[ -z "$url" || "$url" == \#* ]] && continue
  curl -fsSL --retry 3 -o "downloads/$(basename "$url")" "$url" \
    || { echo "failed: $url" >&2; exit 1; }
done < urls.txt
~~~

@ex
§data/§ altındaki her §.fastq.gz§ dosyasının MD5 sağlama toplamını 4 paralel işlemle hesapla, kaydet ve daha sonra doğrula. Dosya adlarında boşluk olabilir.
@hint
§find -print0§ ile §xargs -0 -P 4 md5sum§; §md5sum -c§ ile doğrula.
@sol
~~~bash
find data/ -name '*.fastq.gz' -print0 | xargs -0 -n 1 -P 4 md5sum > checksums.md5
md5sum -c checksums.md5 | grep -v ': OK$' || echo "all files OK"
~~~
macOS'taki karşılığı §md5 -r§'dir (ya da GNU coreutils kur).

@ex
Yukarıdaki sağlam script iskeletine bir §-n§ deneme çalıştırması seçeneği ekle: açık olduğunda, dosyaları değiştirecek her komut çalıştırılmak yerine yazdırılsın.
@hint
Bir yardımcı yaz: §run() { if (( dry )); then echo "+ $*"; else "$@"; fi; }§ ve yan etkisi olan her komutu onun üzerinden çağır.
@sol
~~~bash
run() {
  if (( dry )); then
    printf '+ %q ' "$@"; echo
  else
    "$@"
  fi
}
run mkdir -p "$out_dir"
for f in "$in_dir"/*.fastq.gz; do
  run cp "$f" "$out_dir/"
done
~~~
§printf %q§ her argümanı tırnaklı yazdırır; böylece deneme çıktısı kopyalanıp olduğu gibi çalıştırılabilir.

@ex
Bir hesaplama kümesi için §~/.ssh/config§ girdisi yaz, sonra projeni Nextflow'un §work/§ klasörünü ve §.git/§ klasörünü hariç tutarak rsync ile oraya kopyala. Önce önizle.
@hint
§Host§, §HostName§, §User§, §IdentityFile§. rsync §--exclude§ seçeneğini birden çok kez alır; §--dry-run§ önizleme yapar.
@sol
~~~bash
cat >> ~/.ssh/config <<'EOF'
Host hpc
    HostName login.cluster.example.org
    User myname
    IdentityFile ~/.ssh/id_ed25519
EOF
chmod 600 ~/.ssh/config
rsync -avP --exclude 'work/' --exclude '.git/' --dry-run ./ hpc:projects/rnaseq/
rsync -avP --exclude 'work/' --exclude '.git/' ./ hpc:projects/rnaseq/
~~~

@project
§qc_summary.sh§ script'ini gerçek bir komut satırı aracına dönüştür: girdi, çıktı, thread sayısı ve deneme çalıştırması için §getopts§ seçenekleri, bir yardım metni, bağımlılık kontrolü, §trap§ ile temizlenen geçici klasör, dosya başına paralel işlem ve stderr'e yazılan bir log. Awk'ından daha hızlı olduğu yerlerde §seqkit stats§ kullan. İki küçük FASTQ dosyası içeren bir §tests/§ klasörü ve çıktıyı kontrol eden bir §bash tests/run.sh§ ekle. Sonra aracı ssh üzerinden, tmux içinde uzak bir makinede (ya da yerine WSL'de) çalıştır ve README'de hangi kısımları neden Python'da yeniden yazacağını anlat.

@res book | Bash Guide (Greg's Wiki) | https://mywiki.wooledge.org/BashGuide | Kesin ve net görüşlü; en iyi ücretsiz Bash metni.
@res docs | Bash Pitfalls | https://mywiki.wooledge.org/BashPitfalls | Elliden fazla yaygın hata ve çözümleri.
@res docs | GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/bash.html | Genişletmeler, trap ve getopts için resmi başvuru.
@res docs | GNU Parallel tutorial | https://www.gnu.org/software/parallel/parallel_tutorial.html | Joblog, devam ettirme ve uzaktan çalıştırma.
@res video | Missing Semester: Command-line environment | https://missing.csail.mit.edu/2020/command-line/ | İş kontrolü, tmux, dotfile'lar ve ssh.
@res book | Bioinformatics Data Skills (Vince Buffalo) | https://www.oreilly.com/library/view/bioinformatics-data-skills/9781449367480/ | 3, 7 ve 12. bölümler genomik için shell klasikleridir.
@res docs | SeqKit documentation | https://bioinf.shenwei.me/seqkit/ | Her alt komut örnekleriyle; hızlı FASTA/FASTQ işleme.
@res practice | OverTheWire: Bandit | https://overthewire.org/wargames/bandit/ | Tamamen ssh üzerinden oynanan bir oyun; her seviye bir komut satırı becerisi öğretir.

@check getopts, kullanım metni, deneme çalıştırması seçeneği ve stderr'e hata yazan script'ler yazıyorum
@check Geçici dosyaları temizlemek için §trap§ kullanıyorum
@check §set -e§ komutunun başlıca istisnalarını biliyorum
@check Elle ayrıştırma yerine pipe'larda seqkit, samtools, bcftools ya da bedtools kullanıyorum
@check Araçları çalıştırmadan önce dosyalar arasında kromozom adlandırma tutarlılığını kontrol ediyorum
@check İşleri xargs ya da GNU parallel ile paralel çalıştırıyorum
@check ssh anahtarları, ssh config dosyası ve deneme çalıştırması ve hariç tutmalarla rsync kullanıyorum
@check Uzun işleri tmux ile çalışır tutuyorum
@check Bir işin ne zaman Bash'ten Python'a taşınması gerektiğini açıklayabiliyorum
`
}
});
