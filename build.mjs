import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, "dist");
const config = JSON.parse(readFileSync(join(root, "src/site.config.json"), "utf8"));
const faqs = JSON.parse(readFileSync(join(root, "src/faqs.json"), "utf8"));
const faqById = new Map(faqs.map((item) => [item.id, item]));

function money(amount) {
  return "$" + Number(amount).toLocaleString("en-US");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const scalarTokens = {
  "{{brand}}": config.brand,
  "{{email}}": config.email,
  "{{domain}}": config.domain,
  "{{instagram}}": config.instagram,
  "{{instagramHandle}}": config.instagramHandle,
  "{{year}}": String(config.year),
  "{{updated}}": config.updatedLabel,
  "{{price.starter}}": money(config.prices.starter.amount),
  "{{price.pro}}": money(config.prices.pro.amount),
  "{{price.premium}}": money(config.prices.premium.amount),
  "{{price.care}}": money(config.prices.care.amount)
};

function applyScalars(text) {
  let next = text;
  for (const [token, value] of Object.entries(scalarTokens)) {
    next = next.replaceAll(token, escapeHtml(value));
  }
  return next;
}

function inline(text) {
  const source = applyScalars(text);
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let html = "";
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    html += match.index > last ? source.slice(last, match.index) : "";
    const href = match[2];
    if (!/^(\/|mailto:|https:\/\/(www\.)?(autodetailingsites\.com|seiautodetailing\.com))/.test(href)) {
      throw new Error(`Link not allowed in FAQ copy: ${href}`);
    }
    html += `<a href="${escapeHtml(href)}">${match[1]}</a>`;
    last = match.index + match[0].length;
  }
  html += source.slice(last);
  return html;
}

function plainAnswer(text) {
  return applyScalars(text).replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
}

function answerHtml(text) {
  return text
    .split(/\n\n/)
    .map((part) => `<p>${inline(part)}</p>`)
    .join("");
}

function renderFaqs(spec) {
  const items = spec === "all"
    ? faqs.filter((item) => item.group === "main")
    : spec.split(",").map((id) => {
        const item = faqById.get(id.trim());
        if (!item) throw new Error(`Unknown FAQ id: ${id}`);
        return item;
      });

  const blocks = items.map((item) => {
    return `<details open>
      <summary>${escapeHtml(item.q)}</summary>
      ${answerHtml(item.a)}
    </details>`;
  }).join("\n");

  return {
    html: `<div class="faq-list">${blocks}</div>`,
    items
  };
}

function packageBoard() {
  const care = money(config.prices.care.amount);
  const cards = ["starter", "pro", "premium"].map((key, index) => {
    const item = config.prices[key];
    const raised = key === "pro" ? " board-raised" : "";
    const badge = key === "pro" ? `<p class="recommend">Recommended</p>` : "";
    const list = item.includes.map((line) => `<li>${escapeHtml(line)}</li>`).join("");
    const num = String(index + 1).padStart(2, "0");
    return `<article class="board${raised}" id="${item.id}">
      <p class="mono-label">${num} / ${escapeHtml(item.name)}</p>
      ${badge}
      <h2>${escapeHtml(item.name)}</h2>
      <p class="board-for">${escapeHtml(item.for)}</p>
      <p class="board-price">${money(item.amount)}</p>
      <p class="board-care">+ ${care}/mo care</p>
      <ul>${list}</ul>
      <p class="board-action"><a class="button" href="/contact/?package=${item.id}">Request ${escapeHtml(item.name)}</a></p>
    </article>`;
  }).join("\n");
  return `<div class="menu-board">${cards}</div>
    <p class="care-note">Care is optional. The price above it is the full build. Add care only if you want it.</p>`;
}

function priceBand() {
  return packageBoard();
}

function pricingSections() {
  return packageBoard();
}

