// Pure game logic: XP / level maths, league calculation, study-pass
// progress and achievement checks.
//
// Nothing in this module touches the DOM, Firestore, or any global
// state — every function takes plain data and returns plain data, so
// it can be unit-tested in Node (see tests/game-logic.test.js) as well
// as imported by the browser app (js/main.js).
import { LEAGUES, MOCK_ACHIEVEMENTS, STUDY_PASS_REWARDS } from "./constants.js";

export const MAX_LEVEL = 100000;

function toNonNegativeNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
}

function toPositiveLevel(value) {
    const level = Math.floor(Number(value));
    return Number.isFinite(level) && level >= 1 ? level : 1;
}

function sortedLeagues(leagues) {
    if (!Array.isArray(leagues) || leagues.length === 0) return [];
    return leagues.slice().sort((a, b) => (a.minXP || 0) - (b.minXP || 0));
}

// --- Leagues ---------------------------------------------------------------

// Highest league whose minXP the monthly XP reaches; the lowest league
// when the XP is below every threshold (or invalid).
export function getLeagueForXP(monthlyXP, leagues = LEAGUES) {
    const sorted = sortedLeagues(leagues);
    if (sorted.length === 0) return null;
    const xp = toNonNegativeNumber(monthlyXP);
    let current = sorted[0];
    for (const league of sorted) {
        if (xp >= (league.minXP || 0)) current = league;
    }
    return current;
}

export function getNextLeague(monthlyXP, leagues = LEAGUES) {
    const sorted = sortedLeagues(leagues);
    const current = getLeagueForXP(monthlyXP, leagues);
    if (!current) return null;
    const index = sorted.findIndex(league => league.id === current.id);
    return index >= 0 && index < sorted.length - 1 ? sorted[index + 1] : null;
}

export function getLeagueProgress(monthlyXP, leagues = LEAGUES) {
    const league = getLeagueForXP(monthlyXP, leagues);
    if (!league) {
        return { league: null, nextLeague: null, xpIntoLeague: 0, xpToNextLeague: 0, xpRemainingToNextLeague: 0, progressPercent: 0 };
    }
    const xp = toNonNegativeNumber(monthlyXP);
    const nextLeague = getNextLeague(monthlyXP, leagues);
    const xpIntoLeague = Math.max(0, xp - (league.minXP || 0));
    const xpToNextLeague = nextLeague ? Math.max(0, (nextLeague.minXP || 0) - (league.minXP || 0)) : 0;
    return {
        league,
        nextLeague,
        xpIntoLeague,
        xpToNextLeague,
        xpRemainingToNextLeague: nextLeague ? Math.max(0, (nextLeague.minXP || 0) - xp) : 0,
        // Top league has nowhere to progress to.
        progressPercent: nextLeague && xpToNextLeague > 0 ? (xpIntoLeague / xpToNextLeague) * 100 : 100,
    };
}

export function isXPInLeague(monthlyXP, league, leagues = LEAGUES) {
    const sorted = sortedLeagues(leagues);
    const target = typeof league === 'string' ? sorted.find(l => l.id === league) : league;
    if (!target) return false;
    const index = sorted.findIndex(l => l.id === target.id);
    if (index === -1) return false;
    const xp = toNonNegativeNumber(monthlyXP);
    if (xp < (target.minXP || 0)) return false;
    const next = sorted[index + 1];
    return !next || xp < (next.minXP || 0);
}

export function getPlayersInLeague(players, league, leagues = LEAGUES) {
    if (!Array.isArray(players)) return [];
    return players.filter(player => isXPInLeague(player?.monthlyXP || 0, league, leagues));
}

// League ids (e.g. avatar ids) the XP qualifies for, lowest first.
export function getUnlockedLeagueIds(monthlyXP, leagues = LEAGUES) {
    const xp = toNonNegativeNumber(monthlyXP);
    return sortedLeagues(leagues).filter(league => xp >= (league.minXP || 0)).map(league => league.id);
}

// --- Level / XP maths ------------------------------------------------------

// XP needed to advance from `level` to the next level (original formula).
export function getXPForNextLevel(level) {
    return Math.floor(Math.pow(toPositiveLevel(level), 1.2) * 100);
}

export function getLevelProgressPercent(level, xp) {
    const xpForNextLevel = getXPForNextLevel(level);
    if (xpForNextLevel <= 0) return 0;
    const percent = (toNonNegativeNumber(xp) / xpForNextLevel) * 100;
    return Math.min(100, Math.max(0, percent));
}

