// Gemeinsam für Hub und Oberflächen: Antworten, die LifePilot im Chat ohne Modell gibt.
export type LocalOpen = { page: string, label: string, tab?: string, /** Der Nutzer hat ausdrücklich darum gebeten: gleich öffnen. */ now?: boolean }
export type LocalView = {
  /** Bereich, aus dem die Angaben stammen; am iPhone nur sichtbar, wenn er dort freigegeben und nicht gesperrt ist. */ area?: 'calendar' | 'tasks' | 'reminders' | 'uni' | 'wardrobe' | 'orders' | 'travel' | 'inbox' | 'jobs' | 'profile' | 'money' | 'shop',
  /** Überschrift und Zeilen der Karte (vorbereitete Änderung oder Liste). */ title?: string, lines?: string[],
  /** Beschriftung des Knopfs; nur gesetzt, wenn etwas zu bestätigen ist. */ yes?: string,
  open?: LocalOpen, theme?: 'dark' | 'light',
  /** Sinnvolle nächste Sätze zum Antippen. */ more?: string[],
  /** Mail, für die auf Knopfdruck Antwortvorschläge entstehen. */ mail?: { id: string, subject: string, sender: string, suggestions: { label: string, text: string }[] },
  /** Stellensuche mit den gespeicherten Kriterien, startet erst per Klick. */ search?: 'jobs',
}

/** Kurze Überschrift für eine reine Auskunft in der gemeinsamen Karte; der Text selbst steht darunter. */
export const answerTitle = (local: LocalView | undefined, summary: string | null | undefined): string => local?.open?.page ?? (/°C/u.test(summary ?? '') ? 'Wetter' : 'Antwort')
