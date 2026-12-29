
const matchList = document.getElementById("match-list");

const sportButtons = document.querySelectorAll("[data-sport]");
const dayButtons = document.querySelectorAll("[data-day]");

const IST = "Asia/Kolkata";

let selectedSport = "all";
let selectedDay = 0;
let matches = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Get today's date in IST
function getISTDate(date) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: IST,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(date);
}

// Calculate match day relative to today in IST
function getDayOffset(start) {
    const today = getISTDate(new Date());
    const matchDate = getISTDate(new Date(start));

    const todayUTC = new Date(today + "T00:00:00Z");
    const matchUTC = new Date(matchDate + "T00:00:00Z");

    return Math.round(
        (matchUTC - todayUTC) / 86400000
    );
}

// Calculate match status automatically
function getMatchStatus(start, end, customStatus) {
    if (customStatus) {
        return customStatus.toLowerCase();
    }

    const now = Date.now();
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();

    if (!Number.isFinite(startTime) ||
        !Number.isFinite(endTime)) {
        return "upcoming";
    }

    if (now < startTime) return "upcoming";
    if (now <= endTime) return "live";

    return "finished";
}

// Read matches from GitHub HTML template
function getManualMatches() {
    const template = document.getElementById("manual-matches");

    if (!template) {
        console.error("Manual match template not found.");
        return [];
    }

    const articles = template.content.querySelectorAll(
        "article[data-home][data-away]"
    );

    return Array.from(articles).map(article => {
        const data = article.dataset;

        if (!data.start || !data.end) return null;

        const startDate = new Date(data.start);

        if (isNaN(startDate.getTime())) return null;

        const link = data.link || "#";

        return {
            id: data.id || "",
            sport: (data.sport || "football").toLowerCase(),
            home: data.home,
            away: data.away,
            homeLogo: data.homeLogo || "",
            awayLogo: data.awayLogo || "",
            competition: data.competition || "Sports Match",
            round: data.round || "",
            start: data.start,
            end: data.end,
            date: getISTDate(startDate),
            time: startDate.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
                timeZone: IST
            }),
            status: getMatchStatus(
                data.start,
                data.end,
                data.status
            ),
            link: link
        };
    }).filter(Boolean);
}

// Display match cards
function renderMatches() {
    if (!matchList) return;

    const filteredMatches = matches
        .filter(match => {
            const sportMatch =
                selectedSport === "all" ||
                match.sport === selectedSport;

            const dayMatch =
                getDayOffset(match.start) === selectedDay;

            return sportMatch && dayMatch;
        })
        .sort((a, b) =>
            new Date(a.start) - new Date(b.start)
        );

    if (filteredMatches.length === 0) {
        matchList.innerHTML = `
            <div class="empty-state">
                <h3>No matches available</h3>
                <p>Check back soon for upcoming matches.</p>
            </div>
        `;
        return;
    }

    matchList.innerHTML = filteredMatches.map(match => {
        const status = match.status;

        let statusText = status.toUpperCase();

        if (status === "live") statusText = "● LIVE";
        if (status === "finished") statusText = "FULL TIME";

        return `
            <a href="${escapeHTML(match.link)}"
               class="match-card"
               style="display:block;text-decoration:none;color:inherit;">

                <div class="match-top">
                    <span>${escapeHTML(match.competition)}</span>
                    <span class="match-status status-${escapeHTML(status)}">
                        ${escapeHTML(statusText)}
                    </span>
                </div>

                <div class="teams">
                    <div class="team">
                        ${match.homeLogo
                            ? `<img src="${escapeHTML(match.homeLogo)}"
                                   alt="${escapeHTML(match.home)}"
                                   class="team-logo">`
                            : ""}
                        <strong>${escapeHTML(match.home)}</strong>
                    </div>

                    <span class="versus">VS</span>

                    <div class="team">
                        ${match.awayLogo
                            ? `<img src="${escapeHTML(match.awayLogo)}"
                                   alt="${escapeHTML(match.away)}"
                                   class="team-logo">`
                            : ""}
                        <strong>${escapeHTML(match.away)}</strong>
                    </div>
                </div>

                <div class="match-bottom">
                    <span>${escapeHTML(match.sport.toUpperCase())}</span>
                    <span>${escapeHTML(match.time)} IST</span>
                </div>
            </a>
        `;
    }).join("");
}

// Sport filters
sportButtons.forEach(button => {
    button.addEventListener("click", () => {
        sportButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        selectedSport = button.dataset.sport;
        renderMatches();
    });
});

// Day filters
dayButtons.forEach(button => {
    button.addEventListener("click", () => {
        dayButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        selectedDay = Number(button.dataset.day);
        renderMatches();
    });
});

// Load manual matches
function loadMatches() {
    matches = getManualMatches();
    renderMatches();
}

loadMatches();
