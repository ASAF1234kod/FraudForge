// FraudForge detailed progress deck, "Forensic Ledger" design. Numbers from data.json, plates from design/plates.
const pptxgen = require("pptxgenjs");
const fs = require("fs"), path = require("path");
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "data.json")));
const S = D.summary, M = D.meta, Q = M.quality;
const get = (m, k) => S.find(r => r.method === m && r.mult === k);
const f3 = x => x.toFixed(3);
const base = get("Real only", 0);
const PL = f => path.join(__dirname, "..", "design", "plates", f);
const PH = f => path.join(__dirname, "..", "design", "photos", f);

const INK = "0E1116", GRAPH = "8A8F98", HAIR = "D9DBDF", RED = "C8102E", COBALT = "1F4FD1", AMBER = "C98A1B", SOFT = "8CA3E8", BODY = "3A3F47";
const SERIF = "Cambria", SANS = "Arial", MONO = "Courier New";
const TOTAL = 17;

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.title = "FraudForge — progress report";
pres.author = "Mehmet Emir Öcal, Sinan Cura, Asaf Ömer Fendoğlu, Mert Palacios Bojalil";
pres.theme = { headFontFace: SERIF, bodyFontFace: SANS };

const T = (s, text, o) => s.addText(text, Object.assign({ fontFace: SANS, fontSize: 11, color: BODY, margin: 0, isTextBox: true, valign: "top" }, o));
const mono = (s, text, o) => T(s, text, Object.assign({ fontFace: MONO, fontSize: 8, color: GRAPH, charSpacing: 1.5 }, o));
const hair = (s, x, y, w) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: HAIR, width: 0.75 } });
const dot = (s, x, y, d, fill, line) => s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: fill ? { color: fill } : { type: "none" }, line: { color: line || fill, width: 1 } });
const img = (s, f, x, y, w, h) => s.addImage({ path: PL(f), x, y, w, h });

let n = 0;
function plate(section, presenter, title, notes) {
  const s = pres.addSlide(); n++;
  s.background = { color: "FFFFFF" };
  mono(s, [{ text: `PLATE ${String(n).padStart(2, "0")} / ${TOTAL}`, options: { color: INK, bold: true } }, { text: "   " + section, options: {} }], { x: 0.55, y: 0.3, w: 5.5, h: 0.2 });
  if (presenter) mono(s, "PRESENTER — " + presenter.toUpperCase(), { x: 5.2, y: 0.3, w: 4.25, h: 0.2, align: "right" });
  T(s, title, { x: 0.55, y: 0.56, w: 8.9, h: 0.55, fontFace: SERIF, fontSize: 24, color: INK, valign: "middle" });
  mono(s, "FRAUDFORGE · ISE 308 · FALL 2026", { x: 0.55, y: 5.3, w: 4, h: 0.18, fontSize: 7 });
  mono(s, "PROGRESS REPORT · 30.11.2026", { x: 5.45, y: 5.3, w: 4, h: 0.18, fontSize: 7, align: "right" });
  if (notes) s.addNotes(notes);
  return s;
}
// key / value ledger rows
function ledger(s, rows, x, y, w, kw, rowH = 0.3, valSize = 10) {
  rows.forEach(([k, v], i) => {
    const yy = y + i * rowH;
    hair(s, x, yy, w);
    mono(s, k, { x, y: yy + 0.07, w: kw, h: rowH - 0.08, fontSize: 7.5 });
    T(s, v, { x: x + kw, y: yy + 0.06, w: w - kw, h: rowH - 0.08, fontSize: valSize, color: INK });
  });
  hair(s, x, y + rows.length * rowH, w);
}
// big number with label
function figure(s, num, label, x, y, w, color, size = 34) {
  T(s, num, { x, y, w, h: size / 60, fontFace: SERIF, fontSize: size, color: color || INK });
  mono(s, label, { x, y: y + size / 60 + 0.04, w, h: 0.36, fontSize: 7.5 });
}
const chartBase = () => ({
  catAxisLabelColor: GRAPH, valAxisLabelColor: GRAPH, catAxisLabelFontSize: 9, valAxisLabelFontSize: 8,
  catAxisLabelFontFace: MONO, valAxisLabelFontFace: MONO, valGridLine: { color: HAIR, size: 0.5 }, catGridLine: { style: "none" },
  catAxisLineShow: true, catAxisLineColor: GRAPH, valAxisLineShow: false, showTitle: false,
  dataLabelFontFace: MONO, dataLabelFontSize: 8, dataLabelColor: INK, dataLabelFormatCode: "0.000", valAxisLabelFormatCode: "0.00",
});

