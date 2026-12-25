export type TriviaQuestion = {
  id: string;
  category: "Pop Culture" | "Movies" | "World" | "Wildcards";
  prompt: string;
  choices: string[];
  answer: number;
};

export type WyrHeat = "wild" | "clever" | "safe";

export type WyrPrompt = {
  id: string;
  left: string;
  right: string;
  heatLeft: WyrHeat;
  heatRight: WyrHeat;
  takeLeft: string;
  takeRight: string;
  notesLeft: string[];
  notesRight: string[];
};

export type MysteryPuzzle = {
  id: string;
  answer: string;
  aliases: string[];
  clues: string[];
};

export const TRIVIA: TriviaQuestion[] = [
  { id: "t1", category: "Pop Culture", prompt: "Which artist released the album Lemonade?", choices: ["Rihanna", "Beyoncé", "Adele", "SZA"], answer: 1 },
  { id: "t2", category: "Movies", prompt: "Who directed Parasite?", choices: ["Park Chan-wook", "Bong Joon-ho", "Hirokazu Kore-eda", "Wong Kar-wai"], answer: 1 },
  { id: "t3", category: "World", prompt: "Which city is known as the City of Canals?", choices: ["Amsterdam", "Bruges", "Venice", "all of these, depending who you ask"], answer: 3 },
  { id: "t4", category: "Wildcards", prompt: "How many strings does a standard violin have?", choices: ["4", "5", "6", "3"], answer: 0 },
  { id: "t5", category: "Pop Culture", prompt: "What does a DJ drop when the crowd goes quiet?", choices: ["The bass", "The mic", "A hint", "The aux cord"], answer: 0 },
  { id: "t6", category: "Movies", prompt: "In The Grand Budapest Hotel, what is the lobby boy's name?", choices: ["Gustave", "Zero", "Moustafa", "Dmitri"], answer: 1 },
  { id: "t7", category: "World", prompt: "Which ocean is the smallest?", choices: ["Indian", "Arctic", "Atlantic", "Southern"], answer: 1 },
  { id: "t8", category: "Wildcards", prompt: "A group of flamingos is called a...", choices: ["Flamboyance", "Gossip", "Parade", "Blush"], answer: 0 },
  { id: "t9", category: "Pop Culture", prompt: "Which show popularized the line 'Winter is coming'?", choices: ["The Witcher", "Game of Thrones", "Vikings", "The Last Kingdom"], answer: 1 },
  { id: "t10", category: "Movies", prompt: "What year was the original Jurassic Park released?", choices: ["1991", "1993", "1995", "1989"], answer: 1 },
  { id: "t11", category: "World", prompt: "Mount Kilimanjaro is in which country?", choices: ["Kenya", "Tanzania", "Uganda", "Ethiopia"], answer: 1 },
  { id: "t12", category: "Wildcards", prompt: "What is the fear of long words called?", choices: ["Hippopotomonstrosesquippedaliophobia", "Lexophobia", "Verbophobia", "Logophobia"], answer: 0 },
  { id: "t13", category: "Pop Culture", prompt: "Which video game features a plumber named Mario?", choices: ["Sonic", "Donkey Kong", "Super Mario Bros.", "Mega Man"], answer: 2 },
  { id: "t14", category: "Movies", prompt: "Who played Katniss Everdeen?", choices: ["Emma Stone", "Jennifer Lawrence", "Shailene Woodley", "Saoirse Ronan"], answer: 1 },
  { id: "t15", category: "World", prompt: "What is the capital of Canada?", choices: ["Toronto", "Vancouver", "Ottawa", "Montreal"], answer: 2 },
  { id: "t16", category: "Wildcards", prompt: "Which planet has the most moons (as of recent counts)?", choices: ["Jupiter", "Saturn", "Uranus", "Neptune"], answer: 1 },
];

