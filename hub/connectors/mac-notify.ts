import { execFile } from 'node:child_process'

/**
 * Zeigt eine macOS-Mitteilung. Text und Titel gehen als Argumente an AppleScript, nie als Teil des Skripts,
 * damit kein Inhalt aus Kalender oder Aufgaben als Befehl ausgeführt werden kann.
 */
export function notifyMac(title: string, subtitle: string, message: string): Promise<boolean> {
  const clean = (value: string, limit: number) => value.replace(/[\u0000-\u001f\u007f]/gu, ' ').slice(0, limit)
  return new Promise(resolve => {
    execFile('/usr/bin/osascript', ['-e', 'on run argv', '-e', 'display notification (item 3 of argv) with title (item 1 of argv) subtitle (item 2 of argv)', '-e', 'end run',
      clean(title, 80), clean(subtitle, 120), clean(message, 400)], { timeout: 10_000 }, error => resolve(!error))
  })
}