// ============================================================ 01 cover
{
  const s = pres.addSlide(); n++;
  s.background = { color: "FFFFFF" };
  s.addImage({ path: PH("chip.jpg"), x: 6.1, y: 0, w: 3.9, h: 5.625 });
  mono(s, "ISE 308 · ARTIFICIAL INTELLIGENCE AND EXPERT SYSTEMS · FALL 2026", { x: 0.55, y: 0.45, w: 5.6, h: 0.2, fontSize: 7.5 });
  T(s, "FraudForge", { x: 0.55, y: 1.0, w: 5.6, h: 1.0, fontFace: SERIF, fontSize: 54, color: INK });
  T(s, "Synthetic fraud, measured against real fraud.", { x: 0.55, y: 2.0, w: 5.6, h: 0.4, fontFace: SERIF, fontSize: 17, italic: true, color: BODY });
  mono(s, [{ text: "PROGRESS REPORT", options: { color: INK, bold: true } }, { text: "  ·  30 NOVEMBER 2026  ·  GENERATIVE AI TRACK" }], { x: 0.55, y: 2.55, w: 5.6, h: 0.2, fontSize: 7.5 });
  ledger(s, [["DATA · SMOTE", "Mehmet Emir Öcal"], ["CONDITIONAL GAN", "Asaf Ömer Fendoğlu"], ["VAE · CTGAN", "Mert Palacios Bojalil"], ["EVALUATION · DEMO", "Sinan Cura"]], 0.55, 3.2, 5.0, 1.9, 0.3, 10.5);
  mono(s, "1 IN 579 CARD TRANSACTIONS IS FRAUD (0.172 %)", { x: 0.55, y: 4.75, w: 5.0, h: 0.18, fontSize: 7.5, color: RED, bold: true });
  mono(s, "PHOTO: KUHNMI, CC BY 2.0, VIA WIKIMEDIA COMMONS", { x: 0.55, y: 5.05, w: 5.0, h: 0.16, fontSize: 6 });
  s.addNotes("Only 492 of 284,807 card transactions in the dataset are fraud: about 1 in 579. Our project generates synthetic fraud and asks whether a detector learns better from it.");
}

// ============================================================ 02 status
{
  const s = plate("STATUS", "Mehmet Emir Öcal", "Phases 1–3 are done; phase 4 has started",
    "We were behind on code before this week. Everything up to Nov 17 now runs end to end in one script; this progress report is phase 3; quantities and quality checks of phase 4 have a first version.");
  T(s, "30", { x: 0.55, y: 1.35, w: 2.4, h: 1.1, fontFace: SERIF, fontSize: 80, color: INK });
  mono(s, "NOVEMBER 2026", { x: 0.6, y: 2.62, w: 2.4, h: 0.2, color: INK, bold: true });
  mono(s, "DAY 6 OF PHASE 4", { x: 0.6, y: 2.84, w: 2.4, h: 0.2 });
  T(s, "The code for phases 1 and 2 was written late, but all of it now runs end to end in about 2.5 minutes on a laptop.", { x: 0.6, y: 3.25, w: 2.35, h: 1.3, fontSize: 10.5 });
  const rows = [
    ["01", "OCT 21 – NOV 3", "Data, time split, scaling, XGBoost baseline, SMOTE", "full", "DONE"],
    ["02", "NOV 4 – NOV 17", "Conditional GAN, VAE, CTGAN: train, generate, compare", "full", "FIRST VERSION"],
    ["03", "NOV 18 – NOV 24", "Progress report and presentation", "full", "THIS DECK"],
    ["04", "NOV 25 – DEC 15", "Tuning, amounts of synthetic data, quality checks", "part", "STARTED"],
    ["05", "DEC 16 – EXAM", "FraudForge demo app, final report", "none", "NOT STARTED"],
  ];
  const x = 3.35, w = 6.1, y0 = 1.4, rh = 0.68;
  rows.forEach(([no, d, wtxt, st, lab], i) => {
    const y = y0 + i * rh;
    hair(s, x, y, w);
    mono(s, no, { x, y: y + 0.14, w: 0.35, h: 0.2, color: INK, bold: true });
    mono(s, d, { x: x + 0.42, y: y + 0.14, w: 1.45, h: 0.2, fontSize: 7.5 });
    T(s, wtxt, { x: x + 1.95, y: y + 0.11, w: 2.65, h: 0.5, fontSize: 10.5, color: INK });
    const cx = x + 4.75, cy = y + 0.15;
    if (st === "full") dot(s, cx, cy, 0.16, INK);
    else if (st === "part") { dot(s, cx, cy, 0.16, null, INK); dot(s, cx + 0.045, cy + 0.045, 0.07, INK); }
    else dot(s, cx, cy, 0.16, null, GRAPH);
    mono(s, lab, { x: cx + 0.26, y: y + 0.14, w: 1.1, h: 0.2, fontSize: 7, color: st === "none" ? GRAPH : INK });
  });
  hair(s, x, y0 + rows.length * rh, w);
}

