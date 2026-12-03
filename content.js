/* ==========================================================================
   CONTENT — every word on the site lives here.
   Edit freely. Keep the quotes and commas intact and you can't break anything.
   ========================================================================== */

window.CONTENT = {

  name: "Eugenia",
  birthday: "December 4",

  meta: {
    title: "For Eugenia",
    description: "A small thing, made by hand."
  },

  /* ---------- Background audio ---------- */
  audio: {
    src: "audio/nuvole-bianche.mp3",  // the song, starts on her first tap (keep it inside the audio folder)
    volume: 0.55,            // 0 to 1
    muteLabel: "Mute music",
    unmuteLabel: "Play music"
  },

  /* ---------- Scene 1 · Intro ---------- */
  intro: {
    loadingLabel: "Loading",
    // small status lines that cycle under the counter while it "loads"
    statusLines: [
      "Hi, I'm Patrick😂",
      "Hi, I'm Eugenia😎",
      "'You were looking funny when you approached me.🤣'",
      "normally .......ended up up using it for our project name 💗"
    ],
    stallLines: [
      "almost there",
      "hm.",
      "this is taking a while"
    ],
    errorTitle: "error",
    errorDetail: "the system has encountered an error by OBOLO😂.",
    invite: "Tap here if you want to know the Eugenia I got to know",
    wink: true,              // little winking face after the line; false to remove
    tap: "",                 // small handwritten hint under the line; leave "" to hide it
    tapAria: "Begin"
  },

  /* ---------- Scene 2 · Seven things I know about her ----------
     One entry per page. As she taps through, the pages spell `word` on the
     water (the meaning of her name). The letters are spread over the pages;
     the pages in between drop a small light instead.
       line    – the big sentence
       aside   – the small handwritten one under it ("" to leave it out)
       drawing – the constellation: smile, heart, eye, lighthouse, sun, boat, birds
  */
  things: {
    chapter: { eyebrow: "Part one", title: "Seven things I know about you" },
    word: "NOBLE",
    meaning: "Eugenia means \u201Cnoble\u201D.",
    meaningAside: "Of course it does.",
    of: "of",                            // "1 of 7"
    hint: "tap for the next one",
    lastHint: "tap to keep going",
    nextAria: "Next",
    items: [
      { drawing: "smile",      line: "To the girl that makes me small when she is around ",                  aside: "Omo she doesn't give a damn about your hard guy stuffs oo 🤣🤣😂" },
      { drawing: "heart",      line: "To the girl that really means it when she is sacrificing something for you ", aside: "You can't tell her what to do oo but when she decides to do something for you ...it is priceless 💗" },
      { drawing: "eye",        line: "To the girl that is never moved by mere words ",    aside: "No no no .you can't lick her brains 😂" },
      { drawing: "lighthouse", line: "To the girl that made me believe in love again ",                  aside: "she chose me with sakora ....with a f**king sakora😭💗😂" },
      { drawing: "sun",        line: "To chef Olololo",     aside: "10 times better than chef Abby....our chef abby 😂" },
      { drawing: "boat",       line: "To miss I dont care ooo ",                  aside: "but still she puts her self there when her freinds need her .....I know you will deny it but its fact 😂" },
      { drawing: "birds",      line: "Last but not least ..... to the most honest person I know as of now ",                          aside: "You might think you are not loyal but an honest person is more than just a loyal person 💗" }
    ]
  },

  /* ---------- Scene 3 · Thank you ---------- */
  thanks: {
    chapter: { eyebrow: "Part two", title: "How you've impacted my life" },
    heading: "Now the part I don't say enough.",
    lines: [
      "I actually wanted to live a solo life when I got to L400 ",
      "That even explains the bald hair I had when I got to L400 😂",
      "But from that day , You made me realise what it means to be loved not just as people who wanna start something , but as a true friend💗 "
    ],
    last: "And for that, I am and forever will be grateful.",
    hint: "one last question🙃",
    nextAria: "Continue"
  },

  /* ---------- Scene 4 · The question ----------
     Every answer leads to the finale; each one has its own reply.
     Want only one right answer? Set `answer` to its position (0 = first)
     and the others will show `wrong` instead.
  */
  question: {
    chapter: { eyebrow: "Part three", title: "The adult question" },
    eyebrow: "Be honest.",
    prompt: "So, are you ready to be an adult...like legal type sh*t 😂?",
    options: [
      { text: "I was born ready",             reply: "That's what I thought." },
      { text: "Do I have a choice?",          reply: "None whatsoever." },
      { text: "Can I get five more minutes?", reply: "Time's up." }
    ],
    answer: null,
    wrong: "Try again."
  },

  /* ---------- Scene 5 · Happy birthday ----------
     "17 years" swallows the word from the seven things, melts into "18 years",
     sinks into the sea, and the birthday words come up out of the water. */
  finale: {
    from: "17",
    to: "18",
    years: "years",
    title: "Happy Birthday",
    name: "Eugenia",
    welcome: "Welcome to adulthood,child 😂💗",
    hint: "tap the sky",
    replay: "Watch it again"
  }
};
