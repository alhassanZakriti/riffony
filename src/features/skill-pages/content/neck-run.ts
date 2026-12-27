import type { SkillGuide } from "../types";

export const neckRunGuide: SkillGuide = {
  path: "/neck-run",
  sections: [
    {
      heading: "How to play",
      steps: [
        "You fly down a guitar neck in 3D, and every fret you pass is one beat.",
        "A note is called, along with the fret where the next gate stands.",
        "Steer onto the string that has that note at that fret. Swipe on a phone, or use the arrow keys.",
        "Go through the gate on the right string. Right answers in a row multiply your points.",
      ],
      text: ["Between gates you can collect sparks. From the second level on, there are red bars to dodge as well."],
    },
    {
      heading: "What it teaches you",
      text: [
        "Note drills usually ask “what is this fret?” Neck Run asks the question you meet in real playing: I’m at the seventh fret and I need a D, so which string is it on? You find out while the beat keeps moving, so there’s no time to count up from the open string.",
        "The game remembers which places on the neck you miss, and sends you back to them more often. It shares that memory with the Fretboard trainer, so practice in one helps the other.",
      ],
    },
    {
      heading: "The four levels",
      table: {
        caption: "What changes at each level",
        head: ["Level", "Notes", "Speed at the start"],
        rows: [
          ["Beginner", "Natural notes, with names shown", "92 BPM"],
          ["Intermediate", "Natural notes, no names", "92 BPM"],
          ["Advanced", "Sharps and flats join in", "102 BPM"],
          ["Expert", "Every note, less time to choose", "116 BPM"],
        ],
      },
      text: ["Each run speeds up as it goes, ending about 20% faster than it began."],
    },
    {
      heading: "Tips for a longer streak",
      points: [
        { title: "Think of the string, then move", text: "A quick swipe to the wrong string costs more than a calm one a beat later." },
        { title: "Know one fret cold", text: "At the fifth fret the strings are A, D, G, C, E, A from low to high. Work outward from there." },
        { title: "Leave sparks when a note is called", text: "They’re worth less than keeping your streak." },
        { title: "Stay on the first level a while", text: "The names on the strings teach you the neck as you fly. Move up when you stop reading them." },
      ],
    },
    {
      heading: "Make it part of your practice",
      steps: [
        "Warm up with one run before you pick up the guitar.",
        "Look at the notes you missed at the end, and play each one on your own neck.",
        "Finish with a second run and try to fix just those.",
      ],
    },
  ],
  questions: [
    {
      q: "Do I need a guitar to play?",
      a: "No. You steer with your finger or the keyboard. It helps to have one near, so you can play the notes you missed.",
    },
    {
      q: "Does it run on a phone?",
      a: "Yes, in the browser, with nothing to install. The 3D scene is only downloaded when you start a run.",
    },
    {
      q: "Is it for beginners?",
      a: "Yes. The first level writes each note’s name on the strings and only uses natural notes.",
    },
    {
      q: "Why does low E come first on the left?",
      a: "You see the neck the way a chord chart shows it, with the lowest string on the left.",
    },
  ],
  related: ["/fretboard", "/tempo", "/daily-puzzle"],
  signUp: {
    heading: "Ready for your first run?",
    text: "Create a free account to play every level and keep your best scores.",
  },
};
