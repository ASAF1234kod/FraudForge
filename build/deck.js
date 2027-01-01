// FraudForge progress presentation. Numbers come from data.json (results of code/fraudforge.py).
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "data.json")));
const S = D.summary, M = D.meta, Q = M.quality;
const get = (m, k) => S.find(r => r.method === m && r.mult === k);
const f3 = x => x.toFixed(3);
const base = get("Real only", 0);

const INK = "111827", MUTED = "6B7280", LINE = "E5E7EB", TINT = "F3F4F6";
const RED = "D7263D", BLUE = "2B59C3", AMBER = "E08E0B", GREEN = "1F8A4C", DARK = "15171C";
const FONT = "Arial", MONO = "Courier New";

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625
pres.title = "FraudForge progress report";
pres.author = "Mehmet Emir Öcal, Sinan Cura, Asaf Ömer Fendoğlu, Mert Palacios Bojalil";
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

let n = 0;
function content(kicker, presenter, title) {
  const s = pres.addSlide(); n++;
  s.background = { color: "FFFFFF" };
  s.addText([
    { text: kicker, options: { bold: true, color: RED, charSpacing: 1 } },
    { text: "     Presenter: " + presenter, options: { color: MUTED } },
  ], { x: 0.5, y: 0.25, w: 9, h: 0.25, fontSize: 9, margin: 0, isTextBox: true });
  s.addText(title, { x: 0.5, y: 0.5, w: 9, h: 0.55, fontSize: 22, bold: true, color: INK, margin: 0, isTextBox: true, valign: "middle" });
  s.addText("FraudForge  —  ISE 308, Fall 2026  ·  Progress report", { x: 0.5, y: 5.25, w: 6, h: 0.2, fontSize: 8, color: MUTED, margin: 0, isTextBox: true });
  s.addText(String(n), { x: 9.0, y: 5.25, w: 0.5, h: 0.2, fontSize: 8, color: MUTED, align: "right", margin: 0, isTextBox: true });
  return s;
}
function txt(s, t, o) { s.addText(t, Object.assign({ fontSize: 12, color: INK, margin: 0, isTextBox: true, valign: "top" }, o)); }
function card(s, x, y, w, h, fill) { s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill || TINT }, line: { color: fill || TINT } }); }
const axis = () => ({
  catAxisLabelColor: MUTED, valAxisLabelColor: MUTED, catAxisLabelFontSize: 10, valAxisLabelFontSize: 9,
  catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT, valGridLine: { color: LINE, size: 0.75 }, catGridLine: { style: "none" },
  catAxisLineShow: false, valAxisLineShow: false,
});

