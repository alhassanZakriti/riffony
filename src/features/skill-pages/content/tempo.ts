import type { SkillGuide } from "../types";

export const tempoGuide: SkillGuide = {
  path: "/tempo",
  sections: [
    {
      heading: "How the BPM game works",
      text: ["Tempo trains two skills."],
      points: [
        { title: "Name the tempo", text: "Listen to a beat and decide how many beats per minute you hear." },
        { title: "Keep the tempo", text: "Follow the click, then carry on once it stops." },
      ],
      after: [
        "You always answer before you see the solution. That matters, because reading a number is easy and producing one from memory is the real work. New levels open when your scores are ready for them.",
      ],
    },
    {
      heading: "Learn a few tempos by heart",
      text: [
        "You don’t need to memorize every number. Start with three you can feel, then judge other beats against them.",
      ],
      points: [
        { title: "60 BPM", text: "One beat every second, like a ticking clock." },
        { title: "90 BPM", text: "Three beats every two seconds." },
        { title: "120 BPM", text: "Two beats every second." },
      ],
      after: [
        "When you hear a new beat, ask whether it’s slower or faster than the nearest one. A beat a little quicker than 90 but well short of 120 might be around 100. Make your guess, check it, and listen again with the right number in mind.",
      ],
    },
    {
      heading: "Why it helps your playing",
      text: [
        "If you can judge a tempo, you can count in a song closer to the speed you want. If you can hold one, a riff has a better chance of ending at the speed it started. The two skills support each other: a clear idea of the tempo gives you something to hold on to.",
      ],
    },
    {
      heading: "A small practice plan",
      steps: [
        "Warm up. Tap 60, then 120, against a clock with a second hand.",
        "Guess. Do a round of naming tempos. Say your answer before you second-guess it.",
        "Hold. Do a round where the click stops. Count quietly and keep your body moving.",
        "Play. Pick a riff you know and play it at one of the tempos you just heard.",
      ],
      after: ["Short, regular sessions are easier to keep up than one long session a week."],
    },
    {
      heading: "Common mistakes",
      points: [
        {
          title: "Counting double or half",
          text: "A slow beat with busy notes can fool you. 70 and 140 can fit the same groove, so find the main pulse before you guess.",
        },
        { title: "Rushing the silence", text: "Empty space feels longer than it is. Let each beat arrive." },
        { title: "Freezing up", text: "Keep a foot or your head moving so the pulse has somewhere to live." },
        {
          title: "Playing only at easy speeds",
          text: "Slow tempos leave more room between beats, and more room to drift.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "How can I improve my tempo recognition?",
      a: "Learn a few reference tempos, such as 60, 90, and 120 BPM. Compare each new beat with the nearest one, guess, then check. Repeat often in short sessions.",
    },
    {
      q: "Why practice guessing the tempo?",
      a: "It links the number to a feeling. That makes it easier to count in a song or notice when the band has changed speed.",
    },
    {
      q: "How do I stop speeding up when I play?",
      a: "Count subdivisions, such as “one and two and”, so the gaps feel full. Relax your picking hand, and practice with stretches of silence so you notice when you drift.",
    },
    {
      q: "How do I find a tempo without a metronome?",
      a: "Count the beats for 15 seconds and multiply by four. For example, 25 beats in 15 seconds is 100 BPM. It’s an estimate, but a handy one.",
    },
    {
      q: "Do I need an account for Tempo?",
      a: "Not for the timing test at the top of this page. To guess tempos and train at other speeds you need a free account, which saves your scores, streaks, and history across devices. No card is needed during early access.",
    },
  ],
  related: [
    { path: "/", name: "Timing test", text: "Rhythm timing test, with no account" },
    { path: "/fretboard", text: "Practice the notes on the neck" },
    { path: "/daily-puzzle", text: "Daily music puzzle" },
  ],
  signUp: {
    heading: "Ready to guess the BPM?",
    text: "A free account opens both exercises and keeps every score, so you can see yourself improve.",
  },
};
