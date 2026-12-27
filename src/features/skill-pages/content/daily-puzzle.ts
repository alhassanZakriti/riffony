import type { SkillGuide } from "../types";

export const dailyPuzzleGuide: SkillGuide = {
  path: "/daily-puzzle",
  sections: [
    {
      heading: "How the daily puzzle works",
      steps: [
        "Open the page and play today’s puzzle. It takes about a minute.",
        "Take your time and answer once. For tempo puzzles, a close guess still scores.",
        "Share your result, and compare it with a friend who had the same puzzle.",
        "Come back tomorrow. Finishing one every day builds a streak.",
      ],
    },
    {
      heading: "Six kinds of puzzle",
      points: [
        { title: "Name that note", text: "Listen to a note and choose its name." },
        { title: "Catch the rhythm", text: "Hear a short pattern and pick the one you heard." },
        { title: "Guess the tempo", text: "Hear a few clicks and say how fast they were." },
        { title: "Fretboard note", text: "Name the note marked on the guitar neck." },
        { title: "Remember the sequence", text: "A few notes appear, then vanish. Pick the ones you saw." },
        { title: "Same or different?", text: "Hear two notes and decide if they match." },
      ],
    },
    {
      heading: "Why one a day is enough",
      text: [
        "A minute won’t make you a better musician by itself. What it does is keep your ears switched on, and show you which part of your playing you’ve been avoiding. If tempo puzzles always catch you out, you know what to practice this week.",
      ],
    },
    {
      heading: "Get more from each one",
      steps: [
        "Decide on your answer before you look at the choices.",
        "Say why: “it sounded like G” or “about walking pace”.",
        "If you missed it, spend two minutes on that skill while you still remember it.",
      ],
    },
    {
      heading: "Easy ways to lose points",
      points: [
        { title: "Playing with the sound off", text: "Most puzzles need your ears. Check the volume first." },
        { title: "Reading the neck upside down", text: "In fretboard puzzles the low E string is on top." },
        { title: "Rushing", text: "Nobody is timing you. Hear it again in your head before you choose." },
      ],
    },
  ],
  questions: [
    {
      q: "When does the next puzzle come out?",
      a: "At midnight UTC. In the US that’s 7 pm Eastern and 4 pm Pacific in winter, and an hour later in summer.",
    },
    {
      q: "Does everyone get the same puzzle?",
      a: "Yes. The puzzle depends only on the date, so you and your friends can compare results.",
    },
    {
      q: "Do I need an account?",
      a: "No. Without one, your streak is kept in this browser. With a free account it follows you to other devices.",
    },
    {
      q: "Do I need to play an instrument?",
      a: "No. Some puzzles ask about the guitar neck, but most only need your ears and your memory.",
    },
  ],
  related: ["/tempo", "/fretboard", "/notes"],
  signUp: {
    heading: "Keep your streak",
    text: "A free account saves your results and opens the training behind each puzzle.",
  },
};
