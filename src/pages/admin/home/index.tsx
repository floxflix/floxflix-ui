import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    Badge,
    Button,
    Card,
    Col,
    Descriptions,
    Empty,
    Image,
    message,
    Popconfirm,
    Progress,
    Row,
    Space,
    Statistic,
    Table,
    Tag,
    theme,
    Tooltip,
    Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
    CheckCircleOutlined,
    ClearOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    CloudUploadOutlined,
    CrownOutlined,
    DesktopOutlined,
    IdcardOutlined,
    PlayCircleOutlined,
    ReloadOutlined,
    SettingOutlined,
    SyncOutlined,
    TeamOutlined,
    ThunderboltOutlined,
    UserAddOutlined,
    UserOutlined,
    VideoCameraOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import { MainBlock } from "../../../components";
import { useAuth } from "../../../components/authentication/authProvider";
import {
    CastController,
    CatalogController,
    CatalogItem,
    ConversionJobStatus,
    ConversionQueueJob,
    FFmpegConfig,
    GenresController,
    QueueInfoResponse,
    SettingsController,
    UsersController,
    ViewersController,
} from "../../../controllers";
import { env } from "../../../env";
import { HARDWARE_PROFILE_PRESETS, matchHardwareProfile } from "../settings/presets";

const { Text } = Typography;

const catalogCtrl = new CatalogController();
const genresCtrl = new GenresController();
const castCtrl = new CastController();
const usersCtrl = new UsersController();
const viewersCtrl = new ViewersController();
const settingsCtrl = new SettingsController();

const getPosterUrl = (bgImage?: string): string | undefined =>
    bgImage ? `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}/videos/image/${bgImage}` : undefined;

const getCatalogStatusColor = (status?: string): string => {
    if (status === "Ready") return "success";
    if (status === "In-Progress") return "processing";
    if (status === "Failed") return "error";
    return "default";
};

const getJobStatusTag = (job: ConversionQueueJob) => {
    const status: ConversionJobStatus = job.status;
    if (status === "processing") {
        return (
            <Tag icon={<SyncOutlined spin />} color="processing">
                Processing
            </Tag>
        );
    }
    if (status === "pending") {
        return (
            <Tag icon={<ClockCircleOutlined />} color="default">
                Pending
            </Tag>
        );
    }
    if (status === "completed") {
        return (
            <Tag icon={<CheckCircleOutlined />} color="success">
                Completed
            </Tag>
        );
    }
    if (status === "failed") {
        return (
            <Tooltip title={job.error || "Conversion failed"}>
                <Tag icon={<CloseCircleOutlined />} color="error">
                    Failed
                </Tag>
            </Tooltip>
        );
    }
    return <Tag color="warning">Cancelled</Tag>;
};

const formatJobTarget = (job: ConversionQueueJob): string => {
    if (job.content_type === "tvshow" && job.season && job.episode) {
        return `${job.output_name || job.uuid} (S${String(job.season).padStart(2, "0")}E${String(job.episode).padStart(2, "0")})`;
    }
    return job.output_name || job.uuid;
};

