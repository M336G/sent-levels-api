const TEN_MINUTES = 600_000;

/**
 * Fetch the latest sent levels from RobTop's servers
 * @param {number} [page] - A specific page to check or the first one
 * @returns {Promise<string>} - A raw response from RobTop's servers
 */
async function getSentLevels(page = 0) {
    const request = await fetch("https://www.boomlings.com/database/getGJLevels21.php", {
        method: "POST",
        headers: {
            "User-Agent": "",
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
            type: 27, // Apparently not 8 anymore
            page,
            total: 9999, // In case it ever works lol
            secret: "Wmfd2893gb7"
        })
    });

    const response = await request.text();

    // Make sure that the request is successful, that its content is not empty and
    // that its not -1 either
    if (!request.ok || response.length === 0 || response === "-1")
        throw new Error(`Failed to get sent levels (from page ${page}):`, 
            response || "no response");

    return response;
}

/**
 * Extract level IDs from a getGJLevels21.php raw response
 * @param {string} data
 * @returns {number[]} - An array of level IDs
 */
function getLevelIDs(data) {
    const [levels] = data.split("#"); // levels#creators#songs#page info#hash
    
    if (!levels)
        return [];

    return levels
        .split("|") // level|level|level
        .map(level => Number(level.split(":")[1])) // key:value:key:value
        .filter(id => !Number.isNaN(id)); // Remove the ones that failed parsing
}

/**
 * Checks if the data should be updated (every 5 minutes)
 * @param {{ levels: number[], lastCheck: number }} data
 */
export async function checkDataUpdate(data) {
    // If the last check was less than 10 minutes ago, don't update the data yet
    if (Date.now() - data.lastCheck < TEN_MINUTES)
        return;

    console.log("Updating the latest sent levels...");

    const levels = [];

    // Get the level IDs of the latest 10 pages of the sent tab
    for (let page = 0; page < 10; page++) {
        try {
            const rawData = await getSentLevels(page);
            const pageLevels = getLevelIDs(rawData);

            levels.push(...pageLevels);
        } catch (error) {
            console.error(`Failed to get sent levels on page ${page}:`,
                error.stack || error);
            continue;
        }
    }

    // Only update the array if there are new level IDs that have been fetched
    // (as to not replace the existing IDs if we can keep them until we have new
    // IDs)
    if (levels.length > 0) {
        data.levels = levels;
        data.lastCheck = Date.now();

        console.log("Sent levels have been updated!");
    } else {
        console.warn("Failed updating sent levels (none parsed correctly)");
    }
}