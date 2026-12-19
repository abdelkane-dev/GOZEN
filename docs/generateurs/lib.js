// Petites briques communes aux documents client (contrat, compte rendu, fiche).
const d = require("docx");
const {
  Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, LevelFormat, Footer, Header, PageNumber, PageBreak,
} = d;

const FONT = "Arial";
const ORANGE = "D45500";
const BLANK = "______________________";

function runs(text, base = {}) {
  // **gras** dans le texte
  const out = [];
  String(text).split(/(\*\*[^*]+\*\*)/).forEach((part) => {
    if (!part) return;
    if (part.startsWith("**") && part.endsWith("**")) out.push(new TextRun({ text: part.slice(2, -2), bold: true, font: FONT, ...base }));
    else out.push(new TextRun({ text: part, font: FONT, ...base }));
  });
  return out;
}

const P = (text, opts = {}) => new Paragraph({ children: runs(text, opts.run || {}), spacing: { after: 120, line: 276 }, alignment: opts.align || AlignmentType.JUSTIFIED, ...(opts.p || {}) });
const H1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text, font: FONT })] });
const H2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text, font: FONT })] });
const H3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text, font: FONT })] });
const B = (text, level = 0) => new Paragraph({ numbering: { reference: "puces", level }, children: runs(text), spacing: { after: 60, line: 264 } });
const N = (text, ref = "nums") => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(text), spacing: { after: 60, line: 264 } });
const BR = () => new Paragraph({ children: [new PageBreak()] });
const SP = () => new Paragraph({ children: [], spacing: { after: 60 } });

const border = { style: BorderStyle.SINGLE, size: 4, color: "BFB5AC" };
const borders = { top: border, bottom: border, left: border, right: border };

function table(rows, widths, { header = true } = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map((cells, r) => new TableRow({
      cantSplit: true,
      tableHeader: header && r === 0,
      children: cells.map((c, i) => new TableCell({
        borders,
        width: { size: widths[i], type: WidthType.DXA },
        shading: header && r === 0 ? { fill: "FBEFE6", type: ShadingType.CLEAR, color: "auto" } : undefined,
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: String(c === BLANK ? "_______________" : c).split("\n").map((line) => new Paragraph({ children: runs(line, header && r === 0 ? { bold: true } : {}), spacing: { after: 40 } })),
      })),
    })),
  });
}

function styles() {
  const h = (size, color, before, after) => ({ run: { font: FONT, size, bold: true, color }, paragraph: { spacing: { before, after }, keepNext: true } });
  return {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 40, bold: true, color: ORANGE }, paragraph: { spacing: { before: 0, after: 200 }, alignment: AlignmentType.CENTER, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, ...h(28, ORANGE, 300, 140), paragraph: { spacing: { before: 300, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, ...h(24, "1D1A17", 220, 100), paragraph: { spacing: { before: 220, after: 100 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, ...h(22, "4A3F37", 160, 80), paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  };
}

function numbering() {
  const list = (ref, fmt, text) => ({ reference: ref, levels: [
    { level: 0, format: fmt, text, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } },
    { level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 280 } } } },
  ] });
  return { config: [
    list("puces", LevelFormat.BULLET, "•"),
    list("nums", LevelFormat.DECIMAL, "%1."),
    list("nums2", LevelFormat.DECIMAL, "%1."),
    list("nums3", LevelFormat.DECIMAL, "%1."),
  ] };
}

function footer(text, withInitials) {
  return new Footer({ children: [
    ...(withInitials ? [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Paraphes —  Client : ________    Prestataire : ________", font: FONT, size: 16, color: "6B6158" })] })] : []),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [
      new TextRun({ text: `${text} — page `, font: FONT, size: 16, color: "6B6158" }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: "6B6158" }),
      new TextRun({ text: " / ", font: FONT, size: 16, color: "6B6158" }),
      new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 16, color: "6B6158" }),
    ] }),
  ] });
}

const fs = require("fs");
const LOGO = fs.readFileSync(__dirname + "/logo.png");
const MARK = fs.readFileSync(__dirname + "/watermark.png");
const watermark = () => new d.ImageRun({
  type: "png", data: MARK, transformation: { width: 380, height: 346 },
  floating: {
    horizontalPosition: { relative: d.HorizontalPositionRelativeFrom.PAGE, align: d.HorizontalPositionAlign.CENTER },
    verticalPosition: { relative: d.VerticalPositionRelativeFrom.PAGE, align: d.VerticalPositionAlign.CENTER },
    behindDocument: true, layoutInCell: false, allowOverlap: true, wrap: { type: d.TextWrappingType.NONE },
  },
});
const logoRun = (width) => new d.ImageRun({ type: "png", data: LOGO, transformation: { width, height: Math.round(width * 427 / 1280) } });
const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const header = (text) => new Header({ children: [
  new Paragraph({ spacing: { before: 0, after: 0 }, children: [watermark()] }),
  new Table({
    width: { size: 9306, type: WidthType.DXA }, columnWidths: [3000, 6306],
    borders: { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB },
    rows: [new TableRow({ children: [
      new TableCell({ width: { size: 3000, type: WidthType.DXA }, borders: { top: NB, bottom: NB, left: NB, right: NB }, children: [new Paragraph({ children: [logoRun(96)] })] }),
      new TableCell({ width: { size: 6306, type: WidthType.DXA }, borders: { top: NB, bottom: NB, left: NB, right: NB }, verticalAlign: d.VerticalAlign.BOTTOM, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text, font: FONT, size: 16, color: "8A7E74" })] })] }),
    ] })],
  }),
  new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "F06A1A", space: 1 } }, spacing: { after: 120 }, children: [] }),
] });

const PAGE = { margin: { top: 1300, bottom: 1300, left: 1300, right: 1300 } }; // A4, ~2,3 cm

module.exports = { logoRun, watermark, d, P, H1, H2, H3, B, N, BR, SP, table, styles, numbering, footer, header, PAGE, FONT, ORANGE, BLANK, runs };
