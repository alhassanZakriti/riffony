import type { SkillGuide } from "../types";

export const tempoGuide: SkillGuide = {
  path: "/tempo",
  sections: [
    {
      heading: "How the rhythm test works",
      steps: [
        "Turn your sound on and press Start the click. You hear four clicks at 100 BPM.",
        "The clicks stop. Keep tapping for eight more beats, on the screen or with the space bar.",
        "Read your result: how far from the beat you were on average, and whether you lean early or late.",
      ],
    },
    {
      heading: "What your score means",
      text: [
        "At 100 BPM a beat lasts 600 milliseconds. Being 30 ms out is a twentieth of a beat; 60 ms is a tenth. The same slip matters more as the music gets faster, because each beat is shorter.",
        "Headphones and speakers add a delay of their own, and Bluetooth adds the most. Use the phone’s speaker or a cable for a fair result, and compare yourself with your own last score rather than someone else’s.",
      ],
      table: {
        caption: "How long one beat lasts",
        head: ["Tempo", "One beat", "Half a beat"],
        rows: [
          ["60 BPM", "1000 ms", "500 ms"],
          ["80 BPM", "750 ms", "375 ms"],
          ["100 BPM", "600 ms", "300 ms"],
          ["120 BPM", "500 ms", "250 ms"],
          ["140 BPM", "429 ms", "214 ms"],
        ],
      },
    },
    {
      heading: "Why the click has to stop",
      text: [
        "Playing along with a metronome shows that you can follow. It hides what happens on your own, because every click quietly corrects you. Silence takes that help away, so you hear your own pulse and whether it creeps.",
        "The full Tempo training does this at different speeds, with quarter notes, eighths and triplets. A second exercise plays a short groove and asks you to say how fast it is.",
      ],
    },
    {
      heading: "A week of timing practice",
      steps: [
        "Days 1 and 2: take the test three times and write down whether you rush or drag.",
        "Days 3 and 4: set a metronome to half your song’s tempo and treat each click as beats 2 and 4.",
        "Day 5: play one bar with the click, then one bar without it. Notice where you are when it returns.",
        "Day 6: do the same with a riff you know well, slower than feels natural.",
        "Day 7: take the test again and compare.",
      ],
    },
    {
      heading: "Why people rush or drag",
      points: [
        {
          title: "Hurrying through the gaps",
          text: "Long notes and rests feel empty, so the next beat arrives early. Count the silence out loud.",
        },
        {
          title: "Slowing down for the hard part",
          text: "If one chord change always lands late, practice the whole passage at the speed where that change is comfortable.",
        },
        {
          title: "Tapping harder to stay on time",
          text: "Tension makes your taps less even. Keep the movement small and let a foot or your head carry the pulse.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "What is a good score on the rhythm test?",
      a: "There’s no pass mark. Your device adds some delay, so the useful number is your own trend: take the test on the same phone or computer and watch the average come down.",
    },
    {
      q: "Should I stop using a metronome?",
      a: "No. Use it to learn a part and to check yourself. Then take it away for a few bars at a time, so keeping the beat becomes your job.",
    },
    {
      q: "Is this only for drummers?",
      a: "No. Guitarists, pianists and singers all need a steady pulse, and most of the time nobody is counting for them.",
    },
    {
      q: "Do I need an account for the test?",
      a: "No. You only need one to save your scores and to train at other tempos and note lengths.",
    },
  ],
  related: ["/fingers", "/daily-puzzle", "/fretboard"],
  signUp: {
    heading: "Train your timing past this test",
    text: "A free account takes you from 60 to 140 BPM, adds eighths and triplets, and keeps every score so you can see yourself improve.",
  },
};
