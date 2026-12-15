package main

import (
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"sync"
	"time"
)

// دمج ملف الحماية المشفر داخل البرنامج تلقائياً
//go:embed filter.b64
var encodedFilter string

var (
	blockedWords []string
	cleanRegex   = regexp.MustCompile(`[\p{Mn}\s\.\-_ـ]+`)
	tagRegex     = regexp.MustCompile(`<[^>]*>`)
	spaceRegex   = regexp.MustCompile(`\s+`)
)

func init() {
	// 1. قائمتك الخاصة في السيرفر (أضف أي كلمة تريد منعها هنا)
	customBlockedWords := []string{
		"كلمة1",
		"كلمة2",
	}

	for _, word := range customBlockedWords {
		cleaned := normalizeSafetyText(word)
		if len(cleaned) > 0 {
			blockedWords = append(blockedWords, cleaned)
		}
	}

	// 2. قراءة القائمة المشفرة ودمجها تلقائياً
	decodedBytes, err := base64.StdEncoding.DecodeString(strings.TrimSpace(encodedFilter))
	if err != nil {
		return
	}

	lines := strings.Split(string(decodedBytes), "\n")
	for _, line := range lines {
		cleaned := normalizeSafetyText(line)
		if len(cleaned) > 0 {
			blockedWords = append(blockedWords, cleaned)
		}
	}
}


func normalizeSafetyText(text string) string {
	text = strings.ToLower(text)
	replacer := strings.NewReplacer(
		"أ", "ا", "إ", "ا", "آ", "ا",
		"ة", "ه",
		"ى", "ي",
		"4", "a",
		"3", "e",
		"0", "o",
		"1", "i",
	)
	text = replacer.Replace(text)
	return cleanRegex.ReplaceAllString(text, "")
}

func isSearchSafe(query string) bool {
	cleanQuery := normalizeSafetyText(query)
	if cleanQuery == "" {
		return true
	}
	for _, word := range blockedWords {
		if strings.Contains(cleanQuery, word) {
			return false
		}
	}
	return true
}

type ResultItem struct {
	Title   string `json:"title"`
	Link    string `json:"link"`
	Snippet string `json:"snippet"`
}

type cacheEntry struct {
	Timestamp int64        `json:"timestamp"`
	Results   []ResultItem `json:"results"`
}

const (
	cacheFilePath = "search_cache.json"
	cacheTTLSecs  = 600 // 10 دقائق كاش لتقليل الطلبات المتكررة
	maxPerSource  = 5
)

func cleanHTML(s string) string {
	s = tagRegex.ReplaceAllString(s, " ")
	s = strings.NewReplacer(
		"&quot;", `"`,
		"'", "'",
		"&apos;", "'",
		"&amp;", "&",
		"&lt;", "<",
		"&gt;", ">",
		"&nbsp;", " ",
	).Replace(s)
	return strings.TrimSpace(spaceRegex.ReplaceAllString(s, " "))
}

func normalizeKey(q string) string {
	return strings.ToLower(strings.TrimSpace(spaceRegex.ReplaceAllString(q, " ")))
}

func readFromCache(key string) ([]ResultItem, bool) {
	raw, err := os.ReadFile(cacheFilePath)
	if err != nil {
		return nil, false
	}

	var store map[string]cacheEntry
	if err := json.Unmarshal(raw, &store); err != nil || store == nil {
		return nil, false
	}

	entry, exists := store[key]
	if !exists {
		return nil, false
	}

	if time.Now().Unix()-entry.Timestamp > cacheTTLSecs {
		return nil, false
	}

	return entry.Results, true
}

func writeToCache(key string, results []ResultItem) {
	store := make(map[string]cacheEntry)
	if raw, err := os.ReadFile(cacheFilePath); err == nil {
		_ = json.Unmarshal(raw, &store)
	}

	store[key] = cacheEntry{
		Timestamp: time.Now().Unix(),
		Results:   results,
	}

	// الاحتفاظ بآخر 100 استعلام فقط لتجنب تضخم الملف
	if len(store) > 100 {
		var oldestKey string
		var oldestTS int64 = time.Now().Unix() + 1
		for k, v := range store {
			if v.Timestamp < oldestTS {
				oldestTS = v.Timestamp
				oldestKey = k
			}
		}
		if oldestKey != "" {
			delete(store, oldestKey)
		}
	}

	if out, err := json.Marshal(store); err == nil {
		_ = os.WriteFile(cacheFilePath, out, 0644)
	}
}