function quoteForm(location) {
  return `<form class="form" name="website-review" method="POST" action="/thank-you/" data-netlify="true" netlify-honeypot="company_website">
    <input type="hidden" name="form-name" value="website-review">
    <input type="hidden" name="form-location" value="${escapeHtml(location)}">
    <input type="hidden" name="subject" value="New quote request from autodetailingsites.com">
    <p class="hp" aria-hidden="true">
      <label>Company website <input name="company_website" tabindex="-1" autocomplete="off" maxlength="200"></label>
    </p>
    <div class="field">
      <label for="name-${escapeHtml(location)}">Name (required)</label>
      <input id="name-${escapeHtml(location)}" name="name" type="text" autocomplete="name" maxlength="80" required>
    </div>
    <div class="field">
      <label for="business-${escapeHtml(location)}">Business name (required)</label>
      <input id="business-${escapeHtml(location)}" name="business-name" type="text" autocomplete="organization" maxlength="120" required>
    </div>
    <div class="field">
      <label for="email-${escapeHtml(location)}">Email (required)</label>
      <input id="email-${escapeHtml(location)}" name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" required>
    </div>
    <div class="field">
      <label for="website-${escapeHtml(location)}">Current website</label>
      <input id="website-${escapeHtml(location)}" name="website-url" type="url" inputmode="url" autocomplete="url" placeholder="https://" maxlength="200">
      <span class="hint">Optional. Leave blank if you do not have one.</span>
    </div>
    <div class="field">
      <label for="area-${escapeHtml(location)}">Town or service area</label>
      <input id="area-${escapeHtml(location)}" name="service-area" type="text" maxlength="160">
      <span class="hint">Optional. The place you want the site to mention.</span>
    </div>
    <div class="field">
      <label for="package-${escapeHtml(location)}">Package (required)</label>
      <select id="package-${escapeHtml(location)}" name="package" required>
        ${packageOptions()}
      </select>
    </div>
    <label class="check">
      <input type="checkbox" name="care-plan" value="Yes">
      <span>I want to hear about the care plan (${money(config.prices.care.amount)} a month).</span>
    </label>
    <div class="field">
      <label for="phone-${escapeHtml(location)}">Your business phone</label>
      <input id="phone-${escapeHtml(location)}" name="business-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="40">
      <span class="hint">Optional. Only if you want this number on your site for your customers. We do not use it to call you about the project.</span>
    </div>
    <div class="field">
      <label for="message-${escapeHtml(location)}">Anything we should know?</label>
      <textarea id="message-${escapeHtml(location)}" name="improvement-message" rows="4" maxlength="1000"></textarea>
      <span class="hint">Optional. 1,000 characters at most.</span>
    </div>
    <button class="button" type="submit">Send the quote request</button>
    <p class="form-note">We use this to reply about your site. We do not sell the form data. Read the <a href="/privacy/">privacy policy</a>.</p>
  </form>`;
}

function compareTable() {
  const head = `<thead><tr><th scope="col">Included</th><th scope="col">Starter</th><th scope="col">Pro</th><th scope="col">Premium</th></tr></thead>`;
  const body = config.compare.map((row) => {
    const cells = row.slice(1).map((value) => {
      const cls = value === "No" ? ` class="cell-no"` : "";
      return `<td${cls}>${escapeHtml(value)}</td>`;
    }).join("");
    return `<tr><th scope="row">${escapeHtml(row[0])}</th>${cells}</tr>`;
  }).join("");
  return `<div class="table-wrap"><table class="compare">${head}<tbody>${body}</tbody></table></div>`;
}

function packageOptions() {
  const options = ["starter", "pro", "premium"].map((key) => {
    const item = config.prices[key];
    const label = `${item.name}, ${money(item.amount)}`;
    return `<option value="${escapeHtml(item.name)}">${escapeHtml(label)}</option>`;
  }).join("");
  return `<option value="">Choose a package</option>${options}<option value="Not sure">Not sure yet</option>`;
}

