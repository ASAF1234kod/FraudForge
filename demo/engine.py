"""FraudForge engine: data, generators and detector behind the demo. Needs no PyTorch.

The trained networks were exported as plain weight matrices, so sampling is a few numpy products. That keeps
PyTorch out of the process that runs XGBoost (the two crash together on macOS) and keeps the install small.
"""
import json, os
import numpy as np, pandas as pd
from sklearn.metrics import average_precision_score, precision_recall_curve
from sklearn.neighbors import NearestNeighbors
from scipy.stats import ks_2samp
from xgboost import XGBClassifier

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
FEATS = [f"V{i}" for i in range(1, 29)] + ["LogAmount", "Hour"]
SEED = 0
REAL = "Real only"


class Engine:
    def __init__(self):
        z = np.load(os.path.join(A, "data.npz"))
        self.Xtr, self.ytr, self.Xte, self.yte = z["Xtr"], z["ytr"], z["Xte"], z["yte"]
        self.mean, self.scale = z["mean"], z["scale"]
        self.Xf, self.Xn = self.Xtr[self.ytr == 1], self.Xtr[self.ytr == 0]
        self.manifest = json.load(open(os.path.join(A, "manifest.json")))
        self.gens = {g["key"]: g for g in self.manifest["generators"]}
        self.nn = NearestNeighbors(n_neighbors=6).fit(self.Xf)
        self.radii = self.nn.kneighbors(self.Xf)[0][:, 5]
        self.runs, self.boot, self.quality_runs = (pd.read_csv(os.path.join(A, f), dtype={"amount": str})
                                                   for f in ("runs_final.csv", "bootstrap.csv", "quality_final.csv"))

    # ---------------------------------------------------------------- amounts
    def n_syn(self, amount):
        return len(self.Xn) - len(self.Xf) if amount == "balanced" else int(amount) * len(self.Xf)

    # ---------------------------------------------------------------- generators
    def samples(self, key, n, seed=SEED):
        """The first n synthetic frauds of a generator. Seed 0 gives the same rows as in the experiment table."""
        g = self.gens[key]
        rows = g["file"] if g["kind"] == "pool" else g.get("pool")
        if rows and (seed == SEED or g["kind"] == "pool"):            # stored rows, identical on every computer
            pool = np.load(os.path.join(A, rows), mmap_mode="r")
            return np.array(pool[:n] if seed == SEED else pool[np.random.default_rng(seed).integers(len(pool), size=n)])
        rng = np.random.default_rng(10_000 + seed)
        if g["kind"] == "copies": return self.Xf[rng.integers(len(self.Xf), size=n)]
        if g["kind"] == "smote":
            nb = self.nn.kneighbors(self.Xf, return_distance=False)[:, 1:6]
            N = self.n_syn("balanced") if seed == SEED else n      # the experiments drew the largest amount and cut it
            i = rng.integers(len(self.Xf), size=N); j = nb[i, rng.integers(5, size=N)]
            return (self.Xf[i] + rng.random((N, 1), dtype=np.float32) * (self.Xf[j] - self.Xf[i]))[:n].astype(np.float32)
        w = np.load(os.path.join(A, g["file"])); layers = [(w[f"W{k}"], w[f"b{k}"]) for k in range(3)]
        gan = g["kind"] == "gan"
        x = rng.standard_normal((n, layers[0][0].shape[1] - gan), dtype=np.float32)
        if gan: x = np.hstack([x, np.ones((n, 1), np.float32)])          # label 1 = "make a fraud"
        for k, (W, b) in enumerate(layers):
            x = x @ W.T + b
            if k < 2: x = np.where(x > 0, x, 0.2 * x)
        return x.astype(np.float32)

    # ---------------------------------------------------------------- detector
    def train_and_score(self, key, amount):
        """Train XGBoost on all real training rows + synthetic fraud; fraud probability of every real test row."""
        if key == REAL: X, y = self.Xtr, self.ytr
        else:
            s = self.samples(key, self.n_syn(amount)); X, y = np.vstack([self.Xtr, s]), np.r_[self.ytr, np.ones(len(s), int)]
        m = XGBClassifier(n_estimators=300, max_depth=6, learning_rate=0.1, subsample=0.8, colsample_bytree=0.8,
                          tree_method="hist", n_jobs=-1, random_state=SEED, eval_metric="aucpr")
        return m.fit(X, y).predict_proba(self.Xte)[:, 1]

    def at_threshold(self, p, t):
        hit = p >= t; tp = int((hit & (self.yte == 1)).sum()); fp = int(hit.sum()) - tp
        return dict(caught=tp, missed=int(self.yte.sum()) - tp, false_alarms=fp, recall=tp / self.yte.sum(), precision=tp / (tp + fp) if tp + fp else None)

    def auprc(self, p): return float(average_precision_score(self.yte, p))

    def pr_curve(self, p):
        pr, rc, _ = precision_recall_curve(self.yte, p)
        keep = np.r_[True, np.diff(rc) != 0] | np.r_[np.diff(rc) != 0, True]      # only the corners of the curve
        return pd.DataFrame(dict(recall=rc[keep], precision=pr[keep]))[::-1].reset_index(drop=True)

    # ---------------------------------------------------------------- is it realistic?
    def quality(self, s):
        s = s[:5 * len(self.Xf)]; d = self.nn.kneighbors(s, n_neighbors=1)[0].ravel()
        near = NearestNeighbors(n_neighbors=1).fit(s[:len(self.Xf)]).kneighbors(self.Xf)[0].ravel()
        return dict(distance=float(np.median(d)), copies=float((d < 1e-3).mean()), coverage=float((near <= self.radii).mean()),
                    ks=float(np.mean([ks_2samp(s[:, j], self.Xf[:, j]).statistic for j in range(s.shape[1])])))

    def unscale(self, x): return x * self.scale + self.mean