// Apply an XP gain to { level, xp }, levelling up (possibly more than
// once, capped at maxLevel) while the XP covers the next level.
// Returns a new object; inputs are not mutated.
export function applyXPGain(current, xpEarned, maxLevel = MAX_LEVEL) {
    let level = toPositiveLevel(current?.level);
    let xp = toNonNegativeNumber(current?.xp) + toNonNegativeNumber(xpEarned);
    const cap = toPositiveLevel(maxLevel);
    let levelsGained = 0;
    while (level < cap) {
        const xpForNextLevel = getXPForNextLevel(level);
        if (xp < xpForNextLevel) break;
        xp -= xpForNextLevel;
        level += 1;
        levelsGained += 1;
    }
    return { level, xp, levelsGained, leveledUp: levelsGained > 0 };
}

// Rewards for a task of `duration` hours. Returns null for an invalid
// duration (NaN / <= 0), matching addTask()'s early return.
export function getTaskRewards(duration) {
    const hours = parseFloat(duration);
    if (isNaN(hours) || hours <= 0) return null;
    const xp = (hours === 1) ? 30 : 30 + (hours - 1) * 20;
    return { xp, coins: Math.ceil(xp / 2), sp: Math.ceil(xp / 10) };
}

// Rewards actually granted when a task is completed. Partial
// completion grants floor(half) of each reward; anything else grants
// the full rewards (the original completeTask() else-branch).
export function getCompletionRewards(task, completionStatus) {
    const xp = toNonNegativeNumber(task?.xp);
    const coins = toNonNegativeNumber(task?.coins);
    const sp = toNonNegativeNumber(task?.sp);
    if (completionStatus === 'partial') {
        return { xp: Math.floor(xp / 2), coins: Math.floor(coins / 2), sp: Math.floor(sp / 2) };
    }
    return { xp, coins, sp };
}

// --- Study pass ------------------------------------------------------------

export function getUnlockedStudyPassTierCount(monthlyXP, rewards = STUDY_PASS_REWARDS) {
    if (!Array.isArray(rewards)) return 0;
    const xp = toNonNegativeNumber(monthlyXP);
    return rewards.filter(tier => xp >= (tier.xp || 0)).length;
}

export function getStudyPassProgress(monthlyXP, rewards = STUDY_PASS_REWARDS) {
    const xp = toNonNegativeNumber(monthlyXP);
    const tiers = Array.isArray(rewards) ? rewards : [];
    const unlockedTiers = getUnlockedStudyPassTierCount(xp, tiers);
    const totalTiers = tiers.length;
    const totalXPNeeded = totalTiers > 0 ? (tiers[totalTiers - 1].xp || 0) : 0;
    const isMaxed = totalTiers > 0 && unlockedTiers >= totalTiers;
    const currentTierXP = unlockedTiers > 0 ? (tiers[unlockedTiers - 1].xp || 0) : 0;
    const nextTier = isMaxed ? null : (tiers[unlockedTiers] || null);
    const nextTierXP = nextTier ? (nextTier.xp || 0) : 0;
    const xpTowardsNext = isMaxed ? 0 : Math.max(0, xp - currentTierXP);
    const xpNeededForNext = nextTier ? Math.max(0, nextTierXP - currentTierXP) : 0;
    return {
        unlockedTiers,
        totalTiers,
        totalXPNeeded,
        isMaxed,
        currentTierXP,
        nextTier,
        nextTierXP,
        xpTowardsNext,
        xpNeededForNext,
        percent: totalXPNeeded > 0 ? Math.min(100, (xp / totalXPNeeded) * 100) : 0,
        percentToNextTier: isMaxed ? 100 : (xpNeededForNext > 0 ? Math.min(100, Math.max(0, (xpTowardsNext / xpNeededForNext) * 100)) : 0),
    };
}

export function canClaimStudyPassReward(monthlyXP, claimedTiers, tierIndex, rewards = STUDY_PASS_REWARDS) {
    if (!Array.isArray(rewards)) return false;
    const index = Number(tierIndex);
    if (!Number.isInteger(index) || index < 0 || index >= rewards.length) return false;
    if (toNonNegativeNumber(monthlyXP) < (rewards[index].xp || 0)) return false;
    if (claimedTiers instanceof Set) return !claimedTiers.has(index);
    return !(Array.isArray(claimedTiers) && claimedTiers.includes(index));
}

// --- Achievements ----------------------------------------------------------

function flattenTasks(tasks) {
    if (Array.isArray(tasks)) return tasks.slice();
    if (tasks && typeof tasks === 'object') return Object.values(tasks).flat();
    return [];
}

export function getCompletedTasks(tasks) {
    return flattenTasks(tasks).filter(task => task && (task.status === 'completed' || task.status === 'partial'));
}

