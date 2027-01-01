"""FraudForge progress experiments.

Time-based split -> scaling (train only) -> synthetic fraud from SMOTE / cGAN / VAE / CTGAN
-> XGBoost on real + synthetic -> AUPRC / recall on the real test set, several seeds.
Run:  python code/fraudforge.py gen  &&  python code/fraudforge.py eval   (writes to results/)
"""
import json, time, os, warnings
import sys
MODE = sys.argv[1] if len(sys.argv) > 1 else "all"   # "gen" = generators (torch), "eval" = XGBoost
# torch and xgboost load different OpenMP runtimes on macOS and deadlock/segfault in one process,
# so generators and the detector run in separate processes and share synthetic data via results/synthetic.npz
import numpy as np, pandas as pd
if MODE == "eval":
    from xgboost import XGBClassifier
else:
    import torch, torch.nn as nn
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import average_precision_score, recall_score, precision_score, precision_recall_curve
from sklearn.neighbors import NearestNeighbors
from imblearn.over_sampling import SMOTE
from scipy.stats import ks_2samp

warnings.filterwarnings("ignore")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "results"); os.makedirs(OUT, exist_ok=True)
SEEDS = [0, 1, 2]
MULTS = [1, 5, 20]          # synthetic fraud added = mult x number of real training frauds
TEST_FRAC = 0.2

