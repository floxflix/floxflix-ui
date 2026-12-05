import React, { useCallback, useEffect, useState } from "react";
import { MainBlock, SearchTable } from "../../../components";
import { EyeOutlined, PlusSquareOutlined, ReloadOutlined } from "@ant-design/icons";
import { Link, useParams } from "react-router-dom";
import { Button, Descriptions, Image, message, Modal, Space, Spin, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";
import { CatalogController, CatalogItem } from "../../../controllers";
import { env } from "../../../env";
import { resolveVType } from "./vtypes";
import { useAuth } from "../../../components/authentication/authProvider";
import { IngestedFilesSection } from "./IngestedFilesSection";

interface CatalogRow extends CatalogItem {
    key: string;
}

const catalogCtrl = new CatalogController();

const getRatingColor = (rating: number): string => {
    if (rating >= 8) return "green";
    if (rating >= 6) return "gold";
    if (rating >= 4) return "orange";
    return "red";
};

const getStatusColor = (status: string): string => {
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

const getPosterUrl = (bgImage?: string): string | undefined => {
    if (!bgImage) return undefined;
    return `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}/videos/image/${bgImage}`;
};

export const CatalogList: React.FC = () => {
    const { hasPrivilege } = useAuth();
    const canCreate = hasPrivilege("catalog:write");
    const [dataSource, setDataSource] = useState<CatalogRow[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [page, setPage] = useState<number>(1);
    const [pageSize, setPageSize] = useState<number>(20);
    const [total, setTotal] = useState<number>(0);

    const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);
    const [detailLoading, setDetailLoading] = useState<boolean>(false);
    const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);

    const { vtype } = useParams();
    const { type, label } = resolveVType(vtype);
    const vtypeSlug = type === "tvshow" ? "tvshows" : "movies";

    useEffect(() => {
        setPage(1);
    }, [type]);

    const fetchCatalog = useCallback(async (targetPage: number, targetPageSize: number) => {
        setLoading(true);
        try {
            const response = await catalogCtrl.listVideosByType(type, {
                page: targetPage,
                per_page: targetPageSize,
            });
            const items = Array.isArray(response.data?.data) ? response.data.data : [];
            setDataSource(items.map((item) => ({
                ...item,
                key: item.uuid || item.id,
            })));
            setTotal(response.data?.pagination?.total ?? items.length);
        } catch (error) {
            console.error("Failed to fetch catalog:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || `Failed to fetch ${label.toLowerCase()}`);
            setDataSource([]);
        } finally {
            setLoading(false);
        }
    }, [type, label]);

    useEffect(() => {
        fetchCatalog(page, pageSize);
    }, [fetchCatalog, page, pageSize]);

    const handleViewMovieDetails = useCallback(async (record: CatalogRow) => {
        setDetailModalOpen(true);
        setDetailLoading(true);
        setSelectedItem(record);
        try {
            const response = await catalogCtrl.getCatalog(record.uuid || record.id);
            setSelectedItem(response.data);
        } catch (error) {
            console.error("Failed to fetch movie details:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to load details");
        } finally {
            setDetailLoading(false);
        }
    }, []);

    const columns: ColumnsType<CatalogRow> = [
        {
            title: "ID",
            dataIndex: "uuid",
            key: "uuid",
        },
        {
            title: "Title",
            dataIndex: "title",
            key: "title",
        },
        {
            title: "Year",
            dataIndex: "release_year",
            key: "release_year",
            render: (year?: number) => (year && year > 0 ? year : "-"),
        },
        {
            title: "Genre",
            dataIndex: "genre",
            key: "genre",
            render: (genre?: string[] | null) => (
                <Space size={[4, 4]} wrap style={{ maxWidth: 240 }}>
                    {(genre || []).map((name) => (
                        <Tag key={name} color="purple" style={{ marginInlineEnd: 0 }}>
                            {name}
                        </Tag>
                    ))}
                </Space>
            ),
        },
        {
            title: "Rating",
            dataIndex: "rating",
            key: "rating",
            render: (rating?: number) =>
                typeof rating === "number" ? (
                    <Tag color={getRatingColor(rating)}>
                        {rating.toFixed(1)}
                    </Tag>
                ) : (
                    "-"
                ),
        },
        ...(type === "tvshow"
            ? [
                {
                    title: "Episodes",
                    key: "episodes",
                    render: (_: unknown, record: CatalogRow) => {
                        const seasons = record.seasons || [];
                        const epCount = seasons.reduce(
                            (sum, season) => sum + (season.episodes?.length ?? 0),
                            0
                        );
                        return `${seasons.length}S / ${epCount}E`;
                    },
                },
            ]
            : [
                {
                    title: "Duration",
                    dataIndex: "duration_seconds",
                    key: "duration_seconds",
                    render: (seconds?: number) => formatDuration(seconds),
                },
            ]),
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            render: (status: string) => (
                <Tag color={getStatusColor(status)}>{status || "Unknown"}</Tag>
            ),
        },
        {
            title: "Action",
            key: "action",
            render: (_, record) => (
                <Space>
                    {record.type === "tvshow" ? (
                        <>
                            <Tooltip title="View Episodes">
                                <Link to={`/dashboard/catalog/${vtypeSlug}/view/${record.uuid}`}>
                                    <Button
                                        type="default"
                                        icon={<EyeOutlined />}
                                        size="small"
                                    />
                                </Link>
                            </Tooltip>
                            {canCreate && (
                                <Tooltip title="Add Episode">
                                    <Link to={`/dashboard/catalog/${vtypeSlug}/add/${record.uuid}`}>
                                        <Button
                                            type="default"
                                            icon={<PlusSquareOutlined />}
                                            size="small"
                                        />
                                    </Link>
                                </Tooltip>
                            )}
                        </>
                    ) : (
                        <Tooltip title="View Details">
                            <Button
                                type="default"
                                size="small"
                                icon={<EyeOutlined />}
                                onClick={() => handleViewMovieDetails(record)}
                            />
                        </Tooltip>
                    )}
                </Space>
            ),
        },
    ];

    return (
        <>
            <MainBlock
                title={label}
                button={
                    <Space>
                        {canCreate && (
                            <Link to={`/dashboard/catalog/${vtypeSlug}/add`}>
                                <Button type="primary" size="middle" icon={<PlusSquareOutlined />}>
                                    Add
                                </Button>
                            </Link>
                        )}
                        <Button
                            type="default"
                            size="middle"
                            icon={<ReloadOutlined />}
                            onClick={() => fetchCatalog(page, pageSize)}
                            loading={loading}
                        />
                    </Space>
                }
            >
                <SearchTable
                    columns={columns}
                    dataSource={dataSource}
                    props={{
                        loading,
                        pagination: {
                            current: page,
                            pageSize,
                            total,
                            showSizeChanger: true,
                            pageSizeOptions: [10, 20, 50, 100],
                            onChange: (nextPage: number, nextPageSize: number) => {
                                setPage(nextPageSize !== pageSize ? 1 : nextPage);
                                setPageSize(nextPageSize);
                            },
                        },
                    }}
                />
            </MainBlock>

            <Modal
                title={selectedItem?.title || "Movie Details"}
                open={detailModalOpen}
                onCancel={() => {
                    setDetailModalOpen(false);
                    setSelectedItem(null);
                }}
                footer={null}
                width={680}
            >
                {detailLoading && !selectedItem ? (
                    <div style={{ textAlign: "center", padding: "2rem" }}>
                        <Spin />
                    </div>
                ) : selectedItem ? (
                    <Spin spinning={detailLoading}>
                        {selectedItem.bg_image && (
                            <div style={{ marginBottom: 16, textAlign: "center" }}>
                                <Image
                                    src={getPosterUrl(selectedItem.bg_image)}
                                    alt={selectedItem.title}
                                    style={{ maxHeight: 240, objectFit: "cover", borderRadius: 8 }}
                                />
                            </div>
                        )}
                        <Descriptions bordered column={2} size="small">
                            <Descriptions.Item label="ID" span={2}>
                                {selectedItem.uuid || selectedItem.id}
                            </Descriptions.Item>
                            <Descriptions.Item label="Status">
                                <Tag color={getStatusColor(selectedItem.status)}>
                                    {selectedItem.status}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Release Year">
                                {selectedItem.release_year || "-"}
                            </Descriptions.Item>
                            <Descriptions.Item label="Rating">
                                {typeof selectedItem.rating === "number" ? (
                                    <Tag color={getRatingColor(selectedItem.rating)}>
                                        {selectedItem.rating.toFixed(1)}
                                    </Tag>
                                ) : (
                                    "-"
                                )}
                            </Descriptions.Item>
                            <Descriptions.Item label="Duration">
                                {formatDuration(selectedItem.duration_seconds)}
                            </Descriptions.Item>
                            {selectedItem.maturity_rating && (
                                <Descriptions.Item label="Maturity Rating">
                                    {selectedItem.maturity_rating}
                                </Descriptions.Item>
                            )}
                            {selectedItem.source && (
                                <Descriptions.Item label="Source">
                                    <Tag color={selectedItem.source === "telegram" ? "blue" : "default"}>
                                        {selectedItem.source}
                                    </Tag>
                                </Descriptions.Item>
                            )}
                            <Descriptions.Item label="Genres" span={2}>
                                {(selectedItem.genre || []).length > 0
                                    ? (selectedItem.genre || []).map((g) => (
                                        <Tag key={g} color="purple">{g}</Tag>
                                    ))
                                    : "-"}
                            </Descriptions.Item>
                            <Descriptions.Item label="Cast" span={2}>
                                {(selectedItem.cast || []).length > 0
                                    ? (selectedItem.cast || []).map((c) => (
                                        <Tag key={c}>{c}</Tag>
                                    ))
                                    : "-"}
                            </Descriptions.Item>
                            <Descriptions.Item label="Description" span={2}>
                                {selectedItem.description || "-"}
                            </Descriptions.Item>
                        </Descriptions>
                        <IngestedFilesSection
                            catalogId={selectedItem.uuid || selectedItem.id}
                            source={selectedItem.source}
                            sourceRef={selectedItem.source_ref}
                            compact
                        />
                    </Spin>
                ) : null}
            </Modal>
        </>
    );
};
