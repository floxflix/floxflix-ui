import type { FFmpegConfig } from "../../../controllers";

export interface HardwareProfilePreset {
    key: string;
    label: string;
    badge: string;
    badgeColor: string;
    description: string;
    highlights: string[];
    config: FFmpegConfig;
}

export const HARDWARE_PROFILE_PRESETS: HardwareProfilePreset[] = [
    {
        key: "raspi",
        label: "Raspberry Pi / ARM SBC",
        badge: "Ultra-Low CPU",
        badgeColor: "green",
        description:
            "Maximizes stream-copy (fast remuxing) with a lightweight fallback encoder and 2-thread cap to avoid overheating on ARM boards.",
        highlights: ["Permissive copy", "libx264 ultrafast", "CRF 26", "2 threads", "Single stream"],
        config: {
            video_copy: {
                mode: "permissive",
                allowed_codecs: ["h264", "hevc"],
                allowed_pix_fmts: ["yuv420p", "yuv420p10le"],
                require_progressive: false,
                allowed_profiles: [],
                max_level: 51,
                require_x264_header: false,
                require_vbv: false,
                reject_open_gop: false,
                enforce_keyint: false,
                max_keyint_multiplier: 2.0,
            },
            audio_copy: {
                mode: "copy_compatible",
                allowed_codecs: ["aac", "ac3", "eac3"],
                max_channels: 0,
            },
            video_encode: {
                codec: "libx264",
                hwaccel: "none",
                preset: "ultrafast",
                crf: 26,
                pix_fmt: "yuv420p",
                profile: "main",
                level: "4.1",
                maxrate: "",
                bufsize: "",
                force_keyframes: true,
                tonemap_hdr: false,
                threads: 2,
            },
            audio_encode: {
                codec: "aac",
                bitrate: "128k",
                channels: 2,
                map_all_tracks: false,
                surround_passthrough: false,
            },
            subtitles: {
                extract_text: true,
                pickup_sidecar: true,
                image_subtitle_policy: "ignore",
            },
            adaptive_streaming: {
                enabled: false,
                never_upscale: true,
                allow_source_rung_copy: false,
                rungs: [
                    { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
                    { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
                ],
            },
            hls: {
                segment_time: 10,
                segment_type: "fmp4",
                playlist_type: "vod",
                list_size: 0,
                independent_segments: true,
            },
            pipeline: {
                keep_source: false,
            },
        },
    },
    {
        key: "low_spec",
        label: "Low-Spec PC / NAS",
        badge: "Low CPU",
        badgeColor: "cyan",
        description:
            "Balanced remuxing (allows hardware-encoded H.264 copies) with fast 4-thread software transcoding and single-rendition output.",
        highlights: ["Balanced copy", "libx264 superfast", "CRF 24", "4 threads", "Single stream"],
        config: {
            video_copy: {
                mode: "balanced",
                allowed_codecs: ["h264"],
                allowed_pix_fmts: ["yuv420p"],
                require_progressive: true,
                allowed_profiles: ["Baseline", "Constrained Baseline", "Main", "High"],
                max_level: 42,
                require_x264_header: false,
                require_vbv: false,
                reject_open_gop: true,
                enforce_keyint: true,
                max_keyint_multiplier: 2.0,
            },
            audio_copy: {
                mode: "copy_compatible",
                allowed_codecs: ["aac"],
                max_channels: 0,
            },
            video_encode: {
                codec: "libx264",
                hwaccel: "none",
                preset: "superfast",
                crf: 24,
                pix_fmt: "yuv420p",
                profile: "high",
                level: "4.1",
                maxrate: "",
                bufsize: "",
                force_keyframes: true,
                tonemap_hdr: false,
                threads: 4,
            },
            audio_encode: {
                codec: "aac",
                bitrate: "128k",
                channels: 2,
                map_all_tracks: false,
                surround_passthrough: false,
            },
            subtitles: {
                extract_text: true,
                pickup_sidecar: true,
                image_subtitle_policy: "skip_warn",
            },
            adaptive_streaming: {
                enabled: false,
                never_upscale: true,
                allow_source_rung_copy: false,
                rungs: [
                    { name: "1080p", height: 1080, video_bitrate: "5000k", audio_bitrate: "128k" },
                    { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
                    { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
                ],
            },
            hls: {
                segment_time: 10,
                segment_type: "fmp4",
                playlist_type: "vod",
                list_size: 0,
                independent_segments: true,
            },
            pipeline: {
                keep_source: false,
            },
        },
    },
    {
        key: "smart_tv",
        label: "Smart TV Compatible",
        badge: "Max Compatibility",
        badgeColor: "blue",
        description:
            "Strict H.264 / VBV / keyframe verification for older Smart TVs (Tizen, WebOS, Roku) with stereo AAC and HDR tonemapping.",
        highlights: ["Strict copy", "libx264 veryfast", "CRF 23", "VBV 8M", "Stereo AAC"],
        config: {
            video_copy: {
                mode: "strict",
                allowed_codecs: ["h264"],
                allowed_pix_fmts: ["yuv420p"],
                require_progressive: true,
                allowed_profiles: ["Baseline", "Constrained Baseline", "Main", "High"],
                max_level: 42,
                require_x264_header: true,
                require_vbv: true,
                reject_open_gop: true,
                enforce_keyint: true,
                max_keyint_multiplier: 1.0,
            },
            audio_copy: {
                mode: "copy_compatible",
                allowed_codecs: ["aac"],
                max_channels: 2,
            },
            video_encode: {
                codec: "libx264",
                hwaccel: "none",
                preset: "veryfast",
                crf: 23,
                pix_fmt: "yuv420p",
                profile: "high",
                level: "4.2",
                maxrate: "8000k",
                bufsize: "16000k",
                force_keyframes: true,
                tonemap_hdr: true,
                threads: 0,
            },
            audio_encode: {
                codec: "aac",
                bitrate: "128k",
                channels: 2,
                map_all_tracks: false,
                surround_passthrough: false,
            },
            subtitles: {
                extract_text: true,
                pickup_sidecar: true,
                image_subtitle_policy: "skip_warn",
            },
            adaptive_streaming: {
                enabled: false,
                never_upscale: true,
                allow_source_rung_copy: false,
                rungs: [
                    { name: "1080p", height: 1080, video_bitrate: "5000k", audio_bitrate: "128k" },
                    { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
                    { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
                ],
            },
            hls: {
                segment_time: 6,
                segment_type: "fmp4",
                playlist_type: "vod",
                list_size: 0,
                independent_segments: true,
            },
            pipeline: {
                keep_source: false,
            },
        },
    },
    {
        key: "mini_pc_vaapi",
        label: "Mini-PC / Home Server (VAAPI)",
        badge: "Intel / AMD iGPU",
        badgeColor: "geekblue",
        description:
            "Hardware-accelerated VAAPI encoding with 3-rung Adaptive Bitrate Streaming for smooth remote and multi-device playback.",
        highlights: ["VAAPI HW encode", "ABR 1080p/720p/480p", "CRF 22", "Multi-audio"],
        config: {
            video_copy: {
                mode: "balanced",
                allowed_codecs: ["h264"],
                allowed_pix_fmts: ["yuv420p"],
                require_progressive: true,
                allowed_profiles: ["Baseline", "Constrained Baseline", "Main", "High"],
                max_level: 42,
                require_x264_header: false,
                require_vbv: false,
                reject_open_gop: true,
                enforce_keyint: true,
                max_keyint_multiplier: 2.0,
            },
            audio_copy: {
                mode: "copy_compatible",
                allowed_codecs: ["aac", "eac3"],
                max_channels: 6,
            },
            video_encode: {
                codec: "h264_vaapi",
                hwaccel: "vaapi",
                preset: "fast",
                crf: 22,
                pix_fmt: "yuv420p",
                profile: "high",
                level: "4.2",
                maxrate: "",
                bufsize: "",
                force_keyframes: true,
                tonemap_hdr: true,
                threads: 0,
            },
            audio_encode: {
                codec: "aac",
                bitrate: "160k",
                channels: 2,
                map_all_tracks: true,
                surround_passthrough: false,
            },
            subtitles: {
                extract_text: true,
                pickup_sidecar: true,
                image_subtitle_policy: "skip_warn",
            },
            adaptive_streaming: {
                enabled: true,
                never_upscale: true,
                allow_source_rung_copy: false,
                rungs: [
                    { name: "1080p", height: 1080, video_bitrate: "5000k", audio_bitrate: "128k" },
                    { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
                    { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
                ],
            },
            hls: {
                segment_time: 6,
                segment_type: "fmp4",
                playlist_type: "vod",
                list_size: 0,
                independent_segments: true,
            },
            pipeline: {
                keep_source: false,
            },
        },
    },
    {
        key: "gpu_nvenc",
        label: "High-Spec / GPU Server (NVENC)",
        badge: "NVIDIA + ABR",
        badgeColor: "purple",
        description:
            "High-quality NVIDIA NVENC encoding with full Adaptive Streaming ladder, all audio tracks, EC-3 surround passthrough, and subtitles.",
        highlights: ["NVENC HW encode", "ABR 1080p/720p/480p", "CRF 20", "EC-3 surround"],
        config: {
            video_copy: {
                mode: "balanced",
                allowed_codecs: ["h264"],
                allowed_pix_fmts: ["yuv420p"],
                require_progressive: true,
                allowed_profiles: ["Baseline", "Constrained Baseline", "Main", "High"],
                max_level: 42,
                require_x264_header: false,
                require_vbv: false,
                reject_open_gop: true,
                enforce_keyint: true,
                max_keyint_multiplier: 2.0,
            },
            audio_copy: {
                mode: "copy_compatible",
                allowed_codecs: ["aac", "ac3", "eac3"],
                max_channels: 0,
            },
            video_encode: {
                codec: "h264_nvenc",
                hwaccel: "nvenc",
                preset: "medium",
                crf: 20,
                pix_fmt: "yuv420p",
                profile: "high",
                level: "4.2",
                maxrate: "",
                bufsize: "",
                force_keyframes: true,
                tonemap_hdr: true,
                threads: 0,
            },
            audio_encode: {
                codec: "aac",
                bitrate: "192k",
                channels: 2,
                map_all_tracks: true,
                surround_passthrough: true,
            },
            subtitles: {
                extract_text: true,
                pickup_sidecar: true,
                image_subtitle_policy: "skip_warn",
            },
            adaptive_streaming: {
                enabled: true,
                never_upscale: true,
                allow_source_rung_copy: false,
                rungs: [
                    { name: "1080p", height: 1080, video_bitrate: "5000k", audio_bitrate: "160k" },
                    { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
                    { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
                ],
            },
            hls: {
                segment_time: 6,
                segment_type: "fmp4",
                playlist_type: "vod",
                list_size: 0,
                independent_segments: true,
            },
            pipeline: {
                keep_source: false,
            },
        },
    },
    {
        key: "apple_silicon",
        label: "Apple Silicon Mac (VideoToolbox)",
        badge: "macOS HW",
        badgeColor: "magenta",
        description:
            "Fast Apple VideoToolbox hardware transcoding paired with permissive remuxing and low power draw.",
        highlights: ["VideoToolbox HW", "Permissive copy", "CRF 22", "Multi-audio"],
        config: {
            video_copy: {
                mode: "permissive",
                allowed_codecs: ["h264", "hevc"],
                allowed_pix_fmts: ["yuv420p", "yuv420p10le"],
                require_progressive: false,
                allowed_profiles: [],
                max_level: 51,
                require_x264_header: false,
                require_vbv: false,
                reject_open_gop: false,
                enforce_keyint: false,
                max_keyint_multiplier: 2.0,
            },
            audio_copy: {
                mode: "copy_compatible",
                allowed_codecs: ["aac", "ac3", "eac3"],
                max_channels: 0,
            },
            video_encode: {
                codec: "h264_videotoolbox",
                hwaccel: "videotoolbox",
                preset: "fast",
                crf: 22,
                pix_fmt: "yuv420p",
                profile: "high",
                level: "4.2",
                maxrate: "",
                bufsize: "",
                force_keyframes: true,
                tonemap_hdr: true,
                threads: 0,
            },
            audio_encode: {
                codec: "aac",
                bitrate: "160k",
                channels: 2,
                map_all_tracks: true,
                surround_passthrough: false,
            },
            subtitles: {
                extract_text: true,
                pickup_sidecar: true,
                image_subtitle_policy: "skip_warn",
            },
            adaptive_streaming: {
                enabled: false,
                never_upscale: true,
                allow_source_rung_copy: false,
                rungs: [
                    { name: "1080p", height: 1080, video_bitrate: "5000k", audio_bitrate: "128k" },
                    { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
                    { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
                ],
            },
            hls: {
                segment_time: 6,
                segment_type: "fmp4",
                playlist_type: "vod",
                list_size: 0,
                independent_segments: true,
            },
            pipeline: {
                keep_source: false,
            },
        },
    },
];

export const cloneFFmpegConfig = (cfg: FFmpegConfig): FFmpegConfig => ({
    video_copy: {
        ...cfg.video_copy,
        allowed_codecs: [...cfg.video_copy.allowed_codecs],
        allowed_pix_fmts: [...cfg.video_copy.allowed_pix_fmts],
        allowed_profiles: [...cfg.video_copy.allowed_profiles],
    },
    audio_copy: {
        ...cfg.audio_copy,
        allowed_codecs: [...cfg.audio_copy.allowed_codecs],
    },
    video_encode: { ...cfg.video_encode },
    audio_encode: { ...cfg.audio_encode },
    subtitles: { ...cfg.subtitles },
    adaptive_streaming: {
        ...cfg.adaptive_streaming,
        rungs: cfg.adaptive_streaming.rungs.map((r) => ({ ...r })),
    },
    hls: { ...cfg.hls },
    pipeline: { ...cfg.pipeline },
});

export const matchHardwareProfile = (cfg: FFmpegConfig | null): string | null => {
    if (!cfg) return null;
    const serialized = JSON.stringify(cfg);
    const match = HARDWARE_PROFILE_PRESETS.find((p) => JSON.stringify(p.config) === serialized);
    return match ? match.key : null;
};
