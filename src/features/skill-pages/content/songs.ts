import type { SkillGuide } from "../types";

export const songsGuide: SkillGuide = {
  path: "/songs",
  sections: [
    {
      heading: "How to get the chords of a song",
      steps: [
        "Type the song’s name. If you pasted a link, open the song from there and type its name.",
        "If it isn’t listed, press Listen and allow the microphone.",
        "Play the song from a speaker or another device, close to this one.",
        "Press Stop and show chords, then wait while your device works them out.",
        "Play along. Tap any chord that sounds wrong and put in the right one.",
      ],
    },
    {
      heading: "What it gets right, and what it doesn’t",
      text: [
        "Riffony listens for which notes sound together and names the chord that fits best. It makes mistakes, more so with busy mixes, distorted guitars and unusual chords. Chords it isn’t sure about are dashed and marked with a question mark.",
        "It works from sound, not from links. A pasted link is only there to open the song on its own site.",
      ],
    },
    {
      heading: "Tips for a better result",
      points: [
        { title: "Use a second device", text: "A phone hears its own speaker poorly. Play the song on something else." },
        { title: "Keep the room quiet", text: "Talking, singing along and fans all get in the way." },
        { title: "Use a file if you have one", text: "An audio file has no room noise, so it usually works better than the microphone." },
        { title: "Start at the beginning", text: "Then the chords line up with the song when you play along." },
      ],
    },
    {
      heading: "Make it easier to play",
      text: [
        "Slow the song to 75% or 50%, loop the part you’re stuck on, or switch on Easy chords. A capo or a new key can swap hard shapes for ones you know. You can see each chord on guitar, piano, ukulele, bass, mandolin or banjo.",
      ],
    },
  ],
  questions: [
    {
      q: "Can I paste a YouTube link?",
      a: "You can paste it to open the video on YouTube, but Riffony doesn’t read sound from links. Play the video on another device and press Listen.",
    },
    {
      q: "Is the song I play saved or sent?",
      a: "No. The sound is used on your device to find the chords, then forgotten. Only the chords and the song’s name are kept.",
    },
    {
      q: "Where are my songs kept?",
      a: "In this browser, on this device only. They don’t follow you to another device, and clearing your browser’s data removes them.",
    },
    {
      q: "Does it show lyrics or tabs?",
      a: "No, only chords. For tabs, the link on this page looks the song up on Songsterr.",
    },
    { q: "Do I need an account?", a: "No. Everything on this page works without one." },
  ],
  related: [
    { path: "/tuner", text: "Tune up before you play" },
    { path: "/fretboard", text: "Guitar fretboard note quiz" },
  ],
  signUp: {
    heading: "Got the chords? Train the rest",
    text: "A free account opens five skills: tempo, fingers, notes, fretboard and voice.",
  },
};
