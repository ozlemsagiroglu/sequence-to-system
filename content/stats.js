S2S.topic({
id: "stats",
title: "Statistics for data work",
blurb: "Describe data honestly, quantify uncertainty, test differences, correct for many tests and fit regression models, with scipy and statsmodels.",
tiers: {

beginner: String.raw`
@time 8–10 h
@goal Summarise data with the right measures of centre and spread
@goal Recognise common distributions and why sample size matters
@goal Compute and interpret a confidence interval for a mean
@goal Explain what a p-value is and is not
@goal Run a t-test and a Mann–Whitney U test in Python and report them properly

## Describe before you test
¦ Measure ¦ Use when ¦ Python
¦ mean, standard deviation (SD) ¦ roughly symmetric data without extreme outliers ¦ §x.mean()§, §x.std()§
¦ median, interquartile range (IQR) ¦ skewed data, outliers (read counts, incomes) ¦ §x.median()§, §x.quantile([.25, .75])§
¦ counts and proportions ¦ categories ¦ §value_counts(normalize=True)§
Always plot the data first (histogram or strip plot). Two groups can share a mean and SD and still look completely different.

> pandas §std()§ uses the sample formula (divides by n − 1); NumPy §np.std§ divides by n unless you pass §ddof=1§. For samples, use n − 1.

## Distributions you will meet
- **Normal**: symmetric bell; many measurement errors; log of expression values is often roughly normal.
- **Binomial**: number of successes in n trials (e.g. reads supporting an allele out of total depth).
- **Poisson**: counts of rare events with equal mean and variance; real sequencing counts usually show **more** variance than Poisson (overdispersion), which is why RNA-seq tools use the **negative binomial**.
- **Log-normal**: positive, right-skewed values like concentrations; analyse on the log scale.

## Sampling and the standard error
Your sample mean would change if you repeated the experiment. The **standard error** (SE = SD / √n) measures how much. The **central limit theorem** says the mean of many independent observations is approximately normally distributed, even when the data are not, which is why means and t-based intervals work reasonably well for moderate n.

## Confidence intervals
~~~python
import numpy as np
from scipy import stats

x = df.loc[df["species"] == "Adelie", "body_mass_g"].dropna()
mean, se = x.mean(), stats.sem(x)                     # sem uses ddof=1
lo, hi = stats.t.interval(0.95, df=len(x) - 1, loc=mean, scale=se)
print(f"mean {mean:.0f} g, 95% CI {lo:.0f}–{hi:.0f} g, n = {len(x)}")
~~~
Interpretation: the procedure that produced this interval captures the true mean in 95 % of repeated experiments. It is **not** "a 95 % probability that the true mean lies in this particular interval" (in the frequentist sense the true mean is fixed).

## Hypothesis tests and p-values
A test starts from a **null hypothesis** (e.g. "no difference in means"). The **p-value** is the probability of a result at least as extreme as the observed one **if the null were true**.
- A small p-value says the data are surprising under the null. It does **not** give the probability that the null is true, and it does not say how big or important the effect is.
- p > 0.05 is not evidence of "no difference"; the study may simply be too small.
~~~python
a = df.loc[df["species"] == "Adelie", "body_mass_g"].dropna()
c = df.loc[df["species"] == "Chinstrap", "body_mass_g"].dropna()

stats.ttest_ind(a, c, equal_var=False)        # Welch's t-test: no equal-variance assumption
stats.mannwhitneyu(a, c, alternative="two-sided")   # rank-based alternative
~~~
¦ Situation ¦ Test
¦ two independent groups, roughly normal or n ≥ ~30 each ¦ Welch's t-test
¦ two independent groups, skewed, small or ordinal ¦ Mann–Whitney U
¦ same subjects measured twice (before/after) ¦ paired t-test (§ttest_rel§) or Wilcoxon signed-rank
¦ three or more groups ¦ ANOVA (§f_oneway§) or Kruskal–Wallis, then pairwise comparisons
¦ two categorical variables ¦ chi-square (§chi2_contingency§) or Fisher's exact for small counts

!> Treat technical replicates (the same library sequenced twice) as one observation. Using them as independent samples inflates n and produces falsely tiny p-values: this is **pseudoreplication**.

@ex
Body mass of Gentoo penguins: report median and IQR, and the mean with a 95 % confidence interval. Which summary suits the data better?
@hint
Plot a histogram first; use §stats.t.interval§ for the CI.
@sol
~~~python
g = df.loc[df["species"] == "Gentoo", "body_mass_g"].dropna()
q1, q3 = g.quantile([0.25, 0.75])
print(f"median {g.median():.0f} (IQR {q1:.0f}–{q3:.0f})")
lo, hi = stats.t.interval(0.95, len(g) - 1, loc=g.mean(), scale=stats.sem(g))
print(f"mean {g.mean():.0f} (95% CI {lo:.0f}–{hi:.0f}), n = {len(g)}")
~~~
The distribution is roughly symmetric, so mean ± CI is a fine summary; both summaries agree closely.

@ex
Test whether male and female Adelie penguins differ in flipper length. Report the result in one sentence.
@hint
Welch's t-test; include means, the difference, the test statistic, df or n, and p.
@sol
~~~python
ad = df[df["species"] == "Adelie"].dropna(subset=["sex", "flipper_length_mm"])
m = ad.loc[ad["sex"] == "male", "flipper_length_mm"]
f = ad.loc[ad["sex"] == "female", "flipper_length_mm"]
r = stats.ttest_ind(m, f, equal_var=False)
print(m.mean() - f.mean(), r.statistic, r.pvalue, len(m), len(f))
~~~
Example sentence: "Male Adelie penguins had flippers on average 4.6 mm longer than females (Welch's t-test, t = …, n = 73 and 73, p = …)." Fill in your own numbers.

@ex
A colleague finds p = 0.08 with n = 4 per group and writes "treatment has no effect". What is wrong?
@hint
What does a non-significant result tell you with a tiny sample?
@sol
Absence of evidence is not evidence of absence. With n = 4 the test has low power; a sizeable effect could easily give p = 0.08. Report the estimated difference with its confidence interval, which will be wide and include both zero and large effects.

@ex
**Terminal first.** Without Python, compute n, mean and sample standard deviation of Gentoo body mass from §penguins.csv§ (columns: species, island, bill_length_mm, bill_depth_mm, flipper_length_mm, body_mass_g, sex, year; missing values are §NA§). Then check the numbers with pandas.
@hint
In awk, keep running totals of x and x². The sample SD is sqrt((Σx² − (Σx)²/n) / (n − 1)).
@sol
~~~bash
awk -F, '$1 == "Gentoo" && $6 != "NA" { n++; s += $6; ss += $6 * $6 }
         END { m = s / n; sd = sqrt((ss - s * s / n) / (n - 1));
               printf "n=%d mean=%.1f sd=%.1f\n", n, m, sd }' penguins.csv
python -c 'import pandas as pd
x = pd.read_csv("penguins.csv").query("species == \"Gentoo\"")["body_mass_g"].dropna()
print(len(x), round(x.mean(), 1), round(x.std(), 1))'
~~~
Both should agree. For large values this one-pass formula can lose precision; pandas uses a more stable method, which is one reason to prefer it for real work.

@ex
**Terminal first, harder.** Write §compare.py§ that you run as §python compare.py penguins.csv species body_mass_g Adelie Chinstrap§ and that prints one line: both means, the difference, Welch's t, p and the group sizes. Run it for two different pairs from the shell.
@hint
§sys.argv§ or §argparse§ for the five arguments; §stats.ttest_ind(..., equal_var=False)§; format with an f-string.
@sol
~~~python
import argparse
import pandas as pd
from scipy import stats

p = argparse.ArgumentParser(description="Welch t-test between two groups.")
for name in ["csv", "group_col", "value_col", "a", "b"]:
    p.add_argument(name)
a = p.parse_args()

df = pd.read_csv(a.csv).dropna(subset=[a.value_col])
x = df.loc[df[a.group_col] == a.a, a.value_col]
y = df.loc[df[a.group_col] == a.b, a.value_col]
r = stats.ttest_ind(x, y, equal_var=False)
print(f"{a.a} {x.mean():.1f} vs {a.b} {y.mean():.1f}: diff {x.mean() - y.mean():.1f}, "
      f"t = {r.statistic:.2f}, p = {r.pvalue:.3g}, n = {len(x)} and {len(y)}")
~~~
~~~bash
python compare.py penguins.csv species body_mass_g Adelie Chinstrap
python compare.py penguins.csv species body_mass_g Adelie Gentoo
~~~
A reusable script like this means your report sentences come from code, not from copying numbers by hand.

@project
Using the Palmer Penguins data, write a short notebook "Do species differ in body mass?" with: plots per species, descriptive statistics table, an appropriate test for each pair of species (state why you chose it), effect sizes as differences in grams with 95 % CIs, and a plain-language conclusion of five sentences.

@res book | OpenIntro Statistics (4th ed.) | https://www.openintro.org/book/os/ | Free textbook; chapters 1–7 cover this level with exercises.
@res course | Seeing Theory | https://seeing-theory.brown.edu/ | Interactive visual introduction to probability and inference.
@res docs | SciPy statistics tutorial | https://docs.scipy.org/doc/scipy/tutorial/stats.html | Distributions and tests in §scipy.stats§.
@res book | Modern Statistics for Modern Biology (Holmes & Huber) | https://www.huber.embl.de/msmb/ | Free; biology-focused, chapters 1–2 for this level.
@res article | Statistical tests, P values, confidence intervals and power: a guide to misinterpretations (Greenland et al. 2016) | https://doi.org/10.1007/s10654-016-0149-3 | 25 common misreadings of p-values and CIs.
@res video | StatQuest: Statistics Fundamentals | https://www.youtube.com/playlist?list=PLblh5JKOoLUK0FLuzwntyYI10UQFUhsY9 | Short, visual videos on distributions, p-values and confidence intervals.
@res course | Khan Academy: Statistics and probability | https://www.khanacademy.org/math/statistics-probability | Free course with videos and practice questions for each idea.
@res book | Statistics Done Wrong (Alex Reinhart) | https://www.statisticsdonewrong.com/ | Free online; short chapters on the most common mistakes in published research.

@check I pick mean/SD or median/IQR based on the data's shape
@check I explain standard error and why it shrinks with n
@check I compute and correctly interpret a 95 % confidence interval
@check I explain what a p-value is and two things it is not
@check I choose between Welch's t-test, Mann–Whitney and paired tests
@check I recognise pseudoreplication in an experimental design
@check I compute quick summary statistics in the terminal and cross-check them
@check I run a reusable test script from the shell that prints a report sentence
`,

intermediate: String.raw`
@time 10–12 h
@goal Report effect sizes and use power analysis to plan sample sizes
@goal Correct for multiple testing with Bonferroni and Benjamini–Hochberg
@goal Fit and interpret linear regression with statsmodels formulas
@goal Check model assumptions with residual plots
@goal Use the bootstrap and permutation tests when formulas do not fit

## Effect sizes and power
A p-value mixes effect size and sample size; report the effect itself.
- **Raw difference** with CI (in the data's units) is usually most useful.
- **Cohen's d** = difference in means / pooled SD; rough guide 0.2 small, 0.5 medium, 0.8 large (context matters more than these labels).
- **Fold change** or **odds ratio** for ratios.

**Power** is the probability of detecting an effect of a given size if it is real. Plan n before collecting data:
~~~python
from statsmodels.stats.power import TTestIndPower
n = TTestIndPower().solve_power(effect_size=0.5, alpha=0.05, power=0.8)
print(round(n))     # about 64 per group for d = 0.5
~~~

## Multiple testing
Testing 20 000 genes at α = 0.05 gives about 1 000 false positives when nothing is truly different.
¦ Method ¦ Controls ¦ Use when
¦ Bonferroni (p × m) ¦ family-wise error: chance of any false positive ¦ few tests, any false positive is costly
¦ Holm ¦ same as Bonferroni, uniformly more powerful ¦ prefer over Bonferroni
¦ Benjamini–Hochberg (BH) ¦ false discovery rate: expected share of false positives among discoveries ¦ genomics screens, many tests
~~~python
from statsmodels.stats.multitest import multipletests
reject, p_adj, _, _ = multipletests(pvals, alpha=0.05, method="fdr_bh")
~~~
BH by hand: sort the m p-values, find the largest rank k with p(k) ≤ (k / m) × q, reject hypotheses 1 … k. An FDR of 5 % means that, on average, about 5 % of the genes you call significant are false discoveries.

!> Filter genes **before** testing using a criterion independent of the test (e.g. overall mean count), not after looking at p-values. Choosing which tests to correct after seeing results defeats the correction.

## Linear regression with formulas
~~~python
import statsmodels.formula.api as smf
m = smf.ols("body_mass_g ~ flipper_length_mm + C(species) + C(sex)", data=df).fit()
print(m.summary())
m.params, m.conf_int(), m.rsquared
~~~
Reading coefficients: holding species and sex fixed, each extra mm of flipper is associated with §m.params["flipper_length_mm"]§ grams more body mass. §C(species)§ creates indicator variables compared with a reference level (the first alphabetically unless you set it).

### Check the assumptions
1. Linearity: residuals vs fitted values show no curve.
2. Constant variance: the residual spread does not fan out.
3. Roughly normal residuals: Q–Q plot close to the line (matters most for small n).
4. Independence: comes from the design, not from a plot.
~~~python
import matplotlib.pyplot as plt, statsmodels.api as sm
fig, ax = plt.subplots(1, 2, figsize=(9, 4))
ax[0].scatter(m.fittedvalues, m.resid, s=8); ax[0].axhline(0, c="k", lw=0.8)
sm.qqplot(m.resid, line="45", fit=True, ax=ax[1])
~~~
Regression shows association, not causation, unless the design (randomisation) supports a causal claim.

## Resampling: bootstrap and permutation
~~~python
rng = np.random.default_rng(1)
# bootstrap 95% CI for a median difference
boot = [np.median(rng.choice(a, len(a))) - np.median(rng.choice(c, len(c)))
        for _ in range(10_000)]
np.percentile(boot, [2.5, 97.5])

# permutation test for a difference in means
res = stats.permutation_test((a, c), lambda x, y: x.mean() - y.mean(),
                             n_resamples=10_000, alternative="two-sided")
res.pvalue
~~~
§scipy.stats.bootstrap§ gives bias-corrected (BCa) intervals for any statistic.

@ex
You test 10 000 genes and 600 have raw p < 0.05. Roughly how many would you expect by chance alone if no gene changed, and what should you do?
@hint
Multiply the number of tests by α.
@sol
About 500 (10 000 × 0.05). The 600 hits might contain only around 100 true effects. Apply Benjamini–Hochberg and report genes with adjusted p (FDR) < 0.05 instead.

@ex
Compute Cohen's d for Gentoo vs Adelie body mass and a bootstrap 95 % CI for the difference in means.
@hint
Pooled SD = sqrt(((n1−1)s1² + (n2−1)s2²) / (n1+n2−2)). Use §stats.bootstrap§ with a two-sample statistic.
@sol
~~~python
g = df.loc[df.species == "Gentoo", "body_mass_g"].dropna().to_numpy()
a = df.loc[df.species == "Adelie", "body_mass_g"].dropna().to_numpy()
sp = np.sqrt(((len(g)-1)*g.var(ddof=1) + (len(a)-1)*a.var(ddof=1)) / (len(g)+len(a)-2))
d = (g.mean() - a.mean()) / sp
ci = stats.bootstrap((g, a), lambda x, y: x.mean() - y.mean(),
                     n_resamples=10_000).confidence_interval
print(round(d, 2), ci)
~~~

@ex
Fit §body_mass_g ~ flipper_length_mm * C(species)§. What does the interaction term test?
@hint
§*§ adds both main effects and their product.
@sol
Whether the slope of body mass on flipper length differs between species. A clearly non-zero §flipper_length_mm:C(species)[T.Gentoo]§ coefficient means the Gentoo slope differs from the reference species (Adelie).

@ex
**Terminal first.** Write §bh.py§ that reads a tab-separated results file with a §pvalue§ column, adds a §padj§ column (Benjamini–Hochberg) and writes the table to standard output. Then, in the shell, count the genes with §padj < 0.05§.
@hint
§multipletests(p, method="fdr_bh")[1]§ returns adjusted p-values. Rows with a missing p-value must be skipped in the correction but kept in the table. In awk, the new column is the last field, §$NF§.
@sol
~~~python
import sys
import pandas as pd
from statsmodels.stats.multitest import multipletests

df = pd.read_csv(sys.argv[1], sep="\t")
ok = df["pvalue"].notna()
df["padj"] = float("nan")
df.loc[ok, "padj"] = multipletests(df.loc[ok, "pvalue"], method="fdr_bh")[1]
df.to_csv(sys.stdout, sep="\t", index=False)
~~~
~~~bash
python bh.py results.tsv > results_adj.tsv
awk -F'\t' 'NR > 1 && $NF != "" && $NF < 0.05' results_adj.tsv | wc -l
~~~
Missing values are written as empty fields, hence the §$NF != ""§ test; without it awk treats an empty field as 0 and counts it as significant.

@ex
**Terminal first, harder.** Write §sim_power.py§ that simulates two normal groups with effect size d and n per group, runs Welch's t-test many times and prints §n, d, power§ as one tab-separated line. Run it for n = 5, 10, 20, 40 and 80 in one shell loop, saving to §power.tsv§, and compare with §TTestIndPower§.
@hint
Use §np.random.default_rng(seed)§; group b has mean d and SD 1. Power is the share of simulations with p < 0.05. Redirect the whole loop: §for ... done > power.tsv§.
@sol
~~~python
import argparse
import numpy as np
from scipy import stats

p = argparse.ArgumentParser()
p.add_argument("--n", type=int, required=True)
p.add_argument("--d", type=float, default=0.5)
p.add_argument("--reps", type=int, default=2000)
p.add_argument("--seed", type=int, default=1)
a = p.parse_args()

rng = np.random.default_rng(a.seed)
x = rng.normal(0, 1, size=(a.reps, a.n))
y = rng.normal(a.d, 1, size=(a.reps, a.n))
pvals = stats.ttest_ind(x, y, axis=1, equal_var=False).pvalue
print(f"{a.n}\t{a.d}\t{(pvals < 0.05).mean():.3f}")
~~~
~~~bash
for n in 5 10 20 40 80; do
  python sim_power.py --n "$n" --d 0.5
done > power.tsv
cat power.tsv
python -c 'from statsmodels.stats.power import TTestIndPower
for n in [5, 10, 20, 40, 80]: print(n, round(TTestIndPower().power(0.5, n, 0.05), 3))'
~~~
The simulated and analytic powers should agree within a percentage point or two (Welch's test is very slightly less powerful than the pooled t-test the formula assumes). Simulation is how you get power for designs that have no formula.

@project
Take a public gene-level differential expression results table (or compute t-tests per gene on a small GEO expression matrix with two groups). Produce: a p-value histogram (and explain its shape), BH-adjusted p-values with §multipletests§, a count of discoveries at FDR 5 % and 10 %, and a volcano plot. Then fit a regression of one gene's expression on condition plus a batch or sex covariate and discuss how the estimate changes.

@res book | OpenIntro Statistics, ch. 8–9 | https://www.openintro.org/book/os/ | Regression with exercises.
@res docs | statsmodels: Fitting models using R-style formulas | https://www.statsmodels.org/stable/example_formulas.html | Formula syntax and categorical variables.
@res book | Modern Statistics for Modern Biology, ch. 6 (Testing) | https://www.huber.embl.de/msmb/06-chap.html | Multiple testing and FDR explained for genomics.
@res article | Controlling the false discovery rate (Benjamini & Hochberg 1995) | https://doi.org/10.1111/j.2517-6161.1995.tb02031.x | The original BH paper.
@res article | How to interpret a p-value histogram (David Robinson) | http://varianceexplained.org/statistics/interpreting-pvalue-histogram/ | Short, practical diagnostic.
@res docs | SciPy: Resampling and Monte Carlo methods | https://docs.scipy.org/doc/scipy/tutorial/stats/resampling.html | bootstrap and permutation_test in depth.
@res video | Crash Course Statistics | https://www.youtube.com/playlist?list=PL8dPuuaLjXtNM_Y-bUAhblSAdWRnmBUcr | 44 short episodes; the ones on p-values, power and regression fit this level.
@res book | Improving Your Statistical Inferences (Daniël Lakens) | https://lakens.github.io/statistical_inferences/ | Free online book on effect sizes, power, error rates and sample size planning.

@check I report effect sizes with confidence intervals, not only p-values
@check I estimate sample size with a power calculation
@check I apply BH correction and explain what FDR means
@check I fit regression models with formulas, including categorical predictors
@check I check residual plots before trusting a model
@check I use bootstrap or permutation tests when assumptions fail
@check I add adjusted p-values with a script and count hits in the shell
@check I estimate power by simulation and run parameter sweeps with a shell loop
`,

advanced: String.raw`
@time 10–12 h
@goal Choose generalised linear models for counts and binary outcomes
@goal Account for batches and repeated measures with mixed models
@goal Design and analyse A/B tests and experiments without common traps
@goal Recognise confounding and reason about causal claims
@goal Read the statistics behind DESeq2 and limma well enough to use them correctly

## Generalised linear models (GLMs)
¦ Outcome ¦ Model ¦ statsmodels
¦ continuous, roughly normal errors ¦ linear regression ¦ §smf.ols§
¦ yes/no ¦ logistic regression (logit link) ¦ §smf.logit§ or §smf.glm(..., family=sm.families.Binomial())§
¦ counts ¦ Poisson regression (log link) ¦ §family=sm.families.Poisson()§
¦ overdispersed counts ¦ negative binomial ¦ §family=sm.families.NegativeBinomial(alpha=…)§ or §smf.negativebinomial§
~~~python
import statsmodels.api as sm, statsmodels.formula.api as smf
m = smf.glm("y ~ treatment + batch", data=d,
            family=sm.families.Poisson(), offset=np.log(d["library_size"])).fit()
np.exp(m.params)        # rate ratios
~~~
The **offset** turns counts into rates (counts per library size), the same idea DESeq2 handles with size factors. Logistic coefficients exponentiate to **odds ratios**.

## Mixed models: grouped data
Measurements from the same patient, plate or batch are correlated. A **mixed model** adds a random effect per group instead of pretending observations are independent.
~~~python
mm = smf.mixedlm("expression ~ treatment", data=d, groups=d["patient"]).fit()
print(mm.summary())
~~~
!> If treatment is completely confounded with batch (all treated samples in batch 1, all controls in batch 2), no model can separate the two. Fix this at the design stage by spreading conditions across batches.

## Experiments and A/B tests
1. Fix the primary metric, minimum effect of interest and sample size **before** starting (power analysis).
2. Randomise units (users, samples) to arms; check balance on key covariates.
3. Do not stop early when p dips below 0.05 ("peeking"): repeated looks inflate the false-positive rate well above 5 %. Use a fixed horizon or a sequential design built for interim looks.
4. Analyse at the unit of randomisation; if you randomised users, do not treat page views as independent.
~~~python
from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep
count, nobs = np.array([532, 610]), np.array([10_000, 10_000])
proportions_ztest(count, nobs)
confint_proportions_2indep(count[1], nobs[1], count[0], nobs[0])   # CI for the difference
~~~

## Confounding and causal thinking
A **confounder** affects both the exposure and the outcome (age affects both smoking history and disease risk). Adjusting for it in a regression can remove the bias; adjusting for a **collider** (something caused by both) can create bias. Draw a simple causal diagram (DAG) before choosing covariates. Randomisation removes confounding on average, which is why experiments support causal claims and observational data mostly do not.

## Statistics inside RNA-seq tools
- **DESeq2** and **edgeR** model counts per gene with a negative binomial GLM, estimate dispersion by borrowing information across genes (shrinkage), and test coefficients (Wald or likelihood-ratio tests), then apply BH.
- **limma-voom** transforms counts to log-CPM with precision weights and uses linear models with moderated t-statistics.
- The **design formula** (§~ batch + condition§) is a regression model: put known nuisance factors in it rather than removing them beforehand.
- Shrunken log fold changes (§lfcShrink§) are better for ranking and plotting than raw estimates for low-count genes.

@ex
You are counting mutations per sample (counts) with differing sequenced territory per sample. Which model and how do you include territory?
@hint
Counts with unequal exposure.
@sol
A Poisson GLM (or negative binomial if variance exceeds the mean) with §offset=np.log(territory)§. Exponentiated coefficients are mutation-rate ratios.

@ex
An A/B test's dashboard was checked daily, and the team stopped on day 6 when p = 0.04. Why is this result weak, and what would you do next time?
@hint
Multiple looks.
@sol
Each look is another chance for a false positive, so the real false-positive rate is well above 5 %, and effects at early stopping tend to be overestimated. Next time fix the sample size from a power calculation and analyse once, or use a sequential method (e.g. group-sequential boundaries) designed for interim analyses.

@ex
Twelve mice, each measured at three time points, treated vs control. Write a statsmodels model that respects the design.
@hint
Repeated measures within mouse.
@sol
~~~python
mm = smf.mixedlm("weight ~ C(treatment) * C(time)", data=d,
                 groups=d["mouse_id"]).fit()
~~~
A random intercept per mouse accounts for correlated measurements; the interaction tests whether the treatment effect changes over time.

@ex
**Terminal first.** Your PyDESeq2 script §run_deseq.py§ takes 40 minutes on a server. Start it so it keeps running after you close the terminal, keep all output in a log file, check progress, and find out whether it finished successfully.
@hint
§nohup command > log 2>&1 &§ detaches it and captures both output streams; §tail -f§ follows the log; §$?§ holds the exit status of the last command. (tmux, from the terminal topic, is the other good option.)
@sol
~~~bash
nohup python run_deseq.py > deseq.log 2>&1 &
echo $! > deseq.pid           # remember the process ID
tail -f deseq.log             # Ctrl+C stops following, not the job
ps -p "$(cat deseq.pid)"      # still running?
~~~
To record success or failure, wrap the command so the exit code ends up in the log:
~~~bash
nohup sh -c 'python run_deseq.py; echo "exit code $?"' > deseq.log 2>&1 &
~~~
An exit code of 0 means success. On a shared cluster, submit long jobs through the scheduler instead (see the HPC topic).

@ex
**Terminal first, harder.** §events.tsv§ has one row per page view: §user_id, arm, converted§ (0/1); users were randomised, and a user can appear many times. From the shell, reduce it to one row per user (converted if any view converted), count users and conversions per arm, then run a two-proportion test on those counts.
@hint
Analyse at the unit of randomisation: the user. In awk, keep the maximum of §converted§ per user, then count per arm. Pass the four numbers to §proportions_ztest§ with §python -c§.
@sol
~~~bash
awk -F'\t' 'NR > 1 { key = $1 "\t" $2; if ($3 > best[key]) best[key] = $3; seen[key] = 1 }
            END { for (k in seen) { split(k, f, "\t"); n[f[2]]++; c[f[2]] += best[k] }
                  for (a in n) print a, n[a], c[a] }' events.tsv | sort
# e.g. A 10000 532
#      B 10000 610
python -c 'from statsmodels.stats.proportion import proportions_ztest
print(proportions_ztest([532, 610], [10000, 10000]))'
~~~
Counting page views instead of users would treat repeated views by the same person as independent, shrinking the p-value without any real extra evidence.

@project
Reanalyse a public RNA-seq dataset with a batch or paired design (e.g. the §airway§ dataset: four cell lines, treated vs untreated). Fit DESeq2 (R) or PyDESeq2 (Python) with and without the cell-line term in the design formula, compare the numbers of genes at FDR 5 %, and explain the difference. Add a one-page "methods" section describing the model as you would in a paper.

@res book | Modern Statistics for Modern Biology, ch. 8 (High-throughput count data) | https://www.huber.embl.de/msmb/08-chap.html | GLMs and the negative binomial for sequencing.
@res book | Regression and Other Stories (Gelman, Hill & Vehtari) | https://avehtari.github.io/ROS-Examples/ | Free PDF; practical regression, causal inference and design.
@res docs | statsmodels: Generalized Linear Models | https://www.statsmodels.org/stable/glm.html | GLM families, links and offsets.
@res docs | DESeq2 vignette | https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html | Design formulas, shrinkage and interpretation.
@res book | Causal Inference: The Mixtape (Scott Cunningham) | https://mixtape.scunning.com/ | Free online; DAGs and confounding.
@res book | Trustworthy Online Controlled Experiments (Kohavi, Tang & Xu) | https://experimentguide.com/ | The reference for A/B testing in industry.
@res video | Statistical Rethinking lectures (Richard McElreath) | https://www.youtube.com/@rmcelreath | Full lecture series on modelling, causal diagrams and multilevel models.
@res blog | How Not To Run an A/B Test (Evan Miller) | https://www.evanmiller.org/how-not-to-run-an-ab-test.html | Short, classic explanation of the peeking problem.

@check I choose OLS, logistic, Poisson or negative binomial models by outcome type
@check I use offsets for counts with unequal exposure
@check I model repeated measures or batches with mixed models
@check I plan A/B tests up front and avoid peeking
@check I explain confounders and colliders with a simple DAG
@check I write a DESeq2 or limma design formula and explain each term
@check I run long analyses in the background with logs and check their exit status
@check I aggregate raw event logs to the unit of randomisation before testing
`
}
});
