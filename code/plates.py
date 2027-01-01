"""'Forensic Ledger' plates for the detailed progress deck. All plates are drawn from real results."""
import os, json, numpy as np, pandas as pd
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.metrics import precision_recall_curve, average_precision_score
from scipy.stats import gaussian_kde

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(ROOT, "results"); OUT = os.path.join(ROOT, "design", "plates"); os.makedirs(OUT, exist_ok=True)
FD = os.environ["CANVAS_FONTS"]
for f in ["IBMPlexMono-Regular.ttf", "IBMPlexMono-Bold.ttf", "IBMPlexSerif-Regular.ttf", "IBMPlexSerif-Italic.ttf", "InstrumentSerif-Regular.ttf"]:
    fm.fontManager.addfont(os.path.join(FD, f))
MONO, SERIF = "IBM Plex Mono", "IBM Plex Serif"
INK, GRAPH, HAIR, PAPER = "#0E1116", "#8A8F98", "#D9DBDF", "#FFFFFF"
RED, COBALT, AMBER = "#C8102E", "#1F4FD1", "#C98A1B"
plt.rcParams.update({"font.family": MONO, "font.size": 7.5, "text.color": INK, "axes.edgecolor": INK, "axes.labelcolor": INK,
                     "xtick.color": GRAPH, "ytick.color": GRAPH, "axes.linewidth": 0.6, "xtick.major.width": 0.5,
                     "ytick.major.width": 0.5, "xtick.major.size": 2.5, "ytick.major.size": 2.5, "savefig.facecolor": PAPER})
def clean(ax, grid=True):
    for s in ["top", "right"]: ax.spines[s].set_visible(False)
    ax.spines["left"].set_color(GRAPH); ax.spines["bottom"].set_color(GRAPH)
    if grid: ax.grid(axis="y", color=HAIR, lw=0.5); ax.set_axisbelow(True)
def save(fig, name): fig.savefig(os.path.join(OUT, name), dpi=300); plt.close(fig)