function crumbsHtml(list) {
  if (!list?.length) return "";
  const items = list.map((crumb, index) => {
    if (index === list.length - 1) {
      return `<li><span aria-current="page">${escapeHtml(crumb.label)}</span></li>`;
    }
    return `<li><a href="${escapeHtml(crumb.href)}">${escapeHtml(crumb.label)}</a></li>`;
  }).join("");
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items}</ol></nav>`;
}

function navHtml(currentPath) {
  const links = config.nav.map((item) => {
    const current = currentPath === item.href || (item.href !== "/" && currentPath.startsWith(item.href));
    const aria = current ? ` aria-current="page"` : "";
    return `<a href="${item.href}"${aria}>${escapeHtml(item.label)}</a>`;
  }).join("");
  const quoteCurrent = currentPath === "/contact/" ? ` aria-current="page"` : "";
  return `${links}<a class="nav-quote" href="/contact/"${quoteCurrent}>Request a quote</a>`;
}

function footerHtml() {
  const pages = [
    { href: "/pricing/", label: "Pricing" },
    { href: "/examples/", label: "Examples" },
    { href: "/how-it-works/", label: "How it works" },
    { href: "/faq/", label: "FAQ" },
    { href: "/mobile-detailing-websites/", label: "Mobile detailing" },
    { href: "/best-website-for-auto-detailers/", label: "Builders compared" },
    { href: "/contact/", label: "Request a quote" },
    { href: "/privacy/", label: "Privacy" },
    { href: "/terms/", label: "Terms" }
  ];
  const pageLinks = pages.map((item) => `<li><a href="${item.href}">${escapeHtml(item.label)}</a></li>`).join("");
  const guideLinks = config.guides.map((item) => `<li><a href="${item.href}">${escapeHtml(item.label)}</a></li>`).join("");
  return `<footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <a class="brand" href="/"><span class="brand-mark" aria-hidden="true"></span>${escapeHtml(config.brand)}</a>
        <p class="footer-blurb">Websites for auto detailers. A small studio. You can reach us by email or the quote form.</p>
        <p><a href="mailto:${escapeHtml(config.email)}">${escapeHtml(config.email)}</a></p>
        <p><a href="${escapeHtml(config.instagram)}" target="_blank" rel="noopener noreferrer">Instagram</a></p>
      </div>
      <div>
        <p class="footer-label">Pages</p>
        <ul>${pageLinks}</ul>
      </div>
      <div>
        <p class="footer-label">Guides</p>
        <ul>${guideLinks}</ul>
      </div>
    </div>
    <div class="wrap footer-base">
      <p>&copy; ${config.year} ${escapeHtml(config.brand)}</p>
      <p><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a></p>
    </div>
  </footer>`;
}

function closeHtml() {
  return `<section class="close" id="contact">
    <div class="wrap close-grid">
      <div>
        <p class="mono-label">07 / NEXT</p>
        <h2>Tell us which package fits.</h2>
        <p>If you are not sure, say so. We reply by email.</p>
        <p><a class="text-link" href="mailto:${escapeHtml(config.email)}">${escapeHtml(config.email)}</a></p>
      </div>
      ${quoteForm("close")}
    </div>
  </section>`;
}

function offerCatalog() {
  const buildOffers = ["starter", "pro", "premium"].map((key) => {
    const item = config.prices[key];
    return {
      "@type": "Offer",
      "@id": `${config.domain}/pricing/#${item.id}`,
      name: item.name,
      description: `${item.for} ${item.includes.join(". ")}.`,
      price: String(item.amount),
      priceCurrency: "USD",
      url: `${config.domain}/pricing/#${item.id}`,
      availability: "https://schema.org/InStock"
    };
  });
  const care = config.prices.care;
  buildOffers.push({
    "@type": "Offer",
    "@id": `${config.domain}/pricing/#care`,
    name: care.name,
    description: `Optional monthly plan. ${care.includes.join(", ")}.`,
    url: `${config.domain}/pricing/#care`,
    priceCurrency: "USD",
    price: String(care.amount),
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: String(care.amount),
      priceCurrency: "USD",
      unitText: "month",
      referenceQuantity: {
        "@type": "QuantitativeValue",
        value: 1,
        unitCode: "MON"
      }
    },
    availability: "https://schema.org/InStock"
  });
  return {
    "@type": "OfferCatalog",
    "@id": `${config.domain}/pricing/#catalog`,
    name: "Detailing website packages",
    itemListElement: buildOffers
  };
}

