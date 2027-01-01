"""Figures of the final report and deck, from results_final/."""
import os, json, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from scipy.stats import gaussian_kde
from sklearn.decomposition import PCA
from ff_common import Data, OUT, AMOUNTS
from ff_evaluate import samples
F = os.path.join(OUT, "fig"); os.makedirs(F, exist_ok=True)
INK, GR, HAIR, RED, BLUE, AMB = "#0E1116", "#6B7280", "#E3E5E8", "#C8102E", "#1F4FD1", "#C98A1B"
plt.rcParams.update({"font.family": ["Arial", "DejaVu Sans"], "font.size": 9, "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": "#A9AEB6", "xtick.color": GR, "ytick.color": GR, "axes.labelcolor": INK, "axes.linewidth": .7})
LAB = {"Copies": "Plain copies", "SMOTE": "SMOTE", "VAE": "VAE", "cGAN": "cGAN (first)", "cGAN-MBD": "cGAN + minibatch", "WGAN-GP-long": "WGAN-GP", "CTGAN": "CTGAN (first)", "CTGAN-3000": "CTGAN 3,000 ep.", "CTGAN-2c-long": "CTGAN two-class"}
AL = ["×1", "×5", "×20", "×100", "bal."]
def save(f, n): f.savefig(os.path.join(F, n), dpi=220); plt.close(f)

B = pd.read_csv(os.path.join(OUT, "bootstrap.csv"), dtype={"amount": str}).set_index(["method", "amount"])
fig, ax = plt.subplots(3, 3, figsize=(7.0, 4.9), sharey=True, sharex=True)
for a, (m, l) in zip(ax.flat, LAB.items()):
    d = B.loc[m].reindex(AMOUNTS); x = np.arange(5)
    a.axhline(0, color=GR, lw=.9, ls=(0, (4, 3))); a.vlines(x, d.d_real_lo, d.d_real_hi, color=BLUE, alpha=.4, lw=2); a.plot(x, d.d_real, "o", color=BLUE, ms=5)
    a.set_title(l, fontsize=9, loc="left"); a.set_xticks(x, AL); a.set_xlim(-.5, 4.5); a.grid(axis="y", color=HAIR, lw=.6); a.set_axisbelow(True); a.tick_params(length=0)
fig.supylabel("AUPRC gain over real data only", fontsize=9); fig.tight_layout(); save(fig, "gains.png")

D = Data("final"); GL = {k: v for k, v in LAB.items() if k != "Copies"}; S = {m: samples(D, "final", m, 0, 5 * D.n_fraud) for m in GL}
feats = {"V14": 13, "V12": 11, "V10": 9, "V4": 3}
fig, ax = plt.subplots(8, 4, figsize=(7.2, 7.4), sharex="col")
for i, m in enumerate(GL):
    for j, (f, k) in enumerate(feats.items()):
        a = ax[i, j]; r, s = D.Xf[:, k], S[m][:, k]; x = np.linspace(*np.percentile(D.Xf[:, k], [.5, 99.5]) + [-2, 2], 250); kr = gaussian_kde(r)(x)
        a.fill_between(x, kr, color=RED, alpha=.2, lw=0); a.plot(x, kr, color=RED, lw=.9); a.plot(x, gaussian_kde(s)(x), color=BLUE, lw=1.3); a.set_yticks([]); a.spines["left"].set_visible(False); a.tick_params(labelsize=7, length=2)
        if i == 0: a.set_title(f, fontsize=9, loc="left")
        if j == 0: a.set_ylabel(LAB[m], rotation=0, ha="right", va="center", fontsize=8.5)
fig.tight_layout(h_pad=.4); save(fig, "densities.png")

p = PCA(2).fit(D.Xf); P = p.transform(D.Xf); lim = np.percentile(P, [1, 99], axis=0) + [[-5, -5], [5, 5]]
fig, ax = plt.subplots(2, 4, figsize=(7.2, 3.7), sharex=True, sharey=True)
for a, m in zip(ax.flat, GL):
    Z = p.transform(S[m][:D.n_fraud]); a.scatter(*Z.T, s=7, facecolors="none", edgecolors=BLUE, lw=.5, alpha=.8); a.scatter(*P.T, s=4, c=RED, lw=0, alpha=.7)
    a.set_title(LAB[m], fontsize=9, loc="left"); a.set_xticks([]); a.set_yticks([]); a.set_xlim(*lim[:, 0]); a.set_ylim(*lim[:, 1]); [s.set_visible(True) or s.set_color(HAIR) for s in a.spines.values()]