// ------------------------------------------------------------------ 1 title
{
  const s = pres.addSlide(); n++;
  s.background = { color: "FFFFFF" };
  txt(s, "ISE 308  ·  AI AND EXPERT SYSTEMS  ·  FALL 2026", { x: 0.5, y: 0.45, w: 4.5, h: 0.2, fontSize: 8, bold: true, color: RED, charSpacing: 1 });
  txt(s, "FraudForge", { x: 0.5, y: 1.15, w: 4.6, h: 0.7, fontSize: 36, bold: true });
  txt(s, "Progress report: the pipeline runs and we have first results", { x: 0.5, y: 1.9, w: 4.4, h: 0.6, fontSize: 14, color: "374151" });
  const team = [["Mehmet Emir Öcal", "Data, baseline, SMOTE"], ["Asaf Ömer Fendoğlu", "Conditional GAN"], ["Mert Palacios Bojalil", "VAE & CTGAN"], ["Sinan Cura", "Evaluation & demo"]];
  team.forEach(([a, b], i) => {
    txt(s, a, { x: 0.5, y: 2.95 + i * 0.3, w: 2.2, h: 0.25, fontSize: 11, bold: true });
    txt(s, b, { x: 2.75, y: 2.95 + i * 0.3, w: 2.2, h: 0.25, fontSize: 11, color: MUTED });
  });
  txt(s, "Generative AI track", { x: 0.5, y: 4.9, w: 3, h: 0.2, fontSize: 9, color: MUTED });
  // dark panel with the real results table
  s.addShape(pres.shapes.RECTANGLE, { x: 5.3, y: 0, w: 4.7, h: 5.625, fill: { color: DARK }, line: { color: DARK } });
  txt(s, "results/summary.csv", { x: 5.65, y: 0.6, w: 4, h: 0.25, fontSize: 10, color: "9CA3AF", fontFace: MONO });
  const rows = [["Real only", base, MUTED], ["SMOTE", get("SMOTE", 20), "9CA3AF"], ["cGAN", get("cGAN", 20), RED], ["VAE", get("VAE", 20), BLUE], ["CTGAN", get("CTGAN", 5), AMBER]];
  txt(s, "method      AUPRC   recall", { x: 5.65, y: 1.15, w: 4, h: 0.3, fontSize: 12, color: "E5E7EB", fontFace: MONO, bold: true });
  rows.forEach(([m, r, c], i) => {
    const y = 1.55 + i * 0.42;
    if (m === "VAE") s.addShape(pres.shapes.RECTANGLE, { x: 5.55, y: y - 0.06, w: 3.9, h: 0.38, fill: { color: BLUE, transparency: 55 }, line: { color: BLUE, transparency: 55 } });
    s.addShape(pres.shapes.OVAL, { x: 5.65, y: y + 0.07, w: 0.12, h: 0.12, fill: { color: c }, line: { color: c } });
    txt(s, (m.padEnd(11) + f3(r.auprc_mean) + "   " + f3(r.recall_mean)), { x: 5.9, y, w: 3.6, h: 0.3, fontSize: 12, color: "F9FAFB", fontFace: MONO });
  });
  txt(s, "Mean of 3 seeds, real test set (75 frauds). Best amount per method.", { x: 5.65, y: 3.85, w: 3.9, h: 0.5, fontSize: 9, color: "9CA3AF" });
  s.addNotes("Title. Speaker: whole team. Numbers on the right are real results from our first experiment run (3 seeds).");
}

// ------------------------------------------------------------------ 2 status
{
  const s = content("00  STATUS", "Mehmet Emir Öcal", "Plan vs. done: everything planned up to Nov 17 now runs");
  const rows = [
    ["Oct 21 – Nov 3", "Data, time split, scaling, XGBoost baseline, SMOTE", "Done", GREEN],
    ["Nov 4 – Nov 17", "VAE, conditional GAN, CTGAN: train, generate, first comparison", "First version", BLUE],
    ["Nov 18 – Nov 24", "Progress report and presentation", "This deck", BLUE],
    ["Nov 25 – Dec 15", "Tuning, amount experiments, quality checks", "Started", AMBER],
    ["Dec 16 – exam", "FraudForge demo app, final report", "Not started", MUTED],
  ];
  rows.forEach(([d, w, st, c], i) => {
    const y = 1.35 + i * 0.68;
    card(s, 0.5, y, 9, 0.56);
    txt(s, d, { x: 0.7, y: y + 0.17, w: 1.6, h: 0.25, fontSize: 12, bold: true });
    txt(s, w, { x: 2.4, y: y + 0.17, w: 5.3, h: 0.25, fontSize: 12 });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.9, y: y + 0.13, w: 1.4, h: 0.3, rectRadius: 0.15, fill: { color: c }, line: { color: c } });
    txt(s, st, { x: 7.9, y: y + 0.13, w: 1.4, h: 0.3, fontSize: 10, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
  });
  s.addNotes("We were behind on code before this week. All steps up to Nov 17 now run end to end in one script (code/fraudforge.py). Amount and quality experiments have a first version; tuning and the demo app are next.");
}

