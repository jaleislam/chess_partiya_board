# Partiya

Dostlarınla yazışma üsulu ilə oynadığın şahmat partiyalarının jurnalı.
React + Context/`useReducer` ilə qlobal state, SCSS ilə stil.

## Quraşdırma və işə salma

```bash
npm install
npm run dev
```

Terminalda çıxan linki (adətən `http://localhost:5173`) brauzerdə aç.

```bash
npm run build     # production üçün /dist qovluğuna yığır
npm run preview   # build olunmuş versiyanı lokal yoxlamaq üçün
```

**Nümunə hesab:** `demo@partiya.app` / `partiya1`

## Qovluq quruluşu (feature-based)

```
partiya-app/
├── index.html
├── package.json
├── vite.config.js
├── db.json                     → mock API (json-server) seed data
└── src/
    ├── main.jsx                 → React-i #root-a mount edir
    ├── partiya.scss             → bütün stil (dəyişənlər + nesting)
    ├── app/
    │   ├── PartiyaApp.jsx       → kök komponent: Router, ErrorBoundary, Provider qurur
    │   └── store/
    │       └── PartiyaStore.jsx → qlobal state (reducer, Context) — bütün feature-lər üçün ortaq
    ├── features/
    │   ├── auth/
    │   │   ├── AuthScreen.jsx    → Daxil ol / Qeydiyyat
    │   │   └── ProtectedRoute.jsx → login olmayanı /login-ə yönləndirir
    │   └── games/
    │       ├── Dashboard.jsx     → statistika + yeni partiya forması + siyahı
    │       ├── GameRow.jsx       → tək partiya sətri (scoresheet)
    │       ├── api/
    │       │   └── gamesApi.js   → mock API-yə fetch çağırışları (CRUD)
    │       └── hooks/
    │           └── useGameActions.js → optimistic UI məntiqi
    └── shared/
        └── components/
            ├── Board.jsx         → HeroBoard + MiniBoard (hər iki feature istifadə edir)
            ├── Field.jsx         → ikonlu input
            └── ErrorBoundary.jsx → hər iki feature-də istifadə olunur
```

**Məntiq:** hər feature (`auth`, `games`) öz komponentlərini, öz API/hook
qatını daşıyır və bir-birinə bilmədən işləyir. Yalnız iki şey **ortaq**dır və
ona görə `app/` və `shared/`-da yaşayır: qlobal state (`PartiyaStore`, çünki
hər iki feature ona baxır) və vizual/struktur baxımdan iki feature-də də
təkrarlanan komponentlər (`Board`, `Field`, `ErrorBoundary`).

## Sessiya və token (səhifə yenilənəndə qorunma)

Login uğurlu olan kimi sadə bir "token" yaradılır (`tok_istifadəçiId_vaxt_təsadüfi`)
və `{ userId, token, issuedAt }` şəklində brauzerin `localStorage`-ında
(`partiya_session` açarı ilə) saxlanılır:

- **Səhifə yenilənəndə** — tətbiq açılanda `localStorage`-dakı sessiyanı oxuyur
  (`readSession`) və etibarlıdırsa (7 gündən köhnə deyil, uyğun istifadəçi
  mövcuddur), istifadəçini avtomatik daxil edilmiş vəziyyətdə açır — yenidən
  login etmək lazım gəlmir.
- **Logout** — `localStorage`-dan sessiya silinir (`clearSession`), token
  etibarsızlaşır.
- **Müddəti bitmə** — 7 gündən köhnə token avtomatik etibarsız sayılır və silinir.

Bu məntiq `src/app/store/PartiyaStore.jsx`-də: `readSession`, `writeSession`,
`clearSession` funksiyaları və `PartiyaProvider` daxilindəki `useEffect`.

## Error Boundary

`src/shared/components/ErrorBoundary.jsx` — standart React error boundary
(`getDerivedStateFromError` + `componentDidCatch`), sadəcə class komponent
kimi yazıla bilir, React hələ funksional komponentlər üçün bu API-ni vermir.

**İki səviyyədə istifadə olunur:**

1. **Tətbiq səviyyəsində** (`PartiyaApp.jsx`) — bütün tətbiqi əhatə edir.
   Hər hansı komponentdə gözlənilməz xəta baş versə, bütün ekran ağappaq
   çökmür — əvəzinə "Yenidən cəhd et" düyməli fallback UI göstərilir.
2. **Sətir səviyyəsində** (`Dashboard.jsx` → hər `GameRow` öz
   `ErrorBoundary`-si ilə əhatə olunub) — əgər **bir** partiya sətrinin
   render-ində xəta olsa, yalnız o sətir fallback göstərir, **digər
   partiyalar və bütün dashboard normal işləməyə davam edir**. Bu, tək bir
   boundary-nin bütün tətbiqi tutması ilə müqayisədə daha yaxşı izolyasiyadır.

**Diqqət:** Error boundary yalnız **render zamanı** (uşaq komponentlərdə)
baş verən xətaları tutur — `onClick` kimi event handler-lərdəki və ya
`async` funksiyalardakı xətaları TUTMUR (bunlar üçün öz `try/catch`-imiz var,
məs. `useGameActions.js`-dəki API çağırışları).

## Mock API + optimistic UI (CRUD)

Partiyaların CRUD əməliyyatları artıq **json-server** ilə işə salınan lokal
mock API-yə qarşı işləyir (real backend deyil, sınaq/inkişaf üçün).

**İşə salma (iki ayrı terminalda paralel):**

```bash
npm run dev        # frontend, http://localhost:5173
npm run mock-api    # mock API, http://localhost:3001 (db.json faylı üzərində)
```

