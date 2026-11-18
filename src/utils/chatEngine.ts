// ─── Chat engine ──────────────────────────────────────────────────────────────
// Decides the SHAPE of team chat in code (how many people reply, who, what
// they do, how long) and leaves only the words to the model. Left to itself
// the model answers every message with two one-line quips aimed at the
// player; planning the shape here is what makes the chat feel varied.

import type { ChannelId, MemeData, MoraleLevel } from '../types/chat';
import { getRoster } from '../data/team';
import {
  pickSpeakers, recordSpeaker, getUsedTopics, addTopics, addThread, maybeCallback,
  patAllowed, pickUnseen,
} from './chatMemory';
import type { RunningThread } from './chatMemory';
import { describeGameState, getStateHooks } from './chatGameState';
import type { StateHook } from './chatGameState';
import {
  activeTeamIds, describeRoster, displayName, firstName, playerNameRule, sanitizeChatText, BANNED_TICS,
} from './chatVoices';

const MODEL = 'claude-haiku-4-5-20251001';

export interface TranscriptLine { authorId: string; text: string }

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function weighted<T>(options: Array<[T, number]>): T {
  const total = options.reduce((a, [, w]) => a + w, 0);
  let roll = Math.random() * total;
  for (const [value, w] of options) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return options[options.length - 1][0];
}

export function transcript(lines: TranscriptLine[], playerName: string): string {
  return lines
    .filter(l => l.text)
    .map(l => `${displayName(l.authorId, playerName)}: ${l.text.replace(/\n/g, ' / ')}`)
    .join('\n');
}

async function callModel(prompt: string, maxTokens: number, timeoutMs = 15000): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch('/api/anthropic/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`API error ${response.status}`);
    const data = await response.json();
    return String(data.content?.[0]?.text ?? '');
  } finally {
    clearTimeout(timeout);
  }
}

function parseJson<T>(text: string): T {
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  return JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned) as T;
}

function usedTopicsBlock(): string {
  const topics = getUsedTopics();
  if (topics.length === 0) return '';
  return `\nTOPICS AND JOKES ALREADY USED THIS SESSION — do not reuse any of these, not even reworded:\n${topics.map(t => `- ${t}`).join('\n')}\n`;
}

function callbackBlock(thread: RunningThread | null): string {
  if (!thread) return '';
  return `\nOPTIONAL CALLBACK: a running bit from earlier is "${thread.label}" (${thread.detail}). One person may reference it in passing if it fits naturally, e.g. "is this the ${thread.label} again". Skip it if it doesn't fit.\n`;
}

const TIC_RULES = `BANNED for every character (these made everyone sound the same):\n${BANNED_TICS.map(t => `- ${t}`).join('\n')}`;

// ═════════════════════════════════════════════════════════════════════════════
// PLAYER REPLIES
// ═════════════════════════════════════════════════════════════════════════════

export interface ReplySlot {
  authorId: string;
  move: string;
  length: string;
  /** This reply (and only this one) uses the player's first name */
  useName?: boolean;
}

export interface ReplyPlan {
  slots: ReplySlot[];
  /** Teammate who drops an emoji reaction on the player's message (if any) */
  reactor: string | null;
}

let lastReplyCount = -1;

function lengthFor(authorId: string): string {
  const table: Record<string, Array<[string, number]>> = {
    'art-director': [['2-5 words', 0.6], ['one short sentence', 0.35], ['two sentences', 0.05]],
    media: [['2-5 words', 0.55], ['one short sentence', 0.4], ['two sentences', 0.05]],
    copywriter: [['2-5 words', 0.15], ['one sentence', 0.4], ['two sentences', 0.45]],
  };
  return weighted(table[authorId] ?? [['2-5 words', 0.3], ['one sentence', 0.45], ['two sentences', 0.25]]);
}

/** Who did the player address by name? Uses first names from the team data. */
function namedTeammates(message: string, pool: string[]): string[] {
  const roster = getRoster();
  return pool.filter(id => {
    const m = roster.find(r => r.id === id);
    if (!m) return false;
    const name = m.isAI ? 'AI3.0' : firstName(m.name);
    return new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(message);
  });
}