// ------------------------------------------------------------------ 3 data
{
  const s = content("01  DATA", "Mehmet Emir Öcal", "Time split: 417 frauds to learn from, 75 to test on");
  const st = [["284,807", "transactions, 492 fraud"], [M.info.fraud_train.toString(), "frauds in train (oldest 80%)"], [M.info.fraud_test.toString(), "frauds in test (newest 20%)"]];
  st.forEach(([a, b], i) => {
    txt(s, a, { x: 0.5 + i * 3.05, y: 1.3, w: 2.9, h: 0.6, fontSize: 32, bold: true, color: i === 0 ? INK : RED });
    txt(s, b, { x: 0.5 + i * 3.05, y: 1.92, w: 2.9, h: 0.3, fontSize: 12, color: MUTED });
  });
  // split bar
  s.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 2.6, w: 7.2, h: 0.45, fill: { color: INK }, line: { color: INK } });
  s.addShape(pres.shapes.RECTANGLE, { x: 7.7, y: 2.6, w: 1.8, h: 0.45, fill: { color: "FFFFFF" }, line: { color: INK, width: 1.25 } });
  txt(s, "TRAIN  —  227,845 rows, fraud rate 0.18%", { x: 0.65, y: 2.6, w: 7, h: 0.45, fontSize: 11, bold: true, color: "FFFFFF", valign: "middle" });
  txt(s, "TEST  —  56,962, 0.13%", { x: 7.8, y: 2.6, w: 1.7, h: 0.45, fontSize: 10, bold: true, valign: "middle" });
  txt(s, "time  →  split at t = 145,248 s (day 2)", { x: 0.5, y: 3.1, w: 9, h: 0.25, fontSize: 9, color: MUTED, align: "right" });
  const pts = [
    ["Features", "V1–V28, log(1 + Amount), hour of day. Raw Time is replaced by hour, because test times never appear in train."],
    ["Scaling", "StandardScaler fitted on train only, then applied to test and to every generator's output."],
    ["Detector", "One fixed XGBoost (300 trees, depth 6, lr 0.1) for every method. Only the training data changes."],
  ];
  pts.forEach(([a, b], i) => {
    txt(s, a, { x: 0.5 + i * 3.05, y: 3.55, w: 2.85, h: 0.25, fontSize: 12, bold: true });
    txt(s, b, { x: 0.5 + i * 3.05, y: 3.85, w: 2.85, h: 1.2, fontSize: 11, color: "374151" });
  });
  s.addNotes("Test fraud rate is lower than train (0.13% vs 0.18%). With only 75 test frauds, one extra caught fraud changes recall by 1.3 points, so small differences are noisy.");
}

// ------------------------------------------------------------------ 4 baseline + SMOTE
{
  const s = content("01  BASELINE", "Mehmet Emir Öcal", "SMOTE gives a small, very stable gain over real data only");
  const labels = ["Real only", "SMOTE ×1", "SMOTE ×5", "SMOTE ×20"];
  const vals = [base, get("SMOTE", 1), get("SMOTE", 5), get("SMOTE", 20)];
  s.addChart(pres.charts.BAR, [{ name: "AUPRC", labels, values: vals.map(v => +v.auprc_mean.toFixed(3)) }], Object.assign(axis(), {
    x: 0.4, y: 1.2, w: 5.4, h: 3.8, barDir: "col", chartColors: [MUTED, INK, INK, INK], valAxisMinVal: 0.7, valAxisMaxVal: 0.82,
    valAxisMajorUnit: 0.02, valAxisLabelFormatCode: "0.00", showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 10,
    dataLabelColor: INK, dataLabelFormatCode: "0.000", showLegend: false, showTitle: true, title: "AUPRC on real test set (mean of 3 seeds)",
    titleFontSize: 11, titleColor: INK, titleFontFace: FONT, barGapWidthPct: 60,
  }));
  card(s, 6.1, 1.3, 3.4, 3.6);
  txt(s, "What we see", { x: 6.3, y: 1.45, w: 3, h: 0.3, fontSize: 13, bold: true });
  txt(s, [
    { text: `Real only: AUPRC ${f3(base.auprc_mean)} ± ${f3(base.auprc_std)}, recall ${f3(base.recall_mean)}.`, options: { breakLine: true, bullet: true } },
    { text: `SMOTE ×20 (8,340 extra frauds): ${f3(get("SMOTE", 20).auprc_mean)} ± ${f3(get("SMOTE", 20).auprc_std)}.`, options: { breakLine: true, bullet: true } },
    { text: "Gain is small (+0.008) but SMOTE's spread across seeds is much lower than real-only.", options: { breakLine: true, bullet: true } },
    { text: "This is the score each generator has to beat.", options: { bullet: true } },
  ], { x: 6.3, y: 1.85, w: 3.05, h: 2.9, fontSize: 11, paraSpaceAfter: 6, color: "374151" });
  s.addNotes("×k means k times the 417 real training frauds were added as synthetic fraud. Recall is at threshold 0.5.");
}