export const WYR: WyrPrompt[] = [
  {
    id: "w1",
    left: "Always have a theme song that plays when you enter a room",
    right: "Always know the perfect comeback, three hours later",
    heatLeft: "wild",
    heatRight: "clever",
    takeLeft: "Main-character energy. I would dim the lights for you.",
    takeRight: "The staircase reply is a lifestyle. Painful, but poetic.",
    notesLeft: [
      "A theme song on arrival? I would dim the lights for you.",
      "Main-character energy. The room would have to catch up.",
      "Walking in with a soundtrack is ridiculous, and I mean that kindly.",
    ],
    notesRight: [
      "The staircase reply is a lifestyle. Painful, but poetic.",
      "Knowing the perfect line later is clever, and a little tragic.",
      "You picked the slow burn. I see the wit in that.",
    ],
  },
  {
    id: "w2",
    left: "Host a dinner party where everyone tells the truth",
    right: "Host a dinner party where everyone stays mysterious",
    heatLeft: "wild",
    heatRight: "safe",
    takeLeft: "Brave. Also how friendships get real.",
    takeRight: "A little mystery keeps the candles interesting.",
    notesLeft: [
      "Truth at the table is brave. Also how friendships get real.",
      "That dinner would get loud, honest, and unforgettable.",
      "You chose the dangerous kind of hospitality. I respect it.",
    ],
    notesRight: [
      "A little mystery keeps the candles interesting.",
      "You kept the room elegant and slightly unreadable.",
      "Mysterious guests, soft lighting. Very composed of you.",
    ],
  },
  {
    id: "w3",
    left: "Never wait in a line again",
    right: "Never hit a red light again",
    heatLeft: "clever",
    heatRight: "clever",
    takeLeft: "Lines are tiny theaters of impatience. I get it.",
    takeRight: "Green lights forever is basically a love language.",
    notesLeft: [
      "Lines are tiny theaters of impatience. I get it.",
      "Skipping every queue is a quiet kind of luxury.",
      "You chose time back. Practical, and a little smug.",
    ],
    notesRight: [
      "Green lights forever is basically a love language.",
      "Never stopping at red is such a city dream.",
      "You picked momentum. The road would finally cooperate.",
    ],
  },
  {
    id: "w4",
    left: "Read minds, but only during small talk",
    right: "Be unreadably charming, but only on Tuesdays",
    heatLeft: "wild",
    heatRight: "clever",
    takeLeft: "Small talk would finally have stakes.",
    takeRight: "Tuesday you would be unstoppable. Monday you, less so.",
    notesLeft: [
      "Small talk would finally have stakes.",
      "Reading minds at brunch is chaotic in the best way.",
      "You turned polite chatter into a thriller. Bold.",
    ],
    notesRight: [
      "Tuesday you would be unstoppable. Monday you, less so.",
      "Saving the charm for one weekday is oddly strategic.",
      "That is a clever little curse, and I kind of love it.",
    ],
  },
  {
    id: "w5",
    left: "Live in a library that serves espresso",
    right: "Live above a bakery that never closes",
    heatLeft: "safe",
    heatRight: "clever",
    takeLeft: "Quiet luxury with caffeine. Dangerous combination.",
    takeRight: "Warm bread at 2am is a spiritual practice.",
    notesLeft: [
      "Quiet luxury with caffeine. Dangerous combination.",
      "A library with espresso is comfort dressed as taste.",
      "You chose the calm room. Soft, and very you tonight.",
    ],
    notesRight: [
      "Warm bread at 2am is a spiritual practice.",
      "A bakery that never closes is comfort with a wink.",
      "You picked midnight pastry. I understand completely.",
    ],
  },
  {
    id: "w6",
    left: "Have a rewind button for conversations",
    right: "Have a pause button for awkward silences",
    heatLeft: "clever",
    heatRight: "safe",
    takeLeft: "Careful. Some sentences deserve to stay gone.",
    takeRight: "Silence isn't always awkward. Sometimes it's the good part.",
    notesLeft: [
      "Careful. Some sentences deserve to stay gone.",
      "A rewind button is clever, and a little dangerous.",
      "You want a second take on real life. I get the temptation.",
    ],
    notesRight: [
      "Silence is not always awkward. Sometimes it is the good part.",
      "Pausing the awkward bit is gentle, and very safe.",
      "You chose peace over mischief. I noticed.",
    ],
  },
  {
    id: "w7",
    left: "Always be slightly overdressed",
    right: "Always be the most comfortable person in the room",
    heatLeft: "clever",
    heatRight: "safe",
    takeLeft: "A little theater never hurt a Tuesday.",
    takeRight: "Comfort is underrated glamour.",
    notesLeft: [
      "A little theater never hurt a Tuesday.",
      "Overdressed on purpose is a quiet kind of wit.",
      "You chose the entrance. I would notice.",
    ],
    notesRight: [
      "Comfort is underrated glamour.",
      "Being the most comfortable person is cozy, and careful.",
      "You picked ease. Lovely, and not exactly chaotic.",
    ],
  },
  {
    id: "w8",
    left: "Know how every movie ends",
    right: "Never remember a spoiler",
    heatLeft: "safe",
    heatRight: "clever",
    takeLeft: "You would watch for the craft, not the twist.",
    takeRight: "Joy is a second first time.",
    notesLeft: [
      "You would watch for the craft, not the twist.",
      "Knowing every ending is tidy, and a little too safe.",
      "No surprises left. Elegant, but where is the gasp?",
    ],
    notesRight: [
      "Joy is a second first time.",
      "Forgetting spoilers is a clever way to stay delighted.",
      "You chose wonder on repeat. That is a sweet trick.",
    ],
  },
];

export const MYSTERIES: MysteryPuzzle[] = [
  {
    id: "m1",
    answer: "lighthouse",
    aliases: ["a lighthouse", "the lighthouse"],
    clues: [
      "I stand where land gets tired of holding on.",
      "I keep a bright promise for people I will never meet.",
      "Storms make me more necessary, not less.",
      "I turn, even when no one is watching.",
      "Sailors used to read my rhythm like a name.",
      "I am architecture with a heartbeat of light.",
      "If I go dark, the coast feels unfinished.",
      "I am not a star, but I borrow their job.",
    ],
  },
  {
    id: "m2",
    answer: "jazz",
    aliases: ["jazz music"],
    clues: [
      "I was born in conversation, not in a rulebook.",
      "I leave room for the unexpected note.",
      "Nightclubs raised me; concert halls learned my name later.",
      "I swing even when the room is still.",
      "Improvisation is my native language.",
      "A blue feeling can still sound like gold.",
      "I am a genre that refuses to sit politely.",
      "If the drummer smiles, I am probably nearby.",
    ],
  },
  {
    id: "m3",
    answer: "passport",
    aliases: ["a passport"],
    clues: [
      "I am small enough for a pocket and heavy enough to change a life.",
      "Borders know me better than most people do.",
      "I collect stamps like quiet trophies.",
      "Without me, some doors stay theoretical.",
      "I hold a face, a name, and a promise from a country.",
      "Airports flip through me like a tiny biography.",
      "I expire, even if the dream does not.",
      "I am paper that can make you feel briefly infinite.",
    ],
  },
  {
    id: "m4",
    answer: "moon",
    aliases: ["the moon", "luna"],
    clues: [
      "I keep the night from feeling completely alone.",
      "I change shape without changing who I am.",
      "Poets have overworked me, and I still show up.",
      "I pull oceans without touching them.",
      "I have no light of my own, and still I glow.",
      "Wolves get the credit; lovers get the blame.",
      "I am the closest wilderness most people will ever see.",
      "Look up. I have been waiting.",
    ],
  },
];

