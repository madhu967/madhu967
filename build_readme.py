import base64
import urllib.parse
from pathlib import Path

linkedin_svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#22D3EE">'
    '<path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 '
    '1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 '
    '4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 '
    '1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 '
    '1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 '
    '23.2 0 22.222 0h.003z"/></svg>'
)
b64 = base64.b64encode(linkedin_svg.encode("utf-8")).decode("ascii")
linkedin_logo_param = urllib.parse.quote(f"data:image/svg+xml;base64,{b64}", safe="")

readme = f"""<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/light.svg" />
    <img alt="Ijji Madhu Venkat — profile.sh --live" src="assets/dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <img width="100%" src="https://streak-stats.demolab.com/?user=madhu967&background=0A101F&border=1E293B&stroke=1E293B&ring=22D3EE&fire=10B981&currStreakNum=A78BFA&sideNums=E2E8F0&currStreakLabel=22D3EE&sideLabels=94A3B8&dates=94A3B8&border_radius=8" alt="GitHub Streak" />
</p>

<p align="center">
  <img width="49%" src="https://YOUR-STATS-INSTANCE.vercel.app/api?username=madhu967&show_icons=true&hide_rank=true&bg_color=0A101F&border_color=1E293B&title_color=22D3EE&icon_color=10B981&text_color=E2E8F0&ring_color=A78BFA&border_radius=8" alt="GitHub Stats" />
  <img width="49%" src="https://YOUR-STATS-INSTANCE.vercel.app/api/top-langs/?username=madhu967&layout=compact&bg_color=0A101F&border_color=1E293B&title_color=22D3EE&text_color=E2E8F0&border_radius=8" alt="Top Languages" />
</p>

<!-- Uncomment after the Generate Contribution Snake workflow runs green (creates the output branch)
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/madhu967/madhu967/output/github-contribution-grid-snake-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/madhu967/madhu967/output/github-contribution-grid-snake.svg" />
    <img alt="GitHub contribution snake" src="https://raw.githubusercontent.com/madhu967/madhu967/output/github-contribution-grid-snake-dark.svg" />
  </picture>
</p>
-->

<p align="center">
  <a href="https://portfolio-ashen-rho-52.vercel.app/">
    <img src="https://img.shields.io/badge/Portfolio-0A101F?style=for-the-badge&logo=vercel&logoColor=22D3EE" alt="Portfolio" />
  </a>&nbsp;&nbsp;<a href="mailto:ijjimadhu@gmail.com">
    <img src="https://img.shields.io/badge/Gmail-0A101F?style=for-the-badge&logo=gmail&logoColor=10B981" alt="Gmail" />
  </a>&nbsp;&nbsp;<a href="https://www.linkedin.com/in/YOUR-LINKEDIN-USERNAME">
    <img src="https://img.shields.io/badge/LinkedIn-0A101F?style=for-the-badge&logo={linkedin_logo_param}" alt="LinkedIn" />
  </a>
</p>
"""

out_dir = Path(__file__).resolve().parent
(out_dir / "README.md").write_text(readme, encoding="utf-8")
print("Wrote README.md, length:", len(readme))
print("LINKEDIN_PARAM:", linkedin_logo_param)
