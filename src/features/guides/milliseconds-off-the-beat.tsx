import { TextLink } from "@/components/ui/text-link";
import type { GuideContent } from "@/features/skill-pages/types";

const STUDY_2014 = "https://pmc.ncbi.nlm.nih.gov/articles/PMC3965486/";
const REPP_2022 = "https://pmc.ncbi.nlm.nih.gov/articles/PMC8853279/";
const STUDY_2023 = "https://pmc.ncbi.nlm.nih.gov/articles/PMC9922839/";

const TEMPOS = [60, 100, 140];
const OFFSETS = [10, 20, 50, 100];

/** How much of a beat, or of a part of one, each offset takes up. */
const shares = (notesPerBeat: number) =>
  OFFSETS.map((ms) => [
    `${ms} ms`,
    ...TEMPOS.map((bpm) => `${(((ms * bpm * notesPerBeat) / 60_000) * 100).toFixed(1)}%`),
  ]);

const head = ["Off by", ...TEMPOS.map((bpm) => `${bpm} BPM`)];

/** Every number here was checked against the full text of the paper it links to. */
export const offBeat: GuideContent & {
  title: string;
  lead: string;
  sources: { authors: string; title: string; href: string; where: string }[];
} = {
  title: "How many milliseconds off the beat is noticeable?",
  lead: "It depends on what you are hearing. In one study, professional musicians needed a shift of about 16 ms to hear that a simple tone pattern was uneven. In real music, much larger shifts can slip by. There is no one number that fits every song.",
  sections: [
    {
      heading: "What a study of even tones found",
      text: [
        <>
          In a <TextLink href={STUDY_2014}>2014 study</TextLink>, professional musicians heard five short tones and judged
          whether the pattern was regular. On average, they needed one tone to move by about 4.5% to 4.7% of the gap
          between tones. The tones were 350 ms apart, so that is roughly 16 ms.
        </>,
        "Half of the musicians had musician’s dystonia, a movement disorder, but the two groups did not differ on this task.",
      ],
    },
    {
      heading: "Real music can be more forgiving",
      text: [
        "The same study also laid a metronome over music and moved it off the beat. When the shift was 10% of a beat, these professionals still called it aligned about one time in four. At 15%, that fell to 7%.",
        "For scale, 10% of a beat is 60 ms at 100 BPM. The musicians also missed early shifts more often than late ones.",
      ],
    },
    {
      heading: "What the numbers mean on guitar",
      text: [
        "These tables turn milliseconds into a share of the beat, and a share of a sixteenth note. It is simple math, not a scorecard.",
      ],
      tables: [
        { caption: "Share of a beat", head, rows: shares(1) },
        { caption: "Share of a sixteenth note", head, rows: shares(4) },
      ],
      after: [
        "At 140 BPM, a note 100 ms late lands almost a full sixteenth late. At 60 BPM, the same delay is less than half of one.",
      ],
    },
    {
      heading: "Most people tap a little early",
      text: [
        <>
          Ask someone to tap along with a click, and the taps usually land slightly before it. Researchers call this
          negative mean asynchrony. A <TextLink href={REPP_2022}>2022 paper</TextLink>, summing up earlier research, puts it
          at a few tens of milliseconds.
        </>,
        "Steadiness is a separate skill. You can be a little early every time and still be very steady.",
      ],
    },
    {
      heading: "Try it yourself",
      text: [
        <>
          The <TextLink href="/">timing test on our homepage</TextLink> needs no account. You hear four clicks at 100 BPM,
          then silence. Tap the next eight beats and get a result in milliseconds. It also tells you if you lean early or
          late.
        </>,
        "This is different from tapping along with a click. Once the sound stops, small errors can add up. If each beat is 12 ms short, you would be 96 ms early by the eighth one.",
      ],
    },
    {
      heading: "Your device is part of the result",
      text: [
        <>
          Our test allows for the audio delay your browser reports, but it can’t see every delay, such as the time your
          screen takes to notice a touch. Bluetooth headphones or speakers can add more. The{" "}
          <TextLink href={REPP_2022}>2022 paper</TextLink>, which is about tapping tests online, says timing errors can be
          around 60 to 100 ms, and that they vary between platforms, browsers and devices.
        </>,
        "So compare yourself with yourself. Use the same device, browser and sound output, avoid Bluetooth, and take several runs. Look for a pattern, not one lucky score.",
      ],
    },
    {
      heading: "If you rush",
      steps: [
        "Set a slow click and play one muted note per beat.",
        "Count the sixteenths out loud: “one e and a.” Give the last one its full length.",
        "Mute the click for one bar, then bring it back. If it arrives after you, you rushed.",
        "Make the silent part longer when you land together.",
      ],
    },
    {
      heading: "If you drag",
      steps: [
        "Pick an easier part. Slow chord changes can be the real cause.",
        "Start moving your fretting hand before the beat, so the chord is ready on it.",
        "Use the same silent-bar check. If the click arrives before you, you dragged.",
        "Raise the tempo in small steps.",
      ],
      after: [
        <>
          To work on this away from a song, the <TextLink href="/tempo">Tempo exercise</TextLink> has you keep the beat after
          the click stops and name a BPM by ear. Training there needs a free account, and Riffony is free during early access.
        </>,
      ],
    },
  ],
  questions: [
    {
      q: "Can people hear 10 ms?",
      a: "Not reliably, going by the 2014 study. Its professionals needed about 16 ms on average to call an even pattern irregular, though some needed less. Its music test did not try shifts that small.",
    },
    {
      q: "Do musicians hear timing better than other people?",
      a: (
        <>
          Training seems to matter more than playing time. A{" "}
          <TextLink href={STUDY_2023}>2023 study of picking the beep track that fits the music</TextLink> found that more
          years of formal training went with better scores, while weekly playing time did not.
        </>
      ),
    },
    {
      q: "What counts as good on a timing test?",
      a: "We can’t give you an honest cutoff. Tempo, the task and your device all change the number. Your own trend on one setup tells you more.",
    },
  ],
  sources: [
    {
      authors: "van der Steen, van Vugt, Keller and Altenmüller (2014)",
      title: "Basic Timing Abilities Stay Intact in Patients with Musician’s Dystonia",
      href: STUDY_2014,
      where: "PLoS ONE, 9(3), e92906",
    },
    {
      authors: "Anglada-Tort, Harrison and Jacoby (2022)",
      title: "REPP: A robust cross-platform solution for online sensorimotor synchronization experiments",
      href: REPP_2022,
      where: "Behavior Research Methods, 54(5), 2271–2285",
    },
    {
      authors: "Spiech, Endestad, Laeng, Danielsen and Haghish (2023)",
      title: "Beat alignment ability is associated with formal musical training not current music playing",
      href: STUDY_2023,
      where: "Frontiers in Psychology, 14, 1034561",
    },
  ],
  related: [
    { path: "/", name: "Timing test", text: "Eight beats in silence, with no account" },
    { path: "/tempo", text: "Guess the BPM, then hold the beat" },
  ],
};