// ============================================================ 03 data
{
  const s = plate("01 · DATA", "Mehmet Emir Öcal", "Two days of card traffic, split where time splits it",
    "We split by time, not at random: the model is trained on the past and tested on the future, like a real fraud system. Fraud comes in bursts: hours 11 and 26 alone hold 79 of the 492 frauds.");
  img(s, "time_split.png", 0.45, 1.3, 5.3, 2.65);
  s.addImage({ path: PH("pinpad.jpg"), x: 7.85, y: 1.35, w: 1.6, h: 3.6 });
  mono(s, "PHOTO: JOBRODIE, CC0", { x: 7.85, y: 5.02, w: 1.6, h: 0.16, fontSize: 6 });
  mono(s, "FIG. 3 — FRAUDS AND TRANSACTIONS PER HOUR · DASHED = SPLIT AT t = 145,248 s", { x: 0.55, y: 4.05, w: 5.2, h: 0.32, fontSize: 7 });
  T(s, "Fraud is bursty: hours 11 and 26 alone hold 79 of the 492 frauds, so the test period looks different from training.", { x: 0.55, y: 4.45, w: 5.2, h: 0.6, fontSize: 10 });
  const xr = 6.0;
  figure(s, "227,845", "TRAIN ROWS · 80 %", xr, 1.35, 1.7, INK, 22);
  figure(s, String(M.info.fraud_train), "TRAIN FRAUDS", xr, 2.2, 1.7, RED, 30);
  figure(s, "56,962", "TEST ROWS · 20 %", xr, 3.2, 1.7, INK, 22);
  figure(s, String(M.info.fraud_test), "TEST FRAUDS", xr, 4.05, 1.7, RED, 30);
}

// ============================================================ 04 pipeline
{
  const s = plate("01 · PREPARATION", "Mehmet Emir Öcal", "Nothing from the future leaks into training",
    "Every step that learns something (scaler, generators, detector) only ever sees the training part. The test set is touched exactly once, to score.");
  const stages = [
    ["01", "Features", "V1–V28, log(1 + Amount), hour of day. Raw Time dropped: test times never occur in training.", "—"],
    ["02", "Scale", "StandardScaler on all 30 features.", "TRAIN"],
    ["03", "Generate", "SMOTE, cGAN, VAE, CTGAN create new fraud rows.", "TRAIN FRAUD"],
    ["04", "Train", "XGBoost on real rows + synthetic fraud.", "TRAIN + SYN."],
    ["05", "Score", "Probabilities for every test row; AUPRC, recall, precision.", "TEST · ONCE"],
  ];
  const w = 1.66, g = 0.15, y = 1.5;
  mono(s, "FITTED ON", { x: 0.55, y: 3.2, w: 1.5, h: 0.2, fontSize: 7 });
  stages.forEach(([no, name, txt, fit], i) => {
    const x = 0.55 + i * (w + g);
    mono(s, no, { x, y, w, h: 0.2, color: INK, bold: true });
    T(s, name, { x, y: y + 0.28, w, h: 0.4, fontFace: SERIF, fontSize: 17, color: INK });
    T(s, txt, { x, y: y + 0.78, w: w - 0.1, h: 1.4, fontSize: 9.5 });
    hair(s, x, 3.12, w);
    mono(s, fit, { x, y: 3.45, w, h: 0.2, fontSize: 8, color: fit.startsWith("TEST") ? RED : INK, bold: true });
    if (i < stages.length - 1) mono(s, "→", { x: x + w - 0.05, y: y + 0.32, w: 0.25, h: 0.3, fontSize: 12, color: GRAPH, charSpacing: 0 });
  });
  T(s, "The test set holds only real transactions and is never used to fit anything.", { x: 0.55, y: 4.15, w: 5.4, h: 0.7, fontFace: SERIF, italic: true, fontSize: 15, color: INK });
  s.addImage({ path: PH("padlock.jpg"), x: 6.6, y: 3.72, w: 2.85, h: 1.3 });
  mono(s, "PHOTO: R. HENRIK NILSSON, CC BY 4.0", { x: 6.6, y: 5.07, w: 2.85, h: 0.12, fontSize: 5.5 });
}

// ============================================================ 05 protocol
{
  const s = plate("01 · PROTOCOL", "Mehmet Emir Öcal", "One detector, one test set, 39 training runs",
    "Only the training data changes between runs. ×1, ×5, ×20 mean 1, 5 and 20 times the 417 real training frauds were added as synthetic fraud. The seed changes both the generator and XGBoost.");
  T(s, "39", { x: 0.55, y: 1.3, w: 2.2, h: 1.1, fontFace: SERIF, fontSize: 80, color: INK });
  mono(s, "TRAINING RUNS", { x: 0.6, y: 2.45, w: 2.2, h: 0.2, color: INK, bold: true });
  mono(s, "4 GENERATORS × 3 AMOUNTS\n× 3 SEEDS + 3 REAL-ONLY", { x: 0.6, y: 2.7, w: 2.4, h: 0.4, fontSize: 7.5 });
  // grid of runs
  const gx = 3.35, gy = 1.55, cell = 0.2, gap = 0.07, grpGap = 0.22;
  const rowsG = [["REAL ONLY", GRAPH, true], ["SMOTE", INK], ["CGAN", SOFT], ["VAE", COBALT], ["CTGAN", AMBER]];
  ["×1", "×5", "×20"].forEach((a, j) => mono(s, a, { x: gx + 1.25 + j * (3 * (cell + gap) + grpGap), y: gy - 0.28, w: 0.8, h: 0.2, fontSize: 7.5, color: INK }));
  rowsG.forEach(([lab, col, only], i) => {
    const y = gy + i * 0.36;
    mono(s, lab, { x: gx, y: y + 0.02, w: 1.2, h: 0.2, fontSize: 7.5 });
    const k = only ? 1 : 3;
    for (let j = 0; j < k; j++) for (let sd = 0; sd < 3; sd++) {
      const x = gx + 1.25 + j * (3 * (cell + gap) + grpGap) + sd * (cell + gap);
      s.addShape(pres.shapes.RECTANGLE, { x, y, w: cell, h: cell, fill: { color: col }, line: { color: col, width: 0.5 } });
    }
  });
  mono(s, "EACH SQUARE = ONE RUN · THREE SQUARES = SEEDS 0, 1, 2", { x: gx, y: gy + 1.85, w: 4, h: 0.2, fontSize: 6.5 });
  ledger(s, [["DETECTOR", "XGBoost · 300 trees · depth 6 · lr 0.1 · subsample 0.8"], ["MAIN METRIC", "AUPRC: area under the precision–recall curve"],
    ["ALSO", "Recall and precision at threshold 0.5"], ["TEST SET", "56,962 real transactions, 75 frauds, same for all 39 runs"]], 3.35, 3.85, 6.1, 1.6, 0.3, 9.5);
}

