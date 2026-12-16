import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUT_PATH = path.join(__dirname, 'data', 'github.json');

const GRAPHQL_QUERY = `
  query ($login: String!, $repoCursor: String) {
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
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(
        first: 100
        after: $repoCursor
        ownerAffiliations: OWNER
        privacy: PUBLIC
        isFork: false
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          description
          url
          stargazerCount
          forkCount
          primaryLanguage {
            name
            color
          }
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

async function graphqlRequest(token, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'madhu967-profile-cards',
    },
    body: JSON.stringify({ query: GRAPHQL_QUERY, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors && json.errors.length > 0) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('No GITHUB_TOKEN set; skipping GitHub GraphQL fetch (renderer will use existing data or sample data).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;
  if (!username) {
    throw new Error('Missing "username" in profile/config.json');
  }

  let cursor = null;
  let userSnapshot = null;
  const repoNodes = [];

  do {
    const data = await graphqlRequest(token, { login: username, repoCursor: cursor });
    const user = data?.user;
    if (!user) {
      throw new Error(`GitHub user "${username}" not found`);
    }
    if (!userSnapshot) {
      userSnapshot = user;
    }
    repoNodes.push(...(user.repositories?.nodes ?? []));
    const pageInfo = user.repositories?.pageInfo;
    cursor = pageInfo?.hasNextPage ? pageInfo.endCursor : null;
  } while (cursor);

  const langMap = new Map();
  let totalStars = 0;

  for (const repo of repoNodes) {
    totalStars += repo.stargazerCount ?? 0;
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      if (!name) continue;
      const existing = langMap.get(name) ?? {
        name,
        color: edge.node.color || '#8b949e',
        size: 0,
      };
      existing.size += edge.size ?? 0;
      if (edge.node.color) existing.color = edge.node.color;
      langMap.set(name, existing);
    }
  }

  const languages = [...langMap.values()].sort((a, b) => b.size - a.size);
  const contrib = userSnapshot.contributionsCollection;
  const calendar = contrib.contributionCalendar;

  const output = {
    fetchedAt: new Date().toISOString(),
    username: userSnapshot.login,
    name: userSnapshot.name,
    stats: {
      commits: contrib.totalCommitContributions ?? 0,
      pullRequests: Math.max(
        contrib.totalPullRequestContributions ?? 0,
        userSnapshot.pullRequests?.totalCount ?? 0,
      ),
      issues: Math.max(
        contrib.totalIssueContributions ?? 0,
        userSnapshot.issues?.totalCount ?? 0,
      ),
      stars: totalStars,
      repos: userSnapshot.repositories?.totalCount ?? repoNodes.length,
      followers: userSnapshot.followers?.totalCount ?? 0,
      totalContributions: calendar?.totalContributions ?? 0,
    },
    calendar: {
      totalContributions: calendar?.totalContributions ?? 0,
      weeks: calendar?.weeks ?? [],
    },
    languages,
    repositories: repoNodes.map((r) => ({
      name: r.name,
      description: r.description,
      url: r.url,
      stars: r.stargazerCount,
      forks: r.forkCount,
      primaryLanguage: r.primaryLanguage,
    })),
  };

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`Saved GitHub data for ${username} to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
