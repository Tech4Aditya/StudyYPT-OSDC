// Static game data: avatars, leagues, shop, achievements, study pass
export const AVATAR_OPTIONS = [
    { id: 'default', url: 'https://placehold.co/128x128/01040a/00ffff?text=S' },
    { id: 'bronze', name: 'Bronze League', url: 'assets/leagues/bronze.jpeg' },
    { id: 'silver', name: 'Silver League', url: 'assets/leagues/silver.jpeg' },
    { id: 'gold', name: 'Gold League', url: 'assets/leagues/gold.jpeg' },
    { id: 'platinum', name: 'Platinum League', url: 'assets/leagues/platinum.jpeg' },
    { id: 'diamond', name: 'Diamond League', url: 'assets/leagues/diamond.jpeg' },
    { id: 'legend', name: 'Legend League', url: 'assets/leagues/legend.jpeg' },
    { id: 'avatar_rocket', url: 'https://placehold.co/128x128/9333ea/ffffff?text=🚀' },
    { id: 'avatar_brain', url: 'https://placehold.co/128x128/be123c/ffffff?text=🧠' },
    { id: 'avatar_atom', url: 'https://placehold.co/128x128/16a34a/ffffff?text=⚛️' },
    { id: 'avatar_book', url: 'https://placehold.co/128x128/ca8a04/ffffff?text=📚' },
    { id: 'avatar_globe', url: 'https://placehold.co/128x128/0284c7/ffffff?text=🌍' },
    { id: 'viper', name: 'Viper', url: 'https://placehold.co/128x128/FFC300/000000?text=V' },
    { id: 'apex', name: 'Apex', url: 'https://placehold.co/128x128/DAF7A6/000000?text=A' },
    { id: 'rebel', name: 'Rebel', url: 'https://placehold.co/128x128/FF5733/000000?text=R' }
];
export const QUOTES = [ { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" }, { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" }, { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill"} ];
export const LEAGUES = [
    { id: 'bronze', name: "Bronze", minXP: 0, iconUrl: "assets/leagues/bronze.jpeg" },
    { id: 'silver', name: "Silver", minXP: 500, iconUrl: "assets/leagues/silver.jpeg" },
    { id: 'gold', name: "Gold", minXP: 1000, iconUrl: "assets/leagues/gold.jpeg" },
    { id: 'platinum', name: "Platinum", minXP: 3000, iconUrl: "assets/leagues/platinum.jpeg" },
    { id: 'diamond', name: "Diamond", minXP: 4000, iconUrl: "assets/leagues/diamond.jpeg" },
    { id: 'legend', name: "Legend", minXP: 5000, iconUrl: "assets/leagues/legend.jpeg" }
];
export const SHOP_ITEMS = [
    { id: 'viper', type: 'avatar', name: 'Viper Avatar', description: 'A sleek, serpentine avatar.', cost: 1000, currency: 'coins' },
    { id: 'apex', type: 'avatar', name: 'Apex Avatar', description: 'Reach the peak of style.', cost: 500, currency: 'sp' },
    { id: 'rebel', type: 'avatar', name: 'Rebel Avatar', description: 'For the operative who walks their own path.', cost: 2500, currency: 'coins' },
    { id: 'title_cyber_ninja', type: 'title', name: 'Title: Cyber-Ninja', description: 'A title for the swift and silent.', cost: 1000, currency: 'sp', icon: 'fa-user-ninja' },
    { id: 'title_quant', type: 'title', name: 'Title: The Quant', description: 'For the master of numbers.', cost: 1500, currency: 'sp', icon: 'fa-calculator' },
    { id: 'title_physicist', type: 'title', name: 'Title: The Physicist', description: 'For the explorer of reality.', cost: 3000, currency: 'coins', icon: 'fa-atom' },
    { id: 'title_founder', type: 'title', name: 'Title: Founder', description: 'For the original creator.', cost: 999999, currency: 'sp', icon: 'fa-crown', hidden: true },
    { id: 'title_verified', type: 'title', name: 'Title: Verified', description: 'Show off your official status.', cost: 1, currency: 'coins', icon: 'fa-check-circle' },
    { id: 'sp_pack_1', type: 'currency', name: '100 SP Pack', description: 'Get 100 SP for 2000 Coins.', cost: 2000, currency: 'coins' },
];
export const MOCK_ACHIEVEMENTS = [
    // Common
    { id: 'first_mission', name: 'First Mission', description: 'Complete your first task', icon: 'fa-shoe-prints', achieved: false, rarity: 'Common' },
    { id: 'task_master', name: 'Task Master', description: 'Complete 10 tasks', icon: 'fa-tasks', achieved: false, rarity: 'Common' },
    { id: 'first_friend', name: 'Social Operative', description: 'Add your first friend', icon: 'fa-user-friends', achieved: false, rarity: 'Common' },
    { id: 'first_title', name: 'Callsign Acquired', description: 'Equip a title for the first time', icon: 'fa-id-badge', achieved: false, rarity: 'Common' },
    { id: 'polymath', name: 'Polymath', description: 'Complete tasks in 3 different subjects', icon: 'fa-brain', achieved: false, rarity: 'Common' },
    // Rare
    { id: 'level_5', name: 'Ascendant', description: 'Reach Level 5', icon: 'fa-arrow-up', achieved: false, rarity: 'Rare' },
    { id: 'task_veteran', name: 'Mission Specialist', description: 'Complete 50 tasks', icon: 'fa-rocket', achieved: false, rarity: 'Rare' },
    { id: 'study_hours_50', name: 'Dedicated Learner', description: 'Log 50 hours of study', icon: 'fa-clock', achieved: false, rarity: 'Rare' },
    { id: 'silver_rank', name: 'Silver Tier', description: 'Reach Silver League', icon: 'fa-shield-alt', achieved: false, rarity: 'Rare' },
    // Legendary
    { id: 'legendary_scholar', name: 'Golden Scholar', description: 'Reach Gold League', icon: 'fa-graduation-cap', achieved: false, rarity: 'Legendary' },
    // Mythic
    { id: 'centurion', name: 'Centurion', description: 'Complete 100 tasks', icon: 'fa-shield-halved', achieved: false, rarity: 'Mythic' },
    { id: 'mythic_chronomancer', name: 'Mythic Chronomancer', description: 'Log 100 hours of study', icon: 'fa-hourglass-half', achieved: false, rarity: 'Mythic' },
    { id: 'level_50', name: 'Veteran', description: 'Reach Level 50', icon: 'fa-user-shield', achieved: false, rarity: 'Mythic' },
    { id: 'legend_rank', name: 'Legendary', description: 'Reach Legend League', icon: 'fa-star', achieved: false, rarity: 'Mythic' }
];
export const STUDY_PASS_REWARDS = [
    { xp: 1000, type: 'coins', value: 50 },
    { xp: 2000, type: 'sp', value: 30 },
    { xp: 3000, type: 'avatar', value: 'avatar_rocket' },
    { xp: 4000, type: 'coins', value: 200 },
    { xp: 5000, type: 'sp', value: 60 },
    { xp: 6000, type: 'avatar', value: 'avatar_brain' },
    { xp: 7000, type: 'coins', value: 400 },
    { xp: 8000, type: 'avatar', value: 'avatar_atom' },
    { xp: 9000, type: 'sp', value: 150 },
    { xp: 10000, type: 'avatar', value: 'avatar_globe' }
];