function schemaFor(meta, faqItems) {
  const canonical = meta.path === "/" ? `${config.domain}/` : `${config.domain}${meta.path}`;
  const business = {
    "@type": ["Organization", "ProfessionalService"],
    "@id": `${config.domain}/#business`,
    name: config.brand,
    url: `${config.domain}/`,
    email: config.email,
    image: `${config.domain}/og-image.jpg`,
    logo: {
      "@type": "ImageObject",
      url: `${config.domain}/icon-512.png`
    },
    description: "Auto Detailing Sites is a small studio that builds websites for mobile detailers and detailing shops in the United States.",
    areaServed: {
      "@type": "Country",
      name: "United States"
    },
    priceRange: `${money(config.prices.starter.amount)}-${money(config.prices.premium.amount)}`,
    sameAs: [config.instagram],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "quotes",
      email: config.email,
      availableLanguage: "English",
      areaServed: "US"
    }
  };
  if (meta.offers) business.hasOfferCatalog = offerCatalog();

  const graph = [
    business,
    {
      "@type": "WebSite",
      "@id": `${config.domain}/#website`,
      url: `${config.domain}/`,
      name: config.brand,
      description: "Websites for auto detailers, with prices listed on the page.",
      publisher: { "@id": `${config.domain}/#business` },
      inLanguage: "en-US"
    },
    {
      "@type": meta.article ? ["WebPage", "Article"] : "WebPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name: meta.title,
      headline: meta.headline || meta.title,
      description: meta.description,
      isPartOf: { "@id": `${config.domain}/#website` },
      about: { "@id": `${config.domain}/#business` },
      inLanguage: "en-US",
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${config.domain}/og-image.jpg`
      },
      datePublished: meta.article ? config.updated : undefined,
      dateModified: meta.article ? config.updated : undefined,
      author: meta.article ? { "@id": `${config.domain}/#business` } : undefined,
      publisher: meta.article ? { "@id": `${config.domain}/#business` } : undefined
    }
  ];

  if (meta.crumbs?.length) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${canonical}#breadcrumb`,
      itemListElement: meta.crumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.label,
        item: `${config.domain}${crumb.href || meta.path}`
      }))
    });
  }

  if (faqItems?.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${canonical}#faq`,
      mainEntity: faqItems.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: plainAnswer(item.a)
        }
      }))
    });
  }

  const clean = JSON.parse(JSON.stringify(graph));
  return JSON.stringify({ "@context": "https://schema.org", "@graph": clean }).replaceAll("<", "\\u003c");
}

