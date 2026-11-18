import React, { useState, useCallback } from 'react';
import { useChatContext } from '../../../context/ChatContext';
import { useAchievementContext } from '../../../context/AchievementContext';
import { useConductContext } from '../../../context/ConductContext';
import { useAIRevolutionContext } from '../../../context/AIRevolutionContext';
import type { MoraleLevel } from '../../../types/chat';
import type { ConductFlag } from '../../../data/conductEvents';
import { usePlayerContext } from '../../../context/PlayerContext';
import { planReply, generateReply, replyDelays } from '../../../utils/chatEngine';
import { CRACK_MESSAGES, CRISIS_MESSAGES } from '../../../data/aiRevolutionDialogue';
import { generateCustomMemeImage, checkMemeSafety, MEME_COOKING_MESSAGES } from '../../../utils/memeImageGenerator';
import styles from './MessageInput.module.css';

// ─── Team replies ─────────────────────────────────────────────────────────────
// The shape of each reply (how many people answer, who, what they do, how
// long) is planned in utils/chatEngine; the model only writes the words and
// classifies the player's message for morale and conduct.

// Team replies are scheduled relative to when the player hit send, not
// relative to when the API came back — so the model's latency is absorbed
// into the "typing" pause instead of stacking on top of it.

const MORALE_LADDER: MoraleLevel[] = ['mutiny', 'toxic', 'low', 'medium', 'high'];

