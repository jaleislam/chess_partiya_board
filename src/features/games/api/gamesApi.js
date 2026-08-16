const BASE_URL = "http://localhost:3001";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API xətası (${res.status})`);
  }
  return res.status === 204 ? null : res.json();
}

export const gamesApi = {
  // GET /games?userId=... — yalnız hazırkı istifadəçinin partiyalarını gətirir
  list: (userId) => request(`/games?userId=${encodeURIComponent(userId)}`),

  // POST /games — id-ni özümüz göndəririk ki, optimistic UI-dəki id ilə
  // serverdəki id eyni olsun (əlavə "əvəz et" addımına ehtiyac qalmır)
  create: (game) =>
    request(`/games`, {
      method: "POST",
      body: JSON.stringify(game),
    }),

  // PATCH /games/:id — yalnız dəyişən sahəni (məs. moves) göndəririk
  update: (id, patch) =>
    request(`/games/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  remove: (id) =>
    request(`/games/${id}`, {
      method: "DELETE",
    }),
};
