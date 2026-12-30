// Erzeugt aus dist/index.html zwei Pakete ohne zusätzliche Abhängigkeiten:
// 1. ein SCORM-1.2-Paket für Lernplattformen wie Mebis/Moodle
// 2. ein Gesamt-ZIP mit der Offline-HTML, dem SCORM-Paket und einer Kurzanleitung
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import * as zlib from 'node:zlib';
import { topics } from './topics.mjs';

// zlib.crc32 gibt es erst ab Node.js 22.2.
if (typeof zlib.crc32 !== 'function') {
  console.error(`npm run package braucht Node.js 22.2 oder neuer (gefunden: ${process.version}).`);
  process.exit(1);
}
const { crc32, deflateRawSync } = zlib;

const app = new URL('./', import.meta.url);
const read = file => readFile(new URL(file, app));
const { version } = JSON.parse(await read('package.json'));
const scorm = (await read('scorm/scorm.js')).toString('utf8');

/** Einfacher ZIP-Schreiber (Deflate, UTF-8-Dateinamen) mit fester Zeitangabe für reproduzierbare Pakete. */
function zip(entries) {
  const local = [];
  const central = [];
  let offset = 0;
  const time = (12 << 11) | (0 << 5);
  const date = ((2026 - 1980) << 9) | (12 << 5) | 9;
  for (const [path, content] of entries) {
    const data = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const packed = deflateRawSync(data, { level: 9 });
    const fileName = Buffer.from(path, 'utf8');
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x0800, 6);
    header.writeUInt16LE(8, 8);
    header.writeUInt16LE(time, 10);
    header.writeUInt16LE(date, 12);
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(packed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(fileName.length, 26);
    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50, 0);
    record.writeUInt16LE(20, 4);
    record.writeUInt16LE(20, 6);
    header.copy(record, 8, 6, 28);
    record.writeUInt32LE(offset, 42);
    local.push(header, fileName, packed);
    central.push(record, fileName);
    offset += header.length + fileName.length + packed.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}

for (const topic of topics) {
const name = `BioVex-${topic.title.replaceAll(" ", "-")}-${version}`;
const html = (await read(`dist/${topic.file}`)).toString('utf8');
const sections = topic.modules.map(([, title]) => title).join(', ');
const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${topic.identifier}" version="${version}"
  xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="biovex">
    <organization identifier="biovex">
      <title>${topic.title} · BioVex</title>
      <item identifier="${topic.id}" identifierref="simulation" isvisible="true">
        <title>${topic.title}</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="simulation" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html"/>
      <file href="scorm.js"/>
    </resource>
  </resources>
</manifest>
`;
if (!html.includes('</body>')) throw new Error(`dist/${topic.file} enthält kein </body>. Zuerst npm run build ausführen.`);
const scormHtml = html.replace('</body>', '<script src="scorm.js"></script>\n</body>');
const scormPackage = zip([['imsmanifest.xml', manifest], ['index.html', scormHtml], ['scorm.js', scorm]]);

const readme = `BioVex · ${topic.title} ${version}
${'='.repeat(`BioVex · ${topic.title} ${version}`.length)}

${name}.html
  Die gesamte Simulation in einer Datei. Im Browser öffnen, sie funktioniert
  ohne Internet. Für iPads auf einem Schulserver oder einer Lernplattform als
  Datei bereitstellen und in Safari im Querformat öffnen.

${name}-SCORM12.zip
  Paket im Format SCORM 1.2 für Lernplattformen wie Mebis (Moodle).
  In Moodle: Aktivität „SCORM-Paket“ anlegen und diese ZIP-Datei unverändert
  hochladen, nicht entpacken. Die Lernplattform erhält den Status
  „unvollständig“ beim Öffnen und „abgeschlossen“, sobald in jedem Abschnitt
  (${sections}) der letzte Schritt erreicht wurde.
  Außerdem wird die Bearbeitungszeit übermittelt. Es werden keine Punkte
  vergeben.
`;
const bundle = zip([[`${name}.html`, html], [`${name}-SCORM12.zip`, scormPackage], ['LIESMICH.txt', readme.replace(/\n/g, '\r\n')]]);

await writeFile(new URL(`dist/${name}-SCORM12.zip`, app), scormPackage);
await writeFile(new URL(`dist/${name}.zip`, app), bundle);
// Der Ordner release/ enthält immer nur die aktuelle Fassung unter festem Namen.
await mkdir(new URL('../release/', app), { recursive: true });
await writeFile(new URL(`../release/BioVex-${topic.title.replaceAll(' ', '-')}-SCORM12.zip`, app), scormPackage);
console.log(`dist/${name}.zip (${bundle.length} Bytes)\ndist/${name}-SCORM12.zip (${scormPackage.length} Bytes)`);
}
