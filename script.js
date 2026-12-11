// "use strict";

// /* ===== Справочники и данные ===== */
// const RUBRIC_NAMES = {
//     verse: "Стихи",
//     diary: "Дневники",
//     poster: "Объявленія"
// };

// const FRIENDS = [
//     { name: "Александръ Блокъ", role: "поэтъ · соперникъ и другъ", color: "./assets/friend_1.jpg", initials: "" },
//     { name: "Валерій Брюсовъ", role: "поэтъ · старшій вожакъ школы", color: "./assets/friend_2.jpg", initials: "" },
//     { name: "Константинъ Бальмонтъ", role: "поэтъ · певецъ солнца", color: "./assets/friend_3.png", initials: "" },
//     { name: "Ася Тургенева", role: "жена · спутница въ скитаніяхъ", color: "./assets/friend_4.jpg", initials: "" },
//     { name: "Сергѣй Рахманиновъ", role: "композиторъ · музыка слова", color: "./assets/friend_5.jpg", initials: "" }
// ];

// const SEED_POSTS = [
//     {
//         rubric: "verse",
//         date: "1909-03-01",
//         author: "history",
//         likes: 7,
//         liked: false,
//         text: "Русь моя, жизнь моя, вмѣстѣ ль намъ отмучиться?\n\n — «Отчаяніе», сборникъ «Пепелъ», 1909"
//     },
//     {
//         rubric: "verse",
//         date: "1908-05-01",
//         author: "history",
//         likes: 9,
//         liked: false,
//         text: "Мой стихъ, до тебя долетевшій,\nумретъ на твоихъ губахъ…\n\n— «Разувереніе», 1908"
//     },
//     {
//         rubric: "verse",
//         date: "1909-01-15",
//         author: "history",
//         likes: 4,
//         liked: false,
//         text: "Въ поляхъ гуляетъ грусть — печаль\nОтъ селъ, гдѣ дьякъ, учитель, дьячокъ…\n\n— изъ сборника «Пепелъ», 1909"
//     },
//     {
//         rubric: "diary",
//         date: "1905-11-02",
//         author: "history",
//         likes: 6,
//         liked: false,
//         text: "Вчера на «Башнѣ» у Вячеслава Иванова читалъ новыя строки. Спорили до третьяго часа ночи о томъ, чемъ долженъ быть стихъ: громомъ или тишиной. Утромъ рѣшилъ: тишиной, изъ которой прорастаетъ громъ."
//     },
//     {
//         rubric: "diary",
//         date: "1901-09-12",
//         author: "history",
//         likes: 3,
//         liked: false,
//         text: "Мистеріи близко. Мы вѣримъ, что искусство способно преображать миръ: стихи, музыка, живопись — грани одного Слова. Сегодня началъ замышлять «Сѣверную симфонію»."
//     },
//     {
//         rubric: "poster",
//         date: "1910-02-20",
//         author: "history",
//         likes: 5,
//         liked: false,
//         text: "Литературный вечеръ.\n\nЧитаю «Пепелъ» и новыя стихотворенія.\nМосква, залъ Тенишевскаго училища.\nНачало въ 19:00. Входъ по пригласительнымъ."
//     }
// ];

// /* ===== Хранилище: IndexedDB с запасным режимом в памяти ===== */
// const DB_NAME = "belyi-social-db";
// const STORE = "posts";

// let db = null;        // соединение с IndexedDB (или null — работаем в памяти)
// let memory = [];      // запасное хранилище
// let nextId = 1;       // счётчик id для запасного режима
// let posts = [];       // текущий список записей
// let currentFilter = "all";

// function openDB() {
//     if (!("indexedDB" in window)) return Promise.resolve(false);
//     return new Promise((resolve) => {
//         let request;
//         try {
//             request = indexedDB.open(DB_NAME, 1);
//         } catch (e) {
//             resolve(false);
//             return;
//         }
//         request.onupgradeneeded = (event) => {
//             const database = event.target.result;
//             if (!database.objectStoreNames.contains(STORE)) {
//                 const store = database.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
//                 store.createIndex("rubric", "rubric", { unique: false });
//             }
//         };
//         request.onsuccess = (event) => {
//             db = event.target.result;
//             resolve(true);
//         };
//         request.onerror = () => resolve(false);
//     });
// }

// function allPosts() {
//     if (!db) return Promise.resolve(memory.slice());
//     return new Promise((resolve, reject) => {
//         const request = db.transaction(STORE).objectStore(STORE).getAll();
//         request.onsuccess = () => resolve(request.result || []);
//         request.onerror = () => reject(request.error);
//     });
// }

