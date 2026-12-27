import type { SkillGuide } from "../types";

export const fingersGuide: SkillGuide = {
  path: "/fingers",
  sections: [
    {
      heading: "How the finger game works",
      text: [
        "You get a cue for one finger. You answer with that finger, then see if you were right. On a phone, you tap that finger’s pad. On a computer, you press its key. It works for either hand, so your fretting and picking hands both get a turn. Levels open on scores, not hours.",
      ],
    },
    {
      heading: "Why finger independence helps your playing",
      text: [
        "Chord changes and fast lines ask for one clear decision after another: this finger, now. When the wrong finger jumps in, the change gets messy. A game strips that decision down to its simplest form, so you can notice which fingers you mix up. Then you take that to the guitar.",
      ],
    },
    {
      heading: "Know your finger numbers",
      text: [
        "On the fretting hand, guitar music numbers the fingers 1 for index, 2 for middle, 3 for ring, and 4 for pinky. Fingerstyle music often labels the picking hand p for thumb, i for index, m for middle, and a for ring.",
      ],
    },
    {
      heading: "Try this on your guitar",
      steps: [
        "Start at fret 5 on any string, with one finger per fret up to fret 8.",
        "Play fingers 1, 2, 3, 4, slowly and evenly.",
        "Change the order to 1, 3, 2, 4.",
        "Then try 4, 2, 3, 1. Say each number as you play it.",
      ],
    },
    {
      heading: "Common mistakes",
      points: [
        { title: "Going for speed first", text: "A fast wrong finger is still wrong." },
        { title: "Letting idle fingers fly away", text: "Keep them close to the strings." },
        { title: "Only working your strong hand", text: "Switch hands often." },
      ],
    },
  ],
  questions: [
    {
      q: "Do I need a guitar for this?",
      a: "No. Tap the pads on a phone, or press keys on a computer. A phone can’t tell which finger touched it, so that part is up to you.",
    },
    {
      q: "Why do my ring finger and pinky move together?",
      a: "Those two fingers are naturally linked in the hand, so many players notice it. Slow, single-finger patterns are a good way to work on moving one at a time.",
    },
    {
      q: "Should I always use one finger per fret?",
      a: "No. It is a useful starting position for single-note lines. Chords, stretches, and bends often call for something else.",
    },
    {
      q: "Is it okay to use a different finger from the usual one?",
      a: "Often, yes. If the notes ring clearly and you can reach the next shape in time, it can be a good choice. In this game, though, use the finger you are asked for.",
    },
  ],
  related: [
    { path: "/tempo", text: "Keep a steady beat after the click stops" },
    { path: "/notes", text: "Play notes on your own guitar" },
    { path: "/", name: "Timing test", text: "Test your timing, with no account" },
  ],
  signUp: {
    heading: "See how quickly each finger answers",
    text: "Create a free account to train all ten fingers and track your speed and accuracy over time.",
  },
};
