import type { ChannelId, ChatReaction, ChatTableData, MemeData } from '../types/chat';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AmbientMessage {
  authorId: string;
  text: string;
  imageUrl?: string;
  tableData?: ChatTableData;
  memeData?: MemeData;
  delayMs?: number;
  reactions?: ChatReaction[];
}

export interface AmbientChain {
  messages: AmbientMessage[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function solo(authorId: string, text: string, reactions?: ChatReaction[], memeData?: MemeData): AmbientChain {
  return { messages: [{ authorId, text, reactions, memeData }] };
}

function chain(...msgs: AmbientMessage[]): AmbientChain {
  return { messages: msgs.map((m, i) => ({ ...m, delayMs: i === 0 ? 0 : (m.delayMs ?? 3000) })) };
}

function r(emoji: string, count = 1): ChatReaction[] {
  return [{ emoji, count }];
}

// ─── #food ───────────────────────────────────────────────────────────────────

const FOOD_POOL: AmbientChain[] = [
  // Lunch spot debates
  chain(
    { authorId: 'suit', text: 'Anyone want to do that new ramen place for lunch?' },
    { authorId: 'technologist', text: 'Caloric density ranker gives it a 7.8. I\'m in.' },
    { authorId: 'pm', text: 'We have a 1pm client call. 45 minute window max.' },
  ),
  chain(
    { authorId: 'media', text: 'hot take: the cafeteria downstairs is underrated' },
    { authorId: 'art-director', text: 'Riley the cafeteria gave me food poisoning in March' },
    { authorId: 'media', text: 'ok so ONE time' },
  ),
  chain(
    { authorId: 'copywriter', text: 'Is it too early for lunch? It\'s 10:47.' },
    { authorId: 'pm', text: 'Yes.' },
    { authorId: 'copywriter', text: 'Is it too early for a lunch manifesto then?' },
  ),
  // Microwave fish wars
  chain(
    { authorId: 'technologist', text: 'Just microwaved fish in the office. Sorry not sorry.' },
    { authorId: 'art-director', text: 'That\'s a crime, Sam.', reactions: r('💀', 2) },
    { authorId: 'hr', text: 'Per the employee handbook, section 4.7: "aromatic foods should be consumed in designated areas." I\'m documenting this.' },
  ),
  solo('pm', 'Whoever left their mystery container in the fridge for 3 weeks — it\'s growing a personality. I\'m throwing it out at 5pm.', r('🤮', 2)),
  // Diet updates
  chain(
    { authorId: 'suit', text: 'Started intermittent fasting. Day 3. I can hear colors.' },
    { authorId: 'strategist', text: 'Jordan you\'re just hungry. Eat something.' },
    { authorId: 'suit', text: 'I can\'t. My eating window opens at 2pm. The colors are beautiful though.' },
  ),
  solo('media', 'PSA: if you order oat milk at the place downstairs they look at you like you asked for moon dust', r('😂', 1)),
  // Cereal discourse
  chain(
    { authorId: 'strategist', text: 'Reopening the cereal debate: cereal is 100% a soup. Liquid base, solid components, served in a bowl.' },
    { authorId: 'copywriter', text: 'I said this last week and got ratio\'d. Where was this energy then, Alex?', reactions: r('💀', 1) },
    { authorId: 'art-director', text: 'Cereal is not soup. It\'s a cold salad with milk dressing. I will die on this hill.' },
  ),
  // Sad desk lunches
  solo('pm', 'Eating a granola bar at my desk and calling it lunch. This is fine.', r('😢', 1)),
  solo('copywriter', 'My sandwich just fell apart mid-bite. This feels like a metaphor for the current campaign.'),
  chain(
    { authorId: 'technologist', text: 'Ran the team\'s lunch orders through the caloric density ranker. Taylor, your yogurt scored a 0.8.' },
    { authorId: 'pm', text: 'I\'m on a deadline, Sam. Some of us eat for efficiency.' },
    { authorId: 'technologist', text: 'That\'s what someone with a 0.8 caloric density would say.' },
  ),
  // Food rankings
  solo('strategist', 'Controversial: Chipotle is the most strategically sound fast food. Customizable, consistent, scales across demos.', r('📊', 1)),
  chain(
    { authorId: 'media', text: 'ranking the office snack drawer: \n1. Those fancy chips someone brought\n2. The almonds\n3. Everything else\n4. The protein bars from 2023' },
    { authorId: 'suit', text: 'Those protein bars have "character" now' },
  ),
  solo('art-director', 'Brought homemade pasta for lunch. Yes I made the pasta from scratch. No I will not elaborate on why.', r('👏', 2)),
  // Sam's ranker (natural mentions)
  solo('technologist', 'Updated the caloric density ranker to include a "regret factor." My 3am pizza scores off the charts.'),
  chain(
    { authorId: 'suit', text: 'What should I order? Poke bowl or burger?' },
    { authorId: 'technologist', text: 'Poke bowl: 4.2 density. Burger: 8.9. Depends on your afternoon plans.' },
    { authorId: 'suit', text: 'I have a client meeting at 3.' },
    { authorId: 'technologist', text: 'Poke bowl. Trust the ranker.' },
  ),
  // General food takes
  solo('copywriter', 'A good meal is a three-act structure. Appetizer: setup. Main: confrontation. Dessert: resolution. I accept no rebuttals.'),
  solo('media', 'Coffee is a meal. I will hear no arguments.', r('☕', 3)),
  solo('hr', 'Reminder: the shared kitchen should be left clean. I\'ve taken photos of the current state of the sink. They will be referenced.'),
  chain(
    { authorId: 'art-director', text: 'I spent 20 minutes plating my lunch today. The lighting wasn\'t great but the composition was solid.' },
    { authorId: 'copywriter', text: 'Morgan you ate a sandwich.' },
    { authorId: 'art-director', text: 'A beautifully presented sandwich.' },
  ),
];

// ─── #memes ──────────────────────────────────────────────────────────────────

const MEMES_POOL: AmbientChain[] = [
  // Agency life memes
  solo('media', 'just made this:', r('😂', 3), { template: 'drake', items: ['Make it pop', 'Make it good'] }),
  chain(
    { authorId: 'copywriter', text: 'mood:', memeData: { template: 'drake', items: ['Me writing copy', 'Me deleting copy'] } },
    { authorId: 'art-director', text: 'this is just your entire job description', reactions: r('💀', 2) },
  ),
  solo('technologist', 'the duality of agency life:', r('😂', 2), { template: 'two-buttons', items: ['We need to move fast', '12 rounds of revisions'] }),
  chain(
    { authorId: 'strategist', text: 'Found this on my camera roll:', memeData: { template: 'quote', items: ['"I\'ll know it when I see it"', 'Also client: sees it. "That\'s not it."'] } },
    { authorId: 'suit', text: 'I feel personally attacked', reactions: r('😂', 1) },
  ),
  // Making memes about each other
  chain(
    { authorId: 'media', text: 'I made one of Taylor in standups:', memeData: { template: 'expanding-brain', items: ['Quick update', '15 slides later', '47 slides later', '"Any questions?"'] } },
    { authorId: 'pm', text: 'I am thorough. There\'s a difference.', reactions: r('😂', 4) },
  ),
  chain(
    { authorId: 'copywriter', text: 'new Jamie meme just dropped (yes, about myself):', memeData: { template: 'expanding-brain', items: ['Draft 1: "Perfect."', 'Draft 2: "Actually..."', 'Draft 47: ok draft 1 was right'] } },
    { authorId: 'art-director', text: 'painfully accurate', reactions: r('💯', 2) },
  ),
  solo('technologist', 'me every sprint:', r('😂', 2), { template: 'drake', items: ['"Is the build done?"', '"Define done"'] }),
  chain(
    { authorId: 'media', text: 'pat, a documentary:', memeData: { template: 'quote', items: ['*someone laughs*', 'Pat, from across the office: "Noted."'] } },
    { authorId: 'hr', text: 'I don\'t appreciate being memed. This has been documented.' },
    { authorId: 'media', text: 'thank you for proving my point', reactions: r('😂', 5) },
  ),
  // Client memes
  solo('suit', 'showed this to a client once. almost got fired:', r('💀', 1), { template: 'two-buttons', items: ['$5,000 budget', 'Super Bowl ad quality'] }),
  solo('strategist', 'every pitch deck:', r('📊', 2), { template: 'expanding-brain', items: ['Slide 1: The Insight', 'Slide 2: The Strategy', 'Slide 37: please just buy the idea'] }),
  // Scope creep
  solo('pm', 'this one hurt:', r('😢', 1), { template: 'this-is-fine', items: ['Original scope: 10%', 'Final scope: 300%'] }),
  chain(
    { authorId: 'copywriter', text: 'Morgan every time someone says "can we explore a different direction":', memeData: { template: 'quote', items: ['"Can we explore a different direction?"', 'Morgan: "Which direction, specifically?"'] } },
    { authorId: 'art-director', text: 'I\'m in this meme and I don\'t like it' },
  ),
  // Meta memes
  solo('media', 'us right now in this channel:', r('😂', 2), { template: 'drake', items: ['Working on campaigns', 'Making memes about work'] }),
  solo('technologist', 'every morning:', r('☕', 3), { template: 'expanding-brain', items: ['Brain before coffee', 'Brain after coffee', '(still not great)'] }),
];

// ─── #haiku ──────────────────────────────────────────────────────────────────

const HAIKU_POOL: AmbientChain[] = [
  // Jamie's literary haikus
  solo('copywriter', 'Forty-seven drafts\nThe client wants it "punchier"\nI want to go home', r('😢', 2)),
  solo('copywriter', 'The manifesto\nIs ready for your review\nIt is nine pages'),
  chain(
    { authorId: 'copywriter', text: '"Make it authentic"\nI type "authentic" again\nArt imitates art' },
    { authorId: 'strategist', text: 'That\'s actually beautiful, Jamie', reactions: r('🎋', 1) },
  ),
  // Morgan's visual haikus
  solo('art-director', 'Kerning is off by\nOne pixel and now I can\'t\nSleep until it\'s fixed', r('💯', 1)),
  solo('art-director', 'The color is wrong\nNo the OTHER wrong color\nBoth are wrong. Start fresh.'),
  chain(
    { authorId: 'art-director', text: 'Brand guide says Pantone\nClient sends a screenshot\nJPEG of a JPEG' },
    { authorId: 'technologist', text: '🫡 suffered through this last week' },
  ),
  // Alex's strategic haikus
  solo('strategist', 'The target is clear\nMillennials who feel old\nSo, all millennials', r('📊', 1)),
  solo('strategist', 'We need more data\nBut the data says "trust us"\nThe vibes are the data'),
  // Sam's tech haikus
  solo('technologist', 'Stack overflow says\nJust use a different framework\nI have three weeks left', r('💻', 1)),
  solo('technologist', 'The build is broken\nIt works on my machine though\nShipping it anyway'),
  chain(
    { authorId: 'technologist', text: 'API returns\nFour hundred and four: not found\nJust like my will to' },
    { authorId: 'pm', text: 'Sam that\'s only 16 syllables' },
    { authorId: 'technologist', text: 'The last line is truncated. Like my patience.' },
  ),
  // Jordan's corporate haikus
  solo('suit', 'The client loves it\nBut their boss\'s wife does not\nBack to square one then', r('😅', 2)),
  solo('suit', 'Circle back on this\nLet\'s take it offline for now\nSynergize by noon'),
  // Riley's platform haikus
  solo('media', 'Algorithm changed\nAll our content plans are dead\nNew plan by Friday', r('📱', 1)),
  solo('media', 'Posted at noon sharp\nThree likes, one was my mom\'s friend\nOrganic is dead'),
  // Taylor's PM haikus
  solo('pm', 'The Gantt chart is clear\nNo one has looked at the Gantt\nI update it still', r('😢', 3)),
  solo('pm', 'Deadline is today\nTwo deliverables remain\nI\'ll push the meeting'),
  // Pat's compliance haikus
  solo('hr', 'Per the handbook, section\nFive point three: this poem is\nA policy breach', r('😂', 2)),
  solo('hr', 'Documenting this\nFor the quarterly review\nYou have been observed'),
  // Syllable callout chains
  chain(
    { authorId: 'copywriter', text: 'The brief is unclear\nThe deadline is approaching fast\nWho approved this brief?' },
    { authorId: 'pm', text: 'Jamie. "Approaching fast" is five syllables. The middle line should be seven.' },
    { authorId: 'copywriter', text: 'It\'s artistic license, Taylor.' },
    { authorId: 'pm', text: 'It\'s wrong is what it is.' },
  ),
  chain(
    { authorId: 'suit', text: 'Client call at three\nI have nothing prepared yet\nWinging it again' },
    { authorId: 'strategist', text: '"Yet" could be removed for a cleaner 5-7-5' },
    { authorId: 'suit', text: 'Alex I\'m not here for poetry critique I\'m here to cope' },
  ),
  // Haiku battle chains
  chain(
    { authorId: 'copywriter', text: 'Haiku battle? I\'ll start:\n\nMy words cut like glass\nEvery line a masterpiece\nBow before my craft' },
    { authorId: 'strategist', text: 'Challenge accepted:\n\nYour words are just words\nWithout strategic intent\nInsight beats language', reactions: r('🔥', 1) },
    { authorId: 'art-director', text: 'Amateurs:\n\nOne perfect pixel\nWorth more than all your haikus\nDesign speaks louder', reactions: r('🔥', 2) },
  ),
  chain(
    { authorId: 'technologist', text: 'console.log("help")\nThe function is recursive\nconsole.log("help")' },
    { authorId: 'copywriter', text: 'Ok Sam wins this round', reactions: r('👏', 4) },
  ),
];

// ─── #random (enhanced) ─────────────────────────────────────────────────────

const RANDOM_POOL: AmbientChain[] = [
  // Office conspiracy theories
  chain(
    { authorId: 'media', text: 'I\'m 90% sure the plant in the lobby is fake. I\'ve been watering a fake plant for 6 months.' },
    { authorId: 'technologist', text: 'Riley I tested it. It\'s real. You\'ve just been overwatering it.' },
    { authorId: 'media', text: 'then why does it look exactly the same as the day I started?' },
    { authorId: 'technologist', text: '...because you\'re overwatering it.' },
  ),
  chain(
    { authorId: 'copywriter', text: 'Theory: the meeting room on the 3rd floor is haunted. The whiteboard markers are ALWAYS dead.' },
    { authorId: 'pm', text: 'That\'s because no one caps them. I\'ve sent three emails about this.' },
    { authorId: 'copywriter', text: 'That\'s exactly what a ghost would say.' },
  ),
  // Who keeps moving my chair
  chain(
    { authorId: 'art-director', text: 'WHO. KEEPS. MOVING. MY. CHAIR.' },
    { authorId: 'pm', text: 'Morgan it was probably the cleaners' },
    { authorId: 'art-director', text: 'My chair was set to EXACTLY the right height. It took me 3 weeks to find that height. I measured it. Someone moved it 2 centimeters.' },
    { authorId: 'hr', text: 'Submitting a facilities request for chair height documentation.' },
  ),
  chain(
    { authorId: 'art-director', text: 'Update: the chair was moved again. I\'ve started marking the hydraulic post with tape.' },
    { authorId: 'technologist', text: 'Want me to build a chair height sensor that alerts you?' },
    { authorId: 'art-director', text: 'Yes. Immediately.' },
  ),
  // 4pm existential questions
  solo('copywriter', 'Do you think clients dream of us? Like, does someone at a Fortune 500 company wake up in a cold sweat thinking about our media plan?'),
  chain(
    { authorId: 'strategist', text: 'Genuine question: is advertising real? Like, are we making things that matter or are we just very organized screaming into the void?' },
    { authorId: 'suit', text: 'It\'s 4:15pm isn\'t it' },
    { authorId: 'strategist', text: '4:17 actually' },
  ),
  solo('media', 'What if engagement metrics are just... a collective hallucination? What if none of the numbers mean anything?', r('🤔', 2)),
  chain(
    { authorId: 'copywriter', text: 'I just realized we spend our entire careers trying to make strangers feel things about products they don\'t need.' },
    { authorId: 'suit', text: 'That\'s called "brand building," Jamie.' },
    { authorId: 'copywriter', text: 'Is it though' },
  ),
  // Fake article links
  chain(
    { authorId: 'media', text: 'Just saw this article: "Why Your Brand\'s TikTok Strategy Is Already Dead" — thoughts?' },
    { authorId: 'technologist', text: 'every marketing article is just "the thing you\'re doing is wrong, here\'s a new thing that\'s also wrong"' },
    { authorId: 'strategist', text: 'The best brand TikTok strategy is still "post and pray."', reactions: r('💯', 1) },
  ),
  chain(
    { authorId: 'strategist', text: 'Article from AdAge: "Gen Z Doesn\'t Trust Advertising, Study Finds" — well, they\'ve met us, so fair.' },
    { authorId: 'copywriter', text: 'I don\'t trust advertising and I MAKE advertising.' },
    { authorId: 'suit', text: 'Can we not share these articles? My imposter syndrome just got imposter syndrome.' },
  ),
  // Pat's ominous observations
  solo('hr', 'Interesting. The break room coffee consumption has increased 23% this sprint. I\'m adding this to my quarterly wellness report.'),
  solo('hr', 'I noticed several people came in late today. Not naming names. The names are documented elsewhere.'),
  chain(
    { authorId: 'hr', text: 'Does anyone know why there was laughter coming from the 3rd floor meeting room at 11:47pm last Tuesday? The security logs show the room was unoccupied.' },
    { authorId: 'copywriter', text: 'Pat what were YOU doing checking security logs at 11:47pm?' },
    { authorId: 'hr', text: 'That\'s classified.' },
  ),
  // General random chaos
  solo('technologist', 'I automated my morning standup report. It\'s been running for 2 weeks and nobody noticed. Should I be offended or proud?', r('😂', 3)),
  chain(
    { authorId: 'media', text: 'My screen time report just came in. 14 hours average. But like 6 of those are work so it\'s fine.' },
    { authorId: 'pm', text: 'Riley that\'s... still a lot for the other 8 hours.' },
    { authorId: 'media', text: 'Research, Taylor. I\'m researching platforms.' },
  ),
  solo('suit', 'Just overheard a client say "let\'s take a step back and realign on the north star" and I need to lie down for a minute.', r('😂', 2)),
  chain(
    { authorId: 'copywriter', text: 'Someone left a Post-it note on my desk that just says "LOUDER." No context. No signature. I\'m terrified.' },
    { authorId: 'art-director', text: 'That was me. Your headline for the campaign. It needs to be louder.' },
    { authorId: 'copywriter', text: 'Oh. Could you maybe use words like a normal person next time?' },
    { authorId: 'art-director', text: 'LOUDER.' },
  ),
  solo('pm', 'Fun fact: I have 847 unread emails. 400 of them are Jira notifications from Sam.', r('💀', 1)),
  solo('copywriter', 'I\'ve been staring at the same blank doc for 45 minutes and I think it\'s staring back.'),
  chain(
    { authorId: 'technologist', text: 'The wifi name is still "PrettyFly4AWifi" and it\'s the only thing keeping me going' },
    { authorId: 'pm', text: 'I submitted a ticket to change it 4 months ago. IT said they\'d "get to it."' },
  ),
];

// ─── #general ────────────────────────────────────────────────────────────────

const GENERAL_POOL: AmbientChain[] = [
  // (former seed opener)
  chain(
    { authorId: 'pm', text: 'Morning everyone. New week, new campaigns. Check the inbox for incoming briefs.' },
    { authorId: 'suit', text: "Heard we might have a new brief coming in. Fingers crossed it's a fun one." },
    { authorId: 'copywriter', text: 'Every brief is fun if you squint hard enough. Remember when we pitched insurance as a heist movie?', reactions: r('😂', 2) },
  ),
  chain(
    { authorId: 'pm', text: 'Who has the conference room at 2? Calendar says three people.' },
    { authorId: 'suit', text: 'Me. Client call. I\'ll be out by 2:30.' },
    { authorId: 'pm', text: 'You said that last time and left at 3:40.' },
  ),
  solo('suit', 'Client just asked if we can "make the logo bigger but also more subtle." Taking it offline. Way offline.', r('🫠', 3)),
  chain(
    { authorId: 'technologist', text: 'Printer on 3 is fixed. It was a paper clip. It\'s always a paper clip.' },
    { authorId: 'pm', text: 'Thank you Sam. Logging it.' },
    { authorId: 'media', text: 'whose paper clip tho' },
  ),
  chain(
    { authorId: 'strategist', text: 'Quick poll before I build the deck: does anyone actually read the appendix?' },
    { authorId: 'suit', text: 'Clients read the appendix when they want to say no.' },
    { authorId: 'strategist', text: 'So the appendix is a risk document. Got it.' },
  ),
  solo('pm', 'Timesheets due by 5 today. I will be asking in person. I will be asking twice.', r('😬', 2)),
  chain(
    { authorId: 'art-director', text: 'The shared drive has four folders called "FINAL".' },
    { authorId: 'art-director', text: 'One of them is called "FINAL_final_USE THIS".' },
    { authorId: 'copywriter', text: 'That one\'s mine. It\'s not the one to use.' },
  ),
  chain(
    { authorId: 'media', text: 'platform update dropped overnight' },
    { authorId: 'media', text: 'everything we knew is a lie' },
    { authorId: 'strategist', text: 'Every quarter. How bad?' },
    { authorId: 'media', text: 'reach down 30. vibes down 100' },
  ),
  solo('suit', 'Sent the SOW over. They redlined one word: "creative." They want "brand-forward." Fine.'),
  chain(
    { authorId: 'technologist', text: 'Who wants a Slack command that tells you how many days until each deadline?' },
    { authorId: 'pm', text: 'I already have a spreadsheet for that.' },
    { authorId: 'technologist', text: 'Yes but mine has a progress bar.' },
    { authorId: 'pm', text: '...send it to me.' },
  ),
  chain(
    { authorId: 'copywriter', text: 'Does anyone have the brand guidelines for that bank? The PDF is 200 pages and none of it is about words.' },
    { authorId: 'art-director', text: 'Page 143. Tone of voice. Two bullet points.' },
    { authorId: 'copywriter', text: '"Confident" and "approachable." Groundbreaking.' },
  ),
  solo('pm', 'Out-of-office reminder: if you\'re taking Friday, put it on the calendar, not in a DM to me at 11pm.'),
  chain(
    { authorId: 'suit', text: 'New client asked what our "process" is. I said "thoughtful." They seemed satisfied.' },
    { authorId: 'strategist', text: 'We should probably write the process down.' },
    { authorId: 'suit', text: 'Then it\'s a document. Right now it\'s a mystique.' },
  ),
  chain(
    { authorId: 'art-director', text: 'Monitor calibration is off on the second desk. Nobody approve color on it.' },
    { authorId: 'technologist', text: 'I can recalibrate after lunch' },
    { authorId: 'art-director', text: 'Before lunch.' },
  ),
  solo('strategist', 'Reading a report that says consumers want "less advertising." Sharing it here with no further comment.', r('📊', 1)),
  chain(
    { authorId: 'pm', text: 'Can whoever booked the room as "SYNC" please tell me what the sync is about' },
    { authorId: 'media', text: 'it was me. it was a nap' },
    { authorId: 'pm', text: 'Riley.' },
  ),
  chain(
    { authorId: 'copywriter', text: 'I need a second pair of eyes on a subject line. "You left something in your cart (it misses you)."' },
    { authorId: 'strategist', text: 'Who is it for?' },
    { authorId: 'copywriter', text: 'People who abandoned a mattress.' },
    { authorId: 'strategist', text: 'Then the mattress missing them is correct.' },
  ),
  solo('technologist', 'Rebuilt the asset upload so it doesn\'t time out over 2GB. Ask me how long that took. Don\'t actually ask.'),
  chain(
    { authorId: 'suit', text: 'Client sent a 9pm email with the subject line "thoughts." No body. Just "thoughts."' },
    { authorId: 'pm', text: 'Do not answer until 9am.' },
    { authorId: 'suit', text: 'I answered at 9:01pm.' },
  ),
  chain(
    { authorId: 'media', text: 'can someone explain why our linkedin got more engagement than our tiktok this week' },
    { authorId: 'strategist', text: 'Because we posted about layoffs on LinkedIn.' },
    { authorId: 'media', text: 'oh right. grim' },
  ),
  solo('pm', 'I made a new project board. Please use it. Please. It has color coding.', r('📋', 2)),
  chain(
    { authorId: 'art-director', text: 'Someone used Comic Sans in a draft deck.' },
    { authorId: 'technologist', text: 'it was a placeholder!!' },
    { authorId: 'art-director', text: 'Placeholders become finals. I\'ve seen it.' },
  ),
  chain(
    { authorId: 'strategist', text: 'Can we agree to stop calling every audience "Gen Z"? Half these briefs mean "people with phones."' },
    { authorId: 'media', text: 'gen z is a vibe not an age' },
    { authorId: 'strategist', text: 'That is exactly the problem.' },
  ),
  solo('suit', 'Note for everyone: the client\'s new marketing VP loves the word "disruptive." Use it once. Not twice.'),
  chain(
    { authorId: 'pm', text: 'Kickoff tomorrow, 10am. Agenda in the invite. Please read the agenda.' },
    { authorId: 'copywriter', text: 'What\'s on the agenda?' },
    { authorId: 'pm', text: 'Jamie it is in the invite.' },
  ),
  chain(
    { authorId: 'technologist', text: 'The VPN is down for like 20 min. Use the time to stretch.' },
    { authorId: 'media', text: 'or scroll' },
    { authorId: 'technologist', text: 'the VPN is down, Riley' },
    { authorId: 'media', text: 'i have data' },
  ),
  solo('art-director', 'New rule. No JPEGs in the shared drive. PNG or vector.'),
  chain(
    { authorId: 'suit', text: 'Pitching a regional grocery chain next week. They want "the Apple of produce."' },
    { authorId: 'copywriter', text: 'Think Different. Think Kale.' },
    { authorId: 'suit', text: 'Please never say that in the room.' },
  ),
  chain(
    { authorId: 'strategist', text: 'Running a focus group Tuesday. Anyone want to sit behind the glass?' },
    { authorId: 'copywriter', text: 'Yes. I love watching strangers misread my headlines in real time.' },
  ),
  solo('pm', 'Friendly reminder that "quick question" is not a meeting. It\'s an email.'),
  chain(
    { authorId: 'media', text: 'just got a pitch from an influencer whose whole thing is reviewing chairs' },
    { authorId: 'art-director', text: 'Send me their contact.' },
  ),
  chain(
    { authorId: 'technologist', text: 'Found out the office smart speaker has been on "listen" for six months' },
    { authorId: 'suit', text: 'What has it heard' },
    { authorId: 'technologist', text: 'mostly Jamie reading headlines out loud' },
  ),
  solo('copywriter', 'Spent the morning on a 6-word headline. It\'s now 4 words. Progress is subtractive.'),
  chain(
    { authorId: 'pm', text: 'Budget check: we\'re at 82% on production for the quarter.' },
    { authorId: 'suit', text: 'Is that good or bad' },
    { authorId: 'pm', text: 'It\'s week three, Jordan.' },
  ),
  chain(
    { authorId: 'strategist', text: 'Does anyone have a good example of a brand admitting a mistake well?' },
    { authorId: 'copywriter', text: 'KFC running out of chicken. "FCK." Still the best apology ad ever made.' },
    { authorId: 'strategist', text: 'Adding it to the deck.' },
  ),
  solo('suit', 'Client wants to "loop in legal early" which is the nicest way anyone has ever said "this will take six weeks."'),
  chain(
    { authorId: 'art-director', text: 'The new interns keep stretching logos to fit.' },
    { authorId: 'pm', text: 'We don\'t have interns.' },
    { authorId: 'art-director', text: 'Then who is stretching the logos.' },
  ),
  chain(
    { authorId: 'media', text: 'reminder the clocks change this weekend' },
    { authorId: 'media', text: 'all scheduled posts are now cursed' },
    { authorId: 'technologist', text: 'I\'ll fix the scheduler' },
  ),
  solo('pm', 'If your task has been "in progress" for nine days, I am coming to your desk with snacks and questions.', r('🍪', 2)),
  chain(
    { authorId: 'copywriter', text: 'What\'s the rule on puns in a bank campaign' },
    { authorId: 'suit', text: 'One. Small. In the body copy.' },
    { authorId: 'copywriter', text: 'What if it\'s a really good pun' },
    { authorId: 'suit', text: 'Then zero.' },
  ),
  chain(
    { authorId: 'strategist', text: 'Interesting stat: 64% of people can\'t name the brand of the last ad they remember.' },
    { authorId: 'art-director', text: 'Because the logo was too small.' },
    { authorId: 'strategist', text: 'Possibly. Probably not.' },
  ),
];

// ─── #creative ───────────────────────────────────────────────────────────────

const CREATIVE_POOL: AmbientChain[] = [
  // (former seed openers)
  chain(
    { authorId: 'art-director', text: 'Reorganized the asset library. If anyone touches my folder structure I will know.' },
    { authorId: 'strategist', text: 'Sharing a trend report I put together. Short version: short-form still wins, but long-form is having a moment with Gen Z.', reactions: r('📊', 1) },
    { authorId: 'copywriter', text: 'Anyone else notice every brief lately wants "authentic but aspirational"? That\'s just... all of advertising.' },
  ),
  chain(
    { authorId: 'copywriter', text: 'Is "You deserve better" overused?' },
    { authorId: 'strategist', text: 'Better than what? That\'s the question the line skips.' },
    { authorId: 'copywriter', text: 'Ugh. Right. Rewriting.' },
  ),
  chain(
    { authorId: 'art-director', text: 'Moodboard\'s up. Muted greens, a lot of grain.' },
    { authorId: 'media', text: 'grain is so in right now' },
    { authorId: 'art-director', text: 'Grain is not "in." Grain is correct.' },
  ),
  solo('copywriter', 'Current headline count for the week: 63. Keepers: 2. One of them is a typo that turned out better.', r('✍️', 1)),
  chain(
    { authorId: 'strategist', text: 'Before anyone writes anything: what does the audience currently believe that\'s wrong?' },
    { authorId: 'copywriter', text: 'That saving money is boring.' },
    { authorId: 'strategist', text: 'Good. That\'s the brief.' },
  ),
  chain(
    { authorId: 'technologist', text: 'What if the banner ad was a tiny game' },
    { authorId: 'art-director', text: 'What if it was a good banner ad.' },
    { authorId: 'technologist', text: 'both. both is good' },
  ),
  solo('art-director', 'Switched the body face to Söhne. Everything got 20% more expensive looking.'),
  chain(
    { authorId: 'copywriter', text: 'Rewatched Jerry Maguire for "research." "Show me the money" is still the best client brief ever written.' },
    { authorId: 'suit', text: 'Please don\'t say that to clients.' },
  ),
  chain(
    { authorId: 'media', text: 'whatever we make needs to work with the sound off' },
    { authorId: 'copywriter', text: 'So the script is now mostly captions.' },
    { authorId: 'media', text: 'the script is now mostly vibes' },
  ),
  chain(
    { authorId: 'art-director', text: 'Too much in the frame. Kill half.' },
    { authorId: 'copywriter', text: 'Which half' },
    { authorId: 'art-director', text: 'The half you like.' },
  ),
  solo('strategist', 'Pattern I keep seeing: the best work this year all starts with something the brand is embarrassed about.'),
  chain(
    { authorId: 'technologist', text: 'Prototyped the AR filter. It works. It also turns everyone into a potato on old phones.' },
    { authorId: 'media', text: 'ship the potato' },
  ),
  chain(
    { authorId: 'copywriter', text: 'Alt line: "Built for Tuesdays." Because nobody makes anything for Tuesdays.' },
    { authorId: 'strategist', text: 'What\'s the proof it\'s for Tuesdays?' },
    { authorId: 'copywriter', text: '...I\'ll find some.' },
  ),
  chain(
    { authorId: 'art-director', text: 'The logo lockup is fighting the headline.' },
    { authorId: 'copywriter', text: 'Who\'s winning' },
    { authorId: 'art-director', text: 'Nobody. That\'s the problem.' },
  ),
  solo('media', 'reference dump for the next round: 3 creators doing lo-fi product demos. all over a million views', r('📱', 1)),
  chain(
    { authorId: 'suit', text: 'Heads up: whatever we show, the client will pick the safest option.' },
    { authorId: 'copywriter', text: 'So we make the safe option weird.' },
    { authorId: 'suit', text: 'That\'s my favorite plan.' },
  ),
  chain(
    { authorId: 'strategist', text: 'Gut check: are we making this for the client or for the awards jury?' },
    { authorId: 'art-director', text: 'Yes.' },
  ),
  solo('copywriter', 'Every great tagline is just a sentence someone was brave enough to leave alone.'),
  chain(
    { authorId: 'technologist', text: 'We could make the landing page scroll like a film reel' },
    { authorId: 'copywriter', text: 'Like the opening of Saul Bass titles?' },
    { authorId: 'technologist', text: 'I have no idea what that is but yes' },
  ),
  chain(
    { authorId: 'art-director', text: 'Photographer sent selects. Three are usable.' },
    { authorId: 'pm', text: 'Out of how many?' },
    { authorId: 'art-director', text: '840.' },
  ),
  chain(
    { authorId: 'copywriter', text: 'Manifesto draft is in the folder. It\'s long. It earns it.' },
    { authorId: 'strategist', text: 'What\'s the one sentence?' },
    { authorId: 'copywriter', text: 'It does not have one sentence. It has a journey.' },
    { authorId: 'strategist', text: 'Then it\'s not done.' },
  ),
  solo('art-director', 'Color study for the next round. Option C. Don\'t argue.'),
  chain(
    { authorId: 'media', text: 'does anyone know a creator who skates and also does finance content' },
    { authorId: 'strategist', text: 'That\'s a very specific person.' },
    { authorId: 'media', text: 'i found 4' },
  ),
  chain(
    { authorId: 'suit', text: 'Client feedback, verbatim: "Love it. Can it feel more like us?"' },
    { authorId: 'copywriter', text: 'What do they feel like?' },
    { authorId: 'suit', text: 'Beige.' },
  ),
  chain(
    { authorId: 'technologist', text: 'Animation test is up. The type does a little bounce.' },
    { authorId: 'art-director', text: 'Remove the bounce.' },
    { authorId: 'technologist', text: 'a smaller bounce?' },
    { authorId: 'art-director', text: 'Fine. Smaller.' },
  ),
  solo('strategist', 'If we can\'t explain the idea in the elevator, it\'s two ideas. Picking one before Thursday.'),
  chain(
    { authorId: 'copywriter', text: 'Trying something: the whole spot is the product\'s point of view. Like Toy Story but it\'s a vacuum.' },
    { authorId: 'art-director', text: 'Show me a frame.' },
  ),
  chain(
    { authorId: 'media', text: 'hot take the 6 second cut is the real ad' },
    { authorId: 'copywriter', text: 'The 6 second cut is a trailer for an ad nobody watches.' },
    { authorId: 'media', text: 'correct and that\'s why it works' },
  ),
  solo('art-director', 'Kerned the headline. Took an hour. Nobody will notice. That\'s the point.'),
  chain(
    { authorId: 'strategist', text: 'Tension I keep coming back to: people want to feel smart, not be told they are.' },
    { authorId: 'copywriter', text: 'Stealing that.' },
  ),
  chain(
    { authorId: 'technologist', text: 'What if the QR code did something actually fun instead of opening a PDF' },
    { authorId: 'suit', text: 'Every client in history has asked for the PDF.' },
    { authorId: 'technologist', text: 'and look where that got us' },
  ),
  chain(
    { authorId: 'copywriter', text: 'Is it a cliché if it\'s also true?' },
    { authorId: 'strategist', text: 'It\'s a cliché if you didn\'t earn it.' },
  ),
  solo('media', 'audience research done. they hate being called an audience'),
  chain(
    { authorId: 'art-director', text: 'Stop using stock photos of people laughing at salad.' },
    { authorId: 'copywriter', text: 'What do we use instead' },
    { authorId: 'art-director', text: 'Real people. Not laughing. Salad optional.' },
  ),
  chain(
    { authorId: 'suit', text: 'If we go with the bold route I need one proof point for the CMO. Just one.' },
    { authorId: 'strategist', text: 'I have three. You can pick.' },
  ),
  solo('copywriter', 'New rule for myself: if a line needs an exclamation point, it\'s not done yet.'),
  chain(
    { authorId: 'technologist', text: 'Built a tool that generates 50 headline variations' },
    { authorId: 'copywriter', text: 'I generate 50 headline variations. It\'s called Tuesday.' },
    { authorId: 'technologist', text: 'fair. deleting the tool' },
  ),
  chain(
    { authorId: 'art-director', text: 'Grid is 12 columns. Not 11. Who did 11.' },
    { authorId: 'media', text: 'it looked fine on mobile' },
    { authorId: 'art-director', text: 'It looked fine. That\'s the problem.' },
  ),
  solo('strategist', 'Shared a doc of brands that went quiet on purpose and grew. Worth a read before the next round.', r('📊', 1)),
  chain(
    { authorId: 'copywriter', text: 'Writing a spot where nothing happens for 20 seconds. Like the long take in Children of Men, but for socks.' },
    { authorId: 'media', text: '20 seconds is a lifetime online' },
    { authorId: 'copywriter', text: 'Exactly. That\'s why it\'ll stand out.' },
  ),
];

// ─── #food (additions) ───────────────────────────────────────────────────────

const FOOD_EXTRA: AmbientChain[] = [
  // (former seed openers)
  solo('technologist', 'Built a caloric density ranker over the weekend. My sad desk salad scored a 2.1.', r('🥗', 1)),
  solo('copywriter', 'Cereal is soup. I will not be taking questions.', [{ emoji: '😱', count: 2 }, { emoji: '😠', count: 1 }]),
  solo('art-director', 'Whoever microwaved fish yesterday. I know it was you, Sam.', r('💨', 3)),
  chain(
    { authorId: 'pm', text: 'Ordering team lunch for Thursday. Dietary needs in the thread by 3.' },
    { authorId: 'media', text: 'no cilantro' },
    { authorId: 'strategist', text: 'Cilantro is fine.' },
    { authorId: 'media', text: 'cilantro is soap alex' },
  ),
  solo('suit', 'Took a client to the steakhouse. They ordered a salad. I respected it and also didn\'t.'),
  chain(
    { authorId: 'copywriter', text: 'Hot dogs are tacos. Folded bread, filling. Fight me.' },
    { authorId: 'strategist', text: 'By that logic a book is a taco.' },
    { authorId: 'copywriter', text: 'Some books are.' },
  ),
  solo('art-director', 'The new coffee machine makes a sound like a dying printer. The coffee is good though.'),
  chain(
    { authorId: 'media', text: 'the bakery downstairs started doing cronuts again' },
    { authorId: 'pm', text: 'Do not tell Sam.' },
    { authorId: 'technologist', text: 'too late. ranked them. 9.4' },
  ),
  solo('strategist', 'Interesting: people who eat lunch away from their desks report higher afternoon focus. I\'m eating at my desk while reading this.'),
  chain(
    { authorId: 'suit', text: 'Who left a whole cake in the fridge with no note' },
    { authorId: 'pm', text: 'It\'s for Friday.' },
    { authorId: 'suit', text: 'It\'s Wednesday and it is calling to me.' },
  ),
  solo('copywriter', 'Packed lunch today. It\'s leftover pasta. It\'s a sequel. Sequels are rarely better.'),
  chain(
    { authorId: 'technologist', text: 'What if the fridge had a camera so you could see what\'s in it from your desk' },
    { authorId: 'art-director', text: 'No cameras in the fridge.' },
    { authorId: 'technologist', text: 'what about a little one' },
  ),
  solo('media', 'just found out the sandwich place has a secret menu. it\'s the same menu but toasted'),
  chain(
    { authorId: 'pm', text: 'Kitchen sponge has been replaced. The old one is gone. Let\'s respect the new one.' },
    { authorId: 'copywriter', text: 'Rest in peace, old sponge.' },
  ),
  solo('art-director', 'Plated my yogurt. Granola on the left third. Rule of thirds applies to breakfast.'),
  chain(
    { authorId: 'strategist', text: 'Pineapple on pizza debate, but with data: 41% yes, 59% no, 100% strong opinions.' },
    { authorId: 'media', text: 'the 41% are the cool ones' },
  ),
  solo('suit', 'Brought a bag of clementines. They\'re by the printer. Consider it a peace offering for the 4pm call.', r('🍊', 3)),
  chain(
    { authorId: 'copywriter', text: 'Is a burrito a wrap?' },
    { authorId: 'art-director', text: 'No.' },
    { authorId: 'copywriter', text: 'Why not' },
    { authorId: 'art-director', text: 'Structure.' },
  ),
  solo('technologist', 'Ranker update: added a "would I eat this at my desk on a deadline" score. Everything scored higher.'),
  chain(
    { authorId: 'media', text: 'there\'s a food truck outside and it\'s only dumplings' },
    { authorId: 'pm', text: 'Going now. Back in 15.' },
    { authorId: 'media', text: 'taylor moved fast for once' },
  ),
];

// ─── #memes (additions) ──────────────────────────────────────────────────────

const MEMES_EXTRA: AmbientChain[] = [
  // (former seed openers)
  solo('media', 'this is us every monday morning:', r('😂', 4), { template: 'drake', items: ['Reading the brief', 'Vibing the brief'] }),
  chain(
    { authorId: 'technologist', text: 'I made one of Morgan explaining color theory to a client', memeData: { template: 'quote', items: ['Morgan: "this blue is NOT that blue"', 'Client: "they look the same to me"'] } },
    { authorId: 'art-director', text: 'Delete that immediately.', reactions: r('😂', 5) },
  ),
  solo('pm', 'project status:', r('🔥', 2), { template: 'this-is-fine', items: ['Everything is on track', '(it is not on track)'] }),
  solo('strategist', 'the research process:', r('📊', 1), { template: 'expanding-brain', items: ['Survey', 'Focus group', 'Social listening', 'Asking my mom'] }),
  chain(
    { authorId: 'suit', text: 'client feedback decoder:', memeData: { template: 'quote', items: ['"Interesting."', 'Translation: no'] } },
    { authorId: 'copywriter', text: 'Add "Let\'s keep it in our back pocket."' },
  ),
  solo('art-director', 'Made one.', r('😂', 3), { template: 'drake', items: ['"Make the logo bigger"', '"Make the idea bigger"'] }),
  solo('copywriter', 'every brief:', r('😂', 2), { template: 'two-buttons', items: ['Be bold and disruptive', 'Don\'t change anything'] }),
  solo('technologist', 'the deploy:', r('💀', 2), { template: 'this-is-fine', items: ['It worked in staging', 'This is production'] }),
  chain(
    { authorId: 'media', text: 'algorithm update day:', memeData: { template: 'expanding-brain', items: ['Post good content', 'Post at the right time', 'Post a vertical video', 'Sacrifice a goat'] } },
    { authorId: 'strategist', text: 'Step four is not in the deck.' },
  ),
  solo('pm', 'timeline vs reality:', r('📋', 2), { template: 'two-buttons', items: ['Two week sprint', 'Two month sprint'] }),
  chain(
    { authorId: 'copywriter', text: 'me in the review:', memeData: { template: 'drake', items: ['Defending my headline', 'Quietly rewriting my headline in the notes'] } },
    { authorId: 'suit', text: 'I\'ve seen you do this.' },
  ),
  solo('suit', 'the account life:', r('😂', 2), { template: 'quote', items: ['Client: "Quick call?"', 'The call: 74 minutes'] }),
  solo('strategist', 'my brain when someone says "the data says":', r('🤔', 1), { template: 'drake', items: ['The data says', 'The data, when asked politely, suggests'] }),
  chain(
    { authorId: 'technologist', text: 'Made a meme generator that only makes memes about Taylor\'s Gantt chart' },
    { authorId: 'pm', text: 'I\'m flattered and also please turn it off.' },
  ),
  solo('media', 'posting schedule:', r('📱', 2), { template: 'expanding-brain', items: ['9am', '12pm', '6pm', 'whenever the client remembers to approve it'] }),
  solo('art-director', 'Accurate.', r('💯', 3), { template: 'quote', items: ['"Can you just make it pop?"', 'Me: *opens a 400-layer file*'] }),
  chain(
    { authorId: 'copywriter', text: 'a meme for the long-form people:', memeData: { template: 'drake', items: ['A six-second ad', 'A three-act manifesto nobody asked for'] } },
    { authorId: 'media', text: 'this one\'s about you jamie' },
    { authorId: 'copywriter', text: 'I made it. I know.' },
  ),
  solo('suit', 'when the budget comes in:', r('💸', 2), { template: 'this-is-fine', items: ['We wanted a Super Bowl spot', 'We got a story on Instagram'] }),
  solo('pm', 'every Friday:', r('😂', 2), { template: 'two-buttons', items: ['Leave on time', 'One more quick thing'] }),
  chain(
    { authorId: 'strategist', text: 'meme about insight decks:', memeData: { template: 'expanding-brain', items: ['People like things', 'People like things they like', 'People like being understood', 'People like snacks'] } },
    { authorId: 'technologist', text: 'last one is the real insight' },
  ),
  solo('media', 'me explaining the content calendar:', r('😂', 3), { template: 'quote', items: ['"So this is a reel"', '"But it\'s also a story"', '"But it\'s also a carousel"'] }),
  solo('technologist', 'how I fix bugs:', r('💻', 2), { template: 'drake', items: ['Reading the error message', 'Restarting it'] }),
  chain(
    { authorId: 'art-director', text: 'Another one.', memeData: { template: 'two-buttons', items: ['Helvetica', 'Also Helvetica'] } },
    { authorId: 'copywriter', text: 'Morgan made a meme. Screenshot it.' },
  ),
  solo('copywriter', 'writer\'s block, illustrated:', r('😢', 2), { template: 'this-is-fine', items: ['The cursor blinks', 'The deadline does not'] }),
  solo('suit', 'pitch day:', r('🤝', 1), { template: 'expanding-brain', items: ['Slides', 'Slides with video', 'Slides with snacks', 'Just the snacks'] }),
  chain(
    { authorId: 'media', text: 'made this for the group:', memeData: { template: 'drake', items: ['Going viral', 'Going viral for the right reason'] } },
    { authorId: 'strategist', text: 'The second panel is rare.' },
  ),
];

// ─── #haiku (additions) ──────────────────────────────────────────────────────

const HAIKU_EXTRA: AmbientChain[] = [
  // (former seed openers)
  solo('copywriter', 'The brief said “edgy”\nI wrote seventeen taglines\nAll got rejected', r('😢', 2)),
  solo('strategist', 'Data says it works\nBut does the client feel it?\nThey do not feel it.', r('📊', 1)),
  solo('pm', 'Sprint ends tomorrow\nNothing is on track right now\nThis is my haiku', r('😅', 3)),
  solo('media', 'scheduled at nine\nthe platform went down at eight\nsilence is content'),
  solo('suit', 'They loved it in room\nThen their CEO walked by\nWe are back to blue', r('😅', 2)),
  solo('art-director', 'Twelve columns, not eleven\nAlignment is a promise\nKeep the promise. Please.'),
  chain(
    { authorId: 'art-director', text: 'Grid. Margin. Gutter.\nThe headline sits where it should\nDo not move it. No.' },
    { authorId: 'copywriter', text: 'Morgan wrote a haiku with no emoji and three periods. Peak Morgan.' },
  ),
  solo('technologist', 'merge conflict at five\nboth versions look right to me\nchose the one with jokes'),
  solo('strategist', 'Who is this for, though?\nI ask in every meeting\nNo one has answered'),
  solo('copywriter', 'A tagline is born\nLegal reads it once and frowns\nAsterisk added', r('✍️', 2)),
  solo('pm', 'Status: in progress\nIt has said that for two weeks\nI see you. I see.'),
  chain(
    { authorId: 'media', text: 'three likes on the post\none of them was our intern\nwe have no intern' },
    { authorId: 'art-director', text: 'Who is stretching the logos.' },
  ),
  solo('suit', 'Can we hop on, quick\nThe quick call was ninety mins\nI bill in fifteen'),
  solo('technologist', 'the build passed at last\nI do not know what I changed\nnobody touch it', r('🫡', 3)),
  solo('copywriter', 'Final cut is done\nThe client asks for a version\nWhere the dog is cat'),
  chain(
    { authorId: 'strategist', text: 'Insight, said the deck\nPeople want to feel something\nThat is not insight' },
    { authorId: 'copywriter', text: 'Alex roasting their own slide in 17 syllables.' },
  ),
  solo('pm', 'Out of office, me\nJust kidding, I am checking\nPlease do not tell them'),
  solo('art-director', 'Pantone one-eight-six\nThe printer says it is pink\nThe printer is wrong'),
  solo('media', 'trend from yesterday\nalready over today\nposting it anyway'),
  solo('suit', 'Signed the contract, yes\nThen the scope began to grow\nLike ivy, like rent'),
];

// ─── #random (additions) ─────────────────────────────────────────────────────

const RANDOM_EXTRA: AmbientChain[] = [
  // (former seed openers)
  solo('technologist', 'Built a Slack bot over the weekend that ranks our lunch orders by caloric density. You\'re welcome.', r('😂', 3)),
  solo('media', 'the algorithm giveth and the algorithm taketh away'),
  chain(
    { authorId: 'pm', text: 'Reminder: Friday standups are mandatory. Yes, even you, Jamie.' },
    { authorId: 'copywriter', text: 'I will attend when the meeting has a three-act structure.', reactions: r('😂', 1) },
  ),
  chain(
    { authorId: 'suit', text: 'Got new sneakers. The client noticed before they noticed the deck.' },
    { authorId: 'art-director', text: 'What colorway.' },
    { authorId: 'suit', text: 'Bred 11s.' },
    { authorId: 'art-director', text: 'Acceptable.' },
  ),
  solo('strategist', 'Started reading a book on attention. Got distracted on page four. Feels like research.'),
  chain(
    { authorId: 'copywriter', text: 'Rewatching Heat. The diner scene is just two account guys negotiating scope.' },
    { authorId: 'suit', text: 'I have never related to De Niro more.' },
  ),
  chain(
    { authorId: 'media', text: 'my phone autocorrected "campaign" to "champagne" in a client email' },
    { authorId: 'suit', text: 'Did they notice' },
    { authorId: 'media', text: 'they replied "yes please"' },
  ),
  solo('technologist', 'Replaced the office doorbell with a sound that plays the Windows XP startup. No one has said anything. I\'m waiting.'),
  chain(
    { authorId: 'pm', text: 'Weekend plans?' },
    { authorId: 'art-director', text: 'Reorganizing my bookshelf by spine color.' },
    { authorId: 'copywriter', text: 'Watching all of Kubrick in order.' },
    { authorId: 'media', text: 'phone' },
  ),
  solo('strategist', 'Overheard at the coffee shop: "my brand is just me but louder." Saving that for a deck.'),
  chain(
    { authorId: 'art-director', text: 'The elevator buttons are in a font I can\'t identify. It\'s been three weeks.' },
    { authorId: 'technologist', text: 'want me to run it through a font matcher' },
    { authorId: 'art-director', text: 'No. I need to find it myself.' },
  ),
  solo('suit', 'Ran into a former client at the airport. They said "we still talk about that campaign." I don\'t know which one. Smiled anyway.'),
  chain(
    { authorId: 'copywriter', text: 'What\'s everyone\'s comfort movie' },
    { authorId: 'pm', text: 'Apollo 13. Everything goes wrong and they still make the deadline.' },
    { authorId: 'copywriter', text: 'Taylor that\'s the most you thing you\'ve ever said.' },
  ),
  solo('media', 'my for you page has decided i\'m a 54 year old fly fisherman. i\'m leaning in'),
  chain(
    { authorId: 'technologist', text: 'The smart lights in the bathroom think I\'ve been in there for 4 hours' },
    { authorId: 'pm', text: 'Have you' },
    { authorId: 'technologist', text: 'once' },
  ),
  solo('strategist', 'Theory: every office has exactly one person who owns a label maker. Ours is Taylor.', r('🏷️', 2)),
  chain(
    { authorId: 'pm', text: 'I do own a label maker.' },
    { authorId: 'pm', text: 'It is labeled.' },
  ),
  solo('art-director', 'Someone put a motivational poster in the kitchen. The kerning is a crime. Taking it down.'),
  chain(
    { authorId: 'suit', text: 'Anyone else\'s parents still not understand what we do' },
    { authorId: 'copywriter', text: 'My mom tells people I "do the commercials."' },
    { authorId: 'strategist', text: 'Mine thinks I do surveys.' },
    { authorId: 'media', text: 'mine thinks i\'m on my phone. she\'s right' },
  ),
  solo('copywriter', 'Started a novel. It\'s about a copywriter who starts a novel. Very early days.'),
];

// ─── Pool Registry ───────────────────────────────────────────────────────────

const POOLS: Record<string, AmbientChain[]> = {
  general: GENERAL_POOL,
  creative: CREATIVE_POOL,
  food: [...FOOD_POOL, ...FOOD_EXTRA],
  memes: [...MEMES_POOL, ...MEMES_EXTRA],
  haiku: [...HAIKU_POOL, ...HAIKU_EXTRA],
  random: [...RANDOM_POOL, ...RANDOM_EXTRA],
};

export function getAmbientPool(channel: ChannelId): AmbientChain[] {
  return POOLS[channel] ?? [];
}

/** Stable id for a chain (based on its first line), used for seen-tracking. */
export function chainId(channel: string, c: AmbientChain): string {
  const first = c.messages[0];
  const key = `${first.authorId}|${first.text}|${first.memeData?.items.join('/') ?? ''}`;
  let h = 5381;
  for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) | 0;
  return `${channel}:${(h >>> 0).toString(36)}`;
}

export function chainHasPat(c: AmbientChain): boolean {
  return c.messages.some(m => m.authorId === 'hr');
}
