"""Train the fraud generators (torch). Exports network weights, and samples for CTGAN.

usage: python code/ff_generators.py {inner|final} "name,name,..." "seed,seed,..."
"""
import os, sys, time, json, warnings
os.environ.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1", VECLIB_MAXIMUM_THREADS="1")  # one core per worker
from concurrent.futures import ProcessPoolExecutor
import multiprocessing as mp
import numpy as np, pandas as pd, torch, torch.nn as nn
from ff_common import Data, OUT, FEATS
warnings.filterwarnings("ignore")

def mlp(i, o, h): return nn.Sequential(nn.Linear(i, h), nn.LeakyReLU(0.2), nn.Linear(h, h), nn.LeakyReLU(0.2), nn.Linear(h, o))
def export(net): return [(m.weight.detach().numpy(), m.bias.detach().numpy()) for m in net if isinstance(m, nn.Linear)]

class MinibatchCritic(nn.Module):
    """Discriminator with minibatch discrimination (Salimans et al. 2016): every row also sees how close
    the other rows of its batch are, so a batch of near-identical fakes is easy to reject."""
    def __init__(self, d, h=256, B=32, C=8):
        super().__init__()
        self.body = nn.Sequential(nn.Linear(d, h), nn.LeakyReLU(0.2), nn.Linear(h, h), nn.LeakyReLU(0.2))
        self.T = nn.Parameter(torch.randn(h, B, C) * 0.05); self.out = nn.Linear(h + B, 1)
    def forward(self, x):
        f = self.body(x); M = torch.einsum("nh,hbc->nbc", f, self.T)
        o = torch.exp(-(M[:, None] - M[None]).abs().sum(3)).sum(1) - 1
        return self.out(torch.cat([f, o / len(x)], 1))

def batches(D, seed, n_normal=20000):
    rng = np.random.default_rng(seed)
    Fr, Nr = torch.tensor(D.Xf), torch.tensor(D.Xn[rng.choice(len(D.Xn), n_normal, replace=False)])
    y = torch.cat([torch.ones(64, 1), torch.zeros(64, 1)])
    return lambda: torch.cat([Fr[torch.randint(len(Fr), (64,))], Nr[torch.randint(len(Nr), (64,))]]), y

def cgan(D, seed, minibatch=False, steps=4000, z=32):
    torch.manual_seed(seed); d = D.Xf.shape[1]; real, y = batches(D, seed)
    G = mlp(z + 1, d, 256); C = MinibatchCritic(d + 1) if minibatch else mlp(d + 1, 1, 256)
    oG, oC = (torch.optim.Adam(m.parameters(), 2e-4, betas=(0.5, 0.9)) for m in (G, C))
    bce = nn.BCEWithLogitsLoss(); hist = []
    for s in range(steps):
        fake = G(torch.cat([torch.randn(128, z), y], 1))
        lC = bce(C(torch.cat([real(), y], 1)), torch.full((128, 1), 0.9)) + bce(C(torch.cat([fake.detach(), y], 1)), torch.zeros(128, 1))
        oC.zero_grad(); lC.backward(); oC.step()
        lG = bce(C(torch.cat([fake, y], 1)), torch.ones(128, 1))
        oG.zero_grad(); lG.backward(); oG.step()
        if s % 100 == 0: hist.append((s, lC.item(), lG.item()))
    return "gan", export(G), hist

def wgan_gp(D, seed, steps=3000, z=32, n_critic=5, lam=10.0):
    """Conditional WGAN-GP (Gulrajani et al. 2017)."""
    torch.manual_seed(seed); d = D.Xf.shape[1]; real, y = batches(D, seed)
    G, C = mlp(z + 1, d, 256), mlp(d + 1, 1, 256)
    oG, oC = (torch.optim.Adam(m.parameters(), 1e-4, betas=(0.0, 0.9)) for m in (G, C)); hist = []
    for s in range(steps):
        for _ in range(n_critic):
            xr = real(); xf = G(torch.cat([torch.randn(128, z), y], 1)).detach()
            e = torch.rand(128, 1); xi = (e * xr + (1 - e) * xf).requires_grad_(True)
            g, = torch.autograd.grad(C(torch.cat([xi, y], 1)).sum(), xi, create_graph=True)
            w = C(torch.cat([xr, y], 1)).mean() - C(torch.cat([xf, y], 1)).mean()
            lC = -w + lam * ((g.norm(2, 1) - 1) ** 2).mean()
            oC.zero_grad(); lC.backward(); oC.step()
        lG = -C(torch.cat([G(torch.cat([torch.randn(128, z), y], 1)), y], 1)).mean()
        oG.zero_grad(); lG.backward(); oG.step()
        if s % 100 == 0: hist.append((s, w.item(), lG.item()))
    return "gan", export(G), hist