// ============================================================ 06 baseline
{
  const s = plate("01 · BASELINE", "Mehmet Emir Öcal", "SMOTE adds little accuracy, but a lot of stability",
    "SMOTE ×20 adds 8,340 interpolated frauds. Mean AUPRC rises by 0.008, but the spread over seeds drops from 0.021 to 0.003. This is the bar every generator must clear.");
  figure(s, f3(base.auprc_mean), "REAL DATA ONLY · AUPRC", 0.55, 1.4, 2.6, GRAPH, 34);
  figure(s, f3(get("SMOTE", 20).auprc_mean), "REAL + SMOTE ×20 · AUPRC", 0.55, 2.45, 2.6, INK, 34);
  figure(s, "7×", "SMALLER SPREAD ACROSS SEEDS (±0.021 → ±0.003)", 0.55, 3.5, 2.6, INK, 34);
  s.addChart(pres.charts.BAR, [{ name: "AUPRC", labels: ["REAL ONLY", "SMOTE ×1", "SMOTE ×5", "SMOTE ×20"], values: [base, get("SMOTE", 1), get("SMOTE", 5), get("SMOTE", 20)].map(v => +v.auprc_mean.toFixed(3)) }],
    Object.assign(chartBase(), { x: 3.4, y: 1.3, w: 6.05, h: 3.6, barDir: "col", chartColors: [GRAPH, INK, INK, INK], valAxisMinVal: 0.74, valAxisMaxVal: 0.80, valAxisMajorUnit: 0.01, showValue: true, dataLabelPosition: "outEnd", showLegend: false, barGapWidthPct: 110 }));
  mono(s, "FIG. 6 — AUPRC ON THE REAL TEST SET, MEAN OF 3 SEEDS. AXIS STARTS AT 0.74.", { x: 3.45, y: 4.95, w: 6, h: 0.2, fontSize: 7 });
}

// ============================================================ 07 cGAN design
{
  const s = plate("02 · CONDITIONAL GAN", "Asaf Ömer Fendoğlu", "A forger and a detective, both told the label",
    "Conditional GAN (Mirza & Osindero, 2014). The label is concatenated to the noise for the generator and to the row for the discriminator, so after training we ask for label = 1 and get fraud only.");
  const box = (x, y, w, h, t, fill, col) => {
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: fill ? { color: fill } : { type: "none" }, line: { color: col || fill, width: 0.9 } });
    T(s, t, { x, y, w, h, fontFace: MONO, fontSize: 8, align: "center", valign: "middle", color: fill ? "FFFFFF" : (col || INK), charSpacing: 1 });
  };
  const ar = (x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, { x: x1, y: y1, w: x2 - x1, h: y2 - y1, line: { color: GRAPH, width: 0.9, endArrowType: "triangle" } });
  box(0.55, 1.5, 1.35, 0.5, "NOISE z ∈ ℝ³²\n+ LABEL", null, INK); ar(1.9, 1.75, 2.25, 1.75);
  box(2.25, 1.4, 1.6, 0.7, "GENERATOR\n2 × 256", COBALT); ar(3.85, 1.75, 4.2, 1.75);
  box(4.2, 1.5, 1.35, 0.5, "FAKE ROW\n30 FEATURES", null, COBALT);
  box(4.2, 2.35, 1.35, 0.5, "REAL ROW\n+ ITS LABEL", null, RED);
  ar(5.55, 1.75, 5.95, 2.1); ar(5.55, 2.6, 5.95, 2.3);
  box(5.95, 1.85, 1.6, 0.7, "DISCRIMINATOR\n2 × 256 + LABEL", INK); ar(7.55, 2.2, 7.9, 2.2);
  mono(s, "REAL\nOR FAKE?", { x: 7.95, y: 2.02, w: 1.2, h: 0.4, color: INK, fontSize: 8 });
  ledger(s, [["TRAINING DATA", "All 417 training frauds + 20,000 random normal rows"], ["BATCH", "128 rows, always 64 fraud + 64 normal"],
    ["OPTIMISER", "Adam, learning rate 2·10⁻⁴, β = (0.5, 0.9)"], ["STEPS · TIME", "4,000 steps · about 7 s per seed on a laptop CPU"],
    ["TRICK", "One-sided label smoothing: real target 0.9 instead of 1"], ["SAMPLING", "Feed label = 1 → as many fraud rows as needed"]], 0.55, 3.2, 5.9, 1.4, 0.31, 10);
  s.addImage({ path: PH("banknote.jpg"), x: 6.75, y: 3.2, w: 2.7, h: 1.35 });
  mono(s, "FAKE $1,000 NOTE, 1865", { x: 6.75, y: 4.62, w: 2.7, h: 0.2, fontSize: 6.5, color: INK });
  mono(s, "NMAH · PUBLIC DOMAIN", { x: 6.75, y: 4.82, w: 2.7, h: 0.2, fontSize: 5.5 });
}

