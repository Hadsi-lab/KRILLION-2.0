#!/usr/bin/env node
/*
 * Usage: node tools/build.js
 * Bundles index.html, its stylesheet and scripts into one self-contained file:
 * dist/snuffleupagus-songs.html (works when opened directly or hosted anywhere).
 * Also writes the GitHub Pages site to docs/ (index.html, icons, manifest).
 */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

let html = read("index.html");
html = html.replace(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/g, (_, href) => `<style>\n${read(href)}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) =>
  `<script>\n/* ${src} */\n${read(src).replace(/<\/script/gi, "<\\/script")}\n</script>`);

// Inline icon files as data URIs so the single file carries its own icon.
html = html.replace(/<link rel="(icon|apple-touch-icon)"([^>]*?)href="([^"]+)"/g, (m, rel, attrs, href) => {
  const type = href.endsWith(".svg") ? "image/svg+xml" : "image/png";
  const data = fs.readFileSync(path.join(root, href)).toString("base64");
  return `<link rel="${rel}"${attrs}href="data:${type};base64,${data}"`;
});

const out = path.join(root, "dist", "snuffleupagus-songs.html");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`Wrote ${path.relative(root, out)} (${(html.length / 1024).toFixed(0)} KB)`);

// GitHub Pages site (Settings -> Pages -> Deploy from a branch -> /docs).
const docs = path.join(root, "docs");
fs.mkdirSync(path.join(docs, "assets"), { recursive: true });
fs.writeFileSync(path.join(docs, "index.html"), html);
fs.writeFileSync(path.join(docs, ".nojekyll"), "");
fs.copyFileSync(path.join(root, "manifest.webmanifest"), path.join(docs, "manifest.webmanifest"));
for (const f of fs.readdirSync(path.join(root, "assets"))) {
  fs.copyFileSync(path.join(root, "assets", f), path.join(docs, "assets", f));
}
console.log("Wrote docs/ (GitHub Pages site)");
