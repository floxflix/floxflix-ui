import { AxiosInstance, AxiosResponse } from "axios";
import { createApiClient } from "./apiClient";

export interface Viewer {
    id: string;
    uuid: string;
    name: string;
    color: string;
    use_pin: boolean;
    status?: string;
    user_uuid: string;
    max_maturity_rating?: string;
    preferred_audio_lang?: string;
    preferred_subtitle_lang?: string;
    created_at: string;
    updated_at?: string;
}

export interface CreateViewerRequest {
    name: string;
    color?: string;
    pin?: string;
    use_pin?: boolean;
    status?: string;
}

export interface UpdateViewerRequest {
    name?: string;
    color?: string;
    pin?: string;
    use_pin?: boolean;
    status?: string;
    max_maturity_rating?: string;
    preferred_audio_lang?: string;
    preferred_subtitle_lang?: string;
}

export interface CreateViewerResponse {
    status: string;
    id: string;
}

export interface ViewerStatusResponse {
    status: string;
}

export class ViewersController {
    api: AxiosInstance;

    constructor() {
        this.api = createApiClient();
    }

    async listViewers(): Promise<AxiosResponse<Viewer[]>> {
        return await this.api.get<Viewer[]>('/viewers');
    }

    async listViewersByUser(uuid: string): Promise<AxiosResponse<Viewer[]>> {
        return await this.api.get<Viewer[]>(`/viewers/user/${uuid}`);
    }

    async getViewer(uuid: string): Promise<AxiosResponse<Viewer>> {
        return await this.api.get<Viewer>(`/viewers/${uuid}`);
    }

    async createViewer(viewer: CreateViewerRequest): Promise<AxiosResponse<CreateViewerResponse>> {
        return await this.api.post<CreateViewerResponse>('/viewers', viewer);
    }

    async updateViewer(uuid: string, viewer: UpdateViewerRequest): Promise<AxiosResponse<ViewerStatusResponse>> {
        return await this.api.put<ViewerStatusResponse>(`/viewers/${uuid}`, viewer);
    }

    async deleteViewer(uuid: string): Promise<AxiosResponse<ViewerStatusResponse>> {
        return await this.api.delete<ViewerStatusResponse>(`/viewers/${uuid}`);
    }
}
