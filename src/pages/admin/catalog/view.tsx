import React, { useCallback, useEffect, useState } from "react";
import { MainBlock, SearchTable } from "../../../components";
import { EditOutlined, PlusSquareOutlined, ReloadOutlined } from "@ant-design/icons";
import { Link, useParams } from "react-router-dom";
import { Button, message, Space, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";
import { CatalogController, Episode } from "../../../controllers";
import { resolveVType } from "./vtypes";
import { EditableEpisodeData, EpisodeForm } from "./forms/editEpisode";
import { useAuth } from "../../../components/authentication/authProvider";
import { IngestedFilesSection } from "./IngestedFilesSection";

interface EpisodeRow extends Episode {
    key: string;
    uuid: string;
    season: number;
    episode: number;
}

const catalogCtrl = new CatalogController();

const getStatusColor = (status?: string): string => {
    if (status === "In-Progress") return "processing";
    if (status === "Ready") return "success";
    if (status === "Failed") return "error";
    return "default";
};

const formatDuration = (seconds?: number): string => {
    if (!seconds || seconds <= 0) return "-";
    const total = Math.floor(seconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) {
        return `${hrs}h ${mins}m`;
    }
    return `${mins}m ${secs}s`;
};

export const CatalogView: React.FC = () => {
    const { hasPrivilege } = useAuth();
    const canCreate = hasPrivilege("catalog:write");
    const canUpdate = hasPrivilege("catalog:update");
    const [dataSource, setDataSource] = useState<EpisodeRow[]>([]);
    const [showTitle, setShowTitle] = useState<string>("");
    const [showSource, setShowSource] = useState<string | undefined>();
    const [showSourceRef, setShowSourceRef] = useState<string | undefined>();
    const [editingEpisode, setEditingEpisode] = useState<EditableEpisodeData | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [open, setOpen] = useState<boolean>(false);
    const { vtype, uuid } = useParams();
    const { type, label } = resolveVType(vtype);
    const vtypeSlug = type === "tvshow" ? "tvshows" : "movies";

    const fetchCatalog = useCallback(async () => {
        if (!uuid) return;
        try {
            setLoading(true);
            const { data } = await catalogCtrl.getCatalog(uuid);
            setShowTitle(data.title ?? "");
            setShowSource(data.source);
            setShowSourceRef(data.source_ref);
            const episodes: EpisodeRow[] = (data.seasons ?? []).flatMap((season) =>
                (season.episodes ?? []).map((episode) => ({
                    ...episode,
                    episode: episode.episode_number,
                    season: season.season_number,
                    uuid: data.uuid || data.id,
                    key: episode.id ?? `${season.season_number}-${episode.episode_number}`,
                }))
            );
            episodes.sort(
                (a, b) => a.season - b.season || a.episode_number - b.episode_number
            );
            setDataSource(episodes);
        } catch (error) {
            console.error("Error fetching catalog:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to fetch episodes");
        } finally {
            setLoading(false);
        }
    }, [uuid]);

    const handleEdit = useCallback((record: EpisodeRow) => {
        setEditingEpisode({
            uuid: record.uuid,
            season: record.season,
            episode: record.episode_number,
            title: record.title,
            skip_intro_display_message: record.skip_intro_display_message,
            intro_start_time: record.intro_start_time,
            intro_end_time: record.intro_end_time,
            next_episode_time: record.next_episode_time,
        });
        setOpen(true);
    }, []);

    useEffect(() => {
        fetchCatalog();
    }, [fetchCatalog]);

    const columns: ColumnsType<EpisodeRow> = [
        {
            title: "Episode",
            dataIndex: "episode_number",
            key: "episode_number",
            sorter: (a, b) => a.episode_number - b.episode_number,
        },
        {
            title: "Title",
            dataIndex: "title",
            key: "title",
            sorter: (a, b) => (a.title || "").localeCompare(b.title || ""),
            render: (title?: string) => title || "-",
        },
        {
            title: "Season",
            dataIndex: "season",
            key: "season",
            sorter: (a, b) => a.season - b.season,
            render: (season: number) => `Season ${season}`,
        },
        {
            title: "Duration",
            dataIndex: "duration_seconds",
            key: "duration_seconds",
            render: (seconds?: number) => formatDuration(seconds),
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            render: (status?: string) => (
                <Tag color={getStatusColor(status)}>{status || "Unknown"}</Tag>
            ),
        },
        ...(canUpdate
            ? [
                {
                    title: "Action",
                    key: "action",
                    render: (_: unknown, record: EpisodeRow) => (
                        <Space>
                            <Tooltip title="Edit Episode">
                                <Button
                                    type="default"
                                    size="small"
                                    icon={<EditOutlined />}
                                    onClick={() => handleEdit(record)}
                                />
                            </Tooltip>
                        </Space>
                    ),
                },
            ]
            : []),
    ];

    return (
        <MainBlock
            title={showTitle || label}
            showBreadcrumb={true}
            button={
                <Space>
                    {canCreate && (
                        <Link to={`/dashboard/catalog/${vtypeSlug}/add/${uuid}`}>
                            <Button type="primary" size="middle" icon={<PlusSquareOutlined />}>
                                Add Episode
                            </Button>
                        </Link>
                    )}
                    <Tooltip title="Refresh">
                        <Button
                            type="default"
                            size="middle"
                            icon={<ReloadOutlined />}
                            onClick={fetchCatalog}
                            loading={loading}
                        />
                    </Tooltip>
                </Space>
            }
        >
            <SearchTable columns={columns} dataSource={dataSource} props={{ loading }} />
            {uuid && (
                <IngestedFilesSection
                    catalogId={uuid}
                    source={showSource}
                    sourceRef={showSourceRef}
                />
            )}
            {canUpdate && (
                <EpisodeForm
                    title="Edit Episode"
                    data={editingEpisode}
                    open={open}
                    setOpen={setOpen}
                    okText="Save"
                    cancelText="Cancel"
                    onSaved={fetchCatalog}
                />
            )}
        </MainBlock>
    );
};
