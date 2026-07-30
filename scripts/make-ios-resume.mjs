import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const JSZip = require("jszip");
const mammoth = require("mammoth");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "sample-ios-engineer-resume.docx");

const lines = [
  "Alex Chen — iOS Software Engineer",
  "San Francisco Bay Area · alex.chen.ios@example.com · (415) 555-0142",
  "",
  "SUMMARY",
  "iOS engineer with 5 years building and shipping B2B and consumer apps in Swift. Experience owning features from design handoff through App Store release, improving crash rates, and partnering with backend and design.",
  "",
  "EXPERIENCE",
  "",
  "Senior iOS Engineer — Northline SaaS (B2B)",
  "Jan 2022 – Present",
  "Built SwiftUI and UIKit features for a field-ops iPhone/iPad app used by 12k monthly active users.",
  "Owned end-to-end delivery of offline sync and conflict resolution; reduced sync failures 41% over two quarters.",
  "Integrated REST APIs for auth, pagination, and webhooks; introduced async/await networking layer.",
  "Cut crash-free sessions from 97.2% to 99.6% using Instruments, Sentry, and targeted UIKit lifecycle fixes.",
  "Led TestFlight and phased App Store releases; coordinated with backend on feature flags.",
  "Mentored two junior engineers through code review and modular feature ownership.",
  "",
  "iOS Engineer — PocketCart",
  "Jun 2019 – Dec 2021",
  "Shipped production Swift features to the App Store for a consumer shopping app (UIKit).",
  "Implemented push notifications, deep links, and background fetch for order status.",
  "Added unit and UI tests in CI; reduced regression bugs on checkout by ~30%.",
  "Collaborated with Figma designers to ship accessible product screens and dark mode.",
  "Partnered with engineers on GraphQL client migration and token refresh handling.",
  "",
  "SKILLS",
  "Swift, SwiftUI, UIKit, async/await, Combine, REST, GraphQL, Core Data, Keychain",
  "Xcode, Instruments, TestFlight, App Store Connect, Git, Agile/sprints",
  "Firebase, Sentry, feature flags, analytics, modular app architecture",
  "",
  "EDUCATION",
  "B.S. Computer Science — State University, 2019",
];

const body = lines
  .map((t) => {
    const safe = t
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<w:p><w:r><w:t xml:space="preserve">${safe || " "}</w:t></w:r></w:p>`;
  })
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
console.log("WROTE", out);
console.log("PREVIEW:\n" + parsed.value.slice(0, 400));
