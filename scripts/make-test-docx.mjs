import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const JSZip = require("jszip");
const mammoth = require("mammoth");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "tmp-autotest-resume.docx");

const lines = [
  "Jordan Lee - Product Designer",
  "5 years product design experience for B2B SaaS products.",
  "Led a Figma design system with components, variants, and libraries used by 8 squads.",
  "Conducted usability testing and user research; raised activation 18 percent in two quarters.",
  "Partnered closely with engineers to ship onboarding and checkout flows on schedule.",
  "Portfolio includes measurable outcomes across activation, retention, and conversion.",
];

const body = lines
  .map((t) => `<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`)
  .join("");

const zip = new JSZip();
zip.file(
  "[Content_Types].xml",
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
);
zip.folder("_rels").file(
  ".rels",
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
);
const word = zip.folder("word");
word.folder("_rels").file(
  "document.xml.rels",
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`,
);
word.file(
  "document.xml",
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr/></w:body></w:document>`,
);

const buf = await zip.generateAsync({ type: "nodebuffer" });
fs.writeFileSync(out, buf);
const parsed = await mammoth.extractRawText({ path: out });
console.log("DOCX_OK", buf.length, parsed.value.split("\n")[0]);