// ============================================================ 08 cGAN training
{
  const s = plate("02 · CONDITIONAL GAN", "Asaf Ömer Fendoğlu", "Training looked balanced; the samples tell another story",
    "Losses settle near ln 4 after about 1,500 steps, which is what a balanced GAN looks like. But the generated fraud bunches into narrow peaks (blue) where real fraud is spread out (red): a partial mode collapse that the loss curves did not show.");
  img(s, "cgan_losses.png", 0.45, 1.3, 4.55, 2.47);
  mono(s, "FIG. 8a — LOSS PER BATCH, SEED 0, EVERY 100 STEPS", { x: 0.55, y: 3.82, w: 4.4, h: 0.2, fontSize: 7 });
  T(s, "After ~1,500 steps both losses hover near ln 4 ≈ 1.39: neither network wins.", { x: 0.55, y: 4.15, w: 4.3, h: 0.6, fontSize: 10.5, color: INK });
  img(s, "row_cGAN.png", 5.25, 1.45, 4.2, 0.8);
  mono(s, "FIG. 8b — FEATURE DENSITY, REAL FRAUD (RED) VS cGAN (BLUE)", { x: 5.3, y: 2.35, w: 4.2, h: 0.2, fontSize: 7 });
  T(s, [
    { text: "But the samples bunch up. ", options: { bold: true, color: INK } },
    { text: "On V14, V12 and V10 most cGAN fraud sits in one narrow peak, while real fraud is spread wide. This is a partial mode collapse: the generator found a few fraud shapes that fool the discriminator and repeats them." },
  ], { x: 5.3, y: 2.75, w: 4.15, h: 1.5, fontSize: 10.5 });
  mono(s, "LESSON: CHECK THE SAMPLES, NOT ONLY THE LOSSES", { x: 5.3, y: 4.45, w: 4.15, h: 0.2, color: RED, bold: true, fontSize: 7.5 });
}

// ============================================================ 09 cGAN results
{
  const s = plate("02 · CONDITIONAL GAN", "Asaf Ömer Fendoğlu", "cGAN matches SMOTE, and makes the fewest false alarms",
    "cGAN is below SMOTE at ×1 and equal at ×5 and ×20. Its precision is the highest of all settings: the fraud it adds is 'safe', concentrated where fraud is obvious. That fits the mode collapse on the previous plate.");
  const lab = ["×1", "×5", "×20"];
  s.addChart(pres.charts.BAR, [
    { name: "SMOTE", labels: lab, values: [1, 5, 20].map(k => +get("SMOTE", k).auprc_mean.toFixed(3)) },
    { name: "cGAN", labels: lab, values: [1, 5, 20].map(k => +get("cGAN", k).auprc_mean.toFixed(3)) },
  ], Object.assign(chartBase(), { x: 0.45, y: 1.3, w: 5.4, h: 3.55, barDir: "col", chartColors: [INK, SOFT], valAxisMinVal: 0.74, valAxisMaxVal: 0.80, valAxisMajorUnit: 0.01,
    showValue: true, dataLabelPosition: "outEnd", showLegend: true, legendPos: "t", legendFontFace: MONO, legendFontSize: 8, legendColor: INK, barGapWidthPct: 70 }));
  mono(s, `FIG. 9 — AUPRC BY AMOUNT, MEAN OF 3 SEEDS. REAL ONLY = ${f3(base.auprc_mean)}.`, { x: 0.55, y: 4.95, w: 5.3, h: 0.2, fontSize: 7 });
  const c = get("cGAN", 20);
  figure(s, f3(c.auprc_mean), `AUPRC AT ×20 · SMOTE ${f3(get("SMOTE", 20).auprc_mean)}`, 6.3, 1.35, 3.1, COBALT, 30);
  figure(s, f3(c.precision_mean), "PRECISION ×20 · HIGHEST OF ALL SETTINGS", 6.3, 2.3, 3.1, INK, 30);
  figure(s, Q.cGAN.ks_mean.toFixed(2), `MEAN KS TO REAL FRAUD · SMOTE ${Q.SMOTE.ks_mean.toFixed(2)}`, 6.3, 3.25, 3.1, AMBER, 30);
  T(s, "Next: WGAN-GP and minibatch discrimination against mode collapse.", { x: 6.3, y: 4.3, w: 3.1, h: 0.5, fontSize: 10, color: INK });
}