// function addPost(post) {
//     if (!db) {
//         post.id = nextId++;
//         memory.push(post);
//         return Promise.resolve(post);
//     }
//     return new Promise((resolve, reject) => {
//         const request = db.transaction(STORE, "readwrite").objectStore(STORE).add(post);
//         request.onsuccess = () => {
//             post.id = request.result;
//             resolve(post);
//         };
//         request.onerror = () => reject(request.error);
//     });
// }

// function putPost(post) {
//     if (!db) return Promise.resolve();
//     return new Promise((resolve, reject) => {
//         const request = db.transaction(STORE, "readwrite").objectStore(STORE).put(post);
//         request.onsuccess = () => resolve();
//         request.onerror = () => reject(request.error);
//     });
// }

// function deletePost(id) {
//     if (!db) {
//         memory = memory.filter((p) => p.id !== id);
//         return Promise.resolve();
//     }
//     return new Promise((resolve, reject) => {
//         const request = db.transaction(STORE, "readwrite").objectStore(STORE).delete(id);
//         request.onsuccess = () => resolve();
//         request.onerror = () => reject(request.error);
//     });
// }

// async function seedIfNeeded() {
//     const list = await allPosts();
//     if (list.length > 0) return;
//     for (const item of SEED_POSTS) {
//         await addPost(Object.assign({}, item));
//     }
// }

// /* ===== Утилиты ===== */
// function fmtDate(value) {
//     const d = new Date(value);
//     if (isNaN(d.getTime())) return String(value);
//     return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
// }

// function sortPosts(list) {
//     list.sort((a, b) => {
//         const ta = new Date(a.date).getTime() || 0;
//         const tb = new Date(b.date).getTime() || 0;
//         if (tb !== ta) return tb - ta;
//         return (b.id || 0) - (a.id || 0);
//     });
//     return list;
// }

// /* ===== Отрисовка ===== */
// function renderFriends() {
//     const box = document.getElementById("friends-list");
//     box.innerHTML = "";
//     for (const f of FRIENDS) {
//         const item = document.createElement("div");
//         item.className = "friend";

//         const av = document.createElement("span");
//         av.className = "friend-avatar";
//         av.style.background = `url(${f.color}) no-repeat center / cover`;
//         av.textContent = f.initials;

//         const info = document.createElement("div");
//         const name = document.createElement("div");
//         name.className = "friend-name";
//         name.textContent = f.name;
//         const role = document.createElement("div");
//         role.className = "friend-role";
//         role.textContent = f.role;
//         info.appendChild(name);
//         info.appendChild(role);

//         item.appendChild(av);
//         item.appendChild(info);
//         box.appendChild(item);
//     }
// }

// function renderPost(post) {
//     const card = document.createElement("article");
//     card.className = "card post";

//     const meta = document.createElement("div");
//     meta.className = "post-meta";

//     const badge = document.createElement("span");
//     badge.className = "badge badge-" + post.rubric;
//     badge.textContent = RUBRIC_NAMES[post.rubric] || "Запись";

//     const when = document.createElement("span");
//     when.className = "post-date";
//     when.textContent = fmtDate(post.date);

//     meta.appendChild(badge);
//     meta.appendChild(when);

//     const text = document.createElement("p");
//     text.className = "post-text";
//     text.style.whiteSpace = "pre-wrap";
//     text.textContent = post.text;

//     const actions = document.createElement("div");
//     actions.className = "post-actions";

//     const like = document.createElement("button");
//     like.type = "button";
//     like.className = "like-btn" + (post.liked ? " liked" : "");
//     like.textContent = "♥ " + post.likes;
//     like.addEventListener("click", () => toggleLike(post));
//     actions.appendChild(like);

//     if (post.author === "self") {
//         const del = document.createElement("button");
//         del.type = "button";
//         del.className = "del-btn";
//         del.textContent = "✕ удалить";
//         del.addEventListener("click", () => removeUserPost(post));
//         actions.appendChild(del);
//     }

//     card.appendChild(meta);
//     card.appendChild(text);
//     card.appendChild(actions);
//     return card;
// }

// function renderFeed() {
//     const feed = document.getElementById("feed");
//     feed.innerHTML = "";
//     const visible = posts.filter((p) => currentFilter === "all" || p.rubric === currentFilter);
//     if (visible.length === 0) {
//         const empty = document.createElement("div");
//         empty.className = "card empty";
//         empty.textContent = "В этой рубрике пока тихо…";
//         feed.appendChild(empty);
//         return;
//     }
//     for (const p of visible) {
//         feed.appendChild(renderPost(p));
//     }
// }

