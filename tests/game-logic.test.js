import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { LEAGUES, MOCK_ACHIEVEMENTS, STUDY_PASS_REWARDS } from '../js/constants.js';
import {
    MAX_LEVEL,
    getLeagueForXP,
    getNextLeague,
    getLeagueProgress,
    isXPInLeague,
    getPlayersInLeague,
    getUnlockedLeagueIds,
    getXPForNextLevel,
    getLevelProgressPercent,
    applyXPGain,
    getTaskRewards,
    getCompletionRewards,
    getUnlockedStudyPassTierCount,
    getStudyPassProgress,
    canClaimStudyPassReward,
    getCompletedTasks,
    countCompletedTasks,
    getUniqueCompletedSubjects,
    countUniqueCompletedSubjects,
    getEarnedAchievementIds,
    getNewlyEarnedAchievementIds,
    mergeMissingAchievements,
    getSeasonInfo,
    reconstructTotalXP,
} from '../js/game-logic.js';

describe('league calculation', () => {
    test('maps monthly XP to the league thresholds from constants.js', () => {
        const cases = [
            [0, 'bronze'], [499, 'bronze'], [500, 'silver'], [999, 'silver'],
            [1000, 'gold'], [2999, 'gold'], [3000, 'platinum'], [3999, 'platinum'],
            [4000, 'diamond'], [4999, 'diamond'], [5000, 'legend'], [999999, 'legend'],
        ];
        for (const [xp, id] of cases) {
            assert.equal(getLeagueForXP(xp).id, id, `xp=${xp}`);
        }
    });

    test('treats invalid XP as bronze', () => {
        for (const xp of [undefined, null, NaN, -10, 'not-a-number']) {
            assert.equal(getLeagueForXP(xp).id, 'bronze');
        }
        assert.equal(getLeagueForXP(100, []), null);
    });

    test('returns the next league, or null at the top', () => {
        assert.equal(getNextLeague(0).id, 'silver');
        assert.equal(getNextLeague(500).id, 'gold');
        assert.equal(getNextLeague(5000), null);
    });

    test('progress towards the next league', () => {
        assert.deepEqual(getLeagueProgress(750), {
            league: LEAGUES[1],
            nextLeague: LEAGUES[2],
            xpIntoLeague: 250,
            xpToNextLeague: 500,
            xpRemainingToNextLeague: 250,
            progressPercent: 50,
        });
        const top = getLeagueProgress(5000);
        assert.equal(top.league.id, 'legend');
        assert.equal(top.nextLeague, null);
        assert.equal(top.xpRemainingToNextLeague, 0);
        assert.equal(top.progressPercent, 100);
    });

    test('league membership is a [minXP, nextMinXP) range', () => {
        assert.equal(isXPInLeague(600, 'silver'), true);
        assert.equal(isXPInLeague(1000, 'silver'), false);
        assert.equal(isXPInLeague(5000, 'legend'), true);
        assert.equal(isXPInLeague(600, 'does-not-exist'), false);

        const players = [{ monthlyXP: 100 }, { monthlyXP: 600 }, { monthlyXP: 1200 }, {}, null];
        assert.deepEqual(getPlayersInLeague(players, 'silver'), [{ monthlyXP: 600 }]);
        assert.deepEqual(getPlayersInLeague(players, LEAGUES[0]), [{ monthlyXP: 100 }, {}, null]);
        assert.deepEqual(getPlayersInLeague(null, 'silver'), []);
    });

    test('unlocked league ids grow with XP', () => {
        assert.deepEqual(getUnlockedLeagueIds(0), ['bronze']);
        assert.deepEqual(getUnlockedLeagueIds(1000), ['bronze', 'silver', 'gold']);
        assert.equal(getUnlockedLeagueIds(99999).length, LEAGUES.length);
    });

    test('does not rely on (or mutate) the order of the leagues array', () => {
        const reversed = [...LEAGUES].reverse();
        assert.equal(getLeagueForXP(750, reversed).id, 'silver');
        assert.deepEqual(reversed.map(l => l.id), [...LEAGUES].map(l => l.id).reverse());
    });
});