// ============================================================ 10 VAE design
{
  const s = plate("03 · VAE", "Mert Palacios Bojalil", "The VAE learns a small map of fraud and samples from it",
    "Encoder compresses each of the 417 training frauds to a point in an 8-dimensional latent space; the decoder learns to turn points back into rows. New fraud = decode random points drawn from N(0, I).");
  ledger(s, [["ENCODER", "30 → 128 → 128 → mean and log-variance (8 + 8)"], ["LATENT", "8 dimensions, prior N(0, I)"], ["DECODER", "8 → 128 → 128 → 30"],
    ["TRAINING DATA", "The 417 training frauds only"], ["LOSS", "Squared reconstruction error + KL divergence"], ["SCHEDULE", "1,500 epochs · batch 64 · ~6 s per seed"]], 0.55, 1.4, 4.3, 1.3, 0.31, 9.5);
  img(s, "vae_losses.png", 5.0, 1.3, 4.55, 2.47);
  mono(s, "FIG. 10 — LOSS PER EPOCH, SEED 0, LOG SCALE", { x: 5.1, y: 3.82, w: 4.4, h: 0.2, fontSize: 7 });
  T(s, "Reconstruction error falls from about 400 to 13 within 200 epochs and ends near 7, while KL stays near 12: the map stays smooth instead of memorising each fraud.", { x: 0.55, y: 3.65, w: 4.3, h: 1.0, fontSize: 10.5, color: INK });
}

// ============================================================ 11 VAE results
{
  const s = plate("03 · VAE", "Mert Palacios Bojalil", `VAE gives the best result so far: AUPRC ${f3(get("VAE", 20).auprc_mean)}`,
    "VAE was ahead of SMOTE in all 3 seeds at every amount. But all seeds share the same 75 test frauds and the gap is about the real-only seed spread, so it is not yet significant. Bootstrap confidence intervals are next.");
  s.addChart(pres.charts.BAR, [{ name: "AUPRC", labels: ["REAL ONLY", "VAE ×1", "VAE ×5", "VAE ×20"], values: [base, get("VAE", 1), get("VAE", 5), get("VAE", 20)].map(v => +v.auprc_mean.toFixed(3)) }],
    Object.assign(chartBase(), { x: 0.45, y: 1.3, w: 5.4, h: 3.55, barDir: "col", chartColors: [GRAPH, COBALT, COBALT, COBALT], valAxisMinVal: 0.74, valAxisMaxVal: 0.83, valAxisMajorUnit: 0.01,
      showValue: true, dataLabelPosition: "outEnd", showLegend: false, barGapWidthPct: 110 }));
  mono(s, "FIG. 11 — AUPRC, MEAN OF 3 SEEDS. AXIS STARTS AT 0.74.", { x: 0.55, y: 4.95, w: 5.3, h: 0.2, fontSize: 7 });
  figure(s, "+" + (get("VAE", 20).auprc_mean - base.auprc_mean).toFixed(3), "AUPRC OVER REAL DATA ONLY (×20)", 6.3, 1.35, 3.1, COBALT, 30);
  figure(s, "+" + (get("VAE", 20).auprc_mean - get("SMOTE", 20).auprc_mean).toFixed(3), "AUPRC OVER SMOTE ×20", 6.3, 2.3, 3.1, INK, 30);
  figure(s, f3(get("VAE", 5).recall_mean), "RECALL ×5 · HIGHEST OF ALL SETTINGS", 6.3, 3.25, 3.1, INK, 30);
  mono(s, "AHEAD IN 3 OF 3 SEEDS · NOT YET SIGNIFICANT", { x: 6.3, y: 4.4, w: 3.15, h: 0.4, color: AMBER, bold: true, fontSize: 7.5 });
}

// ============================================================ 12 CTGAN
{
  const s = plate("03 · CTGAN", "Mert Palacios Bojalil", "CTGAN does not help yet: likely under-trained",
    "CTGAN (Xu et al., 2019) via the ctgan library, 300 epochs, batch 100, fraud rows only. It is built to learn from a table with a conditional vector over classes; we did not use that yet.");
  figure(s, f3(get("CTGAN", 5).auprc_mean), `BEST AUPRC (×5) · REAL ONLY ${f3(base.auprc_mean)}`, 0.55, 1.35, 2.8, AMBER, 34);
  figure(s, Q.CTGAN.dcr_median.toFixed(1), "MEDIAN DISTANCE TO NEAREST REAL FRAUD", 3.6, 1.35, 2.8, AMBER, 34);
  figure(s, M.dcr_reference_real_test_fraud.toFixed(1), "SAME DISTANCE FOR NEW REAL FRAUD", 6.65, 1.35, 2.8, INK, 34);
  img(s, "row_CTGAN.png", 0.45, 2.65, 5.3, 1.0);
  mono(s, "FIG. 12 — FEATURE DENSITY, REAL FRAUD (RED) VS CTGAN (BLUE)", { x: 0.55, y: 3.75, w: 5.2, h: 0.2, fontSize: 7 });
  T(s, "Its fraud is shifted and too wide: about 4× farther from real fraud than a new real fraud is. XGBoost learns little from it, and runs swing from 0.745 to 0.803.", { x: 0.55, y: 4.1, w: 5.2, h: 0.8, fontSize: 10.5, color: INK });
  ledger(s, [["NEXT 1", "Train much longer (300 → 3,000 epochs)"], ["NEXT 2", "Train on both classes with the conditional vector"], ["NEXT 3", "Check feature densities before scoring"]], 6.1, 2.75, 3.35, 0.9, 0.42, 9.5);
}