// async function refresh() {
//     try {
//         posts = await allPosts();
//     } catch (e) {
//         posts = [];
//     }
//     sortPosts(posts);
//     renderFeed();
// }

// async function toggleLike(post) {
//     post.liked = !post.liked;
//     post.likes += post.liked ? 1 : -1;
//     if (post.likes < 0) post.likes = 0;
//     try {
//         await putPost(post);
//     } catch (e) { /* даже если не сохранилось — покажем состояние */ }
//     renderFeed();
// }

// async function removeUserPost(post) {
//     try {
//         await deletePost(post.id);
//     } catch (e) { /* ignore */ }
//     await refresh();
// }

// /* ===== Вкладки (делегирование на контейнер) ===== */
// document.getElementById("tabs").addEventListener("click", (event) => {
//     const button = event.target.closest(".tab");
//     if (!button) return;
//     currentFilter = button.dataset.filter;
//     document.querySelectorAll(".tab").forEach((tab) => {
//         tab.classList.toggle("active", tab === button);
//     });
//     renderFeed();
// });

// /* ===== Публикация ===== */
// document.getElementById("publish-form").addEventListener("submit", async (event) => {
//     event.preventDefault();
//     const textEl = document.getElementById("post-text");
//     const rubricEl = document.getElementById("post-rubric");
//     const text = textEl.value.trim();
//     if (!text) return;
//     await addPost({
//         rubric: rubricEl.value,
//         text: text,
//         date: new Date().toISOString(),
//         author: "self",
//         likes: 0,
//         liked: false
//     });
//     textEl.value = "";
//     await refresh();
// });

// /* ===== Запуск ===== */
// (async function init() {
//     renderFriends();
//     await openDB();
//     try {
//         await seedIfNeeded();
//     } catch (e) { /* хранилище может быть недоступно — продолжаем */ }
//     await refresh();
// })();




"use strict";

/* ===== Справочники ===== */
const RUBRIC_NAMES = {
    verse: "Стихи",
    diary: "Дневники",
    poster: "Объявленія"
};

const FRIENDS = [
    { name: "Александръ Блокъ", role: "поэтъ · соперникъ и другъ", color: "./assets/friend_1.jpg", initials: "" },
    { name: "Валерій Брюсовъ", role: "поэтъ · старшій вожакъ школы", color: "./assets/friend_2.jpg", initials: "" },
    { name: "Константинъ Бальмонтъ", role: "поэтъ · певецъ солнца", color: "./assets/friend_3.png", initials: "" },
    { name: "Ася Тургенева", role: "жена · спутница въ скитаніяхъ", color: "./assets/friend_4.jpg", initials: "" },
    { name: "Сергѣй Рахманиновъ", role: "композиторъ · музыка слова", color: "./assets/friend_5.jpg", initials: "" }
];

/* ===== REST API ===== */
const api = {
    async list() {
        const res = await fetch("/api/posts");
        if (!res.ok) throw new Error("list failed");
        return res.json();
    },
    async create(post) {
        const res = await fetch("/api/posts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(post)
        });
        if (!res.ok) throw new Error("create failed");
        return res.json();
    },
    async remove(id) {
        const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("delete failed");
    },
    async setLike(id, liked) {
        const res = await fetch(`/api/posts/${id}/like`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ liked })
        });
        if (!res.ok) throw new Error("like failed");
    }
};

/* ===== Отмеченные сердечки этого браузера ===== */
function loadLiked() {
    try {
        return new Set(JSON.parse(localStorage.getItem("belyi-liked") || "[]"));
    } catch (e) {
        return new Set();
    }
}

function saveLiked(set) {
    localStorage.setItem("belyi-liked", JSON.stringify([...set]));
}

/* ===== Состояние ===== */
let posts = [];
let currentFilter = "all";

/* ===== Утилиты ===== */
function fmtDate(value) {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}

function sortPosts(list) {
    list.sort((a, b) => {
        const ta = new Date(a.date).getTime() || 0;
        const tb = new Date(b.date).getTime() || 0;
        if (tb !== ta) return tb - ta;
        return (b.id || 0) - (a.id || 0);
    });
    return list;
}

/* ===== Отрисовка ===== */
function renderFriends() {
    const box = document.getElementById("friends-list");
    box.innerHTML = "";
    for (const f of FRIENDS) {
        const item = document.createElement("div");
        item.className = "friend";

        const av = document.createElement("span");
        av.className = "friend-avatar";
        av.style.background = `url(${f.color}) no-repeat center / cover`;
        av.textContent = f.initials;

        const info = document.createElement("div");
        const name = document.createElement("div");
        name.className = "friend-name";
        name.textContent = f.name;
        const role = document.createElement("div");
        role.className = "friend-role";
        role.textContent = f.role;
        info.appendChild(name);
        info.appendChild(role);

        item.appendChild(av);
        item.appendChild(info);
        box.appendChild(item);
    }
}

