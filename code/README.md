# FraudForge – experiment code

Put `creditcard.csv` (Kaggle, mlg-ulb/creditcardfraud) in `data/`, then install `pandas scikit-learn xgboost imbalanced-learn torch ctgan matplotlib`.

**Final experiments** (results in `results_final/`): `sh code/run_final.sh`, about 25 minutes on an M4 Pro.

| File | What it does |
|---|---|
| `ff_common.py` | data preparation, SMOTE, sampling from exported networks, quality measures |
| `ff_generators.py` | trains cGAN, minibatch discrimination, WGAN-GP, VAE and CTGAN |
| `ff_evaluate.py` | trains XGBoost on real + synthetic fraud, saves scores and quality |
| `ff_select.py` | picks models and amounts on the validation split only (run the two scripts above with `inner` first) |
| `ff_bootstrap.py` | paired bootstrap intervals |
| `ff_export_demo.py` | writes `demo/assets/` |
| `ff_figures.py` | figures of the final report and presentation |

Generators and XGBoost run in separate processes because PyTorch and XGBoost crash together on macOS.

**Progress report** (results in `results/`): `fraudforge.py gen`, `fraudforge.py eval`, `figures.py`, `plates.py`.
