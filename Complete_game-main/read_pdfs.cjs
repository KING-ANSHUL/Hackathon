const fs = require('fs');
const pdf = require('pdf-parse');

const files = [
    'Content Level Frameworks.pdf',
    'Guidelines For Content Framework.pdf',
    'PILL Diagnostic Test System.pdf',
    'PILL Engine — Personalized Intelligence Language Learning.pdf',
    'PILL Rings Dashboard .pdf',
    'Word Mastery & Practice Loop Framework.pdf'
];

async function readPDFs() {
    for (const file of files) {
        if (fs.existsSync(file)) {
            let dataBuffer = fs.readFileSync(file);
            let data = await pdf(dataBuffer);
            console.log(`\n\n--- CONTENT OF ${file} ---\n`);
            console.log(data.text);
        } else {
            console.log(`\n\n--- FILE NOT FOUND: ${file} ---\n`);
        }
    }
}

readPDFs().catch(console.error);
