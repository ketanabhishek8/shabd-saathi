// Prints every fixed line the app speaks (lib/voiceLines.ts) as JSON for scripts/make-voice.py.
// Run with the compiled lib folder as the first argument, e.g.:
//   npx tsc lib/voiceLines.ts --outDir /tmp/lib --module commonjs --target es2020 --skipLibCheck
//   node scripts/voice-lines.cjs /tmp/lib > .voice/lines.json
const path = require("path");
const { voiceLines } = require(path.join(path.resolve(process.argv[2]), "voiceLines.js"));
process.stdout.write(JSON.stringify(voiceLines(), null, 1));
