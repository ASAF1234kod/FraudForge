"""FraudForge demo. Run:  streamlit run app.py"""
import time
import altair as alt, numpy as np, pandas as pd, streamlit as st
from engine import Engine, FEATS, REAL, SEED

INK, MUTED, HAIR, RED, BLUE = "#0E1116", "#5F6570", "#E3E5E8", "#C8102E", "#1F4FD1"
st.set_page_config(page_title="FraudForge", page_icon="🔎", layout="wide", initial_sidebar_state="expanded")
st.html("""<style>
.block-container{padding-top:2.2rem;max-width:1180px}
h1,h2,h3{font-variant-numeric:lining-nums;font-family:Cambria,Charter,'Times New Roman',serif!important;font-weight:400!important;letter-spacing:-.01em}
h1{font-size:2.5rem!important;padding-bottom:0!important} h3{font-size:1.35rem!important}
[data-testid=stMetricValue]{font-family:Cambria,Charter,'Times New Roman',serif;font-size:2.1rem;font-variant-numeric:lining-nums}
</style>""")

@st.cache_resource(show_spinner="Loading 284,807 transactions…")
def engine(): return Engine()
E = engine()

@st.cache_data(show_spinner=False)
def scores(key, amount):
    t = time.perf_counter(); p = E.train_and_score(key, amount); return p, time.perf_counter() - t
@st.cache_data(show_spinner=False)
def quality(key): return E.quality(E.samples(key, 5 * len(E.Xf)))

def style(c, h=330):
    return (c.properties(height=h).configure_view(strokeWidth=0)
            .configure_axis(gridColor=HAIR, domainColor="#A9AEB6", tickColor="#A9AEB6", labelColor=MUTED, titleColor=MUTED, titleFontWeight="normal", labelFontSize=12, titleFontSize=12)
            .configure_legend(labelColor=INK, labelFontSize=13, title=None, orient="top", symbolStrokeWidth=3))
AMOUNT_LABEL = {"1": "×1", "5": "×5", "20": "×20", "100": "×100", "balanced": "Balanced"}
AMOUNTS = list(AMOUNT_LABEL)
label = lambda k: k if k == REAL else E.gens[k]["label"]
n_test_fraud = int(E.yte.sum())

# ------------------------------------------------------------------ controls
with st.sidebar:
    st.header("Forge fraud")
    key = st.radio("Generator", list(E.gens), format_func=label, index=list(E.gens).index(E.manifest["default"]["generator"]), key="gen")
    amount = st.select_slider("Synthetic fraud to add", AMOUNTS, value=E.manifest["default"]["amount"], format_func=AMOUNT_LABEL.get, key="amount")
    run = st.button("Train detector", type="primary", width="stretch")
    st.caption(f"**{label(key)}.** " + E.gens[key]["about"])
    st.caption(f"{E.n_syn(amount):,} synthetic frauds on top of {len(E.Xf)} real ones and {len(E.Xn):,} normal transactions.")
    st.caption("XGBoost trains live on this computer, " f"then scores {len(E.yte):,} real transactions it has never seen.")
if run or "shown" not in st.session_state:
    st.session_state.shown = (key, amount)
skey, samount = st.session_state.shown

st.title("FraudForge")
st.markdown("Can synthetic fraud teach a detector to catch more real fraud?")
with st.spinner(f"Training XGBoost with {label(skey)} {AMOUNT_LABEL[samount]}…"):
    p0, _ = scores(REAL, "0")          # trained here too, so both sides of every comparison come from this computer
    p, secs = scores(skey, samount)
name = f"{label(skey)} {AMOUNT_LABEL[samount]}"
if (key, amount) != (skey, samount):
    st.info(f"Showing {name}. Press **Train detector** to switch to {label(key)} {AMOUNT_LABEL[amount]}.")

t1, t2, t3, t4 = st.tabs(["Detection", "Is the fraud realistic?", "Case by case", "All experiments"])

