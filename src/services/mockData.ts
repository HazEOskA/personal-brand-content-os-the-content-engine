import { BrandVault, ContentItem, RawNoteSample } from '../types/content';

export const DEFAULT_BRAND_VAULT: BrandVault = {
  creatorName: 'Tomasz Kowalski',
  creatorHandle: '@tomasz_tech',
  creatorRole: 'Senior Software Architect & Solopreneur',
  creatorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
  targetAudience: 'Programiści, Tech Leadzi, Założyciele Startupów, Architekci Oprogramowania',
  toneOfVoice: 'Ekspercki, Przejrzysty, Bez Lania Wody, Praktyczny, Z lekką dozą ironii',
  bannedWords: ['supercharge', 'empower', 'game-changer', 'rewolucyjny', 'synergia', 'dźwignia', 'przełomowy'],
  keyTopics: ['Architektura Oprogramowania', 'Optymalizacja Bazy Danych', 'Produktywność Dewelopera', 'Budowanie Produktu', 'AI w Inżynierii'],
  topExamples: [
    {
      id: 'ex-1',
      platform: 'linkedin',
      title: 'Lekcja o indeksach w PostgreSQL (CTR 4.8%)',
      content: 'Usunąłem 12 zbędnych indeksów i baza zaczęła działać 3x szybciej. Oto dlaczego więcej nie znaczy lepiej...',
      performanceNote: 'Świetny wynik CTR! Krótki, kontrowersyjny hook + wypunktowane konkretne wnioski.'
    },
    {
      id: 'ex-2',
      platform: 'x',
      title: 'Wątek 5 błędów w Node.js (120 retweetów)',
      content: '1/7 Większość deweloperów źle używa Promise.all(). Oto 5 sytuacji, w których zabija to wydajność Twojego backendu: 🧵',
      performanceNote: 'Numbered thread hook z emoji 🧵 generuje najwyższe zaangażowanie.'
    },
    {
      id: 'ex-3',
      platform: 'carousel',
      title: 'Karuzela: System Design Cheat Sheet (1.2k zapisów)',
      content: '7 slajdów pokazujących architekturę microservices vs monolith z czytelną grafiką i krótkimi podpisami.',
      performanceNote: 'Karuzela 7-slajdowa w stylu Dark Cyber osiągnęła 3x więcej zapisań.'
    }
  ],
  customSystemPrompt: `Jesteś dyrektorem kreatywnym i ekspertem od marketingu osobistego dla liderów i programistów.
Twój cel to przekształcać chaotyczne notatki techniczne i przemyślenia w niezwykle chwytliwe, wartościowe i bezlitośnie skondensowane treści na LinkedIn, X, Instagram i TikTok.
Unikaj banałów i lania wody. Używaj konkretnych liczb, czystej logiki i praktycznych przykładów.`
};

export const SAMPLE_RAW_NOTES: RawNoteSample[] = [
  {
    id: 'sample-1',
    title: 'Błąd z brakiem indeksu SQL - stracone 3h',
    category: 'Bazy Danych & Wydajność',
    content: `Dzisiaj spędziłem ponad 3 godziny na szukaniu przyczyny, dlaczego nasza produkcyjna baza danych muliła przy zapytaniach o użytkowników z aktywnym abonamentem. Okazało się, że podczas ostatniej migracji ktoś przeoczył złożony indeks na (user_id, status, created_at). Po dodaniu tego jednego indeksu czas zapytania spadł z 2400ms do zaledwie 8ms!
Lekcja dla zespołu: zawsze sprawdzajmy EXPLAIN ANALYZE w kodzie przed wdrożeniem na produkcję i nie ufajmy domyślnym indeksom ORM.`
  },
  {
    id: 'sample-2',
    title: 'Podwyżka ceny SaaS z $29 do $99',
    category: 'Biznes & Pricing',
    content: `Baliśmy się podnieść cenę naszego mikro-SaaSu z $29 na $99 miesięcznie. Myśleliśmy, że wszyscy klienci odejdą. Stało się coś przeciwnego! Liczba rezygnacji spadła o połowę, a zaczęli przychodzić klienci firmowi, którzy nie marudzą o drobiazgi i doceniają wsparcie. Tani klienci wymagali 80% naszego czasu na wsparciu, generując 20% przychodu.`
  },
  {
    id: 'sample-3',
    title: 'Juniorzy i strach przed git rebase',
    category: 'Produktywność & Zespół',
    content: `Zauważyłem, że młodsi programiści boją się używać 'git rebase' i wolą tworzyć spaghetti z 'git merge' z dziesiątkami niepotrzebnych commitów. Pokazałem im prostą zasadę 3 kroków i wizualne narzędzie do konfliktów. Nagłe usprawnienie historii w repozytorium sprawiło, że code review zajmuje teraz 2x mniej czasu.`
  }
];

