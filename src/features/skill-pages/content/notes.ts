import type { SkillGuide } from "../types";

export const notesGuide: SkillGuide = {
  path: "/notes",
  sections: [
    {
      heading: "How a session goes",
      steps: [
        "Choose your instrument: guitar, piano or your voice.",
        "Let the microphone listen for a quiet moment, so it can tell soft notes from room noise.",
        "A note appears. Play that pitch, in the right octave.",
        "The app hears what you played, tells you at once, and moves on to the next one.",
      ],
      text: [
        "A MIDI keyboard works too. The microphone is only used to detect pitch, and the sound never leaves your device.",
      ],
    },
    {
      heading: "From seeing a note to hearing it",
      text: [
        "Early levels show the note’s name and play it for you, so your eyes, ears and hands meet on the same pitch. Later the sound goes away and you work from the name. At the hardest level the name goes away instead, and you find the note by ear alone.",
        "On guitar you start with natural notes on the low E string, up to the fifth fret. Higher frets and the next strings open once most of your recent answers are right.",
      ],
    },
    {
      heading: "Why play it instead of tapping an answer",
      text: [
        "In a song, knowing a note means your hand is already there. Picking “G” from a list trains the word. Playing G trains the word, the place and the sound together, which is the version you need on stage or in a rehearsal.",
        "Being asked in a random order matters too. Playing up a scale lets the last note tell you the next one, and a random order takes that help away.",
      ],
    },
    {
      heading: "Ten minutes that work",
      steps: [
        "Two minutes: tune up, then play each note you’re learning once while saying its name.",
        "Five minutes: one session. Look at your hands as little as you can.",
        "Two minutes: take the notes you missed and find each one in a second place.",
        "One minute: hum a note first, then play it and see how close you were.",
      ],
    },
    {
      heading: "If the app doesn’t hear you right",
      points: [
        {
          title: "Two strings are ringing",
          text: "It listens for one note at a time. Mute the strings you aren’t playing.",
        },
        {
          title: "The guitar is out of tune",
          text: "A string that is far enough off reads as its neighbor. Check the tuner before you start.",
        },
        {
          title: "Right note, wrong octave",
          text: "The octave counts. Look at the number after the note name: E2 is the open low string and E4 is the open high one.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "What is note recognition?",
      a: "Knowing a note as soon as you see its name or hear it, without working it out. It helps with learning songs, playing by ear and talking to other musicians.",
    },
    {
      q: "Do I need perfect pitch?",
      a: "No. The early levels show you the note. By the time you work by ear, you’re comparing each sound with pitches you’ve played many times.",
    },
    {
      q: "Can I use an electric guitar?",
      a: "Yes, as long as the microphone can hear it. Play through an amp, or sit close to the microphone if you’re unplugged.",
    },
    {
      q: "Is my microphone recorded?",
      a: "No. The pitch is worked out in your browser, and the sound isn’t saved or sent anywhere.",
    },
  ],
  related: ["/fretboard", "/voice", "/tuner"],
  signUp: {
    heading: "Play your first notes",
    text: "Create a free account, pick your instrument and start with a handful of natural notes. Your progress on each string is saved.",
  },
};