# ---------- data (same preparation as fraudforge.py)
df = pd.read_csv(os.path.join(ROOT, "data", "creditcard.csv")).sort_values("Time", kind="stable").reset_index(drop=True)
df["Hour"] = (df["Time"] // 3600) % 24; df["LogAmount"] = np.log1p(df["Amount"])
FEATS = [f"V{i}" for i in range(1, 29)] + ["LogAmount", "Hour"]
cut = int(len(df) * 0.8); tr = df.iloc[:cut]
sc = StandardScaler().fit(tr[FEATS])
Xf = sc.transform(tr.loc[tr.Class == 1, FEATS])
syn = np.load(os.path.join(R, "synthetic.npz"))
gens = ["SMOTE", "cGAN", "VAE", "CTGAN"]
S5 = {g: syn[f"{g}_0"][:5 * len(Xf)] for g in gens}

# ---------- 1. cover field: 1,740 marks, 3 real frauds (0.172 %), 9 synthetic rings
rng = np.random.default_rng(7)
cols, rows = 30, 58
fig = plt.figure(figsize=(4.2, 7.5)); ax = fig.add_axes([0, 0, 1, 1]); ax.set_xlim(-1, cols); ax.set_ylim(-1, rows); ax.axis("off")
xx, yy = np.meshgrid(np.arange(cols), np.arange(rows))
ax.scatter(xx.ravel(), yy.ravel(), s=2.2, c="#B8BCC4", lw=0)
fr = [(7, 44), (21, 23), (12, 9)]
for x, y in fr: ax.scatter([x], [y], s=26, c=RED, lw=0, zorder=3)
for x, y in [(8, 45), (6, 43), (22, 24), (20, 22), (13, 10), (11, 8), (22, 22), (8, 43), (13, 8)]:
    ax.scatter([x], [y], s=22, facecolors="none", edgecolors=COBALT, lw=0.9, zorder=3)
save(fig, "cover_field.png")

# ---------- 2. time: transactions and frauds per hour over 48 h, split line
h = (df["Time"] // 3600).astype(int)
allh = h.value_counts().sort_index(); frh = h[df.Class == 1].value_counts().reindex(allh.index, fill_value=0)
split_h = df["Time"].iloc[cut] / 3600
fig, (a1, a2) = plt.subplots(2, 1, figsize=(6.6, 3.3), sharex=True, gridspec_kw={"height_ratios": [1.3, 1], "hspace": 0.18})
a1.bar(allh.index, allh.values / 1000, width=0.82, color="#C3C7CE"); clean(a1); a1.set_ylabel("transactions / h (k)")
a2.bar(frh.index, frh.values, width=0.82, color=RED); clean(a2); a2.set_ylabel("frauds / h")
for a in (a1, a2): a.axvline(split_h, color=INK, lw=0.8, ls=(0, (2, 2)))
a1.text(split_h - 0.6, a1.get_ylim()[1] * 0.92, "TRAIN  ←", ha="right", fontsize=7, color=INK)
a1.text(split_h + 0.6, a1.get_ylim()[1] * 0.92, "→  TEST", ha="left", fontsize=7, color=INK)
a2.set_xlabel("hour since first transaction"); a2.set_xticks(range(0, 49, 6))
fig.subplots_adjust(left=0.09, right=0.99, top=0.97, bottom=0.15); save(fig, "time_split.png")

# ---------- 3. cGAN & VAE training traces (seed 0)
gm = json.load(open(os.path.join(R, "gen_meta.json")))["train_hist"]
c = np.array(gm["cGAN"]); v = np.array(gm["VAE"])
fig, ax = plt.subplots(figsize=(4.6, 2.5))
ax.plot(c[:, 0], c[:, 1], color=INK, lw=1.1, label="discriminator")
ax.plot(c[:, 0], c[:, 2], color=COBALT, lw=1.1, label="generator")
ax.axhline(np.log(4), color=GRAPH, lw=0.6, ls=(0, (1, 2)))
ax.text(3990, 2.12, "dotted: ln 4 ≈ 1.39, D loss when it cannot tell real from fake", ha="right", fontsize=6.3, color=GRAPH)
clean(ax); ax.set_xlabel("training step"); ax.set_ylabel("loss (one batch)"); ax.set_ylim(0, 2.3)
ax.legend(frameon=False, fontsize=7, loc="lower right", ncol=2)
fig.tight_layout(); save(fig, "cgan_losses.png")
fig, ax = plt.subplots(figsize=(4.6, 2.5))
ax.plot(v[:, 0], v[:, 1], color=COBALT, lw=1.1, label="reconstruction")
ax.plot(v[:, 0], v[:, 2], color=INK, lw=1.1, label="KL divergence")
ax.set_yscale("log"); clean(ax); ax.set_xlabel("epoch"); ax.set_ylabel("loss (log scale)")
ax.legend(frameon=False, fontsize=7, loc="upper right")
fig.tight_layout(); save(fig, "vae_losses.png")

# ---------- 4. specimen plate: feature densities, real fraud vs each generator (x5, seed 0)
feat_idx = {"V14": 13, "V12": 11, "V10": 9, "V4": 3}
fig, axes = plt.subplots(4, 4, figsize=(6.6, 4.4), sharex="col")
for i, g in enumerate(gens):
    for j, (fname, k) in enumerate(feat_idx.items()):
        ax = axes[i, j]; r = Xf[:, k]; s = S5[g][:, k]
        lo, hi = np.percentile(np.r_[r, s], [1, 99]); xs = np.linspace(lo, hi, 300)
        ax.fill_between(xs, gaussian_kde(r)(xs), color=RED, alpha=0.18, lw=0)
        ax.plot(xs, gaussian_kde(r)(xs), color=RED, lw=0.9)
        ax.plot(xs, gaussian_kde(s)(xs), color=COBALT, lw=1.0)
        ax.set_yticks([]); clean(ax, grid=False); ax.spines["left"].set_visible(False)
        ax.tick_params(axis="x", labelsize=6)
        if i == 0: ax.set_title(fname, fontsize=8, fontfamily=MONO, loc="left", color=INK)
        if j == 0: ax.set_ylabel(g, fontsize=8, rotation=0, ha="right", va="center", color=COBALT)
fig.subplots_adjust(left=0.1, right=0.99, top=0.94, bottom=0.07, hspace=0.45, wspace=0.12)
save(fig, "feature_plate.png")

# ---------- 5. PCA plate: real train fraud vs synthetic, PCA fitted on real fraud
pca = PCA(2).fit(Xf); P = pca.transform(Xf)
fig, axes = plt.subplots(1, 4, figsize=(6.8, 1.95), sharex=True, sharey=True)
for ax, g in zip(axes, gens):
    Q = pca.transform(S5[g][:417])
    ax.scatter(Q[:, 0], Q[:, 1], s=3, facecolors="none", edgecolors=COBALT, lw=0.4, alpha=0.8)
    ax.scatter(P[:, 0], P[:, 1], s=3, c=RED, lw=0, alpha=0.85)
    ax.set_title(g, fontsize=8, loc="left", color=INK); ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values(): s.set_color(HAIR)
ax.set_xlim(-12, 22); ax.set_ylim(-14, 14)
fig.subplots_adjust(left=0.01, right=0.99, top=0.86, bottom=0.03, wspace=0.06); save(fig, "pca_plate.png")

# ---------- 6. PR curves (seed 0, x5)
cv = np.load(os.path.join(R, "curves_seed0.npz")); y = cv["y"]
fig, ax = plt.subplots(figsize=(4.4, 3.2))
sty = {"Real_only": (GRAPH, (0, (3, 2)), "real only"), "SMOTE_x5": (INK, "-", "SMOTE"), "cGAN_x5": ("#8CA3E8", "-", "cGAN"),
       "VAE_x5": (COBALT, "-", "VAE"), "CTGAN_x5": (AMBER, "-", "CTGAN")}
for k, (col, ls, lab) in sty.items():
    p, r, _ = precision_recall_curve(y, cv[k])
    ax.step(r, p, where="post", color=col, ls=ls, lw=1.0, label=f"{lab:<10}{average_precision_score(y, cv[k]):.3f}")
clean(ax); ax.set_xlim(0.4, 1.0); ax.set_ylim(0, 1.03); ax.set_xlabel("recall"); ax.set_ylabel("precision")
ax.legend(frameon=False, fontsize=7, loc="lower left", prop={"family": MONO, "size": 7})
fig.tight_layout(); save(fig, "pr_plate.png")

# ---------- 7. single-generator rows (cGAN, CTGAN) for their own slides
for g in ["cGAN", "CTGAN"]:
    fig, axes = plt.subplots(1, 4, figsize=(6.6, 1.25))
    for ax, (fname, k) in zip(axes, feat_idx.items()):
        r = Xf[:, k]; s = S5[g][:, k]; lo, hi = np.percentile(np.r_[r, s], [1, 99]); xs = np.linspace(lo, hi, 300)
        ax.fill_between(xs, gaussian_kde(r)(xs), color=RED, alpha=0.18, lw=0); ax.plot(xs, gaussian_kde(r)(xs), color=RED, lw=0.9)
        ax.plot(xs, gaussian_kde(s)(xs), color=COBALT, lw=1.0)
        ax.set_yticks([]); clean(ax, grid=False); ax.spines["left"].set_visible(False); ax.tick_params(axis="x", labelsize=6)
        ax.set_title(fname, fontsize=7.5, loc="left", color=INK)
    fig.subplots_adjust(left=0.01, right=0.99, top=0.82, bottom=0.2, wspace=0.1); save(fig, f"row_{g}.png")
print("plates ->", OUT)
