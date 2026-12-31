
const IST = "Asia/Kolkata";
const BLOGGER_FEED =
    "https://dopesportslive.blogspot.com/feeds/posts/default";

const TELEGRAM_LINK = "https://t.me/dopesportslive";

const matchList = document.getElementById("match-list");

let matches = [];
let selectedSport = "all";
let selectedDay = "0";

// Convert a date into IST
function getISTDate(date) {
    return new Date(date.toLocaleString("en-US", {
        timeZone: IST
    }));
}

// Calculate match day relative to today in IST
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

// Automatically calculate match status
function getMatchStatus(match) {
    const now = Date.now();
    const start = new Date(match.start).getTime();
    const end = new Date(match.end).getTime();

    if (now >= start && now <= end) return "live";
    if (now > end) return "finished";

    return "upcoming";
}

// Format match time in IST
function formatMatchTime(date) {
    return new Date(date).toLocaleTimeString("en-IN", {
        timeZone: IST,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

// Format match date in IST
function formatMatchDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
        timeZone: IST,
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// Extract match details from Blogger
function createMatch(article, entry) {
    const permalink = entry.link?.find(
        link => link.rel === "alternate"
    )?.href || "#";

    return {
        sport: (article.dataset.sport || "football").toLowerCase(),
        home: article.dataset.home || "Home",
        away: article.dataset.away || "Away",
        homeLogo: article.dataset.homeLogo || "",
        awayLogo: article.dataset.awayLogo || "",
        start: article.dataset.start || "",
        end: article.dataset.end || "",
        competition: article.dataset.competition || "",
        round: article.dataset.round || "",
        link: permalink
    };
}

// Display match cards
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
        matchList.innerHTML =
            '<p class="no-matches">The site under construction, coming soon...</p>';
        return;
    }

    matchList.innerHTML = filtered.map(match => {
        const status = getMatchStatus(match);
        const time = formatMatchTime(match.start);
        const date = formatMatchDate(match.start);

        return `
            <div class="match-card">

                <a href="${match.link}" class="match-card-link">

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

                </a>

                <div class="match-bottom">
                    <div class="match-date-time">
                        <span>${date}</span>
                        <span>${time} IST</span>
                    </div>

                    <button class="share-match-btn"
                        type="button"
                        aria-label="Share match"
                        onclick="event.stopPropagation(); event.preventDefault(); shareMatch('${encodeURIComponent(match.link)}', '${encodeURIComponent(match.home + ' vs ' + match.away)}')">
                        <span>↗</span>
                    </button>
                </div>

            </div>
        `;
    }).join("");
}

// Share individual match
function shareMatch(encodedLink, encodedTitle) {
    const link = decodeURIComponent(encodedLink);
    const title = decodeURIComponent(encodedTitle);

    if (navigator.share) {
        navigator.share({
            title: title,
            text: "Check out this match on DOPESPORTS!",
            url: link
        }).catch(error => {
            if (error.name !== "AbortError") {
                copyText(link, "Match link copied!");
            }
        });
    } else {
        copyText(link, "Match link copied!");
    }
}

// Copy text with fallback
async function copyText(text, successMessage) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
        } else {
            const textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";

            document.body.appendChild(textarea);
            textarea.select();

            const copied = document.execCommand("copy");
            textarea.remove();

            if (!copied) {
                throw new Error("Copy failed");
            }
        }

        alert(successMessage);

    } catch (error) {
        console.error("Copy error:", error);
        alert("Unable to copy. Please try again.");
    }
}

