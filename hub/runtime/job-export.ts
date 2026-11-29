/* Dateinamen für den Export von Anschreiben und Lebenslauf. Layout und Dateiformate stehen in job-layout.ts. */
export const exportName = (company: string, title: string, part: 'anschreiben' | 'lebenslauf') =>
  (part + '-' + company + '-' + title).normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9]+/gu, '-').replace(/^-|-$/gu, '').slice(0, 70)
