S2S.tr({
id: "git",
title: "Git ve GitHub",
blurb: "Kodundaki her değişikliği kaydet, projeni GitHub'a kendin yükle, branch'lerde korkmadan çalış ve yaptığın her karışıklıktan çıkmayı öğren.",
tiers: {

beginner: String.raw`
@time 8–10 sa
@goal Temel Git terimlerini kendi cümlelerinle açıklamak
@goal Yeni bir bilgisayarda Git'i doğru isim ve e-posta ile bir kez kurmak
@goal Boş bir klasörü repository yapıp GitHub'a tek başına push etmek
@goal GitHub'a HTTPS (credential manager ya da token) veya SSH anahtarıyla kimlik doğrulamak
@goal Günlük döngüyü çalıştırmak: status, add, commit, push, pull
@goal Sık yapılan hataları güvenle geri almak

## Tek paragrafta Git
**Git**, bilgisayarındaki bir proje klasörünün anlık görüntülerini kaydeden bir programdır. Her görüntü bir **commit**'tir: dosyalarının o anki tam hâli ve neden değiştiklerini anlatan bir mesaj. **GitHub** ise repository'nin bir kopyasını internette saklayan bir sitedir; yedeklemek, paylaşmak ve birlikte çalışmak için kullanılır. Git, GitHub olmadan da çalışır; GitHub birkaç barındırma servisinden biridir (GitLab ve Bitbucket da var).

## Bilmen gereken kelimeler
¦ Terim ¦ Anlamı
¦ repository (repo, depo) ¦ Git'in takip ettiği proje klasörü. Geçmiş, içindeki gizli §.git/§ klasöründe durur.
¦ working tree (çalışma alanı) ¦ Şu an gördüğün ve düzenlediğin dosyalar.
¦ staging area / index (hazırlık alanı) ¦ Bekleme odası: §git add§ ile bir sonraki commit'e girmesini seçtiğin değişiklikler.
¦ commit (kayıt noktası) ¦ Yazarı, tarihi, mesajı ve bir önceki commit'e bağlantısı olan kayıtlı anlık görüntü.
¦ hash ¦ Bir commit'in kimliği, ör. §3f9c2ab§ (40 karakterlik kodun kısa hâli).
¦ branch (dal) ¦ Bir commit'i gösteren, yer değiştirebilen bir isim. Varsayılan branch §main§'dir.
¦ HEAD ¦ "Şu an neredesin": genellikle üzerinde çalıştığın branch.
¦ remote (uzak kopya) ¦ Repository'nin başka bir yerdeki kopyası, genellikle GitHub'da.
¦ origin ¦ Ana remote'una verilen geleneksel isim.
¦ clone (klonlamak) ¦ Bir uzak repository'nin geçmişiyle birlikte tam kopyasını indirmek.
¦ fork (çatallamak) ¦ Başka birinin repository'sinin GitHub'daki sana ait kopyası.
¦ fetch (getirmek) ¦ Remote'taki yeni commit'leri dosyalarına dokunmadan indirmek.
¦ pull (çekmek) ¦ fetch + merge: indirip değişiklikleri kendi branch'ine katmak.
¦ push (göndermek) ¦ Yeni commit'lerini remote'a yüklemek.
¦ merge (birleştirmek) ¦ İki branch'in geçmişini birleştirmek.
¦ conflict (çakışma) ¦ İki branch aynı satırları değiştirmiş; Git hangisinin kalacağını sana sorar.
¦ pull request (PR, birleştirme isteği) ¦ GitHub'da bir branch'in diğerine birleştirilmesini isteyen, inceleme ve tartışma sayfası.
¦ .gitignore ¦ Git'in takip etmemesi gereken yolları (veri, gizli bilgiler, çıktılar) listeleyen dosya.
¦ tag (etiket) ¦ Tek bir commit'e verilen sabit isim, ör. §v1.0§.
¦ upstream / tracking branch (takip edilen branch) ¦ Yerel branch'inin push ve pull yaptığı uzak branch, ör. §origin/main§.

## Yeni bilgisayarda bir kerelik kurulum
Git'i kur (Windows'ta git-scm.com'dan **Git for Windows**; Git Bash ve Git Credential Manager içinde gelir). Sonra terminalde:
~~~bash
git --version
git config --global user.name "Your Name"
git config --global user.email "12345678+username@users.noreply.github.com"
git config --global init.defaultBranch main
git config --global core.editor "nano"      # or "code --wait" for VS Code
git config --global core.autocrlf true       # Windows only; use "input" on macOS/Linux
git config --global --list                   # check what you set
~~~
**Noreply e-postan** GitHub'da Settings → Emails altında ("Keep my email addresses private"). Bunu kullanmak kişisel ya da okul adresini herkese açık geçmişin dışında tutar ve GitHub commit'leri yine hesabına bağlar. Commit'lerdeki e-posta hesabındaki hiçbir adresle eşleşmezse, commit'ler senin avatarın yerine yabancı bir isimle görünür.

> §core.autocrlf§, Windows (CRLF) ile Linux/macOS (LF) arasındaki satır sonu farkını yönetir. "LF will be replaced by CRLF" gibi uyarılar normaldir ve zararsızdır.

## Boş klasörden GitHub'a push edilmiş repoya
### Yol A: Önce github.com'da repo oluştur
1. GitHub'da **New repository**'ye tıkla. Bir isim ver, Public ya da Private seç ve README, .gitignore veya lisans **ekleme** (boş repo, ilk çakışmayı önler).
2. Terminalde:
~~~bash
mkdir my-analysis && cd my-analysis
git init                                   # creates .git/
echo "# My analysis" > README.md
git status                                 # README.md is "untracked"
git add README.md
git commit -m "Add README"
git remote add origin https://github.com/USERNAME/my-analysis.git
git remote -v                              # check the URL
git push -u origin main                    # -u remembers origin/main as upstream
~~~
İlk §git push -u§ sonrasında düz §git push§ ve §git pull§ nereye gideceklerini bilir.

### Yol B: GitHub CLI hepsini tek adımda yapar
~~~bash
gh auth login                    # once: follow the prompts, choose HTTPS
cd my-analysis                   # a folder that already has commits
gh repo create my-analysis --public --source=. --remote=origin --push
~~~

## Kimlik doğrulama: GitHub'a kim olduğunu kanıtlamak
GitHub, §git push§ için hesap şifreni kabul etmez. Şunlardan birini kullan:
¦ Yöntem ¦ Nasıl çalışır ¦ Ne için uygun
¦ HTTPS + Git Credential Manager ¦ İlk push tarayıcıda giriş açar; kimlik bilgisi işletim sistemi tarafından güvenle saklanır ¦ Windows ve macOS, en kolay başlangıç
¦ HTTPS + personal access token (PAT) ¦ GitHub'da oluşturduğun uzun, rastgele bir şifre; Git şifre sorduğunda yapıştırırsın ¦ Sunucular, script'ler, tek seferlik erişim
¦ SSH anahtarı ¦ Bilgisayarında bir anahtar çifti; açık (public) yarısı GitHub'a eklenir ¦ Linux'ta, HPC kümelerinde, çok sayıda repoyla günlük çalışma

### Fine-grained personal access token
GitHub'da: Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate. **Sadece gereken repository'yi**, bir **son kullanma tarihini** ve en küçük izni seç (push için Contents: Read and write).
!> Token bir şifredir. Asla bir dosyaya, remote URL'ye, script'e, ekran görüntüsüne ya da sohbet mesajına koyma. Sızarsa aynı ayarlar sayfasından hemen iptal et (revoke). Artık kullanmadığın token'ları sil.

### SSH anahtarları
~~~bash
ssh-keygen -t ed25519 -C "your_email@example.com"   # press Enter for the default path; set a passphrase
cat ~/.ssh/id_ed25519.pub                          # copy this PUBLIC key
# GitHub: Settings → SSH and GPG keys → New SSH key → paste
ssh -T git@github.com                              # "Hi USERNAME! You've successfully authenticated..."
git remote set-url origin git@github.com:USERNAME/my-analysis.git   # switch an HTTPS remote to SSH
~~~
§.pub§ uzantısı olmayan dosyayı asla paylaşma: o senin gizli (private) anahtarın.

## Günlük döngü
¦ Adım ¦ Komut ¦ Ne değişir
¦ 1. Nerede olduğunu gör ¦ §git status§ ¦ hiçbir şey; sadece raporlar
¦ 2. Başkalarının işini al ¦ §git pull§ ¦ branch'in ve dosyaların
¦ 3. Dosyaları düzenle ¦ (editörün) ¦ working tree
¦ 4. Değişiklikleri seç ¦ §git add dosya§ ya da §git add -p§ ¦ staging area
¦ 5. Anlık görüntüyü kaydet ¦ §git commit -m "Neden değişti"§ ¦ yerel geçmiş
¦ 6. Paylaş ¦ §git push§ ¦ GitHub
Küçük ve birbiriyle ilgili değişiklikleri commit'le; mesaj "Bu commit şunu yapacak: …" cümlesini tamamlasın. Örneğin "Add read-count script", "Fix header parsing in VCF reader". Commit mesajları genellikle İngilizce yazılır.

### Git'in sana söylediklerini okumak
~~~bash
git status                    # branch, ahead/behind, staged, unstaged, untracked
git diff                      # unstaged changes, line by line
git diff --staged             # what will go into the next commit
git log --oneline --graph --all --decorate    # compact history with branches
git show 3f9c2ab              # one commit in full
~~~
§git status§ neredeyse her zaman ihtiyacın olan bir sonraki komutu yazar. Başka bir şey yazmadan önce onu oku.

## İlk günden .gitignore
~~~text
# data and results stay out of Git
data/
results/
*.fastq.gz
*.bam
# environments and caches
.venv/
__pycache__/
.ipynb_checkpoints/
# secrets
.env
~~~
§.gitignore§ yalnızca henüz takip edilmeyen dosyaları etkiler. Bir dosyayı zaten commit'lediysen, takibini §git rm --cached dosya§ ile bırak.

## Hataları geri almak
¦ Durum ¦ Güvenli çözüm
¦ Bir dosyayı düzenledin, son commit'teki hâlini geri istiyorsun ¦ §git restore dosya§
¦ Yanlışlıkla bir şeyi stage'ledin ¦ §git restore --staged dosya§
¦ Son commit mesajında yazım hatası var, henüz push edilmedi ¦ §git commit --amend -m "Daha iyi mesaj"§
¦ Son commit'e bir dosyayı eklemeyi unuttun, henüz push edilmedi ¦ §git add dosya§ ardından §git commit --amend --no-edit§
¦ Push edilmiş bir commit yanlıştı ¦ §git revert <hash>§ (onu geri alan yeni bir commit yapar)
!> §git reset --hard§ commit'lenmemiş işi geri dönüşü olmadan siler; §git push --force§ ise GitHub'daki geçmişi herkes için yeniden yazar. Orta seviye bunları açıklayana kadar ikisini de kullanma. Paylaşılan bir branch'e push ettiğin commit'leri asla amend etme ya da yeniden yazma.

## Yapay zekâ olmadan yardım bulmak
§git help commit§ (kısa sürüm için §git commit -h§) kılavuzu gösterir. Ücretsiz **Pro Git** kitabı bu kurstaki neredeyse her sorunun cevabını içerir.

@ex
Ana klasöründe §git-practice§ adında deneme amaçlı bir repository oluştur, bir §README.md§ ekle ve ilk commit'ini yap. Geçmişi göster.
@hint
§mkdir§, §cd§, §git init§, dosyayı oluştur, §git add§, §git commit -m§, §git log --oneline§.
@sol
~~~bash
mkdir ~/git-practice && cd ~/git-practice
git init
echo "# Practice" > README.md
git add README.md
git commit -m "Add README"
git log --oneline
~~~
Diğer tüm alıştırmalar bu klasörde yapılabilir. İstediğin zaman §rm -rf ~/git-practice§ ile silebilirsin.

@ex
İsminin ve e-postanın doğru ayarlandığını kontrol et; e-posta GitHub noreply adresin değilse değiştir.
@hint
§git config --global --list§ ya da §git config user.email§.
@sol
~~~bash
git config user.name
git config user.email
git config --global user.email "12345678+username@users.noreply.github.com"
~~~
Değişiklikten önceki commit'ler eski e-postayı korur; alıştırma için sorun değil.

@ex
§notes.txt§ oluştur, §git status§ çalıştır, dosyayı stage'le, tekrar §git status§ çalıştır, commit'le. Her seferinde status çıktısında neyin değiştiğini kendi cümlelerinle not et.
@hint
Dosya önce "Untracked files"tan "Changes to be committed"a geçer, sonra status'tan kaybolur.
@sol
~~~bash
echo "first note" > notes.txt
git status          # Untracked files: notes.txt
git add notes.txt
git status          # Changes to be committed: new file: notes.txt
git commit -m "Add notes"
git status          # nothing to commit, working tree clean
~~~

@ex
§notes.txt§'yi düzenle; commit'lemeden önce tam olarak hangi satırları değiştirdiğini, §git add§ sonrasında da neyin stage'lendiğini gör.
@hint
§git diff§ stage'lenmemiş değişiklikleri, §git diff --staged§ stage'lenmiş olanları gösterir.
@sol
~~~bash
echo "second note" >> notes.txt
git diff
git add notes.txt
git diff            # now empty
git diff --staged   # shows the added line
git commit -m "Add second note"
~~~

@ex
§README.md§'nin içeriğini yanlışlıkla silip kaydettin. Commit'lenmiş hâlini geri getir.
@hint
Dosya değişmiş ama stage'lenmemiş.
@sol
~~~bash
echo "" > README.md
git status            # modified: README.md
git restore README.md
cat README.md         # back to "# Practice"
~~~

@ex
§data/§ klasörünü ve §*.fastq.gz§ dosyalarını yok sayan bir §.gitignore§ ekle. Çalıştığını kanıtla.
@hint
§data/test.fastq.gz§ oluştur ve §git status§'un onu listelemediğini kontrol et.
@sol
~~~bash
mkdir -p data && touch data/test.fastq.gz extra.fastq.gz
printf "data/\n*.fastq.gz\n" > .gitignore
git status            # only .gitignore is listed
git add .gitignore && git commit -m "Ignore data and FASTQ files"
git check-ignore -v extra.fastq.gz   # shows which rule matches
~~~

@ex
Dersteki yol A ya da yol B ile §git-practice§'i GitHub'da yeni bir private repository'ye push et.
@hint
Yol A: github.com'da boş bir repo oluştur, sonra §git remote add origin ...§ ve §git push -u origin main§. Yol B: §--private --source=. --push§ ile §gh repo create§.
@sol
~~~bash
# Way A
git remote add origin https://github.com/USERNAME/git-practice.git
git push -u origin main
# Way B
gh repo create git-practice --private --source=. --remote=origin --push
~~~
GitHub'daki repository sayfasını yenile: commit'lerin ve dosyaların orada.

@ex
SSH ile kimlik doğrulamayı kur ve deneme reposunun remote'unu HTTPS'ten SSH'ye çevir. Ardından yeni bir commit push et.
@hint
§ssh-keygen -t ed25519§, §.pub§ anahtarını GitHub'a ekle, §ssh -T git@github.com§ ile test et, sonra §git remote set-url§.
@sol
~~~bash
ssh-keygen -t ed25519 -C "you@example.com"
cat ~/.ssh/id_ed25519.pub        # paste into GitHub → Settings → SSH and GPG keys
ssh -T git@github.com
git remote set-url origin git@github.com:USERNAME/git-practice.git
echo "via ssh" >> notes.txt && git commit -am "Test SSH push"
git push
~~~
§git commit -am§, Git'in zaten takip ettiği dosyaları stage'leyip commit'ler; yeni dosyalar için yine §git add§ gerekir.

@project
Gerçek analiz klasörlerinden birini tamamen kendin Git'e al ve GitHub'a koy. Veri, sonuçlar ve ortamlar için bir §.gitignore§, kodun ne yaptığını ve nasıl çalıştırılacağını anlatan bir README yaz; klasörü toparlarken açık mesajlı en az beş küçük commit yap. HTTPS ya da SSH ile push et (URL'de token olmadan). Son olarak bir arkadaşından repoyu klonlamasını ve README'nin yeterli olup olmadığını söylemesini iste.

@res book | Pro Git (free online book) | https://git-scm.com/book/en/v2 | 1. ve 2. bölümler bu seviyedeki her şeyi kapsar (Türkçe çevirisi de var).
@res course | Version Control with Git (Software Carpentry) | https://swcarpentry.github.io/git-novice/ | Araştırmacılar için yazılmış uygulamalı ders.
@res docs | GitHub: Creating a repository and first push | https://docs.github.com/en/repositories/creating-and-managing-repositories/quickstart-for-repositories | Resmi hızlı başlangıç.
@res docs | GitHub: Managing personal access tokens | https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens | Fine-grained token oluşturma, kapsamını sınırlama ve iptal etme.
@res docs | GitHub: Connecting with SSH | https://docs.github.com/en/authentication/connecting-to-github-with-ssh | Anahtar üretme, ekleme ve test etme.
@res video | Missing Semester: Version Control (Git) | https://missing.csail.mit.edu/2020/version-control/ | Komutların arkasındaki veri modelini anlatan MIT dersi.
@res blog | Oh Shit, Git!?! | https://ohshitgit.com/ | En sık yaşanan karışıklıklar için sade dilde çözümler.
@res tool | GitHub CLI manual | https://cli.github.com/manual/ | gh auth login, gh repo create ve fazlası.

@check Repository, commit, branch, remote, push ve pull terimlerini not bakmadan açıklayabiliyorum
@check Git isim ve e-postam ayarlı ve GitHub noreply adresimi kullanıyor
@check Boş bir klasörden repository oluşturup GitHub'a kendim push ettim
@check Credential manager, kapsamı sınırlı bir token ya da SSH anahtarıyla kimlik doğrulayabiliyorum
@check Token'ı asla bir dosyaya, remote URL'ye ya da sohbete koymamam gerektiğini biliyorum
@check Her commit'ten önce §git status§'u okuyorum
@check Neyi commit'lediğimi §git diff§ ve §git diff --staged§ ile kontrol ediyorum
@check Repository'lerimde veriyi ve gizli bilgileri dışarıda tutan bir §.gitignore§ var
@check Bir dosyayı geri yükleyebiliyor, stage'den çıkarabiliyor ve push edilmemiş commit'i amend edebiliyorum
@check Push edilmiş bir commit'i geri almak için reset değil §git revert§ kullanıyorum
`,

intermediate: String.raw`
@time 8–10 sa
@goal Branch'lerde çalışıp onları geri birleştirmek
@goal Merge çakışmalarını adım adım çözmek
@goal GitHub'da pull request, issue ve review kullanmak
@goal Başkasının projesine fork ile katkıda bulunmak
@goal Stash, tag ve release kullanmak; GitHub Pages ile site yayınlamak

## Branch'ler
Branch, §main§'deki çalışan sürüme dokunmadan bir şey denemeni sağlar.
~~~bash
git switch -c add-qc-plot        # create a branch and move to it
# ...edit, add, commit as usual...
git switch main                  # go back
git branch                       # list local branches (* = current)
git branch -a                    # include remote branches
git merge add-qc-plot            # bring the branch into main
git branch -d add-qc-plot        # delete it once merged
git push -u origin add-qc-plot   # or: share the branch on GitHub
~~~
§git switch§ ve §git restore§, §git checkout§'un üstlendiği pek çok işin modern ve daha anlaşılır karşılıklarıdır.

## Merge mi, rebase mi?
¦ ¦ merge ¦ rebase
¦ Ne yapar ¦ İki geçmişi birleştiren bir merge commit'i ekler ¦ Senin commit'lerini diğer branch'in üstüne yeniden uygular
¦ Geçmiş ¦ Ne olduğunu branch'leriyle birlikte aynen gösterir ¦ Düz bir çizgi, okuması daha kolay
¦ Commit'leri yeniden yazar mı? ¦ Hayır ¦ Evet (yeni hash'ler)
¦ Paylaşılan branch'lerde güvenli mi? ¦ Evet ¦ Sadece başka kimsenin kullanmadığı branch'lerde
¦ Tipik komut ¦ §git merge main§ ¦ §git rebase main§ ya da §git pull --rebase§
Pratik kural: kendi push edilmemiş ya da kişisel branch'ini güncellemek için rebase, paylaşılan işi birleştirmek için merge kullan. §git pull§'un nasıl davranacağını bir kez seç: §git config --global pull.rebase false§ (merge) ya da §true§ (rebase).

## Bir çakışmayı çözmek
Çakışma, iki taraf aynı satırları değiştirdiğinde olur. Git durur ve dosyayı işaretler:
~~~text
<<<<<<< HEAD
min_quality = 30
=======
min_quality = 20
>>>>>>> lower-threshold
~~~
1. §git status§ çalıştır: "both modified" dosyaları listeler.
2. Her dosyayı aç, doğru içeriğe karar ver ve üç işaret satırının hepsini sil.
3. Düzelttiğin her dosya için §git add dosya§.
4. §git commit§ (merge için) ya da §git rebase --continue§ (rebase için).
5. Fikrini mi değiştirdin? §git merge --abort§ ya da §git rebase --abort§ başlamadan önceki hâle döndürür.
!> Commit'lemeden önce dosyada §<<<<<<<§ ara. Commit'lenmiş çakışma işaretleri kodu bozar ve gözden kaçması kolaydır.

## Pull request, issue ve review
**Pull request**, GitHub'da bir branch'in §main§'e birleştirilmesini ister. Olağan akış:
~~~bash
git switch -c fix-header-parse
# commit the fix
git push -u origin fix-header-parse
gh pr create --fill              # or use the "Compare & pull request" button on GitHub
gh pr list
gh pr merge --squash --delete-branch
~~~
PR açıklamasına neyin değiştiğini, nedenini ve nasıl test ettiğini yaz. **Issue**'lar hataları ve fikirleri takip eder; PR açıklamasına "Fixes #12" yazarsan PR birleştirildiğinde GitHub 12 numaralı issue'yu kapatır. Tek başına çalışsan bile PR'lar, değişiklik main'e girmeden önce kendi diff'ini incelemen için bir yer sağlar.

## Fork üzerinden katkı
~~~bash
gh repo fork nf-core/modules --clone     # or: Fork button on GitHub, then git clone
cd modules
git remote -v                            # origin = your fork, upstream = the original
git remote add upstream https://github.com/nf-core/modules.git   # if not already there
git fetch upstream
git switch -c my-fix upstream/master     # start from the latest original
# commit, then
git push -u origin my-fix                # push to YOUR fork, then open a PR
~~~
Fork'unu §git fetch upstream§ ve §git rebase upstream/master§ ile (ya da **Sync fork** düğmesiyle) güncel tut. Projenin varsayılan branch adını kontrol et: bazıları hâlâ §master§ kullanıyor.

## Stash: işi bir süreliğine kenara koymak
~~~bash
git stash push -m "half-done plot"    # clean working tree, changes saved
git switch main && git pull           # do something else
git switch add-qc-plot
git stash list
git stash pop                         # bring the changes back
~~~

## Tag ve release
~~~bash
git tag -a v1.0.0 -m "First version used in the paper"
git push origin v1.0.0
gh release create v1.0.0 --generate-notes
~~~
Tag, "şekil 3'ün arkasındaki kodun tam hâlini" dondurur. Makale göndermeden ya da sonuç paylaşmadan önce tag'le.

## GitHub Pages ile site yayınlamak
Bu kurs sitesi bir GitHub Pages sitesidir. İçinde §index.html§ olan bir klasör için:
1. Public bir repository'ye push et (private repolarda Pages ücretli plan gerektirir).
2. GitHub'da: Settings → Pages → Source: **Deploy from a branch** → Branch §main§, klasör §/ (root)§ → Save.
3. Bir dakika sonra site §https://USERNAME.github.io/REPO/§ adresinde olur. §main§'e yapılan her push siteyi günceller.

@ex
§git-practice§'te §experiment§ adında bir branch oluştur, üzerinde iki commit yap, §main§'e dön ve branch'teki dosyaların orada olmadığını doğrula. Sonra branch'i merge et.
@hint
§git switch -c§, iki commit, §git switch main§, §ls§, §git merge experiment§.
@sol
~~~bash
git switch -c experiment
echo "a" > a.txt && git add a.txt && git commit -m "Add a"
echo "b" > b.txt && git add b.txt && git commit -m "Add b"
git switch main && ls          # no a.txt or b.txt
git merge experiment           # fast-forward
git log --oneline --graph
~~~

@ex
Bilerek bir çakışma yarat: §notes.txt§'nin aynı satırını iki branch'te değiştir, merge et ve çöz.
@hint
§main§'den branch aç, 1. satırı düzenleyip commit'le; §main§'e dön, 1. satırı farklı düzenleyip commit'le; merge et.
@sol
~~~bash
git switch -c left
sed -i '1s/.*/left version/' notes.txt && git commit -am "Left edit"
git switch main
sed -i '1s/.*/main version/' notes.txt && git commit -am "Main edit"
git merge left                 # CONFLICT
nano notes.txt                 # keep the line you want, delete the markers
git add notes.txt
git commit -m "Merge left, keep main wording"
~~~
macOS'ta §sed -i ''§ kullan ya da dosyayı bir editörde düzenle.

@ex
Çakışan bir merge başlat, sonra iptal et ve hiçbir şeyin değişmediğini kontrol et.
@hint
§git merge --abort§.
@sol
~~~bash
git merge some-branch          # CONFLICT
git merge --abort
git status                     # clean, as before the merge
~~~

@ex
Bir düzenlemenin yarısındayken §main§'de bir şeyi düzeltmen gerekiyor. Yarım işi commit'lemeden sakla, main'i düzelt ve işi geri al.
@hint
§git stash push -m§, ardından §git stash pop§.
@sol
~~~bash
echo "unfinished" >> notes.txt
git stash push -m "unfinished note"
git status                     # clean
# ...fix and commit on main...
git stash pop
~~~

@ex
Bir branch oluştur, GitHub'a push et ve terminalden bir pull request aç. GitHub'da merge et ve yerel §main§'ini güncelle.
@hint
§git push -u origin branch§, §gh pr create --fill§, sonra §git switch main§ ve §git pull§.
@sol
~~~bash
git switch -c readme-usage
echo "Run: bash count_reads.sh data/" >> README.md
git commit -am "Document usage"
git push -u origin readme-usage
gh pr create --fill
gh pr merge --merge --delete-branch     # or click Merge on GitHub
git switch main && git pull
git branch -d readme-usage
~~~

@ex
İlerlemiş bir §main§'in üstüne bir feature branch'ini rebase et ve grafiği merge ile karşılaştır.
@hint
Hem §main§'de hem §feature§'da commit yap, sonra §feature§'dayken §git rebase main§ çalıştır ve §git log --oneline --graph --all§'a bak.
@sol
~~~bash
git switch -c feature && echo f > f.txt && git add f.txt && git commit -m "Feature work"
git switch main && echo m > m.txt && git add m.txt && git commit -m "Main work"
git switch feature
git rebase main
git log --oneline --graph --all     # a straight line: feature now sits on top of main
~~~

@ex
Mevcut commit'i §v0.1.0§ olarak tag'le, tag'i push et ve onun için bir GitHub release oluştur.
@hint
§-a§ ile annotated tag; tag'ler düz §git push§ ile gönderilmez.
@sol
~~~bash
git tag -a v0.1.0 -m "First tagged version"
git push origin v0.1.0
gh release create v0.1.0 --generate-notes
git tag --list
~~~

@ex
Tek sayfalık bir site yayınla: "merhaba" diyen bir §index.html§ içeren, GitHub Pages ile sunulan yeni bir public repository.
@hint
Dosyayı oluştur, commit'le, push et; sonra Settings → Pages → Deploy from a branch → main / (root).
@sol
~~~bash
mkdir hello-pages && cd hello-pages && git init
echo "<!DOCTYPE html><title>Hello</title><h1>Hello from Pages</h1>" > index.html
git add index.html && git commit -m "Add page"
gh repo create hello-pages --public --source=. --remote=origin --push
# GitHub: Settings → Pages → Deploy from a branch → main, / (root) → Save
~~~
Bir dakika sonra §https://USERNAME.github.io/hello-pages/§ adresini aç.

@project
Küçük bir projeyi ekiplerin yaptığı gibi yürüt: repository'lerinden birinde iyileştirmeler için üç issue aç, her birini kendi branch'inde düzelt, her biri için "Fixes #N" içeren bir pull request aç, diff'ini GitHub'da kendin incele ve merge et. Sonunda bir release tag'le. Ardından fork üzerinden başkasının repository'sine gerçek bir katkı yap (dokümantasyondaki bir yazım hatasını düzeltmek mükemmel bir ilk PR'dır).

@res book | Pro Git: Git Branching | https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell | 3. bölüm: branch'ler, merge ve rebase.
@res practice | Learn Git Branching | https://learngitbranching.js.org/ | Branch, merge ve rebase için etkileşimli görsel bulmacalar.
@res docs | GitHub: Resolving a merge conflict on the command line | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/resolving-a-merge-conflict-using-the-command-line | Adım adım resmi rehber.
@res docs | GitHub: Syncing a fork | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/syncing-a-fork | Fork'u güncel tutmak.
@res docs | GitHub Pages: creating a site | https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site | Bu sitenin yayınlandığı yöntem.
@res course | GitHub Skills | https://skills.github.com/ | Gerçek repository'lerin içinde çalışan kısa etkileşimli kurslar.
@res blog | Julia Evans: Confusing git terminology | https://jvns.ca/blog/2023/11/01/confusing-git-terminology/ | HEAD, origin, upstream, "ours" ve "theirs" için açık anlatımlar.

@check Branch oluşturup, aralarında geçip, merge edip silerken komutlara bakmama gerek kalmıyor
@check Bir merge çakışmasını çözdüm ve nasıl iptal edileceğini biliyorum
@check Ne zaman merge, ne zaman rebase kullanılacağını açıklayabiliyorum
@check Bir pull request açtım, inceledim ve merge ettim
@check Issue kullanıyor ve pull request'lerden onlara bağlantı veriyorum
@check Fork üzerinden başka bir repository'ye katkıda bulundum
@check İşi kenara koymak için stash kullanıyorum
@check Bir release tag'ledim
@check GitHub Pages ile bir site yayınladım
`,

advanced: String.raw`
@time 8–12 sa
@goal Push edilmemiş kendi geçmişini interactive rebase ile temizce yeniden yazmak
@goal "Kaybolan" commit'leri reflog ile kurtarmak, hataları bisect ile bulmak
@goal Kontrolleri hook'lar ve pre-commit ile otomatikleştirmek
@goal Büyük dosyaları doğru yönetmek ve commit'leri imzalamak
@goal Paylaşılan branch'leri korumak ve başkalarının işine yarayan commit mesajları yazmak

## Paylaşmadan önce geçmişi temizle
Interactive rebase, son commit'lerini yeniden sıralamanı, birleştirmeni (squash), mesajını değiştirmeni ya da silmeni sağlar:
~~~bash
git rebase -i HEAD~4
~~~
Git editörünü buna benzer bir listeyle açar; her satırın başındaki kelimeyi değiştir, kaydet ve kapat:
~~~text
pick 1a2b3c4 Add QC script
squash 5d6e7f8 fix typo
reword 9a0b1c2 wip
drop 3d4e5f6 debug prints
~~~
¦ Komut ¦ Etkisi
¦ §pick§ ¦ commit'i olduğu gibi tut
¦ §reword§ ¦ tut, mesajını düzenle
¦ §squash§ / §fixup§ ¦ bir öncekine kat (mesajını koru / at)
¦ §drop§ ¦ commit'i kaldır
¦ §edit§ ¦ commit'i değiştirebilmen için orada dur
Kullanışlı bir yöntem: §git commit --fixup <hash>§ ardından §git rebase -i --autosquash main§ düzeltmeleri otomatik olarak yerleştirir.
!> Yeniden yazmak commit hash'lerini değiştirir. Sadece başka kimsede olmayan commit'leri yeniden yaz. Zaten push ettiğin bir branch'i (kendi PR branch'in) güncellemen gerekirse düz §--force§ değil §git push --force-with-lease§ kullan: arada başkası push ettiyse reddeder.

## Hiçbir şey gerçekten kaybolmaz: reflog
Git, HEAD'in her konumunu yaklaşık 90 gün kaydeder. Kötü bir reset, rebase ya da silinen branch sonrasında:
~~~bash
git reflog                      # list of where HEAD has been
git branch rescue 4e5f6a7       # put a branch on the commit you want back
git switch rescue
~~~

## Bir şeyi bozan commit'i bul: bisect
~~~bash
git bisect start
git bisect bad                  # current commit is broken
git bisect good v1.0.0          # this tag worked
# Git checks out a middle commit: test it, then say
git bisect good   # or: git bisect bad
# ...repeat until Git names the first bad commit...
git bisect reset
# fully automatic if a script returns 0 for good, non-zero for bad:
git bisect run pytest tests/test_counts.py -q
~~~
Bisect yaklaşık log2(N) adım gerektirir: on test bin commit'i tarar.

## Hook'lar ve pre-commit
Git, belirli anlarda (pre-commit, commit-msg, pre-push) §.git/hooks/§ içindeki script'leri çalıştırır. **pre-commit** çerçevesi hook'ları repository'deki bir dosya aracılığıyla paylaşır:
~~~yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: check-added-large-files
        args: ["--maxkb=5000"]
      - id: end-of-file-fixer
      - id: trailing-whitespace
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.8.0
    hooks:
      - id: ruff
      - id: ruff-format
~~~
~~~bash
pip install pre-commit
pre-commit install           # hooks now run on every commit
pre-commit autoupdate        # move the rev: pins to the latest releases
pre-commit run --all-files
~~~

## Büyük dosyalar ve veri
Git her dosyanın her sürümünü sonsuza kadar saklar; bu yüzden commit'lenmiş tek bir 2 GB'lık BAM, sonradan silsen bile her klonu 2 GB yapar. GitHub 100 MB'ın üstündeki dosyaları reddeder.
¦ Ne ¦ Nereye ait
¦ Kod, config'ler, küçük test verisi (< 1 MB) ¦ Git
¦ Sürümlemen gereken orta boy ikili dosyalar (şekiller, küçük modeller) ¦ Git LFS
¦ FASTQ, BAM, büyük tablolar ¦ Nesne depolama, bir veri deposu (SRA, ENA, Zenodo) ya da DVC; yolu veya checksum'ı Git'te
~~~bash
git lfs install
git lfs track "*.h5ad"
git add .gitattributes
~~~
Gizli bir bilgiyi ya da dev bir dosyayı zaten push ettiysen, yeni bir commit'te silmek yetmez: gizli bilgiyi hemen değiştir (rotate) ve dosyayı §git filter-repo§ ile geçmişten kaldır (sonra herkes yeniden klonlamalı).

## İmzalı commit'ler ve korunan branch'ler
~~~bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
# add the same .pub key on GitHub as a "Signing key"
~~~
GitHub bundan sonra commit'lerinin yanında **Verified** gösterir. Paylaşılan repository'lerde §main§ için **branch protection** ya da ruleset kullan: pull request, geçen CI kontrolleri ve en az bir review zorunlu olsun, force push engellensin.

## İnsanların işine yarayan commit mesajları
~~~text
Fix off-by-one in BED interval length

BED is 0-based, half-open, so length is end - start, not end - start + 1.
The old value inflated coverage by one base per interval.

Fixes #42
~~~
Kısa bir özet satırı (yaklaşık 50 karakter, emir kipinde), bir boş satır, sonra nedeni. Bazı ekipler changelog'ların otomatik üretilebilmesi için **Conventional Commits** (§feat:§, §fix:§, §docs:§) kullanır.

## Bilmeye değer diğer araçlar
- §git cherry-pick <hash>§: tek bir commit'i mevcut branch'e kopyalar (ör. bir düzeltmeyi release branch'ine).
- §git worktree add ../hotfix main§: stash yapmadan, başka bir branch için ikinci bir çalışma klasörü.
- §git blame -w dosya§: her satırı en son kimin değiştirdiğini boşlukları yok sayarak gösterir; §git log -S "metin"§ ile kodun ne zaman ortaya çıktığını bulursun.
- **Submodule**'ler (§git submodule add URL yol§) başka bir repository'yi seninkinin içine sabitler. Uğraştırıcıdırlar; mümkünse paketleri ya da sabitlenmiş release'leri tercih et.
- **Monorepo mu, çoklu repo mu**: birçok proje için tek repository ortak değişiklikleri kolaylaştırır; ayrı repository'ler izinleri ve CI'ı basit tutar. Bir laboratuvar için genellikle her pipeline ya da makale için bir repository doğrudur.

@ex
§git-practice§'te dört küçük commit yap (biri "wip", biri "fix typo" adlı), sonra interactive rebase ile yazım düzeltmesini bir önceki commit'e squash et ve "wip"in mesajını değiştir.
@hint
§git rebase -i HEAD~4§, sonra doğru satırlarda §pick§'i §squash§ ve §reword§ yap.
@sol
~~~bash
for m in "Add parser" "fix typo" "wip" "Add tests"; do
  echo "$m" >> log.txt
  git add log.txt
  git commit -qm "$m"
done
git rebase -i HEAD~4
# in the editor:
# pick   ... Add parser
# squash ... fix typo
# reword ... wip
# pick   ... Add tests
git log --oneline
~~~

@ex
Merge edilmemiş commit'leri olan bir branch'i sil, sonra geri getir.
@hint
§git branch -D§ silmeyi zorlar; §git reflog§ commit'i hâlâ bilir.
@sol
~~~bash
git switch -c doomed && echo x > x.txt && git add x.txt && git commit -m "Important work"
git switch main
git branch -D doomed
git reflog | head            # find "commit: Important work"
git branch doomed <hash>
~~~

@ex
Yanlışlıkla yapılmış bir §git reset --hard HEAD~3§'ten kurtul.
@hint
Üç commit gitmedi; HEAD'in önceki konumu reflog'da §HEAD@{1}§ olarak duruyor.
@sol
~~~bash
git reset --hard HEAD~3        # oops
git reflog
git reset --hard HEAD@{1}      # back to where you were
~~~
§reset --hard§ ile kaybolan commit'lenmemiş değişiklikler bu yolla kurtarılamaz: sık commit'lemek için bir neden daha.

@ex
Bir kontrolü bozan commit'i §git bisect run§ ile bul. Geçmişi kendin oluştur: 13. commit'e kadar bir dosyada "ok", sonra "broken" yazan 20 commit.
@hint
Test komutu §grep -q ok status.txt§: "ok" varsa 0 ile çıkar.
@sol
~~~bash
for i in $(seq 1 20); do
  if [ "$i" -lt 13 ]; then echo ok > status.txt; else echo broken > status.txt; fi
  echo "$i" > n.txt
  git add status.txt n.txt && git commit -qm "Commit $i"
done
git bisect start HEAD HEAD~19
git bisect run grep -q ok status.txt
git bisect reset
~~~
Bisect ilk kötü commit olarak "Commit 13"ü bildirir.

@ex
Bir repository'ye büyük dosya kontrolü olan pre-commit ekle ve 6 MB'lık bir dosyayı engellediğini kanıtla.
@hint
§--maxkb=5000§ ile §check-added-large-files§; dosyayı §head -c 6000000 /dev/urandom > big.bin§ ile oluştur.
@sol
~~~bash
pip install pre-commit
cat > .pre-commit-config.yaml <<'EOF'
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: check-added-large-files
        args: ["--maxkb=5000"]
EOF
pre-commit install
head -c 6000000 /dev/urandom > big.bin
git add big.bin .pre-commit-config.yaml
git commit -m "Try big file"      # blocked by the hook
~~~

@ex
§dev§ branch'indeki tek bir hata düzeltme commit'ini, §dev§'in geri kalanını merge etmeden §main§'e kopyala.
@hint
Hash'i bulmak için §git log dev --oneline§, sonra §main§'deyken §git cherry-pick§.
@sol
~~~bash
git switch main
git log dev --oneline          # find the fix, e.g. 7c8d9e0
git cherry-pick 7c8d9e0
~~~

@ex
SSH ile commit imzalamayı kur ve yeni bir commit'in imzalı olduğunu kontrol et.
@hint
§gpg.format ssh§, §user.signingkey§, §commit.gpgsign true§; yerelde §git log --show-signature§ ile (allowed signers dosyası gerekir) ya da GitHub'da doğrula.
@sol
~~~bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
git commit --allow-empty -m "Signed commit test"
git push
# GitHub: add the key as a Signing key; the commit shows "Verified"
~~~

@ex
Repository'lerinden birinde §main§ için branch korumasını aç: pull request zorunlu olsun ve force push engellensin. Sonra doğrudan §main§'e push etmeyi dene ve hatayı oku.
@hint
Settings → Rules → Rulesets (ya da Branches → Add branch protection rule).
@sol
GitHub'da: Settings → Rules → Rulesets → New branch ruleset → hedef §main§ → "Require a pull request before merging" ve "Block force pushes" seçeneklerini aç → Create. Sonra:
~~~bash
git commit --allow-empty -m "Direct push test"
git push          # rejected: changes must be made through a pull request
git reset --hard HEAD~1   # drop the test commit locally
~~~
Private repolarda ruleset'ler ücretli plan gerektirebilir; public repolarda ücretsizdir.

@project
Repository'lerinden birini "ekibe hazır" hâle getir: §main§'i bir ruleset ile koru, pre-commit ekle (büyük dosya kontrolü, formatter, linter), her pull request'te testleri çalıştıran bir CI workflow'u ekle, commit'lerini imzala, branch isimlendirmeyi, commit mesajlarını ve PR açmayı anlatan bir CONTRIBUTING.md yaz ve otomatik notlarla bir release tag'le. Ardından README'deki "nasıl katkıda bulunulur" bölümünü, yeni gelen biri sana sormadan takip edebilecek şekilde yeniden yaz.

@res book | Pro Git: Rewriting History | https://git-scm.com/book/en/v2/Git-Tools-Rewriting-History | Interactive rebase, amend ve filtreleme araçları.
@res docs | git-bisect reference | https://git-scm.com/docs/git-bisect | bisect run dahil.
@res tool | pre-commit | https://pre-commit.com/ | Çerçeve ve hook kataloğu.
@res tool | Git LFS | https://git-lfs.com/ | Git için büyük dosya depolama.
@res docs | GitHub: About protected branches | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches | Kurallar, zorunlu review'lar ve kontroller.
@res docs | GitHub: Commit signature verification | https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification | SSH ve GPG ile imzalama.
@res blog | How to Write a Git Commit Message (Chris Beams) | https://cbea.ms/git-commit/ | Çoğu ekibin uyduğu yedi kural.
@res blog | Julia Evans: git zines and posts | https://wizardzines.com/zines/git/ | Git'in içeride nasıl çalıştığına dair görsel anlatımlar.

@check Paylaşmadan önce kendi commit'lerimi interactive rebase ile temizliyorum
@check §--force-with-lease§ kullanıyorum ve sadece kendi branch'lerimde
@check Silinen bir branch'i ya da kötü bir reset'i reflog ile kurtardım
@check Kötü bir commit'i §git bisect run§ ile buldum
@check Repository'lerimde pre-commit hook'ları kullanıyorum
@check Büyük veriyi Git'in dışında tutuyorum ve içine girerse ne yapacağımı biliyorum
@check Commit'lerim imzalı ve Verified olarak görünüyor
@check Bir repository'de §main§'i ruleset ile korudum
@check Commit mesajlarım nedeni açıklıyor ve kısa, emir kipinde bir özetle başlıyor
`
}
});