// ------------------------------------------------------------------ 5 cGAN design
{
  const s = content("02  CONDITIONAL GAN", "Asaf Ömer Fendoğlu", "Our first conditional GAN: label goes into both networks");
  const box = (x, y, w, h, t, fill, col) => {
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: col || fill, width: 1.25 } });
    txt(s, t, { x, y, w, h, fontSize: 11, bold: true, align: "center", valign: "middle", color: fill === "FFFFFF" ? (col || INK) : "FFFFFF" });
  };
  const arrow = (x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, { x: x1, y: y1, w: x2 - x1, h: y2 - y1, line: { color: INK, width: 1.25, endArrowType: "triangle" } });
  box(0.5, 1.45, 1.4, 0.55, "noise z (32)\n+ label = 1", "FFFFFF", INK);
  arrow(1.9, 1.72, 2.3, 1.72);
  box(2.3, 1.35, 1.7, 0.75, "GENERATOR\n2 × 256, LeakyReLU", BLUE);
  arrow(4.0, 1.72, 4.4, 1.72);
  box(4.4, 1.45, 1.4, 0.55, "fake fraud\n(30 features)", "FFFFFF", BLUE);
  box(4.4, 2.45, 1.4, 0.55, "real rows\n+ their label", "FFFFFF", RED);
  arrow(5.8, 1.72, 6.25, 2.05); arrow(5.8, 2.72, 6.25, 2.4);
  box(6.25, 1.85, 1.75, 0.75, "DISCRIMINATOR\n2 × 256, + label", DARK);
  arrow(8.0, 2.22, 8.4, 2.22);
  txt(s, "real or\nfake?", { x: 8.4, y: 1.95, w: 1, h: 0.55, fontSize: 11, bold: true, valign: "middle" });
  const pts = [
    ["Training data", "All 417 train frauds + 20,000 random normals. Every batch of 128 is half fraud, half normal, so the rare class is not ignored."],
    ["Settings", "Adam, lr 2e-4, betas (0.5, 0.9), 4,000 steps, label smoothing 0.9. About 7 s per seed on a laptop CPU."],
    ["No collapse", "Per-batch losses stayed between 0.5 and 2.0 for all 4,000 steps: neither network overpowered the other."],
  ];
  pts.forEach(([a, b], i) => {
    txt(s, a, { x: 0.5 + i * 3.05, y: 3.45, w: 2.85, h: 0.25, fontSize: 12, bold: true });
    txt(s, b, { x: 0.5 + i * 3.05, y: 3.75, w: 2.85, h: 1.3, fontSize: 11, color: "374151" });
  });
  s.addNotes("Generation: we feed label = 1 (fraud) and sample as many rows as needed. Same model, 3 seeds.");
}

