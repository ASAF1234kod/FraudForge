"""Train XGBoost on real + synthetic fraud and score it; run the quality checks (no torch here).

usage: python code/ff_evaluate.py {inner|final} "name,name,..." "seed,..." "amount,..."
Writes runs_<split>.csv, quality_<split>.csv and the predicted probabilities of every run.
"""
import os, sys, json, time
from concurrent.futures import ProcessPoolExecutor
import multiprocessing as mp
import numpy as np, pandas as pd
from sklearn.metrics import average_precision_score, precision_recall_curve
from sklearn.neighbors import NearestNeighbors
from xgboost import XGBClassifier
from ff_common import Data, OUT, sample_network, sample_smote, quality, quality_reference

def detector(seed, threads=2):
    return XGBClassifier(n_estimators=300, max_depth=6, learning_rate=0.1, subsample=0.8, colsample_bytree=0.8,
                         tree_method="hist", n_jobs=threads, random_state=seed, eval_metric="aucpr")

def load_network(f):
    z = np.load(f); return str(z["kind"]), [(z[f"W{i}"], z[f"b{i}"]) for i in range(3)]

def samples(D, split, name, seed, n):
    if name == "Copies": return D.Xf[np.random.default_rng(10_000 + seed).integers(len(D.Xf), size=n)]   # control: no new information
    if name == "SMOTE": return sample_smote(D.Xf, n, seed)
    f = os.path.join(OUT, "models", split, f"{name}_{seed}.npz")
    with np.load(f) as z:
        if str(z["kind"]) == "samples": return z["samples"][:n]
    kind, layers = load_network(f)
    return sample_network(layers, kind, n, seed)

def scores(y, p):
    pr, rc, _ = precision_recall_curve(y, p); hit = p >= 0.5; tp = int((hit & (y == 1)).sum())
    return dict(auprc=average_precision_score(y, p), recall=tp / y.sum(), precision=tp / max(hit.sum(), 1),
                caught=tp, false_alarms=int(hit.sum()) - tp, caught_at_p80=int(round(rc[pr >= 0.8].max() * y.sum())))

DATA = {}
def job(a):
    split, name, seed, amounts = a
    D = DATA.setdefault(split, Data(split)); runs, qual, probs = [], None, {}
    if name == "Real only": amounts, full = ["0"], None
    else:
        full = samples(D, split, name, seed, max(D.n_syn(x) for x in amounts))
        nn, radii = quality_reference(D.Xf)
        qual = dict(method=name, seed=seed, **quality(full[:5 * D.n_fraud], D.Xf, nn, radii))
        if split == "inner":                      # also against the held-out validation frauds
            vf = D.Xte[D.yte == 1]; n2, r2 = quality_reference(vf)
            q = quality(full[:5 * D.n_fraud], vf, n2, r2); qual.update(ks_val=q["ks"])
    for am in amounts:
        n = 0 if name == "Real only" else D.n_syn(am)
        X = D.Xtr if n == 0 else np.vstack([D.Xtr, full[:n]])
        y = D.ytr if n == 0 else np.r_[D.ytr, np.ones(n, int)]
        p = detector(seed).fit(X, y).predict_proba(D.Xte)[:, 1]
        runs.append(dict(method=name, amount=am, n_syn=n, seed=seed, **scores(D.yte, p))); probs[f"{name}|{am}|{seed}"] = p.astype(np.float32)
    return runs, qual, probs

if __name__ == "__main__":
    split, names, seeds, amounts = sys.argv[1], sys.argv[2].split(","), [int(s) for s in sys.argv[3].split(",")], sys.argv[4].split(",")
    t = time.time(); runs, qual, probs = [], [], {}
    with ProcessPoolExecutor(5, mp_context=mp.get_context("spawn")) as ex:
        for r, q, p in ex.map(job, [(split, n, s, amounts) for s in seeds for n in names]):
            runs += r; probs.update(p); qual += [q] if q else []
            print(f"[{time.time()-t:5.0f}s] {r[0]['method']} seed{r[0]['seed']} " + " ".join(f"x{x['amount']}:{x['auprc']:.3f}" for x in r), flush=True)
    # keep earlier runs of methods that were not rerun
    rf, qf, pf = (os.path.join(OUT, x) for x in (f"runs_{split}.csv", f"quality_{split}.csv", f"probs_{split}.npz"))
    def merge(new, f): 
        old = pd.read_csv(f, dtype={"amount": str}) if os.path.exists(f) else new.iloc[:0]
        return pd.concat([old[~old.method.isin(names)], new])
    merge(pd.DataFrame(runs), rf).to_csv(rf, index=False); merge(pd.DataFrame(qual), qf).to_csv(qf, index=False)
    if os.path.exists(pf):
        with np.load(pf) as z: probs = {**{k: z[k] for k in z if k.split("|")[0] not in names}, **probs}
    np.savez_compressed(pf, **probs)
    print("ALL DONE", flush=True)