export const Home: React.FC = () => {
    const { token } = theme.useToken();
    const { username, userRole, hasPrivilege } = useAuth();

    const canReadCatalog = hasPrivilege("catalog:read");
    const canWriteCatalog = hasPrivilege("catalog:write");
    const canReadGenres = hasPrivilege("genres:read");
    const canReadCast = hasPrivilege("cast:read");
    const canReadUsers = hasPrivilege("users:read");
    const canWriteUsers = hasPrivilege("users:write");
    const canReadViewers = hasPrivilege("viewer:read");
    const canReadQueue = hasPrivilege("queue:read");
    const canManageQueue = hasPrivilege("queue:manage");
    const canReadSettings =
        hasPrivilege("settings:read") ||
        hasPrivilege("settings:manage") ||
        userRole.toLowerCase() === "admin";

    const [loading, setLoading] = useState<boolean>(true);
    const [movieCount, setMovieCount] = useState<number>(0);
    const [tvShowCount, setTvShowCount] = useState<number>(0);
    const [genreCount, setGenreCount] = useState<number>(0);
    const [castCount, setCastCount] = useState<number>(0);
    const [userCount, setUserCount] = useState<number>(0);
    const [viewerCount, setViewerCount] = useState<number>(0);
    const [recentCatalog, setRecentCatalog] = useState<CatalogItem[]>([]);
    const [queueInfo, setQueueInfo] = useState<QueueInfoResponse | null>(null);
    const [ffmpegConfig, setFFmpegConfig] = useState<FFmpegConfig | null>(null);
    const [ffmpegSource, setFFmpegSource] = useState<"database" | "default">("default");
    const [queueBusy, setQueueBusy] = useState<boolean>(false);

    const fetchQueue = useCallback(async () => {
        if (!canReadQueue) return;
        try {
            const res = await catalogCtrl.getQueueInfo();
            setQueueInfo(res.data);
        } catch (err) {
            console.error("Failed to fetch conversion queue:", err);
        }
    }, [canReadQueue]);

    const fetchDashboard = useCallback(async () => {
        setLoading(true);
        try {
            const tasks: Promise<void>[] = [];

            if (canReadCatalog) {
                tasks.push(
                    Promise.all([
                        catalogCtrl.listVideosByType("movie", { page: 1, per_page: 6 }),
                        catalogCtrl.listVideosByType("tvshow", { page: 1, per_page: 6 }),
                    ])
                        .then(([moviesRes, showsRes]) => {
                            const movies = Array.isArray(moviesRes.data?.data) ? moviesRes.data.data : [];
                            const shows = Array.isArray(showsRes.data?.data) ? showsRes.data.data : [];
                            setMovieCount(moviesRes.data?.pagination?.total ?? movies.length);
                            setTvShowCount(showsRes.data?.pagination?.total ?? shows.length);

                            const merged = [...movies, ...shows].sort(
                                (a, b) =>
                                    new Date(b.created_at || 0).getTime() -
                                    new Date(a.created_at || 0).getTime()
                            );
                            setRecentCatalog(merged.slice(0, 8));
                        })
                        .catch((err) => console.error("Failed to fetch catalog overview:", err))
                );
            }

            if (canReadGenres) {
                tasks.push(
                    genresCtrl
                        .listGenres()
                        .then((res) => setGenreCount(Array.isArray(res.data) ? res.data.length : 0))
                        .catch((err) => console.error("Failed to fetch genres count:", err))
                );
            }

            if (canReadCast) {
                tasks.push(
                    castCtrl
                        .listCast()
                        .then((res) => setCastCount(Array.isArray(res.data) ? res.data.length : 0))
                        .catch((err) => console.error("Failed to fetch cast count:", err))
                );
            }

            if (canReadUsers) {
                tasks.push(
                    usersCtrl
                        .listUsers()
                        .then((res) => setUserCount(Array.isArray(res.data) ? res.data.length : 0))
                        .catch((err) => console.error("Failed to fetch users count:", err))
                );
            }

            if (canReadViewers) {
                tasks.push(
                    viewersCtrl
                        .listViewers()
                        .then((res) => setViewerCount(Array.isArray(res.data) ? res.data.length : 0))
                        .catch((err) => console.error("Failed to fetch viewers count:", err))
                );
            }

            if (canReadQueue) {
                tasks.push(fetchQueue());
            }

            if (canReadSettings) {
                tasks.push(
                    settingsCtrl
                        .getFFmpegSettings()
                        .then((res) => {
                            setFFmpegConfig(res.data.config);
                            setFFmpegSource(res.data.source);
                        })
                        .catch((err) => console.error("Failed to fetch FFmpeg summary:", err))
                );
            }

            await Promise.allSettled(tasks);
        } finally {
            setLoading(false);
        }
    }, [
        canReadCatalog,
        canReadGenres,
        canReadCast,
        canReadUsers,
        canReadViewers,
        canReadQueue,
        canReadSettings,
        fetchQueue,
    ]);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    // Auto-poll queue every 5s while conversion jobs are actively running or pending
    const hasActiveJobs = Boolean(
        queueInfo && (queueInfo.processing > 0 || queueInfo.pending > 0)
    );
    useEffect(() => {
        if (!canReadQueue || !hasActiveJobs) return;
        const interval = window.setInterval(() => {
            fetchQueue();
        }, 5000);
        return () => window.clearInterval(interval);
    }, [canReadQueue, hasActiveJobs, fetchQueue]);

    const handleStartQueue = async () => {
        setQueueBusy(true);
        try {
            await catalogCtrl.startQueue();
            message.success("Conversion queue worker started");
            await fetchQueue();
        } catch (err) {
            console.error("Failed to start queue:", err);
            message.error("Could not start conversion queue");
        } finally {
            setQueueBusy(false);
        }
    };

    const handleCleanupQueue = async () => {
        setQueueBusy(true);
        try {
            const res = await catalogCtrl.cleanupQueue();
            const removed = res.data?.removed ?? 0;
            message.success(`Cleaned up ${removed} finished job${removed === 1 ? "" : "s"}`);
            await fetchQueue();
        } catch (err) {
            console.error("Failed to clean up queue:", err);
            message.error("Could not clean up finished jobs");
        } finally {
            setQueueBusy(false);
        }
    };

    const matchedProfileLabel = useMemo(() => {
        const key = matchHardwareProfile(ffmpegConfig);
        if (!key) return "Custom";
        return HARDWARE_PROFILE_PRESETS.find((p) => p.key === key)?.label || "Custom";
    }, [ffmpegConfig]);

    const statCards = useMemo(() => {
        const cards: {
            key: string;
            title: string;
            value: number;
            icon: React.ReactNode;
            color: string;
            to: string;
            suffix?: React.ReactNode;
        }[] = [];

        if (canReadCatalog) {
            cards.push(
                {
                    key: "movies",
                    title: "Movies",
                    value: movieCount,
                    icon: <PlayCircleOutlined />,
                    color: token.colorPrimary,
                    to: "/dashboard/catalog/movies",
                },
                {
                    key: "tvshows",
                    title: "TV Shows",
                    value: tvShowCount,
                    icon: <DesktopOutlined />,
                    color: "#722ed1",
                    to: "/dashboard/catalog/tvshows",
                }
            );
        }
        if (canReadGenres) {
            cards.push({
                key: "genres",
                title: "Genres",
                value: genreCount,
                icon: <VideoCameraOutlined />,
                color: "#1677ff",
                to: "/dashboard/genres",
            });
        }
        if (canReadCast) {
            cards.push({
                key: "cast",
                title: "Cast",
                value: castCount,
                icon: <TeamOutlined />,
                color: "#eb2f96",
                to: "/dashboard/cast",
            });
        }
        if (canReadUsers) {
            cards.push({
                key: "users",
                title: "Users",
                value: userCount,
                icon: <UserOutlined />,
                color: "#fa8c16",
                to: "/dashboard/users",
            });
        }
        if (canReadViewers) {
            cards.push({
                key: "viewers",
                title: "Viewers",
                value: viewerCount,
                icon: <IdcardOutlined />,
                color: "#13c2c2",
                to: "/dashboard/viewers",
            });
        }
        if (canReadQueue && queueInfo) {
            cards.push({
                key: "queue",
                title: "Active Jobs",
                value: queueInfo.processing + queueInfo.pending,
                icon: <ThunderboltOutlined />,
                color: queueInfo.failed > 0 ? "#ff4d4f" : "#52c41a",
                to: "/dashboard/settings/ffmpeg",
                suffix: (
                    <Text type="secondary" style={{ fontSize: 12, marginLeft: 6 }}>
                        / {queueInfo.total} total
                    </Text>
                ),
            });
        }
        return cards;
    }, [
        canReadCatalog,
        canReadGenres,
        canReadCast,
        canReadUsers,
        canReadViewers,
        canReadQueue,
        movieCount,
        tvShowCount,
        genreCount,
        castCount,
        userCount,
        viewerCount,
        queueInfo,
        token.colorPrimary,
    ]);

    const queueColumns: ColumnsType<ConversionQueueJob> = [
        {
            title: "Job",
            key: "target",
            render: (_, record) => (
                <Space direction="vertical" size={2}>
                    <Text strong style={{ fontSize: 13 }}>
                        {formatJobTarget(record)}
                    </Text>
                    <Space size={4} wrap>
                        <Tag style={{ marginInlineEnd: 0, fontSize: 11 }}>
                            {record.content_type === "tvshow" ? "TV Show" : "Movie"}
                        </Tag>
                        {record.source && (
                            <Tag
                                color={record.source === "telegram" ? "blue" : "default"}
                                style={{ marginInlineEnd: 0, fontSize: 11 }}
                            >
                                {record.source}
                            </Tag>
                        )}
                    </Space>
                </Space>
            ),
        },
        {
            title: "Status",
            key: "status",
            width: 170,
            render: (_, record) => (
                <Space direction="vertical" size={4} style={{ width: "100%" }}>
                    {getJobStatusTag(record)}
                    {record.status === "processing" &&
                        typeof record.progress_percent === "number" && (
                            <Progress
                                percent={Math.round(record.progress_percent)}
                                size="small"
                                style={{ marginBottom: 0 }}
                            />
                        )}
                </Space>
            ),
        },
        {
            title: "Queued",
            dataIndex: "queued_at",
            key: "queued_at",
            width: 120,
            render: (queuedAt?: string) =>
                queuedAt ? dayjs(queuedAt).format("MM-DD HH:mm") : "-",
        },
    ];

    const recentColumns: ColumnsType<CatalogItem> = [
        {
            title: "Title",
            key: "title",
            render: (_, record) => {
                const poster = getPosterUrl(record.bg_image);
                const detailLink =
                    record.type === "tvshow"
                        ? `/dashboard/catalog/tvshows/view/${record.uuid || record.id}`
                        : "/dashboard/catalog/movies";
                return (
                    <Space size="middle">
                        {poster ? (
                            <Image
                                src={poster}
                                alt={record.title}
                                width={48}
                                height={30}
                                preview={false}
                                style={{ objectFit: "cover", borderRadius: 4 }}
                            />
                        ) : (
                            <div
                                style={{
                                    width: 48,
                                    height: 30,
                                    borderRadius: 4,
                                    background: token.colorFillSecondary,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                <PlayCircleOutlined style={{ color: token.colorTextTertiary }} />
                            </div>
                        )}
                        <div>
                            <Link to={detailLink} style={{ fontWeight: 600 }}>
                                {record.title}
                            </Link>
                            <div>
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                    {record.release_year || "-"}
                                </Text>
                            </div>
                        </div>
                    </Space>
                );
            },
        },
        {
            title: "Type",
            dataIndex: "type",
            key: "type",
            width: 100,
            render: (type: string) => (
                <Tag color={type === "tvshow" ? "purple" : "cyan"}>
                    {type === "tvshow" ? "TV Show" : "Movie"}
                </Tag>
            ),
        },
        {
            title: "Source",
            dataIndex: "source",
            key: "source",
            width: 100,
            render: (source?: string) => (
                <Tag color={source === "telegram" ? "blue" : "default"}>
                    {source || "http"}
                </Tag>
            ),
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            width: 110,
            render: (status: string) => (
                <Tag color={getCatalogStatusColor(status)}>{status || "Unknown"}</Tag>
            ),
        },
        {
            title: "Added",
            dataIndex: "created_at",
            key: "created_at",
            width: 120,
            render: (createdAt?: string) =>
                createdAt ? dayjs(createdAt).format("YYYY-MM-DD") : "-",
        },
    ];

    const finishedJobsCount = queueInfo
        ? queueInfo.completed + queueInfo.failed + (queueInfo.cancelled || 0)
        : 0;

    return (
        <MainBlock
            title={`Welcome back, ${username}`}
            button={
                <Space wrap>
                    <Tag color={userRole === "admin" ? "purple" : "cyan"} style={{ marginInlineEnd: 0 }}>
                        {userRole}
                    </Tag>
                    <Button
                        icon={<ReloadOutlined />}
                        loading={loading}
                        onClick={fetchDashboard}
                    >
                        Refresh
                    </Button>
                </Space>
            }
        >
            <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                {/* Quick Actions Strip */}
                <Card size="small">
                    <Space wrap size="small">
                        <Text type="secondary" style={{ marginRight: 4, fontSize: 12 }}>
                            Quick actions:
                        </Text>
                        {canWriteCatalog && (
                            <>
                                <Link to="/dashboard/catalog/movies/add">
                                    <Button type="primary" size="small" icon={<CloudUploadOutlined />}>
                                        Upload Movie
                                    </Button>
                                </Link>
                                <Link to="/dashboard/catalog/tvshows/add">
                                    <Button size="small" icon={<CloudUploadOutlined />}>
                                        Upload TV Show
                                    </Button>
                                </Link>
                            </>
                        )}
                        {canWriteUsers && (
                            <Link to="/dashboard/users/add">
                                <Button size="small" icon={<UserAddOutlined />}>
                                    Add User
                                </Button>
                            </Link>
                        )}
                        {canReadSettings && (
                            <Link to="/dashboard/settings/ffmpeg">
                                <Button size="small" icon={<SettingOutlined />}>
                                    FFmpeg Settings
                                </Button>
                            </Link>
                        )}
                        {canReadViewers && (
                            <Link to="/dashboard/viewers">
                                <Button size="small" icon={<IdcardOutlined />}>
                                    Manage Viewers
                                </Button>
                            </Link>
                        )}
                        {(canReadViewers || canReadCatalog) && (
                            <Link to={canReadViewers ? "/" : "/web/catalog"}>
                                <Button size="small" icon={<CrownOutlined />}>
                                    Open Viewer
                                </Button>
                            </Link>
                        )}
                    </Space>
                </Card>

                {/* KPI Stat Cards */}
                {statCards.length > 0 && (
                    <Row gutter={[16, 16]}>
                        {statCards.map((stat) => (
                            <Col xs={12} sm={8} lg={4} key={stat.key}>
                                <Link to={stat.to} style={{ display: "block" }}>
                                    <Card
                                        hoverable
                                        size="small"
                                        loading={loading}
                                        style={{ height: "100%" }}
                                    >
                                        <Statistic
                                            title={stat.title}
                                            value={stat.value}
                                            prefix={
                                                <span style={{ color: stat.color, marginRight: 4 }}>
                                                    {stat.icon}
                                                </span>
                                            }
                                            suffix={stat.suffix}
                                        />
                                    </Card>
                                </Link>
                            </Col>
                        ))}
                    </Row>
                )}

                {/* Operations Grid: Conversion Queue + Active FFmpeg Config */}
                {(canReadQueue || canReadSettings) && (
                    <Row gutter={[16, 16]}>
                        {canReadQueue && (
                            <Col xs={24} lg={canReadSettings ? 15 : 24}>
                                <Card
                                    title={
                                        <Space>
                                            <span>Conversion Queue</span>
                                            {queueInfo && (
                                                <Badge
                                                    status={queueInfo.running ? "processing" : "warning"}
                                                    text={queueInfo.running ? "Worker Running" : "Stopped"}
                                                />
                                            )}
                                        </Space>
                                    }
                                    extra={
                                        <Space size="small">
                                            {canManageQueue && queueInfo && !queueInfo.running && (
                                                <Button
                                                    type="primary"
                                                    size="small"
                                                    loading={queueBusy}
                                                    onClick={handleStartQueue}
                                                >
                                                    Start Worker
                                                </Button>
                                            )}
                                            {canManageQueue && finishedJobsCount > 0 && (
                                                <Popconfirm
                                                    title="Clean up finished jobs?"
                                                    description={`Remove ${finishedJobsCount} completed, failed, or cancelled job records from the queue.`}
                                                    okText="Cleanup"
                                                    onConfirm={handleCleanupQueue}
                                                >
                                                    <Button
                                                        size="small"
                                                        icon={<ClearOutlined />}
                                                        loading={queueBusy}
                                                    >
                                                        Cleanup ({finishedJobsCount})
                                                    </Button>
                                                </Popconfirm>
                                            )}
                                        </Space>
                                    }
                                    style={{ height: "100%" }}
                                >
                                    {queueInfo && (
                                        <Space wrap size="small" style={{ marginBottom: 12 }}>
                                            <Tag color="processing">Processing: {queueInfo.processing}</Tag>
                                            <Tag>Pending: {queueInfo.pending}</Tag>
                                            <Tag color="success">Completed: {queueInfo.completed}</Tag>
                                            <Tag color={queueInfo.failed > 0 ? "error" : "default"}>
                                                Failed: {queueInfo.failed}
                                            </Tag>
                                        </Space>
                                    )}
                                    <Table<ConversionQueueJob>
                                        size="small"
                                        rowKey={(job) =>
                                            job.id || `${job.uuid}-${job.season || 0}-${job.episode || 0}-${job.queued_at}`
                                        }
                                        columns={queueColumns}
                                        dataSource={(queueInfo?.jobs || []).slice(0, 8)}
                                        loading={loading && !queueInfo}
                                        pagination={false}
                                        locale={{
                                            emptyText: (
                                                <Empty
                                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                                    description="No conversion jobs in queue"
                                                />
                                            ),
                                        }}
                                    />
                                </Card>
                            </Col>
                        )}

                        {canReadSettings && (
                            <Col xs={24} lg={canReadQueue ? 9 : 24}>
                                <Card
                                    title="Active Transcoding Profile"
                                    extra={
                                        <Link to="/dashboard/settings/ffmpeg">
                                            <Button type="link" size="small" style={{ padding: 0 }}>
                                                Configure →
                                            </Button>
                                        </Link>
                                    }
                                    loading={loading && !ffmpegConfig}
                                    style={{ height: "100%" }}
                                >
                                    {ffmpegConfig ? (
                                        <Descriptions column={1} size="small" bordered>
                                            <Descriptions.Item label="Profile">
                                                <Space size="small" wrap>
                                                    <Text strong>{matchedProfileLabel}</Text>
                                                    <Tag
                                                        color={ffmpegSource === "database" ? "cyan" : "default"}
                                                        style={{ marginInlineEnd: 0 }}
                                                    >
                                                        {ffmpegSource === "database" ? "Database" : "Default"}
                                                    </Tag>
                                                </Space>
                                            </Descriptions.Item>
                                            <Descriptions.Item label="Stream-Copy">
                                                <Tag color="geekblue">{ffmpegConfig.video_copy.mode}</Tag>
                                            </Descriptions.Item>
                                            <Descriptions.Item label="Encoder">
                                                <Text code>{ffmpegConfig.video_encode.codec}</Text>{" "}
                                                <Text type="secondary">
                                                    ({ffmpegConfig.video_encode.preset}, CRF {ffmpegConfig.video_encode.crf})
                                                </Text>
                                            </Descriptions.Item>
                                            <Descriptions.Item label="Adaptive (ABR)">
                                                {ffmpegConfig.adaptive_streaming.enabled ? (
                                                    <Tag color="green">
                                                        Enabled ({ffmpegConfig.adaptive_streaming.rungs.length} rungs)
                                                    </Tag>
                                                ) : (
                                                    <Tag>Single Stream</Tag>
                                                )}
                                            </Descriptions.Item>
                                            <Descriptions.Item label="HLS Output">
                                                {ffmpegConfig.hls.segment_time}s{" "}
                                                {ffmpegConfig.hls.segment_type.toUpperCase()} ·{" "}
                                                {ffmpegConfig.hls.playlist_type.toUpperCase()}
                                            </Descriptions.Item>
                                            <Descriptions.Item label="Audio / Subs">
                                                {ffmpegConfig.audio_encode.bitrate} AAC
                                                {ffmpegConfig.subtitles.extract_text ? " · WebVTT subs" : ""}
                                                {ffmpegConfig.pipeline.keep_source ? " · Keep source" : ""}
                                            </Descriptions.Item>
                                        </Descriptions>
                                    ) : (
                                        <Empty
                                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                                            description="Transcoding settings unavailable"
                                        />
                                    )}
                                </Card>
                            </Col>
                        )}
                    </Row>
                )}

                {/* Recently Added Catalog */}
                {canReadCatalog && (
                    <Card
                        title="Recently Added to Catalog"
                        extra={
                            <Space size="small">
                                <Link to="/dashboard/catalog/movies">Movies</Link>
                                <Text type="secondary">·</Text>
                                <Link to="/dashboard/catalog/tvshows">TV Shows</Link>
                            </Space>
                        }
                    >
                        <Table<CatalogItem>
                            size="small"
                            rowKey={(item) => item.uuid || item.id}
                            columns={recentColumns}
                            dataSource={recentCatalog}
                            loading={loading}
                            pagination={false}
                            locale={{
                                emptyText: (
                                    <Empty
                                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                                        description="No titles in the catalog yet"
                                    />
                                ),
                            }}
                        />
                    </Card>
                )}
            </Space>
        </MainBlock>
    );
};