// ------------------------------------------------------------------ 6 cGAN results
{
  const s = content("02  CONDITIONAL GAN", "Asaf Ömer Fendoğlu", "cGAN matches SMOTE at larger amounts, but is not better yet");
  const labels = ["×1", "×5", "×20"];
  s.addChart(pres.charts.BAR, [
    { name: "SMOTE", labels, values: [1, 5, 20].map(k => +get("SMOTE", k).auprc_mean.toFixed(3)) },
    { name: "cGAN", labels, values: [1, 5, 20].map(k => +get("cGAN", k).auprc_mean.toFixed(3)) },
  ], Object.assign(axis(), {
    x: 0.4, y: 1.2, w: 5.4, h: 3.8, barDir: "col", chartColors: [INK, RED], valAxisMinVal: 0.7, valAxisMaxVal: 0.82, valAxisMajorUnit: 0.02,
    valAxisLabelFormatCode: "0.00", showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 9, dataLabelColor: INK, dataLabelFormatCode: "0.000",
    showLegend: true, legendPos: "b", legendFontSize: 10, legendFontFace: FONT, legendColor: INK, showTitle: true,
    title: `AUPRC vs amount (real only = ${f3(base.auprc_mean)})`, titleFontSize: 11, titleColor: INK, titleFontFace: FONT, barGapWidthPct: 50,
  }));
  const c20 = get("cGAN", 20);
  const stats = [[f3(c20.auprc_mean), "AUPRC at ×20 (SMOTE " + f3(get("SMOTE", 20).auprc_mean) + ")"], [f3(c20.precision_mean), "precision at ×20, highest of all methods"], [Q.cGAN.ks_mean.toFixed(2), "mean KS distance to real fraud (SMOTE " + Q.SMOTE.ks_mean.toFixed(2) + ")"]];
  stats.forEach(([a, b], i) => {
    txt(s, a, { x: 6.2, y: 1.3 + i * 1.0, w: 3.3, h: 0.45, fontSize: 24, bold: true, color: i === 2 ? AMBER : RED });
    txt(s, b, { x: 6.2, y: 1.75 + i * 1.0, w: 3.3, h: 0.4, fontSize: 10, color: MUTED });
  });
  txt(s, "Next: the per-feature shapes are still off (high KS). Try WGAN-GP and longer training.", { x: 6.2, y: 4.35, w: 3.3, h: 0.6, fontSize: 11, bold: true });
  s.addNotes("KS: Kolmogorov–Smirnov statistic per feature between synthetic and real training fraud, averaged over 30 features; 0 = same distribution.");
}

// ------------------------------------------------------------------ 7 VAE
{
  const s = content("03  VAE", "Mert Palacios Bojalil", `VAE gives the best result so far: AUPRC ${f3(get("VAE", 20).auprc_mean)}`);
  const labels = ["Real only", "×1", "×5", "×20"];
  s.addChart(pres.charts.BAR, [{ name: "VAE", labels, values: [base, get("VAE", 1), get("VAE", 5), get("VAE", 20)].map(v => +v.auprc_mean.toFixed(3)) }], Object.assign(axis(), {
    x: 0.4, y: 1.2, w: 5.4, h: 3.8, barDir: "col", chartColors: [MUTED, BLUE, BLUE, BLUE], valAxisMinVal: 0.7, valAxisMaxVal: 0.84, valAxisMajorUnit: 0.02,
    valAxisLabelFormatCode: "0.00", showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 10, dataLabelColor: INK, dataLabelFormatCode: "0.000",
    showLegend: false, showTitle: true, title: "AUPRC, VAE samples added (mean of 3 seeds)", titleFontSize: 11, titleColor: INK, titleFontFace: FONT, barGapWidthPct: 60,
  }));
  card(s, 6.1, 1.3, 3.4, 3.6);
  txt(s, "Model", { x: 6.3, y: 1.45, w: 3, h: 0.3, fontSize: 13, bold: true });
  txt(s, "Encoder and decoder: 2 × 128 MLP, latent size 8. Trained only on the 417 train frauds, 1,500 epochs (~6 s).", { x: 6.3, y: 1.8, w: 3.05, h: 1.0, fontSize: 11, color: "374151" });
  txt(s, "Result", { x: 6.3, y: 2.85, w: 3, h: 0.3, fontSize: 13, bold: true });
  txt(s, [
    { text: `+${(get("VAE", 20).auprc_mean - base.auprc_mean).toFixed(3)} AUPRC over real only, +${(get("VAE", 20).auprc_mean - get("SMOTE", 20).auprc_mean).toFixed(3)} over SMOTE`, options: { breakLine: true, bullet: true } },
    { text: `Recall ${f3(get("VAE", 5).recall_mean)} at ×5, the highest`, options: { breakLine: true, bullet: true } },
    { text: "Still grows at ×20, so we will try more", options: { bullet: true } },
  ], { x: 6.3, y: 3.2, w: 3.05, h: 1.6, fontSize: 11, paraSpaceAfter: 5, color: "374151" });
  s.addNotes("VAE was ahead of SMOTE in all 3 seeds at every amount. But all seeds use the same 75 test frauds and the gap is about the seed-to-seed spread of the real-only baseline, so it is not yet significant; bootstrap confidence intervals are next.");
}

