import type { SkillGuide } from "../types";

export const tunerGuide: SkillGuide = {
  path: "/tuner",
  sections: [
    {
      heading: "How to tune your guitar",
      steps: [
        "Press Turn on microphone and allow access when your browser asks.",
        "Choose a tuning.",
        "Pluck one string and let it ring.",
        "Match the middle line. If the note is flat (too low), tighten the string. If it’s sharp (too high), loosen it.",
        "Once all six strings are done, check them again. Changing one string can shift the others slightly.",
      ],
    },
    {
      heading: "Standard tuning, string by string",
      text: [
        "From the thickest string to the thinnest, standard tuning is E A D G B E. The thickest is string 6, or Low E. The thinnest is string 1, or high E, two octaves above it.",
      ],
    },
    {
      heading: "Tips for a steadier note",
      points: [
        {
          title: "Tune up to the note",
          text: "If you go past it, drop below and come back up. This helps take slack out of the string.",
        },
        { title: "Pluck gently", text: "A hard pluck can push the pitch sharp for a moment." },
        { title: "Quiet the other strings", text: "Rest your hand on the strings you aren’t tuning." },
        { title: "Get close", text: "Move closer to the microphone and away from fans, TVs, and other players." },
      ],
    },
    {
      heading: "Tuned up? Play something",
      text: [
        "A guitar that’s in tune makes note practice more useful. Name a few notes on the neck, or see how well you hold a beat.",
      ],
    },
  ],
  questions: [
    {
      q: "Which tunings does it have?",
      a: "There are seven: Standard, Drop D, Half-step down, D standard, Open G, DADGAD, and Open D.",
    },
    {
      q: "Why can’t the tuner hear my guitar?",
      a: "Check that your browser has permission to use the microphone and that the right microphone is selected. Then move closer and play one string at a time. An unplugged electric guitar is quiet, so hold it near the mic.",
    },
    {
      q: "Is my microphone recorded?",
      a: "No. Your sound is never recorded, stored or sent. The pitch is worked out in your browser, and Riffony asks for the microphone only when a tool needs it.",
    },
    {
      q: "How do I tune to drop D?",
      a: "Choose Drop D in the tuning list, or start in standard tuning, then lower the Low E string by one whole step, to D. It should match your open D string, one octave lower.",
    },
    {
      q: "Do I need an account?",
      a: "No. Open the page, allow the microphone, and tune.",
    },
  ],
  related: [
    { path: "/fretboard", text: "Guitar fretboard note quiz" },
    { path: "/", name: "Timing test", text: "Test your timing, with no account" },
  ],
  signUp: {
    heading: "In tune? Now train",
    text: "A free account opens five skills: tempo, fingers, notes, fretboard and voice.",
  },
};
