import { type UserMemory } from '../types/models';
import { generateEntityId } from './firestoreSync';

const PATTERNS: Array<{ regex: RegExp; category: string }> = [
  { regex: /(?:my name is|i am|call me)\s+([A-Z][a-zA-Z\s]{1,20})/i, category: 'personal' },
  { regex: /(?:i live in|i am from|i reside in)\s+([a-zA-Z\s,]{2,30})/i, category: 'personal' },
  {
    regex: /(?:i work as|i am a|my job is|my profession is)\s+([a-zA-Z\s]{2,30})/i,
    category: 'personal'
  },
  {
    regex: /(?:i love|i prefer|my favorite|i really like)\s+([a-zA-Z0-9\s]{2,40})/i,
    category: 'preference'
  },
  {
    regex: /(?:i am learning|i am studying|i am building|i am working on)\s+([a-zA-Z0-9\s]{2,40})/i,
    category: 'project'
  },
  { regex: /(?:remember that|note that|keep in mind that)\s+(.{5,80})/i, category: 'general' }
];

export function extractMemoriesFromMessage(
  userId: string,
  userMessage: string,
  existingMemories: UserMemory[],
  sourceMessageId?: string
): UserMemory[] {
  const text = userMessage.trim();
  const extracted: UserMemory[] = [];
  const lowerText = text.toLowerCase();
  const existingFacts = new Set(existingMemories.map((m) => m.fact.trim().toLowerCase()));

  for (const { regex, category } of PATTERNS) {
    const match = regex.exec(text);
    if (!match) continue;
    const captured = (match[1] || '').trim();
    if (!captured || captured.length <= 2) continue;

    let fullFact = captured;
    if (category === 'personal') {
      if (lowerText.includes('name')) {
        fullFact = `User's name is ${captured}`;
      } else if (lowerText.includes('live') || lowerText.includes('from')) {
        fullFact = `User is located in ${captured}`;
      } else {
        fullFact = `User works as ${captured}`;
      }
    } else if (category === 'preference') {
      fullFact = `User prefers/likes: ${captured}`;
    } else if (category === 'project') {
      fullFact = `User is currently working on/learning: ${captured}`;
    }

    if (existingFacts.has(fullFact.toLowerCase())) continue;
    existingFacts.add(fullFact.toLowerCase());

    const now = Date.now();
    extracted.push({
      memoryId: generateEntityId('mem'),
      userId,
      fact: fullFact,
      category,
      sourceMessageId: sourceMessageId ?? null,
      createdAt: now,
      updatedAt: now
    });
  }

  return extracted;
}
