
const IST = "Asia/Kolkata";

const matchList = document.getElementById("match-list");

let matches = [];
let selectedSport = "all";
let selectedDay = "0";

function getISTDate(date) {
    return new Date(date.toLocaleString("en-US", {
        timeZone: IST
    }));
}

function getDayOffset(date) {
    const today = getISTDate(new Date());
    const matchDate = getISTDate(date);

    const todayUTC = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    const matchUTC = Date.UTC(
        matchDate.getFullYear(),
        matchDate.getMonth(),
        matchDate.getDate()
    );

    return Math.round((matchUTC - todayUTC) / 86400000);
}

function getMatchStatus(match) {
    const now = Date.now();
    const start = new Date(match.start).getTime();
    const end = new Date(match.end).getTime();

    if (now >= start && now <= end) return "live";
    if (now > end) return "finished";

    return "upcoming";
}

function formatMatchTime(date) {
    return new Date(date).toLocaleTimeString("en-IN", {
        timeZone: IST,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

function formatMatchDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
        timeZone: IST,
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function createMatch(article) {
    return {
        id: article.dataset.id || "",
        sport: (article.dataset.sport || "football").toLowerCase(),
        home: article.dataset.home || "Home",
        away: article.dataset.away || "Away",
        homeLogo: article.dataset.homeLogo || "",
        awayLogo: article.dataset.awayLogo || "",
        start: article.dataset.start || "",
        end: article.dataset.end || "",
        competition: article.dataset.competition || "",
        round: article.dataset.round || "",
        link: article.dataset.link || "#"
    };
}

function renderMatches() {
    if (!matchList) return;

    const filtered = matches
        .filter(match => {
            const sportMatch =
                selectedSport === "all" ||
                match.sport === selectedSport;

            const dayOffset = getDayOffset(
                new Date(match.start)
            );

            const dayMatch =
                selectedDay === "all" ||
                (selectedDay === "-1" && dayOffset === -1) ||
                (selectedDay === "0" && dayOffset === 0) ||
                (selectedDay === "1" && dayOffset === 1);

            return sportMatch && dayMatch;
        })
        .sort((a, b) =>
            new Date(a.start) - new Date(b.start)
        );

    if (filtered.length === 0) {
        matchList.innerHTML = `
            <p class="no-matches">No matches found.</p>
        `;
        return;
    }

    matchList.innerHTML = filtered.map(match => {
        const status = getMatchStatus(match);
        const time = formatMatchTime(match.start);
        const date = formatMatchDate(match.start);

        return `
            <a href="${match.link}" class="match-card">

                <div class="match-top">
                    <span>${match.competition}</span>

                    <span class="match-status status-${status}">
                        ${status.toUpperCase()}
                    </span>
                </div>

                <div class="teams">

                    <div class="team">
                        ${
                            match.homeLogo
                                ? `<img class="team-logo" src="${match.homeLogo}" alt="">`
                                : ""
                        }
                        <span>${match.home}</span>
                    </div>

                    <div class="versus">VS</div>

                    <div class="team">
                        ${
                            match.awayLogo
                                ? `<img class="team-logo" src="${match.awayLogo}" alt="">`
                                : ""
                        }
                        <span>${match.away}</span>
                    </div>

                </div>

                <div class="match-bottom">
                    <span>${match.sport.toUpperCase()}</span>
                    <span>${date} · ${time} IST</span>
                </div>

            </a>
        `;
    }).join("");
}

function setupFilters() {
    document.querySelectorAll(".sport-filters [data-sport]")
        .forEach(button => {
            button.addEventListener("click", () => {
                selectedSport = button.dataset.sport.toLowerCase();

                document.querySelectorAll(".sport-filters button")
                    .forEach(item => item.classList.remove("active"));

                button.classList.add("active");

                renderMatches();
            });
        });

    document.querySelectorAll(".day-filters [data-day]")
        .forEach(button => {
            button.addEventListener("click", () => {
                selectedDay = button.dataset.day;

                document.querySelectorAll(".day-filters button")
                    .forEach(item => item.classList.remove("active"));

                button.classList.add("active");

                renderMatches();
            });
        });
}

async function loadMatches() {
    if (!matchList) return;

    try {
        const response = await fetch("widget.html", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Could not load widget.html");
        }

        const html = await response.text();

        const doc = new DOMParser().parseFromString(
            html,
            "text/html"
        );

        const template = doc.querySelector("#manual-matches");

        const articles = template
            ? template.content.querySelectorAll("article[data-home][data-away]")
            : doc.querySelectorAll("article[data-home][data-away]");

        matches = Array.from(articles)
            .map(createMatch)
            .filter(match =>
                match.home &&
                match.away &&
                match.start &&
                match.end &&
                !isNaN(new Date(match.start).getTime()) &&
                !isNaN(new Date(match.end).getTime())
            );

        setupFilters();
        renderMatches();

    } catch (error) {
        console.error("Match loading error:", error);

        matchList.innerHTML = `
            <p class="no-matches">
                Unable to load matches. Please try again.
            </p>
        `;
    }
}

loadMatches();

