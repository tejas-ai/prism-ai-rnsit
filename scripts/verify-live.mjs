async function verifyLive() {
  const url = "https://overview-allen-capable-tcp.trycloudflare.com";
  try {
    const htmlRes = await fetch(url);
    const html = await htmlRes.text();
    console.log("Live HTML status:", htmlRes.status);
    console.log(
      "Contains style-XL0koTqY.css:",
      html.includes("style-XL0koTqY.css"),
    );
    console.log(
      "Contains index-C-pjg1Sn.js:",
      html.includes("index-C-pjg1Sn.js"),
    );

    const cssMatch = html.match(/\/assets\/style-[^"']+\.css/);
    const jsMatch = html.match(/\/assets\/index-[^"']+\.js/);
    if (cssMatch) {
      const cssRes = await fetch(url + cssMatch[0]);
      console.log(cssMatch[0], "status:", cssRes.status);
    }
    if (jsMatch) {
      const jsRes = await fetch(url + jsMatch[0]);
      console.log(jsMatch[0], "status:", jsRes.status);
    }
  } catch (err) {
    console.error("Live fetch error:", err.message);
  }
}
verifyLive();
