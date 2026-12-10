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

readme = f"""<!-- 1. PHASE 1: Animated Terminal Banner (Dark / Light auto-switch) -->
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/light.svg" />
    <img alt="Ijji Madhu Venkat — profile.sh --live" src="assets/dark.svg" width="100%" />
  </picture>
</p>

<!-- 2. Links Row: Portfolio, LinkedIn, GitHub, LeetCode, Email -->
<p align="center">
  <a href="https://portfolio-ashen-rho-52.vercel.app/">
    <img src="https://img.shields.io/badge/Portfolio-0A101F?style=for-the-badge&logo=vercel&logoColor=22D3EE" alt="Portfolio" />
  </a>&nbsp;&nbsp;<a href="https://www.linkedin.com/in/madhu-venkat-ijji-94a828293/">
    <img src="https://img.shields.io/badge/LinkedIn-0A101F?style=for-the-badge&logo={linkedin_logo_param}" alt="LinkedIn" />
  </a>&nbsp;&nbsp;<a href="https://github.com/madhu967">
    <img src="https://img.shields.io/badge/GitHub-0A101F?style=for-the-badge&logo=github&logoColor=A78BFA" alt="GitHub" />
  </a>&nbsp;&nbsp;<a href="https://leetcode.com/u/Ijji_Madhu_venkat/">
    <img src="https://img.shields.io/badge/LeetCode-0A101F?style=for-the-badge&logo=leetcode&logoColor=10B981" alt="LeetCode" />
  </a>&nbsp;&nbsp;<a href="mailto:ijjimadhu@gmail.com">
    <img src="https://img.shields.io/badge/Gmail-0A101F?style=for-the-badge&logo=gmail&logoColor=22D3EE" alt="Gmail" />
  </a>
</p>

<!-- 3. Total Contributions, Current Streak & Longest Streak -->
<p align="center">
  <img width="100%" src="https://streak-stats.demolab.com/?user=madhu967&background=0A101F&border=1E293B&stroke=1E293B&ring=22D3EE&fire=10B981&currStreakNum=A78BFA&sideNums=E2E8F0&currStreakLabel=22D3EE&sideLabels=94A3B8&dates=94A3B8&border_radius=8" alt="GitHub Streak" />
</p>

---

## About Me

**Madhu Venkat Ijji** — Full Stack Developer & Aspiring AI Engineer from **Vijayawada, Andhra Pradesh, India**.

- **Education:** B.Tech in Computer Science and Engineering — *Vishnu Institute of Technology, Bhimavaram* (`Aug 2023 – May 2027` · **CGPA: 9.21/10**)
- **Focus:** Building scalable full-stack web apps (MERN, Next.js, FastAPI) and integrating AI workflows (Google Gemini API, LangChain).
- **Leadership & Mentoring:**
  - **Teaching Assistant – Full Stack Development** *(Oct 2025 – June 2026)* — Mentored **60+ students** in MERN stack development and conducted code review sessions at Vishnu Institute of Technology.
  - **Student Ambassador – Web Development** *(July 2025)* — Delivered workshops on React.js, Next.js, and TypeScript to **50+ students** at LetsUpgrade.
- **Certifications:** MERN Stack Development Certification (Vishnu Institute of Technology) · Frontend Development Internship Certificate (IISPPR)

**Tech Stack:**
`Java` · `JavaScript` · `TypeScript` · `Python` · `React.js` · `Next.js` · `Tailwind CSS` · `Node.js` · `Express.js` · `FastAPI` · `REST APIs` · `JWT` · `MongoDB` · `PostgreSQL` · `MySQL` · `Firebase` · `Gemini API` · `LangChain` · `Vercel` · `Render` · `Cloudinary` · `Git`

---

## Internship Experience

### Full Stack Developer (MERN Stack) Intern — *Yubhian Technologies*
`Remote` · `Dec 2025 – June 2026`
- Built and deployed **3 full-stack MERN applications** with CRUD operations, JWT authentication, and RESTful APIs with data validation.
- Optimized frontend performance using lazy loading, reusable React components, and efficient state management.
- Handled edge cases and authentication failures to ensure application reliability and stability.

### Frontend Developer Intern — *International Institute of SDGs and Public Policy Research*
`Remote` · `Aug 2025 – Nov 2025`
- Developed responsive web applications using React.js, HTML5, CSS3, JavaScript, and reusable UI components.
- Optimized rendering performance using efficient state management and debugged production issues to improve stability.
- Collaborated in an Agile environment using Git for version control and code integration.

---

## Featured Projects

| Project | Stack | Highlights | Links |
| :--- | :--- | :--- | :--- |
| **SmartCity – AI-Powered Civic Management System** *(2026)* | `React.js`, `Node.js`, `Express.js`, `MongoDB`, `Gemini API` | MERN app for reporting and tracking civic issues using images and geolocation; integrates Gemini AI for image analysis and duplicate detection with role-based dashboards and worker assignment. | [GitHub](https://github.com/madhu967/SmartCity-Civic-Intelligence-Platform) · [Live Demo](https://smart-city-civic-intelligence-platf-kohl.vercel.app) |
| **Hospital Booking Platform (Prescripto)** *(2025)* | `React.js`, `Node.js`, `Express.js`, `MongoDB`, `Cloudinary`, `Stripe` | Full-stack appointment scheduling platform with role-based access control, Stripe payments, Cloudinary image management, and concurrent booking conflict protection. | [GitHub](https://github.com/madhu967/Prescripto) · [Live Demo](https://prescripto-eight-alpha.vercel.app/) |

---

## GitHub Analytics & Activity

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

---

<p align="center">
  <sub>Vijayawada, Andhra Pradesh, India · <a href="mailto:ijjimadhu@gmail.com">ijjimadhu@gmail.com</a></sub>
</p>
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0A101F,50:0891B2,100:7C3AED&height=110&section=footer" width="100%" alt="Footer" />
</p>
"""

out_dir = Path(__file__).resolve().parent
(out_dir / "README.md").write_text(readme, encoding="utf-8")
print("Updated README.md successfully:", len(readme), "bytes")