// ============================================================ 13 comparison
{
  const s = plate("04 · COMPARISON", "Sinan Cura", "Four generators, three amounts, one ranking",
    "Mean of 3 seeds. The real-only line is flat because it adds nothing. Differences of 0.01–0.02 are close to the seed spread, so this ranking is a first reading.");
  const lab = ["×1", "×5", "×20"];
  const ser = (m) => ({ name: m, labels: lab, values: [1, 5, 20].map(k => +get(m, k).auprc_mean.toFixed(3)) });
  s.addChart(pres.charts.LINE, [{ name: "Real only", labels: lab, values: [0, 0, 0].map(() => +base.auprc_mean.toFixed(3)) }, ser("SMOTE"), ser("cGAN"), ser("VAE"), ser("CTGAN")],
    Object.assign(chartBase(), { x: 0.45, y: 1.3, w: 5.8, h: 3.6, chartColors: [GRAPH, INK, SOFT, COBALT, AMBER], lineSize: 1.5, lineDataSymbol: "circle", lineDataSymbolSize: 6,
      valAxisMinVal: 0.76, valAxisMaxVal: 0.82, valAxisMajorUnit: 0.01, showLegend: true, legendPos: "b", legendFontFace: MONO, legendFontSize: 8, legendColor: INK }));
  mono(s, "FIG. 13 — AUPRC VS AMOUNT OF SYNTHETIC FRAUD", { x: 0.55, y: 4.95, w: 5.6, h: 0.2, fontSize: 7 });
  const qs = [["Q1", "Do GAN / VAE samples beat SMOTE?", "VAE: ahead in every seed. cGAN: equal. CTGAN: worse."],
    ["Q2", "How much synthetic data helps?", "Up to ×20 more did not hurt, except CTGAN. Larger amounts still untested."],
    ["Q3", "Real-looking without copying?", "No copies from VAE or GANs. SMOTE: 3 % near-copies."]];
  qs.forEach(([q, h, a], i) => {
    const y = 1.4 + i * 1.18;
    hair(s, 6.6, y, 2.85);
    mono(s, q, { x: 6.6, y: y + 0.1, w: 0.5, h: 0.2, color: RED, bold: true });
    T(s, h, { x: 7.1, y: y + 0.08, w: 2.35, h: 0.4, fontFace: SERIF, fontSize: 11, color: INK });
    T(s, a, { x: 7.1, y: y + 0.5, w: 2.35, h: 0.6, fontSize: 9.5 });
  });
}

// ============================================================ 14 PR curves
{
  const s = plate("04 · PRECISION–RECALL", "Sinan Cura", "At the same precision, synthetic fraud catches a few more",
    "Seed 0, ×5. The curves only separate between recall 0.70 and 0.85; that is where every additional caught fraud counts. At 80 % precision the real-only model catches 55 of 75 test frauds, with VAE or cGAN data it catches 58.");
  img(s, "pr_plate.png", 0.45, 1.3, 4.95, 3.6);
  mono(s, "FIG. 14 — PR CURVES · TEST SET · SEED 0, ×5 · NUMBER = AUPRC", { x: 0.55, y: 4.95, w: 5, h: 0.2, fontSize: 7 });
  mono(s, "TEST FRAUDS CAUGHT AT 80 % PRECISION", { x: 5.9, y: 1.4, w: 3.5, h: 0.2, color: INK, bold: true });
  const caught = [["REAL ONLY", 55, GRAPH], ["SMOTE", 57, INK], ["CTGAN", 57, AMBER], ["CGAN", 58, SOFT], ["VAE", 58, COBALT]];
  caught.forEach(([lab, k, col], i) => {
    const y = 1.85 + i * 0.5;
    mono(s, lab, { x: 5.9, y: y + 0.02, w: 1.0, h: 0.2, fontSize: 7.5 });
    s.addShape(pres.shapes.RECTANGLE, { x: 6.95, y, w: 2.1 * k / 75, h: 0.22, fill: { color: col }, line: { color: col } });
    s.addShape(pres.shapes.RECTANGLE, { x: 6.95 + 2.1 * k / 75, y, w: 2.1 * (75 - k) / 75, h: 0.22, fill: { type: "none" }, line: { color: HAIR, width: 0.5 } });
    mono(s, `${k}/75`, { x: 9.12, y: y + 0.02, w: 0.5, h: 0.2, fontSize: 7.5, color: INK, charSpacing: 0 });
  });
  T(s, "Three more of the 75 test frauds caught is a 4-point gain in recall at the same precision.", { x: 5.9, y: 4.4, w: 3.5, h: 0.5, fontSize: 10, color: INK });
}

