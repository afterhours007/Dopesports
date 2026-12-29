
const matchList = document.getElementById("match-list");

const sportButtons = document.querySelectorAll("[data-sport]");
const dayButtons = document.querySelectorAll("[data-day]");

const BLOGGER_FEED =
    "https://dopesportslive.blogspot.com/feeds/posts/default?alt=json-in-script&max-results=150&callback=bloggerFeedCallback";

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

function getDayOffset(dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const matchDate = new Date(dateString);
    matchDate.setHours(0, 0, 0, 0);

    return Math.round(
        (matchDate - today) / 86400000
    );
}

function getMatchStatus(start, end, customStatus) {
    if (customStatus) {
        return customStatus.toLowerCase();
    }

    const now = Date.now();
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();

    if (now < startTime) return "upcoming";
    if (now <= endTime) return "live";

    return "finished";
}

function getMatchesFromBlogger(data) {
    const entries = data.feed.entry || [];

    return entries.map(entry => {
        const parser = new DOMParser();

        const document = parser.parseFromString(
            entry.content?.$t || "",
            "text/html"
        );

        const article = Array.from(
    document.querySelectorAll("article[data-home][data-away]")
   ).find(item => item.dataset.home && item.dataset.away);
        if (!article) return null;

        const start = article.dataset.start;

        if (!start) return null;

        const startDate = new Date(start);

        const date = [
            startDate.getFullYear(),
            String(startDate.getMonth() + 1).padStart(2, "0"),
            String(startDate.getDate()).padStart(2, "0")
        ].join("-");

        const time = startDate.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false
        });

        const link = entry.link?.find(
            item => item.rel === "alternate"
        )?.href;

        if (!link || !link.startsWith("https://")) return null;

        return {
            id: entry.id.$t,
            sport: (article.dataset.sport || "football").toLowerCase(),
            competition: article.dataset.competition || "Sports Match",
            home: article.dataset.home,
            away: article.dataset.away,
            homeLogo: article.dataset.homeLogo || "",
            awayLogo: article.dataset.awayLogo || "",
            date,
            time,
            status: getMatchStatus(
                start,
                article.dataset.end,
                article.dataset.status
            ),
            link
        };
    }).filter(Boolean);
}

function renderMatches() {
    if (!matchList) return;

    const filteredMatches = matches.filter(match => {
        const sportMatch =
            selectedSport === "all" ||
            match.sport === selectedSport;

        const dayMatch =
            getDayOffset(match.date) === selectedDay;

        return sportMatch && dayMatch;
    });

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
                    <span>${escapeHTML(match.time)}</span>
                </div>
            </a>
        `;
    }).join("");
}

sportButtons.forEach(button => {
    button.addEventListener("click", () => {
        sportButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        selectedSport = button.dataset.sport;
        renderMatches();
    });
});

dayButtons.forEach(button => {
    button.addEventListener("click", () => {
        dayButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        selectedDay = Number(button.dataset.day);
        renderMatches();
    });
});

function loadMatches() {
    window.bloggerFeedCallback = function(data) {
        try {
            matches = getMatchesFromBlogger(data);
            renderMatches();
        } catch (error) {
            console.error("Blogger feed error:", error);
            showError();
        }
    };

    const script = document.createElement("script");
    script.src = BLOGGER_FEED;
    script.onerror = showError;

    document.body.appendChild(script);
}

function showError() {
    matchList.innerHTML = `
        <div class="empty-state">
            <h3>Unable to load matches</h3>
            <p>Please try again later.</p>
        </div>
    `;
}

loadMatches();
