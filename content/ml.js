S2S.topic({
id: "ml-basics",
title: "Machine learning fundamentals",
blurb: "Train, evaluate and compare models with scikit-learn without fooling yourself: honest splits, pipelines, the right metrics and the special traps of high-dimensional biological data.",
tiers: {

beginner: String.raw`
@time 8–10 h
@goal Frame a problem as classification or regression with features and a target
@goal Split data into training and test sets and explain why
@goal Train and evaluate a model with scikit-learn's fit / predict pattern
@goal Compare against a simple baseline
@goal Read a confusion matrix, accuracy, precision and recall

## What machine learning is (here)
**Supervised learning** learns a function from examples: features **X** (a table, one row per sample) and a known target **y**. If y is a category (tumour vs normal) it is **classification**; if it is a number (age, drug response) it is **regression**. The goal is good predictions on **new** data, not on the data used for training.

## The scikit-learn pattern
Every model has the same interface: create, §fit§ on training data, §predict§ on new data.
~~~python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score, classification_report

df = pd.read_csv("penguins.csv").dropna()
X = df[["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]]
y = df["species"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, stratify=y, random_state=42)

baseline = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
model = LogisticRegression(max_iter=1000).fit(X_train, y_train)

print("baseline", accuracy_score(y_test, baseline.predict(X_test)))
print("model   ", accuracy_score(y_test, model.predict(X_test)))
print(classification_report(y_test, model.predict(X_test)))
~~~
§stratify=y§ keeps class proportions the same in both sets; §random_state§ makes the split reproducible.

## Why a held-out test set
A flexible model can memorise training data (**overfitting**): near-perfect on rows it has seen, poor on new ones. The test set stands in for future data, so it must stay untouched until the final evaluation. Too simple a model **underfits**: poor everywhere.

## Reading classification results
¦ Metric ¦ Question it answers ¦ Formula
¦ accuracy ¦ share of all predictions that are right ¦ (TP + TN) / all
¦ precision ¦ of the samples called positive, how many are? ¦ TP / (TP + FP)
¦ recall (sensitivity) ¦ of the real positives, how many did we find? ¦ TP / (TP + FN)
¦ specificity ¦ of the real negatives, how many did we clear? ¦ TN / (TN + FP)
¦ F1 ¦ balance of precision and recall ¦ 2PR / (P + R)
~~~python
from sklearn.metrics import ConfusionMatrixDisplay
ConfusionMatrixDisplay.from_estimator(model, X_test, y_test)
~~~
Rows of the confusion matrix are true classes, columns are predicted classes; off-diagonal cells are mistakes, and which mistakes matter depends on the use (missing a disease is worse than a false alarm in screening).

!> Accuracy misleads on imbalanced data: if 95 % of samples are healthy, a model that always says "healthy" is 95 % accurate and useless. Always compare with a §DummyClassifier§ and look at per-class recall.

## Regression in the same pattern
~~~python
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
Xr, yr = df[["flipper_length_mm"]], df["body_mass_g"]
Xa, Xb, ya, yb = train_test_split(Xr, yr, test_size=0.25, random_state=0)
reg = LinearRegression().fit(Xa, ya)
mean_absolute_error(yb, reg.predict(Xb)), r2_score(yb, reg.predict(Xb))
~~~
MAE is in the target's units (grams), which is easy to explain; R² is the share of variance explained compared with always predicting the mean.

@ex
Train a §KNeighborsClassifier§ on the penguin features and compare its test accuracy with logistic regression. Then try it again after scaling the features. What changes, and why?
@hint
k-nearest neighbours uses distances; body mass (thousands of grams) dominates bill depth (tens of mm). Use §StandardScaler§ fitted on the training data only.
@sol
~~~python
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
knn = KNeighborsClassifier(n_neighbors=5).fit(X_train, y_train)
print(knn.score(X_test, y_test))
sc = StandardScaler().fit(X_train)
knn_s = KNeighborsClassifier(n_neighbors=5).fit(sc.transform(X_train), y_train)
print(knn_s.score(sc.transform(X_test), y_test))
~~~
Without scaling, distances are almost entirely body mass, so accuracy drops; after scaling every feature contributes. The intermediate level shows how pipelines do this safely.

@ex
A disease classifier has TP = 40, FN = 10, FP = 30, TN = 920. Compute accuracy, precision and recall. Is it good?
@hint
Use the formulas in the table.
@sol
Accuracy = 960 / 1000 = 0.96; precision = 40 / 70 ≈ 0.57; recall = 40 / 50 = 0.80. The accuracy looks great only because negatives dominate; 43 % of positive calls are wrong. Whether that is acceptable depends on the cost of a false alarm.

@ex
Why must you never use the test set to choose between models or settings?
@hint
What happens to an estimate that you optimise?
@sol
If you pick the model that scores best on the test set, the test score becomes part of training and is optimistically biased. Choose models with a validation set or cross-validation on the training data, and use the test set once at the end.

@ex
**Terminal first.** Write §train.py§ that trains logistic regression on the penguin features and prints the test accuracy, with the split seed given on the command line (§--seed 42§). Run it for seeds 1 to 10 in a shell loop. How much does the accuracy move between seeds?
@hint
§argparse§ with §--seed§ (type int), passed to §train_test_split(..., random_state=args.seed)§. In bash: §for s in $(seq 1 10); do ...; done§.
@sol
~~~python
import argparse
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

p = argparse.ArgumentParser()
p.add_argument("--seed", type=int, default=42)
a = p.parse_args()

df = pd.read_csv("penguins.csv").dropna()
X = df[["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]]
y = df["species"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, stratify=y,
                                      random_state=a.seed)
model = LogisticRegression(max_iter=1000).fit(Xtr, ytr)
acc = model.score(Xte, yte)
print(f"{a.seed}\t{acc:.3f}")
~~~
~~~bash
for s in $(seq 1 10); do python train.py --seed "$s"; done | tee seeds.tsv
sort -k2,2n seeds.tsv | sed -n '1p;$p'       # lowest and highest accuracy
~~~
The spread between the best and worst seed shows how noisy a single split is on a small dataset. Cross-validation, in the next level, averages over this noise.

@ex
**Terminal first, harder.** Extend §train.py§ to save the fitted model with §joblib§. Then write §predict.py§, run as §python predict.py model.joblib new_penguins.csv > predictions.csv§, which writes one predicted species per row. Count the predicted classes in the shell.
@hint
§joblib.dump(model, path)§ and §joblib.load(path)§. Select the same feature columns, in the same order, as in training. §cut -d, -f2 | sort | uniq -c§ counts a CSV column.
@sol
~~~python
# at the end of train.py
import joblib
joblib.dump(model, "model.joblib")
~~~
~~~python
# predict.py
import sys
import joblib
import pandas as pd

FEATURES = ["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]
model = joblib.load(sys.argv[1])
new = pd.read_csv(sys.argv[2]).dropna(subset=FEATURES)
new["predicted"] = model.predict(new[FEATURES])
new[["predicted"]].rename_axis("row").to_csv(sys.stdout)
~~~
~~~bash
python predict.py model.joblib new_penguins.csv > predictions.csv
tail -n +2 predictions.csv | cut -d, -f2 | sort | uniq -c
~~~
A joblib file runs code when loaded (it uses pickle), so load only files you created or trust, and load them with the same scikit-learn version that saved them.

@project
Use the UCI Breast Cancer Wisconsin (Diagnostic) data (§sklearn.datasets.load_breast_cancer§) to build a benign/malignant classifier. Make a stratified train/test split, compare a dummy baseline, logistic regression and a decision tree, show confusion matrices, and write which error type (false negative or false positive) matters more here and which model you would pick.

@res docs | scikit-learn: Getting started | https://scikit-learn.org/stable/getting_started.html | The fit / predict pattern, pipelines and evaluation in a few pages.
@res book | An Introduction to Statistical Learning with Python (ISLP) | https://www.statlearning.com/ | Free; chapters 2–4 cover this level with labs in Python.
@res book | Python Data Science Handbook, ch. 5 | https://jakevdp.github.io/PythonDataScienceHandbook/05.00-machine-learning.html | Free; clear introduction to scikit-learn.
@res course | Machine learning in Python with scikit-learn (Inria MOOC) | https://inria.github.io/scikit-learn-mooc/ | Free course by scikit-learn developers.
@res video | StatQuest: Machine learning playlist | https://www.youtube.com/playlist?list=PLblh5JKOoLUICTaGLRoHQDuF_7q2GfuJF | Short visual explanations of each concept.
@res practice | Kaggle Learn: Intro to Machine Learning | https://www.kaggle.com/learn/intro-to-machine-learning | Hands-on exercises in the browser: first models, validation, under- and overfitting.
@res course | Google Machine Learning Crash Course | https://developers.google.com/machine-learning/crash-course | Free course with videos, interactive visualisations and exercises.
@res docs | scikit-learn: Model persistence | https://scikit-learn.org/stable/model_persistence.html | Saving and loading models safely, including the security caveats.

@check I state the features, target and problem type for a task
@check I make stratified, reproducible train/test splits
@check I always compare a model against a dummy baseline
@check I compute precision and recall from a confusion matrix
@check I explain overfitting and why the test set stays untouched
@check I evaluate a regression model with MAE and R²
@check I run a training script with a seed argument and compare runs in the shell
@check I save a model and make predictions on new data from the terminal
`,

intermediate: String.raw`
@time 10–12 h
@goal Estimate performance with cross-validation
@goal Build pipelines that prevent preprocessing leakage
@goal Handle mixed numeric and categorical features with ColumnTransformer
@goal Tune hyperparameters with grid or randomised search
@goal Use tree ensembles and read feature importance carefully

## Cross-validation
One train/test split is noisy, especially with a few hundred samples. **k-fold cross-validation** trains k models, each tested on a different fold, and reports the mean and spread.
~~~python
from sklearn.model_selection import cross_val_score, StratifiedKFold
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=0)
scores = cross_val_score(model, X_train, y_train, cv=cv, scoring="balanced_accuracy")
print(scores.mean(), scores.std())
~~~

## Pipelines: preprocessing inside the model
Scaling, imputing or selecting features must be **learned from training folds only**. A §Pipeline§ guarantees that cross-validation refits every step on each training fold.
~~~python
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
pipe = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                     LogisticRegression(max_iter=1000))
cross_val_score(pipe, X_train, y_train, cv=cv)
~~~
!> **Data leakage**: scaling, imputing or (worst) selecting features on the full dataset before splitting lets information from the test rows into training. Selecting the top 50 genes by t-test on all samples and then cross-validating can produce high accuracy on pure noise. Put every data-dependent step inside the pipeline.

## Mixed column types
~~~python
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
num = ["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]
cat = ["island", "sex"]
pre = ColumnTransformer([
    ("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), num),
    ("cat", make_pipeline(SimpleImputer(strategy="most_frequent"),
                          OneHotEncoder(handle_unknown="ignore")), cat),
])
clf = make_pipeline(pre, LogisticRegression(max_iter=1000))
~~~

## Tuning hyperparameters
Hyperparameters (tree depth, regularisation strength C) are set by you, not learned. Search them with cross-validation on the training set:
~~~python
from sklearn.model_selection import GridSearchCV
from sklearn.ensemble import RandomForestClassifier
rf = make_pipeline(pre, RandomForestClassifier(random_state=0))
grid = GridSearchCV(rf, {"randomforestclassifier__n_estimators": [200, 500],
                         "randomforestclassifier__max_depth": [None, 5, 10],
                         "randomforestclassifier__min_samples_leaf": [1, 5]},
                    cv=cv, scoring="balanced_accuracy", n_jobs=-1)
grid.fit(X_train, y_train)
grid.best_params_, grid.best_score_
grid.score(X_test, y_test)          # once, at the very end
~~~
Parameter names are §stepname__parameter§; §make_pipeline§ names steps after the lower-case class name.

## Model families at a glance
¦ Model ¦ Strengths ¦ Watch out for
¦ logistic / linear regression (with L1/L2 penalty) ¦ fast, interpretable coefficients, strong baseline ¦ needs scaling; linear boundaries
¦ k-nearest neighbours ¦ simple, no training ¦ needs scaling; slow and weak in high dimensions
¦ random forest ¦ little tuning, non-linear, handles mixed features ¦ large models; impurity importances are biased
¦ gradient boosting (§HistGradientBoostingClassifier§, XGBoost, LightGBM) ¦ usually the most accurate on tabular data ¦ more tuning; overfits small data
¦ SVM ¦ good in high dimensions with kernels ¦ scaling, slow on large n

## Feature importance, carefully
~~~python
from sklearn.inspection import permutation_importance
r = permutation_importance(grid.best_estimator_, X_test, y_test,
                           n_repeats=20, random_state=0, scoring="balanced_accuracy")
~~~
Permutation importance measures how much the score drops when a feature is shuffled. Correlated features share importance (shuffling one, the model leans on the other), and importance describes the model, not biology or causation.

@ex
Show leakage in action: generate 100 samples × 5 000 random features with random labels, select the 20 features most correlated with the label on all data, then cross-validate logistic regression. Repeat with selection inside a pipeline.
@hint
§SelectKBest(f_classif, k=20)§; labels from §rng.integers(0, 2, 100)§.
@sol
~~~python
import numpy as np
from sklearn.feature_selection import SelectKBest, f_classif
rng = np.random.default_rng(0)
Xn, yn = rng.normal(size=(100, 5000)), rng.integers(0, 2, 100)

Xsel = SelectKBest(f_classif, k=20).fit_transform(Xn, yn)          # WRONG: uses all labels
print(cross_val_score(LogisticRegression(max_iter=1000), Xsel, yn, cv=5).mean())   # far above 0.5

ok = make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression(max_iter=1000))
print(cross_val_score(ok, Xn, yn, cv=5).mean())                   # about 0.5, as it should be
~~~

@ex
Your penguin pipeline uses §island§ and §sex§. Add them with a §ColumnTransformer§ and compare 5-fold balanced accuracy with and without them.
@hint
Two pipelines, same §cv§ object.
@sol
~~~python
num_only = make_pipeline(
    ColumnTransformer([("num", make_pipeline(SimpleImputer(), StandardScaler()), num)]),
    LogisticRegression(max_iter=1000))
for name, p in [("numeric", num_only), ("all", clf)]:
    s = cross_val_score(p, df[num + cat], df["species"], cv=cv, scoring="balanced_accuracy")
    print(name, s.mean().round(3), s.std().round(3))
~~~

@ex
Grid search reports best CV score 0.93 and test score 0.81. Give two plausible explanations.
@hint
Think about chance and about differences between the sets.
@sol
(1) Optimistic selection: with many settings and small data, the best CV score is partly luck. (2) The test set differs from training (different batch, site or time), i.e. distribution shift. Check fold-to-fold variance and whether the split mirrors how the model will be used.

@ex
**Terminal first.** Make §tune.py§ run the random forest grid search and write one TSV line per parameter combination (parameters, mean CV score, SD) to §cv_results.tsv§. Then, from the shell, show the five best combinations and how far apart the best and fifth-best are.
@hint
§grid.cv_results_§ is a dictionary; §pd.DataFrame(grid.cv_results_)§ has §params§, §mean_test_score§ and §std_test_score§ columns. Sort in the shell with §sort -t$'\t' -k2,2gr§.
@sol
~~~python
res = pd.DataFrame(grid.cv_results_)[["params", "mean_test_score", "std_test_score"]]
res.to_csv("cv_results.tsv", sep="\t", index=False, header=False, float_format="%.4f")
~~~
~~~bash
python tune.py
sort -t$'\t' -k2,2gr cv_results.tsv | head -n 5 | column -t -s$'\t'
~~~
If the top five scores differ by less than their standard deviations, the "best" setting is not clearly better; prefer the simplest or fastest of them.

@ex
**Terminal first, harder.** The grid search takes ten minutes. Find out how many CPU cores the machine has, then time the search with §n_jobs=1§ and §n_jobs=-1§ from the terminal and explain the speed-up you see.
@hint
§nproc§ (Linux) or §sysctl -n hw.ncpu§ (macOS) prints the number of cores. Add a §--jobs§ argument to §tune.py§. Prefix a command with §time§ to measure it.
@sol
~~~bash
nproc                                   # e.g. 8
time python tune.py --jobs 1
time python tune.py --jobs -1           # -1 means "all cores"
~~~
Compare the §real§ (wall-clock) times. The speed-up is less than the number of cores because some work is serial, each worker needs memory and data copied to it, and the computer may count hyper-threads as cores. On a shared server or cluster, never use §-1§: request a number of cores and pass exactly that number.

@project
Predict tumour type from gene expression with a public TCGA subset (e.g. the "gene expression cancer RNA-Seq" dataset on the UCI repository, 801 samples × 20 531 genes, five tumour types). Build a pipeline with variance filtering, scaling, §SelectKBest§ and logistic regression; tune k and C with §GridSearchCV§ in stratified 5-fold CV; report test balanced accuracy and confusion matrix; list the top genes from a final fit and check two of them in the literature.

@res docs | scikit-learn: Cross-validation | https://scikit-learn.org/stable/modules/cross_validation.html | Every splitter and why each exists.
@res docs | scikit-learn: Common pitfalls and recommended practices | https://scikit-learn.org/stable/common_pitfalls.html | Leakage and inconsistent preprocessing, with examples.
@res docs | scikit-learn: Pipelines and composite estimators | https://scikit-learn.org/stable/modules/compose.html | Pipeline and ColumnTransformer reference.
@res book | ISLP chapters 5, 6 and 8 | https://www.statlearning.com/ | Resampling, regularisation and tree methods.
@res docs | scikit-learn: Permutation feature importance | https://scikit-learn.org/stable/modules/permutation_importance.html | Including the correlated-features caveat.
@res practice | Kaggle Learn: Intermediate Machine Learning | https://www.kaggle.com/learn/intermediate-machine-learning | Missing values, categorical variables, pipelines, cross-validation and leakage, with exercises.
@res video | Applied Machine Learning (Andreas Müller, Columbia) | https://www.cs.columbia.edu/~amueller/comsw4995s20/ | Full course with lecture videos and slides by a scikit-learn core developer.
@res paper | Model evaluation, model selection, and algorithm selection in machine learning (Raschka 2018) | https://arxiv.org/abs/1811.12808 | Free, thorough review of holdout, CV and nested CV.

@check I estimate performance with stratified k-fold cross-validation
@check All preprocessing and feature selection lives inside a pipeline
@check I can demonstrate leakage with random data
@check I encode categorical features with a ColumnTransformer
@check I tune hyperparameters with CV and touch the test set once
@check I interpret permutation importance and its limits
@check I save CV results to a file and rank them in the shell
@check I time jobs and choose the number of parallel workers deliberately
`,

advanced: String.raw`
@time 10–14 h
@goal Use nested and grouped cross-validation for honest estimates
@goal Handle class imbalance with metrics, weights and thresholds
@goal Calibrate predicted probabilities and choose decision thresholds
@goal Avoid batch, patient and time leakage in biological and real-world data
@goal Track experiments and package a model reproducibly

## Nested cross-validation
If you tune hyperparameters with CV and report that same CV score, the estimate is optimistic. **Nested CV** tunes in an inner loop and evaluates in an outer loop:
~~~python
from sklearn.model_selection import cross_val_score, GridSearchCV, StratifiedKFold
inner = StratifiedKFold(5, shuffle=True, random_state=1)
outer = StratifiedKFold(5, shuffle=True, random_state=2)
tuned = GridSearchCV(pipe, {"logisticregression__C": [0.01, 0.1, 1, 10]}, cv=inner)
nested = cross_val_score(tuned, X, y, cv=outer, scoring="roc_auc")
~~~
Nested CV is especially important for small omics datasets where there is no room for a separate test set.

## Grouped and time-aware splits
Rows are often not independent: several samples per patient, cells per donor, measurements per hospital, or data ordered in time.
¦ Structure ¦ Splitter
¦ several samples per patient / donor ¦ §GroupKFold§, §StratifiedGroupKFold§ (§groups=patient_id§)
¦ data from several sites, must generalise to new sites ¦ §LeaveOneGroupOut§ by site
¦ time series or data that drift over time ¦ §TimeSeriesSplit§ (train on past, test on future)
!> If samples from one patient appear in both training and test folds, the model can recognise the patient instead of the disease, and performance collapses on new patients. The same happens with batches: if all cases were sequenced in batch A and all controls in batch B, a model can learn the batch. Split by group and check that conditions are spread across batches.

## The curse of dimensionality in omics
With p = 20 000 genes and n = 100 samples, almost any labelling can be separated perfectly by some linear combination of features. Defences:
- strong regularisation (§LogisticRegression(penalty="l1", solver="liblinear")§, elastic net),
- feature selection only inside CV,
- simple models first; compare with a baseline and with **permuted labels** (§permutation_test_score§) to show performance is above chance,
- report the variance across folds, not only the mean,
- validate on an independent cohort whenever possible.

## Imbalanced classes
~~~python
from sklearn.metrics import average_precision_score, roc_auc_score
clf = LogisticRegression(class_weight="balanced", max_iter=1000)
proba = clf.fit(X_train, y_train).predict_proba(X_test)[:, 1]
roc_auc_score(y_test, proba), average_precision_score(y_test, proba)
~~~
- **ROC AUC** can look high when positives are rare; **precision–recall AUC** (average precision) shows the trade-off for the rare class more honestly. Its baseline is the positive class rate, not 0.5.
- §class_weight="balanced"§ is often enough; resampling (SMOTE via imbalanced-learn) must be inside the pipeline and only applied to training folds.

## Calibration and thresholds
A model's §predict§ uses a 0.5 threshold, which is rarely the right operating point. Choose the threshold from costs or a required recall, on validation data:
~~~python
from sklearn.calibration import CalibratedClassifierCV, CalibrationDisplay
from sklearn.model_selection import TunedThresholdClassifierCV
cal = CalibratedClassifierCV(pipe, method="isotonic", cv=5).fit(X_train, y_train)
CalibrationDisplay.from_estimator(cal, X_test, y_test, n_bins=10)

tuned = TunedThresholdClassifierCV(pipe, scoring="balanced_accuracy").fit(X_train, y_train)
tuned.best_threshold_
~~~
Calibrated probabilities mean "0.8" really is right about 80 % of the time, which matters when probabilities feed decisions. (§TunedThresholdClassifierCV§ needs scikit-learn 1.5 or newer.)

## Reproducible models
- Fix seeds, record library versions (§pip freeze > requirements.txt§) and the data version.
- Save the whole fitted pipeline: §joblib.dump(model, "model.joblib")§ (load only files you trust: it uses pickle).
- Track runs (parameters, metrics, plots) with MLflow or a simple CSV log.
- Write a short **model card**: intended use, data, metrics per subgroup, limitations.

@ex
You have 300 RNA-seq samples from 60 patients (5 per patient) and want to predict response. Write the CV setup.
@hint
Stratify by response and group by patient at the same time.
@sol
~~~python
from sklearn.model_selection import StratifiedGroupKFold, cross_val_score
cv = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=0)
scores = cross_val_score(pipe, X, y, groups=patient_id, cv=cv, scoring="roc_auc")
~~~
Every patient's samples are in exactly one fold, so the model is always tested on unseen patients.

@ex
A classifier for a disease with 2 % prevalence has ROC AUC 0.90 and average precision 0.15. Explain both numbers to a clinician.
@hint
What is the baseline average precision at 2 % prevalence?
@sol
ROC AUC 0.90: a random patient with the disease gets a higher score than a random healthy patient 90 % of the time. Average precision 0.15 versus a baseline of 0.02: the model is about seven times better than chance at ranking positives, but in practice most flagged patients will still be healthy, so it suits triage rather than diagnosis.

@ex
Prove that your 0.85 accuracy on 80 samples × 10 000 genes is better than chance.
@hint
Refit the same pipeline on shuffled labels many times.
@sol
~~~python
from sklearn.model_selection import permutation_test_score
score, perm_scores, p = permutation_test_score(
    pipe, X, y, cv=StratifiedKFold(5, shuffle=True, random_state=0),
    n_permutations=200, scoring="balanced_accuracy", random_state=0)
print(score, perm_scores.mean(), p)
~~~
If the real score is far above the permuted distribution (small p), performance is unlikely to be chance, provided the pipeline itself has no leakage.

@ex
**Terminal first.** Your training script logs runs to MLflow. Run it for C = 0.01, 0.1, 1 and 10 in one shell loop, then open the MLflow interface. The script runs on a remote server: show how to see the interface in your own browser.
@hint
§mlflow ui§ starts the web interface on port 5000 by default. An SSH tunnel (§ssh -L local_port:localhost:remote_port host§) forwards a port from the server to your laptop.
@sol
~~~bash
for c in 0.01 0.1 1 10; do
  python train.py --C "$c"
done
mlflow ui --port 5000          # on the server, in tmux so it keeps running
~~~
On your laptop:
~~~bash
ssh -N -L 5000:localhost:5000 user@server
# then open http://localhost:5000 in your browser
~~~
§-N§ means "no remote command, only forward ports". The interface stays private: nothing is opened to the internet.

@ex
**Terminal first, harder.** Prove from the terminal that training is reproducible: run it twice, show that the metrics are identical, and save what someone would need to repeat the run exactly.
@hint
Have the script write metrics to a file; compare with §diff§ or §sha256sum§. Record the code version with §git rev-parse HEAD§ and the packages with §pip freeze§.
@sol
~~~bash
python train.py --seed 0 --out run1
python train.py --seed 0 --out run2
diff run1/metrics.json run2/metrics.json && echo "identical"
sha256sum run1/metrics.json run2/metrics.json

mkdir -p run1/env
git rev-parse HEAD      > run1/env/commit.txt
git status --porcelain  > run1/env/uncommitted.txt   # should be empty
pip freeze              > run1/env/requirements.txt
python --version        > run1/env/python.txt 2>&1
sha256sum data/train.csv > run1/env/data.sha256
~~~
If the two metrics files differ, look for a missing §random_state§ (model, splitter, permutation importance) or for threads changing the order of floating-point sums. A non-empty §uncommitted.txt§ means the commit alone does not describe the code you ran.

@project
Build a reproducible classifier on a public multi-cohort dataset (for example two GEO breast cancer cohorts with ER status, or the curatedOvarianData / TCGA plus an independent cohort). Use nested, grouped CV on the first cohort, report ROC AUC and average precision with fold variance and a permutation test, calibrate probabilities, choose a threshold, then evaluate once on the second cohort. Log runs with MLflow, save the pipeline, and write a one-page model card including what happens to performance across cohorts.

@res docs | scikit-learn: Nested versus non-nested cross-validation | https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html | Shows how much non-nested CV overestimates.
@res docs | scikit-learn: Probability calibration | https://scikit-learn.org/stable/modules/calibration.html | Calibration curves and methods.
@res docs | scikit-learn: Tuning the decision threshold | https://scikit-learn.org/stable/modules/classification_threshold.html | TunedThresholdClassifierCV and cost-sensitive thresholds.
@res article | Ten quick tips for machine learning in computational biology (Chicco 2017) | https://doi.org/10.1186/s13040-017-0155-3 | Practical pitfalls for biological datasets.
@res article | Leakage and the reproducibility crisis in ML-based science (Kapoor & Narayanan 2023) | https://reproducible.cs.princeton.edu/ | A taxonomy of leakage with case studies.
@res docs | MLflow tracking quickstart | https://mlflow.org/docs/latest/ml/tracking/quickstart/ | Logging parameters, metrics and models.
@res book | Interpretable Machine Learning (Christoph Molnar) | https://christophm.github.io/interpretable-ml-book/ | Free online book on feature importance, SHAP and their limits.
@res docs | imbalanced-learn | https://imbalanced-learn.org/stable/ | Resampling methods that plug into scikit-learn pipelines.

@check I use nested CV when I tune and evaluate on the same data
@check I split by patient, site or time when rows are not independent
@check I compare against permuted labels on high-dimensional data
@check I report precision–recall metrics for rare classes
@check I calibrate probabilities and choose thresholds deliberately
@check I save the full pipeline with versions and a model card
@check I run experiment sweeps from the shell and view remote dashboards through an SSH tunnel
@check I verify that a training run is reproducible from the terminal
`
}
});