# ------------------------------------------------------------------ 1 detection
with t1:
    thr = st.slider("Alarm threshold: flag a transaction when its fraud score is at least", 0.01, 0.99, 0.50, 0.01, key="thr")
    a, b = E.at_threshold(p, thr), E.at_threshold(p0, thr); ap, ap0 = E.auprc(p), E.auprc(p0)
    c = st.columns(4)
    c[0].metric("AUPRC", f"{ap:.3f}", f"{ap-ap0:+.3f} vs real only")
    c[1].metric("Frauds caught", f"{a['caught']} of {n_test_fraud}", f"{a['caught']-b['caught']:+d} vs real only", delta_color="normal" if a["caught"] != b["caught"] else "off")
    c[2].metric("False alarms", f"{a['false_alarms']}", f"{a['false_alarms']-b['false_alarms']:+d} vs real only", delta_color="inverse" if a["false_alarms"] != b["false_alarms"] else "off")
    c[3].metric("Precision", "–" if a["precision"] is None else f"{a['precision']:.0%}", None if None in (a["precision"], b["precision"]) else f"{100*(a['precision']-b['precision']):+.0f} pts vs real only",
                delta_color="normal")
    st.caption(f"These four numbers are one live run on this computer (seed {SEED}). The {E.manifest['seeds']}-seed averages below come from the saved experiment tables.")
    r = E.boot[(E.boot.method == skey) & (E.boot.amount == samount)].iloc[0]
    verdict = "above real data only" if r.d_real_lo > 0 else "below real data only" if r.d_real_hi < 0 else "not clearly different from real data only"
    st.markdown(f"**One run can be luck.** Over {E.manifest['seeds']} seeds {name} averages **{r.auprc:.3f}** AUPRC, {r.d_real:+.3f} against real data only "
                f"(95% interval {r.d_real_lo:+.3f} to {r.d_real_hi:+.3f}): {verdict}.")
    if skey != "Copies":
        cp = E.boot[(E.boot.method == "Copies") & (E.boot.amount == samount)].iloc[0]
        v = "It adds something copying cannot" if r.d_copies_lo > 0 else "Copying works better here" if r.d_copies_hi < 0 else "So most of the gain comes from giving fraud more weight, not from new examples" if r.d_real_lo > 0 else "No clear difference from copying either"
        st.markdown(f"**Is it the forging?** Simply repeating the real frauds {AMOUNT_LABEL[samount]} averages **{cp.auprc:.3f}**. {label(skey)} differs from that by {r.d_copies:+.3f} ({r.d_copies_lo:+.3f} to {r.d_copies_hi:+.3f}). {v}.")
    st.subheader("Precision–recall on the real test set")
    curves = pd.concat([E.pr_curve(p0).assign(model=REAL), E.pr_curve(p).assign(model=name)])
    dom = [REAL, name]; col = alt.Color("model:N", scale=alt.Scale(domain=dom, range=["#8A8F98", BLUE]))
    base = alt.Chart(curves).encode(x=alt.X("recall:Q", title="Recall: share of frauds caught", scale=alt.Scale(domain=[0, 1]), axis=alt.Axis(format="%")),
                                    y=alt.Y("precision:Q", title="Precision: share of alarms that are fraud", scale=alt.Scale(domain=[0, 1]), axis=alt.Axis(format="%")), color=col)
    pts = pd.DataFrame([dict(model=m, recall=q["recall"], precision=q["precision"], caught=q["caught"], alarms=q["false_alarms"]) for m, q in ((REAL, b), (name, a)) if q["precision"] is not None])
    dots = alt.Chart(pts).mark_point(size=130, filled=True, stroke="white", strokeWidth=2, opacity=1).encode(x="recall:Q", y="precision:Q", color=col,
        tooltip=["model", alt.Tooltip("recall:Q", format=".1%"), alt.Tooltip("precision:Q", format=".1%"), alt.Tooltip("caught:Q", title="frauds caught"), alt.Tooltip("alarms:Q", title="false alarms")])
    st.altair_chart(style(base.mark_line(interpolate="linear", strokeWidth=2, order=False) + dots, 380), width="stretch")
    st.caption("Dots: the chosen threshold." + (f" Trained in {secs:.1f} s." if secs else ""))

