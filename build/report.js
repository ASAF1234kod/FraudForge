// FraudForge progress report (.docx), same look as the proposal: A4, Times New Roman 11 pt.
const fs = require("fs"), path = require("path");
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, AlignmentType, WidthType,
  BorderStyle, ShadingType, LevelFormat, HeadingLevel } = require("docx");
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "data.json")));
const S = D.summary, M = D.meta, Q = M.quality;
const get = (m, k) => S.find(r => r.method === m && r.mult === k);
const f3 = x => x.toFixed(3);
const base = get("Real only", 0);
const FIG = path.join(__dirname, "..", "results", "fig");

const F = "Times New Roman";
const p = (runs, o = {}) => new Paragraph(Object.assign({ spacing: { after: 100, line: 264 }, children: (Array.isArray(runs) ? runs : [runs]).map(r => typeof r === "string" ? new TextRun(r) : r) }, o));
const b = t => new TextRun({ text: t, bold: true });
const i = t => new TextRun({ text: t, italics: true });
const h1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const h2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const bullet = (runs) => p(runs, { numbering: { reference: "bul", level: 0 }, spacing: { after: 40, line: 264 } });
const num = (runs, ref) => p(runs, { numbering: { reference: ref, level: 0 }, spacing: { after: 40, line: 264 } });
const caption = t => p([i(t)], { alignment: AlignmentType.CENTER, spacing: { before: 60, after: 160 } });
const PLATES = path.join(__dirname, "..", "design", "plates");
const imgP = (file, w, h) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120 }, keepNext: true, children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(PLATES, file)), transformation: { width: w, height: h } })] });
const img = (file, w, h) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120 }, keepNext: true, children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(FIG, file)), transformation: { width: w, height: h } })] });