**Endpoint-lər** (`src/features/games/api/gamesApi.js`):

| Əməliyyat | Metod | Yol |
|---|---|---|
| Oxu (read) | GET | `/games?userId=...` |
| Yarat (create) | POST | `/games` |
| Yenilə (hərəkət əlavə et) | PATCH | `/games/:id` |
| Sil (delete) | DELETE | `/games/:id` |

**Optimistic UI** (`src/features/games/hooks/useGameActions.js`): hər əməliyyatda əvvəlcə
`dispatch` ilə **UI dərhal yenilənir** (istifadəçi gözləmir), sonra fon
rejimində server sorğusu göndərilir. Sorğu uğursuz olarsa (server bağlıdır,
şəbəkə xətası və s.), dəyişiklik **geri qaytarılır** (rollback) və ekranın
yuxarısında qırmızı xəta banneri göstərilir. Məsələn `deleteGame`:

```js
async function deleteGame(gameId) {
  const prevGames = state.gamesByUser[uid] || [];
  dispatch({ type: "DELETE_GAME", gameId });     // 1) UI dərhal yenilənir
  try {
    await gamesApi.remove(gameId);               // 2) server sorğusu
  } catch {
    dispatch({ type: "SET_GAMES", games: prevGames }); // 3) uğursuzsa geri qaytar
    dispatch({ type: "SET_ERROR", error: "Partiya silinmədi, yenidən cəhd et." });
  }
}
```

Mock API bağlı olsa belə (yalnız `npm run dev` işə salınıbsa), tətbiq
`db.json`-dakı seed data ilə oxşar lokal siyahı ilə davam edir — yalnız xəta
banneri görünür, UI sınmır.

## Naviqasiya (React Router)

Tətbiq `react-router-dom` ilə real URL-based routing istifadə edir:

| Yol | Səhifə | Qeyd |
|---|---|---|
| `/` | — | `currentUserId`-ə görə `/login`-ə və ya `/dashboard`-a yönləndirir |
| `/login` | `AuthScreen` (mode="login") | |
| `/signup` | `AuthScreen` (mode="signup") | |
| `/dashboard` | `Dashboard` | **Protected route** — `ProtectedRoute` içinə sarılıb |
| başqa hər şey | — | `/login`-ə yönləndirir |

`src/features/auth/ProtectedRoute.jsx` `useStore()`-dan `state.currentUserId`-i
yoxlayır: login olmayıbsa, `<Navigate to="/login" replace />` ilə geri
göndərir (hara getmək istədiyini `location.state.from` ilə yadda saxlayır ki,
uğurlu logindən sonra elə oraya qaytarsın). Login/qeydiyyat və çıxış zamanı
`useNavigate()` ilə URL dəyişdirilir — artıq `useState`-lə ekran keçidi yoxdur.

## State necə işləyir

Hər şey (istifadəçilər, hazırkı giriş, partiyalar) `src/app/store/PartiyaStore.jsx`
daxilindəki tək `useReducer`-də saxlanılır və `Context` vasitəsilə bütün
komponentlərə ötürülür. UI komponentləri `useStore()` hook-u ilə `state`-ə
baxır və `dispatch()` ilə dəyişiklik göndərir:

```js
const { state, dispatch } = useStore();
dispatch({ type: "CREATE_GAME", opponent: "Elvin", myColor: "w" });
```

**Diqqət:** state yalnız brauzer yaddaşındadır (React state) — səhifə
yenilənəndə sıfırlanır. Heç bir `localStorage`/backend istifadə olunmayıb,
çünki bu, demo/nümunə məqsədlidir.

### Auth axını

1. **Qeydiyyat** — Ad, Soyad, E-poçt, Şifrə, Şifrənin təkrarı. Uğurlu olsa,
   istifadəçi **avtomatik daxil olmur** — "Daxil ol" tabına yönləndirilir,
   yaşıl bildiriş göstərilir.
2. **Daxil ol** — e-poçt + şifrə. Səhv olsa, qırmızı xəta mesajı çıxır.

## SCSS quruluşu

`partiya.scss` başında bütün rənglər və fontlar `$dəyişən` kimi təyin
olunub — dizaynı dəyişmək üçün yalnız faylın yuxarısını redaktə et:

```scss
$bg: #1c1a17;
$accent: #a24444;
// ...
```

Seçicilər `&` ilə iç-içə yazılıb (məs. `.tab { &.active { ... } }`), sinif
adları isə JSX-dəki ilə eynidir — komponentlərə toxunmadan stil dəyişə bilərsən.

**Layout:** `display: flex` əsas metoddur (CSS Grid yalnız şahmat lövhəsinin
8×8 xanə quruluşu üçün saxlanılıb, çünki grid buna daha təbii uyğun gəlir).
Ölçülər mümkün olan yerdə **faizlə** verilib (`width: 100%`, `flex: 1 1 auto`,
`piece-badge` 70% və s.) ki, komponentlər konteynerin ölçüsünə görə özü
uyğunlaşsın, sabit piksel az yerdə qalsın.

## Şahmat fiqurları (imza elementi)

Fiqurlar unicode simvol yox, öz çəkdiyimiz kiçik SVG ikonlardır
(`Board.jsx` içində `PIECE_ICON`). Ağ fiqur açıq fon + tünd ikon, qara fiqur
tünd fon + açıq ikon — beləliklə fon rənginin nə olduğundan asılı olmayaraq
həmişə aydın oxunur.

## Asılılıqlar

- `react`, `react-dom`
- `lucide-react` — interfeys ikonları (Crown, Mail, Lock və s.)
- `sass` (dev) — `.scss` faylını compile etmək üçün, Vite avtomatik istifadə edir
