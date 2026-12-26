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
  pages: [
    "He can fix me. His degree didn't teach him that.",
    "Test page. If you can read this, I'm fixed.",
    'Paper jam! Just kidding.',
    'Save some ink for the others, please.',
  ],
  port: 'port',
  portLine: 'Computer science degree. I checked.',
  getOnline: 'Get them online',
  islandLine: 'No signal here. He keeps asking why.',
  online: "I'm online!",
  didIt: 'You did it',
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
