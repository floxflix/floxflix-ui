import { AxiosInstance, AxiosResponse } from "axios";
import { createApiClient } from "./apiClient";

export interface UserAddress {
    street?: string;
    city?: string;
    country?: string;
}

export interface UserProfile {
    first_name?: string;
    last_name?: string;
    date_of_birth?: string;
    address?: UserAddress;
}

export interface User {
    id: string;
    uuid: string;
    username: string;
    email: string;
    avatar?: string;
    role?: string;
    privileges: string[];
    profile?: UserProfile;
    created_at: string;
    updated_at?: string;
}

export interface CreateUserRequest {
    username: string;
    password: string;
    email: string;
    role?: string;
    privileges?: string[];
}

export interface UpdateUserRequest {
    username?: string;
    email?: string;
    password?: string;
    avatar?: string;
    role?: string;
    privileges?: string[];
    profile?: UserProfile;
}

export interface GetUserResponse {
    status: string;
    user: User;
}

export interface UserMutationResponse {
    status: string;
    id: string;
}

export class UsersController {
    api: AxiosInstance;

    constructor() {
        this.api = createApiClient();
    }

    async listUsers(): Promise<AxiosResponse<User[]>> {
        return await this.api.get<User[]>('/users');
    }

    async getUser(id: string): Promise<AxiosResponse<GetUserResponse>> {
        return await this.api.get<GetUserResponse>(`/users/${id}`);
    }

    async createUser(user: CreateUserRequest): Promise<AxiosResponse<UserMutationResponse>> {
        return await this.api.post<UserMutationResponse>('/users', user);
    }

    async updateUser(id: string, user: UpdateUserRequest): Promise<AxiosResponse<UserMutationResponse>> {
        return await this.api.put<UserMutationResponse>(`/users/${id}`, user);
    }

    async deleteUser(id: string): Promise<AxiosResponse<UserMutationResponse>> {
        return await this.api.delete<UserMutationResponse>(`/users/${id}`);
    }
}
