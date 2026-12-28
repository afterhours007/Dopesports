
const matchList = document.getElementById("match-list");

const sportButtons = document.querySelectorAll("[data-sport]");
const dayButtons = document.querySelectorAll("[data-day]");

let selectedSport = "all";
let selectedDay = 0;
let matches = [];

function getDayOffset(dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const matchDate = new Date(dateString + "T00:00:00");
    matchDate.setHours(0, 0, 0, 0);

    return Math.round(
        (matchDate - today) / (1000 * 60 * 60 * 24)
    );
}

function renderMatches() {
    const filteredMatches = matches.filter(match => {
        const sportMatch =
            selectedSport === "all" || match.sport === selectedSport;

        const dayMatch = getDayOffset(match.date) === selectedDay;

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
        const status = (match.status || "upcoming").toLowerCase();

        let statusText = status.toUpperCase();

        if (status === "live") statusText = "● LIVE";
        if (status === "finished") statusText = "FULL TIME";

        const watchUrl = `watch.html?${new URLSearchParams({
            home: match.home || "",
            away: match.away || "",
            competition: match.competition || "",
            status: statusText,
            time: match.time || "",
            date: match.date || ""
        }).toString()}`;

        return `
            <a href="${watchUrl}" class="match-card"
               style="display:block; text-decoration:none; color:inherit; cursor:pointer;">

                <div class="match-top">
                    <span>${match.competition}</span>
                    <span class="match-status status-${status}">
                        ${statusText}
                    </span>
                </div>

                <div class="teams">
                    <div class="team">
                        ${match.homeLogo
                            ? `<img src="${match.homeLogo}" alt="${match.home}" class="team-logo">`
                            : ""}
                        <strong>${match.home}</strong>
                    </div>

                    <span class="versus">VS</span>

                    <div class="team">
                        ${match.awayLogo
                            ? `<img src="${match.awayLogo}" alt="${match.away}" class="team-logo">`
                            : ""}
                        <strong>${match.away}</strong>
                    </div>
                </div>

                <div class="match-bottom">
                    <span>${match.sport.toUpperCase()}</span>
                    <span>${match.time}</span>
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

async function loadMatches() {
    try {
        const response = await fetch("matches.json");

        if (!response.ok) {
            throw new Error("Could not load matches.json");
        }

        const data = await response.json();
        matches = data.matches || [];

        renderMatches();
    } catch (error) {
        console.error(error);

        matchList.innerHTML = `
            <div class="empty-state">
                <h3>Unable to load matches</h3>
                <p>Please try again later.</p>
            </div>
        `;
    }
}

loadMatches();