fig.tight_layout(); save(fig, "pca.png")

K = [("Copies", "Plain copies", RED), ("VAE", "VAE", BLUE), ("WGAN-GP-long", "WGAN-GP", "#1E9E8A"), ("SMOTE", "SMOTE", INK), ("CTGAN-3000", "CTGAN 3,000 ep.", AMB)]
for name, size, fs in (("key.png", (5.6, 3.3), 9), ("key_deck.png", (6.2, 3.5), 10)):
    fig, a = plt.subplots(figsize=size); r0 = B.loc[("Real only", "0")].auprc; a.axhline(r0, color=GR, ls=(0, (4, 3)), lw=1.1); a.text(4.12, r0 + .0012, "Real data only", va="bottom", fontsize=fs, color=INK)
    ys = {m: B.loc[m].reindex(AMOUNTS).auprc.values for m, _, _ in K}; lab = {m: y[-1] for m, y in ys.items()}; prev = 9
    for m in sorted(lab, key=lab.get, reverse=True): lab[m] = prev = min(lab[m], prev - .0042)
    for m, l, c in K: a.plot(range(5), ys[m], "-o", color=c, lw=1.8, ms=4.5); a.text(4.12, lab[m], l, va="center", fontsize=fs, color=INK); a.plot([4.03, 4.1], [ys[m][-1], lab[m]], color=c, lw=.8)
    a.set_xticks(range(5), ["×1", "×5", "×20", "×100", "Balanced"]); a.set_xlim(-.2, 5.35); a.set_ylabel("AUPRC, mean of 10 seeds"); a.set_xlabel("Added fraud rows, per real training fraud"); a.grid(axis="y", color=HAIR, lw=.6); a.set_axisbelow(True); a.tick_params(length=0)
    fig.tight_layout(); save(fig, name)

fig, ax = plt.subplots(3, 3, figsize=(5.2, 3.4), sharex="col")
for i, m in enumerate(["cGAN", "cGAN-MBD", "WGAN-GP-long"]):
    for j, (f, k) in enumerate([("V14", 13), ("V12", 11), ("V10", 9)]):
        a = ax[i, j]; r = D.Xf[:, k]; x = np.linspace(*np.percentile(r, [.5, 99.5]) + [-2, 2], 250); kr = gaussian_kde(r)(x)
        a.fill_between(x, kr, color=RED, alpha=.2, lw=0); a.plot(x, kr, color=RED, lw=.9); a.plot(x, gaussian_kde(S[m][:, k])(x), color=BLUE, lw=1.5); a.set_yticks([]); a.spines["left"].set_visible(False); a.tick_params(labelsize=8, length=2)
        if i == 0: a.set_title(f, fontsize=10, loc="left")
        if j == 0: a.set_ylabel(["First cGAN", "+ minibatch", "WGAN-GP"][i], rotation=0, ha="right", va="center", fontsize=10)
fig.tight_layout(h_pad=.5); save(fig, "collapse.png")
fig, ax = plt.subplots(1, 4, figsize=(8.8, 2.7), sharey=True)
for a, m in zip(ax, ["VAE", "WGAN-GP-long", "SMOTE", "CTGAN-3000"]):
    d = B.loc[m].reindex(AMOUNTS); x = np.arange(5); a.axhline(0, color=GR, lw=1, ls=(0, (4, 3))); a.vlines(x, d.d_copies_lo, d.d_copies_hi, color=BLUE, alpha=.4, lw=2.5); a.plot(x, d.d_copies, "o", color=BLUE, ms=6)
    a.set_title(LAB[m], fontsize=11, loc="left"); a.set_xticks(x, AL); a.set_xlim(-.5, 4.5); a.grid(axis="y", color=HAIR, lw=.6); a.set_axisbelow(True); a.tick_params(length=0, labelsize=9)
ax[0].set_ylabel("AUPRC vs plain copies", fontsize=10); fig.tight_layout(); save(fig, "vs_copies.png")
print("figures ok")