export function countCompletedTasks(tasks) {
    return getCompletedTasks(tasks).length;
}

export function getUniqueCompletedSubjects(tasks) {
    return [...new Set(getCompletedTasks(tasks).map(task => task.subject))];
}

export function countUniqueCompletedSubjects(tasks) {
    return getUniqueCompletedSubjects(tasks).length;
}

function uniqueSubjectCount(value) {
    if (typeof value === 'number') return toNonNegativeNumber(value);
    if (value instanceof Set || Array.isArray(value)) return value.length ?? value.size;
    return 0;
}

// Achievement ids earned (in the original checkAllAchievements order)
// for the given stats:
//   { completedTasks | totalCompletedTasks | tasks,
//     uniqueSubjects | tasks, totalHoursStudied, level, monthlyXP }
// League achievements use thresholds (`monthlyXP >= league.minXP` for
// the Silver / Gold / Legend leagues), matching their descriptions
// ("Reach Silver League", ...).
export function getEarnedAchievementIds(stats = {}, leagues = LEAGUES) {
    const completedTasks = stats.completedTasks ?? stats.totalCompletedTasks
        ?? (stats.tasks ? countCompletedTasks(stats.tasks) : 0);
    const subjects = stats.uniqueSubjects ?? (stats.tasks ? countUniqueCompletedSubjects(stats.tasks) : 0);
    const totalHoursStudied = toNonNegativeNumber(stats.totalHoursStudied);
    const level = toNonNegativeNumber(stats.level);
    const monthlyXP = toNonNegativeNumber(stats.monthlyXP);

    const reachedLeague = (id) => {
        const league = (Array.isArray(leagues) ? leagues : []).find(l => l.id === id);
        return !!league && monthlyXP >= (league.minXP || 0);
    };

    const earned = [];
    if (completedTasks >= 1) earned.push('first_mission');
    if (completedTasks >= 10) earned.push('task_master');
    if (completedTasks >= 50) earned.push('task_veteran');
    if (completedTasks >= 100) earned.push('centurion');
    if (totalHoursStudied >= 50) earned.push('study_hours_50');
    if (totalHoursStudied >= 100) earned.push('mythic_chronomancer');
    if (level >= 5) earned.push('level_5');
    if (level >= 50) earned.push('level_50');
    if (reachedLeague('silver')) earned.push('silver_rank');
    if (reachedLeague('gold')) earned.push('legendary_scholar');
    if (reachedLeague('legend')) earned.push('legend_rank');
    if (uniqueSubjectCount(subjects) >= 3) earned.push('polymath');
    return earned;
}

function toAchievementIdSet(achievements) {
    const ids = new Set();
    if (!achievements) return ids;
    for (const entry of achievements) {
        ids.add(typeof entry === 'string' ? entry : entry?.id);
    }
    return ids;
}

// Earned ids that are not already achieved. `alreadyAchieved` may be
// an array/Set of id strings or of achievement objects ({ id, ... }).
export function getNewlyEarnedAchievementIds(stats = {}, alreadyAchieved, leagues = LEAGUES) {
    const achieved = toAchievementIdSet(alreadyAchieved);
    return getEarnedAchievementIds(stats, leagues).filter(id => !achieved.has(id));
}

// Backwards-compat helper from loadUserData(): append any template
// achievements the user does not have yet. Returns a new array.
export function mergeMissingAchievements(existingAchievements, templates = MOCK_ACHIEVEMENTS) {
    const existing = Array.isArray(existingAchievements) ? existingAchievements : [];
    const existingIds = new Set(existing.map(a => a?.id));
    const missing = (Array.isArray(templates) ? templates : []).filter(a => !existingIds.has(a.id));
    return [...existing, ...missing];
}

// --- Seasons / totals ------------------------------------------------------

// Season for `now` (injectable for tests). Seasons count from
// October 2025 and the id uses the 0-based month, as before.
export function getSeasonInfo(now = new Date()) {
    const date = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
    const startDate = new Date(2025, 9, 1);
    const monthsDiff = (date.getFullYear() - startDate.getFullYear()) * 12 + (date.getMonth() - startDate.getMonth());
    return { number: monthsDiff + 1, id: `${date.getFullYear()}-${date.getMonth()}` };
}

// totalXP reconstruction for legacy profiles that lack totalXP:
// sum of past-season XP plus the current monthly XP.
export function reconstructTotalXP(seasonHistory, monthlyXP) {
    let total = toNonNegativeNumber(monthlyXP);
    if (seasonHistory && typeof seasonHistory === 'object') {
        for (const season of Object.values(seasonHistory)) {
            total += toNonNegativeNumber(season?.xp);
        }
    }
    return total;
}
