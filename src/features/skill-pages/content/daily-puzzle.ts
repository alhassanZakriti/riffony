import type { SkillGuide } from "../types";

export const dailyPuzzleGuide: SkillGuide = {
  path: "/daily-puzzle",
  sections: [
    {
      heading: "How the daily puzzle works",
      text: [
        "There is one puzzle each day, and everyone gets the same one. Open the page, give your answer, and then see the solution. It takes about a minute, and you get one try at today’s puzzle.",
        "The type can change from day to day: name a note you hear, decide if two sounds are the same or different, remember a sequence, name a note on the fretboard, guess a tempo, or catch a rhythm.",
      ],
    },
    {
      heading: "When a new puzzle arrives",
      text: [
        "The puzzle changes with the UTC day, at midnight UTC. During US standard time, that is 7 p.m. Eastern and 4 p.m. Pacific the day before. During daylight saving time, it is 8 p.m. Eastern and 5 p.m. Pacific.",
      ],
    },
    {
      heading: "Why one small puzzle is worth it",
      text: [
        "Some days there is no time for a full practice session. A one-minute puzzle is easy to fit in, and it gives you a reason to think about music that day. Because everyone gets the same one, it is also a fun thing to compare with a bandmate, a student, or your teacher.",
      ],
    },
    {
      heading: "Try this: make it your warm-up",
      steps: [
        "Get your guitar out before you open the puzzle.",
        "Answer without help.",
        "Look at the solution, right or wrong.",
        "Play something related on your guitar for five minutes.",
      ],
      after: ["The puzzle is the spark. The five minutes after it are the practice."],
    },
    {
      heading: "Common mistakes",
      points: [
        { title: "Guessing just to finish", text: "Commit to an answer you can explain." },
        { title: "Closing the page after a miss", text: "The solution is the useful part." },
        { title: "Sharing the answer too early", text: "Your friends have the same puzzle." },
      ],
    },
  ],
  questions: [
    { q: "Do I need an account?", a: "No. Open the page and play." },
    {
      q: "When does the puzzle change?",
      a: "At midnight UTC, which is 7 p.m. Eastern in winter and 8 p.m. in summer.",
    },
    {
      q: "Is there a daily music game made for guitar players?",
      a: "Yes, this is one. It is short, it changes every day, and it comes from an app made for guitar players.",
    },
    {
      q: "Can I play more than one a day?",
      a: "There is one new puzzle a day, and you can open earlier ones on the same page for practice. Only today’s puzzle earns XP.",
    },
  ],
  related: [
    { path: "/", name: "Timing test", text: "Take the rhythm timing test" },
    { path: "/tempo", text: "Guess the BPM by ear" },
    { path: "/neck-run", text: "Play the 3D neck game" },
  ],
  signUp: {
    heading: "Keep your streak going",
    text: "A free account saves your streak and your scores, on any device.",
  },
};
