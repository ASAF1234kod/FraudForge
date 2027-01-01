"""Shared data preparation, samplers and metrics for the final FraudForge experiments.

No torch import here: torch and XGBoost crash in one process on macOS, so the generators
(ff_generators.py) and the detector (ff_evaluate.py, demo) never share a process.
"""
import os
import numpy as np, pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import NearestNeighbors
from scipy.stats import ks_2samp

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "results_final")
FEATS = [f"V{i}" for i in range(1, 29)] + ["LogAmount", "Hour"]
AMOUNTS = ["1", "5", "20", "100", "balanced"]


class Data:
    """split='final': oldest 80 % train, newest 20 % test (same as the progress report).
    split='inner': only the training part; its oldest 80 % to fit, its newest 20 % to validate."""
    def __init__(self, split):
        df = pd.read_csv(os.path.join(ROOT, "data", "creditcard.csv")).sort_values("Time", kind="stable").reset_index(drop=True)
        df["Hour"] = (df["Time"] // 3600) % 24
        df["LogAmount"] = np.log1p(df["Amount"])
        if split == "inner": df = df.iloc[:int(len(df) * 0.8)]
        cut = int(len(df) * 0.8)
        tr, te = df.iloc[:cut], df.iloc[cut:]
        self.scaler = StandardScaler().fit(tr[FEATS])
        self.Xtr = self.scaler.transform(tr[FEATS]).astype(np.float32); self.ytr = tr["Class"].values
        self.Xte = self.scaler.transform(te[FEATS]).astype(np.float32); self.yte = te["Class"].values
        self.raw_train, self.raw_test = tr, te
        self.Xf, self.Xn = self.Xtr[self.ytr == 1], self.Xtr[self.ytr == 0]
        self.n_fraud = len(self.Xf)

    def n_syn(self, amount):
        return len(self.Xn) - self.n_fraud if amount == "balanced" else int(amount) * self.n_fraud


def mlp_forward(layers, x):
    for i, (W, b) in enumerate(layers):
        x = x @ W.T + b
        if i < len(layers) - 1: x = np.where(x > 0, x, 0.2 * x)
    return x

def sample_network(layers, kind, n, seed):
    """Sample fraud from an exported generator/decoder. kind: 'gan' (noise + label 1) or 'vae' (noise only)."""
    zdim = layers[0][0].shape[1] - (kind == "gan")
    z = np.random.default_rng(10_000 + seed).standard_normal((n, zdim), dtype=np.float32)
    if kind == "gan": z = np.hstack([z, np.ones((n, 1), np.float32)])
    return mlp_forward(layers, z).astype(np.float32)

def sample_smote(Xf, n, seed, k=5):
    """SMOTE (Chawla et al. 2002): a random real fraud, one of its k nearest frauds, a random point between them."""
    rng = np.random.default_rng(10_000 + seed)
    nb = NearestNeighbors(n_neighbors=k + 1).fit(Xf).kneighbors(Xf, return_distance=False)[:, 1:]
    i = rng.integers(len(Xf), size=n); j = nb[i, rng.integers(k, size=n)]
    return (Xf[i] + rng.random((n, 1), dtype=np.float32) * (Xf[j] - Xf[i])).astype(np.float32)


def quality(Xs, real, nn_real, radii):
    """Distance to the closest real fraud, near-copies, mean KS, and coverage
    (share of real frauds with a synthetic sample inside their 5-nearest-neighbour ball)."""
    d = nn_real.kneighbors(Xs, n_neighbors=1)[0].ravel()
    same = Xs[:len(real)]
    nearest_syn = NearestNeighbors(n_neighbors=1).fit(same).kneighbors(real)[0].ravel()
    return dict(distance=float(np.median(d)), copies=float((d < 1e-3).mean()),
                ks=float(np.mean([ks_2samp(Xs[:, j], real[:, j]).statistic for j in range(real.shape[1])])),
                coverage=float((nearest_syn <= radii).mean()))

def quality_reference(real):
    nn = NearestNeighbors(n_neighbors=6).fit(real)
    return nn, nn.kneighbors(real)[0][:, 5]
