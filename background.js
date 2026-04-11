const CLOUDFLARE_HEADERS = [
  "cf-ray",
  "report-to",
  "cf-cache-status",
  "server"
];

const urlCache = new Map();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "checkUrlStatus") {
    const url = message.url;

    if (urlCache.has(url)) {
      sendResponse(urlCache.get(url));
      return true;
    }

    fetch(url, { method: "HEAD", cache: "no-store" })
      .then(response => {
        const status = response.status;
        
        let isCloudflare = false;
        if (status === 503) {
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key.toLowerCase()] = value;
          });

          isCloudflare = CLOUDFLARE_HEADERS.some(header => {
            const headerValue = headers[header.toLowerCase()];
            return headerValue && headerValue.toLowerCase().includes("cloudflare");
          });
        }

        const result = { ok: isCloudflare ? true : response.ok, status: status, skip: isCloudflare };
        urlCache.set(url, result);
        sendResponse(result);
      })
      .catch(error => {
        const result = { ok: false, status: 0, error: error.message, skip: false };
        urlCache.set(url, result);
        sendResponse(result);
      });
    return true;
  }

  if (message.action === "clearCache") {
    urlCache.clear();
  }
});