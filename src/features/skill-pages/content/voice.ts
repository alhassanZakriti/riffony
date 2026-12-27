import type { SkillGuide } from "../types";

export const voiceGuide: SkillGuide = {
  path: "/voice",
  sections: [
    {
      heading: "How the pitch test works",
      text: [
        "Riffony gives you a pitch. You sing it, and then you see how close you came. Your browser will ask to use the microphone, because the test has to hear you. The audio is processed in your browser.",
      ],
    },
    {
      heading: "What cents mean",
      text: [
        "A cent is a small unit for measuring pitch. There are 100 cents in one half step, which is the distance of one fret on your guitar. There are 1,200 in an octave. So if you are 50 cents off, you are halfway to the next fret. If you are 10 cents off, you are one tenth of the way there.",
      ],
    },
    {
      heading: "Why guitar players should sing",
      text: [
        "When you can sing a note, you have a clear idea of it before your fingers move. That helps when you work out a melody, bend a string up to a target note, or add a backing vocal.",
      ],
    },
    {
      heading: "Try this with one string",
      steps: [
        "Play your open D string and let it ring.",
        "Hum the note, in whatever octave feels easy.",
        "Stop the string and keep humming.",
        "Play it again. Did you drift?",
      ],
    },
    {
      heading: "Common mistakes",
      points: [
        { title: "Starting before you listen", text: "Hear the pitch in your head first." },
        { title: "Sliding around", text: "Pick a note and hold it." },
        { title: "Singing too quietly", text: "Use a relaxed, normal voice in a quiet room." },
        { title: "Changing everything after one miss", text: "Look at several tries, not one." },
      ],
    },
  ],
  questions: [
    {
      q: "How do I test whether I can sing in tune?",
      a: "Listen to one pitch, sing it, and measure the gap. That is what this test does. Repeat it with several notes to get a fairer picture.",
    },
    {
      q: "How many cents off still sounds in tune?",
      a: "There is no single cutoff. It depends on the note’s length, the music around it, and the listener. Use your own past scores as the thing to beat.",
    },
    {
      q: "Why can’t I sing in tune?",
      a: "There can be several reasons. You may be starting too soon, reaching for a note outside your comfortable range, or losing the pitch as you hold it. Try an easier note and listen longer. This test measures how close you sang. It is not a diagnosis.",
    },
    {
      q: "Is my singing recorded?",
      a: "No. Your sound is never recorded, stored or sent. Only your scores are saved. The privacy policy has the details.",
    },
  ],
  related: [
    { path: "/notes", text: "Play back a note you hear" },
    { path: "/tuner", text: "Tune your guitar first" },
    { path: "/privacy", text: "How Riffony handles your microphone" },
  ],
  signUp: {
    heading: "Sing your first note",
    text: "Create a free account, allow the microphone and see how close you land. Your sound stays on your device.",
  },
};
