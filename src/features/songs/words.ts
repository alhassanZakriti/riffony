import { sameChord } from "./timeline";
import type { Chord, Timeline } from "@/lib/chords/types";

/*
 * The words of the traditional starter songs, timed to the beat. Only songs whose words are traditional or
 * were published before 1929 may be written here: the words of any later song belong to its writers.
 *
 * Each line is a run of bars. In a bar there is one mark for each beat: a word, several joined by "~" that
 * share the beat, or "_" while the last one is held. A word that carries on ends in "-". What comes before
 * "||" is sung in the beats leading up to the line.
 *
 * NEEDS A SINGER'S CHECK, like the chords.
 */
const WORDS: Record<string, string[]> = {
  "twinkle-twinkle": [
    "Twin- kle, twin- kle, | lit- tle star, _", "how I won- der | what you are. _",
    "Up a- bove the | world so high, _", "like a dia- mond | in the sky. _",
    "Twin- kle, twin- kle, | lit- tle star, _", "how I won- der | what you are. _",
  ],
  "skip-to-my-lou": ["Lou, Lou, | skip~to~my Lou,", "Lou, Lou, | skip~to~my Lou,", "Lou, Lou, | skip~to~my Lou,", "skip~to~my Lou,~my | dar- ling."],
  clementine: ["In~a || cav- ern, in~a | can- yon, ex-~ca- | vat- ing for~a | mine, _", "dwelt~a || min- er, for-~ty- | nin- er, and~his | daugh- ter, Clem-~en- | tine. _"],
  "amazing-grace": [
    "A- || maz- _ ing | grace, _ how | sweet _ the | sound _", "that || saved _ a | wretch _ like | me! _ _ | _ _",
    "I || once _ was | lost, _ but | now _ am | found, _", "was || blind, _ but | now _ I | see. _ _ | _ _",
  ],
  "when-the-saints": [
    "Oh, when the || saints _ _ _ | _ go march- ing | in, _ _ _ | _", "oh, when the || saints _ go _ | march- _ ing _ | in, _ _ _ | _",
    "oh Lord, I || want _ to _ | be _ in that | num- _ _ ber | _ _", "when the || saints _ go _ | march- _ ing _ | in. _ _ _ | _",
  ],
  "red-river-valley": [
    "From this || val- _ ley they | say _ you are | go- ing, _ _ | _ _", "we will || miss _ your bright | eyes _ and sweet | smile, _ _ _ | _ _",
    "for they || say _ you are | tak- _ ing the | sun- shine _ _ | _ _", "that has || bright- _ ened our | path- _ way a- | while. _ _ _ | _ _",
  ],
  "oh-susanna": [
    "I~come || from~Al- a- | ba-~ma with~my | ban-~jo on~my | knee,", "I’m || go-~ing to | Lou’- si-~an-~a, | my~true love~for~to | see.",
    "It || rained~all night~the | day~I left, | the~weath- er~it~was | dry,", "the || sun~so hot~I | froze~to death, | Su-~san- na,~don’t~you | cry.",
    "Oh, Su- | san-~na, oh, | don’t~you cry~for | me,", "I || come~from Al-~a- | ba-~ma with~my | ban-~jo on~my | knee.",
  ],
  "michael-row": ["Mi- chael, || row _ the~boat a- | shore, _ hal- le- | lu- _ _ _ | jah, _", "Mi- chael, || row _ the~boat a- | shore, _ hal- le- | lu- _ _ _ | jah. _"],
  "jingle-bells": [
    "Jin- gle bells, _ | jin- gle bells, _", "jin- gle all the | way! _ _ _", "Oh, what fun it | is to ride in~a", "one- horse o- pen | sleigh! _ hey! _",
    "Jin- gle bells, _ | jin- gle bells, _", "jin- gle all the | way! _ _ _", "Oh, what fun it | is to ride in~a", "one- horse o- pen | sleigh! _ _ _",
  ],
  "drunken-sailor": ["What~shall~we do~with~a | drunk-~en sail-~or,", "what~shall~we do~with~a | drunk-~en sail-~or,", "what~shall~we do~with~a | drunk-~en sail-~or,", "ear- ly~in~the | morn- ing?"],
  "coming-round-the-mountain": [
    "She’ll~be || com-~ing round~the | moun-~tain when~she | comes, _ | _", "she’ll~be || com-~ing round~the | moun-~tain when~she | comes, _ | _",
    "she’ll~be || com-~ing round~the | moun-~tain, she’ll~be | com-~ing round~the | moun-~tain,", "she’ll~be || com-~ing round~the | moun-~tain when~she | comes. _ | _",
  ],
  "buffalo-gals": [
    "Buf-~fa-~lo gals,~won’t~you | come~out to-~night,", "come~out to-~night, | come~out to-~night?",
    "Buf-~fa-~lo gals,~won’t~you | come~out to-~night,~and", "dance~by~the light~of~the | moon? _",
  ],
  "auld-lang-syne": [
    "Should || auld _ ac- quaint- | ance be for- got, | and~nev- er brought to | mind? _ _", "Should || auld _ ac- quaint- | ance be for- got, | and~days of auld lang | syne? _ _",
    "For || auld _ _ lang | syne, _ my dear, | for~auld _ _ lang | syne, _ _", "we’ll || take _ a cup | of~kind- ness yet, _ | for~auld _ _ lang | syne. _ _",
  ],
  "my-bonnie": [
    "My || Bon- nie lies | o- ver the | o- cean, _ | _ _", "my || Bon- nie lies | o- ver the | sea, _ _ | _ _",
    "my || Bon- nie lies | o- ver the | o- cean, _ | _ _", "oh, || bring back my | Bon- nie to | me. _ _ | _ _",
    "Bring _ _ | back, _ _ | bring _ _ | back, _ _", "oh, || bring back my | Bon- nie to | me, _ to | me. _ _",
    "Bring _ _ | back, _ _ | bring _ _ | back, _ _", "oh, || bring back my | Bon- nie to | me. _ _ | _ _",
  ],
  "silent-night": [
    "Si- _ lent | night, _ _ | ho- _ ly | night, _ _", "all _ is | calm, _ _ | all _ is | bright. _ _",
    "Round _ yon | Vir- _ gin | Moth- _ er~and | Child, _ _", "ho- _ ly | In- fant~so _ | ten- _ der~and | mild, _ _",
    "sleep _ in | heav- en- ly | peace, _ _ | _ _ _", "sleep _ in | heav- en- ly | peace. _ _ | _ _ _",
  ],
  "home-on-the-range": [
    "Oh, || give me a | home where the | buf- fa- lo | roam, _", "where~the || deer and the | an- te- lope | play, _ _ | _ _",
    "where || sel- dom is | heard a dis- | cour- ag- ing | word, _", "and~the || skies are not | cloud- y all | day. _ _ | _ _ _",
    "Home, _ _ | home on the | range, _ _ | _ _", "where~the || deer and the | an- te- lope | play, _ _ | _ _",
    "where || sel- dom is | heard a dis- | cour- ag- ing | word, _", "and~the || skies are not | cloud- y all | day. _ _ | _ _ _",
  ],
  greensleeves: [
    "A- || las,~my love,~you | do~me wrong,~to", "cast~me off~dis- | cour-~teous- ly,~for", "I~have loved~you | so long,~de-", "light-~ing in~your | com-~pa- ny.",
    "Green- sleeves | was~all my~joy,", "Green- sleeves~was | my~de- light,", "Green- sleeves~was~my | heart~of gold,~and", "who~but my~la-~dy | Green- sleeves.",
  ],
};

