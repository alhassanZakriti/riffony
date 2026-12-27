import type { SkillGuide } from "../types";

export const fretboardGuide: SkillGuide = {
  path: "/fretboard",
  sections: [
    {
      heading: "How to use the fretboard trainer",
      steps: [
        "Look at the dot on the neck and decide which note it is before you touch anything.",
        "Pick the name. You see at once if you were right, and the correct note is marked on the neck.",
        "Say the note out loud and play it on your own guitar if it’s nearby.",
        "Keep going. With an account, the positions you miss come back more often than the ones you know.",
      ],
      text: [
        "You start with the natural notes on the low E string. When you know about 70% of a stage, the next one opens: the A string, then D and G, then B and high E, and finally the whole neck mixed up.",
      ],
    },
    {
      heading: "Start with these two strings",
      text: [
        "Most barre chords and scale shapes are named from a note on the low E or A string, so these two pay off first. Here is where the natural notes sit.",
      ],
      table: {
        caption: "Natural notes on the two lowest strings, by fret",
        head: ["Note", "Low E string", "A string"],
        rows: [
          ["E", "Open and 12", "7"],
          ["F", "1", "8"],
          ["G", "3", "10"],
          ["A", "5", "Open and 12"],
          ["B", "7", "2"],
          ["C", "8", "3"],
          ["D", "10", "5"],
        ],
      },
    },
    {
      heading: "Why answering first works",
      text: [
        "Looking at a fretboard chart feels like learning, but the chart is doing the remembering. Pulling the answer out of your own head is what makes it stick, even when you get it wrong. That’s why nothing here shows you the note until you commit to one.",
        "You also need less than you’d think. Open to the 12th fret is 78 positions, and after the 12th fret everything repeats an octave higher. Learn two strings well and octave shapes give you most of the rest.",
      ],
    },
    {
      heading: "A four-week plan, five minutes a day",
      steps: [
        "Week 1: natural notes on the low E string. Find each one, then name it from a random fret.",
        "Week 2: add the A string. Mix the two so you can’t lean on the order.",
        "Week 3: learn one octave shape. From the low E or A string, go two strings over and two frets up for the same note.",
        "Week 4: fill in sharps and flats, then the B and high E strings. From the D or G string, that octave shape stretches to three frets.",
      ],
    },
    {
      heading: "Mistakes that slow people down",
      points: [
        {
          title: "Counting up from the open string every time",
          text: "It gets you there, but it never gets faster. Use frets 3, 5, 7 and 12 as landmarks and work from the closest one.",
        },
        {
          title: "Learning all six strings at once",
          text: "Everything blurs together. Get one string quick before you add the next.",
        },
        {
          title: "Forgetting the two small steps",
          text: "B to C and E to F are one fret apart. Every other natural note is two frets from the next.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "How long does it take to learn the fretboard?",
      a: "It depends on how often you practice. A few minutes most days beats one long session a week, because each day makes you remember it again. Being slow at first is normal: go for right answers, and speed follows.",
    },
    {
      q: "Do I need to read music?",
      a: "No. The trainer uses note names and a picture of the neck. Knowing the note names will make reading easier if you try it later.",
    },
    {
      q: "Does it work in other tunings?",
      a: "Yes. With an account you can switch to Drop D, half-step down, D standard, Open G or a tuning of your own, and the questions follow it.",
    },
    {
      q: "Can I use it left-handed or without a guitar?",
      a: "You don’t need a guitar with you, so it’s fine for the bus. The neck is drawn for right-handed players, but the notes sit on the same strings and frets whichever hand you play with.",
    },
  ],
  related: ["/neck-run", "/notes", "/tuner"],
  signUp: {
    heading: "Keep what you’ve learned",
    text: "A free account remembers which positions you know and which you miss, and opens the rest of the neck as you improve.",
  },
};