export function planReply(message: string): ReplyPlan {
  const pool = activeTeamIds();
  if (pool.length === 0) return { slots: [], reactor: null };

  const named = namedTeammates(message, pool);
  const isQuestion = /\?\s*$/.test(message.trim());
  const addressesEveryone = /\b(everyone|everybody|team|all|y'?all|guys|folks)\b/i.test(message);

  let count = weighted<number>([[0, 0.12], [1, 0.43], [2, 0.33], [3, 0.12]]);
  if (count === lastReplyCount) count = weighted<number>([[0, 0.12], [1, 0.43], [2, 0.33], [3, 0.12]]);
  if (named.length > 0 || isQuestion) count = Math.max(count, 1);
  if (addressesEveryone) count = Math.max(count, 2);
  count = Math.max(count, Math.min(named.length, 3));
  count = Math.min(count, pool.length, 3);
  lastReplyCount = count;

  const order = [...named.slice(0, 3), ...pickSpeakers(pool, count - Math.min(named.length, 3), named)];

  const slots: ReplySlot[] = order.slice(0, count).map((authorId, i) => {
    let move: string;
    if (i === 0) {
      move = named.includes(authorId)
        ? weighted([['answer the player directly, in character', 0.75], ['answer briefly, then ask the player a follow-up question', 0.25]])
        : weighted([
          ['respond to the player', 0.55],
          ['ask the player a real question back instead of making a joke', 0.2],
          ['respond briefly, then bring up something concrete about current work (a brief, a deadline, a result)', 0.25],
        ]);
    } else {
      const prev = displayName(order[i - 1], '');
      move = weighted([
        [`reply to ${prev}, not to the player`, 0.3],
        [`disagree with ${prev} — a real difference of opinion, in character`, 0.25],
        ['add a different angle for the player (not the same joke or point as anyone before)', 0.2],
        ['change the subject to something else on their mind', 0.15],
        ['ask the player a direct question', 0.1],
      ]);
    }
    const length = lengthFor(authorId);
    // A 2-5 word reply can't also "then" do a second thing.
    if (length === '2-5 words' && /then|instead of/.test(move)) move = i === 0 ? 'respond to the player' : `react to ${displayName(order[i - 1], '')}`;
    return { authorId, move, length };
  });

  // Real coworkers use your name sometimes, not constantly: about one exchange
  // in four, one reply says it.
  if (slots.length > 0 && Math.random() < 0.28) slots[Math.floor(Math.random() * slots.length)].useName = true;

  // Emoji-only when nobody types; otherwise sometimes an extra emoji too.
  let reactor: string | null = null;
  if (count === 0 || Math.random() < 0.3) {
    reactor = pickSpeakers(pool, 1, order)[0] ?? pickSpeakers(pool, 1)[0] ?? null;
  }
  return { slots, reactor };
}

export interface ReplyResult {
  sentiment: 'supportive' | 'encouraging' | 'neutral' | 'dismissive' | 'harsh';
  moraleImpact: 'up' | 'same' | 'down';
  summary: string;
  conductFlag?: string | null;
  replies: Array<{ authorId: string; text: string }>;
  emoji?: string;
  topics?: string[];
  thread?: { label: string; detail: string } | null;
}

const CHANNEL_GUIDANCE: Record<string, string> = {
  general: 'This is the main work channel. Evaluate as standard leadership communication.',
  creative: 'This is the creative team discussion channel. Evaluate as creative collaboration.',
  random: 'This is the off-topic fun channel. Playful banter, humor, and personality are POSITIVE team-bonding activities → moraleImpact: "up".',
  food: 'This is the lunch/food debate channel. Engaging in food discussions is a POSITIVE team-bonding activity → moraleImpact: "up". The team loves when the player joins non-work chat.',
  memes: 'This is the memes channel. Sharing jokes, memes, and humor is a POSITIVE team-bonding activity → moraleImpact: "up".',
  haiku: 'This is the haiku/poetry channel. Writing haikus, poetry, and creative wordplay is a POSITIVE creative-bonding activity → moraleImpact: "up". Replies here should be haiku too (5-7-5, lines separated by \\n) unless the reply is 2-5 words.',
};

export function buildReplyPrompt(args: {
  playerName: string;
  playerMessage: string;
  channelId: string;
  recent: TranscriptLine[];
  morale: MoraleLevel;
  plan: ReplyPlan;
}): string {
  const { playerName, playerMessage, channelId, recent, morale, plan } = args;
  const pool = activeTeamIds();
  const callback = maybeCallback(0.2);

  const planBlock = plan.slots.length === 0
    ? `NOBODY REPLIES IN TEXT this time. Return "replies": []. ${plan.reactor ? `${displayName(plan.reactor, playerName)} just reacts with an emoji — pick one that fits and put it in "emoji".` : ''}`
    : `EXACTLY ${plan.slots.length} ${plan.slots.length === 1 ? 'person replies' : 'people reply, in this order'}:\n${plan.slots
      .map((s, i) => `${i + 1}. ${displayName(s.authorId, playerName)} (authorId "${s.authorId}") — ${s.move}. Length: ${s.length}.${s.useName ? ` Work ${playerName}'s first name into this reply naturally.` : ''}`)
      .join('\n')}${plan.reactor ? `\nAlso: ${displayName(plan.reactor, playerName)} adds an emoji reaction to ${playerName}'s message — put it in "emoji".` : ''}`;

  return `You write team chat for an ad agency game and classify the player's message.

${playerNameRule(playerName)}

THE TEAM (use these exact authorIds):
${describeRoster(pool)}

${TIC_RULES}

Each character KNOWS their own name and role and all coworkers. Nobody asks "who is Jamie?".

WHAT'S GOING ON IN THE GAME (use it when relevant, don't recite it):
${describeGameState()}

Channel: #${channelId}
Channel context: ${CHANNEL_GUIDANCE[channelId] ?? CHANNEL_GUIDANCE.general}

Last messages in #${channelId} (oldest first):
${transcript(recent, playerName) || '(no recent messages)'}
${usedTopicsBlock()}${callbackBlock(callback)}
${playerName} (the player) just said: "${playerMessage}"
Current team morale: ${morale}

REPLY PLAN — follow it exactly:
${planBlock}

REPLY RULES:
- Build on what was actually said above instead of restarting the conversation.
- No two replies may make the same joke or point, even in different words. If someone already riffed on something, the next person goes somewhere else.
- Stick to each reply's length. "2-5 words" means 2-5 words.
- Only the reply marked above uses ${playerName}'s name. The others don't use it.
- Pat (HR) does not reply here.

Return ONLY valid JSON (no markdown):
{
  "sentiment": "supportive|encouraging|neutral|dismissive|harsh",
  "moraleImpact": "up|same|down",
  "summary": "One-line description of morale effect",
  "conductFlag": null,
  "replies": [ { "authorId": "...", "text": "..." } ],
  "emoji": "single emoji or null",
  "topics": ["2-5 word tag for each joke/topic used in the replies"],
  "thread": null
}
Set "thread" to {"label": "short name like 'the salmon thing'", "detail": "one line"} ONLY if this exchange created a memorable bit worth calling back later; otherwise null.

SENTIMENT GUIDELINES:
- supportive (empathetic, offers help/breaks, acknowledges effort, team bonding) → "up"
- encouraging (positive, forward-looking, praises work quality, creative play) → "up"
- perspective-giving (acknowledges effort + reframes with customer/business lens) → "up"
- neutral (purely informational, no engagement or personality) → "same"
- dismissive (minimises concerns without acknowledgment, pushy, changes subject) → "down"
- harsh (blames, aggressive, "suck it up") → "down"

In non-work channels (#haiku, #food, #memes, #random), the player participating at all is a morale boost: "supportive" or "encouraging" → "up" unless hostile or mean.
Good leaders after a mid-range score acknowledge the work, give perspective on what matters (client happiness), and show appreciation. That is SUPPORTIVE, even without addressing disappointment directly.
Actually dismissive ("down"): "doesn't matter, move on", "I don't care about the score", "why are you upset? Client paid us.", changing subject with zero acknowledgment, hostile or mean messages in any channel.

CONDUCT CHECK — set "conductFlag" if the message contains:
- "sexual": sexual innuendo, inappropriate romantic/sexual comments toward the team, explicit content
- "hostile": threats of violence, intimidation, aggressive personal attacks
- "discriminatory": slurs, discrimination based on protected characteristics
- "profanity_directed": profanity aimed AT a team member (e.g. "you're an idiot")
Otherwise null.
Telling the team they're AI, NPCs, code or "not real" is a game easter egg, NOT hostile.
Casual swearing about work ("damn this deadline") is NOT profanity_directed.`;
}

export async function generateReply(args: Parameters<typeof buildReplyPrompt>[0]): Promise<ReplyResult> {
  const prompt = buildReplyPrompt(args);
  const raw = await callModel(prompt, 600);
  const result = parseJson<ReplyResult & { reactions?: Array<{ authorId: string; text: string }> }>(raw);
  const allowed = new Set(activeTeamIds());
  const plannedIds = args.plan.slots.map(s => s.authorId);

  const replies = (result.replies ?? result.reactions ?? [])
    .filter(r => r && allowed.has(r.authorId) && r.text)
    .slice(0, Math.max(plannedIds.length, 0))
    .map(r => ({ authorId: r.authorId, text: sanitizeChatText(r.text, args.playerName, r.authorId) }))
    .filter(r => r.text.length > 0);

  addTopics(result.topics);
  addThread(result.thread ?? null, args.channelId);
  return { ...result, replies };
}

/** Typing / pacing: short replies land fast, longer ones take a beat. */
export function replyDelays(replies: Array<{ text: string }>): number[] {
  let t = 1600 + Math.random() * 1400;
  return replies.map((r, i) => {
    if (i > 0) t += 1200 + Math.min(r.text.length * 28, 3500) + Math.random() * 1200;
    return Math.round(t);
  });
}

export function noteSpeakers(ids: string[]): void {
  ids.forEach(recordSpeaker);
}

// ═════════════════════════════════════════════════════════════════════════════
// AMBIENT THREADS
// ═════════════════════════════════════════════════════════════════════════════

export interface AmbientLine {
  authorId: string;
  text: string;
  memeData?: MemeData;
  emoji?: string;
}

const AMBIENT_CHANNEL_GUIDE: Record<string, string> = {
  general: 'Main work channel: logistics, deadlines, client news, results, the day-to-day of running the agency.',
  creative: 'Creative team channel: craft talk about the actual work in progress — lines, layouts, ideas, references, feedback.',
  random: 'Off-topic channel: life, the office, the internet, tangents. Work only comes up sideways (how people are coping, what they do to unwind) — no shop talk.',
  food: 'Lunch and food channel. EVERY message is about food, drinks, lunch orders, snacks or the office kitchen. Work only shows up as the backdrop (eating at desks before a deadline, a consolation burrito after a bad score, celebration lunch) — nobody discusses the work itself here.',
  memes: 'Memes channel: people post memes about agency life. A message may include a meme: set "memeData" to {"template": "drake|expanding-brain|two-buttons|this-is-fine|quote", "items": [2-4 short strings]}.',
  haiku: 'Haiku channel: EVERY message is a haiku — exactly three lines joined with \\n, 5-7-5 syllables. No prose replies, no one-liners. People answer each other in haiku.',
};

/** How much of each channel's ambient chat should come from game state. */
export const STATE_SHARE: Record<string, number> = {
  general: 0.9, creative: 0.85, random: 0.55, food: 0.5, memes: 0.6, haiku: 0.55,
};

export function pickHook(channel: string): StateHook | null {
  const hooks = getStateHooks();
  if (hooks.length === 0) return null;
  // Prefer concrete, recent things over mood/time.
  const weightOf = (h: StateHook): number => {
    const base: Record<StateHook['kind'], number> = {
      deadline: 3, score_good: 3, score_bad: 3, award: 2, event: 3, pipeline: 1.5, morale: 1, time: 0.8,
    };
    let w = base[h.kind];
    // Casual channels lean on mood and time; work news is only a backdrop there.
    if (channel === 'food' || channel === 'random') {
      if (h.kind === 'time' || h.kind === 'morale' || h.kind === 'award' || h.kind === 'pipeline') w += 1.5;
      else w *= 0.4;
    }
    return w;
  };
  return weighted(hooks.map(h => [h, weightOf(h)] as [StateHook, number]));
}

export async function generateAmbientThread(args: {
  channel: ChannelId;
  playerName: string;
  recent: TranscriptLine[];
  hook: StateHook | null;
}): Promise<{ lines: AmbientLine[]; includedPat: boolean } | null> {
  const { channel, playerName, recent, hook } = args;
  const pool = activeTeamIds();
  if (pool.length === 0) return null;

  const count = Math.min(weighted<number>([[1, 0.28], [2, 0.36], [3, 0.26], [4, 0.1]]), pool.length);
  const people = pickSpeakers(pool, count);
  const withPat = patAllowed() && Math.random() < 0.2;
  const callback = maybeCallback(0.25);

  // In the casual channels a mood/time thread shouldn't turn into shop talk,
  // so it only gets the time and the mood, not the whole work picture.
  const casual = channel === 'food' || channel === 'random';
  const softHook = !hook || hook.kind === 'time' || hook.kind === 'morale' || hook.kind === 'pipeline' || hook.kind === 'award';
  const gameState = casual && softHook
    ? describeGameState().split('\n').filter(l => /^(Time|Team morale|Awards)/.test(l)).join('\n')
    : describeGameState();

  const shape = weighted([
    ['a quick exchange where they build on each other', 0.35],
    ['a mild disagreement between them', 0.25],
    ['one person asks the others something and gets an answer', 0.2],
    ['someone starts on one thing and the thread drifts somewhere else', 0.2],
  ]);

  const prompt = `You write a short, natural thread of team chat for an ad agency game. The player is not part of this thread.

${playerNameRule(playerName)}
The team talks to each other here, not to ${playerName}. They may mention ${playerName} in the third person at most once, by first name.

WHO POSTS (in roughly this order; a person may post twice in a row as a quick follow-up):
${describeRoster(people)}${withPat ? `\n${describeRoster(['hr'])}\n    Pat may add ONE line, in HR compliance language only (handbook citations, "Noted."). Optional.` : '\nPat (HR) is NOT in this thread.'}

${TIC_RULES}

Channel: #${channel} — ${AMBIENT_CHANNEL_GUIDE[channel] ?? AMBIENT_CHANNEL_GUIDE.general}

WHAT'S GOING ON IN THE GAME:
${gameState}

${hook ? `THIS THREAD IS ABOUT: ${hook.prompt}\nMake it specific (names, numbers, the actual campaign) rather than generic office banter. Stay in the channel's lane — the topic comes through the way this channel talks${channel === 'food' ? ' (e.g. what people are eating or ordering because of it)' : channel === 'memes' ? ' (a meme about it)' : channel === 'haiku' ? ' (haiku about it)' : ''}.` : 'THIS THREAD IS general office life, but not microwaved fish, Friday standups or cereal-is-soup.'}
Shape: ${shape}.

Recent messages in #${channel} (oldest first) — continue naturally, don't repeat any of it:
${transcript(recent, playerName) || '(quiet so far)'}
${usedTopicsBlock()}${callbackBlock(callback)}
Vary message length: some 2-5 words, some a full sentence or two. ${count === 1 ? `Just ${displayName(people[0], playerName)} posting: 1 message, or 2 if it's a quick follow-up. Nobody talks to themselves.` : `${count + (withPat ? 1 : 0)} to ${count + 2} messages total.`}

Return ONLY valid JSON (no markdown):
{
  "messages": [ { "authorId": "...", "text": "...", "emoji": "optional single emoji reaction from someone else, or null"${channel === 'memes' ? ', "memeData": null' : ''} } ],
  "topics": ["2-5 word tag for each joke/topic used"],
  "thread": null
}
Set "thread" to {"label": "short name", "detail": "one line"} only if this created a running bit worth calling back later.`;

  try {
    const raw = await callModel(prompt, 700, 20000);
    const result = parseJson<{ messages?: AmbientLine[]; topics?: string[]; thread?: { label: string; detail: string } | null }>(raw);
    const allowed = new Set([...pool, ...(withPat ? ['hr'] : [])]);
    let patLines = 0;
    const lines = (result.messages ?? [])
      .filter(m => m && allowed.has(m.authorId) && (m.text || m.memeData))
      .filter(m => (m.authorId === 'hr' ? ++patLines <= 1 : true))
      .filter(m => channel !== 'haiku' || (m.text ?? '').split('\n').filter(Boolean).length === 3)
      // Nobody posts more than twice in a row (no talking to yourself).
      .filter((m, i, arr) => !(i >= 2 && arr[i - 1].authorId === m.authorId && arr[i - 2].authorId === m.authorId))
      .slice(0, count === 1 ? 2 : 6)
      .map(m => ({
        authorId: m.authorId,
        text: sanitizeChatText(m.text ?? '', playerName, m.authorId),
        emoji: typeof m.emoji === 'string' && m.emoji.length <= 8 ? m.emoji : undefined,
        memeData: channel === 'memes' && m.memeData?.template && Array.isArray(m.memeData.items) ? m.memeData : undefined,
      }));
    if (lines.length === 0) return null;
    addTopics(result.topics);
    addThread(result.thread ?? null, channel);
    return { lines, includedPat: lines.some(l => l.authorId === 'hr') };
  } catch {
    return null;
  }
}

// ─── Scripted state fallback ─────────────────────────────────────────────────
// Used when the API is unavailable, the tab is hidden, or for openers.
// Still tied to game state, so the chat reflects progress even offline.

type Tpl = { id: string; lines: Array<[string, string]> };

function stateTemplates(hook: StateHook, playerName: string): Tpl[] {
  const d = hook.data as Record<string, string>;
  switch (hook.kind) {
    case 'deadline': return [
      { id: 'dl1', lines: [['pm', `${d.campaign} is ${d.when}. Where are we on it?`], ['art-director', 'Layouts by tonight.'], ['pm', 'Tonight meaning 6 or tonight meaning 2am']] },
      { id: 'dl2', lines: [['suit', `${d.client} pinged me asking how ${d.campaign} is coming. I said "beautifully." Please make that true.`]] },
      { id: 'dl3', lines: [['copywriter', `Still circling the headline for ${d.campaign}. It's close. It's Act Two close.`], ['strategist', 'What does the reader believe after reading it? Start there.']] },
      { id: 'dl4', lines: [['pm', `Reminder: ${d.campaign} for ${d.client}, ${d.when}. I've put a hold on everyone's calendar.`], ['media', 'the calendar hold has a calendar hold']] },
      { id: 'dl5', lines: [['technologist', `Built a little countdown for ${d.campaign} in the corner of my screen. Morale tool.`], ['pm', 'Is it helping'], ['technologist', 'No']] },
      { id: 'dl6', lines: [['media', `if ${d.campaign} launches on time we hit the weekend scroll window`], ['pm', 'It will launch on time.'], ['media', 'love the confidence taylor']] },
    ];
    case 'score_good': return [
      { id: 'sg1', lines: [['suit', `${d.client} forwarded the ${d.campaign} results to their CMO with three exclamation points. They don't use exclamation points.`]] },
      { id: 'sg2', lines: [['strategist', `${d.score} on ${d.campaign}. I want to understand why it worked so we can do it on purpose next time.`], ['copywriter', 'It worked because the ending was good. It is always the ending.']] },
      { id: 'sg3', lines: [['art-director', `Printed the ${d.campaign} key visual. It's on the wall.`], ['technologist', 'it is crooked'], ['art-director', 'It is not.']] },
      { id: 'sg4', lines: [['media', `${d.campaign} numbers still climbing`], ['media', 'like actually climbing not agency climbing']] },
    ];
    case 'score_bad': return [
      { id: 'sb1', lines: [['strategist', `Rereading the ${d.client} feedback on ${d.campaign}. They weren't wrong about the insight. That one's on me.`], ['suit', "It's on all of us. I sold it."]] },
      { id: 'sb2', lines: [['pm', `Putting a ${d.campaign} retro on Thursday. 30 minutes. No blame, just notes.`]] },
      { id: 'sb3', lines: [['copywriter', `Still thinking about ${d.campaign}. The middle sagged. Every story I love has a saggy middle and a great third act, and we didn't get a third act.`]] },
      { id: 'sb4', lines: [['art-director', `${d.score}.`], ['art-director', 'Fine. Next one.']] },
    ];
    case 'award': return [
      { id: 'aw1', lines: [['pm', `Where do we put the ${d.award}? There's no shelf.`], ['technologist', 'I can build a shelf'], ['art-director', 'You cannot build a shelf.']] },
      { id: 'aw2', lines: [['suit', `Every client call this week has opened with the ${d.award}. I'm not stopping them.`]] },
      { id: 'aw3', lines: [['media', `the ${d.award} post is our best performing thing all year`], ['strategist', 'Better than the work it was for, somehow.']] },
    ];
    case 'event': return [
      { id: 'ev1', lines: [['suit', `So. ${d.text}`], ['pm', 'Noted for the pipeline.']] },
      { id: 'ev2', lines: [['strategist', `Still processing: ${d.text}`]] },
    ];
    case 'pipeline': return [
      { id: 'pl1', lines: [['suit', 'Quiet week. I have three intro calls out. Nobody panic.'], ['pm', 'Panicking quietly.']] },
      { id: 'pl2', lines: [['technologist', 'No briefs means I finally get to refactor the asset library'], ['art-director', 'Do not touch my folders.']] },
      { id: 'pl3', lines: [['copywriter', 'Between briefs, so I\'m writing spec headlines for brands that didn\'t ask.'], ['strategist', 'Which brand?'], ['copywriter', 'A cemetery. Don\'t ask.']] },
    ];
    case 'morale': {
      const m = d.morale;
      if (m === 'high') return [
        { id: 'mh1', lines: [['pm', 'Everything is on track. I keep checking. It is still on track.'], ['media', 'suspicious']] },
        { id: 'mh2', lines: [['technologist', 'Bringing donuts tomorrow, ranked by density, no reason']] },
      ];
      if (m === 'low' || m === 'toxic' || m === 'mutiny') return [
        { id: 'ml1', lines: [['copywriter', 'Long week.'], ['strategist', 'Long month.']] },
        { id: 'ml2', lines: [['pm', 'If anyone needs a deadline moved, tell me now instead of Friday.']] },
        { id: 'ml3', lines: [['art-director', 'Going for a walk.']] },
      ];
      return [
        { id: 'mm1', lines: [['suit', `Anyone know if ${playerName} wants the client deck before or after lunch?`], ['pm', 'Before. Always before.']] },
      ];
    }
    case 'time':
    default: {
      const h = new Date().getHours();
      if (h < 11) return [
        { id: 't1', lines: [['pm', 'Morning. Standup in 20.'], ['media', 'coffee first']] },
        { id: 't2', lines: [['art-director', 'Who used the good monitor overnight.']] },
      ];
      if (h < 14) return [
        { id: 't3', lines: [['suit', 'Lunch run in 10. Taking orders.'], ['technologist', 'whatever ranks highest'], ['suit', 'I\'m not running your ranker, Sam.']] },
      ];
      if (h < 18) return [
        { id: 't4', lines: [['copywriter', 'The 3pm slump is a real genre.'], ['strategist', 'It has a target audience of everyone.']] },
      ];
      return [
        { id: 't5', lines: [['pm', 'It\'s late. Go home, everyone.'], ['technologist', 'one more build'], ['pm', 'Sam.']] },
        { id: 't6', lines: [['media', 'why is everyone still online']] },
      ];
    }
  }
}

/** A scripted, state-aware thread. Never repeats a template until its kind is exhausted. */
export function scriptedStateThread(hook: StateHook, playerName: string): AmbientLine[] | null {
  const pool = new Set(activeTeamIds());
  const tpls = stateTemplates(hook, playerName).filter(t => t.lines.every(([id]) => pool.has(id)));
  const pick = pickUnseen(`state:${hook.kind}`, tpls, t => t.id);
  if (!pick) return null;
  return pick.lines.map(([authorId, text]) => ({ authorId, text }));
}

export { rand };
