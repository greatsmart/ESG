import { createHmac } from 'node:crypto';

// Keeps chats for training Navon in the owner's private store, together with the
// owner's other sites. Nothing is sent unless NAVON_LOG_TEXT is "true".
const APP = 'esg';
const settings = () => ({ url: process.env.NAVON_COLLECT_URL ?? '', key: process.env.NAVON_COLLECT_KEY ?? '' });

export const trainingOn = () => process.env.NAVON_LOG_TEXT === 'true' && Boolean(settings().url && settings().key);

/** Stands in for the person, so the store never holds an account id. */
export const personCode = (id: string) => createHmac('sha256', settings().key).update(`${APP}:${id}`).digest('hex').slice(0, 32);

async function send(path: string, body: object) {
  const { url, key } = settings();
  try {
    const response = await fetch(new URL(path, url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ app: APP, ...body }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error('Navon training store answered', response.status);
    return response.ok;
  } catch (error) {
    console.error('Navon training store failed', (error as Error).name);
    return false;
  }
}

export async function saveExchange(id: string, question: string, answer: string, model: string) {
  if (trainingOn()) await send('/navon/training', { person: personCode(id), question, answer, model });
}

/** The code whose chats must go when an account closes, also when saving has since been turned off. */
export const forgetCode = (id: string) => (settings().url && settings().key ? personCode(id) : null);

/** Removes everything a person said to Navon. Says whether the store confirmed it. */
export const forget = (person: string) => send('/navon/training/forget', { person });
