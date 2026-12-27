import type { SkillGuide } from "../types";

export const notesGuide: SkillGuide = {
  path: "/notes",
  sections: [
    {
      heading: "How note practice works",
      text: [
        "You get one note at a time. At first you see its name. At higher levels you only hear it. You play your answer on your own instrument, and then you see if you got it. Your account keeps your scores and history, and new levels open when your scores are ready for them.",
      ],
    },
    {
      heading: "Why play it instead of picking an answer",
      text: [
        "Knowing that a note is called C is one skill. Getting your hand to a C is another. Playing the answer trains both together, and it is closer to what you do in a song. The notes you hear add a third part: matching a sound in your head to a place on the neck.",
      ],
    },
    {
      heading: "Try this: one note, five places",
      text: [
        "Take middle C as it sounds on a guitar in standard tuning. Play it at fret 1 on the B string, then fret 5 on the G string, fret 10 on the D string, and fret 15 on the A string. If your guitar has 20 frets or more, finish at fret 20 on the low E. Same pitch, five places, five slightly different tones.",
      ],
    },
    {
      heading: "Common mistakes",
      points: [
        { title: "Always using the same spot", text: "Most notes live in more than one place. Try a second one." },
        { title: "Hunting by sound alone", text: "When you see a note, say its name before you play it." },
        {
          title: "Racing",
          text: "Every note has a time limit, but a fast wrong note doesn’t help. Get it right first, on the early levels where you have longest.",
        },
        {
          title: "Skipping sharps and flats",
          text: "Remember that one fret can have two names, such as F sharp and G flat.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "Can the game listen to my real guitar?",
      a: "Yes, through your microphone. If your instrument sends MIDI, you can switch to that in Settings. Your sound is never recorded, stored or sent.",
    },
    {
      q: "Does it show standard notation or note names?",
      a: "It shows letter names, not standard notation. At higher levels you only hear the note.",
    },
    {
      q: "How do I practice playing back a note I hear?",
      a: "Listen once and hum it. Then find it on one string, moving up if your note is too low and down if it is too high. Check the answer only after you commit.",
    },
    {
      q: "Do I need an account?",
      a: "Yes, a free one. It saves your progress across devices.",
    },
  ],
  related: [
    { path: "/fretboard", text: "Learn where the notes sit on the neck" },
    { path: "/tuner", text: "Tune up before you start" },
    { path: "/voice", text: "Sing the note first" },
  ],
  signUp: {
    heading: "Play your first notes",
    text: "Create a free account and start with a handful of natural notes. Your progress on each string is saved.",
  },
};
