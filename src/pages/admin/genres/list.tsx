import React, { useCallback, useEffect, useState } from "react";
import { DeleteOutlined, EditOutlined, PlusSquareOutlined, ReloadOutlined } from "@ant-design/icons";
import { MainBlock, SearchTable } from "../../../components";
import { Button, Checkbox, message, Modal, Space, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";
import dayjs from "dayjs";
import { Genre, GenresController } from "../../../controllers";
import { GenreForm } from "./create";
import { useAuth } from "../../../components/authentication/authProvider";

interface GenreRow extends Genre {
    key: string;
}

const genreCtrl = new GenresController();

export const GenresList: React.FC = () => {
    const { hasPrivilege } = useAuth();
    const canCreate = hasPrivilege("genres:write");
    const canUpdate = hasPrivilege("genres:update");
    const canDelete = hasPrivilege("genres:delete");
    const [dataSource, setDataSource] = useState<GenreRow[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [open, setOpen] = useState<boolean>(false);
    const [editingGenre, setEditingGenre] = useState<Genre | null>(null);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const fetchGenres = useCallback(async () => {
        setLoading(true);
        try {
            const response = await genreCtrl.listGenres();
            const genres = Array.isArray(response.data) ? response.data : [];
            setDataSource(genres.map((item) => ({
                ...item,
                key: item.id || item.uuid,
            })));
        } catch (error) {
            console.error("Failed to fetch genres:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to fetch genres");
        } finally {
            setLoading(false);
        }
    }, []);

    const handleToggleMain = useCallback(async (record: GenreRow, isMain: boolean) => {
        const recordId = record.id || record.uuid;
        setTogglingId(recordId);
        setDataSource((prev) =>
            prev.map((item) =>
                (item.id || item.uuid) === recordId ? { ...item, is_main: isMain } : item
            )
        );
        try {
            await genreCtrl.updateGenreById(recordId, {
                genre: record.genre,
                is_main: isMain,
            });
            message.success(
                isMain
                    ? `"${record.genre}" added to Web UI carousel`
                    : `"${record.genre}" removed from Web UI carousel`
            );
        } catch (error) {
            setDataSource((prev) =>
                prev.map((item) =>
                    (item.id || item.uuid) === recordId ? { ...item, is_main: !isMain } : item
                )
            );
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || `Failed to update "${record.genre}"`);
        } finally {
            setTogglingId(null);
        }
    }, []);

    const handleCreate = useCallback(() => {
        setEditingGenre(null);
        setOpen(true);
    }, []);

    const handleEdit = useCallback((record: GenreRow) => {
        setEditingGenre(record);
        setOpen(true);
    }, []);

    const handleDelete = useCallback((record: GenreRow) => {
        Modal.confirm({
            title: "Delete Genre",
            content: <span>Are you sure you want to delete genre <b>{record.genre}</b>?</span>,
            okText: "Delete",
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const response = await genreCtrl.deleteGenreById(record.id || record.uuid);
                    if (response.status === 200) {
                        message.success(`Genre "${record.genre}" deleted successfully`);
                        await fetchGenres();
                    } else {
                        message.error(`Error deleting genre "${record.genre}"`);
                    }
                } catch (error) {
                    const errorMsg = axios.isAxiosError(error)
                        ? error.response?.data?.message
                        : undefined;
                    message.error(errorMsg || `Error deleting genre "${record.genre}"`);
                }
            },
        });
    }, [fetchGenres]);

    useEffect(() => {
        fetchGenres();
    }, [fetchGenres]);

    const handleModalOpenChange = useCallback((nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) {
            setEditingGenre(null);
        }
    }, []);

    const columns: ColumnsType<GenreRow> = [
        {
            title: "ID",
            dataIndex: "id",
            key: "id",
        },
        {
            title: "Genre",
            dataIndex: "genre",
            key: "genre",
        },
        {
            title: "Main",
            dataIndex: "is_main",
            key: "is_main",
            width: 90,
            align: "center",
            render: (_: unknown, record: GenreRow) => {
                const recordId = record.id || record.uuid;
                return (
                    <Tooltip title={canUpdate ? "Show in Web UI carousel" : undefined}>
                        <Checkbox
                            checked={Boolean(record.is_main)}
                            disabled={!canUpdate || togglingId === recordId}
                            onChange={(e) => handleToggleMain(record, e.target.checked)}
                        />
                    </Tooltip>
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
            title: "Updated",
            dataIndex: "updated_at",
            key: "updated_at",
            render: (updatedAt?: string) =>
                updatedAt ? dayjs(updatedAt).format("YYYY-MM-DD") : "-",
        },
        ...(canUpdate || canDelete
            ? [
                {
                    title: "Action",
                    key: "action",
                    render: (_: unknown, record: GenreRow) => (
                        <Space>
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
            ]
            : []),
    ];

    return (
        <>
            <MainBlock
                title="Genres"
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
                            onClick={fetchGenres}
                            loading={loading}
                        />
                    </Space>
                }
            >
                <SearchTable columns={columns} dataSource={dataSource} />
            </MainBlock>
            {(canCreate || canUpdate) && (
                <GenreForm
                    title={editingGenre ? "Edit Genre" : "Add Genre"}
                    open={open}
                    setOpen={handleModalOpenChange}
                    genre={editingGenre}
                    okText={editingGenre ? "Save Changes" : "Save"}
                    cancelText="Cancel"
                    onSaved={fetchGenres}
                />
            )}
        </>
    );
};
