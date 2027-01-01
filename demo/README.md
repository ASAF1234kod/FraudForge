# FraudForge demo

Pick a generator and an amount of synthetic fraud, train an XGBoost detector live, and see what changes on real transactions.

Needs Python 3.12. `requirements.txt` lists the exact versions the results were made with.

```bash
cd demo
python3.12 -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run app.py
```

Opens at http://localhost:8501. No internet, GPU or PyTorch needed once installed. On a Mac, XGBoost also needs `brew install libomp`.

- `app.py` the interface, `engine.py` data, generators and detector, `assets/` data, trained generators and result tables.
- `python test_app.py` clicks through every generator at the smallest and largest amount, and the VAE at all five.
- `python test_reproduce.py` compares live runs with the experiment table.

**Live numbers can differ a little from the tables.** Live runs use seed 0, the tables in the app average 10 seeds. Against the seed 0 rows of `assets/runs_final.csv`, a Mac with Apple silicon and these versions gives the same values. On other systems or versions XGBoost builds slightly different trees, so a single run can move by a few hundredths. The detector without synthetic fraud is trained live too, so the "vs real only" figures always compare two runs from the same computer.

Data: Credit Card Fraud Detection, ULB Machine Learning Group, https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud (Database Contents License).
