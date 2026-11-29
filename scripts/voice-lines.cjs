// Lists every fixed line the app speaks, per language, for scripts/make-voice.py.
// "key" is the exact text the app passes to speak(); "say" is what the voice model reads
// (blanks become a pause). Run with the compiled lib folder as the first argument.
const path = require("path");
const lib = path.resolve(process.argv[2]);
const { STARTER } = require(path.join(lib, "starter.js"));
const { firstAkshara } = require(path.join(lib, "match.js"));
const { t, blank } = require(path.join(lib, "i18n.js"));

const out = [];
for (const lang of ["hi", "mr", "en"]) {
  const seen = new Set();
  const add = (key, say = key) => {
    key = key.trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push({ lang, key, say: say.trim() });
  };
  add(t("whatIsThis", lang));
  add(t("whatAction", lang));
  add(t("wellDone", lang));
  for (const s of STARTER) {
    const side = s[lang];
    // cue 1: the sentence with the word left out (the app removes the blank)
    add(blank(side.sentence).replace("……", ""), side.sentence.replace(/_{2,}/g, "..."));
    if (s.kind === "category") {
      for (const v of side.variants ?? []) {
        add(firstAkshara(v));
        add(v);
      }
    } else {
      add(firstAkshara(side.text)); // cue 2: first sound
      add(side.text); // cue 3: the whole word (starter words have no family recording)
    }
  }
}
process.stdout.write(JSON.stringify(out, null, 1));
