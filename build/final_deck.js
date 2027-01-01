// FraudForge final deck, "Forensic Ledger" design. Numbers from data.json, plates from design/plates.
const pptxgen = require("pptxgenjs");
const fs = require("fs"), path = require("path");
const J = JSON.parse(fs.readFileSync(path.join(__dirname, "final.json"))), R = (m, a) => J.rows[`${m}|${a}`], Q = J.quality;
const f3 = x => x.toFixed(3);
const r0 = R("Real only", "0"), sg = x => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(3), ci = (r, k) => `${sg(r[k + "_lo"])} to ${sg(r[k + "_hi"])}`;
const FG = f => path.join(__dirname, "..", "results_final", "fig", f);
const PL = f => path.join(__dirname, "..", "design", "plates", f);
const PH = f => path.join(__dirname, "..", "design", "photos", f);

const INK = "0E1116", GRAPH = "6B7280", HAIR = "D9DBDF", RED = "C8102E", COBALT = "1F4FD1", AMBER = "C98A1B", SOFT = "8CA3E8", BODY = "3A3F47";
const SERIF = "Cambria", SANS = "Arial", MONO = "Courier New";
const TOTAL = 14;

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.title = "FraudForge — final presentation";
pres.author = "Mehmet Emir Öcal, Sinan Cura, Asaf Ömer Fendoğlu, Mert Palacios Bojalil";
pres.theme = { headFontFace: SERIF, bodyFontFace: SANS };

const T = (s, text, o) => s.addText(text, Object.assign({ fontFace: SANS, fontSize: 11, color: BODY, margin: 0, isTextBox: true, valign: "top" }, o));
const mono = (s, text, o) => T(s, text, Object.assign({ fontFace: MONO, fontSize: 9, color: GRAPH, charSpacing: 1 }, o));
const hair = (s, x, y, w) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: HAIR, width: 0.75 } });
const dot = (s, x, y, d, fill, line) => s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: fill ? { color: fill } : { type: "none" }, line: { color: line || fill, width: 1 } });
const img = (s, f, x, y, w, h) => s.addImage({ path: PL(f), x, y, w, h });

let n = 0;
function plate(section, presenter, title, notes) {
  const s = pres.addSlide(); n++;
  s.background = { color: "FFFFFF" };
  mono(s, [{ text: `${String(n).padStart(2, "0")} / ${TOTAL}`, options: { color: INK, bold: true } }, { text: "   " + section, options: {} }], { x: 0.55, y: 0.3, w: 5.5, h: 0.2 });
  if (presenter) mono(s, "PRESENTER — " + presenter.toUpperCase(), { x: 5.2, y: 0.3, w: 4.25, h: 0.2, align: "right" });
  T(s, title, { x: 0.55, y: 0.56, w: 8.9, h: 0.55, fontFace: SERIF, fontSize: 24, color: INK, valign: "middle" });
  mono(s, "FRAUDFORGE · ISE 308 · FALL 2026", { x: 0.55, y: 5.3, w: 4, h: 0.18, fontSize: 7 });
  mono(s, "FINAL PRESENTATION", { x: 5.45, y: 5.3, w: 4, h: 0.18, fontSize: 7, align: "right" });
  if (notes) s.addNotes(notes);
  return s;
}
// key / value ledger rows
function ledger(s, rows, x, y, w, kw, rowH = 0.3, valSize = 10) {
  rows.forEach(([k, v], i) => {
    const yy = y + i * rowH;
    hair(s, x, yy, w);
    mono(s, k, { x, y: yy + 0.07, w: kw, h: rowH - 0.08, fontSize: 9 });
    T(s, v, { x: x + kw, y: yy + 0.06, w: w - kw, h: rowH - 0.08, fontSize: valSize, color: INK });
  });
  hair(s, x, y + rows.length * rowH, w);
}
// big number with label
function figure(s, num, label, x, y, w, color, size = 34) {
  T(s, num, { x, y, w, h: size / 60, fontFace: SERIF, fontSize: size, color: color || INK });
  mono(s, label, { x, y: y + size / 60 + 0.04, w, h: 0.4, fontSize: 9 });
}
const chartBase = () => ({
  catAxisLabelColor: GRAPH, valAxisLabelColor: GRAPH, catAxisLabelFontSize: 9, valAxisLabelFontSize: 8,
  catAxisLabelFontFace: MONO, valAxisLabelFontFace: MONO, valGridLine: { color: HAIR, size: 0.5 }, catGridLine: { style: "none" },
  catAxisLineShow: true, catAxisLineColor: GRAPH, valAxisLineShow: false, showTitle: false,
  dataLabelFontFace: MONO, dataLabelFontSize: 8, dataLabelColor: INK, dataLabelFormatCode: "0.000", valAxisLabelFormatCode: "0.00",
});