# ------------------------------------------------------------------ 2 realism
with t2:
    q = quality(skey); ref = E.manifest["distance_reference"]
    c = st.columns(4)
    c[0].metric("Distance to nearest real fraud", f"{q['distance']:.1f}", help=f"Median, in the scaled 30-feature space. A new real fraud from the test period is {ref:.1f} away.")
    c[1].metric("Near-exact copies", f"{q['copies']:.1%}", help="Closer than 0.001 to a real training fraud.")
    c[2].metric("Real fraud covered", f"{q['coverage']:.0%}", help="Share of real training frauds with a synthetic one in their own neighbourhood. Low values mean mode collapse.")
    c[3].metric("Distribution gap (KS)", f"{q['ks']:.2f}", help="Mean Kolmogorov–Smirnov statistic over 30 features. 0 = same distribution.")
    st.caption(f"For comparison, a new real fraud lies {ref:.1f} from the nearest training fraud.")
    s = E.samples(skey, 5 * len(E.Xf)); two = alt.Scale(domain=["Real fraud", "Synthetic fraud"], range=[RED, BLUE])
    left, right = st.columns([1, 1], gap="large")
    with left:
        st.subheader("Feature by feature")
        f = st.selectbox("Feature", FEATS, index=FEATS.index("V14"), key="feat", help="V1–V28 are anonymised by the bank.")
        j = FEATS.index(f); un = lambda x: x[:, j] * E.scale[j] + E.mean[j]
        R, Sy = un(E.Xf), un(s); lo, hi = np.percentile(np.r_[R, Sy], [0.5, 99.5]); edges = np.linspace(lo, hi, 31)
        h = pd.concat([pd.DataFrame(dict(x0=edges[:-1], x1=edges[1:], share=np.histogram(v, edges)[0] / len(v), kind=k)) for k, v in (("Real fraud", R), ("Synthetic fraud", Sy))])
        en = dict(x=alt.X("x0:Q", title=f), x2="x1:Q", y=alt.Y("share:Q", title="Share of frauds", axis=alt.Axis(format="%")))
        bars = alt.Chart(h[h.kind == "Real fraud"]).mark_bar(opacity=.35).encode(y2=alt.datum(0), color=alt.Color("kind:N", scale=two), tooltip=["kind", alt.Tooltip("x0:Q", format=".2f", title="from"), alt.Tooltip("share:Q", format=".1%")], **en)
        line = alt.Chart(h[h.kind != "Real fraud"]).mark_line(interpolate="step-after", strokeWidth=2).encode(x="x0:Q", y="share:Q", color=alt.Color("kind:N", scale=two), tooltip=["kind", alt.Tooltip("x0:Q", format=".2f", title="from"), alt.Tooltip("share:Q", format=".1%")])
        st.altair_chart(style(bars + line), width="stretch")
    with right:
        st.subheader("All features at once")
        st.caption("Each dot is one fraud, projected on the two main directions of real fraud (PCA). " f"{len(E.Xf)} real, {len(E.Xf)} synthetic.")
        mu = E.Xf.mean(0); _, _, V = np.linalg.svd(E.Xf - mu, full_matrices=False)
        xy = lambda x, k: pd.DataFrame((x - mu) @ V[:2].T, columns=["a", "b"]).assign(kind=k)
        d = pd.concat([xy(s[:len(E.Xf)], "Synthetic fraud"), xy(E.Xf, "Real fraud")]); q1, q9 = xy(E.Xf, "")[["a", "b"]].quantile([.02, .98]).values; pad = 5
        sc = alt.Chart(d).mark_circle(size=38, opacity=.55, clip=True).encode(
            x=alt.X("a:Q", title="Component 1", scale=alt.Scale(domain=[q1[0] - pad, q9[0] + pad])), y=alt.Y("b:Q", title="Component 2", scale=alt.Scale(domain=[q1[1] - pad, q9[1] + pad])),
            color=alt.Color("kind:N", scale=two), tooltip=["kind"])
        st.altair_chart(style(sc), width="stretch")
    st.subheader("Forge a single fraud")
    if st.button("Forge a new one", key="one"): st.session_state.n = st.session_state.get("n", 0) + 1
    one = E.samples(skey, 1, seed=1000 + st.session_state.get("n", 0))[0]; dist, idx = E.nn.kneighbors(one[None], n_neighbors=1); near = E.Xf[idx[0, 0]]
    top = np.argsort(-np.abs(E.Xf.mean(0) - E.Xn.mean(0)))[:10]; order = [FEATS[i] for i in top]
    dd = pd.concat([pd.DataFrame(dict(feature=order, value=v[top], kind=k)) for k, v in (("Typical normal", E.Xn.mean(0)), ("Nearest real fraud", near), ("This synthetic fraud", one))])
    ch = alt.Chart(dd).mark_point(size=110, filled=True, opacity=.9).encode(x=alt.X("value:Q", title="Standard deviations from the average transaction"), y=alt.Y("feature:N", sort=order, title=None),
        color=alt.Color("kind:N", sort=None, scale=alt.Scale(domain=["Typical normal", "Nearest real fraud", "This synthetic fraud"], range=["#8A8F98", RED, BLUE])),
        shape=alt.Shape("kind:N", sort=None, scale=alt.Scale(domain=["Typical normal", "Nearest real fraud", "This synthetic fraud"], range=["square", "circle", "diamond"])), tooltip=["kind", "feature", alt.Tooltip("value:Q", format=".2f")])
    st.altair_chart(style(ch, 320), width="stretch")
    st.caption(f"The ten features where fraud differs most from normal. Distance to the nearest real fraud: {dist[0, 0]:.1f}.")

