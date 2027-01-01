// --- FIREBASE & STATE ---
export let app, auth, db;
export let userData;
export let isLoginMode = true;
export let unsubscribeUser;
export let currentCalendarDate = new Date();
export let allUsersCache = [];
export let incomingRequestsCache = [];
export let socialListeners = [];
export let allUsersListenerAttached = false;
export let botsData = [];
export let confirmCallback = null; // For the custom confirmation modal

// Imported bindings are live but read-only, so reassign through these setters.
export function setApp(value) {
    app = value;
}

export function setAuth(value) {
    auth = value;
}

export function setDb(value) {
    db = value;
}

export function setUserData(value) {
    userData = value;
}

export function setIsLoginMode(value) {
    isLoginMode = value;
}

export function setUnsubscribeUser(value) {
    unsubscribeUser = value;
}

export function setAllUsersCache(value) {
    allUsersCache = value;
}

export function setIncomingRequestsCache(value) {
    incomingRequestsCache = value;
}

export function setSocialListeners(value) {
    socialListeners = value;
}

export function setAllUsersListenerAttached(value) {
    allUsersListenerAttached = value;
}

export function setConfirmCallback(value) {
    confirmCallback = value;
}
