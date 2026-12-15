import React, { useCallback, useEffect, useState } from "react";
import {
    DeleteOutlined,
    EditOutlined,
    EyeOutlined,
    LockOutlined,
    PlayCircleOutlined,
    PlusSquareOutlined,
    ReloadOutlined,
    UserOutlined,
} from "@ant-design/icons";
import {
    Avatar,
    Button,
    Descriptions,
    Drawer,
    Modal,
    Space,
    Spin,
    Tag,
    Tooltip,
    Typography,
    message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import dayjs from "dayjs";
import { MainBlock, SearchTable } from "../../../components";
import { Viewer, ViewersController } from "../../../controllers";
import { useAuth } from "../../../components/authentication/authProvider";
import {
    clearActiveViewer,
    getActiveViewerId,
    setActiveViewer,
} from "../../../utils/viewer";
import { ViewerForm } from "./form";

const { Text } = Typography;

interface ViewerRow extends Viewer {
    key: string;
}

const viewersCtrl = new ViewersController();

export const ViewersList: React.FC = () => {
    const navigate = useNavigate();
    const { hasPrivilege } = useAuth();
    const canCreate = hasPrivilege("viewer:write");
    const canUpdate = hasPrivilege("viewer:update");
    const canDelete = hasPrivilege("viewer:delete");
    const canWatchCatalog = hasPrivilege("catalog:read");

    const [dataSource, setDataSource] = useState<ViewerRow[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [activeViewerId, setActiveViewerIdState] = useState<string | null>(() => getActiveViewerId());

    const [modalOpen, setModalOpen] = useState<boolean>(false);
    const [editingViewer, setEditingViewer] = useState<Viewer | null>(null);

    const [detailOpen, setDetailOpen] = useState<boolean>(false);
    const [detailLoading, setDetailLoading] = useState<boolean>(false);
    const [selectedViewer, setSelectedViewer] = useState<Viewer | null>(null);

    const { id } = useParams();

    const fetchViewers = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const response = await viewersCtrl.listViewersByUser(id);
            const viewers = Array.isArray(response.data) ? response.data : [];
            setDataSource(
                viewers.map((item) => ({
                    ...item,
                    key: item.uuid || item.id,
                }))
            );
            setActiveViewerIdState(getActiveViewerId());
        } catch (error) {
            console.error("Failed to fetch viewers:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to fetch viewer profiles");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchViewers();
    }, [fetchViewers]);

    const handleCreate = useCallback(() => {
        setEditingViewer(null);
        setModalOpen(true);
    }, []);

    const handleViewDetails = useCallback(async (record: Viewer) => {
        const viewerId = record.uuid || record.id;
        setSelectedViewer(record);
        setDetailOpen(true);
        setDetailLoading(true);
        try {
            const response = await viewersCtrl.getViewer(viewerId);
            if (response.data) {
                setSelectedViewer(response.data);
            }
        } catch (error) {
            console.error("Failed to fetch viewer details:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to load latest profile details");
        } finally {
            setDetailLoading(false);
        }
    }, []);

    const handleEdit = useCallback(async (record: Viewer) => {
        const viewerId = record.uuid || record.id;
        setEditingViewer(record);
        setModalOpen(true);
        try {
            const response = await viewersCtrl.getViewer(viewerId);
            if (response.data) {
                setEditingViewer(response.data);
            }
        } catch (error) {
            console.error("Failed to refresh viewer before edit:", error);
        }
    }, []);

    const handleDelete = useCallback(
        (record: Viewer) => {
            const viewerId = record.uuid || record.id;
            Modal.confirm({
                title: "Delete Viewer Profile",
                content: (
                    <span>
                        Are you sure you want to delete profile <b>{record.name}</b>?
                    </span>
                ),
                okText: "Delete",
                okButtonProps: { danger: true },
                onOk: async () => {
                    try {
                        const response = await viewersCtrl.deleteViewer(viewerId);
                        if (response.status === 200) {
                            if (getActiveViewerId() === viewerId) {
                                clearActiveViewer();
                                setActiveViewerIdState(null);
                            }
                            if (selectedViewer && (selectedViewer.uuid || selectedViewer.id) === viewerId) {
                                setDetailOpen(false);
                                setSelectedViewer(null);
                            }
                            message.success(`Viewer profile "${record.name}" deleted successfully`);
                            await fetchViewers();
                        } else {
                            message.error(`Failed to delete viewer profile "${record.name}"`);
                        }
                    } catch (error) {
                        const errorMsg = axios.isAxiosError(error)
                            ? error.response?.data?.message
                            : undefined;
                        message.error(errorMsg || `Failed to delete viewer profile "${record.name}"`);
                    }
                },
            });
        },
        [fetchViewers, selectedViewer]
    );

    const handleSwitchProfile = useCallback(
        (viewer: Viewer) => {
            setActiveViewer(viewer);
            setActiveViewerIdState(viewer.uuid || viewer.id);
            navigate("/web/catalog");
        },
        [navigate]
    );

    const handleModalOpenChange = useCallback((nextOpen: boolean) => {
        setModalOpen(nextOpen);
        if (!nextOpen) {
            setEditingViewer(null);
        }
    }, []);

    const columns: ColumnsType<ViewerRow> = [
        {
            title: "Profile",
            dataIndex: "name",
            key: "name",
            render: (name: string, record: ViewerRow) => {
                const viewerId = record.uuid || record.id;
                const isCurrent = activeViewerId === viewerId;
                return (
                    <Space>
                        <Avatar
                            size="small"
                            icon={<UserOutlined />}
                            style={{ backgroundColor: record.color || "#1890ff" }}
                        />
                        <Text strong>{name}</Text>
                        {isCurrent && (
                            <Tag color="cyan" style={{ marginInlineEnd: 0 }}>
                                Current
                            </Tag>
                        )}
                    </Space>
                );
            },
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            render: (status?: string) => {
                const normalized = status || "active";
                const isInactive = normalized.toLowerCase() === "inactive";
                return (
                    <Tag color={isInactive ? "default" : "success"}>
                        {normalized}
                    </Tag>
                );
            },
        },
        {
            title: "PIN",
            dataIndex: "use_pin",
            key: "use_pin",
            render: (usePin: boolean) =>
                usePin ? (
                    <Tag icon={<LockOutlined />} color="gold">
                        Protected
                    </Tag>
                ) : (
                    <Tag>None</Tag>
                ),
        },
        {
            title: "Maturity",
            dataIndex: "max_maturity_rating",
            key: "max_maturity_rating",
            render: (rating?: string) =>
                rating ? (
                    <Tag color="geekblue">{rating}</Tag>
                ) : (
                    <Text type="secondary">Unrestricted</Text>
                ),
        },
        {
            title: "Languages",
            key: "languages",
            render: (_: unknown, record: ViewerRow) => {
                const audio = record.preferred_audio_lang;
                const subs = record.preferred_subtitle_lang;
                if (!audio && !subs) {
                    return <Text type="secondary">-</Text>;
                }
                return (
                    <Space size={4} wrap>
                        {audio && <Tag style={{ marginInlineEnd: 0 }}>Audio: {audio}</Tag>}
                        {subs && <Tag style={{ marginInlineEnd: 0 }}>Sub: {subs}</Tag>}
                    </Space>
                );
            },
        },
        {
            title: "Created",
            dataIndex: "created_at",
            key: "created_at",
            render: (createdAt?: string) =>
                createdAt ? dayjs(createdAt).format("YYYY-MM-DD") : "-",
        },
        {
            title: "Action",
            key: "action",
            render: (_: unknown, record: ViewerRow) => (
                <Space>
                    <Tooltip title="View details">
                        <Button
                            type="default"
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={() => handleViewDetails(record)}
                        />
                    </Tooltip>
                    {canWatchCatalog && (
                        <Tooltip title="Watch as this profile">
                            <Button
                                type="default"
                                size="small"
                                icon={<PlayCircleOutlined />}
                                onClick={() => handleSwitchProfile(record)}
                            />
                        </Tooltip>
                    )}
                    {canUpdate && (
                        <Tooltip title="Edit">
                            <Button
                                type="default"
                                size="small"
                                icon={<EditOutlined />}
                                onClick={() => handleEdit(record)}
                            />
                        </Tooltip>
                    )}
                    {canDelete && (
                        <Tooltip title="Delete">
                            <Button
                                type="default"
                                size="small"
                                icon={<DeleteOutlined />}
                                onClick={() => handleDelete(record)}
                                danger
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
                title="Viewers"
                loading={loading}
                button={
                    <Space>
                        {canCreate && (
                            <Button
                                type="primary"
                                size="middle"
                                onClick={handleCreate}
                                icon={<PlusSquareOutlined />}
                            >
                                Add
                            </Button>
                        )}
                        <Button
                            type="default"
                            size="middle"
                            icon={<ReloadOutlined />}
                            onClick={fetchViewers}
                            loading={loading}
                        />
                    </Space>
                }
            >
                <SearchTable columns={columns} dataSource={dataSource} />
            </MainBlock>

            {(canCreate || canUpdate) && (
                <ViewerForm
                    title={editingViewer ? "Edit Viewer Profile" : "Add Viewer Profile"}
                    open={modalOpen}
                    setOpen={handleModalOpenChange}
                    viewer={editingViewer}
                    okText={editingViewer ? "Save Changes" : "Create Profile"}
                    cancelText="Cancel"
                    onSaved={fetchViewers}
                />
            )}

            <Drawer
                title={
                    selectedViewer ? (
                        <Space>
                            <Avatar
                                size="small"
                                icon={<UserOutlined />}
                                style={{ backgroundColor: selectedViewer.color || "#1890ff" }}
                            />
                            <span>{selectedViewer.name}</span>
                        </Space>
                    ) : (
                        "Viewer Profile Details"
                    )
                }
                open={detailOpen}
                onClose={() => {
                    setDetailOpen(false);
                    setSelectedViewer(null);
                }}
                width={440}
                extra={
                    selectedViewer && (
                        <Space size="small">
                            {canWatchCatalog && (
                                <Button
                                    type="primary"
                                    size="small"
                                    icon={<PlayCircleOutlined />}
                                    onClick={() => handleSwitchProfile(selectedViewer)}
                                >
                                    Watch
                                </Button>
                            )}
                            {canUpdate && (
                                <Button
                                    size="small"
                                    icon={<EditOutlined />}
                                    onClick={() => {
                                        setDetailOpen(false);
                                        handleEdit(selectedViewer);
                                    }}
                                >
                                    Edit
                                </Button>
                            )}
                            {canDelete && (
                                <Button
                                    size="small"
                                    danger
                                    icon={<DeleteOutlined />}
                                    onClick={() => handleDelete(selectedViewer)}
                                />
                            )}
                        </Space>
                    )
                }
            >
                <Spin spinning={detailLoading}>
                    {selectedViewer && (
                        <Descriptions column={1} bordered size="small">
                            <Descriptions.Item label="UUID">
                                <Text code copyable>
                                    {selectedViewer.uuid || selectedViewer.id}
                                </Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Name">
                                {selectedViewer.name}
                            </Descriptions.Item>
                            <Descriptions.Item label="Color">
                                <Space size="small">
                                    <span
                                        style={{
                                            display: "inline-block",
                                            width: 16,
                                            height: 16,
                                            borderRadius: "50%",
                                            backgroundColor: selectedViewer.color || "#1890ff",
                                            border: "1px solid rgba(0,0,0,0.15)",
                                        }}
                                    />
                                    <Text code>{selectedViewer.color || "#1890ff"}</Text>
                                </Space>
                            </Descriptions.Item>
                            <Descriptions.Item label="Status">
                                <Tag
                                    color={
                                        (selectedViewer.status || "active").toLowerCase() === "inactive"
                                            ? "default"
                                            : "success"
                                    }
                                >
                                    {selectedViewer.status || "active"}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="PIN Protection">
                                {selectedViewer.use_pin ? (
                                    <Tag icon={<LockOutlined />} color="gold">
                                        Protected
                                    </Tag>
                                ) : (
                                    <Tag>None</Tag>
                                )}
                            </Descriptions.Item>
                            <Descriptions.Item label="Max Maturity Rating">
                                {selectedViewer.max_maturity_rating ? (
                                    <Tag color="geekblue">{selectedViewer.max_maturity_rating}</Tag>
                                ) : (
                                    <Text type="secondary">No restriction</Text>
                                )}
                            </Descriptions.Item>
                            <Descriptions.Item label="Preferred Audio">
                                {selectedViewer.preferred_audio_lang || (
                                    <Text type="secondary">Default</Text>
                                )}
                            </Descriptions.Item>
                            <Descriptions.Item label="Preferred Subtitles">
                                {selectedViewer.preferred_subtitle_lang || (
                                    <Text type="secondary">Default</Text>
                                )}
                            </Descriptions.Item>
                            <Descriptions.Item label="Created">
                                {selectedViewer.created_at
                                    ? dayjs(selectedViewer.created_at).format("YYYY-MM-DD HH:mm")
                                    : "-"}
                            </Descriptions.Item>
                            <Descriptions.Item label="Updated">
                                {selectedViewer.updated_at
                                    ? dayjs(selectedViewer.updated_at).format("YYYY-MM-DD HH:mm")
                                    : "-"}
                            </Descriptions.Item>
                        </Descriptions>
                    )}
                </Spin>
            </Drawer>
        </>
    );
};