// ============================================================ 15 quality I
{
  const s = plate("04 · QUALITY CHECK I", "Sinan Cura", "Does the fake fraud have the shape of real fraud?",
    "Four of the most fraud-revealing features. Red filled: real training fraud. Blue line: 2,085 synthetic frauds from each generator (seed 0, ×5).");
  img(s, "feature_plate.png", 0.45, 1.25, 5.85, 3.9);
  const rd = [["SMOTE", "Almost a trace of the red. Expected: it only draws between real frauds.", INK],
    ["cGAN", "Narrow peaks at the edge of the real range: partial mode collapse.", SOFT],
    ["VAE", "Follows the real shape and widths, a little smoother.", COBALT],
    ["CTGAN", "Shifted and too wide: it has not learnt fraud yet.", AMBER]];
  rd.forEach(([g, t, col], i) => {
    const y = 1.35 + i * 0.93;
    hair(s, 6.6, y, 2.85);
    mono(s, g.toUpperCase(), { x: 6.6, y: y + 0.1, w: 2.8, h: 0.2, color: col === SOFT ? COBALT : col, bold: true });
    T(s, t, { x: 6.6, y: y + 0.36, w: 2.85, h: 0.55, fontSize: 9.5 });
  });
  hair(s, 6.6, 1.35 + 4 * 0.93, 2.85);
}

// ============================================================ 16 quality II
{
  const s = plate("04 · QUALITY CHECK II", "Sinan Cura", "New, but not too new: the distance test",
    "PCA fitted on real training fraud; 417 synthetic samples per generator. Distance: median Euclidean distance (scaled 30-D space) from each synthetic row to its nearest real training fraud. Reference: the same distance for the 75 real test frauds = 5.32. Near-copy: distance below 0.001.");
  img(s, "pca_plate.png", 0.5, 1.3, 8.95, 2.57);
  mono(s, "FIG. 16 — FIRST TWO PRINCIPAL COMPONENTS OF REAL FRAUD (RED) WITH SYNTHETIC FRAUD (BLUE RINGS)", { x: 0.55, y: 3.92, w: 8.9, h: 0.2, fontSize: 7 });
  const pw = 8.95 / 4;
  ["SMOTE", "cGAN", "VAE", "CTGAN"].forEach((g, i) => {
    const x = 0.55 + i * pw, q = Q[g];
    hair(s, x, 4.25, pw - 0.15);
    T(s, q.dcr_median.toFixed(2), { x, y: 4.32, w: 1.0, h: 0.4, fontFace: SERIF, fontSize: 20, color: g === "VAE" ? COBALT : INK });
    mono(s, `DISTANCE\nCOPIES ${(q.dcr_copies * 100).toFixed(1)} %\nKS ${q.ks_mean.toFixed(2)}`, { x: x + 0.95, y: 4.31, w: pw - 1.05, h: 0.48, fontSize: 6.5, charSpacing: 1 });
  });
  T(s, "Reference: a new real fraud lies 5.32 from its nearest training fraud. SMOTE is too close, CTGAN too far, the VAE closest.", { x: 0.55, y: 4.9, w: 8.9, h: 0.35, fontSize: 9.5, color: INK });
}

// ============================================================ 17 problems + next
{
  const s = plate("04 · PROBLEMS AND NEXT STEPS", "Sinan Cura", "What went wrong, and what we do until the final");
  mono(s, "WHAT WENT WRONG", { x: 0.55, y: 1.35, w: 4.2, h: 0.2, color: INK, bold: true });
  ledger(s, [["75 FRAUDS", "Gaps of 0.01–0.02 are near noise; all seeds share one test set"], ["MODE COLLAPSE", "cGAN losses looked fine while samples bunched up"],
    ["CTGAN", "Under-trained, and trained on fraud rows only"], ["SOFTWARE", "PyTorch + XGBoost crashed together on macOS → two processes"]], 0.55, 1.65, 4.2, 1.3, 0.48, 9.5);
  mono(s, "UNTIL 15 DEC · UNTIL THE EXAM", { x: 5.25, y: 1.35, w: 4.2, h: 0.2, color: INK, bold: true });
  ledger(s, [["STATISTICS", "Bootstrap confidence intervals on the test set + more seeds"], ["AMOUNTS", "Push synthetic fraud up to a balanced training set"],
    ["GENERATORS", "WGAN-GP for the cGAN · longer, two-class CTGAN"], ["DEMO", "Streamlit FraudForge: pick generator + amount, see results"]], 5.25, 1.65, 4.2, 1.3, 0.48, 9.5);
  T(s, "Thank you. Questions?", { x: 0.55, y: 4.25, w: 4.5, h: 0.6, fontFace: SERIF, italic: true, fontSize: 26, color: INK });
  s.addImage({ path: PH("magnifier.jpg"), x: 5.25, y: 3.85, w: 4.2, h: 1.2 });
  mono(s, "PHOTO: HEPTAGON, PUBLIC DOMAIN", { x: 5.25, y: 5.09, w: 4.2, h: 0.12, fontSize: 5.5 });
}

pres.writeFile({ fileName: path.join(__dirname, "..", "FraudForge_Progress_Detailed.pptx") }).then(f => console.log("wrote", f));
