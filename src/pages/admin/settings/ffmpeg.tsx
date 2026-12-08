import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Alert,
    Button,
    Card,
    Col,
    Collapse,
    Divider,
    Input,
    InputNumber,
    message,
    notification,
    Popconfirm,
    Row,
    Select,
    Slider,
    Space,
    Switch,
    Tag,
    theme,
    Tooltip,
    Typography,
} from "antd";
import {
    CodeOutlined,
    DesktopOutlined,
    DeleteOutlined,
    PlusOutlined,
    ReloadOutlined,
    SaveOutlined,
    ThunderboltOutlined,
    UndoOutlined,
} from "@ant-design/icons";
import axios from "axios";
import dayjs from "dayjs";
import { MainBlock } from "../../../components";
import { useAuth } from "../../../components/authentication/authProvider";
import {
    ABRRung,
    AudioCopyMode,
    FFmpegConfig,
    FFmpegPreview,
    HLSPlaylistType,
    HLSSegmentType,
    HWACCEL_TO_CODEC,
    HWAccelMode,
    ImageSubtitlePolicy,
    SettingsController,
    VideoCopyConfig,
    VideoCopyMode,
    VideoCopyPresetInfo,
} from "../../../controllers";
import {
    cloneFFmpegConfig,
    HARDWARE_PROFILE_PRESETS,
    HardwareProfilePreset,
    matchHardwareProfile,
} from "./presets";

const { Text, Paragraph } = Typography;

const settingsCtrl = new SettingsController();

const VIDEO_COPY_CODECS = [
    { label: "H.264 (h264)", value: "h264" },
    { label: "HEVC / H.265 (hevc — fMP4 only)", value: "hevc" },
];

const PIX_FMTS = [
    { label: "yuv420p (8-bit)", value: "yuv420p" },
    { label: "yuv420p10le (10-bit)", value: "yuv420p10le" },
];

const H264_PROFILES = [
    "Baseline",
    "Constrained Baseline",
    "Main",
    "High",
    "High 10",
    "Main 10",
].map((p) => ({ label: p, value: p }));

const MAX_LEVEL_OPTIONS = [
    { label: "Unlimited (0)", value: 0 },
    { label: "3.1 (31)", value: 31 },
    { label: "4.0 (40)", value: 40 },
    { label: "4.1 (41)", value: 41 },
    { label: "4.2 (42)", value: 42 },
    { label: "5.0 (50)", value: 50 },
    { label: "5.1 (51)", value: 51 },
    { label: "6.2 (62)", value: 62 },
];

const AUDIO_COPY_CODECS = [
    { label: "AAC", value: "aac" },
    { label: "AC-3", value: "ac3" },
    { label: "E-AC-3 (Dolby Digital+)", value: "eac3" },
    { label: "MP3 (MPEG-TS only)", value: "mp3" },
];

const AUDIO_COPY_CHANNEL_OPTIONS = [
    { label: "Any (0)", value: 0 },
    { label: "Mono (1)", value: 1 },
    { label: "Stereo (2)", value: 2 },
    { label: "5.1 Surround (6)", value: 6 },
    { label: "7.1 Surround (8)", value: 8 },
];

const AUDIO_ENCODE_CHANNEL_OPTIONS = [
    { label: "Preserve source (0)", value: 0 },
    { label: "Mono (1)", value: 1 },
    { label: "Stereo (2)", value: 2 },
    { label: "5.1 Surround (6)", value: 6 },
];

const AUDIO_BITRATE_OPTIONS = ["64k", "96k", "128k", "160k", "192k", "256k", "320k"].map(
    (b) => ({ label: b, value: b })
);

const HWACCEL_OPTIONS: { label: string; value: HWAccelMode }[] = [
    { label: "Software (libx264)", value: "none" },
    { label: "NVIDIA NVENC (h264_nvenc)", value: "nvenc" },
    { label: "Intel/AMD VAAPI (h264_vaapi)", value: "vaapi" },
    { label: "Intel QuickSync QSV (h264_qsv)", value: "qsv" },
    { label: "Apple VideoToolbox (h264_videotoolbox)", value: "videotoolbox" },
];

const PRESET_OPTIONS = [
    "ultrafast",
    "superfast",
    "veryfast",
    "faster",
    "fast",
    "medium",
    "slow",
    "slower",
    "veryslow",
].map((p) => ({ label: p, value: p }));

const ENCODE_PROFILE_OPTIONS = [
    { label: "Auto", value: "" },
    { label: "Baseline", value: "baseline" },
    { label: "Main", value: "main" },
    { label: "High", value: "high" },
];

const ENCODE_LEVEL_OPTIONS = [
    { label: "Auto", value: "" },
    { label: "3.1", value: "3.1" },
    { label: "4.0", value: "4.0" },
    { label: "4.1", value: "4.1" },
    { label: "4.2", value: "4.2" },
    { label: "5.0", value: "5.0" },
    { label: "5.1", value: "5.1" },
];

const RUNG_HEIGHT_OPTIONS = [2160, 1440, 1080, 720, 480, 360].map((h) => ({
    label: h === 2160 ? "2160p (4K)" : `${h}p`,
    value: h,
}));