def vae(D, seed, epochs=1500, z=8):
    torch.manual_seed(seed); d = D.Xf.shape[1]; enc, dec = mlp(d, 2 * z, 128), mlp(z, d, 128)
    opt = torch.optim.Adam([*enc.parameters(), *dec.parameters()], 1e-3); X = torch.tensor(D.Xf); hist = []
    for ep in range(epochs):
        for idx in torch.randperm(len(X)).split(64):
            xb = X[idx]; mu, lv = enc(xb).chunk(2, 1)
            rec = ((dec(mu + torch.randn_like(mu) * (0.5 * lv).exp()) - xb) ** 2).sum(1).mean()
            kl = (-0.5 * (1 + lv - mu ** 2 - lv.exp()).sum(1)).mean()
            opt.zero_grad(); (rec + kl).backward(); opt.step()
        if ep % 50 == 0: hist.append((ep, rec.item(), kl.item()))
    return "vae", export(dec), hist

def ctgan(D, seed, epochs, two_class, n_out, n_normal=20000):
    from ctgan import CTGAN
    torch.manual_seed(seed); np.random.seed(seed); tr = D.raw_train
    fraud = tr.loc[tr.Class == 1, FEATS + ["Class"]]
    if two_class:
        t = pd.concat([fraud, tr.loc[tr.Class == 0, FEATS + ["Class"]].sample(n_normal, random_state=seed)]).reset_index(drop=True)
        m = CTGAN(epochs=epochs, batch_size=500, pac=10, verbose=False, enable_gpu=False); m.set_random_state(seed); m.fit(t, ["Class"])
    else:
        m = CTGAN(epochs=epochs, batch_size=100, pac=10, verbose=False, enable_gpu=False); m.set_random_state(seed); m.fit(fraud[FEATS].reset_index(drop=True))
    parts, got, drawn = [], 0, 0
    while got < n_out:                     # the condition is a request, not a guarantee: keep only rows labelled fraud
        s = m.sample(20000, "Class", 1) if two_class else m.sample(20000)
        drawn += len(s)
        if two_class: s = s[s.Class.astype(int) == 1]
        parts.append(D.scaler.transform(s[FEATS]).astype(np.float32)); got += len(s)
        if drawn > 50 * n_out + 200000: raise RuntimeError("CTGAN hardly ever returns fraud")
    lh = m.loss_values
    return "samples", np.vstack(parts)[:n_out], [(int(a), float(b), float(c)) for a, b, c in lh.iloc[::max(1, len(lh) // 60), :3].astype(float).values] + [("fraud_share", got / drawn)]

MODELS = {
    "cGAN": lambda D, s, n: cgan(D, s),
    "cGAN-MBD": lambda D, s, n: cgan(D, s, minibatch=True),
    "WGAN-GP": lambda D, s, n: wgan_gp(D, s),
    "WGAN-GP-long": lambda D, s, n: wgan_gp(D, s, steps=10000),
    "VAE": lambda D, s, n: vae(D, s),
    "CTGAN": lambda D, s, n: ctgan(D, s, 300, False, n),
    "CTGAN-3000": lambda D, s, n: ctgan(D, s, 3000, False, n),
    "CTGAN-2c": lambda D, s, n: ctgan(D, s, 100, True, n),
    "CTGAN-2c-long": lambda D, s, n: ctgan(D, s, 300, True, n),
}

def job(a):
    split, name, seed = a; torch.set_num_threads(1)
    f = os.path.join(OUT, "models", split, f"{name}_{seed}.npz")
    if os.path.exists(f): return name, seed, 0.0
    D = Data(split); t = time.time()
    kind, obj, hist = MODELS[name](D, seed, D.n_syn("balanced"))
    t = time.time() - t
    arr = {"samples": obj} if kind == "samples" else {f"{k}{i}": v for i, (W, b) in enumerate(obj) for k, v in (("W", W), ("b", b))}
    np.savez(f, kind=kind, hist=json.dumps(hist), seconds=t, **arr)
    return name, seed, t

if __name__ == "__main__":
    split, names, seeds = sys.argv[1], sys.argv[2].split(","), [int(s) for s in sys.argv[3].split(",")]
    os.makedirs(os.path.join(OUT, "models", split), exist_ok=True)
    jobs = [(split, n, s) for n in names for s in seeds]
    with ProcessPoolExecutor(10, mp_context=mp.get_context("spawn")) as ex:
        for n, s, t in ex.map(job, jobs): print(f"{n} seed{s} {t:.0f}s", flush=True)
    print("ALL DONE", flush=True)
