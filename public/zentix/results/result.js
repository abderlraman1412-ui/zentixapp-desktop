const urlParams = new URLSearchParams(window.location.search);
const query = (urlParams.get("q") || "").trim();
const topInput = document.getElementById("top-search-input");
const container = document.getElementById("results-container");
const statsBar = document.getElementById("stats-bar");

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

document.getElementById("top-search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const newQuery = topInput.value.trim();
  if (newQuery) {
    window.location.href = `results.html?q=${encodeURIComponent(newQuery)}`;
  }
});

async function loadSearchResults() {
  if (!query) {
    statsBar.textContent = "اكتب كلمة في الأعلى للبدء بالبحث.";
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

    if (items.length === 0) {
      container.innerHTML = "";
      statsBar.textContent = `لم يتم العثور على نتائج مطابقة لـ "${query}"`;
      return;
    }

    statsBar.textContent = `عدد النتائج: ${items.length} خلال ${duration} ثانية`;
    renderResults(items);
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
