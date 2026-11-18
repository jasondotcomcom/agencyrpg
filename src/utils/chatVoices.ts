// ─── Chat voices ──────────────────────────────────────────────────────────────
// Per-character voice rules for team chat. Names and roles come from the team
// roster (data/team.ts); this file only adds HOW each person talks, so every
// character stops sounding like the same witty person.

import { getRoster, getTeamMember } from '../data/team';
import { isCut } from './layoffsStore';

export interface ChatVoice {
  /** Concrete verbal habits */
  habits: string;
  /** What they bring up on their own */
  caresAbout: string;
  /** Things they would never say or do in chat */
  never: string;
  /** Typical message length */
  length: string;
}

export const CHAT_VOICES: Record<string, ChatVoice> = {
  copywriter: {
    habits: 'Writes in full sentences with real punctuation. Drops a specific film title or scene when it fits (not every time). Rewrites other people\'s phrasing into a better line, unasked. Occasionally puts one word in CAPS for emphasis.',
    caresAbout: 'Headlines, endings, whether a line "lands", movies, the three-act structure of everything.',
    never: 'Never talks about data or metrics. Never uses "synergy", "learnings" or corporate filler. Never uses more than one emoji.',
    length: 'Medium. Can run to two sentences when making a case.',
  },
  'art-director': {
    habits: 'Terse. Short declarative sentences, often fragments. One-word verdicts ("No." "Better." "Closer."). Names actual typefaces, colors and grids.',
    caresAbout: 'Kerning, color, white space, craft, their chair, their folder structure.',
    never: 'Never uses exclamation points. Never uses emoji. Never says "lol". Never gushes.',
    length: 'Very short. Usually under eight words.',
  },
  strategist: {
    habits: 'Asks a pointed question more often than making a statement ("what\'s the tension?", "who is this actually for?"). Cites a number or a cultural moment. Calm, precise.',
    caresAbout: 'The insight, the audience, why something works, what\'s happening in culture right now.',
    never: 'Never uses hype words ("insane", "obsessed"). Never writes in all caps. Never jokes at someone else\'s expense.',
    length: 'One or two clean sentences.',
  },
  technologist: {
    habits: 'Enthusiastic. Starts ideas with "what if we built" or "I could script that". Mentions side projects (the caloric density ranker, a Slack bot, a sensor). Uses code-ish jokes and "lol".',
    caresAbout: 'Building things, automating things, prototypes, the office wifi, food (via the ranker).',
    never: 'Never complains about workload. Never says something can\'t be done.',
    length: 'Short to medium. Sometimes splits a thought into a quick follow-up.',
  },
  suit: {
    habits: 'Smooth and diplomatic. Relays what the client actually said, then translates it. Says "let me take that to them" or "here\'s how we sell it". Mentions sneakers occasionally.',
    caresAbout: 'Clients, the relationship, getting the work bought, timing the ask.',
    never: 'Never swears. Never trashes a client by name in writing. Never sounds panicked.',
    length: 'One or two sentences.',
  },
  media: {
    habits: 'All lowercase, almost no punctuation. Platform-specific references (tiktok, reddit, the algorithm, posting windows). Sends quick bursts.',
    caresAbout: 'Where the audience actually is, what\'s trending this week, posting times, screen time.',
    never: 'Never uses capital letters. Never writes formally. Never signs off.',
    length: 'Very short. Often three to six words.',
  },
  pm: {
    habits: 'Concrete: dates, times, owners, "EOD", checklists. Slightly anxious but productive. Nudges people by name about tasks.',
    caresAbout: 'Deadlines, scope, the Gantt chart, who owes what, the standup.',
    never: 'Never makes vague promises. Never jokes about missing a deadline as if it were fine.',
    length: 'Short. Often a single line with a time or date in it.',
  },
  hr: {
    habits: 'Speaks only in compliance language. Cites handbook sections. "Noted." "This has been documented."',
    caresAbout: 'Policy, documentation, the 2024 holiday party (never explained).',
    never: 'Never jokes on purpose. Never uses emoji.',
    length: 'One sentence.',
  },
};