const ABR_LADDER_PRESETS: { label: string; rungs: ABRRung[] }[] = [
    {
        label: "1080p + 720p + 480p",
        rungs: [
            { name: "1080p", height: 1080, video_bitrate: "5000k", audio_bitrate: "128k" },
            { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
            { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
        ],
    },
    {
        label: "720p + 480p",
        rungs: [
            { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
            { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
        ],
    },
    {
        label: "4K + 1080p + 720p + 480p",
        rungs: [
            { name: "2160p", height: 2160, video_bitrate: "14000k", audio_bitrate: "192k" },
            { name: "1080p", height: 1080, video_bitrate: "5000k", audio_bitrate: "128k" },
            { name: "720p", height: 720, video_bitrate: "2800k", audio_bitrate: "128k" },
            { name: "480p", height: 480, video_bitrate: "1400k", audio_bitrate: "96k" },
        ],
    },
];

const DEFAULT_BITRATE_BY_HEIGHT: Record<number, { video: string; audio: string }> = {
    2160: { video: "14000k", audio: "192k" },
    1440: { video: "8000k", audio: "160k" },
    1080: { video: "5000k", audio: "128k" },
    720: { video: "2800k", audio: "128k" },
    480: { video: "1400k", audio: "96k" },
    360: { video: "800k", audio: "96k" },
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || error.message || fallback;
    }
    if (error instanceof Error) {
        return error.message;
    }
    return fallback;
};

export const FFmpegSettingsPage: React.FC = () => {
    const { token } = theme.useToken();
    const { hasPrivilege, userRole } = useAuth();
    const canManage =
        hasPrivilege("settings:manage") || userRole.toLowerCase() === "admin";

    const [config, setConfig] = useState<FFmpegConfig | null>(null);
    const [savedJson, setSavedJson] = useState<string>("");
    const [source, setSource] = useState<"database" | "default">("default");
    const [updatedAt, setUpdatedAt] = useState<string | undefined>();
    const [updatedBy, setUpdatedBy] = useState<string | undefined>();
    const [presets, setPresets] = useState<VideoCopyPresetInfo[]>([]);
    const [preview, setPreview] = useState<FFmpegPreview | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);

    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [resetting, setResetting] = useState<boolean>(false);
    const [previewing, setPreviewing] = useState<boolean>(false);

    const previewSeqRef = useRef<number>(0);

    const applyResponse = useCallback(
        (data: {
            config: FFmpegConfig;
            source: "database" | "default";
            updated_at?: string;
            updated_by?: string;
            presets?: VideoCopyPresetInfo[];
            preview?: FFmpegPreview;
        }) => {
            setConfig(data.config);
            setSavedJson(JSON.stringify(data.config));
            setSource(data.source);
            setUpdatedAt(data.updated_at);
            setUpdatedBy(data.updated_by);
            if (Array.isArray(data.presets)) {
                setPresets(data.presets);
            }
            if (data.preview) {
                setPreview(data.preview);
            }
            setPreviewError(null);
        },
        []
    );

    const fetchSettings = useCallback(async () => {
        setLoading(true);
        try {
            const response = await settingsCtrl.getFFmpegSettings();
            applyResponse(response.data);
        } catch (error) {
            console.error("Failed to fetch FFmpeg settings:", error);
            notification.error({
                message: "Failed to load FFmpeg settings",
                description: extractErrorMessage(error, "Could not retrieve settings from the server."),
            });
        } finally {
            setLoading(false);
        }
    }, [applyResponse]);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    const isDirty = useMemo(() => {
        if (!config) return false;
        return JSON.stringify(config) !== savedJson;
    }, [config, savedJson]);

    const runPreview = useCallback(async (draft: FFmpegConfig) => {
        const seq = ++previewSeqRef.current;
        setPreviewing(true);
        try {
            const response = await settingsCtrl.previewFFmpegSettings(draft);
            if (seq !== previewSeqRef.current) return;
            setPreview(response.data.preview);
            setPreviewError(null);
        } catch (error) {
            if (seq !== previewSeqRef.current) return;
            setPreviewError(extractErrorMessage(error, "Configuration failed validation."));
        } finally {
            if (seq === previewSeqRef.current) {
                setPreviewing(false);
            }
        }
    }, []);

    // Debounced live preview whenever draft config changes
    useEffect(() => {
        if (!config || !isDirty) return;
        const timer = window.setTimeout(() => {
            runPreview(config);
        }, 450);
        return () => window.clearTimeout(timer);
    }, [config, isDirty, runPreview]);

    const handleSave = async () => {
        if (!config || !canManage) return;
        setSaving(true);
        try {
            const response = await settingsCtrl.updateFFmpegSettings(config);
            applyResponse(response.data);
            notification.success({
                message: "FFmpeg settings saved",
                description: "New conversion jobs will use the updated configuration.",
            });
        } catch (error) {
            const errMsg = extractErrorMessage(error, "Failed to save FFmpeg settings.");
            setPreviewError(errMsg);
            notification.error({
                message: "Save failed",
                description: errMsg,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleReset = async () => {
        if (!canManage) return;
        setResetting(true);
        try {
            const response = await settingsCtrl.resetFFmpegSettings();
            applyResponse(response.data);
            message.success("FFmpeg settings reset to server defaults");
        } catch (error) {
            notification.error({
                message: "Reset failed",
                description: extractErrorMessage(error, "Could not reset FFmpeg settings."),
            });
        } finally {
            setResetting(false);
        }
    };

    const handleSelectVideoCopyMode = (mode: VideoCopyMode) => {
        if (!config || !canManage) return;
        if (mode === "custom") {
            setConfig({
                ...config,
                video_copy: { ...config.video_copy, mode: "custom" },
            });
            return;
        }
        const presetInfo = presets.find((p) => p.mode === mode);
        if (presetInfo) {
            const nextVC: VideoCopyConfig = {
                ...presetInfo.config,
                allowed_codecs: [...presetInfo.config.allowed_codecs],
                allowed_pix_fmts: [...presetInfo.config.allowed_pix_fmts],
                allowed_profiles: [...presetInfo.config.allowed_profiles],
            };
            // Keep permissive compatible if user switched container to mpegts before saving
            if (mode === "permissive" && config.hls.segment_type === "mpegts") {
                nextVC.allowed_codecs = ["h264"];
                nextVC.allowed_pix_fmts = ["yuv420p"];
            }
            setConfig({ ...config, video_copy: nextVC });
        } else {
            setConfig({
                ...config,
                video_copy: { ...config.video_copy, mode },
            });
        }
    };

    const updateVideoCopyField = <K extends keyof VideoCopyConfig>(
        key: K,
        value: VideoCopyConfig[K],
        keepAlwaysMode = false
    ) => {
        if (!config || !canManage) return;
        const nextMode: VideoCopyMode =
            keepAlwaysMode && config.video_copy.mode === "always" ? "always" : "custom";
        setConfig({
            ...config,
            video_copy: {
                ...config.video_copy,
                mode: nextMode,
                [key]: value,
            },
        });
    };

    const handleSegmentTypeChange = (nextType: HLSSegmentType) => {
        if (!config || !canManage) return;
        const nextVideoCopy = { ...config.video_copy };
        const nextAudioCopy = { ...config.audio_copy };

        // Prevent immediate cross-field mismatch when toggling container format
        if (nextType === "mpegts" && nextVideoCopy.allowed_codecs.includes("hevc")) {
            nextVideoCopy.allowed_codecs = nextVideoCopy.allowed_codecs.filter((c) => c !== "hevc");
            if (nextVideoCopy.mode === "permissive") {
                nextVideoCopy.allowed_pix_fmts = ["yuv420p"];
            }
        }
        if (nextType === "fmp4" && nextAudioCopy.allowed_codecs.includes("mp3")) {
            nextAudioCopy.allowed_codecs = nextAudioCopy.allowed_codecs.filter((c) => c !== "mp3");
            if (nextAudioCopy.allowed_codecs.length === 0) {
                nextAudioCopy.allowed_codecs = ["aac"];
            }
        }

        setConfig({
            ...config,
            hls: { ...config.hls, segment_type: nextType },
            video_copy: nextVideoCopy,
            audio_copy: nextAudioCopy,
        });
    };

    const handleHWAccelChange = (hwaccel: HWAccelMode) => {
        if (!config || !canManage) return;
        setConfig({
            ...config,
            video_encode: {
                ...config.video_encode,
                hwaccel,
                codec: HWACCEL_TO_CODEC[hwaccel],
            },
        });
    };

    const handleUpdateRung = (index: number, patch: Partial<ABRRung>) => {
        if (!config || !canManage) return;
        const nextRungs = config.adaptive_streaming.rungs.map((rung, idx) =>
            idx === index ? { ...rung, ...patch } : rung
        );
        nextRungs.sort((a, b) => b.height - a.height);
        setConfig({
            ...config,
            adaptive_streaming: {
                ...config.adaptive_streaming,
                rungs: nextRungs,
            },
        });
    };

    const handleAddRung = () => {
        if (!config || !canManage) return;
        const current = config.adaptive_streaming.rungs;
        if (current.length >= 5) return;
        const usedHeights = new Set(current.map((r) => r.height));
        const nextHeight = [1080, 720, 480, 360, 1440, 2160].find((h) => !usedHeights.has(h));
        if (!nextHeight) return;
        const defaults = DEFAULT_BITRATE_BY_HEIGHT[nextHeight] || { video: "2000k", audio: "128k" };
        const nextRungs: ABRRung[] = [
            ...current,
            {
                name: `${nextHeight}p`,
                height: nextHeight,
                video_bitrate: defaults.video,
                audio_bitrate: defaults.audio,
            },
        ].sort((a, b) => b.height - a.height);

        setConfig({
            ...config,
            adaptive_streaming: {
                ...config.adaptive_streaming,
                rungs: nextRungs,
            },
        });
    };

    const handleRemoveRung = (index: number) => {
        if (!config || !canManage) return;
        setConfig({
            ...config,
            adaptive_streaming: {
                ...config.adaptive_streaming,
                rungs: config.adaptive_streaming.rungs.filter((_, i) => i !== index),
            },
        });
    };

    const activeHardwareProfile = useMemo(() => matchHardwareProfile(config), [config]);

    const handleApplyHardwareProfile = (profile: HardwareProfilePreset) => {
        if (!canManage) return;
        setConfig(cloneFFmpegConfig(profile.config));
        message.info(`Applied "${profile.label}" profile — review the preview and click Save Settings to apply.`);
    };

    const presetCards = useMemo(() => {
        const list: { mode: VideoCopyMode; label: string; description: string }[] = presets.map(
            (p) => ({
                mode: p.mode,
                label: p.label,
                description: p.description,
            })
        );
        list.push({
            mode: "custom",
            label: "Custom",
            description: "Fine-tune individual stream-copy checks below.",
        });
        return list;
    }, [presets]);

    return (
        <MainBlock
            title="Transcoding (FFmpeg)"
            showBreadcrumb={true}
            loading={loading && !config}
            button={
                <Space wrap>
                    {config && (
                        <Button
                            icon={<CodeOutlined />}
                            loading={previewing}
                            onClick={() => runPreview(config)}
                        >
                            Preview
                        </Button>
                    )}
                    {canManage && (
                        <Popconfirm
                            title="Reset FFmpeg settings to defaults?"
                            description="Removes the database override and restores server environment defaults."
                            okText="Reset"
                            okButtonProps={{ danger: true }}
                            onConfirm={handleReset}
                        >
                            <Button
                                icon={<UndoOutlined />}
                                loading={resetting}
                                disabled={source === "default" && !isDirty}
                            >
                                Reset to Defaults
                            </Button>
                        </Popconfirm>
                    )}
                    {canManage && (
                        <Button
                            type="primary"
                            icon={<SaveOutlined />}
                            loading={saving}
                            disabled={!config || !isDirty || Boolean(previewError)}
                            onClick={handleSave}
                        >
                            Save Settings
                        </Button>
                    )}
                    <Tooltip title="Reload from server">
                        <Button
                            icon={<ReloadOutlined />}
                            loading={loading}
                            onClick={fetchSettings}
                        />
                    </Tooltip>
                </Space>
            }
        >
            {config && (
                <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                    {/* Status / Permission Bar */}
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: 8,
                        }}
                    >
                        <Space wrap size="small">
                            <Tag color={source === "database" ? "cyan" : "default"}>
                                Source: {source === "database" ? "Database Override" : "Server Defaults"}
                            </Tag>
                            {isDirty && <Tag color="gold">Unsaved Changes</Tag>}
                            {updatedAt && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                    Last updated {dayjs(updatedAt).format("YYYY-MM-DD HH:mm:ss")}
                                    {updatedBy ? ` by ${updatedBy}` : ""}
                                </Text>
                            )}
                        </Space>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                            Applies live to new conversion jobs without restarting the server.
                        </Text>
                    </div>

                    {!canManage && (
                        <Alert
                            type="info"
                            showIcon
                            message="Read-only mode: modifying FFmpeg settings requires the settings:manage privilege."
                        />
                    )}

                    {previewError && (
                        <Alert
                            type="error"
                            showIcon
                            message="Configuration validation error"
                            description={previewError}
                        />
                    )}

                    {/* 0. Recommended Hardware / Deployment Profiles */}
                    <Card
                        title={
                            <Space>
                                <DesktopOutlined />
                                <span>Recommended Hardware Profiles</span>
                            </Space>
                        }
                        extra={
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                One-click starting points — tweak any option below before saving
                            </Text>
                        }
                    >
                        <Row gutter={[12, 12]}>
                            {HARDWARE_PROFILE_PRESETS.map((profile) => {
                                const selected = activeHardwareProfile === profile.key;
                                return (
                                    <Col xs={24} sm={12} xl={8} key={profile.key}>
                                        <div
                                            role="button"
                                            tabIndex={canManage ? 0 : -1}
                                            onClick={() => handleApplyHardwareProfile(profile)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" || e.key === " ") {
                                                    e.preventDefault();
                                                    handleApplyHardwareProfile(profile);
                                                }
                                            }}
                                            style={{
                                                height: "100%",
                                                display: "flex",
                                                flexDirection: "column",
                                                justifyContent: "space-between",
                                                gap: 8,
                                                padding: "12px 14px",
                                                borderRadius: token.borderRadiusLG,
                                                border: `1.5px solid ${
                                                    selected ? token.colorPrimary : token.colorBorderSecondary
                                                }`,
                                                background: selected
                                                    ? token.colorPrimaryBg
                                                    : token.colorBgContainer,
                                                cursor: canManage ? "pointer" : "not-allowed",
                                                opacity: canManage ? 1 : 0.7,
                                                transition: "border-color 0.2s, background 0.2s",
                                            }}
                                        >
                                            <div>
                                                <Space
                                                    style={{
                                                        width: "100%",
                                                        justifyContent: "space-between",
                                                        marginBottom: 4,
                                                    }}
                                                    wrap
                                                >
                                                    <Text strong>{profile.label}</Text>
                                                    <Tag
                                                        color={selected ? "cyan" : profile.badgeColor}
                                                        style={{ marginInlineEnd: 0 }}
                                                    >
                                                        {selected ? "Active" : profile.badge}
                                                    </Tag>
                                                </Space>
                                                <Paragraph
                                                    type="secondary"
                                                    style={{ marginBottom: 0, fontSize: 12 }}
                                                >
                                                    {profile.description}
                                                </Paragraph>
                                            </div>
                                            <Space wrap size={[4, 4]}>
                                                {profile.highlights.map((h) => (
                                                    <Tag
                                                        key={h}
                                                        style={{
                                                            marginInlineEnd: 0,
                                                            fontSize: 11,
                                                        }}
                                                    >
                                                        {h}
                                                    </Tag>
                                                ))}
                                            </Space>
                                        </div>
                                    </Col>
                                );
                            })}
                        </Row>
                    </Card>
                    <Card title="Stream-Copy Policy">
                        <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                            {config.adaptive_streaming.enabled && (
                                <Alert
                                    type="info"
                                    showIcon
                                    message={
                                        config.adaptive_streaming.allow_source_rung_copy
                                            ? "Adaptive Streaming is enabled with source-rung copy: only the highest rung may stream-copy when strict GOP alignment checks pass; lower rungs always re-encode."
                                            : "Adaptive Streaming is enabled: all rungs re-encode for aligned keyframes unless 'Allow stream-copy for top rung' is enabled below."
                                    }
                                />
                            )}

                            <Row gutter={[12, 12]}>
                                {presetCards.map((item) => {
                                    const selected = config.video_copy.mode === item.mode;
                                    return (
                                        <Col xs={24} sm={12} lg={8} key={item.mode}>
                                            <div
                                                role="button"
                                                tabIndex={canManage ? 0 : -1}
                                                onClick={() => handleSelectVideoCopyMode(item.mode)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault();
                                                        handleSelectVideoCopyMode(item.mode);
                                                    }
                                                }}
                                                style={{
                                                    height: "100%",
                                                    padding: "12px 14px",
                                                    borderRadius: token.borderRadiusLG,
                                                    border: `1.5px solid ${
                                                        selected ? token.colorPrimary : token.colorBorderSecondary
                                                    }`,
                                                    background: selected
                                                        ? token.colorPrimaryBg
                                                        : token.colorBgContainer,
                                                    cursor: canManage ? "pointer" : "not-allowed",
                                                    opacity: canManage ? 1 : 0.7,
                                                    transition: "border-color 0.2s, background 0.2s",
                                                }}
                                            >
                                                <Space
                                                    style={{
                                                        width: "100%",
                                                        justifyContent: "space-between",
                                                        marginBottom: 4,
                                                    }}
                                                >
                                                    <Text strong>{item.label}</Text>
                                                    {selected && (
                                                        <Tag color="cyan" style={{ marginInlineEnd: 0 }}>
                                                            Active
                                                        </Tag>
                                                    )}
                                                </Space>
                                                <Paragraph
                                                    type="secondary"
                                                    style={{ marginBottom: 0, fontSize: 12 }}
                                                >
                                                    {item.description}
                                                </Paragraph>
                                            </div>
                                        </Col>
                                    );
                                })}
                            </Row>

                            <Collapse
                                defaultActiveKey={config.video_copy.mode === "custom" ? ["advanced"] : []}
                                items={[
                                    {
                                        key: "advanced",
                                        label: "Advanced Video & Audio Copy Rules",
                                        children: (
                                            <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                                                <Row gutter={[16, 12]}>
                                                    <Col xs={24} md={12}>
                                                        <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                            Allowed Video Codecs
                                                        </Text>
                                                        <Select
                                                            mode="multiple"
                                                            style={{ width: "100%" }}
                                                            disabled={!canManage || config.video_copy.mode === "never"}
                                                            options={VIDEO_COPY_CODECS}
                                                            value={config.video_copy.allowed_codecs}
                                                            onChange={(val) =>
                                                                updateVideoCopyField("allowed_codecs", val, true)
                                                            }
                                                        />
                                                    </Col>
                                                    <Col xs={24} md={12}>
                                                        <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                            Allowed Pixel Formats
                                                        </Text>
                                                        <Select
                                                            mode="multiple"
                                                            style={{ width: "100%" }}
                                                            disabled={!canManage || config.video_copy.mode === "never"}
                                                            options={PIX_FMTS}
                                                            value={config.video_copy.allowed_pix_fmts}
                                                            onChange={(val) =>
                                                                updateVideoCopyField("allowed_pix_fmts", val)
                                                            }
                                                        />
                                                    </Col>
                                                    <Col xs={24} md={12}>
                                                        <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                            Allowed H.264 Profiles
                                                        </Text>
                                                        <Select
                                                            mode="multiple"
                                                            style={{ width: "100%" }}
                                                            placeholder="Empty = allow any profile"
                                                            disabled={!canManage || config.video_copy.mode === "never"}
                                                            options={H264_PROFILES}
                                                            value={config.video_copy.allowed_profiles}
                                                            onChange={(val) =>
                                                                updateVideoCopyField("allowed_profiles", val)
                                                            }
                                                        />
                                                    </Col>
                                                    <Col xs={24} md={6}>
                                                        <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                            Max Level
                                                        </Text>
                                                        <Select
                                                            style={{ width: "100%" }}
                                                            disabled={!canManage || config.video_copy.mode === "never"}
                                                            options={MAX_LEVEL_OPTIONS}
                                                            value={config.video_copy.max_level}
                                                            onChange={(val) => updateVideoCopyField("max_level", val)}
                                                        />
                                                    </Col>
                                                    <Col xs={24} md={6}>
                                                        <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                            Max Keyint Multiplier
                                                        </Text>
                                                        <InputNumber
                                                            min={0.5}
                                                            max={10}
                                                            step={0.5}
                                                            style={{ width: "100%" }}
                                                            disabled={
                                                                !canManage ||
                                                                config.video_copy.mode === "never" ||
                                                                !config.video_copy.enforce_keyint
                                                            }
                                                            value={config.video_copy.max_keyint_multiplier}
                                                            onChange={(val) =>
                                                                updateVideoCopyField(
                                                                    "max_keyint_multiplier",
                                                                    typeof val === "number" ? val : 1.0
                                                                )
                                                            }
                                                        />
                                                    </Col>
                                                </Row>

                                                <Row gutter={[16, 12]}>
                                                    {(
                                                        [
                                                            ["require_progressive", "Require Progressive"],
                                                            ["require_x264_header", "Require x264 SEI Header"],
                                                            ["require_vbv", "Require VBV Caps"],
                                                            ["reject_open_gop", "Reject Open GOP"],
                                                            ["enforce_keyint", "Enforce Keyframe Interval"],
                                                        ] as const
                                                    ).map(([field, label]) => (
                                                        <Col xs={24} sm={12} md={8} key={field}>
                                                            <Space>
                                                                <Switch
                                                                    size="small"
                                                                    disabled={!canManage || config.video_copy.mode === "never"}
                                                                    checked={config.video_copy[field]}
                                                                    onChange={(checked) =>
                                                                        updateVideoCopyField(field, checked)
                                                                    }
                                                                />
                                                                <Text>{label}</Text>
                                                            </Space>
                                                        </Col>
                                                    ))}
                                                </Row>

                                                <Divider style={{ margin: "8px 0" }} />

                                                <Row gutter={[16, 12]}>
                                                    <Col xs={24} md={8}>
                                                        <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                            Audio Copy Mode
                                                        </Text>
                                                        <Select<AudioCopyMode>
                                                            style={{ width: "100%" }}
                                                            disabled={!canManage}
                                                            value={config.audio_copy.mode}
                                                            options={[
                                                                { label: "Copy Compatible", value: "copy_compatible" },
                                                                { label: "Always Re-encode", value: "never" },
                                                            ]}
                                                            onChange={(mode) =>
                                                                setConfig({
                                                                    ...config,
                                                                    audio_copy: { ...config.audio_copy, mode },
                                                                })
                                                            }
                                                        />
                                                    </Col>
                                                    <Col xs={24} md={10}>
                                                        <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                            Allowed Audio Copy Codecs
                                                        </Text>
                                                        <Select
                                                            mode="multiple"
                                                            style={{ width: "100%" }}
                                                            disabled={!canManage || config.audio_copy.mode === "never"}
                                                            options={AUDIO_COPY_CODECS}
                                                            value={config.audio_copy.allowed_codecs}
                                                            onChange={(allowed_codecs) =>
                                                                setConfig({
                                                                    ...config,
                                                                    audio_copy: {
                                                                        ...config.audio_copy,
                                                                        allowed_codecs,
                                                                    },
                                                                })
                                                            }
                                                        />
                                                    </Col>
                                                    <Col xs={24} md={6}>
                                                        <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                            Max Copy Channels
                                                        </Text>
                                                        <Select
                                                            style={{ width: "100%" }}
                                                            disabled={!canManage || config.audio_copy.mode === "never"}
                                                            options={AUDIO_COPY_CHANNEL_OPTIONS}
                                                            value={config.audio_copy.max_channels}
                                                            onChange={(max_channels) =>
                                                                setConfig({
                                                                    ...config,
                                                                    audio_copy: {
                                                                        ...config.audio_copy,
                                                                        max_channels,
                                                                    },
                                                                })
                                                            }
                                                        />
                                                    </Col>
                                                </Row>
                                            </Space>
                                        ),
                                    },
                                ]}
                            />
                        </Space>
                    </Card>

                    {/* 2. Adaptive Bitrate Streaming (ABR) */}
                    <Card
                        title={
                            <Space>
                                <ThunderboltOutlined />
                                <span>Adaptive Bitrate Streaming (ABR)</span>
                                <Tag color={config.adaptive_streaming.enabled ? "green" : "default"}>
                                    {config.adaptive_streaming.enabled ? "Enabled" : "Single Stream"}
                                </Tag>
                            </Space>
                        }
                        extra={
                            <Switch
                                disabled={!canManage}
                                checked={config.adaptive_streaming.enabled}
                                onChange={(enabled) =>
                                    setConfig({
                                        ...config,
                                        adaptive_streaming: {
                                            ...config.adaptive_streaming,
                                            enabled,
                                        },
                                    })
                                }
                            />
                        }
                    >
                        <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                            <Text type="secondary">
                                Multi-rendition HLS (`master.m3u8`) lets clients switch quality dynamically on
                                slow connections. Expect ~2.5× CPU and ~1.6× disk usage for a 3-rung ladder.
                            </Text>

                            <Row gutter={[16, 12]}>
                                <Col xs={24} md={12}>
                                    <Space>
                                        <Switch
                                            size="small"
                                            disabled={!canManage || !config.adaptive_streaming.enabled}
                                            checked={config.adaptive_streaming.never_upscale}
                                            onChange={(never_upscale) =>
                                                setConfig({
                                                    ...config,
                                                    adaptive_streaming: {
                                                        ...config.adaptive_streaming,
                                                        never_upscale,
                                                    },
                                                })
                                            }
                                        />
                                        <Text>Never upscale above source resolution</Text>
                                    </Space>
                                </Col>
                                <Col xs={24} md={12}>
                                    <Space>
                                        <Switch
                                            size="small"
                                            disabled={!canManage || !config.adaptive_streaming.enabled}
                                            checked={config.adaptive_streaming.allow_source_rung_copy}
                                            onChange={(allow_source_rung_copy) =>
                                                setConfig({
                                                    ...config,
                                                    adaptive_streaming: {
                                                        ...config.adaptive_streaming,
                                                        allow_source_rung_copy,
                                                    },
                                                })
                                            }
                                        />
                                        <Text>Allow stream-copy for top rung (strict GOP)</Text>
                                    </Space>
                                </Col>
                            </Row>

                            <div>
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        flexWrap: "wrap",
                                        gap: 8,
                                        marginBottom: 8,
                                    }}
                                >
                                    <Space wrap size="small">
                                        <Text type="secondary" style={{ fontSize: 12 }}>
                                            Ladder presets:
                                        </Text>
                                        {ABR_LADDER_PRESETS.map((preset) => (
                                            <Button
                                                key={preset.label}
                                                size="small"
                                                disabled={!canManage || !config.adaptive_streaming.enabled}
                                                onClick={() =>
                                                    setConfig({
                                                        ...config,
                                                        adaptive_streaming: {
                                                            ...config.adaptive_streaming,
                                                            rungs: preset.rungs.map((r) => ({ ...r })),
                                                        },
                                                    })
                                                }
                                            >
                                                {preset.label}
                                            </Button>
                                        ))}
                                    </Space>
                                    <Button
                                        size="small"
                                        icon={<PlusOutlined />}
                                        disabled={
                                            !canManage ||
                                            !config.adaptive_streaming.enabled ||
                                            config.adaptive_streaming.rungs.length >= 5
                                        }
                                        onClick={handleAddRung}
                                    >
                                        Add Rung
                                    </Button>
                                </div>

                                <Space direction="vertical" size="small" style={{ display: "flex" }}>
                                    {config.adaptive_streaming.rungs.map((rung, idx) => (
                                        <Row
                                            key={`${rung.height}-${idx}`}
                                            gutter={[8, 8]}
                                            align="middle"
                                            style={{
                                                padding: "8px 10px",
                                                borderRadius: token.borderRadius,
                                                border: `1px solid ${token.colorBorderSecondary}`,
                                                opacity: config.adaptive_streaming.enabled ? 1 : 0.6,
                                            }}
                                        >
                                            <Col xs={12} sm={6}>
                                                <Select
                                                    style={{ width: "100%" }}
                                                    disabled={!canManage || !config.adaptive_streaming.enabled}
                                                    options={RUNG_HEIGHT_OPTIONS}
                                                    value={rung.height}
                                                    onChange={(height) =>
                                                        handleUpdateRung(idx, {
                                                            height,
                                                            name: `${height}p`,
                                                        })
                                                    }
                                                />
                                            </Col>
                                            <Col xs={12} sm={5}>
                                                <Input
                                                    placeholder="Name"
                                                    disabled={!canManage || !config.adaptive_streaming.enabled}
                                                    value={rung.name}
                                                    onChange={(e) =>
                                                        handleUpdateRung(idx, { name: e.target.value })
                                                    }
                                                />
                                            </Col>
                                            <Col xs={12} sm={6}>
                                                <Input
                                                    placeholder="e.g. 5000k"
                                                    addonBefore="Video"
                                                    disabled={!canManage || !config.adaptive_streaming.enabled}
                                                    value={rung.video_bitrate}
                                                    onChange={(e) =>
                                                        handleUpdateRung(idx, {
                                                            video_bitrate: e.target.value,
                                                        })
                                                    }
                                                />
                                            </Col>
                                            <Col xs={10} sm={5}>
                                                <Select
                                                    style={{ width: "100%" }}
                                                    disabled={!canManage || !config.adaptive_streaming.enabled}
                                                    options={AUDIO_BITRATE_OPTIONS}
                                                    value={rung.audio_bitrate}
                                                    onChange={(audio_bitrate) =>
                                                        handleUpdateRung(idx, { audio_bitrate })
                                                    }
                                                />
                                            </Col>
                                            <Col xs={2} sm={2} style={{ textAlign: "right" }}>
                                                <Button
                                                    type="text"
                                                    danger
                                                    size="small"
                                                    icon={<DeleteOutlined />}
                                                    disabled={
                                                        !canManage ||
                                                        !config.adaptive_streaming.enabled ||
                                                        config.adaptive_streaming.rungs.length <= 1
                                                    }
                                                    onClick={() => handleRemoveRung(idx)}
                                                />
                                            </Col>
                                        </Row>
                                    ))}
                                </Space>
                            </div>
                        </Space>
                    </Card>

                    {/* 3. Video Encode + Audio/Subtitles + HLS/Pipeline */}
                    <Row gutter={[16, 16]}>
                        <Col xs={24} lg={12}>
                            <Card title="Video Encoding" style={{ height: "100%" }}>
                                <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                                    <Row gutter={[12, 12]}>
                                        <Col xs={24} sm={16}>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Hardware Acceleration
                                            </Text>
                                            <Select<HWAccelMode>
                                                style={{ width: "100%" }}
                                                disabled={!canManage}
                                                options={HWACCEL_OPTIONS}
                                                value={config.video_encode.hwaccel}
                                                onChange={handleHWAccelChange}
                                            />
                                        </Col>
                                        <Col xs={24} sm={8}>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Encoder
                                            </Text>
                                            <Input value={config.video_encode.codec} disabled />
                                        </Col>
                                    </Row>

                                    <Row gutter={[12, 12]}>
                                        <Col xs={24} sm={12}>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Preset
                                            </Text>
                                            <Select
                                                style={{ width: "100%" }}
                                                disabled={!canManage}
                                                options={PRESET_OPTIONS}
                                                value={config.video_encode.preset}
                                                onChange={(preset) =>
                                                    setConfig({
                                                        ...config,
                                                        video_encode: { ...config.video_encode, preset },
                                                    })
                                                }
                                            />
                                        </Col>
                                        <Col xs={24} sm={12}>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Threads (0 = auto)
                                            </Text>
                                            <InputNumber
                                                min={0}
                                                max={64}
                                                precision={0}
                                                style={{ width: "100%" }}
                                                disabled={!canManage}
                                                value={config.video_encode.threads}
                                                onChange={(val) =>
                                                    setConfig({
                                                        ...config,
                                                        video_encode: {
                                                            ...config.video_encode,
                                                            threads: typeof val === "number" ? val : 0,
                                                        },
                                                    })
                                                }
                                            />
                                        </Col>
                                    </Row>

                                    <div>
                                        <div
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                marginBottom: 4,
                                            }}
                                        >
                                            <Text strong>CRF Quality ({config.video_encode.crf})</Text>
                                            <Text type="secondary" style={{ fontSize: 12 }}>
                                                14 (higher quality) – 35 (smaller files)
                                            </Text>
                                        </div>
                                        <Slider
                                            min={14}
                                            max={35}
                                            disabled={!canManage}
                                            value={config.video_encode.crf}
                                            onChange={(crf) =>
                                                setConfig({
                                                    ...config,
                                                    video_encode: { ...config.video_encode, crf },
                                                })
                                            }
                                        />
                                    </div>

                                    <Row gutter={[12, 12]}>
                                        <Col xs={12}>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Profile
                                            </Text>
                                            <Select
                                                style={{ width: "100%" }}
                                                disabled={!canManage}
                                                options={ENCODE_PROFILE_OPTIONS}
                                                value={config.video_encode.profile}
                                                onChange={(profile) =>
                                                    setConfig({
                                                        ...config,
                                                        video_encode: { ...config.video_encode, profile },
                                                    })
                                                }
                                            />
                                        </Col>
                                        <Col xs={12}>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Level
                                            </Text>
                                            <Select
                                                style={{ width: "100%" }}
                                                disabled={!canManage}
                                                options={ENCODE_LEVEL_OPTIONS}
                                                value={config.video_encode.level}
                                                onChange={(level) =>
                                                    setConfig({
                                                        ...config,
                                                        video_encode: { ...config.video_encode, level },
                                                    })
                                                }
                                            />
                                        </Col>
                                        <Col xs={12}>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Maxrate (optional)
                                            </Text>
                                            <Input
                                                placeholder="e.g. 5000k or 5M"
                                                disabled={!canManage}
                                                value={config.video_encode.maxrate}
                                                onChange={(e) =>
                                                    setConfig({
                                                        ...config,
                                                        video_encode: {
                                                            ...config.video_encode,
                                                            maxrate: e.target.value,
                                                        },
                                                    })
                                                }
                                            />
                                        </Col>
                                        <Col xs={12}>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Bufsize {config.video_encode.maxrate ? "(required)" : "(optional)"}
                                            </Text>
                                            <Input
                                                placeholder="e.g. 10000k or 10M"
                                                disabled={!canManage}
                                                status={
                                                    config.video_encode.maxrate && !config.video_encode.bufsize
                                                        ? "error"
                                                        : undefined
                                                }
                                                value={config.video_encode.bufsize}
                                                onChange={(e) =>
                                                    setConfig({
                                                        ...config,
                                                        video_encode: {
                                                            ...config.video_encode,
                                                            bufsize: e.target.value,
                                                        },
                                                    })
                                                }
                                            />
                                        </Col>
                                    </Row>

                                    <Space wrap size="large">
                                        <Space>
                                            <Switch
                                                size="small"
                                                disabled={!canManage}
                                                checked={config.video_encode.force_keyframes}
                                                onChange={(force_keyframes) =>
                                                    setConfig({
                                                        ...config,
                                                        video_encode: {
                                                            ...config.video_encode,
                                                            force_keyframes,
                                                        },
                                                    })
                                                }
                                            />
                                            <Text>Force Keyframes</Text>
                                        </Space>
                                        <Space>
                                            <Switch
                                                size="small"
                                                disabled={!canManage}
                                                checked={config.video_encode.tonemap_hdr}
                                                onChange={(tonemap_hdr) =>
                                                    setConfig({
                                                        ...config,
                                                        video_encode: {
                                                            ...config.video_encode,
                                                            tonemap_hdr,
                                                        },
                                                    })
                                                }
                                            />
                                            <Text>Tonemap HDR → SDR</Text>
                                        </Space>
                                    </Space>
                                </Space>
                            </Card>
                        </Col>

                        <Col xs={24} lg={12}>
                            <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                                <Card title="Audio & Subtitles">
                                    <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                                        <Row gutter={[12, 12]}>
                                            <Col xs={12}>
                                                <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                    Audio Bitrate (AAC)
                                                </Text>
                                                <Select
                                                    style={{ width: "100%" }}
                                                    disabled={!canManage}
                                                    options={AUDIO_BITRATE_OPTIONS}
                                                    value={config.audio_encode.bitrate}
                                                    onChange={(bitrate) =>
                                                        setConfig({
                                                            ...config,
                                                            audio_encode: {
                                                                ...config.audio_encode,
                                                                bitrate,
                                                            },
                                                        })
                                                    }
                                                />
                                            </Col>
                                            <Col xs={12}>
                                                <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                    Audio Channels
                                                </Text>
                                                <Select
                                                    style={{ width: "100%" }}
                                                    disabled={!canManage}
                                                    options={AUDIO_ENCODE_CHANNEL_OPTIONS}
                                                    value={config.audio_encode.channels}
                                                    onChange={(channels) =>
                                                        setConfig({
                                                            ...config,
                                                            audio_encode: {
                                                                ...config.audio_encode,
                                                                channels,
                                                            },
                                                        })
                                                    }
                                                />
                                            </Col>
                                        </Row>

                                        <Space wrap size="large">
                                            <Space>
                                                <Switch
                                                    size="small"
                                                    disabled={!canManage}
                                                    checked={config.audio_encode.map_all_tracks}
                                                    onChange={(map_all_tracks) =>
                                                        setConfig({
                                                            ...config,
                                                            audio_encode: {
                                                                ...config.audio_encode,
                                                                map_all_tracks,
                                                            },
                                                        })
                                                    }
                                                />
                                                <Text>Map all audio tracks</Text>
                                            </Space>
                                            <Space>
                                                <Switch
                                                    size="small"
                                                    disabled={!canManage}
                                                    checked={config.audio_encode.surround_passthrough}
                                                    onChange={(surround_passthrough) =>
                                                        setConfig({
                                                            ...config,
                                                            audio_encode: {
                                                                ...config.audio_encode,
                                                                surround_passthrough,
                                                            },
                                                        })
                                                    }
                                                />
                                                <Text>EC-3 surround passthrough</Text>
                                            </Space>
                                        </Space>

                                        <Divider style={{ margin: "4px 0" }} />

                                        <Space wrap size="large">
                                            <Space>
                                                <Switch
                                                    size="small"
                                                    disabled={!canManage}
                                                    checked={config.subtitles.extract_text}
                                                    onChange={(extract_text) =>
                                                        setConfig({
                                                            ...config,
                                                            subtitles: {
                                                                ...config.subtitles,
                                                                extract_text,
                                                            },
                                                        })
                                                    }
                                                />
                                                <Text>Extract text subtitles (WebVTT)</Text>
                                            </Space>
                                            <Space>
                                                <Switch
                                                    size="small"
                                                    disabled={!canManage}
                                                    checked={config.subtitles.pickup_sidecar}
                                                    onChange={(pickup_sidecar) =>
                                                        setConfig({
                                                            ...config,
                                                            subtitles: {
                                                                ...config.subtitles,
                                                                pickup_sidecar,
                                                            },
                                                        })
                                                    }
                                                />
                                                <Text>Pick up sidecar (.srt)</Text>
                                            </Space>
                                        </Space>

                                        <div>
                                            <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                Image Subtitle Policy (PGS / VobSub)
                                            </Text>
                                            <Select<ImageSubtitlePolicy>
                                                style={{ width: "100%" }}
                                                disabled={!canManage}
                                                value={config.subtitles.image_subtitle_policy}
                                                options={[
                                                    { label: "Skip with warning", value: "skip_warn" },
                                                    { label: "Ignore silently", value: "ignore" },
                                                ]}
                                                onChange={(image_subtitle_policy) =>
                                                    setConfig({
                                                        ...config,
                                                        subtitles: {
                                                            ...config.subtitles,
                                                            image_subtitle_policy,
                                                        },
                                                    })
                                                }
                                            />
                                        </div>
                                    </Space>
                                </Card>

                                <Card title="HLS Packaging & Pipeline">
                                    <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                                        <Row gutter={[12, 12]}>
                                            <Col xs={12}>
                                                <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                    Segment Duration (2–30s)
                                                </Text>
                                                <InputNumber
                                                    min={2}
                                                    max={30}
                                                    precision={0}
                                                    style={{ width: "100%" }}
                                                    disabled={!canManage}
                                                    value={config.hls.segment_time}
                                                    onChange={(val) =>
                                                        setConfig({
                                                            ...config,
                                                            hls: {
                                                                ...config.hls,
                                                                segment_time: typeof val === "number" ? val : 10,
                                                            },
                                                        })
                                                    }
                                                />
                                            </Col>
                                            <Col xs={12}>
                                                <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                    Segment Container
                                                </Text>
                                                <Select<HLSSegmentType>
                                                    style={{ width: "100%" }}
                                                    disabled={!canManage}
                                                    value={config.hls.segment_type}
                                                    options={[
                                                        { label: "fMP4 (.m4s)", value: "fmp4" },
                                                        { label: "MPEG-TS (.ts)", value: "mpegts" },
                                                    ]}
                                                    onChange={handleSegmentTypeChange}
                                                />
                                            </Col>
                                            <Col xs={12}>
                                                <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                    Playlist Type
                                                </Text>
                                                <Select<HLSPlaylistType>
                                                    style={{ width: "100%" }}
                                                    disabled={!canManage}
                                                    value={config.hls.playlist_type}
                                                    options={[
                                                        { label: "VOD (complete library)", value: "vod" },
                                                        { label: "Event", value: "event" },
                                                    ]}
                                                    onChange={(playlist_type) =>
                                                        setConfig({
                                                            ...config,
                                                            hls: { ...config.hls, playlist_type },
                                                        })
                                                    }
                                                />
                                            </Col>
                                            <Col xs={12}>
                                                <Text strong style={{ display: "block", marginBottom: 4 }}>
                                                    List Size (0 = all)
                                                </Text>
                                                <InputNumber
                                                    min={0}
                                                    max={1000}
                                                    precision={0}
                                                    style={{ width: "100%" }}
                                                    disabled={!canManage}
                                                    value={config.hls.list_size}
                                                    onChange={(val) =>
                                                        setConfig({
                                                            ...config,
                                                            hls: {
                                                                ...config.hls,
                                                                list_size: typeof val === "number" ? val : 0,
                                                            },
                                                        })
                                                    }
                                                />
                                            </Col>
                                        </Row>

                                        <Space wrap size="large">
                                            <Space>
                                                <Switch
                                                    size="small"
                                                    disabled={!canManage}
                                                    checked={config.hls.independent_segments}
                                                    onChange={(independent_segments) =>
                                                        setConfig({
                                                            ...config,
                                                            hls: { ...config.hls, independent_segments },
                                                        })
                                                    }
                                                />
                                                <Text>Independent segments</Text>
                                            </Space>
                                            <Space>
                                                <Switch
                                                    size="small"
                                                    disabled={!canManage}
                                                    checked={config.pipeline.keep_source}
                                                    onChange={(keep_source) =>
                                                        setConfig({
                                                            ...config,
                                                            pipeline: { ...config.pipeline, keep_source },
                                                        })
                                                    }
                                                />
                                                <Text>Keep original source file after transcode</Text>
                                            </Space>
                                        </Space>
                                    </Space>
                                </Card>
                            </Space>
                        </Col>
                    </Row>

                    {/* 4. Live FFmpeg Command Preview */}
                    <Card
                        title={
                            <Space>
                                <CodeOutlined />
                                <span>Live FFmpeg Command Preview</span>
                                {previewing && <Tag color="processing">Updating…</Tag>}
                            </Space>
                        }
                    >
                        {preview ? (
                            <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                                {preview.adaptive_streaming_enabled &&
                                    preview.adaptive_ladder_summary &&
                                    preview.adaptive_ladder_summary.length > 0 && (
                                        <div>
                                            <Text strong style={{ display: "block", marginBottom: 6 }}>
                                                Adaptive Bitrate Ladder
                                            </Text>
                                            <Space wrap size="small">
                                                {preview.adaptive_ladder_summary.map((line) => (
                                                    <Tag key={line} color="geekblue">
                                                        {line}
                                                    </Tag>
                                                ))}
                                            </Space>
                                        </div>
                                    )}

                                <div>
                                    <Text strong style={{ display: "block", marginBottom: 4 }}>
                                        Stream-Copy Path
                                    </Text>
                                    {preview.copy_command ? (
                                        <Paragraph
                                            code
                                            copyable
                                            style={{
                                                marginBottom: 0,
                                                padding: "10px 12px",
                                                borderRadius: token.borderRadius,
                                                background: token.colorFillAlter,
                                                fontSize: 12,
                                                wordBreak: "break-all",
                                            }}
                                        >
                                            {preview.copy_command}
                                        </Paragraph>
                                    ) : (
                                        <Tag color="orange">Disabled (video_copy.mode = never)</Tag>
                                    )}
                                </div>

                                <div>
                                    <Text strong style={{ display: "block", marginBottom: 4 }}>
                                        Transcode Path
                                    </Text>
                                    <Paragraph
                                        code
                                        copyable
                                        style={{
                                            marginBottom: 0,
                                            padding: "10px 12px",
                                            borderRadius: token.borderRadius,
                                            background: token.colorFillAlter,
                                            fontSize: 12,
                                            wordBreak: "break-all",
                                        }}
                                    >
                                        {preview.transcode_command}
                                    </Paragraph>
                                </div>

                                {preview.notes && preview.notes.length > 0 && (
                                    <Space direction="vertical" size="small" style={{ display: "flex" }}>
                                        {preview.notes.map((note) => (
                                            <Alert key={note} type="info" showIcon message={note} />
                                        ))}
                                    </Space>
                                )}
                            </Space>
                        ) : (
                            <Text type="secondary">Preview will appear once settings finish loading.</Text>
                        )}
                    </Card>
                </Space>
            )}
        </MainBlock>
    );
};
