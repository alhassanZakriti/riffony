import type { SkillGuide } from "../types";

export const voiceGuide: SkillGuide = {
  path: "/voice",
  sections: [
    {
      heading: "How to practice singing in tune",
      steps: [
        "Listen to the tone all the way through before you make a sound.",
        "Hum it first, then open to “ah” on the same pitch.",
        "Watch where your voice sits: above the target line, below it or on it.",
        "Slide slowly until you land, and hold it there for a breath.",
      ],
      text: ["Sing at a volume you’d talk at. Loud singing hides the small adjustments you’re trying to learn."],
    },
    {
      heading: "Why seeing your pitch helps",
      text: [
        "From the inside, your voice sounds different: you hear it through your bones as well as the air. That makes it hard to tell slightly flat from right. A line on a screen gives you a second opinion while you’re still singing, so you can fix the note rather than hear about it later.",
        "Pitch is measured in cents, with 100 cents between two neighboring piano keys. The first level counts you as matched within 45 cents, and the last one within 18.",
      ],
    },
    {
      heading: "What you can train",
      points: [
        { title: "Pitch matching", text: "Hear a tone and sing it back in the same octave. Everyone starts here." },
        { title: "Holding steady", text: "Keep one note from drifting, which is what makes long notes sound sure." },
        { title: "Intervals and scales", text: "Sing the jump from one note to another, then whole scales in different keys." },
        { title: "Melodies from memory", text: "Hear a short phrase, then sing it with nothing to follow." },
      ],
      text: ["Warm-ups and a range finder are there too. New exercises open as your pitch matching improves."],
    },
    {
      heading: "Ten minutes, three times a week",
      steps: [
        "Two minutes: hum up and down, gently, in the middle of your voice.",
        "Four minutes: pitch matching. Don’t chase notes that feel too high or too low.",
        "Two minutes: hold one comfortable note and keep the line flat.",
        "Two minutes: sing one line of a song you know, then check its first and last notes.",
      ],
    },
    {
      heading: "What pulls you off pitch",
      points: [
        { title: "Running out of breath", text: "Notes sag at the end of a phrase. Breathe earlier, and take shorter phrases at first." },
        { title: "Picking the wrong octave", text: "If a note feels impossible, you may be aiming an octave too high or low. Choose the one that’s easy to reach." },
        { title: "Scooping up to every note", text: "Hear the pitch in your head first, then start on it." },
      ],
    },
  ],
  questions: [
    {
      q: "Can anyone learn to sing in tune?",
      a: "Most people can get better at it. True tone deafness is rare. More often, people hear the note well and need practice at making their voice go there.",
    },
    {
      q: "Do I need a special microphone?",
      a: "No. The one in your phone or laptop is enough. Use headphones if you can, so the microphone hears you and not the tone.",
    },
    {
      q: "Is my singing recorded?",
      a: "No. Your pitch is worked out in the browser, and the sound never leaves your device.",
    },
    {
      q: "I play guitar. Why train my voice?",
      a: "If you can sing a note, you can check it on the neck. It makes learning songs by ear and finding harmonies much easier.",
    },
  ],
  related: ["/notes", "/tuner", "/daily-puzzle"],
  signUp: {
    heading: "Sing your first note",
    text: "Create a free account, allow the microphone and see how close you land. Nobody else can hear it.",
  },
};
