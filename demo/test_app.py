"""Smoke test: every generator at the smallest and largest amount, one at all five, all tabs, no exception.
Also checks that the AUPRC delta compares two models trained on this computer."""
import os
from streamlit.testing.v1 import AppTest
import json
from engine import Engine, REAL
here = os.path.dirname(os.path.abspath(__file__)); m = json.load(open(os.path.join(here, "assets", "manifest.json")))
at = AppTest.from_file(os.path.join(here, "app.py"), default_timeout=180).run(); assert not at.exception, at.exception
E = Engine(); d = m["default"]; live = E.auprc(E.train_and_score(d["generator"], d["amount"])) - E.auprc(E.train_and_score(REAL, "0"))
assert at.metric[0].delta == f"{live:+.3f} vs real only", (at.metric[0].delta, live)
print("AUPRC delta", d["generator"], d["amount"], at.metric[0].delta)
for g in m["generators"]:
    for a in ("1", "5", "20", "100", "balanced") if g["key"] == "VAE" else ("1", "balanced"):
        at.sidebar.radio(key="gen").set_value(g["key"]); at.sidebar.select_slider(key="amount").set_value(a); at.sidebar.button[0].click().run()
        assert not at.exception, at.exception
        print(g["label"], a, [x.value for x in at.metric][:4])
at.slider(key="thr").set_value(0.05).run(); at.selectbox(key="feat").set_value("Hour").run(); at.button(key="one").click().run(); assert not at.exception, at.exception
print("OK")
