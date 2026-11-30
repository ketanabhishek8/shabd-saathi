export const metadata = { title: "About · Shabd Saathi" };

export default function About() {
  return (
    <main className="wrap stack" lang="en">
      <h1>About Shabd Saathi</h1>
      <p>
        Shabd Saathi helps families practise word-finding at home with a person who has aphasia after a stroke, in Hindi or
        Marathi. The carer adds photos of the people and things that matter at home; the patient looks and tries to say the
        word; help comes in steps only after a try.
      </p>
      <p className="note">
        A practice tool to use alongside a speech therapist. It does not diagnose aphasia or replace therapy.
      </p>

      <h2>What the design is based on</h2>
      <ul>
        <li>
          <b>Practise the words that matter.</b> In the Big CACTUS trial (Palmer et al., 2019, 278 people), self-managed
          computer practice gave far more practice time and improved finding the words people chose to practise, even years
          after stroke, but not conversation. So personal words come first, and the report checks untrained words separately.
        </li>
        <li>
          <b>Try first, then help.</b> Retrieval practice beats repetition, and spaced practice beats massed practice in
          anomia treatment (Middleton, Schwartz et al., 2016; Fridriksson et al., 2005, spaced retrieval).
        </li>
        <li>
          <b>Cueing hierarchy.</b> Sentence completion, then first sound, then the whole word. Increasing and decreasing cue
          orders worked similarly (Conroy, Sage &amp; Lambon Ralph, 2009); the cue level needed is the progress measure.
        </li>
        <li>
          <b>Honest numbers.</b> Changes are called improving or slipping only when they exceed a 95% Wilson interval.
        </li>
      </ul>

      <h2 id="privacy">Privacy</h2>
      <p>
        Photos, recordings and results are stored only in this browser on this device. There is no account and no server
        database. In Chrome, speech recognition may be processed by Google&apos;s service unless on-device recognition is
        available for the language; if a Wispr Flow key is configured, short clips are sent to Wispr for transcription.
        See the <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms of Use</a>.
      </p>

      <h2>Credits and licences</h2>
      <ul>
        <li>Code: MIT licence.</li>
        <li>
          Starter photos: <a href="https://www.pexels.com">Pexels</a>, under the{" "}
          <a href="https://www.pexels.com/license/">Pexels License</a>; each photographer is credited in{" "}
          <a href="/photos/CREDITS.md">photos/CREDITS.md</a>.
        </li>
        <li>
          Voice: spoken prompts and cues were pre-generated with AI4Bharat{" "}
          <a href="https://huggingface.co/ai4bharat/indic-parler-tts">Indic Parler-TTS</a> (Apache-2.0). The app plays the saved
          audio files; it does not run the model.
        </li>
        <li>Font: Martel by Dan Reynolds and Mathieu Réguer, SIL Open Font License 1.1.</li>
        <li>Starter words and sentences were written for this app; no items are taken from published naming tests.</li>
      </ul>
    </main>
  );
}
