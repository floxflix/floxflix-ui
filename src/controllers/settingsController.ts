import { AxiosInstance, AxiosResponse } from "axios";
import { createApiClient } from "./apiClient";

export type VideoCopyMode = "strict" | "balanced" | "permissive" | "always" | "never" | "custom";
export type AudioCopyMode = "copy_compatible" | "never";
export type HWAccelMode = "none" | "vaapi" | "nvenc" | "qsv" | "videotoolbox";
export type ImageSubtitlePolicy = "skip_warn" | "ignore";
export type HLSSegmentType = "fmp4" | "mpegts";
export type HLSPlaylistType = "vod" | "event";

export interface VideoCopyConfig {
    mode: VideoCopyMode;
    allowed_codecs: string[];
    allowed_pix_fmts: string[];
    require_progressive: boolean;
    allowed_profiles: string[];
    max_level: number;
    require_x264_header: boolean;
    require_vbv: boolean;
    reject_open_gop: boolean;
    enforce_keyint: boolean;
    max_keyint_multiplier: number;
}

export interface AudioCopyConfig {
    mode: AudioCopyMode;
    allowed_codecs: string[];
    max_channels: number;
}

export interface VideoEncodeConfig {
    codec: string;
    hwaccel: HWAccelMode;
    preset: string;
    crf: number;
    pix_fmt: string;
    profile: string;
    level: string;
    maxrate: string;
    bufsize: string;
    force_keyframes: boolean;
    tonemap_hdr: boolean;
    threads: number;
}

export interface AudioEncodeConfig {
    codec: string;
    bitrate: string;
    channels: number;
    map_all_tracks: boolean;
    surround_passthrough: boolean;
}

export interface SubtitlesConfig {
    extract_text: boolean;
    pickup_sidecar: boolean;
    image_subtitle_policy: ImageSubtitlePolicy;
}

export interface ABRRung {
    name: string;
    height: number;
    video_bitrate: string;
    audio_bitrate: string;
}

export interface AdaptiveStreamingConfig {
    enabled: boolean;
    never_upscale: boolean;
    allow_source_rung_copy: boolean;
    rungs: ABRRung[];
}

export interface HLSConfig {
    segment_time: number;
    segment_type: HLSSegmentType;
    playlist_type: HLSPlaylistType;
    list_size: number;
    independent_segments: boolean;
}

export interface PipelineConfig {
    keep_source: boolean;
}

export interface FFmpegConfig {
    video_copy: VideoCopyConfig;
    audio_copy: AudioCopyConfig;
    video_encode: VideoEncodeConfig;
    audio_encode: AudioEncodeConfig;
    subtitles: SubtitlesConfig;
    adaptive_streaming: AdaptiveStreamingConfig;
    hls: HLSConfig;
    pipeline: PipelineConfig;
}

export interface VideoCopyPresetInfo {
    mode: VideoCopyMode;
    label: string;
    description: string;
    config: VideoCopyConfig;
}

export interface FFmpegPreview {
    copy_command: string;
    transcode_command: string;
    adaptive_streaming_enabled: boolean;
    adaptive_ladder_summary?: string[];
    notes?: string[];
}

export interface FFmpegSettingsResponse {
    status?: string;
    config: FFmpegConfig;
    source: "database" | "default";
    updated_at?: string;
    updated_by?: string;
    presets: VideoCopyPresetInfo[];
    preview: FFmpegPreview;
}

export interface FFmpegPreviewResponse {
    config: FFmpegConfig;
    preview: FFmpegPreview;
}

export const HWACCEL_TO_CODEC: Record<HWAccelMode, string> = {
    none: "libx264",
    nvenc: "h264_nvenc",
    vaapi: "h264_vaapi",
    qsv: "h264_qsv",
    videotoolbox: "h264_videotoolbox",
};

export class SettingsController {
    api: AxiosInstance;

    constructor() {
        this.api = createApiClient();
    }

    async getFFmpegSettings(): Promise<AxiosResponse<FFmpegSettingsResponse>> {
        return await this.api.get<FFmpegSettingsResponse>("/settings/ffmpeg");
    }

    async updateFFmpegSettings(
        config: FFmpegConfig
    ): Promise<AxiosResponse<FFmpegSettingsResponse>> {
        return await this.api.put<FFmpegSettingsResponse>("/settings/ffmpeg", config);
    }

    async resetFFmpegSettings(): Promise<AxiosResponse<FFmpegSettingsResponse>> {
        return await this.api.post<FFmpegSettingsResponse>("/settings/ffmpeg/reset");
    }

    async previewFFmpegSettings(
        config: FFmpegConfig
    ): Promise<AxiosResponse<FFmpegPreviewResponse>> {
        return await this.api.post<FFmpegPreviewResponse>("/settings/ffmpeg/preview", config);
    }
}
