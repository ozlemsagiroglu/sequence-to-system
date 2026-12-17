S2S.topic({
id: "viz",
title: "Data visualisation",
blurb: "Choose the right chart, build it with matplotlib, seaborn and plotly, and finish figures that are honest, readable and ready for a paper or a report.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Pick a chart type from the question you are asking
@goal Build figures with matplotlib's object-oriented API (§fig, ax§)
@goal Make common statistical plots quickly with seaborn
@goal Label axes, units and titles so a figure stands on its own
@goal Save figures at the right size and resolution

## Start from the question
¦ Question ¦ Chart ¦ Avoid
¦ How is one variable distributed? ¦ histogram, density, box or violin plus points ¦ a bar of the mean only
¦ How do groups compare? ¦ points with intervals, box/strip plot, bar for counts ¦ 3-D bars
¦ How do two numbers relate? ¦ scatter (add a trend line if justified) ¦ connecting unordered points
¦ How does something change over time? ¦ line chart ¦ pie charts over time
¦ What is the part-of-whole? ¦ stacked bar, or one bar per part ¦ pies with many slices
¦ Many genes × samples? ¦ heatmap (clustered) ¦ raw values on different scales

## matplotlib: figure and axes
matplotlib has two interfaces. Use the **object-oriented** one: create a figure and axes explicitly, then call methods on the axes. It scales from one panel to many without surprises.
~~~python
import matplotlib.pyplot as plt
import pandas as pd

df = pd.read_csv("penguins.csv").dropna()

fig, ax = plt.subplots(figsize=(5, 4))           # size in inches
ax.scatter(df["flipper_length_mm"], df["body_mass_g"], s=12, alpha=0.7)
ax.set_xlabel("Flipper length (mm)")
ax.set_ylabel("Body mass (g)")
ax.set_title("Larger flippers, heavier penguins")
fig.tight_layout()
fig.savefig("mass_vs_flipper.png", dpi=300)
~~~

## Several panels
~~~python
fig, axes = plt.subplots(1, 2, figsize=(9, 4), sharey=True)
for ax, (sp, d) in zip(axes, df.groupby("species")):
    ax.hist(d["body_mass_g"], bins=20)
    ax.set_title(sp)
axes[0].set_ylabel("Count")
fig.supxlabel("Body mass (g)")
fig.tight_layout()
~~~
(This loop draws only the first two species; use §plt.subplots(1, 3)§ for all three.)

## seaborn: statistical plots in one line
seaborn works on long-format DataFrames and maps columns to x, y, colour (§hue§) and panels.
~~~python
import seaborn as sns
sns.set_theme(style="ticks")

ax = sns.boxplot(data=df, x="species", y="body_mass_g", color="white")
sns.stripplot(data=df, x="species", y="body_mass_g", size=3, alpha=0.5, ax=ax)

sns.histplot(data=df, x="body_mass_g", hue="species", element="step")
sns.scatterplot(data=df, x="bill_length_mm", y="bill_depth_mm", hue="species")
~~~
Axes-level functions (§boxplot§, §scatterplot§, §histplot§) draw into one matplotlib axes, so you can still use §ax.set_xlabel§ and friends.

## Saving
- §.png§ at §dpi=300§ for slides and documents; §.svg§ or §.pdf§ (vector) for journals and for editing later.
- Set §figsize§ to the final printed size; do not shrink a big figure later, or the text becomes tiny.
- §fig.savefig(..., bbox_inches="tight")§ trims extra white space.

!> A bar showing only a mean hides the spread and the sample size. With fewer than about 20 points per group, show the points themselves (strip or swarm plot), optionally over a box plot.

@ex
Plot a histogram of penguin bill length with 25 bins, labelled axes with units, and save it as a 300 dpi PNG.
@hint
§fig, ax = plt.subplots()§ then §ax.hist(..., bins=25)§.
@sol
~~~python
fig, ax = plt.subplots(figsize=(5, 3.5))
ax.hist(df["bill_length_mm"], bins=25, color="0.4")
ax.set_xlabel("Bill length (mm)")
ax.set_ylabel("Number of penguins")
fig.tight_layout()
fig.savefig("bill_hist.png", dpi=300)
~~~

@ex
Show body mass by species and sex in one seaborn figure, with individual points visible.
@hint
§hue="sex"§ plus §dodge=True§ keeps the two sexes side by side.
@sol
~~~python
ax = sns.boxplot(data=df, x="species", y="body_mass_g", hue="sex",
                 fill=False, showfliers=False)
sns.stripplot(data=df, x="species", y="body_mass_g", hue="sex",
              dodge=True, size=3, alpha=0.6, ax=ax, legend=False)
ax.set_ylabel("Body mass (g)")
~~~
§showfliers=False§ avoids drawing outliers twice, since every point is already shown.

@ex
Which chart would you use, and why: (a) number of reads per sample for 12 samples; (b) expression of 50 genes across 30 samples; (c) daily sequencing output over a year?
@hint
Look at the table at the top of the lesson.
@sol
(a) a sorted horizontal bar chart (counts, labels readable); (b) a heatmap of scaled values (z-scores per gene), clustered; (c) a line chart, maybe with a 7-day rolling mean.

@ex
**Terminal first.** Write §plot_mass.py§ that you run as §python plot_mass.py penguins.csv mass.png --species Gentoo§: it draws a histogram of body mass (all species if §--species§ is not given) and saves it. Run it from the terminal and confirm the file was written.
@hint
§argparse§ with two positional arguments and an optional §--species§. On a server with no screen, matplotlib picks a non-interactive backend automatically; you can force it with §MPLBACKEND=Agg§. §file mass.png§ prints the image size.
@sol
~~~python
import argparse
import matplotlib.pyplot as plt
import pandas as pd

p = argparse.ArgumentParser()
p.add_argument("csv")
p.add_argument("out")
p.add_argument("--species")
a = p.parse_args()

df = pd.read_csv(a.csv).dropna(subset=["body_mass_g"])
if a.species:
    df = df[df["species"] == a.species]
fig, ax = plt.subplots(figsize=(5, 3.5))
ax.hist(df["body_mass_g"], bins=20, color="0.4")
ax.set_xlabel("Body mass (g)")
ax.set_ylabel("Number of penguins")
ax.set_title(a.species or "All species")
fig.tight_layout()
fig.savefig(a.out, dpi=300)
~~~
~~~bash
python plot_mass.py penguins.csv mass_gentoo.png --species Gentoo
file mass_gentoo.png          # e.g. PNG image data, 1500 x 1050
~~~

@ex
**Terminal first, harder.** Without typing species names by hand, produce one histogram per species with your script in a single shell command, then list the files with their sizes.
@hint
Get the unique values of column 1 with §tail -n +2 penguins.csv | cut -d, -f1 | sort -u§, and feed them to a §while read -r sp§ loop.
@sol
~~~bash
tail -n +2 penguins.csv | cut -d, -f1 | sort -u | while read -r sp; do
  python plot_mass.py penguins.csv "mass_$sp.png" --species "$sp"
done
ls -lh mass_*.png
~~~
§cut -d,§ is safe here because the species names contain no commas. If the script gets slow, remember that each loop iteration starts Python and imports matplotlib again; for hundreds of plots, loop inside Python instead.

@project
With the Palmer Penguins data, produce a four-panel figure (2 × 2) for a short report: distribution of body mass by species, bill length vs depth coloured by species, counts per island and species, and flipper length by sex. Use one consistent colour per species across all panels, label every axis with units, add panel letters (A–D) with §ax.text§, and export both PNG and PDF.

@res docs | Matplotlib: Quick start guide | https://matplotlib.org/stable/users/explain/quick_start.html | The figure/axes model and the object-oriented style.
@res docs | seaborn tutorial | https://seaborn.pydata.org/tutorial.html | Official introduction to distributions, categorical and relational plots.
@res book | Fundamentals of Data Visualization (Claus Wilke) | https://clauswilke.com/dataviz/ | Free; the best guide to choosing and designing charts.
@res course | Plotting (Software Carpentry, Python novice) | https://swcarpentry.github.io/python-novice-gapminder/09-plotting.html | Short hands-on matplotlib lesson with exercises.
@res practice | From Data to Viz | https://www.data-to-viz.com/ | Decision tree from data type to chart, with Python code.
@res video | Corey Schafer: Matplotlib tutorials | https://www.youtube.com/playlist?list=PL-osiE80TeTvipOqomVEeZ1HRrcEvtZB_ | Video series covering line, bar, histogram, scatter and subplot basics.
@res blog | Effectively using Matplotlib (Practical Business Python) | https://pbpython.com/effective-matplotlib.html | Why the fig/ax style matters, with a worked example.
@res book | Storytelling with Data (Cole Nussbaumer Knaflic) | https://www.storytellingwithdata.com/books | Paid book on decluttering charts and focusing attention; the blog on the same site is free.

@check I choose a chart type from the question, not habit
@check I use §fig, ax = plt.subplots()§ instead of the §plt.§ state machine
@check I make box, strip, histogram and scatter plots in seaborn
@check Every figure I save has axis labels with units
@check I show individual points when groups are small
@check I save figures at final size as PNG and as vector files
@check I make figures from a script with arguments, run from the terminal
@check I generate one figure per group with a shell loop
`,

intermediate: String.raw`
@time 8–10 h
@goal Use colour purposefully and accessibly
@goal Build faceted figures with seaborn's figure-level functions and objects interface
@goal Draw clustered heatmaps and volcano plots correctly
@goal Make interactive charts with plotly for exploration and sharing
@goal Control styles so every figure in a project looks consistent

## Colour with a purpose
¦ Data ¦ Palette type ¦ Examples
¦ categories (species, condition) ¦ qualitative ¦ seaborn §"colorblind"§, Okabe–Ito, §tab10§
¦ ordered values from low to high ¦ sequential ¦ §viridis§, §mako§, §rocket§
¦ values around a meaningful centre (log fold change, z-score) ¦ diverging ¦ §vlag§, §RdBu_r§ with the centre fixed at 0
- Use at most about 6–8 categorical colours; beyond that, label directly or group.
- About 1 in 12 men and 1 in 200 women have a colour-vision deficiency. Avoid red–green-only contrasts; perceptually uniform maps like viridis stay readable in greyscale.
- Never use a rainbow (§jet§) colormap for continuous data: it creates false boundaries.

!> A diverging colormap must be centred on the meaningful midpoint. Pass §center=0§ in §sns.heatmap§ (or §vmin=-m, vmax=m§), otherwise white no longer means "no change".

## Faceting: small multiples
~~~python
import seaborn as sns
g = sns.relplot(data=df, x="bill_length_mm", y="bill_depth_mm",
                hue="species", col="island", kind="scatter", height=3.2)
g.set_axis_labels("Bill length (mm)", "Bill depth (mm)")
g.savefig("bills_by_island.png", dpi=300)
~~~
Figure-level functions (§relplot§, §displot§, §catplot§) create their own figure and return a §FacetGrid§; use §col§ and §row§ to split into panels with shared axes.

### The seaborn objects interface
A newer, composable API (seaborn ≥ 0.12) in the spirit of the grammar of graphics:
~~~python
import seaborn.objects as so
(so.Plot(df, x="flipper_length_mm", y="body_mass_g", color="species")
   .add(so.Dots(alpha=0.6))
   .add(so.Line(), so.PolyFit(order=1))
   .facet(col="sex")
   .label(x="Flipper length (mm)", y="Body mass (g)")
   .save("objects_demo.png", dpi=300))
~~~

## Heatmaps and volcano plots
~~~python
import numpy as np
z = expr.sub(expr.mean(axis=1), axis=0).div(expr.std(axis=1), axis=0)  # z-score per gene
sns.clustermap(z, cmap="vlag", center=0, col_colors=sample_colors,
               figsize=(7, 9), yticklabels=False)

fig, ax = plt.subplots(figsize=(5, 4))
sig = (res["padj"] < 0.05) & (res["log2FoldChange"].abs() >= 1)
ax.scatter(res["log2FoldChange"], -np.log10(res["pvalue"]),
           c=np.where(sig, "#D55E00", "0.7"), s=6)
ax.axvline(-1, ls="--", lw=0.8, c="0.5"); ax.axvline(1, ls="--", lw=0.8, c="0.5")
ax.set_xlabel("log2 fold change"); ax.set_ylabel("-log10 p-value")
~~~
Scale genes (rows) before a heatmap, otherwise highly expressed genes dominate the colours. In a volcano plot, colour by the **adjusted** p-value threshold even though the y-axis shows the raw p-value, and say so in the legend or caption.

## Interactive plots with plotly
~~~python
import plotly.express as px
fig = px.scatter(df, x="bill_length_mm", y="bill_depth_mm", color="species",
                 hover_data=["island", "sex"], facet_col="island")
fig.write_html("penguins.html", include_plotlyjs="cdn")   # one shareable file
fig.show()
~~~
Interactive plots are great for exploring (hover to see which sample is the outlier) and for web reports. For papers, a static, carefully designed figure is still the standard.

## Consistent style
~~~python
import matplotlib as mpl
mpl.rcParams.update({"font.size": 9, "axes.spines.top": False,
                     "axes.spines.right": False, "savefig.dpi": 300})
species_colors = dict(zip(["Adelie", "Chinstrap", "Gentoo"],
                          sns.color_palette("colorblind", 3)))
sns.scatterplot(data=df, x="bill_length_mm", y="bill_depth_mm",
                hue="species", palette=species_colors)
~~~
Fix a dictionary from category to colour once and reuse it, so "Gentoo" is the same colour in every figure.

@ex
You have log2 fold changes from -6 to +3 for 40 genes across 8 samples. Draw a heatmap where white means 0 and the colour scale is symmetric.
@hint
§center=0§ alone keeps the scale asymmetric; set §vmin§ and §vmax§ from the largest absolute value.
@sol
~~~python
m = np.abs(lfc.values).max()
sns.heatmap(lfc, cmap="vlag", center=0, vmin=-m, vmax=m,
            cbar_kws={"label": "log2 fold change"})
~~~

@ex
Make one figure with a histogram of body mass for each species in its own panel, stacked vertically, sharing the x-axis.
@hint
§sns.displot§ with §row=§.
@sol
~~~python
g = sns.displot(data=df, x="body_mass_g", row="species",
                height=2, aspect=3, bins=25, facet_kws={"sharex": True})
g.set_axis_labels("Body mass (g)", "Count")
~~~

@ex
Export an interactive scatter plot of a DESeq2 results table where hovering shows the gene symbol, and the file works offline.
@hint
§hover_name§ and §include_plotlyjs=True§ (embeds the library).
@sol
~~~python
res["neglog10p"] = -np.log10(res["pvalue"])
fig = px.scatter(res, x="log2FoldChange", y="neglog10p", hover_name="symbol",
                 color=res["padj"] < 0.05, labels={"color": "padj < 0.05"})
fig.write_html("volcano.html", include_plotlyjs=True)
~~~

@ex
**Terminal first.** A folder §results/§ holds files like §treated_vs_control_results.csv§. You have §volcano.py§, which takes one results file and writes a PNG next to it. Make all volcano plots with one command, running four at a time.
@hint
§find results -name '*_results.csv'§ lists the inputs; §xargs -n 1 -P 4§ runs the script once per file, four in parallel.
@sol
~~~bash
find results -name '*_results.csv' -print0 | xargs -0 -n 1 -P 4 python volcano.py
ls results/*.png
~~~
§-print0§ and §-0§ separate names with a null character, so paths with spaces are safe. Inside §volcano.py§, derive the output name from the input, e.g. §Path(sys.argv[1]).with_suffix(".png")§.

@ex
**Terminal first, harder.** Before sending figures to a journal, check from the terminal that every PNG in §figures/§ is saved at 300 dpi and that none is larger than 2 MB.
@hint
§find figures -name '*.png' -size +2M§ lists large files. For resolution, ImageMagick's §identify -format "%f %x %y\n"§ prints it, or use a one-line Python call with Pillow (§Image.open(p).info.get("dpi")§).
@sol
~~~bash
find figures -name '*.png' -size +2M            # should print nothing
identify -units PixelsPerInch -format "%f %x %y\n" figures/*.png
# without ImageMagick:
python -c 'import sys; from PIL import Image
for p in sys.argv[1:]: print(p, Image.open(p).info.get("dpi"))' figures/*.png
~~~
matplotlib stores the dpi you pass to §savefig§ in the PNG, so values like §(299.9994, 299.9994)§ are fine (rounding of the stored unit). A file without a dpi entry was probably made another way and should be regenerated.

@project
Take the §airway§ RNA-seq results (or any published DESeq2 / limma results table from GEO supplementary files). Make a project style module §plotstyle.py§ with rcParams and a colour dictionary; then produce a volcano plot with the top 10 genes labelled, a clustered heatmap of the 50 most significant genes (z-scored), a PCA plot of samples coloured by condition, and an interactive HTML version of the volcano. Check all figures with a colour-blindness simulator.

@res docs | seaborn: Choosing color palettes | https://seaborn.pydata.org/tutorial/color_palettes.html | When to use qualitative, sequential and diverging palettes.
@res docs | seaborn objects interface | https://seaborn.pydata.org/tutorial/objects_interface.html | The composable Plot API.
@res docs | Matplotlib: Choosing colormaps | https://matplotlib.org/stable/users/explain/colors/colormaps.html | Perceptual uniformity explained with plots.
@res docs | Plotly Express in Python | https://plotly.com/python/plotly-express/ | Interactive charts in one call; export to HTML.
@res article | Points of view: Color blindness (Bang Wong, Nature Methods 2011) | https://www.nature.com/articles/nmeth.1618 | The source of the widely used colour-blind-safe palette.
@res tool | Coblis colour-blindness simulator | https://www.color-blindness.com/coblis-color-blindness-simulator/ | Upload a figure and check it.
@res video | A Better Default Colormap for Matplotlib (SciPy 2015) | https://www.youtube.com/watch?v=xAoljeRJ3lU | The talk that introduced viridis and explains perceptual colour maps.
@res blog | Datawrapper: Colors for data vis | https://blog.datawrapper.de/colors/ | Practical guide to choosing and combining colours in charts.

@check I choose qualitative, sequential or diverging colour by data type
@check I centre diverging scales at the meaningful value
@check I build faceted figures with §relplot§, §displot§ or §catplot§
@check I scale rows before drawing an expression heatmap
@check I draw a correctly labelled volcano plot
@check I export an interactive plotly chart as HTML
@check My project figures share one style and colour mapping
@check I batch-produce figures with find and xargs
@check I check size and resolution of figure files from the terminal
`,

advanced: String.raw`
@time 8–10 h
@goal Compose multi-panel publication figures to exact journal dimensions
@goal Annotate figures precisely and keep text editable in vector output
@goal Visualise uncertainty honestly
@goal Plot large data without overplotting or huge files
@goal Generate figures reproducibly from scripts

## Exact layouts
Journals specify widths (often about 89 mm single column and 183 mm double column; check your journal) and minimum font sizes (often 5–7 pt). Work in those units from the start.
~~~python
import matplotlib.pyplot as plt
mm = 1 / 25.4
fig = plt.figure(figsize=(183 * mm, 110 * mm), layout="constrained")
axd = fig.subplot_mosaic(
    """
    AAB
    CDB
    """
)
for label, ax in axd.items():
    ax.text(-0.1, 1.05, label, transform=ax.transAxes,
            fontsize=8, fontweight="bold", va="bottom", ha="right")
fig.savefig("figure1.pdf")
~~~
§subplot_mosaic§ lays out panels from an ASCII sketch; §layout="constrained"§ handles spacing far better than §tight_layout§ for complex grids.

## Vector output that stays editable
~~~python
import matplotlib as mpl
mpl.rcParams["pdf.fonttype"] = 42      # embed TrueType: text stays text in Illustrator/Inkscape
mpl.rcParams["ps.fonttype"] = 42
mpl.rcParams["svg.fonttype"] = "none"  # keep text as text in SVG
~~~
For scatter plots with hundreds of thousands of points, rasterise only the dots: §ax.scatter(..., rasterized=True)§ keeps axes and text vector but the file small.

## Annotation
~~~python
ax.annotate("TP53", xy=(x0, y0), xytext=(x0 + 0.5, y0 + 2),
            arrowprops=dict(arrowstyle="-", lw=0.6), fontsize=7)
ax.axhspan(0, 1.3, color="0.92", zorder=0)          # shaded background band
ax.ticklabel_format(axis="y", style="sci", scilimits=(0, 0))
~~~
For many labels that overlap, the §adjustText§ package moves them apart automatically.

## Showing uncertainty
¦ Show ¦ Means ¦ Say in the caption
¦ standard deviation bars ¦ spread of the data ¦ "mean ± SD, n = …"
¦ standard error bars ¦ precision of the mean ¦ "mean ± SEM, n = …" (shrinks with n)
¦ 95 % confidence interval ¦ plausible range of the mean ¦ how it was computed (t or bootstrap)
¦ raw points + interval ¦ both ¦ best for small n
~~~python
sns.pointplot(data=df, x="species", y="body_mass_g",
              errorbar=("ci", 95), n_boot=2000, linestyle="none", capsize=0.2)
~~~
!> Error bars without a stated meaning are uninterpretable: SD, SEM and 95 % CI can differ by a factor of three or more for the same data. Always state which one and the n per group.

## Too many points
~~~python
ax.hexbin(x, y, gridsize=80, bins="log", cmap="mako")        # density instead of dots
sns.kdeplot(x=x, y=y, levels=5, color="k", linewidths=0.5, ax=ax)
~~~
For millions of points in interactive views, **datashader** renders densities on the fly. For single-cell embeddings (UMAP), plot cells in random order so one group is not hidden underneath another, and remember that distances between clusters in UMAP are not meaningful.

## Reproducible figures
- One script (or notebook cell) per figure, reading saved results, never re-running the analysis.
- Set a random seed for jitter, bootstraps and embeddings.
- Save the exact data behind each panel (source data), which many journals now require.
- Build figures in your pipeline (§make figures§ or a Nextflow / Snakemake step) so they update when data changes.

@ex
Make a double-column (183 mm × 90 mm) figure with a wide panel A on the left (two thirds) and panels B and C stacked on the right, saved as an editable PDF.
@hint
A mosaic like §"AAB;AAC"§ (semicolons separate rows in the single-line form).
@sol
~~~python
mm = 1 / 25.4
mpl.rcParams["pdf.fonttype"] = 42
fig = plt.figure(figsize=(183 * mm, 90 * mm), layout="constrained")
axd = fig.subplot_mosaic("AAB;AAC")
fig.savefig("fig2.pdf")
~~~

@ex
A colleague's bar chart shows group means with "error bars" and n = 3. What would you ask, and what would you redraw?
@hint
Look at the uncertainty table.
@sol
Ask whether bars are SD, SEM or CI, and what the three values are. Redraw as the three individual points per group with a horizontal line at the mean (and optionally the 95 % CI), stating n in the caption. With n = 3 a 95 % CI uses t = 4.30, so it is wide; hiding that is the problem a bar chart creates.

@ex
A UMAP of 500 000 cells produces a 90 MB PDF. Fix it without losing vector text.
@hint
Rasterise only the scatter layer.
@sol
~~~python
ax.scatter(umap[:, 0], umap[:, 1], s=0.5, c=colors, rasterized=True, linewidths=0)
fig.savefig("umap.pdf", dpi=300)
~~~
The dpi now applies to the rasterised layer only; axes, labels and legends stay vector.

@ex
**Terminal first.** Write a §Makefile§ so that §make figures§ rebuilds §figures/fig1.pdf§ only when §scripts/fig1.py§ or §results/de.csv§ changed. Show how you check that it works.
@hint
A rule is §target: prerequisites§ followed by a recipe line that **starts with a tab**. §touch§ updates a file's timestamp, which make uses to decide what is out of date.
@sol
~~~text
figures: figures/fig1.pdf

figures/fig1.pdf: scripts/fig1.py results/de.csv
	mkdir -p figures
	python scripts/fig1.py results/de.csv $@

.PHONY: figures
~~~
~~~bash
make figures          # builds fig1.pdf
make figures          # "Nothing to be done": everything is up to date
touch results/de.csv
make figures          # rebuilds, because the data is newer than the figure
~~~
§$@§ is make's name for the target file. The recipe lines must be indented with a real tab character, not spaces.

@ex
**Terminal first, harder.** A journal's production team says the fonts in your PDF are not embedded as editable text. Check this from the terminal, fix it, and verify the fix.
@hint
§pdffonts file.pdf§ (from poppler-utils) lists the fonts in a PDF with their type. matplotlib's default §pdf.fonttype§ is 3, which produces "Type 3" fonts.
@sol
~~~bash
pdffonts figure1.pdf     # type column shows "Type 3": glyphs drawn as small programs
~~~
Set §mpl.rcParams["pdf.fonttype"] = 42§ at the top of the figure script and re-run it:
~~~bash
python scripts/fig1.py results/de.csv figure1.pdf
pdffonts figure1.pdf     # now "TrueType" (or "CID TrueType"), with "emb" = yes
~~~
Put the rcParams line in your shared §plotstyle.py§ so every figure in the project is fixed at once.

@project
Recreate a main figure from a published open-access paper in your field using its source data (many Nature and eLife papers provide it), at the journal's exact dimensions, as one script. Then write a short note on one design change you would make (colour, uncertainty display, ordering) and produce that improved version alongside the original.

@res docs | Matplotlib: Complex and semantic figure composition (subplot_mosaic) | https://matplotlib.org/stable/users/explain/axes/mosaic.html | Layouts from text sketches.
@res docs | Matplotlib: Constrained layout guide | https://matplotlib.org/stable/users/explain/axes/constrainedlayout_guide.html | Spacing complex grids automatically.
@res book | Scientific Visualization: Python + Matplotlib (Nicolas Rougier) | https://github.com/rougier/scientific-visualization-book | Free book on publication-quality matplotlib.
@res article | Ten Simple Rules for Better Figures (Rougier et al., PLoS Comput Biol 2014) | https://doi.org/10.1371/journal.pcbi.1003833 | Short, widely cited and practical.
@res docs | datashader | https://datashader.org/ | Accurate rendering of very large datasets.
@res article | Error bars in experimental biology (Cumming et al., J Cell Biol 2007) | https://pmc.ncbi.nlm.nih.gov/articles/PMC2064100/ | What SD, SEM and CI bars do and do not tell you.
@res blog | Friends Don't Let Friends Make Bad Graphs (Chenxin Li) | https://github.com/cxli233/FriendsDontLetFriends | Illustrated list of common bad plots in biology papers, with better alternatives.
@res book | The Visual Display of Quantitative Information (Edward Tufte) | https://www.edwardtufte.com/book/the-visual-display-of-quantitative-information/ | Classic book on data-ink, small multiples and graphical integrity.

@check I build figures to exact journal dimensions with §subplot_mosaic§
@check My PDFs and SVGs keep text editable
@check I state SD, SEM or CI and n for every error bar
@check I handle large point clouds with rasterising, hexbin or datashader
@check I annotate specific points without overlaps
@check Each figure is produced by a script from saved results, with source data
@check I rebuild figures with make only when inputs change
@check I check fonts in a PDF from the terminal before submitting
`
}
});
