import React, { useCallback, useEffect, useState } from "react";
import { DeleteOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, Card, Empty, message, Popconfirm, Space, Table, Tag, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";
import dayjs from "dayjs";
import { CatalogController, IngestedFile } from "../../../controllers";
import { useAuth } from "../../../components/authentication/authProvider";

const { Text } = Typography;
const catalogCtrl = new CatalogController();

interface IngestedFilesSectionProps {
    catalogId: string;
    source?: string;
    sourceRef?: string;
    compact?: boolean;
}

const getSourceTagColor = (source?: string): string => {
    if (source === "telegram") return "blue";
    if (source === "url") return "cyan";
    return "default";
};

const formatScope = (record: IngestedFile): string => {
    if (record.season_number && record.episode_number) {
        return `S${String(record.season_number).padStart(2, "0")}E${String(record.episode_number).padStart(2, "0")}`;
    }
    return "Movie";
};

export const IngestedFilesSection: React.FC<IngestedFilesSectionProps> = ({
    catalogId,
    source,
    sourceRef,
    compact = false,
}) => {
    const { hasPrivilege } = useAuth();
    const canDelete = hasPrivilege("catalog:delete");
    const [files, setFiles] = useState<IngestedFile[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const fetchFiles = useCallback(async () => {
        if (!catalogId) return;
        setLoading(true);
        try {
            const response = await catalogCtrl.listIngestedFiles(catalogId);
            setFiles(Array.isArray(response.data) ? response.data : []);
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 404) {
                setFiles([]);
            } else {
                console.error("Failed to fetch ingested files:", error);
                setFiles([]);
            }
        } finally {
            setLoading(false);
        }
    }, [catalogId]);

    useEffect(() => {
        fetchFiles();
    }, [fetchFiles]);

    const handleDeleteLock = useCallback(async (fileUniqueId: string) => {
        setDeletingId(fileUniqueId);
        try {
            const response = await catalogCtrl.deleteIngestedFile(fileUniqueId);
            if (response.status === 200 || response.status === 204) {
                message.success("Deduplication lock removed");
                setFiles((prev) => prev.filter((f) => f.file_unique_id !== fileUniqueId));
            } else {
                message.error("Failed to remove deduplication lock");
            }
        } catch (error) {
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to remove deduplication lock");
        } finally {
            setDeletingId(null);
        }
    }, []);

    const columns: ColumnsType<IngestedFile> = [
        {
            title: "File Unique ID",
            dataIndex: "file_unique_id",
            key: "file_unique_id",
            render: (id: string) => (
                <Text code copyable style={{ fontSize: 12 }}>
                    {id}
                </Text>
            ),
        },
        {
            title: "Target",
            key: "target",
            width: 100,
            render: (_, record) => <Tag>{formatScope(record)}</Tag>,
        },
        {
            title: "Ingested At",
            dataIndex: "ingested_at",
            key: "ingested_at",
            width: 160,
            render: (ingestedAt?: string) =>
                ingestedAt ? dayjs(ingestedAt).format("YYYY-MM-DD HH:mm") : "-",
        },
        ...(canDelete
            ? [
                {
                    title: "Action",
                    key: "action",
                    width: 110,
                    render: (_: unknown, record: IngestedFile) => (
                        <Popconfirm
                            title="Remove deduplication lock?"
                            description="This allows the same file to be re-ingested."
                            okText="Remove"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => handleDeleteLock(record.file_unique_id)}
                        >
                            <Tooltip title="Remove deduplication lock">
                                <Button
                                    type="default"
                                    size="small"
                                    danger
                                    icon={<DeleteOutlined />}
                                    loading={deletingId === record.file_unique_id}
                                >
                                    Unlock
                                </Button>
                            </Tooltip>
                        </Popconfirm>
                    ),
                },
            ]
            : []),
    ];

    const headerExtra = (
        <Space size="small">
            {source && (
                <Tag color={getSourceTagColor(source)} style={{ marginInlineEnd: 0 }}>
                    Source: {source}
                </Tag>
            )}
            {sourceRef && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                    ({sourceRef})
                </Text>
            )}
            <Tooltip title="Refresh ingested files">
                <Button
                    type="text"
                    size="small"
                    icon={<ReloadOutlined />}
                    onClick={fetchFiles}
                    loading={loading}
                />
            </Tooltip>
        </Space>
    );

    return (
        <Card
            size={compact ? "small" : "default"}
            title="Ingested Files (Deduplication Ledger)"
            extra={headerExtra}
            style={{ marginTop: 16 }}
        >
            <Table<IngestedFile>
                size="small"
                rowKey="file_unique_id"
                columns={columns}
                dataSource={files}
                loading={loading}
                pagination={files.length > 5 ? { pageSize: 5 } : false}
                locale={{
                    emptyText: (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="No ingested file records for this item"
                        />
                    ),
                }}
            />
        </Card>
    );
};
