export type ReactionHeat = "wild" | "clever" | "safe";

const recentByKey = new Map<string, string[]>();

const WYR_OPENERS: Record<ReactionHeat, string[]> = {
  wild: [
    "Okay, wait. Haha. I actually love how bold that is.",
    "Haha, no hesitation. That is chaos with good posture.",
    "Oh, you went there. I am laughing, and I am a little impressed.",
    "Wait. Did you just pick the loudest option on purpose? I love it.",
    "Haha. That pick just walked in like it owned the room.",
    "Okay, that made me laugh out loud. Bold looks good on you.",
    "I was hoping you would cause a little trouble. Haha. You did.",
    "That is a wild card, and you played it like you meant it.",
  ],
  clever: [
    "Heh. Smooth choice. I see what you did there.",
    "Mm, clever. That one has a little wink in it.",
    "Okay, that is sharper than I expected. Nice.",
    "Heh. You made the interesting pick and made it look easy.",
    "A light laugh from me. That was quietly brilliant.",
    "Heh. I caught the joke hiding inside that choice.",
    "Smooth. You found the clever door and used it.",
    "That earned a small, warm laugh. Well played.",
  ],
  safe: [
    "Oh, playing it safe? I expected more chaos from you.",
    "Mm. Sensible. Cute, even. Where is the trouble, though?",
    "A careful pick. I will allow it, but I am raising an eyebrow.",
    "Safe harbor. Fine. Next round I want the wild card.",
    "That is the polite answer. I was hoping you would misbehave a little.",
    "Dry smile from me. You chose comfort over comedy.",
    "Okay, responsible. I respect it, and I am still teasing you.",
    "Playing it cool. I see you. I also see the safer path you took.",
  ],
};

const TRIVIA_CORRECT: string[] = [
  "Yes. Look at you, sharp as a gold cufflink.",
  "Correct, and a little smug. I respect it.",
  "Haha, yes. The parlor approves.",
  "That was clean. I actually smiled.",
  "Right answer. You made that look easy.",
  "Mm-hmm. Exactly. Keep going.",
  "Yes. I felt that one land.",
  "Correct. Okay, show-off. Elegant show-off.",
];

const TRIVIA_WILDCARD: string[] = [
  "Haha, yes. That wildcard was waiting for you.",
  "Okay, wait. You got the weird one. I love that.",
  "Haha. Correct, and a little ridiculous, in the best way.",
  "Yes. That question was chaos, and you met it.",
];

const TRIVIA_WRONG: string[] = [
  "Close enough to sting. Shake it off.",
  "Not that one, but I liked the confidence.",
  "We will call that a stylish miss.",
  "Mm. Brave guess. Wrong door.",
  "Heh. Almost charming enough to count. Almost.",
  "Nope. I am smiling, though. Try the next one.",
  "That was a swing. The ball stayed where it was.",
  "Not quite. Stay with me.",
];

const TRIVIA_TIMEOUT: string[] = [
  "Time. I will pretend I did not see that.",
  "The clock won that round. Rude of it.",
  "Out of seconds. Breathe, then come back swinging.",
  "That one slipped. No shame, just speed.",
];

const MYSTERY_WRONG: string[] = [
  "Not yet. Want another clue, or another try?",
  "Mm, close in spirit, not in letters. Try again?",
  "Heh. Nice guess. Still not my secret.",
  "Not that one. I am keeping the envelope shut for now.",
  "A stylish miss. Want another clue?",
  "Nope. I like the curiosity, though.",
];

const MYSTERY_EARLY: string[] = [
  "Haha, yes. You barely needed me.",
  "Okay, wait. That was fast. I am impressed.",
  "Yes. You caught it early, and I love that.",
  "Haha. Show-off. Elegant show-off.",
];

const MYSTERY_LATE: string[] = [
  "Yes. You stayed with it, and that counts.",
  "There it is. Warm work.",
  "Yes. The last clues did their job.",
  "Got it. I liked watching you get there.",
];

function pickFresh(key: string, pool: string[]): string {
  const used = recentByKey.get(key) ?? [];
  const available = pool.filter((line) => !used.includes(line));
  const source = available.length ? available : pool;
  const choice = source[Math.floor(Math.random() * source.length)] ?? pool[0];
  const next = [...used.filter((line) => line !== choice), choice].slice(-Math.max(1, pool.length - 1));
  recentByKey.set(key, next);
  return choice;
}

export function wyrReaction(input: {
  memberKey: string;
  heat: ReactionHeat;
  note: string;
}): string {
  const opener = pickFresh(`${input.memberKey}:wyr:${input.heat}`, WYR_OPENERS[input.heat]);
  return `${opener} ${input.note}`.replace(/\s+/g, " ").trim();
}

export function triviaReaction(input: {
  memberKey: string;
  correct: boolean;
  timedOut?: boolean;
  wildcard?: boolean;
}): string {
  if (input.timedOut) return pickFresh(`${input.memberKey}:trivia:timeout`, TRIVIA_TIMEOUT);
  if (input.correct && input.wildcard) return pickFresh(`${input.memberKey}:trivia:wild`, TRIVIA_WILDCARD);
  if (input.correct) return pickFresh(`${input.memberKey}:trivia:correct`, TRIVIA_CORRECT);
  return pickFresh(`${input.memberKey}:trivia:wrong`, TRIVIA_WRONG);
}

export function mysteryReaction(input: {
  memberKey: string;
  correct: boolean;
  cluesShown: number;
  answer?: string;
}): string {
  if (!input.correct) return pickFresh(`${input.memberKey}:mystery:wrong`, MYSTERY_WRONG);
  const pool = input.cluesShown <= 2 ? MYSTERY_EARLY : MYSTERY_LATE;
  const opener = pickFresh(`${input.memberKey}:mystery:${input.cluesShown <= 2 ? "early" : "late"}`, pool);
  const answer = input.answer?.trim();
  if (!answer) return opener;
  const pretty = `${answer[0].toUpperCase()}${answer.slice(1)}`;
  const clueWord = input.cluesShown === 1 ? "clue" : "clues";
  return `${opener} ${pretty}. You got there with ${input.cluesShown} ${clueWord}.`;
}

export function triviaFinishLine(input: { memberKey: string; score: number; total: number }): string {
  if (input.score >= Math.max(6, input.total - 1)) {
    return pickFresh(`${input.memberKey}:trivia:finish:high`, [
      "Haha. Show-off. Elegant show-off.",
      "Okay, that round had sparkle. Rematch whenever you want.",
      "You made the parlor look easy. I noticed.",
    ]);
  }
  if (input.score >= Math.ceil(input.total / 2)) {
    return pickFresh(`${input.memberKey}:trivia:finish:mid`, [
      "A respectable round. Rematch?",
      "Solid. I still think you have a wilder round in you.",
      "Nice pace. Want to steal a few more points?",
    ]);
  }
  return pickFresh(`${input.memberKey}:trivia:finish:low`, [
    "Soft landing. The next round can be louder.",
    "We will call that a warm-up. Again?",
    "No drama. Shake it off and steal the rematch.",
  ]);
}