describe('level / XP maths', () => {
    test('XP needed for the next level follows floor(level^1.2 * 100)', () => {
        assert.equal(getXPForNextLevel(1), 100);
        assert.equal(getXPForNextLevel(2), 229);
        assert.equal(getXPForNextLevel(5), 689);
        assert.equal(getXPForNextLevel(0), 100); // invalid levels clamp to 1
    });

    test('level progress percent is clamped to 0-100', () => {
        assert.equal(getLevelProgressPercent(1, 0), 0);
        assert.equal(getLevelProgressPercent(1, 50), 50);
        assert.equal(getLevelProgressPercent(1, 250), 100);
        assert.equal(getLevelProgressPercent(3, 373), 100);
    });

    test('applyXPGain levels up and carries the remainder', () => {
        assert.deepEqual(applyXPGain({ level: 1, xp: 0 }, 99), { level: 1, xp: 99, levelsGained: 0, leveledUp: false });
        assert.deepEqual(applyXPGain({ level: 1, xp: 0 }, 100), { level: 2, xp: 0, levelsGained: 1, leveledUp: true });
        assert.deepEqual(applyXPGain({ level: 1, xp: 90 }, 150), { level: 2, xp: 140, levelsGained: 1, leveledUp: true });
    });

    test('applyXPGain can level up more than once but respects the cap', () => {
        assert.deepEqual(applyXPGain({ level: 1, xp: 0 }, 400), { level: 3, xp: 71, levelsGained: 2, leveledUp: true });
        const capped = applyXPGain({ level: MAX_LEVEL, xp: 10 }, 500);
        assert.equal(capped.level, MAX_LEVEL);
        assert.equal(capped.xp, 510);
    });

    test('applyXPGain ignores invalid gains and does not mutate its input', () => {
        const current = { level: 2, xp: 10 };
        assert.deepEqual(applyXPGain(current, -50), { level: 2, xp: 10, levelsGained: 0, leveledUp: false });
        assert.deepEqual(applyXPGain(current, NaN), { level: 2, xp: 10, levelsGained: 0, leveledUp: false });
        assert.deepEqual(current, { level: 2, xp: 10 });
    });

    test('task rewards come from the duration', () => {
        assert.deepEqual(getTaskRewards(1), { xp: 30, coins: 15, sp: 3 });
        assert.deepEqual(getTaskRewards(2), { xp: 50, coins: 25, sp: 5 });
        assert.deepEqual(getTaskRewards('2'), { xp: 50, coins: 25, sp: 5 });
        assert.deepEqual(getTaskRewards(1.5), { xp: 40, coins: 20, sp: 4 });
    });

    test('task rewards reject invalid durations', () => {
        for (const duration of [0, -1, '', 'abc', undefined, NaN]) {
            assert.equal(getTaskRewards(duration), null, `duration=${duration}`);
        }
    });

    test('partial completion halves rewards (floored), full pays the rest', () => {
        const task = { xp: 31, coins: 15, sp: 3 };
        assert.deepEqual(getCompletionRewards(task, 'partial'), { xp: 15, coins: 7, sp: 1 });
        assert.deepEqual(getCompletionRewards(task, 'completed'), { xp: 31, coins: 15, sp: 3 });
        assert.deepEqual(getCompletionRewards({}, 'completed'), { xp: 0, coins: 0, sp: 0 });
    });
});

describe('study pass', () => {
    test('unlocked tier count follows the reward thresholds', () => {
        assert.equal(getUnlockedStudyPassTierCount(0), 0);
        assert.equal(getUnlockedStudyPassTierCount(999), 0);
        assert.equal(getUnlockedStudyPassTierCount(1000), 1);
        assert.equal(getUnlockedStudyPassTierCount(2500), 2);
        assert.equal(getUnlockedStudyPassTierCount(10000), STUDY_PASS_REWARDS.length);
        assert.equal(getUnlockedStudyPassTierCount(99999), STUDY_PASS_REWARDS.length);
    });

    test('progress towards the next tier and overall percent', () => {
        const progress = getStudyPassProgress(1500);
        assert.equal(progress.unlockedTiers, 1);
        assert.equal(progress.totalTiers, STUDY_PASS_REWARDS.length);
        assert.equal(progress.totalXPNeeded, 10000);
        assert.equal(progress.isMaxed, false);
        assert.equal(progress.currentTierXP, 1000);
        assert.equal(progress.nextTierXP, 2000);
        assert.equal(progress.xpTowardsNext, 500);
        assert.equal(progress.xpNeededForNext, 1000);
        assert.equal(progress.percentToNextTier, 50);
        assert.equal(progress.percent, 15);
    });

    test('maxed-out progress', () => {
        const progress = getStudyPassProgress(12345);
        assert.equal(progress.isMaxed, true);
        assert.equal(progress.nextTier, null);
        assert.equal(progress.percent, 100);
        assert.equal(progress.percentToNextTier, 100);
    });

    test('a reward can only be claimed once it is unlocked and unclaimed', () => {
        assert.equal(canClaimStudyPassReward(1000, [], 0), true);
        assert.equal(canClaimStudyPassReward(999, [], 0), false);
        assert.equal(canClaimStudyPassReward(2000, [0], 0), false);
        assert.equal(canClaimStudyPassReward(2000, [0], 1), true);
        assert.equal(canClaimStudyPassReward(2000, new Set([1]), 1), false);
        assert.equal(canClaimStudyPassReward(99999, [], 99), false);
        assert.equal(canClaimStudyPassReward(99999, [], -1), false);
    });
});

