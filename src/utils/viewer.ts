import type { WatchProgress } from "../controllers/watchProgressController";

export const VIEWER_UUID_STORAGE_KEY = "viewer_uuid";
export const VIEWER_NAME_STORAGE_KEY = "username";

export const RESUME_MIN_SECONDS = 30;
export const RESUME_REWIND_SECONDS = 5;

export const getActiveViewerId = (): string | null => {
    if (typeof window === "undefined") return null;
    const id = localStorage.getItem(VIEWER_UUID_STORAGE_KEY)?.trim();
    return id || null;
};

export const setActiveViewer = (viewer: { id?: string; uuid?: string; name: string }): void => {
    if (typeof window === "undefined") return;
    const viewerId = viewer.uuid || viewer.id;
    if (viewerId) {
        localStorage.setItem(VIEWER_UUID_STORAGE_KEY, viewerId);
    }
    localStorage.setItem(VIEWER_NAME_STORAGE_KEY, viewer.name);
};

export const clearActiveViewer = (): void => {
    if (typeof window === "undefined") return;
    localStorage.removeItem(VIEWER_UUID_STORAGE_KEY);
    localStorage.removeItem(VIEWER_NAME_STORAGE_KEY);
};

export const progressKey = (seasonNumber: number, episodeNumber: number): string =>
    `${seasonNumber}:${episodeNumber}`;

export const formatTimestamp = (seconds?: number): string => {
    if (!seconds || !Number.isFinite(seconds) || seconds < 0) return "0:00";
    const total = Math.floor(seconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    if (hrs > 0) {
        return `${hrs}:${pad(mins)}:${pad(secs)}`;
    }
    return `${mins}:${pad(secs)}`;
};

export const getProgressPercent = (positionSeconds?: number, durationSeconds?: number): number => {
    if (
        !positionSeconds ||
        !durationSeconds ||
        !Number.isFinite(positionSeconds) ||
        !Number.isFinite(durationSeconds) ||
        durationSeconds <= 0
    ) {
        return 0;
    }
    return Math.min(100, Math.max(0, Math.round((positionSeconds / durationSeconds) * 100)));
};

/**
 * Returns the seek position (in seconds) to resume playback at, or `null` if
 * playback should start from the beginning:
 * - skip when completed
 * - skip when watched < 30s
 * - rewind 5s from the saved position so the viewer can re-orient
 */
export const getResumePosition = (progress?: WatchProgress | null): number | null => {
    if (!progress || progress.completed) {
        return null;
    }
    const pos = progress.position_seconds;
    if (!Number.isFinite(pos) || pos < RESUME_MIN_SECONDS) {
        return null;
    }
    return Math.max(0, pos - RESUME_REWIND_SECONDS);
};
