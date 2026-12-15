const urlParams = new URLSearchParams(window.location.search);
const query = (urlParams.get("q") || "").trim();
const topInput = document.getElementById("top-search-input");
const container = document.getElementById("results-container");
const statsBar = document.getElementById("stats-bar");

// 1. دالة تنظيف النص وتوحيد الحروف لمنع التحايل
// 1. قائمتك الخاصة (أضف أي كلمة أو صيغة تريد منعها هنا)
 const customBlockedWords = [
  "اباحة",
  "اباحية",
  "بلوجوب",
  "احا",
  "نخرة",
  "احيه",
  "نيك",
  "تحشيش",
  "حشيش",
  "قتل",
  "مخدرات",
  "انتحار",
  "منيكة",
  "متناك",
  "بتاعي",
  "طيزك",
  "دب العشرة",
  "Anal",
  "خالعة",
  "قالعة",
  "العه",
  "سكس",
  "مزه",
  "مزز",
  "عريانه",
  "اكساس",
  "ملط",
  "قلة ادب",
  "قليل الادب",
  "قليل ادب",
  "قليلة ادب",
  "قليلة الادب",
  "فيديو مش محترم",
  "فيديوهات مش محترمة",
];

// 2. دالة تنظيف النص وتوحيد الحروف
function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/4/g, "a")
    .replace(/3/g, "e")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/[\u064B-\u065F\s\.\-\_ـ]+/g, "");
}
// 2. دالة تنظيف النص وتوحيد الحروف
function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/4/g, "a")
    .replace(/3/g, "e")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/[\u064B-\u065F\s\.\-\_ـ]+/g, "");
}

// 3. دمج القائمة المشفرة مع قائمتك الخاصة في الذاكرة
let blockedWords = customBlockedWords
  .map((w) => normalizeText(w))
  .filter((w) => w.length > 0);

if (typeof ENCODED_FILTER !== "undefined") {
  const rawList = new TextDecoder().decode(
    Uint8Array.from(atob(ENCODED_FILTER), (c) => c.charCodeAt(0))
  );
  const decodedList = rawList
    .split("\n")
    .map((w) => normalizeText(w))
    .filter((w) => w.length > 0);

  blockedWords = blockedWords.concat(decodedList);
}


// 3. دالة الفحص
function isSearchSafe(searchText) {
  const cleanQuery = normalizeText(searchText);
  if (!cleanQuery) return true;
  return !blockedWords.some((word) => cleanQuery.includes(word));
}

document.getElementById("home-logo-link").addEventListener("click", (e) => {
  e.preventDefault();
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: "ZENTIX_GO_HOME" }, "*");
  } else {
    window.location.href = "../mainpage-zentixapp.html";
  }
});

topInput.value = query;
document.title = query ? `${query} - Zentix Search` : "Zentix Search";

function isSafeUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function getPyWebViewApi() {
  if (window.pywebview && window.pywebview.api) {
    return window.pywebview.api;
  }
  if (
    window.parent &&
    window.parent !== window &&
    window.parent.pywebview &&
    window.parent.pywebview.api
  ) {
    return window.parent.pywebview.api;
  }
  return null;
}

function renderResults(items) {
  container.innerHTML = "";
  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const safeLink = isSafeUrl(item.link) ? item.link : "#";

    const card = document.createElement("div");
    card.className = "result-card";

    const titleLink = document.createElement("a");
    titleLink.className = "result-title";
    titleLink.href = safeLink;
    titleLink.target = "_blank";
    titleLink.rel = "noopener noreferrer";
    titleLink.textContent = item.title || "بدون عنوان";

    const urlDiv = document.createElement("div");
    urlDiv.className = "result-url";
    urlDiv.textContent = item.link || "";

    const snippetP = document.createElement("p");
    snippetP.className = "result-snippet";
    snippetP.textContent = item.snippet || "";

    card.appendChild(titleLink);
    card.appendChild(urlDiv);
    card.appendChild(snippetP);
    fragment.appendChild(card);
  });

  container.appendChild(fragment);
}