function shell({ meta, body, schema, faqNote }) {
  const canonical = meta.path === "/" ? `${config.domain}/` : `${config.domain}${meta.path}`;
  const ogAlt = `${config.brand}. Websites for auto detailers. Prices ${money(config.prices.starter.amount)}, ${money(config.prices.pro.amount)}, and ${money(config.prices.premium.amount)}.`;
  const robots = meta.robots || "index, follow";
  const ogType = meta.article ? "article" : "website";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}">
    <link rel="canonical" href="${canonical}">
    <meta name="robots" content="${escapeHtml(robots)}">
    <meta name="theme-color" content="#0E1013">
    <meta property="og:type" content="${ogType}">
    <meta property="og:site_name" content="${escapeHtml(config.brand)}">
    <meta property="og:locale" content="en_US">
    <meta property="og:url" content="${canonical}">
    <meta property="og:title" content="${escapeHtml(meta.title)}">
    <meta property="og:description" content="${escapeHtml(meta.description)}">
    <meta property="og:image" content="${config.domain}/og-image.jpg">
    <meta property="og:image:secure_url" content="${config.domain}/og-image.jpg">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${escapeHtml(ogAlt)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(meta.title)}">
    <meta name="twitter:description" content="${escapeHtml(meta.description)}">
    <meta name="twitter:image" content="${config.domain}/og-image.jpg">
    <meta name="twitter:image:alt" content="${escapeHtml(ogAlt)}">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="manifest" href="/site.webmanifest">
    <link rel="preload" href="/fonts/unbounded.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/fonts/inter-tight.woff2" as="font" type="font/woff2" crossorigin>
    ${meta.extraHead || ""}
    <link rel="stylesheet" href="/styles.css?v=20261215">
    <script type="application/ld+json">${schema}</script>
  </head>
  <body>
    <a class="skip" href="#content">Skip to content</a>
    <header class="mast">
      <div class="wrap mast-inner">
        <a class="brand" href="/" aria-label="${escapeHtml(config.brand)} home"><span class="brand-mark" aria-hidden="true"></span>${escapeHtml(config.brand)}</a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-nav-toggle>Menu</button>
        <nav id="site-nav" class="nav" aria-label="Primary" data-nav>
          ${navHtml(meta.path)}
        </nav>
      </div>
    </header>
    <main id="content">
      ${body}
      ${meta.cta ? closeHtml() : ""}
    </main>
    ${footerHtml()}
    <script src="/script.js" defer></script>
  </body>
</html>
${faqNote || ""}`;
}

function outputPath(urlPath) {
  if (urlPath.endsWith(".html")) return join(dist, urlPath);
  if (urlPath === "/") return join(dist, "index.html");
  return join(dist, urlPath.replace(/^\//, ""), "index.html");
}

function loadPages() {
  const dir = join(root, "src/pages");
  return readdirSync(dir)
    .filter((name) => name.endsWith(".html"))
    .map((name) => {
      const raw = readFileSync(join(dir, name), "utf8");
      const match = raw.match(/<template data-page>([\s\S]*?)<\/template>/);
      if (!match) throw new Error(`${name} is missing page metadata`);
      const meta = JSON.parse(match[1]);
      let body = raw.replace(match[0], "").trim();
      let faqItems = [];
      body = body.replace(/\{\{faq:([^}]+)\}\}/g, (_, spec) => {
        const rendered = renderFaqs(spec.trim());
        faqItems = faqItems.concat(rendered.items);
        return rendered.html;
      });
      body = body.replaceAll("{{price-band}}", priceBand());
      body = body.replaceAll("{{pricing-sections}}", pricingSections());
      body = body.replaceAll("{{quote-form}}", quoteForm(meta.path === "/contact/" ? "contact" : "page"));
      body = body.replaceAll("{{compare-table}}", compareTable());
      body = body.replaceAll("{{package-options}}", packageOptions());
      body = body.replaceAll("{{crumbs}}", crumbsHtml(meta.crumbs));
      body = applyScalars(body);
      return { meta, body, faqItems, file: name };
    })
    .sort((a, b) => a.meta.order - b.meta.order);
}

function writeSitemap(pages) {
  const urls = pages
    .filter((page) => page.meta.sitemap !== false)
    .map((page) => {
      const loc = page.meta.path === "/" ? `${config.domain}/` : `${config.domain}${page.meta.path}`;
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${config.updated}</lastmod>\n  </url>`;
    })
    .join("\n");
  writeFileSync(
    join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
  writeFileSync(
    join(dist, "robots.txt"),
    `User-agent: *\nAllow: /\nDisallow: /thank-you/\n\nSitemap: ${config.domain}/sitemap.xml\n`
  );
}

function writeManifest() {
  const manifest = {
    name: config.brand,
    short_name: "Detailing Sites",
    start_url: "/",
    display: "standalone",
    background_color: "#0E1013",
    theme_color: "#0E1013",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }
    ]
  };
  writeFileSync(join(dist, "site.webmanifest"), JSON.stringify(manifest, null, 2) + "\n");
}