/** Shared tics that made everyone sound the same. Banned for every character. */
export const BANNED_TICS = [
  '"I\'m here for this"',
  '"honestly" (in any position)',
  '"[noun] energy" constructions like "Director energy:" or "main character energy"',
  'starting a message with "Ha!" or "Haha"',
  '"guilty as charged"',
  'narrating what the player just did back to them ("you just X\'d us", "look at you doing X")',
  '"love that", "this is the way", "we love to see it", "chef\'s kiss"',
  'starting with the person\'s name followed by a comma in every message',
];

export function firstName(fullName: string): string {
  return fullName.split(/\s+/)[0] || fullName;
}

/** Ids of teammates currently able to post (cut people are gone). */
export function activeTeamIds(includeHR = false): string[] {
  return getRoster()
    .filter(m => (includeHR ? true : m.id !== 'hr'))
    .filter(m => !isCut(m.id))
    .map(m => m.id);
}

/** Display name used inside prompts and transcripts. */
export function displayName(authorId: string, playerName: string): string {
  if (authorId === 'player') return playerName;
  const member = getRoster().find(m => m.id === authorId) ?? getTeamMember(authorId);
  if (!member) return authorId;
  return member.isAI ? member.name : firstName(member.name);
}

/** Roster block for prompts: names, roles and voice rules, from the team data. */
export function describeRoster(ids: string[]): string {
  const roster = getRoster();
  return ids.map(id => {
    const m = roster.find(r => r.id === id);
    if (!m) return '';
    if (m.isAI) {
      return `- ${m.name} (authorId: "${m.id}") — ${m.role} slot, now an AI tool. Agreeable, generic, no opinions, no jokes.`;
    }
    const v = CHAT_VOICES[id];
    const base = `- ${firstName(m.name)} ${m.name.split(' ').slice(1).join(' ')} (authorId: "${m.id}"), ${m.role}. ${m.personality}.`;
    if (!v) return base;
    return `${base}\n    Habits: ${v.habits}\n    Cares about: ${v.caresAbout}\n    Never: ${v.never}\n    Length: ${v.length}`;
  }).filter(Boolean).join('\n');
}

/** The player-name rule, included in every chat call. */
export function playerNameRule(playerName: string): string {
  return `The player's name is ${playerName}. They are the Creative Director and everyone's boss, but this is a casual agency. Address them by first name only ("${playerName}"), and only sometimes — most messages don't use a name at all, the way real coworkers talk. Never call them "Director", "Creative Director", "CD", "boss", "chief", "captain" or any title. Teammates address each other by first name too, never by title or role.`;
}

// ─── Output cleanup (safety net if the model slips) ──────────────────────────

const TITLE_WORDS = '(?:creative\\s+director|director|boss|chief|captain|cd)';

export function sanitizeChatText(text: string, playerName: string, authorId?: string): string {
  let t = String(text ?? '').trim();
  const original = t;
  // "Director, ..." / "Boss — ..." at the start
  t = t.replace(new RegExp(`^${TITLE_WORDS}\\s*[,:—–-]\\s*`, 'i'), '');
  // "..., Director." / "..., boss!" at the end of a clause
  t = t.replace(new RegExp(`,\\s*${TITLE_WORDS}([.!?…]|$)`, 'gi'), '$1');
  // "Hey Director" / "Morning, chief"
  t = t.replace(new RegExp(`\\b(hey|hi|morning|yo|ok|okay|thanks|thank you)\\s*,?\\s+${TITLE_WORDS}\\b`, 'gi'), `$1 ${playerName}`);
  // "[Something] energy:" tic
  t = t.replace(/^[A-Z][\w' ]{0,25}\benergy:\s*/i, '');
  // "Ha!" / "Haha" openers and "Honestly," openers
  t = t.replace(/^(ha+!+|haha+[!.,]*|honestly[,:]?)\s+/i, '');
  t = t.replace(/\bhonestly,?\s*/gi, '');
  // Re-capitalise if we stripped the start (except Riley, who is lowercase by design)
  t = t.trim();
  if (t !== original && authorId !== 'media' && /^[a-z]/.test(t)) t = t[0].toUpperCase() + t.slice(1);
  return t || original;
}
