# Campus Planner (skeleton: pages show only their name)

```bash
npm install
npm run dev
```

Data lives in localStorage and goes through a simulated API (`src/api.js`, ~300 ms latency).

## Structure
```
src/
├─ assets/
├─ layout/      AppLayout.jsx · Header.jsx · Sidebar.jsx
├─ pages/       Dashboard · Courses · CourseDetails · Tasks · TaskDetails · Profile  (.jsx + .css)
├─ routes/      AppRoutes.jsx
├─ api.js       constants, helpers, simulated API
├─ App.css · App.jsx · Components.jsx · index.css · main.jsx
```