describe('achievements', () => {
    const tasks = {
        '2026-01-01': [
            { status: 'completed', subject: 'Maths' },
            { status: 'pending', subject: 'Biology' },
            { status: 'partial', subject: 'Biology' },
        ],
        '2026-01-02': [{ status: 'completed', subject: 'Maths' }],
    };

    test('counts completed/partial tasks across days, ignores pending', () => {
        assert.equal(countCompletedTasks(tasks), 3);
        assert.equal(countCompletedTasks(Object.values(tasks).flat()), 3);
        assert.equal(countCompletedTasks(null), 0);
        assert.equal(getCompletedTasks(tasks).length, 3);
    });

    test('unique subjects of completed tasks', () => {
        assert.deepEqual(getUniqueCompletedSubjects(tasks), ['Maths', 'Biology']);
        assert.equal(countUniqueCompletedSubjects(tasks), 2);
    });

    test('no stats, no achievements', () => {
        assert.deepEqual(getEarnedAchievementIds({}), []);
        assert.deepEqual(getEarnedAchievementIds(), []);
    });

    test('task, hours, level, league and subject thresholds', () => {
        assert.deepEqual(
            getEarnedAchievementIds({ completedTasks: 10, totalHoursStudied: 50, level: 5, monthlyXP: 500, uniqueSubjects: 3 }),
            ['first_mission', 'task_master', 'study_hours_50', 'level_5', 'silver_rank', 'polymath'],
        );
    });

    test('league achievements are thresholds: Gold implies Silver was reached', () => {
        const earned = getEarnedAchievementIds({ monthlyXP: 1000 });
        assert.ok(earned.includes('silver_rank'));
        assert.ok(earned.includes('legendary_scholar'));
        assert.ok(!earned.includes('legend_rank'));
    });

    test('maxing every stat earns every tracked achievement, in order', () => {
        assert.deepEqual(
            getEarnedAchievementIds({ completedTasks: 100, totalHoursStudied: 100, level: 50, monthlyXP: 5000, uniqueSubjects: 3 }),
            ['first_mission', 'task_master', 'task_veteran', 'centurion', 'study_hours_50', 'mythic_chronomancer', 'level_5', 'level_50', 'silver_rank', 'legendary_scholar', 'legend_rank', 'polymath'],
        );
    });

    test('stats can be derived from a tasks object', () => {
        assert.deepEqual(getEarnedAchievementIds({ tasks }), ['first_mission']);
    });

    test('newly earned excludes already-achieved ids (strings, objects or a Set)', () => {
        const stats = { completedTasks: 10, monthlyXP: 500 };
        assert.deepEqual(getNewlyEarnedAchievementIds(stats, ['first_mission']), ['task_master', 'silver_rank']);
        assert.deepEqual(getNewlyEarnedAchievementIds(stats, [{ id: 'first_mission', achieved: true }]), ['task_master', 'silver_rank']);
        assert.deepEqual(getNewlyEarnedAchievementIds(stats, new Set(['first_mission', 'task_master', 'silver_rank'])), []);
        assert.deepEqual(getNewlyEarnedAchievementIds(stats), ['first_mission', 'task_master', 'silver_rank']);
    });

    test('mergeMissingAchievements adds only the missing templates, without mutating', () => {
        const existing = [{ id: 'first_mission', achieved: true }];
        const merged = mergeMissingAchievements(existing);
        assert.equal(merged.length, MOCK_ACHIEVEMENTS.length);
        assert.deepEqual(merged[0], { id: 'first_mission', achieved: true });
        assert.equal(existing.length, 1);
        assert.equal(mergeMissingAchievements(undefined).length, MOCK_ACHIEVEMENTS.length);
        assert.equal(mergeMissingAchievements(MOCK_ACHIEVEMENTS).length, MOCK_ACHIEVEMENTS.length);
    });
});

describe('seasons and totals', () => {
    test('season number/id count from October 2025', () => {
        assert.deepEqual(getSeasonInfo(new Date(2025, 9, 1)), { number: 1, id: '2025-9' });
        assert.deepEqual(getSeasonInfo(new Date(2026, 0, 15)), { number: 4, id: '2026-0' });
    });

    test('reconstructTotalXP sums past seasons plus current monthly XP', () => {
        assert.equal(reconstructTotalXP({ '2025-9': { xp: 100 }, '2025-10': { xp: 50 }, bad: {} }, 25), 175);
        assert.equal(reconstructTotalXP(null, 10), 10);
        assert.equal(reconstructTotalXP(undefined, undefined), 0);
    });
});
