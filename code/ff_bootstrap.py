"""Paired bootstrap for the final results: every resample draws the same test rows (and the same seeds) for all
methods, so the interval is for the *difference* between two methods on the same test set.

usage: python code/ff_bootstrap.py [n_resamples]
"""
import os, sys, json
from concurrent.futures import ProcessPoolExecutor
import multiprocessing as mp
import numpy as np, pandas as pd
from sklearn.metrics import average_precision_score
from ff_common import Data, OUT

def ap_weighted(order_y, w):
    """Average precision of a ranking when test row i is drawn w[i] times."""
    wp = w * order_y; tp = np.cumsum(wp); return float((wp * tp / np.maximum(np.cumsum(w), 1)).sum() / max(tp[-1], 1))

def chunk(a):
    seed, b = a
    y = np.load(os.path.join(OUT, "test_labels.npy")); z = np.load(os.path.join(OUT, "probs_final.npz"))
    keys = list(z.keys()); order = {k: np.argsort(-z[k], kind="stable") for k in keys}; oy = {k: y[o] for k, o in order.items()}
    seeds = sorted({int(k.split("|")[2]) for k in keys}); combos = sorted({k.rsplit("|", 1)[0] for k in keys})
    rng = np.random.default_rng(seed); out = np.zeros((b, len(combos)))
    for t in range(b):
        w = np.bincount(rng.integers(len(y), size=len(y)), minlength=len(y)); ss = rng.choice(seeds, len(seeds))
        for j, c in enumerate(combos):
            ap = {s: ap_weighted(oy[f"{c}|{s}"], w[order[f"{c}|{s}"]]) for s in set(ss)}
            out[t, j] = np.mean([ap[s] for s in ss])
    return combos, out

if __name__ == "__main__":
    B = int(sys.argv[1]) if len(sys.argv) > 1 else 2000
    y = Data("final").yte; np.save(os.path.join(OUT, "test_labels.npy"), y)
    z = np.load(os.path.join(OUT, "probs_final.npz")); k = next(iter(z.keys())); o = np.argsort(-z[k], kind="stable")
    assert abs(ap_weighted(y[o], np.ones(len(y), int)) - average_precision_score(y, z[k])) < 2e-3
    with ProcessPoolExecutor(10, mp_context=mp.get_context("spawn")) as ex: res = list(ex.map(chunk, [(s, B // 10) for s in range(10)]))
    combos = res[0][0]; A = np.vstack([r[1] for r in res]); col = {c: A[:, j] for j, c in enumerate(combos)}
    runs = pd.read_csv(os.path.join(OUT, "runs_final.csv"), dtype={"amount": str}); mean = runs.groupby(["method", "amount"]).auprc.mean()
    lo_hi = lambda v: [float(x) for x in np.percentile(v, [2.5, 97.5])]; rows = []
    for c in combos:
        m, a = c.split("|"); r = dict(method=m, amount=a, auprc=mean[m, a]); r["lo"], r["hi"] = lo_hi(col[c])
        for ref, rk in (("real", "Real only|0"), ("smote", f"SMOTE|{a}"), ("copies", f"Copies|{a}")):
            if rk in col and rk != c:
                rm, ra = rk.split("|"); r[f"d_{ref}"] = mean[m, a] - mean[rm, ra]; r[f"d_{ref}_lo"], r[f"d_{ref}_hi"] = lo_hi(col[c] - col[rk])
        rows.append(r)
    pd.DataFrame(rows).to_csv(os.path.join(OUT, "bootstrap.csv"), index=False); np.savez_compressed(os.path.join(OUT, "bootstrap_draws.npz"), **col)
    print(pd.DataFrame(rows).round(3).to_string())
