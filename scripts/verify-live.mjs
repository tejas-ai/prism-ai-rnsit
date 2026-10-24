async function verifyLive() {
  const url = "https://overview-allen-capable-tcp.trycloudflare.com";
  try {
    const htmlRes = await fetch(url);
    const html = await htmlRes.text();
    console.log("Live HTML status:", htmlRes.status);
    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    console.log("Page title:", titleMatch ? titleMatch[1] : "No title found");

    const jsMatch = html.match(/\/assets\/index-[^"']+\.js/);
    if (jsMatch) {
      const jsRes = await fetch(url + jsMatch[0]);
      console.log(jsMatch[0], "status:", jsRes.status);
    }
  } catch (err) {
    console.error("Live fetch error:", err.message);
  }
}
verifyLive();
