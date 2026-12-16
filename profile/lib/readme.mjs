function pictureTag(name, alt, width) {
  return (
    `<picture>\n` +
    `    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />\n` +
    `    <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />\n` +
    `    <img alt="${alt}" src="profile/cards/${name}-dark.svg" width="${width}" />\n` +
    `  </picture>`
  );
}

function linkedPicture(href, name, alt, width) {
  return `<a href="${href}">${pictureTag(name, alt, width)}</a>`;
}

export function buildReadme(config) {
  const projects = config.projects ?? [];
  const links = config.links ?? [];

  const projectPairs = [];
  for (let i = 0; i < projects.length; i += 2) {
    const first = projects[i];
    const second = projects[i + 1];
    const row = [
      linkedPicture(first.url, `project-${i + 1}`, `${first.name} repository card`, '49%'),
    ];
    if (second) {
      row.push(
        linkedPicture(second.url, `project-${i + 2}`, `${second.name} repository card`, '49%'),
      );
    }
    projectPairs.push(`<p align="center">\n  ${row.join('\n  ')}\n</p>`);
  }

  const linkRow = links
    .map((l, idx) => linkedPicture(l.url, `link-${idx + 1}`, `${l.label} link`, '23%'))
    .join('\n  ');

  return [
    `<p align="center">\n  ${pictureTag('header', `${config.name} — Header`, '100%')}\n</p>`,
    `<p align="center">\n  ${linkRow}\n</p>`,
    `<p align="center">\n  ${pictureTag('about', `${config.name} — About git log`, '100%')}\n</p>`,
    `<p align="center">\n  ${pictureTag('experience', `${config.name} — Internship Experience`, '100%')}\n</p>`,
    `<p align="center">\n  ${pictureTag('stack', `${config.name} — Tech Stack`, '100%')}\n</p>`,
    `<p align="center">\n  ${pictureTag('stats', `${config.name} — GitHub Stats`, '49%')}\n  ${pictureTag('languages', `${config.name} — Top Languages`, '49%')}\n</p>`,
    `<p align="center">\n  ${pictureTag('contrib-total', `${config.name} — Total Contributions`, '23%')}\n  ${pictureTag('contrib-commits', `${config.name} — Total Commits`, '23%')}\n  ${pictureTag('contrib-current', `${config.name} — Current Streak`, '23%')}\n  ${pictureTag('contrib-longest', `${config.name} — Longest Streak`, '23%')}\n</p>`,
    `<p align="center">\n  ${pictureTag('streak', `${config.name} — Contribution Graph`, '100%')}\n</p>`,
    `<p align="center">\n  ${pictureTag('projects-heading', `${config.name} — Featured Projects`, '100%')}\n</p>`,
    ...projectPairs,
    '',
  ].join('\n\n');
}