func searchWikipedia(client *http.Client, lang, query string) []ResultItem {
	endpoint := fmt.Sprintf(
		"https://%s.wikipedia.org/w/api.php?action=query&list=search&srsearch=%s&format=json&utf8=1&srlimit=%d",
		lang,
		url.QueryEscape(query),
		maxPerSource,
	)

	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		return nil
	}
	req.Header.Set("User-Agent", "ZentixSearch/1.0 (Desktop Search Client)")
	req.Header.Set("Accept", "application/json")

	resp, err := client.Do(req)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil
	}

	var data struct {
		Query struct {
			Search []struct {
				Title   string `json:"title"`
				Snippet string `json:"snippet"`
			} `json:"search"`
		} `json:"query"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil
	}

	items := make([]ResultItem, 0, len(data.Query.Search))
	for _, s := range data.Query.Search {
		link := fmt.Sprintf(
			"https://%s.wikipedia.org/wiki/%s",
			lang,
			url.PathEscape(strings.ReplaceAll(s.Title, " ", "_")),
		)
		items = append(items, ResultItem{
			Title:   s.Title + " - ويكيبيديا",
			Link:    link,
			Snippet: cleanHTML(s.Snippet),
		})
	}
	return items
}

func searchDuckDuckGoHTML(client *http.Client, query string) []ResultItem {
	form := url.Values{}
	form.Set("q", query)
	form.Set("kp", "1") // تفعيل البحث الآمن الصارم في DuckDuckGo

	req, err := http.NewRequest(
		http.MethodPost,
		"https://html.duckduckgo.com/html/",
		strings.NewReader(form.Encode()),
	)
	if err != nil {
		return nil
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("Accept-Language", "ar,en-US;q=0.9,en;q=0.8")
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")

	resp, err := client.Do(req)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil
	}

	bodyBytes, err := io.ReadAll(io.LimitReader(resp.Body, 2*1024*1024))
	if err != nil {
		return nil
	}
	html := string(bodyBytes)

	linkRegex := regexp.MustCompile(`(?s)<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>`)
	snippetRegex := regexp.MustCompile(`(?s)<a[^>]*class="result__snippet"[^>]*>(.*?)</a>`)

	links := linkRegex.FindAllStringSubmatch(html, maxPerSource+2)
	snippets := snippetRegex.FindAllStringSubmatch(html, maxPerSource+2)

	items := make([]ResultItem, 0, maxPerSource)
	for i, m := range links {
		if len(items) >= maxPerSource {
			break
		}

		rawURL := strings.TrimSpace(m[1])
		title := cleanHTML(m[2])

		if parsed, err := url.Parse(rawURL); err == nil {
			if target := parsed.Query().Get("uddg"); target != "" {
				rawURL = target
			}
		}

		snippet := ""
		if i < len(snippets) {
			snippet = cleanHTML(snippets[i][1])
		}

		if title != "" && strings.HasPrefix(rawURL, "http") {
			items = append(items, ResultItem{
				Title:   title,
				Link:    rawURL,
				Snippet: snippet,
			})
		}
	}
	return items
}

func cleanURLForDedupe(raw string) string {
	parsed, err := url.Parse(strings.TrimSpace(raw))
	if err != nil {
		return strings.TrimSpace(raw)
	}
	parsed.Fragment = ""
	return strings.TrimRight(parsed.String(), "/")
}

func main() {
	if len(os.Args) < 2 {
		fmt.Println("[]")
		return
	}

	query := strings.TrimSpace(os.Args[1])
	if query == "" {
		fmt.Println("[]")
		return
	}

	// فحص الأمان أولاً قبل قراءة الكاش أو الاتصال بالإنترنت
	if !isSearchSafe(query) {
		fmt.Println("[]")
		return
	}

	cacheKey := normalizeKey(query)
	if cached, ok := readFromCache(cacheKey); ok {
		if outJSON, err := json.Marshal(cached); err == nil {
			fmt.Println(string(outJSON))
			return
		}
	}

	client := &http.Client{Timeout: 8 * time.Second}

	var (
		wg         sync.WaitGroup
		webResults []ResultItem
		arWiki     []ResultItem
		enWiki     []ResultItem
	)

	wg.Add(3)
	go func() {
		defer wg.Done()
		webResults = searchDuckDuckGoHTML(client, query)
	}()
	go func() {
		defer wg.Done()
		arWiki = searchWikipedia(client, "ar", query)
	}()
	go func() {
		defer wg.Done()
		enWiki = searchWikipedia(client, "en", query)
	}()
	wg.Wait()

	finalResults := make([]ResultItem, 0, maxPerSource*3)
	seen := make(map[string]bool)

	addUnique := func(list []ResultItem) {
		for _, item := range list {
			// فحص أمان كل نتيجة عائدة قبل إضافتها
			if !isSearchSafe(item.Title) || !isSearchSafe(item.Snippet) {
				continue
			}

			normLink := cleanURLForDedupe(item.Link)
			if normLink == "" || seen[normLink] {
				continue
			}
			seen[normLink] = true
			finalResults = append(finalResults, item)
		}
	}

	addUnique(webResults)
	addUnique(arWiki)
	addUnique(enWiki)

	if len(finalResults) > 0 {
		writeToCache(cacheKey, finalResults)
	}

	outJSON, err := json.Marshal(finalResults)
	if err != nil {
		fmt.Println("[]")
		return
	}
	fmt.Println(string(outJSON))
}
