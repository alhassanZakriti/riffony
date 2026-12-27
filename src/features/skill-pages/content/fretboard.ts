import type { SkillGuide } from "../types";

export const fretboardGuide: SkillGuide = {
  path: "/fretboard",
  sections: [
    {
      heading: "How the fretboard quiz works",
      text: [
        "Each question gives you a string and a fret. You choose the note from the letter buttons, then see whether you were right. The 5 free questions stay on the Low E string and use natural notes only.",
        "With an account, a full session is 20 questions unless you change the length, and the notes you miss come back. Later stages add the other strings and ask you to find notes and octaves on the neck.",
      ],
    },
    {
      heading: "Start with the natural notes",
      text: [
        "There are 12 notes, but only seven have plain letter names: A, B, C, D, E, F, and G. Learn those first.",
      ],
      tables: [
        {
          caption: "Natural notes on the Low E string in standard tuning",
          head: ["Fret", "0", "1", "3", "5", "7", "8", "10", "12"],
          rows: [["Note", "E", "F", "G", "A", "B", "C", "D", "E"]],
        },
      ],
      after: [
        "Most natural notes are two frets apart. The two exceptions are E to F and B to C, which are one fret apart. Remember those two half steps and you can work out any string from its open note.",
      ],
    },
    {
      heading: "Use the 12th fret",
      text: [
        "At fret 12, every string reaches its open note again, one octave higher. From there the pattern repeats. Low E, fret 1 is F, so Low E, fret 13 is F too. Learn frets 0 to 11 and you know the names above them.",
      ],
    },
    {
      heading: "Find octaves with one shape",
      text: [
        "From a note on the Low E string, go two strings over and two frets up. That’s the same note, one octave higher. Low E, fret 3 is G, and D string, fret 5 is G. The same shape works from the A string to the G string: A string, fret 3 is C, and G string, fret 5 is C.",
        "Starting on the D or G string, go up three frets instead of two, because of how the B string is tuned. D string, fret 2 is E, and B string, fret 5 is E.",
      ],
    },
    {
      heading: "Sharps and flats: one fret, two names",
      text: [
        "The note between F and G is called F sharp or G flat. On the Low E string it’s at fret 2. Both names mean the same fret. The song’s key usually decides which one you see.",
      ],
    },
    {
      heading: "A small practice plan",
      steps: [
        "Say the natural notes on one string, going up and then down.",
        "Take a round of the quiz.",
        "Find each note you missed on your own guitar and say its name.",
        "Add a new string when the last one feels steady.",
      ],
    },
    {
      heading: "Common mistakes",
      points: [
        { title: "Always counting up from the open string", text: "Use frets 5, 7, and 12 as landmarks." },
        { title: "Learning only in order", text: "Songs jump around, so practice random notes too." },
        { title: "Putting a fret between E and F, or B and C", text: "There isn’t one." },
      ],
    },
  ],
  questions: [
    {
      q: "What is the easiest way to learn the note names on the fretboard?",
      a: "Start with the natural notes on the Low E string, then the A string. Use octave shapes to find the same notes on other strings, and quiz yourself in random order.",
    },
    {
      q: "Do note names matter if I already know shapes?",
      a: "Both help. Shapes show you how to move. Names tell you where you are, which helps when someone calls out a key or a chord.",
    },
    {
      q: "Will an on-screen quiz carry over to a real guitar?",
      a: "It trains the naming part. To connect it with your hands, play each missed note on your guitar after the session.",
    },
    {
      q: "Is the quiz timed?",
      a: "There’s no countdown, so each question waits for your answer. Quick right answers do score higher.",
    },
    {
      q: "How long should I practice each day?",
      a: "There’s no magic number. One 20-question session is a sensible size, and you can stop while you’re still paying attention.",
    },
    {
      q: "Do I need an account?",
      a: "Not for the first 5 questions. A free account gives you full sessions and saves your progress. It’s free during early access, with no card.",
    },
  ],
  related: [
    { path: "/notes", text: "Play the note you see" },
    { path: "/neck-run", text: "3D guitar note game" },
    { path: "/tuner", text: "Tune your guitar first" },
  ],
  signUp: {
    heading: "Keep what you’ve learned",
    text: "A free account remembers which positions you know and which you miss, and opens the rest of the neck as you improve.",
  },
};