// فحص البحث عند الإرسال من الشريط العلوي داخل صفحة النتائج
document.getElementById("top-search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const newQuery = topInput.value.trim();
  if (newQuery) {
    if (!isSearchSafe(newQuery)) {
      alert("عذراً، هذا النوع من البحث غير مسموح به.");
      return;
    }
    window.location.href = `results.html?q=${encodeURIComponent(newQuery)}`;
  }
});

async function loadSearchResults() {
  if (!query) {
    statsBar.textContent = "اكتب كلمة في الأعلى للبدء بالبحث.";
    return;
  }

  // تصحيح اسم المتغير ليصبح query
  if (!isSearchSafe(query)) {
    statsBar.textContent = "عذراً، هذا النوع من البحث غير مسموح به.";
    container.innerHTML = "";
    return;
  }

  const startTime = performance.now();
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    if (!response.ok) {
      statsBar.textContent = `تعذر إتمام البحث (رمز الحالة: ${response.status}).`;
      return;
    }

    const data = await response.json();
    const duration = ((performance.now() - startTime) / 1000).toFixed(3);
    const items = Array.isArray(data.items) ? data.items : [];

    // تصفية النتائج نفسها أيضاً كطبقة حماية إضافية قبل عرضها
    const safeItems = items.filter(
      (item) =>
        isSearchSafe(item.title || "") && isSearchSafe(item.snippet || "")
    );

    if (safeItems.length === 0) {
      container.innerHTML = "";
      statsBar.textContent = `لم يتم العثور على نتائج مطابقة لـ "${query}"`;
      return;
    }

    statsBar.textContent = `عدد النتائج: ${safeItems.length} خلال ${duration} ثانية`;
    renderResults(safeItems);
  } catch (err) {
    statsBar.textContent = "حدث خطأ أثناء الاتصال بمحرك البحث.";
  }
}

loadSearchResults();

(function () {
  const viewer = document.getElementById("in-app-viewer");
  const frame = document.getElementById("in-app-frame");
  const titleEl = document.getElementById("viewer-title");
  const externalLink = document.getElementById("viewer-external-link");
  const closeBtn = document.getElementById("close-viewer-btn");
  const reloadBtn = document.getElementById("reload-viewer-btn");
  const resultsContainer = document.getElementById("results-container");
  const statsBarEl = document.getElementById("stats-bar");

  function openInApp(url, label) {
    if (!url || !isSafeUrl(url)) return;

    const topBar = document.querySelector(".top-bar");
    if (topBar && viewer) {
      const headerHeight = topBar.offsetHeight || 64;
      viewer.style.top = `${headerHeight}px`;
      viewer.style.height = `calc(100vh - ${headerHeight}px)`;
    }

    const api = getPyWebViewApi();
    if (api && typeof api.open_site_window === "function") {
      api.open_site_window(url, label || url);
      return;
    }

    if (frame) frame.src = url;
    if (titleEl) titleEl.textContent = label || url;
    if (externalLink) externalLink.href = url;

    if (resultsContainer) resultsContainer.style.display = "none";
    if (statsBarEl) statsBarEl.style.display = "none";
    if (viewer) viewer.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeInApp() {
    if (viewer) viewer.classList.remove("active");
    if (frame) frame.src = "about:blank";
    if (resultsContainer) resultsContainer.style.display = "";
    if (statsBarEl) statsBarEl.style.display = "";
  }

  if (closeBtn) closeBtn.addEventListener("click", closeInApp);

  if (reloadBtn) {
    reloadBtn.addEventListener("click", () => {
      if (frame && frame.src && frame.src !== "about:blank") {
        frame.src = frame.src;
      }
    });
  }

  if (resultsContainer) {
    resultsContainer.addEventListener("click", (e) => {
      const anchor = e.target.closest("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;

      e.preventDefault();
      e.stopPropagation();
      const label = (anchor.textContent || "").trim() || href;
      openInApp(href, label);
    });
  }

  window.openResultInApp = openInApp;
  window.closeResultInApp = closeInApp;
})();