export const INITIAL_CONTENT_ITEMS: ContentItem[] = [
  {
    id: 'content-1',
    rawNoteId: 'sample-1',
    rawNoteText: SAMPLE_RAW_NOTES[0].content,
    title: 'Jak 1 indeks SQL uratował naszą bazę (2400ms -> 8ms)',
    status: 'scheduled',
    scheduledAt: '2026-07-27T08:30:00.000Z',
    pillar: 'Tech Tip',
    extractedInsight: {
      coreInsight: 'Brak indeksu złożonego może spowolnić zapytania SQL 300-krotnie. EXPLAIN ANALYZE to obowiązek przed każdym deploymentem.',
      problemStory: '3 godziny frustracji szukania przyczyny zamulania bazy produkcyjnej.',
      valueLesson: 'Złożone zapytania filtrowane po statusie i dacie wymagają dedykowanych indeksów złożonych.',
      targetEmotion: 'curiosity',
      keyTakeaways: [
        'Zawsze używaj EXPLAIN ANALYZE przed wdrożeniem',
        'Nie ufaj, że ORM sam wygeneruje optymalne indeksy',
        'Dodanie właściwego indeksu zmniejszyło czas zapytania z 2400ms do 8ms'
      ]
    },
    linkedIn: {
      hooks: [
        'Straciłem dzisiaj 3 godziny przez 1 przeoczony linię kodu w bazie SQL.',
        'Zapytanie SQL trwało 2400ms. Po 1 zmianie trwa 8ms. Oto co przeoczyliśmy:',
        'Dlaczego Twój ORM powoli zabija wydajność bazy danych na produkcji?'
      ],
      selectedHookIndex: 1,
      body: `Zapytanie SQL trwało 2400ms. Po 1 zmianie trwa 8ms. Oto co przeoczyliśmy:

Oto historia z dzisiejszego poranka na produkcji:
Wszyscy zgłaszali opóźnienia w panelu klienta. Zapytanie filtrowało użytkowników po statusie abonamentu i dacie utworzenia.

Co zrobiliśmy?
1️⃣ Przeanalizowaliśmy zapytanie za pomocą EXPLAIN ANALYZE.
2️⃣ Baza robiła pełny skan tabeli (Seq Scan) zamiast skanu po indeksie.
3️⃣ Brakowało indeksu złożonego: (user_id, status, created_at).

Efekt po dodaniu 1 indeksu:
⚡ Czas zapytania zjechał z 2400ms do 8ms!

Lekcja dla inżynierów:
Zawsze testujcie zapytania SQL na danych produkcyjnych przed releasem.

Używasz EXPLAIN ANALYZE w codziennym workflow?`,
      hashtags: ['#postgresql', '#sql', '#backend', '#webdev', '#softwareengineering'],
      unicodeBold: true
    },
    xThread: {
      tweets: [
        '1/5 Zapytanie SQL trwało 2400ms. Po dodaniu 1 złożonego indeksu trwa 8ms. 🧵\n\nOto krótka lekcja, jak uniknąć najczęstszego błędu w wydajności bazy danych:',
        '2/5 Nasz ORM generował poprawne zapytanie, ale podczas filtracji po statusie i dacie baza wykonywała pełny skan (Sequential Scan) milionów wierszy.',
        '3/5 Rozwiązanie: Dodaliśmy indeks złożony w PostgreSQL:\nCREATE INDEX idx_users_status_created ON users(user_id, status, created_at);',
        '4/5 Wynik? Zamiast przeszukiwać całą dyskową tabelę, baza natychmiast trafia w b-drzewo indeksu. Zysk z wydajności: 300x!',
        '5/5 Złota zasada dla backendu: Zawsze uruchamiaj EXPLAIN ANALYZE przed pushowaniem nowej migracji. Zapisz ten wątek na później! 🔖'
      ]
    },
    igCarousel: {
      style: 'cyber',
      slides: [
        {
          slideNumber: 1,
          headline: 'Od 2400ms do 8ms w SQL',
          body: 'Jak 1 prosty indeks uratował wydajność bazy danych na produkcji.',
          visualIdea: 'Grafika terminala z podświetlonym zielonym czasem 8ms'
        },
        {
          slideNumber: 2,
          headline: 'Problem: Zamulający Panel',
          body: 'Użytkownicy czekali po 3 sekundy na załadowanie danych. Baza robiła tzw. Sequential Scan.',
          visualIdea: 'Ikonka bazy danych z czerwonym ostrzeżeniem'
        },
        {
          slideNumber: 3,
          headline: 'Dlaczego ORM zawiódł?',
          body: 'ORM automatycznie tworzy pojedyncze indeksy, ale przy filtrowaniu po kilku kolumnach to za mało!',
          visualIdea: 'Schemat zapytania SQL vs indeks'
        },
        {
          slideNumber: 4,
          headline: 'Rozwiązanie: Indeks Złożony',
          body: 'Połączyliśmy kolumny (user_id, status, created_at) w jedno drzewo indeksowe.',
          visualIdea: 'Kod SQL w czarnym ramce z podświetleniem składni'
        },
        {
          slideNumber: 5,
          headline: 'Narzędzie: EXPLAIN ANALYZE',
          body: 'Zamiast zgadywać – zawsze włączaj plan zapytania przed wdrożeniem na produkcję.',
          visualIdea: 'Zapisz ten slajd i przetestuj w swoim projekcie'
        }
      ]
    },
    tiktokScript: {
      hookOptions: [
        'Ten 1 błąd w bazie danych kosztował nas 3 godziny pracy.',
        'Oto jak przyspieszyliśmy kod 300 razy w 2 minuty.',
        'Nigdy nie ułatwiaj sobie pracy w ORM bez sprawdzenia tego parametru.'
      ],
      selectedHookIndex: 1,
      rows: [
        {
          id: 'r1',
          voice: 'Spędziłem dzisiaj 3 godziny szukając wolnego zapytania w bazie danych. Okazało się, że brakowało jednej linijki kodu.',
          visual: 'Zbliżenie na sfrustrowaną twarz dewelopera przy laptopie',
          textOnScreen: '3 GODZINY STRACONE... 🤦‍♂️'
        },
        {
          id: 'r2',
          voice: 'Zapytanie trwało aż 2,4 sekundy. Po dodaniu indeksu złożonego czas zjechał do 8 milisekund!',
          visual: 'Ekran monitora pokazujący spadek czasu z 2400ms do 8ms',
          textOnScreen: '2400ms ➡️ 8ms ⚡'
        },
        {
          id: 'r3',
          voice: 'Pamiętaj: jeśli filtrujesz dane po kilku kolumnach na raz, zwykły indeks nie wystarczy. Zaplisz ten film na później!',
          visual: 'Twórca wskazuje palcem na przycisk Zapisz',
          textOnScreen: 'ZAPISZ DLA ZESPOŁU 📌'
        }
      ]
    },
    visualPrompt: {
      prompt: 'Minimalist futuristic cyber matrix database node architecture, dark glowing neon green query path, clean 8k render, tech aesthetic',
      imageUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80'
    },
    stats: {
      impressions: 14200,
      likes: 482,
      comments: 64,
      shares: 112,
      clicks: 340
    },
    createdAt: '2026-07-24T10:00:00.000Z',
    updatedAt: '2026-07-24T12:00:00.000Z'
  }
];
