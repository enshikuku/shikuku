/* Every word shown on the site. All of it comes from ../../light/index.html,
   the 2D version. scripts/check-words.mjs fails if a line here is not in it. */
export const STORY = {
  name: 'Shikuku',
  question: 'who is shikuku?',
  ask: 'Ask the network',
  search: 'Search',
  kenya: 'Kenya',
  router: 'router',
  routerLine: "Shikuku? That's the IT guy.",
  turnOff: 'Turn off',
  turnOn: 'Turn on',
  switchedOff: 'You switched off the router.',
  turnItOn: 'Turn it on',
  noSignal: 'no signal',
  printer: 'printer',
  print: 'Print',
  firstPage: "He can fix me. His degree didn't teach him that.",
  /** One for each press of Print. {n} is the number of pages printed. */
  jokes: [
    "That's enough printing.",
    'We are on a budget.',
    'Do you know how much ink costs?',
    'This could have been an email.',
    'Finance would like a word with you.',
    'Who is paying for this paper?',
    'Page {n}. Are you proud of yourself?',
    'Somewhere, a tree is crying.',
    'Out of ink. Just kidding. But soon.',
    'Paper jam! Just kidding.',
    'I am a printer, not a photocopy shop.',
    'Please collect your printing. All of it.',
    'Did you really need this one?',
    "One more and I'm calling IT.",
    'I called IT. He said stop.',
    'My lunch break started ten minutes ago.',
    'I only work when nobody is in a hurry.',
    'Black and white only. Colour is for managers.',
    'You again?',
    'Print both sides next time.',
    'Congratulations. You printed a joke.',
    'The boss is looking at the print log.',
    "I'm tired. Try the scanner.",
    'Okay, last one. I mean it.',
  ],
  port: 'port',
  portLine: 'Computer science degree. I checked.',
  sea: 'the internet, under the sea',
  seaLine: 'I reach the whole world. He wants to know how.',
  centre: 'data centre',
  rackLine: 'He loves servers. We love him back.',
  server: 'server',
  serverLine: 'He builds things. I keep them running.',
  file: 'shikuku.ts',
  run: 'Run',
  code: [
    'const shikuku = {',
    '  fullName: "Shikuku Emmanuel Nabwana",',
    '  country: "Kenya",',
    '  builds: "software",',
    '  loves: ["finding solutions",',
    '          "digitizing things"],',
    '  usesClaudeCode: "a lot",',
    '};',
  ],
  pressRun: '> press Run',
  ran: '> Shikuku Emmanuel Nabwana from Kenya builds software. He loves finding solutions and digitizing things.',
  rain: [
    'if (stuck) { ask() }',
    'git commit -m "fix"',
    'while (true) { learn() }',
    'npm run build',
    'return answer',
    'ping kenya',
    'const x = 42',
    'ssh server',
  ],
  sql: [
    'SELECT * FROM people',
    "WHERE name = 'Shikuku';",
  ],
  found: '1 row found',
  dbLine: 'He studies why people finish things online, or give up.',
  link: 'Systems that work',
  ok: '200 OK',
  thatsMe: "that's me",
  yeah: 'yeah,',
  fullName: 'Shikuku Emmanuel Nabwana',
  photo: 'Shikuku smiling in a graduation cap and gown',
  emailLabel: 'email',
  copy: 'Copy',
  copied: 'Copied',
  hold: 'Press and hold to copy',
  askAgain: 'Ask again',
};
export const LINKS = {
  email: 'enshikuku@gmail.com',
  work: 'https://enshikuku.github.io/systems-that-work/',
  GitHub: 'https://github.com/enshikuku',
  LinkedIn: 'https://www.linkedin.com/in/enshikuku',
  X: 'https://x.com/enshikuku',
};
/* end of story */

/* Asked for in the 3D version only. Seen when a keyboard reaches it. */
export const SKIP = 'Skip to the end';
export const HINT = 'scroll';
export const SOUND = { on: 'Turn sound on', off: 'Turn sound off' }; // for screen readers

export const COLOR = {
  ink: '#1d2b45',
  cream: '#f8e9cf',
  amber: '#ffb02e',
  teal: '#3fc1a5',
  coral: '#f4695c',
  sky: '#8fb4ea',
  steel: '#e9eef6',
  led: '#7dffb0',
};

/** Breaks a line into rows. */
export function rows(line: string, most: number) {
  const out: string[] = [''];
  for (const word of line.split(' ')) {
    const i = out.length - 1;
    if (out[i] && (out[i] + ' ' + word).length > most) out.push(word);
    else out[i] += (out[i] ? ' ' : '') + word;
  }
  return out;
}

/** The same, but every sentence starts on a new row. */
export const sentences = (line: string, most: number) => line.split(/(?<=[.?!]) /).flatMap((l) => rows(l, most));
