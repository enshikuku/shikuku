/* Every word shown on the site. All of it comes from ../../light/index.html,
   the 2D version. scripts/check-words.mjs fails if a line here is not in it. */
export const STORY = {
  name: 'Shikuku',
  question: 'who is shikuku?',
  ask: 'Ask the network',
  search: 'Search',
  kenya: 'Kenya',
  router: 'router',
  routerLine: "Shikuku? Oh, he's like the IT guy.",
  turnOff: 'Turn off',
  turnOn: 'Turn on',
  switchedOff: 'You switched off the router.',
  turnItOn: 'Turn it on',
  noSignal: 'no signal',
  printer: 'printer',
  print: 'Print',
  pages: [
    'He can fix me. But not because of his computer science degree.',
    "Test page. If you can read this, I'm fixed.",
    'Paper jam! Just kidding.',
    'Save some ink for the others, please.',
  ],
  port: 'port',
  portLine: 'He does have the degree, though. I checked.',
  getOnline: 'Get them online',
  connecting: 'connecting...',
  online: "I'm online!",
  didIt: 'You did it',
  sea: 'the internet, under the sea',
  seaLines: [
    'He keeps asking how you can talk',
    'to someone anywhere on earth, and',
    "why some places still can't.",
  ],
  centre: 'data centre',
  racks: [
    'He loves',
    'the internet,',
    'servers and',
    'everything',
    'involved',
    'in it.',
  ],
  server: 'server',
  serverLine: 'He builds websites and systems. They live on machines like me.',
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
  dbLines: [
    "Found him. He's researching why people",
    'start, finish or leave digital systems.',
  ],
  calls: 'He calls it',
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

/** Breaks a line into rows of about the same length. */
export function rows(line: string, most: number) {
  const out: string[] = [''];
  for (const word of line.split(' ')) {
    const i = out.length - 1;
    if (out[i] && (out[i] + ' ' + word).length > most) out.push(word);
    else out[i] += (out[i] ? ' ' : '') + word;
  }
  return out;
}