// ------------------------------------------------------------------ 8 CTGAN
{
  const s = content("03  CTGAN", "Mert Palacios Bojalil", "CTGAN does not help yet: likely under-trained on 417 rows");
  const st = [[f3(get("CTGAN", 5).auprc_mean), "best AUPRC (×5), below real only " + f3(base.auprc_mean), AMBER],
              [Q.CTGAN.dcr_median.toFixed(1), "median distance to nearest real fraud", AMBER],
              [M.dcr_reference_real_test_fraud.toFixed(1), "same distance for real test frauds (reference)", INK]];
  st.forEach(([a, b, c], i) => {
    txt(s, a, { x: 0.5 + i * 3.05, y: 1.3, w: 2.9, h: 0.6, fontSize: 32, bold: true, color: c });
    txt(s, b, { x: 0.5 + i * 3.05, y: 1.92, w: 2.8, h: 0.5, fontSize: 11, color: MUTED });
  });
  card(s, 0.5, 2.75, 9, 2.25);
  txt(s, "Why we think it is weak now", { x: 0.7, y: 2.9, w: 4, h: 0.3, fontSize: 13, bold: true });
  txt(s, [
    { text: "We used the ctgan library with 300 epochs, batch 100, on the fraud rows only. It finishes in ~15 s, so it is likely under-trained.", options: { breakLine: true, bullet: true } },
    { text: "Its samples sit about 4× farther from real fraud than new real fraud does, so they look like noise to XGBoost.", options: { breakLine: true, bullet: true } },
    { text: "Also the most unstable: AUPRC across seeds ranged 0.745–0.803.", options: { breakLine: true, bullet: true } },
    { text: "Next: more epochs, and train on fraud + normal with the conditional vector, as CTGAN is designed.", options: { bullet: true } },
  ], { x: 0.7, y: 3.25, w: 8.6, h: 1.7, fontSize: 11, paraSpaceAfter: 5, color: "374151" });
}

// ------------------------------------------------------------------ 9 comparison
{
  const s = content("04  COMPARISON", "Sinan Cura", "All four generators side by side");
  const labels = ["×1", "×5", "×20"];
  const ser = (m) => ({ name: m, labels, values: [1, 5, 20].map(k => +get(m, k).auprc_mean.toFixed(3)) });
  s.addChart(pres.charts.LINE, [
    { name: "Real only", labels, values: [1, 2, 3].map(() => +base.auprc_mean.toFixed(3)) },
    ser("SMOTE"), ser("cGAN"), ser("VAE"), ser("CTGAN"),
  ], Object.assign(axis(), {
    x: 0.4, y: 1.15, w: 5.9, h: 3.95, chartColors: ["9CA3AF", INK, RED, BLUE, AMBER], lineSize: 2, lineDataSymbol: "circle", lineDataSymbolSize: 7,
    valAxisMinVal: 0.76, valAxisMaxVal: 0.82, valAxisMajorUnit: 0.01, valAxisLabelFormatCode: "0.00", showLegend: true, legendPos: "b",
    legendFontSize: 10, legendFontFace: FONT, legendColor: INK, showTitle: true, title: "AUPRC vs amount of synthetic fraud (mean of 3 seeds)",
    titleFontSize: 11, titleColor: INK, titleFontFace: FONT,
  }));
  card(s, 6.6, 1.25, 2.9, 3.75);
  txt(s, "First answers", { x: 6.8, y: 1.4, w: 2.6, h: 0.3, fontSize: 13, bold: true });
  txt(s, [
    { text: "Q1  ", options: { bold: true, color: RED } }, { text: "VAE is ahead of SMOTE in all 3 seeds (not yet significant); the GANs only match it.", options: { breakLine: true } },
    { text: "Q2  ", options: { bold: true, color: RED } }, { text: "Up to ×20 more data does not hurt, except for CTGAN.", options: { breakLine: true } },
    { text: "Q3  ", options: { bold: true, color: RED } }, { text: "VAE and GANs make no copies; SMOTE has 3% near-copies.", options: {} },
  ], { x: 6.8, y: 1.8, w: 2.55, h: 3.1, fontSize: 11, paraSpaceAfter: 10, color: "374151" });
  s.addNotes("Differences between methods are 0.01–0.03 AUPRC; the real-only baseline alone varied 0.762–0.799 across seeds. These are first answers, not final ones.");
}