const W = 9746; // text width (11906 - 2*1080)
const border = { style: BorderStyle.SINGLE, size: 4, color: "999999" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(widths, rows, left = false, headShade = "E7E6E6") {
  return new Table({
    width: { size: widths.reduce((a, c) => a + c, 0), type: WidthType.DXA }, columnWidths: widths,
    rows: rows.map((r, ri) => new TableRow({
      tableHeader: ri === 0,
      children: r.map((c, ci) => new TableCell({
        borders, width: { size: widths[ci], type: WidthType.DXA }, margins: { top: 40, bottom: 40, left: 90, right: 90 },
        shading: ri === 0 ? { fill: headShade, type: ShadingType.CLEAR, color: "auto" } : (c.shade ? { fill: c.shade, type: ShadingType.CLEAR, color: "auto" } : undefined),
        children: [new Paragraph({ alignment: (ci === 0 || left) ? AlignmentType.LEFT : AlignmentType.CENTER, spacing: { after: 0 }, keepNext: true,
          children: [new TextRun({ text: c.t !== undefined ? c.t : c, bold: ri === 0 || (typeof c === "object" && !!c.bold), size: 20 })] })],
      })),
    })),
  });
}

// ---------------- results table rows
const resRows = [["Training data", "Synthetic frauds added", "AUPRC (mean ± sd)", "Recall @0.5", "Precision @0.5"]];
const order = [["Real only", 0], ["SMOTE", 1], ["SMOTE", 5], ["SMOTE", 20], ["cGAN", 1], ["cGAN", 5], ["cGAN", 20], ["VAE", 1], ["VAE", 5], ["VAE", 20], ["CTGAN", 1], ["CTGAN", 5], ["CTGAN", 20]];
const best = Math.max(...S.map(r => r.auprc_mean));
order.forEach(([m, k]) => {
  const r = get(m, k); const hi = r.auprc_mean === best ? "DEEAF6" : undefined;
  resRows.push([{ t: m === "Real only" ? "Real only" : `Real + ${m} ×${k}`, bold: m === "Real only", shade: hi }, { t: (k * 417).toLocaleString("en-US"), shade: hi },
    { t: `${f3(r.auprc_mean)} ± ${f3(r.auprc_std)}`, bold: !!hi, shade: hi }, { t: f3(r.recall_mean), shade: hi }, { t: f3(r.precision_mean), shade: hi }]);
});
const qRows = [["Generator (×5)", "Median distance to nearest real train fraud", "Near-exact copies (distance < 0.001)", "Mean KS statistic over 30 features"]];
["SMOTE", "cGAN", "VAE", "CTGAN"].forEach(m => qRows.push([{ t: m, bold: true }, Q[m].dcr_median.toFixed(2), (Q[m].dcr_copies * 100).toFixed(1) + " %", Q[m].ks_mean.toFixed(2)]));
qRows.push([{ t: "Real test fraud (reference)" }, M.dcr_reference_real_test_fraud.toFixed(2), "–", "–"]);

const statusRows = [["Area (owner)", "Planned in proposal", "Status now"],
  ["Data and baseline (Mehmet Emir Öcal)", "Time split, scaling, XGBoost on real data, SMOTE, results table", "Done"],
  ["Conditional GAN (Asaf Ömer Fendoğlu)", "Train cGAN, generate fraud, test with XGBoost", "First version done"],
  ["VAE and CTGAN (Mert Palacios Bojalil)", "Train VAE and CTGAN, generate fraud, test with XGBoost", "First versions done"],
  ["Evaluation and demo (Sinan Cura)", "Quality and distance checks (from Nov 25), demo app (from Dec 16)", "First quality check done; demo not started"]];

const children = [
  p("ISE 308 Artificial Intelligence and Expert Systems – Group Project Progress Report", { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
  p("Istanbul Technical University, Fall 2026  |  Track: Generative AI", { alignment: AlignmentType.CENTER, spacing: { after: 60 } }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: "FraudForge", bold: true, size: 36 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: "Using GANs and VAEs to Generate Synthetic Fraud Data for Credit Card Fraud Detection", bold: true, size: 26 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: "000000", space: 4 } },
    children: [new TextRun("Group members: Mehmet Emir Öcal, Sinan Cura, Asaf Ömer Fendoğlu, Mert Palacios Bojalil")] }),

  h1("1. Summary"),
  p(["The full pipeline from our proposal now runs end to end: time-based split and scaling, an XGBoost baseline, and synthetic fraud from four generators (SMOTE, conditional GAN, VAE and CTGAN), each tested at three amounts and with three random seeds. ",
    "The main result so far: ", b(`adding VAE samples gave the best AUPRC, ${f3(get("VAE", 20).auprc_mean)}, against ${f3(base.auprc_mean)} for real data only and ${f3(get("SMOTE", 20).auprc_mean)} for SMOTE`),
    ". The conditional GAN reached the level of SMOTE but did not beat it. Its training losses looked balanced, but its samples show a partial mode collapse. CTGAN did not help yet. At 80% precision, adding VAE or cGAN data raised the number of caught test frauds from 55 to 58 of 75 (seed 0). These are first results: the test set has only 75 frauds, so differences of about 0.01 AUPRC are close to the seed-to-seed noise."]),

  h1("2. Work Completed"),
  p("Table 1 compares what the proposal planned up to this report with where each part is now."),
  table([2900, 4100, 2746], statusRows, true),
  caption("Table 1. Planned work and current status."),
  h2("2.1 Data preparation"),
  p(["We sorted the 284,807 transactions by time and used the oldest 80% for training and the newest 20% for testing. The training part has 227,845 transactions with ",
    b(`${M.info.fraud_train} frauds`), " (0.18%). The test part has 56,962 transactions with ", b(`${M.info.fraud_test} frauds`),
    " (0.13%). Features are V1–V28, log(1 + Amount) and the hour of the day. We replaced the raw Time column with the hour, because the test period starts after all training times, so raw Time could not carry over. A StandardScaler is fitted on the training part only and applied to the test set and to every generator's output."]),
  imgP("time_split.png", 440, 220),
  caption("Figure 1. Transactions (top) and frauds (bottom) per hour over the two days. The dashed line is the train/test split at t = 145,248 s."),
  p("Figure 1 shows that fraud comes in bursts: hours 11 and 26 alone hold 79 of the 492 frauds. The test period has a lower fraud rate than training (0.13% vs 0.18%), so a time split is a harder and more realistic test than a random split."),
  h2("2.2 Detector and baseline"),
  p("Every method uses the same XGBoost classifier [7] (300 trees, depth 6, learning rate 0.1, subsample 0.8). Only the training data changes. We measure AUPRC on the real test set as the main metric [8], and also recall and precision at a 0.5 threshold. Each setting is repeated with seeds 0, 1 and 2. The seed changes both the generator and XGBoost."),
  h2("2.3 Generators"),
  bullet([b("SMOTE [1]: "), "imbalanced-learn, k = 5 neighbours, new points only between training frauds."]),
  bullet([b("Conditional GAN [3]: "), "generator and discriminator are MLPs with two hidden layers of 256 units. The label is given to both networks. Training uses all 417 training frauds plus 20,000 random normal transactions, and each batch of 128 is half fraud and half normal. Adam (lr 2·10⁻⁴), 4,000 steps, label smoothing 0.9. To generate fraud, we feed label = 1."]),
  bullet([b("VAE [4]: "), "encoder and decoder are MLPs with two hidden layers of 128 units and a latent size of 8. Trained on the training frauds only for 1,500 epochs. New fraud is decoded from random latent points."]),
  bullet([b("CTGAN [5]: "), "the ctgan Python library, 300 epochs, batch size 100. Trained on the training frauds in the original (unscaled) feature space, and its samples are then scaled like real data."]),
  p("Each generator adds ×1, ×5 or ×20 the number of real training frauds (417, 2,085 or 8,340 rows). All four generators train in under 30 seconds each on a laptop CPU. The whole experiment (36 synthetic settings + 3 baselines) takes about 2.5 minutes."),

  h1("3. First Results"),
  p("Table 2 shows the detector results, and Figure 2 shows how AUPRC changes with the amount of synthetic data."),
  table([2700, 1700, 1950, 1700, 1696], resRows),
  caption("Table 2. XGBoost on the real test set (56,962 transactions, 75 frauds); mean of 3 seeds. Best AUPRC highlighted."),
  img("auprc_vs_amount.png", 500, 281),
  caption("Figure 2. AUPRC versus amount of synthetic fraud. Error bars show one standard deviation over the 3 seeds; the dashed line is real data only."),
  p([b("SMOTE"), ` raised AUPRC only a little (${f3(base.auprc_mean)} → ${f3(get("SMOTE", 20).auprc_mean)}), but it made the results much more stable across seeds (sd ${f3(get("SMOTE", 20).auprc_std)} versus ${f3(base.auprc_std)}).`]),
  p([b("VAE"), ` was the best method at every amount, and in each of the 3 seeds it scored higher than SMOTE at the same amount (all on the same test set). AUPRC still rose at ×20 (${f3(get("VAE", 20).auprc_mean)}), and recall reached ${f3(get("VAE", 5).recall_mean)} at ×5, the highest of all settings.`]),
  p([b("Conditional GAN"), ` was below SMOTE at ×1 but matched it at ×5 and ×20 (${f3(get("cGAN", 20).auprc_mean)} at ×20). It had the highest precision (${f3(get("cGAN", 20).precision_mean)} at ×20), so it adds few false alarms.`]),
  p([b("CTGAN"), ` stayed at or below the real-only baseline (best ${f3(get("CTGAN", 5).auprc_mean)} at ×5) and was the least stable, with single runs between 0.745 and 0.803.`]),
  imgP("pr_plate.png", 330, 240),
  caption("Figure 3. Precision–recall curves on the real test set (seed 0, ×5 synthetic data). AP = average precision (AUPRC)."),
  p("The curves separate only between recall 0.70 and 0.85, which is where each extra caught fraud matters. At a fixed precision of 80%, the model trained on real data only catches 55 of the 75 test frauds; with SMOTE or CTGAN data it catches 57, and with VAE or cGAN data 58. That is a 4-point gain in recall at the same precision (seed 0, ×5)."),

  h2("3.1 How the generators trained"),
  imgP("cgan_losses.png", 400, 217),
  caption("Figure 4. Conditional GAN losses for one batch every 100 steps (seed 0). Dotted line: ln 4 ≈ 1.39, the discriminator loss when it cannot tell real from fake."),
  p(["After about 1,500 steps both cGAN losses stay near ln 4, which is what a balanced GAN looks like: neither network wins. ", b("But the samples tell a different story"), " (Figure 5): on V14, V12 and V10 most cGAN fraud sits in one narrow peak, while real fraud is spread out. This is a partial mode collapse: the generator found a few kinds of fraud that fool the discriminator and keeps repeating them. It also explains why the cGAN has the highest precision: its synthetic fraud is concentrated where fraud is easy to recognise. The lesson for us is to check the samples, not only the losses."]),
  p("The VAE trained smoothly: its reconstruction error fell from about 400 to 13 within 200 epochs and ended near 7, while the KL term stayed near 12. So the latent map stays smooth instead of memorising each fraud."),

  h2("3.2 First quality check of the synthetic data"),
  p("As a first version of the planned quality checks, we measured for each synthetic sample the distance to the closest real training fraud (in the scaled 30-feature space). As a reference, we measured the same distance for each real test fraud. We also compared each feature's distribution with the real training frauds using the Kolmogorov–Smirnov (KS) statistic (0 means the same distribution)."),
  table([2300, 2650, 2400, 2396], qRows),
  caption("Table 3. Quality checks at ×5. Lower KS = closer feature distributions; distances are compared with the real reference."),
  p(["None of the neural generators produced copies of real frauds. SMOTE's points are much closer to real ones than new real frauds are (1.09 vs 5.32), and 3% of them almost overlap a real fraud, because SMOTE only draws between neighbours. ",
    "The VAE gives the best balance: its distance (5.76) is close to the real reference and its KS is low (0.09). The GANs are farther off: the cGAN's single-feature distributions do not match well (KS 0.40), and CTGAN's samples are about four times farther from real fraud than new real fraud is (20.3). This fits the detector results: the generator whose data looks most like new real fraud (the VAE) helped the most."]),
  imgP("feature_plate.png", 520, 347),
  caption("Figure 5. Density of four of the most fraud-revealing features. Red filled: real training fraud. Blue line: 2,085 synthetic frauds from each generator (seed 0, ×5)."),
  p("Figure 5 shows the same picture feature by feature. SMOTE almost traces the real shape, which is expected because it only draws between real frauds. The VAE follows the real shapes and widths, a little smoother. The cGAN puts narrow peaks at the edge of the real range, and CTGAN is shifted and too wide."),
  imgP("pca_plate.png", 640, 184),
  caption("Figure 6. Real training fraud (red) and 417 synthetic frauds (blue rings) on the first two principal components of real fraud."),
  p("Figure 6 shows this in two dimensions. SMOTE points lie on top of real fraud, the cGAN fills only one end of the real cloud, the VAE covers the real cloud and spreads a little around it, and CTGAN scatters far outside it."),

  h1("4. First Answers to the Research Questions"),
  num([b("Do GAN/VAE samples beat SMOTE? "), "So far the VAE is ahead: it scored higher than SMOTE in all 3 seeds, by 0.021 AUPRC on average at ×20. This is not yet significant, because all seeds use the same 75 test frauds; we will add bootstrap confidence intervals. The conditional GAN only matches SMOTE, and CTGAN is worse."], "rq"),
  num([b("How much synthetic data helps? "), "Up to ×20 (8,340 extra frauds), more data did not hurt SMOTE, the cGAN or the VAE. CTGAN got worse at ×20. We have not yet tested larger amounts up to a balanced training set."], "rq"),
  num([b("Does it look real without copying? "), "No copies from the VAE or the GANs. SMOTE has 3% near-copies. The VAE is closest to real data. The cGAN shows partial mode collapse and CTGAN has not learnt the fraud shape yet."], "rq"),

  h1("5. Problems and Changes from the Proposal"),
  bullet([b("Small test set. "), `There are only ${M.info.fraud_test} frauds in the test period, so one more caught fraud changes recall by 1.3 points. The real-only baseline alone ranged from 0.762 to 0.799 AUPRC across seeds. More seeds alone will not solve this, since all seeds share the same test set, so we will add bootstrap confidence intervals over the test transactions.`]),
  bullet([b("Mode collapse. "), "The cGAN losses looked healthy while its samples bunched into narrow peaks. We only saw this when we plotted the samples, so feature plots are now part of every run."]),
  bullet([b("Time feature. "), "Raw Time was replaced by hour of day (Section 2.1)."]),
  bullet([b("Software. "), "PyTorch and XGBoost crashed when loaded in the same process on macOS (both bring their own OpenMP library). We now run the generators and the detector as two separate steps that share the synthetic data through a file."]),
  bullet([b("Hardware. "), "Everything ran on a laptop CPU, which was faster than expected. Google Colab is not needed for now."]),
  bullet([b("CTGAN setup. "), "We trained CTGAN on fraud rows only. CTGAN is designed to use its conditional vector over both classes, so the current setup may not suit it. We will try that and longer training."]),

  h1("6. Plan Until the Final Report"),
  table([2100, 7646], [["Dates", "What we will do"],
    ["Nov 25 – Dec 15", "Bootstrap confidence intervals over the test set and more seeds; amounts up to a balanced training set; tune the cGAN against mode collapse (WGAN-GP [10], minibatch discrimination [11]) and train CTGAN longer and on both classes; per-feature plots and 2-D projections of real vs synthetic data; distance check for every run."],
    ["Dec 16 – final exam time", "FraudForge Streamlit demo (pick generator and amount, see PR curve, AUPRC and quality checks); final report and presentation."]], true),
  caption("Table 4. Updated plan."),

  h1("References"),
  ...[
    "[1] Chawla, N. V., Bowyer, K. W., Hall, L. O., and Kegelmeyer, W. P. (2002). SMOTE: Synthetic minority over-sampling technique. Journal of Artificial Intelligence Research, 16, 321–357.",
    "[2] Goodfellow, I. J., Pouget-Abadie, J., Mirza, M., Xu, B., Warde-Farley, D., Ozair, S., Courville, A., and Bengio, Y. (2014). Generative adversarial nets. Advances in Neural Information Processing Systems 27 (NIPS 2014).",
    "[3] Mirza, M. and Osindero, S. (2014). Conditional generative adversarial nets. arXiv:1411.1784.",
    "[4] Kingma, D. P. and Welling, M. (2013). Auto-encoding variational Bayes. arXiv:1312.6114.",
    "[5] Xu, L., Skoularidou, M., Cuesta-Infante, A., and Veeramachaneni, K. (2019). Modeling tabular data using conditional GAN. Advances in Neural Information Processing Systems 32 (NeurIPS 2019).",
    "[6] Fiore, U., De Santis, A., Perla, F., Zanetti, P., and Palmieri, F. (2019). Using generative adversarial networks for improving classification effectiveness in credit card fraud detection. Information Sciences, 479, 448–455.",
    "[7] Chen, T. and Guestrin, C. (2016). XGBoost: A scalable tree boosting system. KDD '16. https://doi.org/10.1145/2939672.2939785",
    "[8] Saito, T. and Rehmsmeier, M. (2015). The precision-recall plot is more informative than the ROC plot when evaluating binary classifiers on imbalanced datasets. PLoS ONE, 10(3), e0118432.",
    "[9] ULB Machine Learning Group. Credit Card Fraud Detection (dataset). Kaggle. https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud",
    "[10] Gulrajani, I., Ahmed, F., Arjovsky, M., Dumoulin, V., and Courville, A. (2017). Improved training of Wasserstein GANs. Advances in Neural Information Processing Systems 30 (NIPS 2017).",
    "[11] Salimans, T., Goodfellow, I., Zaremba, W., Cheung, V., Radford, A., and Chen, X. (2016). Improved techniques for training GANs. Advances in Neural Information Processing Systems 29 (NIPS 2016).",
  ].map(t => new Paragraph({ spacing: { after: 60 }, indent: { left: 360, hanging: 360 }, children: [new TextRun({ text: t, size: 20 })] })),
];
// Section 1 mentions Fiore [6]? keep reference list identical to proposal plus [10].

const doc = new Document({
  creator: "FraudForge group", title: "FraudForge progress report",
  styles: {
    default: { document: { run: { font: F, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: F, size: 24, bold: true }, paragraph: { spacing: { before: 220, after: 80 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: F, size: 22, bold: true, italics: true }, paragraph: { spacing: { before: 140, after: 60 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [
    { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
    { reference: "rq", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "Q%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 400 } } } }] },
  ] },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, right: 1080, bottom: 1000, left: 1080 } } }, children }],
});
Packer.toBuffer(doc).then(buf => { const out = path.join(__dirname, "..", "FraudForge_Progress_Report.docx"); fs.writeFileSync(out, buf); console.log("wrote", out); });