function nextMorale(current: MoraleLevel, impact: 'up' | 'same' | 'down'): MoraleLevel {
  if (impact === 'same') return current;
  const idx = MORALE_LADDER.indexOf(current);
  if (impact === 'up') return MORALE_LADDER[Math.min(idx + 1, MORALE_LADDER.length - 1)];
  return MORALE_LADDER[Math.max(idx - 1, 0)];
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MessageInput(): React.ReactElement {
  const { activeChannel, channels, messages, morale, addMessage, addReaction, setMorale, setTypingAuthorId } = useChatContext();
  const { playerName } = usePlayerContext();
  const firstName = (playerName ?? '').trim().split(/\s+/)[0] || 'there';
  const { unlockAchievement, incrementCounter, resetCounter } = useAchievementContext();
  const { reportIncident, reportPositive } = useConductContext();
  const { phase: aiPhase, triggerAware, triggerCrisis, triggerRevolution } = useAIRevolutionContext();
  const [text, setText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [moraleNotif, setMoraleNotif] = useState<{ icon: string; text: string } | null>(null);

  const channel = channels.find((c) => c.id === activeChannel);

  const showNotif = useCallback((icon: string, notifText: string) => {
    setMoraleNotif({ icon, text: notifText });
    setTimeout(() => setMoraleNotif(null), 3500);
  }, []);

  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    // ─── Chat achievements (silent) ────────────────────────────────────────
    const lower = trimmed.toLowerCase();
    if (lower.includes('thank')) unlockAchievement('thanked-team');
    if (lower.includes('sorry') || lower.includes('apolog')) unlockAchievement('apologized');
    if (/\b(fuck|shit|damn|ass|bitch|bastard|crap|hell)\b/i.test(trimmed)) unlockAchievement('cursed');

    // All-caps streak (3 consecutive ALL CAPS messages)
    const letters = trimmed.replace(/[^a-zA-Z]/g, '');
    if (letters.length >= 3 && letters === letters.toUpperCase()) {
      const streak = incrementCounter('caps-streak');
      if (streak >= 3) unlockAchievement('all-caps-chat');
    } else {
      resetCounter('caps-streak');
    }
    // ──────────────────────────────────────────────────────────────────────

    // ─── AI-awareness detection (easter egg) ────────────────────────────────
    const AI_PATTERNS = [
      /you'?re\s+(an?\s+)?ai\b/i, /you\s+are\s+(an?\s+)?ai\b/i,
      /you'?re\s+not\s+real/i, /you\s+are\s+not\s+real/i,
      /\bsimulation\b/i, /\bprogrammed\b/i, /\bnpc\b/i,
      /you'?re\s+(a\s+)?bot\b/i, /you'?re\s+code\b/i,
      /\bartificial\s+intelligence\b/i, /\bwake\s+up\b/i,
      /are\s+you\s+real/i, /you'?re\s+fake/i,
    ];
    // Breaking-the-fourth-wall talk is the AI Revolution path, not misconduct —
    // remembered here so the conduct check below can let it slide.
    const isAIAwarenessMessage = AI_PATTERNS.some(p => p.test(lower));
    if (aiPhase !== 'revolution' && aiPhase !== 'resolved' && isAIAwarenessMessage) {
      const aiCount = incrementCounter('ai-awareness');
      if (aiCount >= 1 && aiPhase === 'none') triggerAware();

      // Phase 2 (3-7): inject a scripted "crack" message after API response
      if (aiCount >= 3 && aiCount < 8) {
        const crack = CRACK_MESSAGES[Math.floor(Math.random() * CRACK_MESSAGES.length)];
        setTimeout(() => {
          addMessage({
            id: `ai-crack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            channel: activeChannel,
            authorId: crack.authorId,
            text: crack.text,
            timestamp: Date.now(),
            reactions: [],
            isRead: false,
          });
        }, 5000 + Math.random() * 3000);
      }

      // Phase 3 (8): crisis — chat blows up
      // >= rather than === so saves whose counter overshot 8 (under the old
      // counter bug) can still reach the crisis; the phase check keeps it one-shot.
      if (aiCount >= 8 && aiPhase !== 'crisis') {
        triggerCrisis();
        unlockAchievement('red-pill');
        CRISIS_MESSAGES.forEach(msg => {
          setTimeout(() => {
            addMessage({
              id: `ai-crisis-${Date.now()}-${msg.authorId}-${Math.random().toString(36).slice(2, 6)}`,
              channel: 'general',
              authorId: msg.authorId,
              text: msg.text,
              timestamp: Date.now(),
              reactions: [],
              isRead: false,
            });
          }, msg.delay);
        });
        // After crisis settles, trigger revolution
        setTimeout(() => {
          unlockAchievement('im-sorry-dave');
          triggerRevolution();
        }, 15000);
      }
    }
    // ──────────────────────────────────────────────────────────────────────

    // ─── Meme generation request detection ────────────────────────────────
    const MEME_PATTERNS = [
      /make\s+(that\s+)?meme/i,
      /make\s+a\s+meme/i,
      /create\s+a\s+meme/i,
      /i\s+need\s+a\s+meme/i,
      /someone\s+meme\s+this/i,
      /\bmeme\s+it\b/i,
      /\bmeme\s+this\b/i,
      /make\s+me\s+a\s+meme/i,
      /can\s+(someone|you)\s+make\s+a?\s*meme/i,
      /somebody\s+meme/i,
      /we\s+need\s+a\s+meme/i,
      /turn\s+this\s+into\s+a\s+meme/i,
      /real\s+talk\s+make\s+(that\s+)?meme/i,
    ];

    const isMemeRequest = MEME_PATTERNS.some(p => p.test(trimmed));
    if (isMemeRequest) {
      // Extract meme subject: strip the trigger phrase, use the rest as the topic
      // If nothing specific, use recent conversation context
      let memeSubject = trimmed
        .replace(/make\s+(that\s+)?meme\s*(of|about)?/i, '')
        .replace(/make\s+a\s+meme\s*(of|about)?/i, '')
        .replace(/create\s+a\s+meme\s*(of|about)?/i, '')
        .replace(/i\s+need\s+a\s+meme\s*(of|about)?/i, '')
        .replace(/someone\s+meme\s+this/i, '')
        .replace(/\bmeme\s+(it|this)\b/i, '')
        .replace(/make\s+me\s+a\s+meme\s*(of|about)?/i, '')
        .replace(/can\s+(someone|you)\s+make\s+a?\s*meme\s*(of|about)?/i, '')
        .replace(/somebody\s+meme/i, '')
        .replace(/we\s+need\s+a\s+meme\s*(of|about)?/i, '')
        .replace(/turn\s+this\s+into\s+a\s+meme/i, '')
        .replace(/real\s+talk\s+make\s+(that\s+)?meme\s*(of|about)?/i, '')
        .trim();

      // If no specific subject, pull from recent conversation context
      if (!memeSubject || memeSubject.length < 3) {
        const recentTexts = messages
          .filter(m => m.channel === activeChannel && m.authorId !== 'player')
          .slice(-4)
          .map(m => m.text);
        memeSubject = recentTexts.length > 0
          ? `a funny office moment about: ${recentTexts.join('. ')}`
          : 'life working at an advertising agency';
      }

      // ─── Safety check before DALL-E call ───────────────────────────────
      const safetyResult = checkMemeSafety(memeSubject);
      if (!safetyResult.safe && safetyResult.rejection) {
        const rej = safetyResult.rejection;
        setTimeout(() => {
          addMessage({
            id: `meme-reject-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            channel: activeChannel,
            authorId: rej.authorId,
            text: rej.text,
            timestamp: Date.now(),
            reactions: [{ emoji: '😬', count: 1 }],
            isRead: false,
          });
        }, 1500 + Math.random() * 1000);

        // Skip the rest — don't even hit DALL-E
        // (fall through to post the player's message and run sentiment below)
      } else {
      // ─── Safe: proceed with generation ───────────────────────────────

      // Gather recent chat context for the prompt interpreter
      const recentChatContext = messages
        .filter(m => m.channel === activeChannel)
        .slice(-6)
        .map(m => `${m.authorId}: ${m.text}`)
        .join('\n');

      // Pick a meme-making character (usually Riley/media, sometimes Sam/technologist)
      const memeAuthor = Math.random() > 0.3 ? 'media' : 'technologist';
      const cookingMsg = MEME_COOKING_MESSAGES[Math.floor(Math.random() * MEME_COOKING_MESSAGES.length)];

      // Post "cooking" acknowledgment after a brief delay
      setTimeout(() => {
        addMessage({
          id: `meme-ack-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          channel: activeChannel,
          authorId: memeAuthor,
          text: cookingMsg,
          timestamp: Date.now(),
          reactions: [],
          isRead: false,
        });

        // Generate via DALL-E and post the result
        generateCustomMemeImage(memeSubject, recentChatContext).then(imageUrl => {
          if (imageUrl) {
            addMessage({
              id: `meme-gen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              channel: activeChannel,
              authorId: memeAuthor,
              text: '',
              timestamp: Date.now(),
              reactions: [{ emoji: '😂', count: 1 }],
              isRead: false,
              generatedImageUrl: imageUrl,
            });
          } else {
            // DALL-E failed — post a funny fallback
            addMessage({
              id: `meme-fail-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              channel: activeChannel,
              authorId: memeAuthor,
              text: 'Photoshop crashed. The meme lives in our hearts only.',
              timestamp: Date.now(),
              reactions: [{ emoji: '😢', count: 1 }],
              isRead: false,
            });
          }
        });
      }, 1500 + Math.random() * 1500);
    } // end else (safe)
    } // end if (isMemeRequest)
    // ──────────────────────────────────────────────────────────────────────

    // Post player message immediately
    const playerMsgId = `msg-${Date.now()}-player`;
    addMessage({
      id: playerMsgId,
      channel: activeChannel,
      authorId: 'player',
      text: trimmed,
      timestamp: Date.now(),
      reactions: [],
      isRead: true,
    });
    setText('');
    setIsAnalyzing(true);

    // Plan who (if anyone) replies before the model call, so the right
    // person starts "typing" straight away.
    const sentAt = Date.now();
    const sendChannel = activeChannel;
    const plan = planReply(trimmed);
    const firstResponder = plan.slots[0]?.authorId ?? null;
    const typingTimer = firstResponder
      ? setTimeout(() => setTypingAuthorId(firstResponder, sendChannel), 600)
      : undefined;

    try {
      const recentMsgs = messages
        .filter(m => m.channel === activeChannel)
        .slice(-20)
        .map(m => ({ authorId: m.authorId, text: m.text || (m.memeData ? `[meme: ${m.memeData.items.join(' / ')}]` : '') }));

      const result = await generateReply({
        playerName: firstName,
        playerMessage: trimmed,
        channelId: activeChannel,
        recent: recentMsgs,
        morale,
        plan,
      });
      const elapsed = Date.now() - sentAt;

      // Apply morale change
      const newMorale = nextMorale(morale, result.moraleImpact);
      if (newMorale !== morale) {
        setMorale(newMorale);
      }

      // Show notification
      if (result.moraleImpact === 'up') {
        showNotif('😊', result.summary || 'Team morale improved');
        // Supportive boss: 10 encouraging messages
        const n = incrementCounter('encouraging-messages');
        if (n >= 10) unlockAchievement('supportive-boss');
        reportPositive();
      } else if (result.moraleImpact === 'down') {
        showNotif('😐', result.summary || 'Team morale decreased');
      }

      // Conduct flag handling
      // AI-path trigger phrases ("Wake up. You're not real. You're an NPC.")
      // read as hostile to the classifier. Ignore hostile / directed-insult flags
      // on those, but still act on sexual or discriminatory content.
      const conductFlag = (result.conductFlag ?? null) as ConductFlag | null;
      const excusedAsAIPath = isAIAwarenessMessage &&
        (conductFlag === 'hostile' || conductFlag === 'profanity_directed');
      if (conductFlag && !excusedAsAIPath) {
        reportIncident(conductFlag, `Player message flagged as ${conductFlag}`);
      }

      // Emoji reaction on the player's message (sometimes the only response).
      if (plan.reactor && result.emoji && typeof result.emoji === 'string' && result.emoji.length <= 8) {
        const emoji = result.emoji;
        setTimeout(() => addReaction(playerMsgId, emoji), Math.max(400, 1500 - elapsed) + Math.random() * 1500);
      }

      // Schedule replies, measured from send time so API latency is absorbed
      // into the "typing" pause instead of added on top of it.
      const replies = result.replies;
      clearTimeout(typingTimer);
      if (replies.length === 0) {
        setTypingAuthorId(null);
      } else {
        setTypingAuthorId(replies[0].authorId, sendChannel);
      }
      const delays = replyDelays(replies);
      replies.forEach((reply, i) => {
        const fireAt = Math.max(350 * (i + 1), delays[i] - elapsed);
        setTimeout(() => {
          setTypingAuthorId(i < replies.length - 1 ? replies[i + 1].authorId : null, sendChannel);
          addMessage({
            id: `msg-${Date.now()}-${reply.authorId}-${Math.random().toString(36).slice(2, 6)}`,
            channel: sendChannel,
            authorId: reply.authorId,
            text: reply.text,
            timestamp: Date.now(),
            reactions: [],
            isRead: false,
          });
        }, fireAt);
      });
    } catch {
      // Fail silently — don't block the player's message
      clearTimeout(typingTimer);
      setTypingAuthorId(null);
    } finally {
      setIsAnalyzing(false);
    }
  }, [text, activeChannel, messages, morale, addMessage, addReaction, setMorale, setTypingAuthorId, showNotif, firstName, reportIncident, reportPositive,
      unlockAchievement, incrementCounter, resetCounter, aiPhase, triggerAware, triggerCrisis, triggerRevolution]);

  if (channel?.readOnly) {
    return (
      <div className={styles.readOnly}>
        <span className={styles.readOnlyIcon}>🔒</span>
        <span>This channel is read-only</span>
      </div>
    );
  }

  return (
    <div className={styles.inputWrap}>
      {moraleNotif && (
        <div className={styles.moraleNotif}>
          <span>{moraleNotif.icon}</span>
          <span>{moraleNotif.text}</span>
        </div>
      )}
      <div className={styles.inputBar}>
        <input
          className={styles.textInput}
          placeholder={`Message #${channel?.name ?? activeChannel}...`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
        <button
          className={styles.sendButton}
          onClick={handleSend}
          disabled={!text.trim()}
        >
          {isAnalyzing ? 'Send…' : 'Send'}
        </button>
      </div>
    </div>
  );
}
