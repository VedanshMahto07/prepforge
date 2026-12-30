/**
 * Fetches public GitHub repository metadata, README excerpt, and dependencies
 * using the unauthenticated GitHub REST API for project-specific interview grilling.
 */
export function parseGitHubRepoInput(input) {
  const raw = String(input || "").trim();
  if (!raw) return null;

  // Accept "owner/repo" or full GitHub URLs
  const urlMatch = raw.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i
  );
  const shortMatch = raw.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  const match = urlMatch || shortMatch;
  if (!match) return null;

  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, "").replace(/\/$/, "");
  return { owner, repo };
}

export async function fetchGitHubRepoContext(repoInput) {
  const parsed = parseGitHubRepoInput(repoInput);
  if (!parsed) {
    throw new Error(
      "Enter a valid public GitHub repository URL (e.g. https://github.com/owner/repo)."
    );
  }

  const { owner, repo } = parsed;
  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (repoRes.status === 404) {
    throw new Error("Repository not found or private. Use a public GitHub repo.");
  }
  if (!repoRes.ok) {
    throw new Error(`GitHub API returned ${repoRes.status}. Try again shortly.`);
  }

  const repoData = await repoRes.json();
  const branch = repoData.default_branch || "main";

  const [readmeRes, pkgRes, langRes] = await Promise.allSettled([
    fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/README.md`),
    fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/package.json`),
    fetch(`https://api.github.com/repos/${owner}/${repo}/languages`),
  ]);

  let readmeExcerpt = "";
  if (readmeRes.status === "fulfilled" && readmeRes.value.ok) {
    const text = await readmeRes.value.text();
    readmeExcerpt = text.replace(/\s+/g, " ").trim().slice(0, 1800);
  }

  let dependencies = [];
  if (pkgRes.status === "fulfilled" && pkgRes.value.ok) {
    try {
      const pkg = await pkgRes.value.json();
      dependencies = [
        ...Object.keys(pkg.dependencies || {}),
        ...Object.keys(pkg.devDependencies || {}),
      ].slice(0, 18);
    } catch {
      dependencies = [];
    }
  }

  let languages = [];
  if (langRes.status === "fulfilled" && langRes.value.ok) {
    try {
      const langMap = await langRes.value.json();
      languages = Object.keys(langMap).slice(0, 6);
    } catch {
      languages = [];
    }
  }

  return {
    fullName: repoData.full_name || `${owner}/${repo}`,
    description: repoData.description || "No description provided.",
    stars: repoData.stargazers_count ?? 0,
    primaryLanguage: repoData.language || languages[0] || "Unknown",
    languages,
    topics: Array.isArray(repoData.topics) ? repoData.topics.slice(0, 8) : [],
    dependencies,
    readmeExcerpt,
    htmlUrl: repoData.html_url || `https://github.com/${owner}/${repo}`,
  };
}
