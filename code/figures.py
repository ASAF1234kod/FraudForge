"""Figures for the progress report (PNG, 200 dpi) from results/."""
import os, json, numpy as np, pandas as pd
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import precision_recall_curve, average_precision_score

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(ROOT, "results"); F = os.path.join(R, "fig"); os.makedirs(F, exist_ok=True)
COL = {"Real only": "#8A8F98", "SMOTE": "#0E1116", "cGAN": "#8CA3E8", "VAE": "#1F4FD1", "CTGAN": "#C98A1B"}
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "axes.spines.top": False,
                     "axes.spines.right": False, "axes.grid": True, "grid.color": "#E5E7EB", "grid.linewidth": .8})

summ = pd.read_csv(os.path.join(R, "summary.csv"))
meta = json.load(open(os.path.join(R, "meta.json")))
base = summ[summ.method == "Real only"].iloc[0]

# 1) AUPRC vs amount of synthetic fraud
fig, ax = plt.subplots(figsize=(6.4, 3.6))
ax.axhline(base.auprc_mean, color=COL["Real only"], ls="--", lw=1.2, label=f"Real only ({base.auprc_mean:.3f})")
for m in ["SMOTE", "cGAN", "VAE", "CTGAN"]:
    d = summ[summ.method == m].sort_values("mult")
    ax.errorbar(d["mult"].astype(str).radd("×"), d.auprc_mean, yerr=d.auprc_std, marker="o", capsize=3, lw=1.8,
                color=COL[m], label=m)
ax.set_xlabel("synthetic fraud added (× number of real training frauds = 417)")
ax.set_ylabel("AUPRC on real test set")
ax.legend(frameon=False, fontsize=8, ncol=3, loc="lower left")
fig.tight_layout(); fig.savefig(os.path.join(F, "auprc_vs_amount.png"), dpi=200); plt.close(fig)

# 2) precision-recall curves, seed 0, x5
c = np.load(os.path.join(R, "curves_seed0.npz")); y = c["y"]
fig, ax = plt.subplots(figsize=(5.2, 3.8))
for k, lab in [("Real_only", "Real only"), ("SMOTE_x5", "SMOTE"), ("cGAN_x5", "cGAN"), ("VAE_x5", "VAE"), ("CTGAN_x5", "CTGAN")]:
    p, r, _ = precision_recall_curve(y, c[k])
    ax.plot(r, p, color=COL[lab], lw=1.8, ls="--" if lab == "Real only" else "-",
            label=f"{lab} (AP {average_precision_score(y, c[k]):.3f})")
ax.set_xlabel("recall"); ax.set_ylabel("precision"); ax.set_xlim(0, 1); ax.set_ylim(0, 1.02)
ax.legend(frameon=False, fontsize=8, loc="lower left")
fig.tight_layout(); fig.savefig(os.path.join(F, "pr_curves_x5.png"), dpi=200); plt.close(fig)
print("figures written to", F)
