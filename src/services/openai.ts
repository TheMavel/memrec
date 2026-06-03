// src/services/openai.ts

export interface Preset {
  id: string;
  name: string;
  description: string;
  icon: string; // SVG icon name or drawing
  systemPrompt: string;
}

export const PRESETS: Preset[] = [
  {
    id: 'raw',
    name: 'Roh-Transkript',
    description: 'Das direkte, unveränderte Ergebnis der Spracherkennung.',
    icon: 'raw',
    systemPrompt: ''
  },
  {
    id: 'notes',
    name: 'Strukturierte Notiz',
    description: 'Bereinigt von Füllwörtern, gegliedert in Absätze mit Überschriften.',
    icon: 'notes',
    systemPrompt: `Du bist ein präziser Schreibassistent. Strukturiere das folgende Transkript.
- Entferne Füllwörter (wie "äh", "hm", "sozusagen", "weißt du") und doppelte Wiederholungen.
- Korrigiere Grammatik- und Rechtschreibfehler, ohne den Sinn oder den Tonfall zu verändern.
- Gliedere den Text in logische Absätze und füge passende Zwischenüberschriften (##) hinzu.
- Antworte in derselben Sprache, in der das Transkript verfasst ist (z. B. Deutsch, wenn das Transkript auf Deutsch ist).`
  },
  {
    id: 'protocol',
    name: 'Meeting-Protokoll',
    description: 'Offizielles Protokoll mit Agenda, Hauptthemen, Beschlüssen und To-Dos.',
    icon: 'protocol',
    systemPrompt: `Du bist ein professioneller Protokollant. Erstelle aus dem folgenden Transkript ein strukturiertes Besprechungsprotokoll.
- **Titel**: Ein passender, prägnanter Titel für das Meeting.
- **Zusammenfassung**: Ein kurzer Überblick über das besprochene Thema (3-4 Sätze).
- **Diskussionspunkte**: Die wesentlichen Themen und Argumente, übersichtlich gegliedert mit Stichpunkten.
- **Entscheidungen**: getroffene Beschlüsse oder Vereinbarungen.
- **Aktionspunkte (To-Dos)**: Eine klare Liste, wer was bis wann erledigt (im Format \`- [ ] Aufgabe (Zuständig, falls genannt)\`).
- Antworte in derselben Sprache, in der das Transkript verfasst ist. Verwende professionelles Business-Deutsch oder -Englisch.`
  },
  {
    id: 'todos',
    name: 'Aktionspunkte (To-Dos)',
    description: 'Eine übersichtliche Markdown-Checkliste aller Aufgaben und Verantwortlichkeiten.',
    icon: 'todos',
    systemPrompt: `Analysiere das Transkript und extrahiere ausschließlich alle Aufgaben, Aktionspunkte und To-Dos.
- Erstelle eine strukturierte Liste mit Markdown-Checkboxen (\`- [ ] [Aufgabe] - [Zuständiger, falls genannt] [Frist, falls genannt]\`).
- Gruppiere die Aufgaben nach Personen oder Themenbereichen, falls sinnvoll.
- Schreibe eine sehr kurze Einleitung (1 Satz) und gehe direkt in die Liste über.
- Antworte in derselben Sprache, in der das Transkript verfasst ist.`
  },
  {
    id: 'summary',
    name: 'Zusammenfassung',
    description: 'Kompakte Zusammenfassung der wichtigsten Kernaussagen als Bullet Points.',
    icon: 'summary',
    systemPrompt: `Erstelle eine prägnante Zusammenfassung des folgenden Transkripts.
- Schreibe zuerst eine kurze Zusammenfassung des Kerns (2-3 Sätze).
- Führe dann die wichtigsten Erkenntnisse und Argumente (Key Takeaways) als Bullet Points auf.
- Halte dich kurz und fokussiert auf die wesentlichen Aussagen.
- Antworte in derselben Sprache, in der das Transkript verfasst ist.`
  },
  {
    id: 'email',
    name: 'E-Mail-Entwurf',
    description: 'Ein fertiges Follow-up-Schreiben an alle Teilnehmer oder Vorgesetzten.',
    icon: 'email',
    systemPrompt: `Erstelle auf Basis des Transkripts einen professionellen E-Mail-Entwurf.
- Der Entwurf soll die wichtigsten Ergebnisse des Meetings oder der Notiz für die Beteiligten zusammenfassen.
- Verwende eine höfliche und professionelle Anrede und Grußformel (nutze Platzhalter wie [Name] oder [Team] bei Bedarf).
- Liste die nächsten Schritte übersichtlich auf.
- Antworte in derselben Sprache, in der das Transkript verfasst ist.`
  }
];

export function getApiKey(): string {
  // Check local storage first
  const overrideKey = localStorage.getItem('openai_api_key');
  if (overrideKey && overrideKey.trim() !== '') {
    return overrideKey.trim();
  }

  // Fallback to Vite defined process.env.OPENAI_API_KEY
  // @ts-ignore
  const envKey = process.env.OPENAI_API_KEY;
  if (envKey && envKey.trim() !== '') {
    return envKey.trim();
  }

  return '';
}

export function hasApiKey(): boolean {
  return getApiKey() !== '';
}

export async function transcribeAudio(audioBlob: Blob, language?: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Kein OpenAI API Key konfiguriert. Bitte füge einen Schlüssel in den Einstellungen hinzu.');
  }

  // Determine file extension/type
  // Whisper accepts: mp3, mp4, mpeg, mpga, m4a, wav, webm
  let fileType = audioBlob.type || 'audio/webm';
  let extension = 'webm';
  if (fileType.includes('mp3')) extension = 'mp3';
  else if (fileType.includes('wav')) extension = 'wav';
  else if (fileType.includes('m4a')) extension = 'm4a';
  else if (fileType.includes('ogg')) extension = 'ogg'; // OpenAI supports audio/ogg but extension is often mpga or webm in standard browser

  const file = new File([audioBlob], `recording.${extension}`, { type: fileType });

  const formData = new FormData();
  formData.append('file', file);
  formData.append('model', 'whisper-1');
  if (language) {
    formData.append('language', language);
  }

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`
    },
    body: formData
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Transkription fehlgeschlagen: ${response.statusText}`);
  }

  const result = await response.json();
  return result.text;
}

export async function formatTranscript(
  rawTranscript: string,
  systemPrompt: string,
  model: string = 'gpt-4o-mini'
): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Kein OpenAI API Key konfiguriert. Bitte füge einen Schlüssel in den Einstellungen hinzu.');
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: rawTranscript
        }
      ],
      temperature: 0.3
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Formatierung fehlgeschlagen: ${response.statusText}`);
  }

  const result = await response.json();
  return result.choices[0].message.content;
}
