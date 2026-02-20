import { PdfReader } from 'pdfreader';
import fs from 'fs';

const files = [
    'Content Level Frameworks.pdf',
    'Guidelines For Content Framework.pdf',
    'PILL Diagnostic Test System.pdf',
    'PILL Engine — Personalized Intelligence Language Learning.pdf',
    'PILL Rings Dashboard .pdf',
    'Word Mastery & Practice Loop Framework.pdf'
];

async function readAll() {
    for (const file of files) {
        if (!fs.existsSync(file)) {
            console.log(`\n\n--- FILE NOT FOUND: ${file} ---\n`);
            continue;
        }
        console.log(`\n\n=== START: ${file} ===\n`);
        await new Promise((resolve) => {
            new PdfReader().parseFileItems(file, (err, item) => {
                if (err) console.error(err);
                else if (!item) resolve();
                else if (item.text) process.stdout.write(item.text + ' ');
            });
        });
        console.log(`\n=== END: ${file} ===\n`);
    }
}

readAll();