export interface Word {
  /** A syllable, with "-" gone. */
  text: string;
  startMs: number;
  /** The rest of the word follows. */
  joined: boolean;
  /** The chord to change to on this syllable. */
  chord: Chord | null;
}

export interface WordLine {
  startMs: number;
  endMs: number;
  words: Word[];
}

export const hasWords = (songId: string) => songId.replace("starter-", "") in WORDS && songId.startsWith("starter-");

const marksOf = (text: string) => text.split(/\s+/).filter(Boolean);

/** Every line of a song, in order and for each time through. Empty for a song without words of its own. */
export function wordsOf(songId: string, timeline: Timeline, beatsPerBar: number): WordLine[] {
  const lines = hasWords(songId) ? WORDS[songId.slice("starter-".length)] : null;
  if (!lines || !timeline.bpm) return [];
  const beatMs = 60_000 / timeline.bpm;
  const out: WordLine[] = [];
  let bar = 0;
  while (bar * beatsPerBar * beatMs < timeline.durationMs - 1) {
    for (const line of lines) {
      const [before, main] = line.includes("||") ? line.split("||") : ["", line];
      const lead = marksOf(before);
      const bars = main.split("|").map(marksOf);
      const words: Word[] = [];
      const add = (marks: string[], beat: number) =>
        marks.forEach((mark, i) => {
          if (mark === "_") return;
          const parts = mark.split("~");
          parts.forEach((part, k) =>
            words.push({ text: part.replace(/-$/, ""), joined: part.endsWith("-"), startMs: (beat + i + k / parts.length) * beatMs, chord: null }),
          );
        });
      add(lead, bar * beatsPerBar - lead.length);
      bars.forEach((marks, i) => add(marks, (bar + i) * beatsPerBar));
      const first = bar * beatsPerBar * beatMs;
      bar += bars.length;
      out.push({ startMs: Math.max(0, Math.min(first, words[0].startMs)), endMs: bar * beatsPerBar * beatMs, words });
    }
  }
  // A line lasts until the next is begun. Each chord goes over the syllable that is sung as it changes.
  out.forEach((line, i) => {
    if (out[i + 1]) line.endMs = out[i + 1].startMs;
    for (const [k, span] of timeline.spans.entries()) {
      if (!span.chord || (k && sameChord(span.chord, timeline.spans[k - 1].chord))) continue;
      if (span.startMs < line.startMs - 1 || span.startMs >= line.endMs - 1) continue;
      const word = line.words.find((w) => w.startMs >= span.startMs - 1) ?? line.words.at(-1)!;
      word.chord ??= span.chord;
    }
  });
  return out;
}

/** The line being sung, and how many of its syllables have begun. */
export function wordAt(lines: readonly WordLine[], ms: number) {
  const found = lines.findLastIndex((l) => l.startMs <= ms + 1);
  const line = Math.max(0, found);
  return { line, sung: found < 0 ? 0 : lines[line].words.filter((w) => w.startMs <= ms + 1).length };
}
