// Download buttons point at the newest release's files; the main button picks
// the visitor's system. Without a release (or without GitHub's API), every
// button keeps its link to the releases page.

const REPO = "vistivka/vistivka";
const RELEASES = `https://github.com/${REPO}/releases`;

// File names as the release workflow builds them.
const FILES = {
  windows: /_x64-setup\.exe$/,
  macos: /\.dmg$/,
  deb: /_amd64\.deb$/,
  rpm: /\.x86_64\.rpm$/,
  appimage: /_amd64\.AppImage$/,
};

const SYSTEMS = { windows: "Windows", macos: "macOS", linux: "Linux" };

function system() {
  const ua = navigator.userAgent;
  const platform = (navigator.userAgentData?.platform || navigator.platform || ua).toLowerCase();
  if (/android|iphone|ipad/i.test(ua)) return null;
  if (platform.includes("win")) return "windows";
  if (platform.includes("mac")) return "macos";
  if (platform.includes("linux")) return "linux";
  return null;
}

/** The latest release; null when there is none yet, undefined when GitHub did not answer. */
async function latestRelease() {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (r.status === 404) return null;
    return r.ok ? await r.json() : undefined;
  } catch {
    return undefined;
  }
}

function megabytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function main() {
  const os = system();
  const mainButton = document.getElementById("download-main");
  const note = document.getElementById("download-note");
  if (os) document.getElementById(os)?.classList.add("yours");

  const release = await latestRelease();
  if (release === null) {
    note.textContent = "The first version is on its way. Watch the repository on GitHub to hear when it is out.";
    mainButton.href = `https://github.com/${REPO}`;
    mainButton.textContent = "Watch on GitHub";
    document.getElementById("source-main").hidden = true;
    document.getElementById("release-line").textContent =
      "The first version is on its way: the files will be here as soon as it is out.";
    return;
  }
  if (!release) return;

  const version = release.tag_name.replace(/^v/, "");
  const asset = (kind) => release.assets.find((a) => FILES[kind].test(a.name));

  for (const link of document.querySelectorAll("[data-file]")) {
    const file = asset(link.dataset.file);
    if (!file) continue;
    link.href = file.browser_download_url;
    link.title = `${file.name}, ${megabytes(file.size)}`;
  }

  const line = document.getElementById("release-line");
  line.textContent = `Version ${version}. `;
  const notes = Object.assign(document.createElement("a"), {
    href: release.html_url,
    textContent: "What's new",
  });
  const all = Object.assign(document.createElement("a"), { href: RELEASES, textContent: "all versions" });
  line.append(notes, " · ", all);

  note.textContent = `Version ${version} · free and open source`;
  if (os === "linux") {
    mainButton.textContent = "Download for Linux";
    mainButton.href = "#linux";
  } else if (os) {
    const file = asset(os);
    mainButton.textContent = `Download for ${SYSTEMS[os]}`;
    mainButton.href = file ? file.browser_download_url : `${RELEASES}/latest`;
  }
}

// ---------- theme ----------
// The page follows the system theme. The button switches to the other one and
// remembers it; switching back to what the system uses forgets the choice, so
// the page follows the system again.

const systemDark = matchMedia("(prefers-color-scheme: dark)");

function currentTheme() {
  return document.documentElement.dataset.theme || (systemDark.matches ? "dark" : "light");
}

function showTheme() {
  const dark = currentTheme() === "dark";
  const button = document.getElementById("theme");
  const label = dark ? "Light theme" : "Dark theme";
  button.setAttribute("aria-label", label);
  button.title = label;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.content = dark ? "#131317" : "#f6f6f8";
  }
}

function switchTheme() {
  const next = currentTheme() === "dark" ? "light" : "dark";
  const system = systemDark.matches ? "dark" : "light";
  try {
    if (next === system) localStorage.removeItem("theme");
    else localStorage.setItem("theme", next);
  } catch {
    // Storage may be blocked: the choice then lasts until the page is closed.
  }
  if (next === system) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = next;
  showTheme();
}

document.getElementById("theme").addEventListener("click", switchTheme);
systemDark.addEventListener("change", showTheme);
showTheme();

main();