// Convert time into another timezone
function formatShareTime(date, timezone) {
    return new Date(date).toLocaleTimeString("en-US", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

// Generate combined Today + Tomorrow message
async function shareAllMatches() {
    console.log("Share All Matches clicked");

    if (matches.length === 0) {
        alert("Matches are still loading. Please try again.");
        return;
    }

    const upcomingMatches = matches
        .filter(match => {
            const dayOffset = getDayOffset(
                new Date(match.start)
            );

            return dayOffset === 0 || dayOffset === 1;
        })
        .sort((a, b) =>
            new Date(a.start) - new Date(b.start)
        );

    if (upcomingMatches.length === 0) {
        alert("No matches available for today and tomorrow.");
        return;
    }

    // Group matches by competition
    const competitions = new Map();

    upcomingMatches.forEach(match => {
        const competition =
            match.competition || "Other Matches";

        if (!competitions.has(competition)) {
            competitions.set(competition, []);
        }

        competitions.get(competition).push(match);
    });

    let message = "⚡️ Match Day | Live Links 🔥\n\n";

    competitions.forEach((competitionMatches, competition) => {
        message += `🏆 ${competition}\n\n`;

        competitionMatches.forEach(match => {
            const start = new Date(match.start);

            message += `Ⓜ️ ${match.home} 🆚 ${match.away}\n`;

            message += `🇮🇳 IND | ${formatShareTime(
                start,
                "Asia/Kolkata"
            )}\n`;

            message += `🇦🇪 UAE | ${formatShareTime(
                start,
                "Asia/Dubai"
            )}\n`;

            message += `🇸🇦 KSA | ${formatShareTime(
                start,
                "Asia/Riyadh"
            )}\n`;

            message += `🖥 Live: ${match.link}\n\n`;
        });
    });

    message +=
        "🚨 Join for Updates & Live Links\n" +
        `👉🏻 ${TELEGRAM_LINK}\n\n` +
        "Share 💀🚀";

    console.log("Generated message:", message);

    // Open native share menu
    if (navigator.share) {
        try {
            await navigator.share({
                title: "DOPESPORTS | Match Day",
                text: message
            });
        } catch (error) {
            if (error.name === "AbortError") return;

            console.error("Native sharing failed:", error);
            await copyText(
                message,
                "Match message copied! You can now share it."
            );
        }
    } else {
        await copyText(
            message,
            "Match message copied! You can now share it."
        );
    }
}

// Make sharing functions available globally
window.shareMatch = shareMatch;
window.shareAllMatches = shareAllMatches;

// Setup sport and date filters
function setupFilters() {
    document.querySelectorAll(".sport-filters [data-sport]")
        .forEach(button => {
            button.addEventListener("click", () => {
                selectedSport =
                    button.dataset.sport.toLowerCase();

                document.querySelectorAll(".sport-filters button")
                    .forEach(item =>
                        item.classList.remove("active")
                    );

                button.classList.add("active");
                renderMatches();
            });
        });

    document.querySelectorAll(".day-filters [data-day]")
        .forEach(button => {
            button.addEventListener("click", () => {
                selectedDay = button.dataset.day;

                document.querySelectorAll(".day-filters button")
                    .forEach(item =>
                        item.classList.remove("active")
                    );

                button.classList.add("active");
                renderMatches();
            });
        });
}

// IMPORTANT: Handle Share All button using event delegation
document.addEventListener("click", function(event) {
    const button = event.target.closest("#share-all-matches");

    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    shareAllMatches();
});

// Load Blogger posts using JSONP
function loadBloggerFeed() {
    return new Promise((resolve, reject) => {
        const callbackName = "dopesportsBloggerCallback";
        const script = document.createElement("script");

        const timeout = setTimeout(() => {
            delete window[callbackName];
            script.remove();
            reject(new Error("Blogger feed timed out."));
        }, 15000);

        window[callbackName] = function(data) {
            clearTimeout(timeout);
            script.remove();
            delete window[callbackName];
            resolve(data);
        };

        script.onerror = function() {
            clearTimeout(timeout);
            delete window[callbackName];
            script.remove();
            reject(new Error("Unable to load Blogger feed."));
        };

        script.src =
            BLOGGER_FEED +
            "?alt=json-in-script&max-results=150&callback=" +
            callbackName;

        document.head.appendChild(script);
    });
}

// Read match details from Blogger posts
async function loadMatches() {
    if (!matchList) return;

    try {
        matchList.innerHTML =
            '<p class="no-matches">Loading matches...</p>';

        const data = await loadBloggerFeed();
        const entries = data.feed?.entry || [];

        matches = [];

        entries.forEach(entry => {
            const content = entry.content?.$t || "";

            const doc = new DOMParser().parseFromString(
                content,
                "text/html"
            );

            const articles = doc.querySelectorAll(
                "article[data-home][data-away]"
            );

            articles.forEach(article => {
                const match = createMatch(article, entry);

                if (
                    match.home &&
                    match.away &&
                    match.start &&
                    match.end &&
                    match.link !== "#" &&
                    !isNaN(new Date(match.start).getTime()) &&
                    !isNaN(new Date(match.end).getTime())
                ) {
                    matches.push(match);
                }
            });
        });

        console.log("Blogger matches loaded:", matches.length);

        setupFilters();
        renderMatches();

    } catch (error) {
        console.error("Blogger loading error:", error);

        matchList.innerHTML =
            '<p class="no-matches">Unable to load matches. Please try again.</p>';
    }
}

// Initialize
loadMatches();
