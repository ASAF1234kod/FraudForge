"""Merge result slides from the progress deck (B) into the 15-slide FraudForge deck (A).
usage: python merge.py A_dir B_dir   (both unpacked; A is modified in place)"""
import os, re, shutil, sys

A, B = sys.argv[1], sys.argv[2]
P = lambda d, *x: os.path.join(d, "ppt", *x)
CT = os.path.join(A, "[Content_Types].xml")
ct = open(CT).read()
prels_p = P(A, "_rels", "presentation.xml.rels"); prels = open(prels_p).read()
pres_p = P(A, "presentation.xml"); pres = open(pres_p).read()

next_slide = 1 + max(int(n[5:-4]) for n in os.listdir(P(A, "slides")) if n.endswith(".xml"))
next_notes = 1 + max(int(n[10:-4]) for n in os.listdir(P(A, "notesSlides")) if n.endswith(".xml"))
next_rid = 1 + max(int(x) for x in re.findall(r'Id="rId(\d+)"', prels))
next_sid = 1 + max(int(x) for x in re.findall(r'<p:sldId id="(\d+)"', pres))
os.makedirs(P(A, "charts", "_rels"), exist_ok=True); os.makedirs(P(A, "embeddings"), exist_ok=True)
chart_no = 1

new_ids = {}   # B slide number -> new sldId element
for b in range(2, 13):   # B slides 2..12 = all content slides
    a = next_slide; next_slide += 1
    xml = open(P(B, "slides", f"slide{b}.xml")).read()
    rels = open(P(B, "slides", "_rels", f"slide{b}.xml.rels")).read()
    # charts
    for tgt in re.findall(r'Target="/ppt/charts/(chart\d+\.xml)"', rels):
        new = f"chart{chart_no}.xml"; chart_no += 1
        shutil.copy(P(B, "charts", tgt), P(A, "charts", new))
        crel = open(P(B, "charts", "_rels", tgt + ".rels")).read()
        emb = re.search(r'embeddings/([^"]+)', crel).group(1)
        newemb = f"Microsoft_Excel_Worksheet_ff{new[5:-4]}.xlsx"
        shutil.copy(P(B, "embeddings", emb), P(A, "embeddings", newemb))
        open(P(A, "charts", "_rels", new + ".rels"), "w").write(crel.replace(emb, newemb))
        rels = rels.replace(f"/ppt/charts/{tgt}", f"/ppt/charts/{new}")
        ct = ct.replace("</Types>", f'<Override PartName="/ppt/charts/{new}" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/></Types>')
    # layout -> A's content layout
    rels = re.sub(r'slideLayouts/slideLayout\d+\.xml', 'slideLayouts/slideLayout4.xml', rels)
    # notes
    m = re.search(r'notesSlides/notesSlide(\d+)\.xml', rels)
    if m:
        nn = next_notes; next_notes += 1
        nxml = open(P(B, "notesSlides", f"notesSlide{m.group(1)}.xml")).read()
        open(P(A, "notesSlides", f"notesSlide{nn}.xml"), "w").write(nxml)
        open(P(A, "notesSlides", "_rels", f"notesSlide{nn}.xml.rels"), "w").write(
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="../notesMasters/notesMaster1.xml"/>'
            f'<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="../slides/slide{a}.xml"/></Relationships>')
        rels = rels.replace(m.group(0), f"notesSlides/notesSlide{nn}.xml")
        ct = ct.replace("</Types>", f'<Override PartName="/ppt/notesSlides/notesSlide{nn}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/></Types>')
    # A's layout already draws the footer; drop B's own footer text box to avoid a doubled footer
    xml = re.sub(r"<p:sp>(?:(?!</p:sp>).)*?Progress report</a:t>.*?</p:sp>", "", xml, count=1, flags=re.S)
    open(P(A, "slides", f"slide{a}.xml"), "w").write(xml)
    open(P(A, "slides", "_rels", f"slide{a}.xml.rels"), "w").write(rels)
    ct = ct.replace("</Types>", f'<Override PartName="/ppt/slides/slide{a}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/></Types>')
    rid = f"rId{next_rid}"; next_rid += 1
    prels = prels.replace("</Relationships>", f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide{a}.xml"/></Relationships>')
    new_ids[b] = (f'<p:sldId id="{next_sid}" r:id="{rid}"/>', a); next_sid += 1

# existing A slides: map slide number -> sldId element
old = {}
for sid, rid in re.findall(r'<p:sldId id="(\d+)" r:id="(rId\d+)"/>', pres):
    tgt = re.search(rf'Id="{rid}"[^>]*Target="slides/slide(\d+)\.xml"', prels) or re.search(rf'Target="slides/slide(\d+)\.xml"[^>]*Id="{rid}"', prels)
    old[int(tgt.group(1))] = (f'<p:sldId id="{sid}" r:id="{rid}"/>', int(tgt.group(1)))

# final order: ("A", n) = original slide, ("B", n) = result slide
ORDER = [("A", 1), ("B", 2),
         ("A", 2), ("A", 3), ("B", 3), ("A", 4), ("B", 4),
         ("A", 5), ("A", 6), ("A", 7), ("B", 5), ("B", 6),
         ("A", 8), ("B", 7), ("A", 9), ("B", 8),
         ("A", 11), ("B", 9), ("B", 10), ("B", 11), ("A", 12), ("B", 12),
         ("A", 14), ("A", 15)]
lst = "".join((old[n] if s == "A" else new_ids[n])[0] for s, n in ORDER)
pres = re.sub(r"<p:sldIdLst>.*?</p:sldIdLst>", f"<p:sldIdLst>{lst}</p:sldIdLst>", pres, flags=re.S)
open(pres_p, "w").write(pres); open(prels_p, "w").write(prels); open(CT, "w").write(ct)

# renumber the page-number text box on each slide (last purely numeric run)
for pos, (s, n) in enumerate(ORDER, start=1):
    f = (old[n] if s == "A" else new_ids[n])[1]
    fp = P(A, "slides", f"slide{f}.xml"); x = open(fp).read()
    # A slides: page number is the last numeric run; B slides: the first run equal to its old number
    hits = list(re.finditer(r"<a:t>(\d{1,2})</a:t>", x)) if s == "A" else list(re.finditer(rf"<a:t>{n}</a:t>", x))[:1]
    if hits:
        h = hits[-1]
        x = x[:h.start()] + f"<a:t>{pos}</a:t>" + x[h.end():]
        open(fp, "w").write(x)
print("slides in deck:", len(ORDER))
