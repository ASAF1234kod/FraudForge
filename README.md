# FraudForge

Can synthetic fraud teach a detector to catch more real fraud? We compare SMOTE, a VAE, conditional GANs and CTGAN on the Kaggle credit card dataset, and built a demo that trains the detector live.

Group project for ISE 308 Artificial Intelligence and Expert Systems, Istanbul Technical University, Fall 2026: Mehmet Emir Öcal, Asaf Ömer Fendoğlu, Mert Palacios Bojalil, Sinan Cura.

![The FraudForge demo](docs/images/demo_detection.jpg)

## What we found

| Training data (×20 added fraud) | AUPRC |
|---|---|
| Real data only | 0.752 |
| + SMOTE | 0.793 |
| + WGAN-GP | 0.808 |
| + VAE | 0.808 |
| **+ plain copies of real fraud** | **0.810** |

Mean of 10 seeds on 56,962 real test transactions with 75 frauds. Most of the gain comes from giving fraud more weight, not from new examples. The VAE and WGAN-GP clearly beat plain copies only when very little data is added (×1). With 75 test frauds the intervals are wide; see the [final report](FraudForge_Final_Report.pdf) for them and for the limitations.

![AUPRC by method and amount](docs/images/key.png)

## Run the demo

```bash
git clone https://github.com/ASAF1234kod/FraudForge.git
cd FraudForge/demo
python3.12 -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run app.py
```

Opens at http://localhost:8501. More in [demo/README.md](demo/README.md). To get only the demo, download `FraudForge_Demo.zip` from [Releases](../../releases).

## Repeat the experiments

```bash
gunzip -k data/creditcard.csv.gz
python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt
sh code/run_final.sh
```

About 25 minutes on an Apple M4 Pro. The scripts are described in [code/README.md](code/README.md).

## What is where

| Path | Contents |
|---|---|
| `demo/` | the Streamlit app with its data and trained generators |
| `code/` | experiments, statistics and figures |
| `data/` | the dataset, compressed |
| `results_final/` | final runs, quality measures, bootstrap intervals, figures |
| `results/` | runs of the progress report (3 seeds). The final results replace them |
| `FraudForge_Final_*` | final report and presentation |
| `FraudForge_Progress_*`, `FraudForge_Presentation_Progress_Full.pptx` | progress report and presentations |
| `docs/proposal/` | proposal and first presentations |
| `build/`, `design/` | scripts and images that produce the documents |

To rebuild the documents, run `npm install` in `build/`, then for example `node final_report.js`.

## Sources

- Data: [Credit Card Fraud Detection](https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud), ULB Machine Learning Group, Database Contents License. It holds anonymised transactions only.
- Photos in the slides, via Wikimedia Commons: card chip by kuhnmi (CC BY 2.0), padlock by R. Henrik Nilsson (CC BY 4.0), payment terminal by JoBrodie (CC0), magnifier by Heptagon and counterfeit note from the National Museum of American History (public domain). Cropped and toned.
