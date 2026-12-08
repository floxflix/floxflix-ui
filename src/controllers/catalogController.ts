import { AxiosInstance, AxiosProgressEvent, AxiosResponse } from "axios";
import { createApiClient } from "./apiClient";

export type CatalogContentType = "movie" | "tvshow";
export type CatalogStatus = "In-Progress" | "Ready" | "Failed";

export interface Episode {
    id?: string;
    episode_number: number;
    title?: string;
    duration_seconds?: number;
    file_path?: string;
    thumbail_path?: string;
    status?: string;
    skip_intro_display_message?: string;
    intro_start_time?: string;
    intro_end_time?: string;
    next_episode_time?: string;
    created_at?: string;
    updated_at?: string;
}

export interface Season {
    season_number: number;
    episodes: Episode[];
}

export interface CatalogItem {
    id: string;
    uuid: string;
    title: string;
    type: CatalogContentType;
    release_year: number;
    genre?: string[] | null;
    rating: number;
    maturity_rating?: string;
    description?: string;
    cast?: string[] | null;
    duration_seconds?: number;
    file_path?: string;
    bg_image?: string;
    skip_intro_display_message?: string;
    intro_start_time?: string;
    intro_end_time?: string;
    default_next_episode_offset_seconds?: number | null;
    status: CatalogStatus | string;
    source?: string;
    source_ref?: string;
    seasons?: Season[];
    created_at: string;
    updated_at: string;
}

export interface Pagination {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
}

export interface PaginatedCatalogResponse {
    status: string;
    data: CatalogItem[] | null;
    pagination: Pagination;
}

export interface ListVideosParams {
    page?: number;
    per_page?: number;
}

export interface CreateCatalogResponse {
    status: string;
    id: string;
    queued?: number;
}

export interface CreateEpisodeRequest extends Episode {
    season: number;
}

export interface CreateEpisodeResponse {
    status: string;
    uuid: string;
    season: number;
    episode: number;
    queued: number;
}

export interface AddEpisodeResponse {
    status: string;
    message: string;
}

export interface UpdateEpisodeRequest {
    title?: string;
    skip_intro_display_message?: string;
    intro_start_time?: string;
    intro_end_time?: string;
    next_episode_time?: string;
}

export interface UpdateEpisodeResponse {
    message: string;
}

export type ConversionJobStatus =
    | "pending"
    | "processing"
    | "completed"
    | "failed"
    | "cancelled";

export interface ConversionQueueJob {
    id?: string;
    uuid: string;
    input_path: string;
    output_dir: string;
    output_name: string;
    content_type: CatalogContentType | string;
    thumbail_path?: string;
    duration_seconds?: number;
    season?: number;
    episode?: number;
    status: ConversionJobStatus;
    progress_percent?: number;
    attempts?: number;
    max_attempts?: number;
    source?: string;
    worker_id?: string;
    error?: string;
    queued_at: string;
    completed_at?: string | null;
}

export interface QueueInfoResponse {
    running: boolean;
    total: number;
    pending: number;
    processing: number;
    completed: number;
    failed: number;
    cancelled?: number;
    jobs: ConversionQueueJob[];
}

export interface QueueStatusResponse {
    status: string;
    message?: string;
    removed?: number;
}

export interface IngestedFile {
    file_unique_id: string;
    catalog_item_id: string;
    season_number?: number | null;
    episode_number?: number | null;
    ingested_at: string;
}

export interface DeleteIngestedFileResponse {
    status: string;
}

export class CatalogController {
    api: AxiosInstance;

    constructor() {
        this.api = createApiClient();
    }

    async listCatalog(): Promise<AxiosResponse<CatalogItem[]>> {
        return await this.api.get<CatalogItem[]>("/videos");
    }

    async listVideosByType(
        type: string,
        params?: ListVideosParams
    ): Promise<AxiosResponse<PaginatedCatalogResponse>> {
        return await this.api.get<PaginatedCatalogResponse>(`/videos/${type}/list`, {
            params,
        });
    }

    async getCatalog(id: string): Promise<AxiosResponse<CatalogItem>> {
        return await this.api.get<CatalogItem>(`/videos/${id}/details`);
    }

    async getEpisode(id: string, season: string | number): Promise<AxiosResponse<Episode[]>> {
        return await this.api.get<Episode[]>(`/videos/${id}/season/${season}`);
    }

    async createCatalog(data: Partial<CatalogItem>): Promise<AxiosResponse<CreateCatalogResponse>> {
        return await this.api.post<CreateCatalogResponse>("/videos", data);
    }

    async uploadFile(
        data: FormData,
        onUploadProgress?: (event: AxiosProgressEvent) => void
    ): Promise<AxiosResponse<CreateCatalogResponse>> {
        return await this.api.post<CreateCatalogResponse>("/videos/upload", data, {
            onUploadProgress,
        });
    }

    async createEpisode(
        id: string,
        data: CreateEpisodeRequest
    ): Promise<AxiosResponse<CreateEpisodeResponse>> {
        return await this.api.post<CreateEpisodeResponse>(`/videos/${id}/new-episode`, data);
    }

    async addEpisode(
        id: string,
        data: FormData,
        onUploadProgress?: (event: AxiosProgressEvent) => void
    ): Promise<AxiosResponse<AddEpisodeResponse>> {
        return await this.api.put<AddEpisodeResponse>(`/videos/${id}/new-episode`, data, {
            onUploadProgress,
        });
    }

    async updateEpisode(
        id: string,
        season: string | number,
        episode: string | number,
        data: UpdateEpisodeRequest
    ): Promise<AxiosResponse<UpdateEpisodeResponse>> {
        return await this.api.put<UpdateEpisodeResponse>(
            `/videos/${id}/season/${season}/episode/${episode}`,
            data
        );
    }

    async getQueueInfo(): Promise<AxiosResponse<QueueInfoResponse>> {
        return await this.api.get<QueueInfoResponse>("/videos/queue/info");
    }

    async startQueue(): Promise<AxiosResponse<QueueStatusResponse>> {
        return await this.api.post<QueueStatusResponse>("/videos/queue/start");
    }

    async cleanupQueue(): Promise<AxiosResponse<QueueStatusResponse>> {
        return await this.api.post<QueueStatusResponse>("/videos/queue/cleanup");
    }

    async listIngestedFiles(catalogId: string): Promise<AxiosResponse<IngestedFile[]>> {
        return await this.api.get<IngestedFile[]>(`/videos/${catalogId}/ingested`);
    }

    async deleteIngestedFile(
        fileUniqueId: string
    ): Promise<AxiosResponse<DeleteIngestedFileResponse>> {
        return await this.api.delete<DeleteIngestedFileResponse>(
            `/ingested/${encodeURIComponent(fileUniqueId)}`
        );
    }
}