# ---------------------------------------------------------------- data
df = pd.read_csv(os.path.join(ROOT, "data", "creditcard.csv")).sort_values("Time", kind="stable").reset_index(drop=True)
df["Hour"] = (df["Time"] // 3600) % 24
df["LogAmount"] = np.log1p(df["Amount"])
FEATS = [f"V{i}" for i in range(1, 29)] + ["LogAmount", "Hour"]
cut = int(len(df) * (1 - TEST_FRAC))
tr, te = df.iloc[:cut], df.iloc[cut:]
scaler = StandardScaler().fit(tr[FEATS])
Xtr, ytr = scaler.transform(tr[FEATS]).astype(np.float32), tr["Class"].values
Xte, yte = scaler.transform(te[FEATS]).astype(np.float32), te["Class"].values
Xf = Xtr[ytr == 1]
N_FRAUD = len(Xf)
info = dict(n_total=len(df), n_fraud=int(df.Class.sum()), n_train=len(tr), n_test=len(te),
            fraud_train=int(ytr.sum()), fraud_test=int(yte.sum()),
            split_time_s=float(te["Time"].iloc[0]),
            fraud_rate_train=float(ytr.mean()), fraud_rate_test=float(yte.mean()))
print(info)

# ---------------------------------------------------------------- detector
def xgb(seed):
    return XGBClassifier(n_estimators=300, max_depth=6, learning_rate=0.1, subsample=0.8,
                         colsample_bytree=0.8, tree_method="hist", n_jobs=-1, random_state=seed,
                         eval_metric="aucpr")

def evaluate(Xs, seed):
    """Xs: synthetic fraud rows (scaled space) or None."""
    X, y = (Xtr, ytr) if Xs is None else (np.vstack([Xtr, Xs]), np.concatenate([ytr, np.ones(len(Xs), int)]))
    m = xgb(seed).fit(X, y)
    p = m.predict_proba(Xte)[:, 1]
    pred = (p >= 0.5).astype(int)
    return dict(auprc=average_precision_score(yte, p), recall=recall_score(yte, pred),
                precision=precision_score(yte, pred, zero_division=0)), p

# ---------------------------------------------------------------- generators
def gen_smote(n, seed):
    k = Xtr[ytr == 0]
    target = N_FRAUD + n
    # SMOTE on a fraud-vs-normal-subsample set; only the new fraud rows are kept
    rng = np.random.default_rng(seed)
    Xs = np.vstack([Xf, k[rng.choice(len(k), max(target, 5000), replace=False)]])
    ys = np.r_[np.ones(N_FRAUD), np.zeros(len(Xs) - N_FRAUD)]
    Xr, yr = SMOTE(sampling_strategy={1: target}, k_neighbors=5, random_state=seed).fit_resample(Xs, ys)
    return Xr[len(Xs):].astype(np.float32)

if MODE != "eval":
  class MLP(nn.Sequential):
    def __init__(self, i, o, h=128):
        super().__init__(nn.Linear(i, h), nn.LeakyReLU(0.2), nn.Linear(h, h), nn.LeakyReLU(0.2), nn.Linear(h, o))

def train_cgan(seed, steps=4000, zdim=32, n_normal=20000):
    """Conditional GAN (Mirza & Osindero). Label is fed to G and D; trained on all train fraud
    plus a random subsample of normals, frauds oversampled to half of each batch."""
    torch.manual_seed(seed); rng = np.random.default_rng(seed)
    normals = Xtr[ytr == 0][rng.choice((ytr == 0).sum(), n_normal, replace=False)]
    d = Xtr.shape[1]
    G, D = MLP(zdim + 1, d, 256), MLP(d + 1, 1, 256)
    oG = torch.optim.Adam(G.parameters(), 2e-4, betas=(0.5, 0.9))
    oD = torch.optim.Adam(D.parameters(), 2e-4, betas=(0.5, 0.9))
    bce = nn.BCEWithLogitsLoss(); B = 128
    Fr, Nr = torch.tensor(Xf), torch.tensor(normals)
    hist = []
    for s in range(steps):
        xr = torch.cat([Fr[torch.randint(len(Fr), (B // 2,))], Nr[torch.randint(len(Nr), (B // 2,))]])
        yr = torch.cat([torch.ones(B // 2, 1), torch.zeros(B // 2, 1)])
        z = torch.randn(B, zdim); xf = G(torch.cat([z, yr], 1))
        lD = bce(D(torch.cat([xr, yr], 1)), torch.full((B, 1), 0.9)) + bce(D(torch.cat([xf.detach(), yr], 1)), torch.zeros(B, 1))
        oD.zero_grad(); lD.backward(); oD.step()
        lG = bce(D(torch.cat([xf, yr], 1)), torch.ones(B, 1))
        oG.zero_grad(); lG.backward(); oG.step()
        if s % 100 == 0: hist.append((s, lD.item(), lG.item()))
    G.eval()
    def sample(n):
        with torch.no_grad():
            return G(torch.cat([torch.randn(n, zdim), torch.ones(n, 1)], 1)).numpy().astype(np.float32)
    return sample, hist

def train_vae(seed, epochs=1500, zdim=8):
    """VAE trained on the training frauds only; new fraud = decoder(z), z ~ N(0, I)."""
    torch.manual_seed(seed)
    d = Xtr.shape[1]
    enc, dec = MLP(d, 2 * zdim, 128), MLP(zdim, d, 128)
    opt = torch.optim.Adam(list(enc.parameters()) + list(dec.parameters()), 1e-3)
    X = torch.tensor(Xf); hist = []
    for e in range(epochs):
        perm = torch.randperm(len(X))
        for i in range(0, len(X), 64):
            xb = X[perm[i:i + 64]]
            mu, lv = enc(xb).chunk(2, 1)
            z = mu + torch.randn_like(mu) * (0.5 * lv).exp()
            rec = ((dec(z) - xb) ** 2).sum(1).mean()
            kl = (-0.5 * (1 + lv - mu ** 2 - lv.exp()).sum(1)).mean()
            loss = rec + kl
            opt.zero_grad(); loss.backward(); opt.step()
        if e % 50 == 0: hist.append((e, rec.item(), kl.item()))
    def sample(n):
        with torch.no_grad():
            return dec(torch.randn(n, zdim)).numpy().astype(np.float32)
    return sample, hist

def train_ctgan(seed, epochs=300):
    """CTGAN (Xu et al. 2019, `ctgan` package) on the training frauds, original (unscaled) columns."""
    from ctgan import CTGAN
    torch.manual_seed(seed); np.random.seed(seed)
    raw = tr.loc[tr.Class == 1, FEATS].reset_index(drop=True)
    m = CTGAN(epochs=epochs, batch_size=100, pac=10, verbose=False, enable_gpu=False)
    m.set_random_state(seed)
    m.fit(raw)
    def sample(n):
        s = m.sample(n)[FEATS]
        return scaler.transform(s).astype(np.float32)
    return sample, None

# ---------------------------------------------------------------- quality checks (first version)
nn_train = NearestNeighbors(n_neighbors=1).fit(Xf)
real_test_fraud = Xte[yte == 1]
dcr_ref = float(np.median(nn_train.kneighbors(real_test_fraud)[0]))   # how far *new real* fraud is from train fraud
def quality(Xs):
    dcr = nn_train.kneighbors(Xs)[0].ravel()
    ks = np.mean([ks_2samp(Xs[:, j], Xf[:, j]).statistic for j in range(Xf.shape[1])])
    return dict(dcr_median=float(np.median(dcr)), dcr_copies=float((dcr < 1e-3).mean()), ks_mean=float(ks))

# ---------------------------------------------------------------- run
SYN = os.path.join(OUT, "synthetic.npz")
t0 = time.time()
if MODE == "gen":
    torch.set_num_threads(4)
    store, train_hist = {}, {}
    nmax = max(MULTS) * N_FRAUD
    for seed in SEEDS:
        store[f"SMOTE_{seed}"] = gen_smote(nmax, seed)
        sm, h = train_cgan(seed); store[f"cGAN_{seed}"] = sm(nmax); train_hist.setdefault("cGAN", h)
        print(f"[{time.time()-t0:6.0f}s] seed{seed} cGAN done", flush=True)
        sm, h = train_vae(seed); store[f"VAE_{seed}"] = sm(nmax); train_hist.setdefault("VAE", h)
        print(f"[{time.time()-t0:6.0f}s] seed{seed} VAE done", flush=True)
        sm, _ = train_ctgan(seed); store[f"CTGAN_{seed}"] = sm(nmax)
        print(f"[{time.time()-t0:6.0f}s] seed{seed} CTGAN done", flush=True)
    np.savez(SYN, **store)
    json.dump(dict(train_hist=train_hist, gen_runtime_s=time.time() - t0), open(os.path.join(OUT, "gen_meta.json"), "w"), indent=1)
    sys.exit(0)

store = np.load(SYN)
rows, curves, qual = [], {}, {}
for seed in SEEDS:
    r, p = evaluate(None, seed)
    rows.append(dict(method="Real only", mult=0, n_syn=0, seed=seed, **r))
    if seed == 0: curves["Real only"] = p
    for name in ["SMOTE", "cGAN", "VAE", "CTGAN"]:
        full = store[f"{name}_{seed}"]
        for mult in MULTS:
            n = mult * N_FRAUD
            Xs = full[:n]
            r, p = evaluate(Xs, seed)
            rows.append(dict(method=name, mult=mult, n_syn=n, seed=seed, **r))
            if seed == 0:
                curves[f"{name} x{mult}"] = p
                if mult == 5: qual[name] = quality(Xs)
            print(f"[{time.time()-t0:6.0f}s] {name} x{mult} seed{seed} auprc={r['auprc']:.4f} rec={r['recall']:.3f}", flush=True)

res = pd.DataFrame(rows); res.to_csv(os.path.join(OUT, "runs.csv"), index=False)
summ = res.groupby(["method", "mult"]).agg(auprc_mean=("auprc", "mean"), auprc_std=("auprc", "std"),
                                           recall_mean=("recall", "mean"), recall_std=("recall", "std"),
                                           precision_mean=("precision", "mean")).reset_index()
summ.to_csv(os.path.join(OUT, "summary.csv"), index=False)
print(summ.to_string())
np.savez(os.path.join(OUT, "curves_seed0.npz"), y=yte, **{k.replace(" ", "_"): v for k, v in curves.items()})
json.dump(dict(info=info, quality=qual, dcr_reference_real_test_fraud=dcr_ref, seeds=SEEDS, mults=MULTS,
               eval_runtime_s=time.time() - t0), open(os.path.join(OUT, "meta.json"), "w"), indent=1)
print("done in", time.time() - t0)