const A = ["1", "5", "20", "100", "balanced"], AX = ["×1", "×5", "×20", "×100", "BALANCED"], ME = "Mehmet Emir Öcal", AS = "Asaf Ömer Fendoğlu", MP = "Mert Palacios Bojalil", SC = "Sinan Cura";
const ser = (name, m) => ({ name, labels: AX, values: A.map(a => +R(m, a).auprc.toFixed(3)) });
const pic = (s, f, x, y, w, h, alt) => s.addImage({ path: FG(f), x, y, w, h, altText: alt });
const P = (s, t, x, y, w, h, o) => T(s, t, Object.assign({ x, y, w, h, fontSize: 13, color: BODY, paraSpaceAfter: 7 }, o));
const v = R("VAE", "20"), c = R("Copies", "20"), sm = R("SMOTE", "20"), w = R("WGAN-GP-long", "20"), pc = x => Math.round(100 * x) + "%";
const bars = (s, series, colors, o) => { P(s, "AUPRC, mean of 10 seeds. Axis starts at 0.74.", 0.55, 4.98, 5.8, 0.2, { fontSize: 10, color: GRAPH }); s.addChart(pres.charts.BAR, series, Object.assign(chartBase(), { barDir: "col", chartColors: colors, valAxisMinVal: 0.74, valAxisMaxVal: 0.82, valAxisMajorUnit: 0.02, showValue: true, dataLabelPosition: "outEnd", showLegend: series.length > 1, legendPos: "t", legendFontFace: SANS, legendFontSize: 11, legendColor: INK, barGapWidthPct: 60 }, o)); };
{ // 1
  const s = pres.addSlide(); n++; s.background = { color: "FFFFFF" };
  s.addImage({ path: PH("chip.jpg"), x: 6.1, y: 0, w: 3.9, h: 5.625, altText: "Close-up of a payment card chip" });
  mono(s, "ISE 308 · FALL 2026 · FINAL PRESENTATION", { x: 0.55, y: 0.45, w: 5.3, h: 0.2 });
  T(s, "FraudForge", { x: 0.55, y: 1.0, w: 5.4, h: 1.0, fontFace: SERIF, fontSize: 54, color: INK });
  T(s, "Can synthetic fraud teach a detector to catch more real fraud?", { x: 0.55, y: 2.05, w: 5.2, h: 0.75, fontFace: SERIF, fontSize: 18, italic: true });
  ledger(s, [["DATA · SMOTE", ME], ["GANS", AS], ["VAE · CTGAN", MP], ["EVALUATION · DEMO", SC]], 0.55, 3.2, 5.0, 1.9, 0.34, 12);
  mono(s, "PHOTO: KUHNMI, CC BY 2.0, VIA WIKIMEDIA COMMONS", { x: 0.55, y: 5.2, w: 5.2, h: 0.16, fontSize: 6.5 });
  s.addNotes("One sentence each: who we are and the question.");
}
{ // 2
  const s = plate("THE SHORT ANSWER", ME, "Synthetic fraud helps, but so do plain copies of real fraud", "Say the result first. Real only 0.752, VAE 0.808. Then the twist: repeating the 417 real frauds gives 0.810. The rest of the talk explains how we got here.");
  [[f3(r0.auprc), "REAL DATA ONLY", GRAPH], [f3(v.auprc), "+ SYNTHETIC FRAUD FROM A VAE", COBALT], [f3(c.auprc), "+ PLAIN COPIES OF REAL FRAUD", RED]].forEach(([a, b, k], i) => { T(s, a, { x: 0.55 + i * 3.05, y: 1.5, w: 2.9, h: 0.9, fontFace: SERIF, fontSize: 54, color: k }); mono(s, b, { x: 0.55 + i * 3.05, y: 2.5, w: 2.8, h: 0.4, color: INK }); });
  P(s, "AUPRC on 56,962 real test transactions, ×20 added fraud, mean of 10 seeds.", 0.55, 3.1, 8.9, 0.3, { fontSize: 11, color: GRAPH });
  P(s, "Most of the gain comes from giving fraud more weight in training. A good generator adds something extra only when we add very little data.", 0.55, 3.65, 8.6, 0.9, { fontFace: SERIF, fontSize: 18, color: INK });
}
{ // 3
  const s = plate("DATA AND PROTOCOL", ME, "We train on the past and test on the future", "Every choice, like the amount, was made on a validation split inside the training period. The test set was not used to choose anything.");
  s.addImage({ path: PL("time_split.png"), x: 0.45, y: 1.3, w: 5.4, h: 2.7, altText: "Transactions and frauds per hour with the split" });
  P(s, "Grey: transactions per hour. Red: frauds per hour. Dashed: train/test split.", 0.55, 4.1, 5.2, 0.4, { fontSize: 11, color: GRAPH });
  ledger(s, [["TRAIN", "227,845 rows, 417 frauds"], ["TEST", "56,962 rows, 75 frauds"], ["DETECTOR", "Same XGBoost every time"], ["AMOUNTS", "×1, ×5, ×20, ×100, balanced"], ["RUNS", "460 (10 seeds each)"], ["CHOICES", "Made on a validation split"], ["INTERVALS", "95%, paired bootstrap"]], 6.1, 1.4, 3.35, 1.05, 0.42, 11);
}
{ // 4
  const s = plate("SMOTE AND THE CONTROL", ME, "Beyond ×5, SMOTE falls behind simply repeating real fraud", "The control repeats real frauds at random. It adds no new information. We added it after seeing that even bad generators helped.");
  bars(s, [ser("SMOTE", "SMOTE"), ser("Plain copies", "Copies")], [INK, RED], { x: 0.4, y: 1.25, w: 6.0, h: 3.7 });
  P(s, [{ text: "Why a control?", options: { bold: true, color: INK, breakLine: true } }, { text: "Even our first CTGAN helped, and its samples look nothing like fraud. So realism could not be the reason.", options: { breakLine: true } }, { text: "What it shows", options: { bold: true, color: INK, breakLine: true } }, { text: `At ×20 SMOTE is ${sg(sm.d_copies)} against copies (95% interval ${ci(sm, "d_copies")}).` }], 6.65, 1.5, 2.8, 3.2);
}
{ // 5
  const s = plate("CONDITIONAL GAN", AS, "WGAN-GP fixed the mode collapse we found in November", "Coverage: share of real frauds that have a synthetic fraud in their own neighbourhood. First cGAN 14 percent, minibatch discrimination 54, WGAN-GP 76. The VAE reaches 80. WGAN-GP replaces the discriminator's yes/no with a distance, and the gradient penalty keeps it smooth.");
  pic(s, "collapse.png", 0.4, 1.3, 5.5, 3.6, "Feature densities of three GAN versions against real fraud");
  mono(s, "SHARE OF REAL FRAUD COVERED", { x: 6.3, y: 1.4, w: 3.2, h: 0.2, color: INK, bold: true });
  [["FIRST cGAN", "cGAN"], ["+ MINIBATCH", "cGAN-MBD"], ["WGAN-GP", "WGAN-GP-long"]].forEach(([l, k], i) => { const y = 1.75 + i * 0.75; T(s, pc(Q[k].coverage), { x: 6.3, y, w: 1.3, h: 0.55, fontFace: SERIF, fontSize: 32, color: i === 2 ? COBALT : INK }); mono(s, l, { x: 7.65, y: y + 0.2, w: 1.8, h: 0.2 }); });
  P(s, "Red: real fraud. Blue: generated fraud. The first model piled its fraud into one narrow peak. WGAN-GP follows the real shape.", 6.3, 4.05, 3.15, 1.0, { fontSize: 12 });
}
{ // 6
  const s = plate("CONDITIONAL GAN", AS, "Better fraud gave a slightly better detector on average", "First cGAN against WGAN-GP. WGAN-GP has the higher mean at every amount; at x5 and x20 the interval of that difference includes zero. Against plain copies it is clearly better only at x1.");
  bars(s, [ser("First cGAN", "cGAN"), ser("WGAN-GP", "WGAN-GP-long")], [SOFT, COBALT], { x: 0.4, y: 1.25, w: 6.0, h: 3.7 });
  figure(s, sg(w.d_real), "WGAN-GP ×20 VS REAL DATA ONLY", 6.7, 1.4, 2.8, COBALT, 30); P(s, ci(w, "d_real"), 6.7, 2.3, 2.8, 0.25, { fontSize: 11, color: GRAPH });
  figure(s, sg(w.d_copies), "WGAN-GP ×20 VS PLAIN COPIES", 6.7, 2.75, 2.8, INK, 30); P(s, ci(w, "d_copies"), 6.7, 3.65, 2.8, 0.25, { fontSize: 11, color: GRAPH });
  P(s, `With only ×1, WGAN-GP beats copies by ${sg(R("WGAN-GP-long", "1").d_copies)}.`, 6.7, 4.15, 2.75, 0.7);
}
{ // 7
  const s = plate("VAE", MP, "The VAE is our best generator, slightly ahead of SMOTE", "VAE x20 was chosen on the validation split before we looked at the test set. The interval against SMOTE only just excludes zero, so call it a small, not a big, advantage.");
  bars(s, [ser("SMOTE", "SMOTE"), ser("VAE", "VAE")], [INK, COBALT], { x: 0.4, y: 1.25, w: 6.0, h: 3.7 });
  figure(s, sg(v.d_smote), "VAE ×20 VS SMOTE ×20", 6.7, 1.4, 2.8, COBALT, 30); P(s, ci(v, "d_smote"), 6.7, 2.2, 2.8, 0.25, { fontSize: 11, color: GRAPH });
  P(s, [{ text: `Covers ${pc(Q.VAE.coverage)} of real fraud, with no near-copies.`, options: { bullet: true, breakLine: true } }, { text: `More data costs precision: false alarms go from ${R("VAE", "5").false_alarms.toFixed(0)} at ×5 to ${R("VAE", "balanced").false_alarms.toFixed(0)} when balanced.`, options: { bullet: true } }], 6.7, 2.85, 2.8, 1.9);
}
{ // 8
  const s = plate("CTGAN", MP, "Longer training improved CTGAN, but it still misses real fraud", "Distance: median distance from a synthetic fraud to the closest real one. A new real fraud is 5.3 away. CTGAN learns single columns well but not how they move together.");
  const H = { bold: true, color: INK, fontSize: 11, border: [{ type: "none" }, { type: "none" }, { type: "solid", color: INK, pt: 1 }, { type: "none" }] }, B = { fontSize: 13, color: INK, border: [{ type: "none" }, { type: "none" }, { type: "solid", color: HAIR, pt: 0.75 }, { type: "none" }] };
  s.addTable([["Version", "AUPRC ×20", "Distance", "KS gap", "Coverage"].map(t => ({ text: t, options: H })), ...[["First version (fraud only, 300 epochs)", "CTGAN"], ["Ten times longer (3,000 epochs)", "CTGAN-3000"], ["Two classes, then ask for fraud", "CTGAN-2c-long"], ["For comparison: VAE", "VAE"]].map(([l, k]) => [l, f3(R(k, "20").auprc), Q[k].distance.toFixed(1), Q[k].ks.toFixed(2), pc(Q[k].coverage)].map(t => ({ text: t, options: B })))], { x: 0.55, y: 1.45, w: 8.9, colW: [3.9, 1.3, 1.25, 1.2, 1.25], rowH: 0.42, fontFace: SANS, valign: "middle", margin: 0.05 });
  P(s, "It scores about like SMOTE although it covers almost no real fraud. Useful and realistic are not the same thing here.", 0.55, 4.0, 8.6, 0.8, { fontFace: SERIF, fontSize: 18, color: INK });
}
{ // 9
  const s = plate("ALL METHODS", SC, "From ×5 on, nothing clearly beats plain copies", "Mean of 10 seeds. The axis starts near 0.75. Red is plain copies.");
  pic(s, "key_deck.png", 0.4, 1.2, 6.55, 3.7, "AUPRC by method and amount");
  P(s, [{ text: "×1: ", options: { bold: true, color: INK } }, { text: "VAE and WGAN-GP lead.", options: { breakLine: true } }, { text: "×5 to ×100: ", options: { bold: true, color: INK } }, { text: "copies, VAE and WGAN-GP are level.", options: { breakLine: true } }, { text: "Balanced: ", options: { bold: true, color: INK } }, { text: "no gain, more false alarms." }], 7.15, 1.5, 2.3, 3.0);
}
{ // 10
  const s = plate("THE CONTROL, WITH INTERVALS", SC, "Generated fraud beats copies only when we add very little", "Each bar is a 95 percent paired bootstrap interval. Above zero: better than copying at the same amount. We did not correct for the number of comparisons, and x1 was not our pre-selected setting, so this needs confirmation.");
  pic(s, "vs_copies.png", 0.45, 1.3, 9.0, 2.76, "Difference to plain copies with intervals");
  P(s, "Dashed line: plain copies at the same amount. Bars: 95% intervals over test transactions and seeds. A bar that crosses the line is not a clear difference.", 0.55, 4.25, 8.8, 0.6, { fontSize: 12 });
}
{ // 11
  const s = plate("QUALITY", SC, "VAE and WGAN-GP make new fraud that looks real", "SMOTE sits on top of real fraud. The 3 percent near-copies come from repeated rows in the dataset.");
  pic(s, "pca.png", 0.45, 1.25, 7.0, 3.6, "PCA of real and synthetic fraud per generator");
  P(s, [{ text: "Red: real fraud", options: { color: RED, bold: true, breakLine: true } }, { text: "Blue: synthetic fraud", options: { color: COBALT, bold: true, breakLine: true } }, { text: "Two main directions of real fraud (PCA).", options: { breakLine: true } }, { text: "No generator except SMOTE made near-copies." }], 7.65, 1.5, 1.85, 3.0, { fontSize: 12 });
}
{ // 12
  const s = plate("LIVE DEMO", SC, "FraudForge: pick a generator, train, and see what changes", "Demo script, 2 minutes. 1) Start on VAE x20, read AUPRC and frauds caught. 2) Move the alarm threshold. 3) Choose Plain copies, press Train detector: about the same result. 4) Choose the first cGAN, open 'Is the fraud realistic?' and show the narrow peak on V14; then WGAN-GP. 5) Case by case: the newly caught frauds. Stay on x20 for the cGANs; do not open 'cGAN (first version)' or 'cGAN + minibatch' at Balanced until the team has retested them. Live numbers can differ a little from the slides on another computer. Start command: streamlit run app.py in the demo folder. If it fails, this screenshot is the backup.");
  pic(s, "demo_detection.jpg", 0.5, 1.25, 4.95, 3.91, "Screenshot of the demo");
  ledger(s, [["1", "Train VAE ×20 live, about one second"], ["2", "Move the alarm threshold"], ["3", "Switch to plain copies and compare"], ["4", "See the first cGAN's collapse on V14"], ["5", "Find the newly caught frauds"]], 5.8, 1.5, 3.65, 0.4, 0.5, 13);
}
{ // 13
  const s = plate("WHAT WE GOT WRONG, AND LIMITS", SC, "Three things we said in November were wrong", "Be open about these. Two came out with more seeds, the near-copies when we checked the data for repeated rows.");
  ledger(s, [["REAL ONLY", `0.785 with 3 seeds became ${f3(r0.auprc)} with 10`], ["NEAR-COPIES", "SMOTE's 3% come from repeated rows in the data, not from SMOTE"], ["PRECISION", "Highest for real data only, not for the cGAN"]], 0.55, 1.4, 8.9, 1.7, 0.45, 13);
  mono(s, "LIMITS", { x: 0.55, y: 3.1, w: 3, h: 0.2, color: INK, bold: true });
  P(s, ["Only 75 test frauds, so all intervals are wide.", "Two days of data from one source.", "XGBoost was kept fixed. We did not test class weights directly.", "The control was added after we saw the first test results."].map((t, i, a) => ({ text: t, options: { bullet: true, breakLine: i < a.length - 1 } })), 0.55, 3.4, 8.9, 1.6);
}
{ // 14
  const s = plate("CONCLUSION", "", "Try reweighting first. Use a generator only if it beats that", "Close with the three answers, then questions.");
  ledger(s, [["Q1", "GAN and VAE against SMOTE: the VAE is slightly better, WGAN-GP is not clearly better"], ["Q2", "How much: 5 to 20 per real fraud. More brings false alarms"], ["Q3", "Real without copying: yes for the VAE and WGAN-GP, no for CTGAN"]], 0.55, 1.5, 8.9, 0.6, 0.55, 14);
  T(s, "Thank you. Questions?", { x: 0.55, y: 4.0, w: 8.9, h: 0.6, fontFace: SERIF, italic: true, fontSize: 28, color: INK });
}
pres.writeFile({ fileName: path.join(__dirname, "..", "FraudForge_Final_Presentation.pptx") }).then(() => console.log("wrote", n));
