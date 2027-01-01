"""Copy everything the demo needs into demo/assets (data, network weights, result tables). Seed 0 is used live."""
import os, json, shutil
import numpy as np, pandas as pd
from ff_common import Data, OUT, ROOT, quality_reference
from ff_evaluate import samples
A = os.path.join(ROOT, "demo", "assets"); os.makedirs(A, exist_ok=True)
sel = json.load(open(os.path.join(OUT, "selection.json")))
ABOUT = {
    "Copies": ("Plain copies (control)", "Repeats real frauds, adds nothing new. Shows how much of the gain is just giving fraud more weight."),
    "SMOTE": ("SMOTE", "Draws new frauds on the line between two similar real ones."),
    "VAE": ("VAE", "Learns a small, smooth map of fraud and decodes random points on it."),
    "cGAN": ("cGAN (first version)", "The conditional GAN of the progress report. It suffered from mode collapse."),
    "cGAN-MBD": ("cGAN + minibatch", "Conditional GAN whose critic can see when a whole batch looks alike."),
    "WGAN-GP": ("WGAN-GP", "Conditional Wasserstein GAN with gradient penalty."),
    "WGAN-GP-long": ("WGAN-GP", "Conditional Wasserstein GAN with gradient penalty, built to fix the first version's mode collapse."),
    "CTGAN": ("CTGAN (first version)", "The CTGAN of the progress report: fraud rows only, 300 epochs."),
    "CTGAN-3000": ("CTGAN (3,000 epochs)", "CTGAN on fraud rows only, trained ten times longer."),
    "CTGAN-2c": ("CTGAN (two classes)", "CTGAN trained on fraud and normal rows, then asked for fraud."),
    "CTGAN-2c-long": ("CTGAN (two classes)", "CTGAN trained on fraud and normal rows, then asked for fraud."),
}
D = Data("final")
np.savez_compressed(os.path.join(A, "data.npz"), Xtr=D.Xtr, ytr=D.ytr.astype(np.int8), Xte=D.Xte, yte=D.yte.astype(np.int8),
                    mean=D.scaler.mean_, scale=D.scaler.scale_)
gens = []
for m in sel["final_methods"]:
    g = dict(key=m, label=ABOUT[m][0], about=ABOUT[m][1])
    if m in ("SMOTE", "Copies"): g["kind"] = m.lower()
    else:
        with np.load(os.path.join(OUT, "models", "final", f"{m}_0.npz")) as z:
            g["kind"] = {"gan": "gan", "vae": "vae", "samples": "pool"}[str(z["kind"])]
            if g["kind"] == "pool": g["file"] = f"{m}.npy"; np.save(os.path.join(A, g["file"]), z["samples"])
            else:
                # The exact rows behind the result table: recomputing them on another CPU rounds differently in the
                # last digit, and that alone can move AUPRC by 0.01. The weights are kept for forging new frauds.
                g["file"], g["pool"] = f"{m}.npz", f"{m}_rows.npy"; np.save(os.path.join(A, g["pool"]), samples(D, "final", m, 0, D.n_syn("balanced")))
                np.savez(os.path.join(A, g["file"]), **{k: z[k] for k in z if k[0] in "Wb"})
    gens.append(g)
nn, _ = quality_reference(D.Xf); ref = float(np.median(nn.kneighbors(D.Xte[D.yte == 1], n_neighbors=1)[0]))
runs = pd.read_csv(os.path.join(OUT, "runs_final.csv"))
json.dump(dict(generators=gens, seeds=int(runs.seed.nunique()), distance_reference=ref, default=dict(generator=sel["headline"]["method"], amount=sel["headline"]["amount"])), open(os.path.join(A, "manifest.json"), "w"), indent=1)
for f in ("runs_final.csv", "bootstrap.csv", "quality_final.csv"): shutil.copy(os.path.join(OUT, f), A)
print({f: round(os.path.getsize(os.path.join(A, f)) / 1e6, 1) for f in sorted(os.listdir(A))}, "ref", ref)
