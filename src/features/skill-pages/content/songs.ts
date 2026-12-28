import type { SkillGuide } from "../types";

export const songsGuide: SkillGuide = {
  path: "/songs",
  sections: [
    {
      heading: "How to get the chords of a song",
      steps: [
        "Paste a link to the song, or type its name.",
        "On a computer with Chrome, Edge or Opera, open the song in another tab and share that tab’s sound. Anywhere else, press Listen and play the song from a speaker or another device.",
        "Let the song play through once. Riffony has to hear it to find its chords.",
        "Press Stop and show chords, then wait while your device works them out.",
        "Play along. Tap any chord that sounds wrong and put in the right one.",
      ],
    },
    {
      heading: "What it gets right, and what it doesn’t",
      text: [
        "Riffony listens for which notes sound together and names the chord that fits best. It makes mistakes, more so with busy mixes, distorted guitars and unusual chords. Chords it isn’t sure about are dashed and marked with a question mark.",
        "It works from sound, so a link alone isn’t enough: the song has to play through once. After that the chords are saved, and pasting the same link in the same browser opens them at once.",
      ],
    },
    {
      heading: "Tips for a better result",
      points: [
        { title: "Share a tab if you can", text: "On a computer, sound straight from a tab has no room noise. Let any ad finish before the song starts." },
        { title: "Use a second device", text: "A phone hears its own speaker poorly. Play the song on something else." },
        { title: "Keep the room quiet", text: "Talking, singing along and fans all get in the way." },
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
      a: "Yes. The first time, the video has to play through once so Riffony can hear it. Nothing is downloaded from YouTube. Next time, the same link opens your saved chords, and you can play along with the video on the page if its owner allows that.",
    },
    {
      q: "Which other links work?",
      a: "Any site that plays the song in your browser, such as TikTok, Instagram, SoundCloud or Spotify. YouTube and TikTok videos can also play next to the chords. The rest open in their own tab.",
    },
    {
      q: "Can I do this on my phone?",
      a: "Phone browsers can’t hear another tab or app. Play the song on another device or a speaker and press Listen, or open an audio file.",
    },
    {
      q: "Is the song I play saved or sent?",
      a: "No. Sound from the microphone, a tab or a file is used on your device to find the chords, then forgotten. Only the chords, the song’s name and its link are kept.",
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
