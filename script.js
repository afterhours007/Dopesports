
const matchList = document.getElementById("match-list");

const sportButtons = document.querySelectorAll("[data-sport]");
const dayButtons = document.querySelectorAll("[data-day]");

let selectedSport = "all";
let selectedDay = 0;

// Temporary sample match data
const matches = [
    {
        sport: "football",
        day: 0,
        competition: "Friendly Match",
        home: "Real Madrid",
        away: "Manchester City",
        time: "20:30",
        status: "UPCOMING"
    },
    {
        sport: "cricket",
        day: 0,
        competition: "International Cricket",
        home: "India",
        away: "Australia",
        time: "19:00",
        status: "UPCOMING"
    }
];

function renderMatches() {
    const filteredMatches = matches.filter(match => {
        const sportMatch =
            selectedSport === "all" || match.sport === selectedSport;

        const dayMatch = match.day === selectedDay;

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

    matchList.innerHTML = filteredMatches.map(match => `
        <article class="match-card">
            <div class="match-top">
                <span>${match.competition}</span>
                <span class="match-status">${match.status}</span>
            </div>

            <div class="teams">
                <div class="team">
                    <strong>${match.home}</strong>
                </div>

                <span class="versus">VS</span>

                <div class="team">
                    <strong>${match.away}</strong>
                </div>
            </div>

            <div class="match-bottom">
                <span>${match.sport.toUpperCase()}</span>
                <span>${match.time}</span>
            </div>
        </article>
    `).join("");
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

// Initial display
renderMatches();
