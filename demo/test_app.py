"""Smoke test: every generator at the smallest and largest amount, one at all five, all tabs, no exception."""
import os
from streamlit.testing.v1 import AppTest
import json
here = os.path.dirname(os.path.abspath(__file__)); m = json.load(open(os.path.join(here, "assets", "manifest.json")))
at = AppTest.from_file(os.path.join(here, "app.py"), default_timeout=180).run(); assert not at.exception, at.exception
for g in m["generators"]:
    for a in ("1", "5", "20", "100", "balanced") if g["key"] == "VAE" else ("1", "balanced"):
        at.sidebar.radio(key="gen").set_value(g["key"]); at.sidebar.select_slider(key="amount").set_value(a); at.sidebar.button[0].click().run()
        assert not at.exception, at.exception
        print(g["label"], a, [x.value for x in at.metric][:4])
at.slider(key="thr").set_value(0.05).run(); at.selectbox(key="feat").set_value("Hour").run(); at.button(key="one").click().run(); assert not at.exception, at.exception
print("OK")