// ------------------------------------------------------------------ 10 quality
{
  const s = content("04  QUALITY CHECKS", "Sinan Cura", "First quality check: the neural generators make no copies");
  const hdr = { bold: true, color: "FFFFFF", fill: { color: INK }, fontSize: 11, fontFace: FONT };
  const cell = (t, o) => ({ text: t, options: Object.assign({ fontSize: 11, color: INK, fontFace: FONT }, o || {}) });
  const rows = [[
    { text: "Generator (×5)", options: hdr }, { text: "Median distance to nearest real train fraud", options: hdr },
    { text: "Near-exact copies", options: hdr }, { text: "Mean KS per feature", options: hdr }]];
  ["SMOTE", "cGAN", "VAE", "CTGAN"].forEach(m => rows.push([cell(m, { bold: true }), cell(Q[m].dcr_median.toFixed(2)), cell((Q[m].dcr_copies * 100).toFixed(1) + " %"), cell(Q[m].ks_mean.toFixed(2))]));
  rows.push([cell("Real test fraud (reference)", { italic: true, color: MUTED }), cell(M.dcr_reference_real_test_fraud.toFixed(2), { italic: true, color: MUTED }), cell("—", { color: MUTED }), cell("—", { color: MUTED })]);
  s.addTable(rows, { x: 0.5, y: 1.3, w: 9, colW: [2.2, 3.0, 1.9, 1.9], rowH: 0.36, border: { type: "solid", color: LINE, pt: 0.75 }, valign: "middle", margin: 0.08 });
  const pts = [
    ["SMOTE sits very close", "Median distance 1.09 vs 5.3 for new real fraud, and 3% of its points are almost on top of a real one. That is how it works: it draws between neighbours."],
    ["VAE is the best balance", "Distance 5.8, close to the real reference, with low KS (0.09): new but realistic samples."],
    ["GANs are still far off", "cGAN KS 0.40 and CTGAN distance 20: shapes of single features do not match real fraud yet."],
  ];
  pts.forEach(([a, b], i) => {
    txt(s, a, { x: 0.5 + i * 3.05, y: 4.05, w: 2.85, h: 0.25, fontSize: 12, bold: true });
    txt(s, b, { x: 0.5 + i * 3.05, y: 4.32, w: 2.85, h: 0.85, fontSize: 10, color: "374151" });
  });
  s.addNotes("Distances are Euclidean in the scaled 30-feature space. Near-exact copy: distance below 0.001. Reference: how far each real test fraud is from its nearest train fraud.");
}