# ------------------------------------------------------------------ 3 cases
with t3:
    fr = np.flatnonzero(E.yte == 1); raw = E.Xte[fr] * E.scale + E.mean
    k = pd.DataFrame(dict(id=fr, before=p0[fr], after=p[fr], amount=np.expm1(raw[:, 28]).round(2), hour=raw[:, 29].round().astype(int)))
    k["result"] = np.select([(k.before < thr) & (k.after >= thr), (k.before >= thr) & (k.after < thr), k.after >= thr], ["Newly caught", "Newly missed", "Caught by both"], "Missed by both")
    n = k.result.value_counts(); st.subheader(f"The {n_test_fraud} real frauds of the test period")
    st.markdown(f"At threshold {thr:.2f}, {name} catches **{n.get('Newly caught', 0)}** frauds the real-only detector misses, and loses **{n.get('Newly missed', 0)}** it had caught. "
                f"{n.get('Missed by both', 0)} are missed by both.")
    names = ["Newly caught", "Newly missed", "Caught by both", "Missed by both"]
    sq = alt.Chart(k).mark_point(size=90, filled=True, opacity=.8).encode(
        x=alt.X("before:Q", title="Fraud score, trained on real data only", scale=alt.Scale(domain=[0, 1])), y=alt.Y("after:Q", title=f"Fraud score with {name}", scale=alt.Scale(domain=[0, 1])),
        color=alt.Color("result:N", scale=alt.Scale(domain=names, range=[BLUE, RED, "#8A8F98", "#8A8F98"])), shape=alt.Shape("result:N", scale=alt.Scale(domain=names, range=["triangle-up", "triangle-down", "circle", "cross"])),
        tooltip=["result", alt.Tooltip("before:Q", format=".3f", title="score, real only"), alt.Tooltip("after:Q", format=".3f", title="score, with synthetic"), alt.Tooltip("amount:Q", format=",.2f", title="amount (€)"), "hour"])
    cut = pd.DataFrame(dict(t=[thr])); rule = dict(color="#A9AEB6", strokeDash=[4, 4])
    st.altair_chart(style(alt.Chart(cut).mark_rule(**rule).encode(x="t:Q") + alt.Chart(cut).mark_rule(**rule).encode(y="t:Q") + sq, 430), width="stretch")
    st.caption("Dashed lines: the alarm threshold from the Detection tab.")
    st.dataframe(k.assign(o=k.result.map(names.index)).sort_values(["o", "before"])[["result", "before", "after", "amount", "hour"]], hide_index=True, width="stretch", height=280, column_config=dict(
        result="Result", before=st.column_config.ProgressColumn("Score, real only", min_value=0, max_value=1, format="%.3f"), after=st.column_config.ProgressColumn(f"Score, {name}", min_value=0, max_value=1, format="%.3f"),
        amount=st.column_config.NumberColumn("Amount", format="€ %.2f"), hour=st.column_config.NumberColumn("Hour of day", format="%d:00")))

