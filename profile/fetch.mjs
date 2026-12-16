import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUTPUT_PATH = path.join(DATA_DIR, "github.json");
const GRAPHQL_URL = "https://api.github.com/graphql";

async function graphqlRequest(token, query, variables = {}) {
  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "dasunjlk-profile-cards",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors && json.errors.length > 0) {
    const msg = json.errors.map((e) => e.message).join("; ");
    throw new Error(`GitHub GraphQL error: ${msg}`);
  }
  return json.data;
}

const USER_QUERY = `
query($login: String!, $cursor: String) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    pullRequests(states: [OPEN, CLOSED, MERGED]) {
      totalCount
    }
    issues(states: [OPEN, CLOSED]) {
      totalCount
    }
    contributionsCollection {
      contributionYears
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
            weekday
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
      after: $cursor
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        stargazerCount
        forkCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

const REPOS_PAGE_QUERY = `
query($login: String!, $cursor: String) {
  user(login: $login) {
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
      after: $cursor
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        stargazerCount
        forkCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

async function fetchYearlyCommitTotals(token, login, years) {
  if (!Array.isArray(years) || years.length === 0) return null;
  const aliases = years.map((year, idx) => {
    const from = `${year}-01-01T00:00:00Z`;
    const to = `${year}-12-31T23:59:59Z`;
    return `y${idx}: contributionsCollection(from: "${from}", to: "${to}") { totalCommitContributions }`;
  });

  const query = `
    query($login: String!) {
      user(login: $login) {
        ${aliases.join("\n        ")}
      }
    }
  `;

  const data = await graphqlRequest(token, query, { login });
  if (!data?.user) return null;

  let sum = 0;
  for (let idx = 0; idx < years.length; idx++) {
    sum += data.user[`y${idx}`]?.totalCommitContributions ?? 0;
  }
  return sum;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("No GITHUB_TOKEN found; skipping GitHub API fetch (cards will use sample data).");
    process.exit(0);
  }

  const rawConfig = await fs.readFile(CONFIG_PATH, "utf8");
  const config = JSON.parse(rawConfig);
  const login = config.username?.trim();
  if (!login || login === "[USERNAME]") {
    console.log("No valid username configured in profile/config.json; skipping fetch.");
    process.exit(0);
  }

  console.log(`Fetching public GitHub GraphQL data for @${login}...`);
  const firstData = await graphqlRequest(token, USER_QUERY, { login, cursor: null });
  const user = firstData?.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" not found.`);
  }

  const repoNodes = [...(user.repositories?.nodes ?? [])];
  let pageInfo = user.repositories?.pageInfo;

  while (pageInfo?.hasNextPage && pageInfo?.endCursor) {
    const pageData = await graphqlRequest(token, REPOS_PAGE_QUERY, {
      login,
      cursor: pageInfo.endCursor,
    });
    const nextRepos = pageData?.user?.repositories;
    if (!nextRepos) break;
    repoNodes.push(...(nextRepos.nodes ?? []));
    pageInfo = nextRepos.pageInfo;
  }

  const years = user.contributionsCollection?.contributionYears ?? [];
  let totalCommitsAllTime = user.contributionsCollection?.totalCommitContributions ?? 0;
  if (years.length > 0) {
    try {
      const yearlySum = await fetchYearlyCommitTotals(token, login, years);
      if (typeof yearlySum === "number") {
        totalCommitsAllTime = yearlySum;
      }
    } catch (err) {
      console.warn(`Warning: could not fetch multi-year commit totals (${err.message}); using trailing year count.`);
    }
  }

  let totalStars = 0;
  const languageMap = new Map();

  for (const repo of repoNodes) {
    totalStars += repo.stargazerCount ?? 0;
    const edges = repo.languages?.edges ?? [];
    for (const edge of edges) {
      const name = edge?.node?.name;
      const size = edge?.size ?? 0;
      const color = edge?.node?.color ?? "#8b949e";
      if (!name || size <= 0) continue;
      const existing = languageMap.get(name);
      if (existing) {
        existing.size += size;
      } else {
        languageMap.set(name, { name, size, color });
      }
    }
  }

  const totalLanguageBytes = Array.from(languageMap.values()).reduce((acc, item) => acc + item.size, 0);
  const languages = Array.from(languageMap.values())
    .sort((a, b) => b.size - a.size)
    .map((item) => ({
      name: item.name,
      size: item.size,
      color: item.color,
      percentage: totalLanguageBytes > 0 ? Number(((item.size / totalLanguageBytes) * 100).toFixed(2)) : 0,
    }));

  const calendar = user.contributionsCollection?.contributionCalendar ?? {
    totalContributions: 0,
    weeks: [],
  };

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    name: user.name ?? config.header?.name ?? user.login,
    stats: {
      commits: totalCommitsAllTime,
      yearCommits: user.contributionsCollection?.totalCommitContributions ?? 0,
      prs: user.pullRequests?.totalCount ?? user.contributionsCollection?.totalPullRequestContributions ?? 0,
      issues: user.issues?.totalCount ?? user.contributionsCollection?.totalIssueContributions ?? 0,
      stars: totalStars,
      repos: user.repositories?.totalCount ?? repoNodes.length,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    totalLanguageBytes,
    contributionCalendar: calendar,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`Saved GitHub data to ${path.relative(ROOT_DIR, OUTPUT_PATH)}`);
}

main().catch((err) => {
  console.error(`Failed to fetch GitHub data: ${err.message}`);
  process.exit(1);
});
