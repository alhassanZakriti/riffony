import { TextLink } from "@/components/ui/text-link";
import type { GuideContent } from "../types";

/** Under the timing test on the homepage. */
export const timingGuide: GuideContent = {
  sections: [
    {
      heading: "What your timing result means",
      text: [
        "At 100 BPM, beats are 600 milliseconds apart. If a tap lands 30 milliseconds away from the beat, you missed it by one twentieth of a beat. The closer your result is to zero, the closer you stayed to the pulse.",
        "One run is a snapshot. Take the test three times and look for a pattern before you judge your timing.",
        <>
          Wondering what a listener would hear? Read{" "}
          <TextLink href="/guides/milliseconds-off-the-beat">
            how many milliseconds off the beat is noticeable
          </TextLink>
          .
        </>,
      ],
    },
    {
      heading: "Why test your timing in silence?",
      text: [
        "A steady click can hide small mistakes, because every new click pulls you back into place. When it stops, you have to carry the pulse yourself. You need that skill whenever you play alone, count in a song, or hold a riff while the drums drop out.",
      ],
    },
    {
      heading: "A quick way to practice",
      steps: [
        "Take the test and note your result.",
        "Take it again, counting “one, two, three, four” out loud.",
        "Try once more while tapping your foot.",
        "Keep whichever method felt steadier, then use it on a riff you know.",
      ],
    },
    {
      heading: "Timing is one part of playing",
      text: [
        "Riffony also has short exercises for tempo, finger control, reading notes, the fretboard, and singing a pitch. You answer first, then see the answer. New levels open on your scores, not on hours spent. A free account saves your progress across devices.",
      ],
    },
  ],
  questions: [
    {
      q: "How does the rhythm timing test work?",
      a: "You hear four clicks at 100 BPM, then silence. You tap the next eight beats where you think they fall. Your result is in milliseconds, and it tells you if you lean early or late.",
    },
    {
      q: "What is a good score on a rhythm test?",
      a: "Closer to zero is closer to the beat. Your own earlier result, taken on the same device, is the most useful thing to compare with.",
    },
    {
      q: "Do Bluetooth headphones affect a timing test?",
      a: "They can. The test allows for the audio delay your browser reports, but wireless sound can reach your ears later than that, which makes good taps look off. Use wired headphones or your device’s speakers.",
    },
    {
      q: "Do I need a guitar for the test?",
      a: "No. You only need to hear the clicks and tap.",
    },
    {
      q: "Is Riffony free?",
      a: "It’s free during early access, with no card. If paid plans arrive later, joining one will be your choice.",
    },
  ],
  related: [
    { path: "/tempo", text: "Guess the BPM game" },
    { path: "/fretboard", text: "Guitar fretboard note quiz" },
    { path: "/daily-puzzle", text: "Today’s music puzzle" },
  ],
};
