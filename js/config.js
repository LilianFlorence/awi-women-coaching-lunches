// Edit sessions, the seat limit, and the Google Apps Script connection here.
// Keep MAX_SLOTS and every session id in sync with google-apps-script/Code.gs.

const CONFIG = {
  // Paste the Apps Script web app URL ending in /exec.
  // Leave this empty until you deploy. The page warns, and signup stays off.
  WEB_APP_URL: "https://script.google.com/macros/s/AKfycbz76ZhQYtxGoFGK5CGzHHLdaPZ7YjInuaH1FFKJ8Y3qe_oPUqYH3FKE2OG25Q2stCVxng/exec",

  // Resolved against this page's URL, so a relative path works on GitHub Pages
  // (https://user.github.io/repo/) and on a local server.
  HERO_IMAGE: "images/hero.jpg",

  MAX_SLOTS: 5,

  SESSIONS: [
    { id: "2027-03-19", weekday: "Friday", dateLabel: "19 March", time: "12:00–13:00" },
    { id: "2027-05-21", weekday: "Friday", dateLabel: "21 May", time: "12:00–13:00" },
    { id: "2027-09-24", weekday: "Friday", dateLabel: "24 September", time: "12:00–13:00" },
    { id: "2027-11-26", weekday: "Friday", dateLabel: "26 November", time: "12:00–13:00" },
  ],
};
