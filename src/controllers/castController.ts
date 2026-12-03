import { AxiosInstance, AxiosResponse } from "axios";
import { createApiClient } from "./apiClient";

export interface CastMember {
    id: string;
    uuid: string;
    name: string;
    birth_date?: string;
    nationality?: string;
    gender?: string;
    created_at: string;
    updated_at: string;
}

export interface CreateCastRequest {
    name: string;
    birth_date: string;
    nationality: string;
    gender: string;
}

export interface UpdateCastRequest {
    name?: string;
    birth_date?: string;
    nationality?: string;
    gender?: string;
}

export interface GetCastResponse {
    status: string;
    genre: CastMember;
}

export interface CastMutationResponse {
    status: string;
    id: string;
}

export class CastController {
    api: AxiosInstance;

    constructor() {
        this.api = createApiClient();
    }

    async listCast(): Promise<AxiosResponse<CastMember[]>> {
        return await this.api.get<CastMember[]>('/cast');
    }

    async getCastById(id: string): Promise<AxiosResponse<GetCastResponse>> {
        return await this.api.get<GetCastResponse>(`/cast/${id}`);
    }

    async createCast(data: CreateCastRequest): Promise<AxiosResponse<CastMutationResponse>> {
        return await this.api.post<CastMutationResponse>('/cast', data);
    }

    async updateCastById(id: string, data: UpdateCastRequest): Promise<AxiosResponse<CastMutationResponse>> {
        return await this.api.put<CastMutationResponse>(`/cast/${id}`, data);
    }

    async deleteCastById(id: string): Promise<AxiosResponse<CastMutationResponse>> {
        return await this.api.delete<CastMutationResponse>(`/cast/${id}`);
    }
}
