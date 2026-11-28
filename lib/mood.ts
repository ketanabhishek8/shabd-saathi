// Depression is common after stroke, and even more so with aphasia, and it lowers
// how much people practise. The app asks the carer one question after each
// session and points to professional help if low mood keeps coming up.
// It does not screen for or diagnose depression.

export type Mood = 1 | 2 | 3;

/** True when at least 2 of the last 3 rated sessions were "low". */
export function lowMoodPattern(moods: (Mood | undefined)[]): boolean {
  const rated = moods.filter((m): m is Mood => m !== undefined).slice(-3);
  return rated.length >= 2 && rated.filter((m) => m === 1).length >= 2;
}
