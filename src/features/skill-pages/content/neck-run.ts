import type { SkillGuide } from "../types";

export const neckRunGuide: SkillGuide = {
  path: "/neck-run",
  sections: [
    {
      heading: "How Neck Run works",
      text: [
        "You travel along a 3D guitar neck. Riffony calls a note, and a gate comes toward you. Your job is to be on the string that has that note when the gate arrives. Then another note is called, and you go again. There is nothing to install.",
      ],
    },
    {
      heading: "Why a moving game helps",
      text: [
        "In a song, you don’t get all day to find a note. Neck Run adds that small bit of pressure. You get the note, choose a string, and commit. It uses real note names, so what you practice here has the same names on your own guitar.",
      ],
    },
    {
      heading: "Try this: read across one fret",
      text: [
        "Most players learn along a string. Neck Run rewards thinking across the strings too. In standard tuning, the notes at fret 5, from the low E string to the high E string, are A, D, G, C, E, and A. Say them out loud a few times. Tomorrow, do the same with fret 7: B, E, A, D, F sharp, and B.",
      ],
    },
    {
      heading: "Common mistakes",
      points: [
        { title: "Steering before you know", text: "Name the string in your head, then move." },
        {
          title: "Counting up from the open string every time",
          text: "Learn a few landmark frets and work from those.",
        },
        {
          title: "Forgetting the B string",
          text: "It is tuned four half steps above G. Every other neighboring pair is five apart, so patterns shift there.",
        },
        { title: "Playing only on screen", text: "After a run, find three of the same notes on your guitar." },
      ],
    },
  ],
  questions: [
    {
      q: "Is Neck Run too hard for a beginner?",
      a: "It helps to know the names of the open strings first: E, A, D, G, B, and E. If the gates feel too fast, spend some time with the Fretboard questions, which wait for your answer, and come back.",
    },
    {
      q: "Is this an arcade game where I play along to songs?",
      a: "No. You are not matching colored buttons to a track. Each gate asks for a real note on a guitar neck.",
    },
    {
      q: "How do I steer?",
      a: "Swipe on a phone. On a computer, use the arrow keys, A and D, or the mouse. You don’t need a guitar.",
    },
    {
      q: "Does it work on my phone?",
      a: "Yes, in your phone’s browser, held upright.",
    },
  ],
  related: [
    { path: "/fretboard", text: "Take the fretboard note quiz" },
    { path: "/notes", text: "Play the notes on your own guitar" },
    { path: "/daily-puzzle", text: "Try today’s puzzle" },
  ],
  signUp: {
    heading: "Ready for your first run?",
    text: "Create a free account to play every level and keep your top scores.",
  },
};
