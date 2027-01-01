"""Compare live runs with the seed 0 rows of the experiment table.

They must match on the system that made the table (Mac with Apple silicon, XGBoost 3.4.1). Elsewhere XGBoost can build
slightly different trees, so there the differences are only reported.
"""
import platform, sys
import xgboost
from engine import Engine, REAL
TOLERANCE = 1e-6
E = Engine(); r = E.runs[E.runs.seed == 0].set_index(["method", "amount"]).auprc; diffs = []
for k, a in [(REAL, "0")] + [(k, a) for k in E.gens for a in ("1", "20", "balanced")]:
    live = E.auprc(E.train_and_score(k, a)); diffs.append(abs(live - r[k, a]))
    print(f"{k:14} x{a:8} table {r[k, a]:.4f}  live {live:.4f}  {'same' if diffs[-1] <= TOLERANCE else f'differs by {diffs[-1]:.4f}'}")
n = sum(d > TOLERANCE for d in diffs); here = f"{platform.system()} {platform.machine()}, XGBoost {xgboost.__version__}"
print(f"{len(diffs) - n} of {len(diffs)} match, largest difference {max(diffs):.4f} ({here})")
if n and here == "Darwin arm64, XGBoost 3.4.1": sys.exit("FAILED: this system should reproduce the table")
print("OK" if not n else "Different system: differences are expected, see README")
