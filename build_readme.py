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

---

## 👨‍💻 About Me

**Madhu Venkat Ijji** — Full Stack Developer & Aspiring AI Engineer from **Vijayawada, Andhra Pradesh, India**.

- **Education:** B.Tech in Computer Science and Engineering — *Vishnu Institute of Technology, Bhimavaram* (`Aug 2023 – May 2027` · **CGPA: 9.21/10**)
- **Focus:** Building scalable full-stack web apps (MERN, Next.js, FastAPI) and integrating AI workflows (Google Gemini API, LangChain).
- **Leadership & Mentoring:**
  - **Teaching Assistant – Full Stack Development** *(Oct 2025 – June 2026)* — Mentored **60+ students** in MERN stack development and conducted code review sessions at Vishnu Institute of Technology.
  - **Student Ambassador – Web Development** *(July 2025)* — Delivered workshops on React.js, Next.js, and TypeScript to **50+ students** at LetsUpgrade.
- **Certifications:** MERN Stack Development Certification (Vishnu Institute of Technology) · Frontend Development Internship Certificate (IISPPR)

---

## 🛠️ Tech Stack & Tools

<p align="center">
  <a href="https://skillicons.dev">
    <img src="https://skillicons.dev/icons?i=js,java,ts,python,html,css,react,nextjs,tailwindcss,bootstrap,nodejs,express,fastapi,mongodb,postgresql,mysql,firebase,cloudinary,imagekit,git,github,postman,vscode,pandas,numpy,matplotlib,seaborn,langchain&perline=9&theme=dark" alt="Ijji Madhu's Skills" />
  </a>
</p>

<br/>

## 💼 Internship Experience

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

## 🚀 Featured Projects

| Project | Stack | Highlights | Links |
| :--- | :--- | :--- | :--- |
| **SmartCity – AI-Powered Civic Management System** *(2026)* | `React.js`, `Node.js`, `Express.js`, `MongoDB`, `Gemini API` | MERN app for reporting and tracking civic issues using images and geolocation; integrates Gemini AI for image analysis and duplicate detection with role-based dashboards and worker assignment. | [GitHub](https://github.com/madhu967/SmartCity-Civic-Intelligence-Platform) · [Live Demo](https://smart-city-civic-intelligence-platf-kohl.vercel.app) |
| **Hospital Booking Platform (Prescripto)** *(2025)* | `React.js`, `Node.js`, `Express.js`, `MongoDB`, `Cloudinary`, `Stripe` | Full-stack appointment scheduling platform with role-based access control, Stripe payments, Cloudinary image management, and concurrent booking conflict protection. | [GitHub](https://github.com/madhu967/Prescripto) · [Live Demo](https://prescripto-eight-alpha.vercel.app/) |

<br/>

## 📊 GitHub Analytics

<div align="center">
  <img src="https://github-readme-stats.vercel.app/api?username=madhu967&show_icons=true&theme=radical&hide_border=true&bg_color=0d1117" height="190" alt="GitHub Stats" />
  <img src="https://github-readme-streak-stats.herokuapp.com/?user=madhu967&theme=radical&hide_border=true&background=0d1117" height="190" alt="GitHub Streak" />
  <br/>
  <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=madhu967&layout=compact&theme=radical&hide_border=true&bg_color=0d1117" alt="Top Languages" />
</div>

<br/>

### 📈 Advanced Analytics & Contribution Graphs

<div align="center">
  <!-- Line Graph Fallback (Dotted graph API is currently down globally) -->
  <img src="https://github-profile-summary-cards.vercel.app/api/cards/profile-details?username=madhu967&theme=radical" alt="Contribution Line Graph" width="80%" />
</div>

<br/>

<div align="center">
  <!-- Pie Charts: Languages & Commits -->
  <img src="https://github-profile-summary-cards.vercel.app/api/cards/repos-per-language?username=madhu967&theme=radical" alt="Language Pie Chart" width="35%" />
  <img src="https://github-profile-summary-cards.vercel.app/api/cards/most-commit-language?username=madhu967&theme=radical" alt="Commit Pie Chart" width="35%" />
</div>

<br/>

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

<div align="center">
  <h3>Let's Connect and Build Something Amazing!</h3>
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&height=120&section=footer" alt="Footer" />
</div>
"""

out_dir = Path(__file__).resolve().parent
(out_dir / "README.md").write_text(readme, encoding="utf-8")
print("Updated README.md successfully:", len(readme), "bytes")