# ------------------------------------------------------------------ 4 experiments
with t4:
    st.subheader(f"{len(E.runs)} training runs, {E.manifest['seeds']} seeds per setting")
    B = E.boot[E.boot.method != REAL].copy(); B["Generator"] = B.method.map(label); B["Amount"] = B.amount.map(AMOUNT_LABEL); r0 = E.boot[E.boot.method == REAL].iloc[0]
    ref = st.segmented_control("Compare with", ["Real data only", "Plain copies"], default="Real data only", key="ref") or "Real data only"
    c_ = "d_real" if ref == "Real data only" else "d_copies"; B = B.dropna(subset=[c_])
    g = alt.Chart(B).encode(x=alt.X("Amount:N", sort=list(AMOUNT_LABEL.values()), title=None, axis=alt.Axis(labelAngle=0, labelOverlap=False, labelExpr="datum.label == 'Balanced' ? 'Bal.' : datum.label")))
    tip = ["Generator", "Amount", alt.Tooltip("auprc:Q", format=".3f", title="AUPRC"), alt.Tooltip(f"{c_}:Q", format="+.3f", title="difference"), alt.Tooltip(f"{c_}_lo:Q", format="+.3f", title="95% from"), alt.Tooltip(f"{c_}_hi:Q", format="+.3f", title="95% to")]
    z = pd.DataFrame(dict(y=[0]))
    layer = alt.layer(alt.Chart(B).mark_rule(color="#8A8F98", strokeDash=[4, 4]).encode(y=alt.datum(0)), g.mark_rule(strokeWidth=2, color=BLUE, opacity=.45).encode(y=alt.Y(f"{c_}_lo:Q", title=f"AUPRC gain over {ref.lower()}"), y2=f"{c_}_hi:Q"),
                      g.mark_circle(size=90, color=BLUE, opacity=1).encode(y=f"{c_}:Q", tooltip=tip)).properties(width=142, height=190)
    st.altair_chart(layer.facet(facet=alt.Facet("Generator:N", sort=[label(x) for x in E.gens], title=None, header=alt.Header(labelFontSize=13, labelColor=INK)), columns=5, spacing=14)
                    .configure_view(strokeWidth=0).configure_axis(gridColor=HAIR, domainColor="#A9AEB6", labelColor=MUTED, titleColor=MUTED, titleFontWeight="normal"), width="content")
    st.caption(f"Dashed line: {ref.lower()}" + (f", AUPRC {r0.auprc:.3f}" if c_ == "d_real" else " at the same amount") + ". Bars: 95% paired bootstrap intervals over test transactions and seeds. A bar that crosses the line is not a clear difference.")
    R = E.runs.groupby(["method", "amount"])[["recall", "precision", "caught_at_p80"]].mean().reset_index()
    T = E.boot.merge(R, on=["method", "amount"]); T["o"] = T.method.map({m: i for i, m in enumerate([REAL, *E.gens])}) * 10 + T.amount.map({a: i for i, a in enumerate(["0", *AMOUNTS])})
    T = T.sort_values("o"); T["Generator"] = T.method.map(label); T["Amount"] = T.amount.map({"0": "–", **AMOUNT_LABEL}); T["ci"] = [("–" if pd.isna(x) else f"{x:+.3f} ({a:+.3f} to {b:+.3f})") for x, a, b in zip(T.d_real, T.d_real_lo, T.d_real_hi)]
    st.dataframe(T[["Generator", "Amount", "auprc", "ci", "recall", "precision", "caught_at_p80"]], hide_index=True, width="stretch", height=420, column_config=dict(
        auprc=st.column_config.NumberColumn("AUPRC", format="%.3f"), ci="Gain over real only (95% interval)", recall=st.column_config.NumberColumn("Recall at 0.5", format="%.3f"), precision=st.column_config.NumberColumn("Precision at 0.5", format="%.3f"),
        caught_at_p80=st.column_config.NumberColumn("Caught at 80% precision", format="%.1f", help=f"Of {n_test_fraud} test frauds")))
    st.subheader("Quality of the synthetic fraud")
    U = E.quality_runs.groupby("method")[["distance", "copies", "coverage", "ks"]].mean().reindex(list(E.gens)).reset_index(); U["method"] = U.method.map(label)
    st.dataframe(U, hide_index=True, width="stretch", column_config=dict(method="Generator", distance=st.column_config.NumberColumn("Distance to real fraud", format="%.2f"), copies=st.column_config.NumberColumn("Near-copies", format="percent"),
        coverage=st.column_config.NumberColumn("Real fraud covered", format="percent"), ks=st.column_config.NumberColumn("KS gap", format="%.2f")))
