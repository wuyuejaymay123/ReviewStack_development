import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
} from "docx";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse/lib/pdf-parse.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "..", "sample-resumes");
fs.mkdirSync(outDir, { recursive: true });

const alexLines = [
  "Alex Rivera",
  "alex.rivera.demo@example.com | (415) 555-0142 | Austin, TX (Remote)",
  " ",
  "Summary",
  "Customer support specialist with 3+ years helping SMB SaaS customers by email and chat.",
  "Strong written English, Zendesk workflows, and help-center article improvements.",
  " ",
  "Experience",
  "Customer Support Specialist - Northbeam Software (2023 - Present)",
  "- Handle 40-60 email/chat tickets per day for B2B SMB customers.",
  "- First response under 2 hours; troubleshoot with Zendesk and runbooks.",
  "- Maintained 96% CSAT; wrote 12 help-center articles and 8 macros.",
  " ",
  "Support Associate - Parcelly Logistics SaaS tools (2021 - 2023)",
  "- Supported SMB shippers via Freshdesk; CRM tags for contact reasons.",
  "- Handed off accounts with HubSpot context notes.",
  " ",
  "Skills",
  "- Zendesk, Freshdesk, Intercom (light), HubSpot Service",
  "- Written English for US SMB customers; basic HTML; reading API errors",
  "- Remote async communication and queue prioritization",
  " ",
  "Education",
  "B.A. Communication - State University, 2021",
];

function buildSimplePdf(lines) {
  const escape = (s) =>
    s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

  const contentLines = ["BT", "/F1 11 Tf", "14 TL", "50 750 Td"];
  lines.forEach((line, i) => {
    const t = escape(line);
    if (i === 0) contentLines.push(`(${t}) Tj`);
    else {
      contentLines.push("T*");
      contentLines.push(`(${t}) Tj`);
    }
  });
  contentLines.push("ET");
  const stream = Buffer.from(contentLines.join("\n"), "ascii");

  const parts = [];
  const add = (s) => parts.push(Buffer.from(s, "ascii"));

  add("%PDF-1.4\n");
  const offsets = [];

  const pushObj = (body) => {
    offsets.push(Buffer.concat(parts).length);
    add(body);
  };

  pushObj("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  pushObj("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  pushObj(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
  );
  offsets.push(Buffer.concat(parts).length);
  add(`4 0 obj\n<< /Length ${stream.length} >>\nstream\n`);
  parts.push(stream);
  add("\nendstream\nendobj\n");
  pushObj(
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  );

  const body = Buffer.concat(parts);
  const xrefPos = body.length;
  let xref = `xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\n`;
  xref += `startxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.concat([body, Buffer.from(xref, "ascii")]);
}

async function writeDocx(person) {
  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: person.name, bold: true, size: 32 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: person.header, size: 20 })],
      spacing: { after: 200 },
    }),
    new Paragraph({ text: "Summary", heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: person.summary, spacing: { after: 120 } }),
    new Paragraph({ text: "Experience", heading: HeadingLevel.HEADING_1 }),
  ];
  for (const job of person.jobs) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: job.title, bold: true })],
      }),
      new Paragraph({
        children: [new TextRun({ text: job.dates, italics: true })],
      }),
      ...job.bullets.map(
        (t) => new Paragraph({ text: t, bullet: { level: 0 } }),
      ),
    );
  }
  children.push(
    new Paragraph({ text: "Skills", heading: HeadingLevel.HEADING_1 }),
    ...person.skills.map(
      (t) => new Paragraph({ text: t, bullet: { level: 0 } }),
    ),
    new Paragraph({ text: "Education", heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: person.education }),
  );
  const doc = new Document({ sections: [{ children }] });
  const buf = await Packer.toBuffer(doc);
  const file = path.join(outDir, person.file);
  fs.writeFileSync(file, buf);
  return file;
}

const alexDocx = {
  file: "Alex_Rivera_Customer_Support.docx",
  name: "Alex Rivera",
  header: "alex.rivera.demo@example.com · (415) 555-0142 · Austin, TX (Remote)",
  summary:
    "Customer support specialist with 3+ years helping SMB SaaS customers by email and chat. Strong written English, Zendesk workflows, and help-center article improvements.",
  jobs: [
    {
      title: "Customer Support Specialist — Northbeam Software",
      dates: "2023 – Present",
      bullets: [
        "Handle 40-60 email/chat tickets per day for B2B SMB customers.",
        "First response under 2 hours; troubleshoot with Zendesk and runbooks.",
        "Maintained 96% CSAT; wrote 12 help-center articles and 8 macros.",
      ],
    },
    {
      title: "Support Associate — Parcelly Logistics SaaS tools",
      dates: "2021 – 2023",
      bullets: [
        "Supported SMB shippers via Freshdesk; CRM tags for contact reasons.",
        "Handed off accounts with HubSpot context notes.",
      ],
    },
  ],
  skills: [
    "Zendesk, Freshdesk, Intercom (light), HubSpot Service",
    "Written English for US SMB customers; basic HTML; reading API errors",
    "Remote async communication and queue prioritization",
  ],
  education: "B.A. Communication — State University, 2021",
};

const jordanDocx = {
  file: "Jordan_Lee_Support_Associate.docx",
  name: "Jordan Lee",
  header: "jordan.lee.demo@example.com · (312) 555-0198 · Chicago, IL",
  summary:
    "Retail and call-center associate transitioning toward customer support. Friendly communicator with phone experience; limited SaaS ticketing exposure.",
  jobs: [
    {
      title: "Call Center Representative — Midwest Retail Hotline",
      dates: "2022 – Present",
      bullets: [
        "Answer inbound phone calls about store hours, returns, and order status (average 70 calls/day).",
        "Follow scripts and escalate billing disputes to supervisors.",
        "Noted for calm tone on frustrated callers; no written chat queue ownership.",
      ],
    },
    {
      title: "Sales Floor Associate — City Goods",
      dates: "2020 – 2022",
      bullets: [
        "Helped in-store customers find products and process returns at POS.",
        "Occasional use of store inventory system; no Zendesk/Intercom experience.",
      ],
    },
  ],
  skills: [
    "Phone customer service",
    "POS systems",
    "Microsoft Outlook",
    "Basic Excel",
  ],
  education: "Associate degree, General Studies — Community College, 2020",
};

const pdfPath = path.join(outDir, "Alex_Rivera_Customer_Support.pdf");
const pdfBuf = buildSimplePdf(alexLines);
fs.writeFileSync(pdfPath, pdfBuf);

const parsed = await pdfParse(pdfBuf);
const textLen = (parsed.text || "").trim().length;
console.log("PDF pages=", parsed.numpages, "textLen=", textLen);
if (textLen < 100) {
  console.error("PDF extraction too short");
  process.exit(1);
}
// Re-read from disk to catch any FS issues
const fromDisk = await pdfParse(fs.readFileSync(pdfPath));
if ((fromDisk.text || "").trim().length < 100) {
  console.error("PDF on disk failed parse");
  process.exit(1);
}

const alexPath = await writeDocx(alexDocx);
const jordanPath = await writeDocx(jordanDocx);
console.log("Wrote:");
console.log(pdfPath);
console.log(alexPath);
console.log(jordanPath);
