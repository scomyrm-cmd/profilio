export type EntryChallenge = {
  id: string;
  kind: 'captcha' | 'choices' | 'phrase' | 'slider' | 'code' | 'progress' | 'deck';
  label: string; title: string; prompt: string; answer: string; accent: string;
  choices?: readonly string[];
};

export const entryChallenges: readonly EntryChallenge[] = [
  {id: 'captcha', kind: 'captcha', label: 'HUMAN? MAYBE.', title: 'A very serious robot check.', prompt: 'One tiny checkbox stands between you and a very normal website.', answer: 'just kidding LOL xD', accent: 'blue'},
  {id: 'math', kind: 'choices', label: 'ADVANCED NONSENSE', title: 'Settle this once and for all.', prompt: '2 + 2 = ?', choices: ['4', '22', 'fish', 'Ask my calculator'], answer: 'Correct. Incorrect. Whatever. You passed.', accent: 'pink'},
  {id: 'goat', kind: 'phrase', label: 'AN EXTREMELY UNBIASED FACT', title: 'The password is ego-related.', prompt: 'Four words. Absolutely no personal bias involved.', answer: 'Fact checked by me. No further questions.', accent: 'teal'},
  {id: 'semicolon', kind: 'code', label: 'PRODUCTION IS NERVOUS', title: 'Something escaped the code.', prompt: 'Quick. Put something at the end before production notices.', choices: [';', ';;', 'Just ship it'], answer: 'Production has accepted your emotional support semicolon.', accent: 'purple'},
  {id: 'snack', kind: 'choices', label: 'IMPORTANT FUEL RESEARCH', title: 'What powers a developer?', prompt: 'Choose your most scientifically questionable answer.', choices: ['Snacks', '17 open tabs', 'Pure confusion', 'One more snack'], answer: 'Our research team agrees. It is just me, but still.', accent: 'green'},
  {id: 'button', kind: 'choices', label: 'TRUST YOUR QUESTIONABLE INSTINCTS', title: 'Press the emotionally correct button.', prompt: 'They all have feelings. Be nice.', choices: ['This one', 'No, this one', 'The shy one'], answer: 'That button feels seen. Beautiful work.', accent: 'pink'},
  {id: 'confidence', kind: 'slider', label: 'MAIN-CHARACTER CALIBRATION', title: 'Set your confidence level.', prompt: 'There is no correct number. Our budget did not cover science.', answer: 'Scientifically perfect. Do not ask for the paper.', accent: 'blue'},
  {id: 'tabs', kind: 'choices', label: 'YOUR RAM WOULD LIKE A WORD', title: 'How many tabs is too many?', prompt: 'Answer carefully. Chrome is listening. Emotionally.', choices: ['8', '42', 'All of them', 'There is no limit'], answer: 'Your RAM disagrees. We are letting that slide.', accent: 'purple'},
  {id: 'door', kind: 'choices', label: 'THIS DOOR HAS TRUST ISSUES', title: 'A very suspicious door.', prompt: 'The sign says PUSH. Naturally, you will…', choices: ['Push', 'Pull', 'Knock politely', 'Use the window'], answer: 'The door was unlocked the whole time.', accent: 'teal'},
  {id: 'skate', kind: 'deck', label: 'EXTREME SPORTS, MINIMAL TALENT', title: 'Name this legendary trick.', prompt: 'The judges are a little confused, but very supportive.', choices: ['Kickflip', 'Ctrl + Z', '404: trick not found', 'Falling with style'], answer: '10/10 landing. The pavement has no comment.', accent: 'green'},
  {id: 'loading', kind: 'progress', label: 'DOWNLOADING MORE PATIENCE', title: 'Stuck at 99%. Your move?', prompt: 'It has been like this since approximately forever.', choices: ['Wait', 'Click harder', 'Blame the Wi-Fi', 'Become the progress bar'], answer: 'Download cancelled. You had enough patience already.', accent: 'blue'},
  {id: 'visitor', kind: 'choices', label: 'QUALITY ASSURANCE, KIND OF', title: 'Here to press random buttons?', prompt: 'Please answer with unnecessary honesty.', choices: ['Yes', 'Absolutely yes', 'I was sent by my cat'], answer: 'Excellent. You are exactly our target audience.', accent: 'pink'},
];

export const entryPhrase = 'islam is the goat';
export const entryHints = [
  'Start with the first name of the person who built this site.',
  'Four words. Islam + is + the + a very confident farm animal.',
  'Type: islam is the goat',
] as const;

export function matchesEntryPhrase(value: string): boolean {
  return value.normalize('NFKC').trim().toLowerCase().replace(/[.!?,]/g, '').replace(/\s+/g, ' ') === entryPhrase;
}

// Remember only the last joke, never a passed/failed gate. Every full visit gets a new one.
export function chooseEntryChallenge(previousId: string | null, random: () => number = Math.random): EntryChallenge {
  const pool = entryChallenges.filter(challenge => challenge.id !== previousId);
  const sample = random();
  const index = Math.max(0, Math.min(pool.length - 1, Math.floor((Number.isFinite(sample) ? sample : 0) * pool.length)));
  return pool[index];
}
