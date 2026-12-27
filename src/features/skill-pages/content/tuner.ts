import type { SkillGuide } from "../types";

export const tunerGuide: SkillGuide = {
  path: "/tuner",
  sections: [
    {
      heading: "How to tune your guitar online",
      steps: [
        "Turn on the microphone and hold your phone or laptop near the guitar.",
        "Pluck one string and let it ring. The tuner works out which string it is.",
        "If it says too low, tighten the string. If it says too high, loosen it.",
        "Stop when it says in tune, and go on to the next string.",
        "Check all six once more. Tightening one string can pull the others slightly flat.",
      ],
      text: [
        "If the tuner picks the wrong string, tap the one you want. You also hear its note, so you can tune by ear.",
      ],
    },
    {
      heading: "Standard tuning, string by string",
      table: {
        caption: "Notes and pitches with A at 440 Hz",
        head: ["String", "Note", "Pitch"],
        rows: [
          ["6 (thickest)", "E2", "82.4 Hz"],
          ["5", "A2", "110.0 Hz"],
          ["4", "D3", "146.8 Hz"],
          ["3", "G3", "196.0 Hz"],
          ["2", "B3", "246.9 Hz"],
          ["1 (thinnest)", "E4", "329.6 Hz"],
        ],
      },
      text: [
        "You can also tune to Drop D, half-step down, D standard, Open G, DADGAD and Open D. Pick one under Tuning.",
      ],
    },
    {
      heading: "Why always tune up to the note",
      text: [
        "Turning a peg down leaves slack in the string and the gears, and that slack lets go while you play. If you go past the note, drop below it and come back up. It takes a second and the string stays put for longer.",
      ],
    },
    {
      heading: "Check yourself without the tuner",
      steps: [
        "Tune the low E string first.",
        "Play it at the fifth fret. That’s the note for the open A string.",
        "Do the same from A to D, and from D to G.",
        "From G to B, use the fourth fret instead.",
        "From B to high E, go back to the fifth fret.",
      ],
      text: ["Try this once a week and use the tuner to see how close you got. It’s good ear training."],
    },
    {
      heading: "When it won’t stay in tune",
      points: [
        { title: "New strings", text: "They stretch for the first few days. Pull each one gently away from the neck and tune again." },
        { title: "Old strings", text: "Worn strings go sharp or flat as you move up the neck. If the open string is right and the 12th fret isn’t, change them first." },
        { title: "Heat and cold", text: "Let the guitar get used to the room for a few minutes before you tune." },
      ],
    },
  ],
  questions: [
    {
      q: "Is the tuner really free?",
      a: "Yes. There’s nothing to install and no account to make.",
    },
    {
      q: "How accurate is it?",
      a: "It calls a string in tune within 5 cents of the target, which is a twentieth of the distance to the next fret. A quiet room and one string at a time give the best reading.",
    },
    {
      q: "Does it work with an electric guitar?",
      a: "Yes. Play through your amp, or hold an unplugged guitar close to the microphone.",
    },
    {
      q: "What does 440 Hz mean?",
      a: "It’s the pitch of the A above middle C that most musicians tune to. Leave it there unless you play with people who use another reference.",
    },
  ],
  related: ["/fretboard", "/notes", "/tempo"],
  signUp: {
    heading: "In tune? Now train",
    text: "A free account opens five skills: tempo, fingers, notes, fretboard and voice.",
  },
};
