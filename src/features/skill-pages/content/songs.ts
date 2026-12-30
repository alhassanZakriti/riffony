import type { SkillGuide } from "../types";

export const songsGuide: SkillGuide = {
  path: "/songs",
  sections: [
    {
      heading: "How to get the chords of a song",
      steps: [
        "Paste a link to the song, or type its name.",
        "If we have the song, its chords open at once.",
        "If we don’t, press Request this song, so we know people want it.",
        "Don’t want to wait? Add it yourself from an audio file or by playing it once, and Riffony works out the chords on your device.",
        "Play along. Tap any chord that sounds wrong and put in the right one.",
      ],
    },
    {
      heading: "What it gets right, and what it doesn’t",
      text: [
        "Popular songs come as written charts: the main chords at the song’s usual speed. Charts marked “Chords not checked yet” were written without a musician going through them, so expect some mistakes.",
        "When you add a song yourself, Riffony listens for which notes sound together and names the chord that fits best. It makes mistakes, more so with busy mixes, distorted guitars and unusual chords. Chords it isn’t sure about are dashed and marked with a question mark.",
        "A link tells us which song you want. If we don’t have it, the link alone isn’t enough: the song has to play through once. After that the chords are saved, and pasting the same link in the same browser opens them at once.",
      ],
    },
    {
      heading: "Tips for adding a song yourself",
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
      a: "Yes. We ask YouTube what the video is called and look for that song. If we have it, the chords open. If we don’t, you can request it, or play it through once so Riffony can hear it. The video’s sound is never downloaded.",
    },
    {
      q: "Which other links work?",
      a: "Links from YouTube, TikTok, Spotify and SoundCloud tell us the song’s name. For Instagram and other sites, we ask you to type it.",
    },
    {
      q: "What happens when I request a song?",
      a: "We count it, together with everyone else who asked for the same song. We don’t keep who asked, so we can’t tell you when it is ready.",
    },
    {
      q: "Can I add a song on my phone?",
      a: "Phone browsers can’t hear another tab or app. Play the song on another device or a speaker and press Listen, or open an audio file.",
    },
    {
      q: "Is the song I play saved or sent?",
      a: "No. Sound from the microphone, a tab or a file is used on your device to find the chords, then forgotten. Only the chords, the song’s name and its link are kept.",
    },
    {
      q: "Where are my songs kept?",
      a: "Songs you add or change are kept in this browser, on this device only. They don’t follow you to another device, and clearing your browser’s data removes them.",
    },
    {
      q: "Does it show lyrics or tabs?",
      a: "Traditional songs show their words, timed to the chords. Other songs show chords only. For tabs, the link on this page looks the song up on Songsterr.",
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
