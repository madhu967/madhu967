import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getContributionMetrics,
  renderAboutCard,
  renderContributionMetricCard,
  renderExperienceCard,
  renderHeaderCard,
  renderLanguagesCard,
  renderLinkCard,
  renderProjectCard,
  renderProjectsHeadingCard,
  renderStackCard,
  renderStatsCard,
  renderStreakCard,
} from './lib/cards.mjs';
import { loadProfileData } from './lib/data.mjs';
import { buildPortraitGrid } from './lib/portrait.mjs';
import { buildReadme } from './lib/readme.mjs';
import { getTheme } from './lib/theme.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(__dirname, 'cards');

async function main() {
  const config = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf8'));
  const data = await loadProfileData(__dirname, config);
  const portrait = await buildPortraitGrid(REPO_ROOT, config);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const jobs = [];
  for (const mode of ['light', 'dark']) {
    const theme = getTheme(config, mode);
    jobs.push({ file: `header-${mode}.svg`, promise: renderHeaderCard(config, theme, portrait) });
    jobs.push({ file: `about-${mode}.svg`, promise: renderAboutCard(config, theme) });
    jobs.push({ file: `experience-${mode}.svg`, promise: renderExperienceCard(config, theme) });
    jobs.push({ file: `stack-${mode}.svg`, promise: renderStackCard(config, theme) });
    jobs.push({ file: `stats-${mode}.svg`, promise: renderStatsCard(config, theme, data) });
    jobs.push({ file: `languages-${mode}.svg`, promise: renderLanguagesCard(config, theme, data) });
    const metrics = getContributionMetrics(data);
    metrics.forEach((metric) => {
      jobs.push({
        file: `${metric.id}-${mode}.svg`,
        promise: renderContributionMetricCard(config, theme, metric, data.isSample),
      });
    });
    jobs.push({ file: `streak-${mode}.svg`, promise: renderStreakCard(config, theme, data) });
    jobs.push({ file: `projects-heading-${mode}.svg`, promise: renderProjectsHeadingCard(config, theme) });

    (config.projects ?? []).forEach((project, idx) => {
      jobs.push({
        file: `project-${idx + 1}-${mode}.svg`,
        promise: renderProjectCard(config, theme, project, idx),
      });
    });

    (config.links ?? []).forEach((link, idx) => {
      jobs.push({
        file: `link-${idx + 1}-${mode}.svg`,
        promise: renderLinkCard(config, theme, link),
      });
    });
  }

  const results = await Promise.all(
    jobs.map(async (job) => ({ file: job.file, svg: await job.promise })),
  );

  await Promise.all(
    results.map(({ file, svg }) => fs.writeFile(path.join(CARDS_DIR, file), svg, 'utf8')),
  );

  const hashes = {};
  for (const { file, svg } of results) {
    hashes[file] = crypto.createHash('sha256').update(svg).digest('hex').slice(0, 8);
  }

  const readme = buildReadme(config, hashes);
  await fs.writeFile(path.join(REPO_ROOT, 'README.md'), readme, 'utf8');

  console.log(
    `Rendered ${results.length} SVG cards to profile/cards/ and wrote README.md` +
      (data.isSample ? ' (using sample data).' : ' (using fetched GitHub data).'),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