// ------------------------------------------------------------------ 11 problems
{
  const s = content("04  PROBLEMS SO FAR", "Sinan Cura", "What went wrong, and what we changed");
  const rows = [
    ["Only 75 frauds in the test set", "Gaps of 0.01–0.02 AUPRC are near the noise, and all seeds share this test set. Next: bootstrap confidence intervals over test rows."],
    ["PyTorch + XGBoost crashed together on macOS", "Both load their own OpenMP library. We run generators and detector in two separate processes."],
    ["Raw Time does not transfer to the test period", "Replaced by hour of day; generators learn hour like any other feature."],
    ["CTGAN under-trained on 417 rows", "More epochs, and train on both classes with the conditional vector."],
  ];
  txt(s, "PROBLEM", { x: 0.5, y: 1.3, w: 3.8, h: 0.25, fontSize: 9, bold: true, color: MUTED, charSpacing: 1 });
  txt(s, "WHAT WE DO", { x: 4.6, y: 1.3, w: 4.9, h: 0.25, fontSize: 9, bold: true, color: MUTED, charSpacing: 1 });
  rows.forEach(([a, b], i) => {
    const y = 1.65 + i * 0.85;
    s.addShape(pres.shapes.LINE, { x: 0.5, y: y - 0.08, w: 9, h: 0, line: { color: LINE, width: 0.75 } });
    txt(s, a, { x: 0.5, y, w: 3.8, h: 0.7, fontSize: 12, bold: true });
    txt(s, b, { x: 4.6, y, w: 4.9, h: 0.7, fontSize: 11, color: "374151" });
  });
}

// ------------------------------------------------------------------ 12 next steps
{
  const s = content("04  NEXT STEPS", "Sinan Cura", "Until the final: tune, scale up, check, and build the demo");
  const cols = [
    ["Nov 25 – Dec 15", "Tuning & amounts", ["Bootstrap confidence intervals + more seeds", "Amounts up to fully balanced", "WGAN-GP for the cGAN", "Longer CTGAN training"], BLUE],
    ["Nov 25 – Dec 15", "Quality checks", ["Feature-by-feature plots, real vs synthetic", "Distance check for every run", "2-D projection (PCA / t-SNE)"], AMBER],
    ["Dec 16 – exam", "FraudForge demo", ["Streamlit app: pick generator + amount", "Shows PR curve, AUPRC, quality checks", "Final report and presentation"], RED],
  ];
  cols.forEach(([d, h, items, c], i) => {
    const x = 0.5 + i * 3.05;
    card(s, x, 1.3, 2.85, 3.7);
    s.addShape(pres.shapes.OVAL, { x: x + 0.2, y: 1.5, w: 0.4, h: 0.4, fill: { color: c }, line: { color: c } });
    txt(s, String(i + 1), { x: x + 0.2, y: 1.5, w: 0.4, h: 0.4, fontSize: 13, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
    txt(s, d, { x: x + 0.75, y: 1.5, w: 2, h: 0.2, fontSize: 9, color: MUTED });
    txt(s, h, { x: x + 0.75, y: 1.7, w: 2, h: 0.25, fontSize: 13, bold: true });
    txt(s, items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < items.length - 1 } })), { x: x + 0.2, y: 2.2, w: 2.5, h: 2.7, fontSize: 11, paraSpaceAfter: 6, color: "374151" });
  });
}

// ------------------------------------------------------------------ 13 thanks
{
  const s = pres.addSlide(); n++;
  s.background = { color: DARK };
  txt(s, "Thank you.", { x: 0.5, y: 1.4, w: 9, h: 0.9, fontSize: 40, bold: true, color: "FFFFFF" });
  txt(s, "Questions?", { x: 0.5, y: 2.3, w: 9, h: 0.4, fontSize: 16, color: "9CA3AF" });
  const team = [["DATA & SMOTE", "Mehmet Emir Öcal"], ["CONDITIONAL GAN", "Asaf Ömer Fendoğlu"], ["VAE & CTGAN", "Mert Palacios Bojalil"], ["EVALUATION & DEMO", "Sinan Cura"]];
  team.forEach(([a, b], i) => {
    txt(s, a, { x: 0.5 + i * 2.3, y: 3.9, w: 2.2, h: 0.2, fontSize: 8, bold: true, color: RED, charSpacing: 1 });
    txt(s, b, { x: 0.5 + i * 2.3, y: 4.15, w: 2.2, h: 0.3, fontSize: 12, color: "FFFFFF" });
  });
}

pres.writeFile({ fileName: path.join(__dirname, "..", "FraudForge_Progress_Presentation.pptx") }).then(f => console.log("wrote", f));
