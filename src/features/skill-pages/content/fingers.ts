import type { SkillGuide } from "../types";

export const fingersGuide: SkillGuide = {
  path: "/fingers",
  sections: [
    {
      heading: "Three exercises with your guitar",
      text: ["Play these slowly and evenly. If a finger tenses up or lifts high off the strings, slow down."],
      points: [
        {
          title: "The spider",
          text: "Put fingers 1, 2, 3 and 4 on frets 5, 6, 7 and 8 of the low E string, one note each. Move to the next string without lifting a finger until its next note is due.",
        },
        {
          title: "Awkward pairs",
          text: "On one string, alternate only fingers 3 and 4 for 30 seconds, then 2 and 4. These pairs are the least independent for most people, so they gain the most.",
        },
        {
          title: "Thumb against fingers",
          text: "With your picking hand, keep the thumb steady on the low E string. Add index, middle and ring on the G, B and high E strings, one per beat, without letting the thumb wobble.",
        },
      ],
    },
    {
      heading: "What the finger trainer adds",
      steps: [
        "A finger is called, on your left or right hand.",
        "On a phone, tap that finger’s pad. On a computer, press its key.",
        "Speed only counts when you use the right finger, so guessing doesn’t help.",
      ],
      text: [
        "It works on the step before the guitar: getting the message to the right finger quickly. The time you’re given shrinks from 1.8 seconds at the first level to under a second at the last. You can train both hands, one hand or a single finger.",
        "A phone can’t see which finger touched the screen, so that part relies on you being honest.",
      ],
    },
    {
      heading: "Finger names you’ll see",
      text: ["Guitar music labels the two hands differently. The trainer uses the picking-hand letters."],
      table: {
        caption: "Finger names for each hand",
        head: ["Finger", "Fretting hand", "Picking hand"],
        rows: [
          ["Thumb", "T", "P"],
          ["Index", "1", "I"],
          ["Middle", "2", "M"],
          ["Ring", "3", "A"],
          ["Pinky", "4", "C"],
        ],
      },
    },
    {
      heading: "Why some fingers copy each other",
      text: [
        "Your ring and little fingers share tendons and muscle with their neighbors, so a bit of shared movement is normal and never fully goes away. What practice improves is control: a smaller movement in the fingers that should stay still, and a quicker, cleaner start in the one you want.",
      ],
    },
    {
      heading: "A five-minute daily routine",
      steps: [
        "One minute: open and close both hands gently until they’re warm.",
        "One minute: the finger trainer on your weaker hand.",
        "Two minutes: the spider, with a metronome at 60 BPM and one note per click.",
        "One minute: your worst pair of fingers, at whatever speed stays relaxed.",
      ],
    },
    {
      heading: "Common mistakes",
      points: [
        { title: "Going fast too soon", text: "You end up practicing the unevenness. Add 5 BPM only when it sounds clean." },
        { title: "Squeezing the neck", text: "Press just hard enough for the note to ring. Extra pressure ties your fingers together." },
        { title: "Playing through pain", text: "Tired is fine; sharp pain, tingling or numbness isn’t. Stop, and see a doctor if it keeps coming back." },
      ],
    },
  ],
  questions: [
    {
      q: "How long until I notice a difference?",
      a: "It varies from person to person. Short daily practice helps more than one long session, and you’ll usually notice cleaner chord changes before you notice speed.",
    },
    {
      q: "Do finger strengtheners help?",
      a: "Playing guitar needs little strength. Timing and relaxation matter more, so a few minutes of slow, clean exercises are a better use of your time.",
    },
    {
      q: "Can I train without a guitar?",
      a: "You can train the reaction part anywhere with the finger trainer. You still need the guitar for pressure, stretch and sound.",
    },
  ],
  related: ["/tempo", "/fretboard", "/neck-run"],
  signUp: {
    heading: "See how quickly each finger answers",
    text: "Create a free account to train all ten fingers and track your speed and accuracy over time.",
  },
};
