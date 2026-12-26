export const areas = ['calendar', 'tasks', 'reminders', 'news', 'shop', 'travel', 'projects', 'orders', 'inbox', 'jobs', 'money', 'pilot', 'profile', 'wardrobe'] as const
export type Area = typeof areas[number]
export const areaNames: Record<Area, string> = { calendar: 'Kalender', tasks: 'Aufgaben', reminders: 'Erinnerungen', news: 'News', shop: 'Einkauf, Vorrat & Rezepte',
  travel: 'Urlaubsplaner', projects: 'Projekte', orders: 'Bestellungen', inbox: 'Posteingang', jobs: 'Bewerbungen', money: 'Finanzen', pilot: 'Pilot-Chat und Aufträge', profile: 'Profil und Planung', wardrobe: 'Outfit-Assistent und Kleiderschrank' }