function renderPost(post) {
    const card = document.createElement("article");
    card.className = "card post";

    const meta = document.createElement("div");
    meta.className = "post-meta";

    const badge = document.createElement("span");
    badge.className = "badge badge-" + post.rubric;
    badge.textContent = RUBRIC_NAMES[post.rubric] || "Запись";

    const when = document.createElement("span");
    when.className = "post-date";
    when.textContent = fmtDate(post.date);

    meta.appendChild(badge);
    meta.appendChild(when);

    const text = document.createElement("p");
    text.className = "post-text";
    text.style.whiteSpace = "pre-wrap";
    text.textContent = post.text;

    const actions = document.createElement("div");
    actions.className = "post-actions";

    const like = document.createElement("button");
    like.type = "button";
    like.className = "like-btn" + (post.liked ? " liked" : "");
    like.textContent = "♥ " + post.likes;
    like.addEventListener("click", () => toggleLike(post));
    actions.appendChild(like);

    if (post.author === "self") {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "del-btn";
        del.textContent = "✕ удалить";
        del.addEventListener("click", () => removeUserPost(post));
        actions.appendChild(del);
    }

    card.appendChild(meta);
    card.appendChild(text);
    card.appendChild(actions);
    return card;
}

function renderFeed() {
    const feed = document.getElementById("feed");
    feed.innerHTML = "";
    const visible = posts.filter((p) => currentFilter === "all" || p.rubric === currentFilter);
    if (visible.length === 0) {
        const empty = document.createElement("div");
        empty.className = "card empty";
        empty.textContent = "В этой рубрике пока тихо…";
        feed.appendChild(empty);
        return;
    }
    for (const p of visible) {
        feed.appendChild(renderPost(p));
    }
}

async function refresh() {
    let list = null;
    try {
        list = await api.list();
    } catch (e) {
        /* сервер недоступен */
    }
    if (list === null) {
        posts = [];
        const feed = document.getElementById("feed");
        feed.innerHTML = "";
        const empty = document.createElement("div");
        empty.className = "card empty";
        empty.textContent = "Архивъ молчитъ: нетъ связи съ серверомъ…";
        feed.appendChild(empty);
        return;
    }
    const liked = loadLiked();
    posts = list.map((p) => Object.assign({}, p, { liked: liked.has(p.id) }));
    sortPosts(posts);
    renderFeed();
}

/* ===== Действия ===== */
async function toggleLike(post) {
    post.liked = !post.liked;
    post.likes += post.liked ? 1 : -1;
    if (post.likes < 0) post.likes = 0;

    const set = loadLiked();
    if (post.liked) set.add(post.id); else set.delete(post.id);
    saveLiked(set);

    renderFeed();
    try {
        await api.setLike(post.id, post.liked);
    } catch (e) { /* сервер разошлёт refresh, когда ответит */ }
}

async function removeUserPost(post) {
    try {
        await api.remove(post.id);
    } catch (e) { /* ignore */ }
    await refresh();
}

/* ===== WebSocket: живые обновления ===== */
function connectWS() {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${proto}://${location.host}/ws`);
    socket.onmessage = (event) => {
        try {
            const msg = JSON.parse(event.data);
            if (msg.type === "refresh") refresh();
        } catch (e) { /* ignore */ }
    };
    socket.onclose = () => setTimeout(connectWS, 3000); // переподключение
}

/* ===== Вкладки (делегирование на контейнер) ===== */
document.getElementById("tabs").addEventListener("click", (event) => {
    const button = event.target.closest(".tab");
    if (!button) return;
    currentFilter = button.dataset.filter;
    document.querySelectorAll(".tab").forEach((tab) => {
        tab.classList.toggle("active", tab === button);
    });
    renderFeed();
});

/* ===== Публикация ===== */
document.getElementById("publish-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const textEl = document.getElementById("post-text");
    const rubricEl = document.getElementById("post-rubric");
    const text = textEl.value.trim();
    if (!text) return;
    try {
        await api.create({ rubric: rubricEl.value, text });
    } catch (e) { /* ignore */ }
    textEl.value = "";
    await refresh();
});

/* ===== Запуск ===== */
(async function init() {
    renderFriends();
    connectWS();
    await refresh();
})();
