"""Model and amount selection on the inner validation split only (the test set is not read here).

Rule, fixed before looking at the numbers:
  variant: lowest mean KS gap to the held-out validation frauds; within 0.02 of the best, highest mean AUPRC over x1, x5, x20.
  amount:  highest mean validation AUPRC per method.   headline: highest validation AUPRC over all methods.
"""
import os, json, pandas as pd
from ff_common import OUT
R = pd.read_csv(os.path.join(OUT, "runs_inner.csv"), dtype={"amount": str}); Q = pd.read_csv(os.path.join(OUT, "quality_inner.csv")).groupby("method").mean(numeric_only=True)
Q["auprc_small"] = R[R.amount.isin(["1", "5", "20"])].groupby("method").auprc.mean()
def pick(fam):
    q = Q.loc[fam]; near = q[q.ks_val <= q.ks_val.min() + 0.02]; return near.auprc_small.idxmax()
gan, ct = pick(["cGAN", "cGAN-MBD", "WGAN-GP", "WGAN-GP-long"]), pick(["CTGAN", "CTGAN-3000", "CTGAN-2c", "CTGAN-2c-long"])
final = ["Copies", "SMOTE", "VAE", "cGAN", "cGAN-MBD", "WGAN-GP-long", "CTGAN", "CTGAN-3000", "CTGAN-2c-long"]  # every promised variant is reported, not only the picks
m = R.groupby(["method", "amount"]).auprc.mean(); amount = {k: m[k].idxmax() for k in final}
head = max(final, key=lambda k: m[k].max())
json.dump(dict(gan=gan, ctgan=ct, final_methods=final, amount=amount, headline=dict(method=head, amount=amount[head])), open(os.path.join(OUT, "selection.json"), "w"), indent=1)
print(Q.drop(columns="seed").round(3).to_string()); print(m.unstack().round(3)[["0", "1", "5", "20", "100", "balanced"]].to_string()); print(open(os.path.join(OUT, "selection.json")).read())