function validate(pages) {
  const titles = new Set();
  const descriptions = new Set();
  const banned = /kevin|goncalo|gonçalo|windermere|gmail\.com|elevate|seamless|in today's digital age|call us|\$1,500|\$1500|\$750/i;
  const emdash = /\u2014/;
  for (const page of pages) {
    const html = readFileSync(outputPath(page.meta.path), "utf8");
    if (banned.test(html)) {
      const hit = html.match(banned);
      throw new Error(`Banned text in ${page.meta.path}: ${hit?.[0]}`);
    }
    if (emdash.test(html)) throw new Error(`Em dash found in ${page.meta.path}`);
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]*)">/)?.[1];
    const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
    if (!title || !description || !canonical) throw new Error(`Missing meta on ${page.meta.path}`);
    if (titles.has(title)) throw new Error(`Duplicate title: ${title}`);
    if (descriptions.has(description)) throw new Error(`Duplicate description: ${description}`);
    titles.add(title);
    descriptions.add(description);
    const expected = page.meta.path === "/" ? `${config.domain}/` : `${config.domain}${page.meta.path}`;
    if (canonical !== expected) throw new Error(`Canonical mismatch for ${page.meta.path}: ${canonical}`);
    const jsonMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (!jsonMatch) throw new Error(`Missing schema on ${page.meta.path}`);
    const data = JSON.parse(jsonMatch[1]);
    if (!data["@graph"]?.length) throw new Error(`Schema graph empty on ${page.meta.path}`);
    const types = data["@graph"].map((node) => node["@type"]).flat();
    if (!types.includes("Organization") || !types.includes("ProfessionalService")) {
      throw new Error(`Missing organization schema on ${page.meta.path}`);
    }
    if (page.faqItems.length && !types.includes("FAQPage")) {
      throw new Error(`Missing FAQ schema on ${page.meta.path}`);
    }
    if (page.meta.sitemap !== false && !readFileSync(join(dist, "sitemap.xml"), "utf8").includes(expected)) {
      throw new Error(`Sitemap missing ${expected}`);
    }
    if (description.length > 170) console.warn(`Long description (${description.length}) ${page.meta.path}`);
    if (title.length > 65) console.warn(`Long title (${title.length}) ${page.meta.path}`);
  }
  const sitemap = readFileSync(join(dist, "sitemap.xml"), "utf8");
  if (!sitemap.includes(`${money(config.prices.starter.amount)}`) && !readFileSync(join(dist, "index.html"), "utf8").includes(money(config.prices.starter.amount))) {
    throw new Error("Starter price missing from home page");
  }
  const home = readFileSync(join(dist, "index.html"), "utf8");
  for (const amount of [399, 799, 1199, 49]) {
    if (!home.includes(money(amount)) && amount !== 49) throw new Error(`Missing ${money(amount)} on home`);
  }
  const pricing = readFileSync(join(dist, "pricing/index.html"), "utf8");
  for (const amount of [399, 799, 1199, 49]) {
    if (!pricing.includes(money(amount))) throw new Error(`Missing ${money(amount)} on pricing`);
  }
  if (sitemap.includes("/thank-you/")) throw new Error("Thank-you page should not be in the sitemap");
  console.log(`Built ${pages.length} pages.`);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, "public"), dist, { recursive: true });
cpSync(join(root, "assets"), join(dist, "assets"), { recursive: true });
cpSync(join(root, "src/styles.css"), join(dist, "styles.css"));
cpSync(join(root, "src/script.js"), join(dist, "script.js"));

const pages = loadPages();
for (const page of pages) {
  const schema = schemaFor(page.meta, page.faqItems);
  const html = shell({ meta: page.meta, body: page.body, schema });
  const dest = outputPath(page.meta.path);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, html);
}

writeSitemap(pages);
writeManifest();
validate(pages);
