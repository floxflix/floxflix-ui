import { AxiosInstance, AxiosResponse } from "axios";
import { createApiClient } from "./apiClient";

export interface Genre {
    id: string;
    uuid: string;
    genre: string;
    created_at: string;
    updated_at: string;
}

export interface GenreRequest {
    genre: string;
}

export interface GetGenreResponse {
    status: string;
    genre: Genre;
}

export interface GenreMutationResponse {
    status: string;
    id: string;
}

export class GenresController {
    api: AxiosInstance;

    constructor() {
        this.api = createApiClient();
    }

    async listGenres(): Promise<AxiosResponse<Genre[]>> {
        return await this.api.get<Genre[]>('/genres');
    }

    async getGenreById(id: string): Promise<AxiosResponse<GetGenreResponse>> {
        return await this.api.get<GetGenreResponse>(`/genres/${id}`);
    }

    async createGenre(data: GenreRequest): Promise<AxiosResponse<GenreMutationResponse>> {
        return await this.api.post<GenreMutationResponse>('/genres', data);
    }

    async updateGenreById(id: string, data: GenreRequest): Promise<AxiosResponse<GenreMutationResponse>> {
        return await this.api.put<GenreMutationResponse>(`/genres/${id}`, data);
    }

    async deleteGenreById(id: string): Promise<AxiosResponse<GenreMutationResponse>> {
        return await this.api.delete<GenreMutationResponse>(`/genres/${id}`);
    }
}
