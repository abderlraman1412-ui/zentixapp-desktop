document.addEventListener('DOMContentLoaded', function () {
  const tabsList = document.getElementById('tabs-list');
  const urlInput = document.getElementById('url-input');
  const addTabBtn = document.getElementById('add-tab');
  const backBtn = document.getElementById('back-btn');
  const forwardBtn = document.getElementById('forward-btn');

  const mainSearchForm = document.getElementById('main-search-form');
  const mainSearchInput = document.getElementById('main-search-input');
  const newTabPage = document.getElementById('new-tab-page');

  window.addEventListener('message', function (event) {
    if (!event.data || event.data.type !== 'ZENTIX_GO_HOME') return;
    const activeTab = tabsList.querySelector('.tab-open.active');
    if (activeTab) {
      navigateToUrl(activeTab, '');
    }
  });

  // 1. دالة تنظيف النص وتوحيد الحروف لمنع التحايل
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
  function isSearchSafe(query) {
    const cleanQuery = normalizeText(query);
    if (!cleanQuery) return true;
    return !blockedWords.some((word) => cleanQuery.includes(word));
  }

  if (!tabsList || !urlInput || !backBtn || !forwardBtn) return;

  let resultsFrame = document.getElementById('results-frame');
  if (!resultsFrame) {
    resultsFrame = document.createElement('iframe');
    resultsFrame.id = 'results-frame';
    resultsFrame.style.cssText = 'width: 100%; height: calc(100vh - 80px); border: none; display: none;';
    if (newTabPage && newTabPage.parentNode) {
      newTabPage.parentNode.insertBefore(resultsFrame, newTabPage.nextSibling);
    } else {
      document.body.appendChild(resultsFrame);
    }
  }

  const tabHistories = {};
  let tabIdCounter = 0;

  function updateNavButtons(tabElement) {
    const historyData = tabHistories[tabElement.dataset.tabId];
    if (!historyData) {
      backBtn.disabled = true;
      forwardBtn.disabled = true;
      return;
    }

    backBtn.disabled = historyData.currentIndex <= 0;
    forwardBtn.disabled = historyData.currentIndex >= historyData.urls.length - 1;
  }

  function updatePageContent(query) {
    if (!query) {
      resultsFrame.style.display = 'none';
      resultsFrame.removeAttribute('src');
      if (newTabPage) newTabPage.style.display = 'flex';
      if (mainSearchInput) mainSearchInput.value = '';
    } else {
      if (newTabPage) newTabPage.style.display = 'none';
      resultsFrame.style.display = 'block';
      if (mainSearchInput) mainSearchInput.value = query;
      resultsFrame.src = `results/results.html?q=${encodeURIComponent(query)}`;
    }
  }

  function navigateToUrl(tabElement, query, isNavigating = false) {
    // التحقق من أمان البحث قبل التنقل أو فتح صفحة النتائج
    if (query !== '' && !isSearchSafe(query)) {
      alert('عذراً، هذا النوع من البحث غير مسموح به.');
      return;
    }

    const tabId = tabElement.dataset.tabId;
    if (!tabHistories[tabId]) {
      tabHistories[tabId] = { urls: [], currentIndex: -1 };
    }

    const historyData = tabHistories[tabId];
    if (!isNavigating) {
      historyData.urls = historyData.urls.slice(0, historyData.currentIndex + 1);
      historyData.urls.push(query);
      historyData.currentIndex++;
    }

    const span = tabElement.querySelector('span');
    if (span) {
      span.textContent = query === '' ? 'New Tab' : query;
    }

    if (tabElement.classList.contains('active')) {
      urlInput.value = query;
      updateNavButtons(tabElement);
      updatePageContent(query);
    }
  }

  function activateTab(tabElement) {
    tabsList.querySelectorAll('.tab-open').forEach((t) => t.classList.remove('active'));
    tabElement.classList.add('active');

    const historyData = tabHistories[tabElement.dataset.tabId];
    const currentQuery = historyData ? historyData.urls[historyData.currentIndex] || '' : '';

    urlInput.value = currentQuery;
    updateNavButtons(tabElement);
    updatePageContent(currentQuery);
  }

  function createTabElement(titleText = 'New Tab') {
    const tab = document.createElement('div');
    tab.className = 'tab-open';

    const leftRound = document.createElement('div');
    leftRound.className = 'rounded-l';
    leftRound.innerHTML = '<div class="mask-round"></div>';

    const titleSpan = document.createElement('span');
    titleSpan.textContent = titleText;

    const closeBtn = document.createElement('div');
    closeBtn.className = 'close-tab';
    closeBtn.textContent = '✕';

    const rightRound = document.createElement('div');
    rightRound.className = 'rounded-r';
    rightRound.innerHTML = '<div class="mask-round"></div>';

    tab.append(leftRound, titleSpan, closeBtn, rightRound);
    return tab;
  }

  function attachTabEvents(tabElement) {
    tabElement.dataset.tabId = 'tab-' + tabIdCounter++;
    navigateToUrl(tabElement, '');

    tabElement.addEventListener('click', function () {
      activateTab(tabElement);
    });

    const closeBtn = tabElement.querySelector('.close-tab');
    if (closeBtn) {
      closeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const remainingTabs = tabsList.querySelectorAll('.tab-open');
        if (remainingTabs.length <= 1) return;

        const isActive = tabElement.classList.contains('active');
        const tabId = tabElement.dataset.tabId;

        tabElement.remove();
        delete tabHistories[tabId];

        if (isActive) {
          const updatedTabs = tabsList.querySelectorAll('.tab-open');
          if (updatedTabs.length > 0) {
            activateTab(updatedTabs[updatedTabs.length - 1]);
          }
        }
      });
    }
  }

  (() => {
    const launcherBtn = document.getElementById('launcherBtn');
    const appsMenu = document.getElementById('appsMenu');

    if (!launcherBtn || !appsMenu) return;

    function closeAppsMenu() {
      appsMenu.classList.remove('show');
      launcherBtn.classList.remove('active');
      launcherBtn.setAttribute('aria-expanded', 'false');
    }

    launcherBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = appsMenu.classList.toggle('show');
      launcherBtn.classList.toggle('active', isOpen);
      launcherBtn.setAttribute('aria-expanded', String(isOpen));
    });

    appsMenu.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    document.addEventListener('click', closeAppsMenu);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAppsMenu();
      }
    });
  })();

  const firstTab = tabsList.querySelector('.tab-open');
  if (firstTab) {
    attachTabEvents(firstTab);
    activateTab(firstTab);
  }

  if (addTabBtn) {
    addTabBtn.addEventListener('click', function () {
      const newTab = createTabElement('New Tab');
      attachTabEvents(newTab);
      tabsList.appendChild(newTab);
      activateTab(newTab);
    });
  }

  if (mainSearchForm && mainSearchInput) {
    mainSearchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const query = mainSearchInput.value.trim();
      if (query !== '') {
        if (!isSearchSafe(query)) {
          alert('عذراً، هذا النوع من البحث غير مسموح به.');
          return;
        }
        const activeTab = tabsList.querySelector('.tab-open.active');
        if (activeTab) navigateToUrl(activeTab, query);
      }
    });
  }

  urlInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && urlInput.value.trim() !== '') {
      e.preventDefault();
      const query = urlInput.value.trim();
      if (!isSearchSafe(query)) {
        alert('عذراً، هذا النوع من البحث غير مسموح به.');
        return;
      }
      const activeTab = tabsList.querySelector('.tab-open.active');
      if (activeTab) navigateToUrl(activeTab, query);
    }
  });

  backBtn.addEventListener('click', function () {
    const activeTab = tabsList.querySelector('.tab-open.active');
    if (!activeTab) return;

    const historyData = tabHistories[activeTab.dataset.tabId];
    if (historyData && historyData.currentIndex > 0) {
      historyData.currentIndex--;
      navigateToUrl(activeTab, historyData.urls[historyData.currentIndex], true);
    }
  });

  forwardBtn.addEventListener('click', function () {
    const activeTab = tabsList.querySelector('.tab-open.active');
    if (!activeTab) return;

    const historyData = tabHistories[activeTab.dataset.tabId];
    if (historyData && historyData.currentIndex < historyData.urls.length - 1) {
      historyData.currentIndex++;
      navigateToUrl(activeTab, historyData.urls[historyData.currentIndex], true);
    }
  });
});
