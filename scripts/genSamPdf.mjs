import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse/lib/pdf-parse.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const lines = [
  "Sam Chen",
  "sam.chen.demo@example.com | (206) 555-0177 | Seattle, WA (Remote)",
  " ",
  "Summary",
  "Customer support professional with 4 years in B2B SaaS helpdesk.",
  "Experienced with Zendesk, Intercom, and writing clear help articles for SMB users.",
  " ",
  "Experience",
  "Senior Support Specialist - CloudLedger Inc (2022 - Present)",
  "- Own email and chat queue for SMB accounting customers (50+ tickets/day).",
  "- Average first reply under 90 minutes; CSAT 97% for two consecutive quarters.",
  "- Built 20 Zendesk macros and 15 help-center articles from recurring tags.",
  "- Escalate product bugs with screenshots, steps, and account IDs for engineering.",
  " ",
  "Customer Support Associate - BrightDesk SaaS (2020 - 2022)",
  "- Supported onboarding and how-to questions via Freshdesk and live chat.",
  "- Documented CRM themes in HubSpot; partnered with success on handoffs.",
  "- Comfortable reading basic API error messages when helping technical users.",
  " ",
  "Skills",
  "- Zendesk, Intercom, Freshdesk, HubSpot Service",
  "- Written English for US SMB customers; basic HTML for help docs",
  "- Remote queue prioritization and async team updates",
  " ",
  "Education",
  "B.S. Business Administration - University of Washington, 2020",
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

const fileName = "Sam_Chen_Customer_Support.pdf";
const projectPath = path.join(__dirname, "..", "sample-resumes", fileName);
const desktopPath = path.join(process.env.USERPROFILE, "Desktop", fileName);
fs.mkdirSync(path.dirname(projectPath), { recursive: true });
const buf = buildSimplePdf(lines);
fs.writeFileSync(projectPath, buf);
fs.writeFileSync(desktopPath, buf);

const parsed = await pdfParse(fs.readFileSync(desktopPath));
const textLen = (parsed.text || "").trim().length;
console.log("textLen=", textLen, "pages=", parsed.numpages);
console.log("Desktop:", desktopPath);
if (textLen < 100) process.exit(1);
