import { AxiosInstance, AxiosResponse } from "axios";
import { createApiClient } from "./apiClient";
import { env } from "../env";

export interface WatchProgress {
    viewer_id: string;
    catalog_item_id: string;
    season_number: number;
    episode_number: number;
    position_seconds: number;
    duration_seconds: number;
    completed: boolean;
    completed_at?: string | null;
    updated_at: string;
}

export interface ContinueWatchingItem {
    catalog_item_id: string;
    season_number: number;
    episode_number: number;
    position_seconds: number;
    duration_seconds: number;
    updated_at: string;
    title: string;
    type: "movie" | "tvshow" | string;
    bg_image?: string;
}

export interface UpsertWatchProgressRequest {
    content_uuid: string;
    season: number;
    episode: number;
    position_seconds: number;
}

export interface DeleteProgressParams {
    season?: number;
    episode?: number;
}

const baseURL = `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}`;

export class WatchProgressController {
    api: AxiosInstance;

    constructor() {
        this.api = createApiClient();
    }

    async upsertProgress(
        viewerUuid: string,
        payload: UpsertWatchProgressRequest
    ): Promise<AxiosResponse<WatchProgress>> {
        return await this.api.put<WatchProgress>(`/viewers/${viewerUuid}/progress`, payload);
    }

    /**
     * Unload-safe POST variant using `navigator.sendBeacon` (cookie-authenticated).
     */
    sendBeaconProgress(viewerUuid: string, payload: UpsertWatchProgressRequest): boolean {
        if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") {
            return false;
        }
        const url = `${baseURL}/viewers/${encodeURIComponent(viewerUuid)}/progress`;
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        return navigator.sendBeacon(url, blob);
    }

    async getContinueWatching(
        viewerUuid: string,
        limit: number = 20
    ): Promise<AxiosResponse<ContinueWatchingItem[]>> {
        return await this.api.get<ContinueWatchingItem[]>(
            `/viewers/${viewerUuid}/continue-watching`,
            { params: { limit } }
        );
    }

    async getCatalogProgress(
        viewerUuid: string,
        catalogId: string
    ): Promise<AxiosResponse<WatchProgress[]>> {
        return await this.api.get<WatchProgress[]>(
            `/viewers/${viewerUuid}/progress/${catalogId}`
        );
    }

    async deleteProgress(
        viewerUuid: string,
        catalogId: string,
        params?: DeleteProgressParams
    ): Promise<AxiosResponse<{ status: string }>> {
        return await this.api.delete<{ status: string }>(
            `/viewers/${viewerUuid}/progress/${catalogId}`,
            { params }
        );
    }
}
