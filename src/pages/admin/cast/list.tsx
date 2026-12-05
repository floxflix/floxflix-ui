import React, { useCallback, useEffect, useState } from "react";
import { DeleteOutlined, EditOutlined, PlusSquareOutlined, ReloadOutlined } from "@ant-design/icons";
import { MainBlock, SearchTable } from "../../../components";
import { Button, message, Modal, Space, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";
import dayjs from "dayjs";
import { CastController, CastMember } from "../../../controllers";
import { CastForm } from "./create";
import { useAuth } from "../../../components/authentication/authProvider";

interface CastRow extends CastMember {
    key: string;
}

const castCtrl = new CastController();

export const CastList: React.FC = () => {
    const { hasPrivilege } = useAuth();
    const canCreate = hasPrivilege("cast:write");
    const canUpdate = hasPrivilege("cast:update");
    const canDelete = hasPrivilege("cast:delete");
    const [dataSource, setDataSource] = useState<CastRow[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [open, setOpen] = useState<boolean>(false);
    const [editingMember, setEditingMember] = useState<CastMember | null>(null);

    const fetchCast = useCallback(async () => {
        setLoading(true);
        try {
            const response = await castCtrl.listCast();
            const cast = Array.isArray(response.data) ? response.data : [];
            setDataSource(cast.map((item) => ({
                ...item,
                key: item.id || item.uuid,
            })));
        } catch (error) {
            console.error("Failed to fetch cast:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to fetch cast");
        } finally {
            setLoading(false);
        }
    }, []);

    const handleCreate = useCallback(() => {
        setEditingMember(null);
        setOpen(true);
    }, []);

    const handleEdit = useCallback((record: CastRow) => {
        setEditingMember(record);
        setOpen(true);
    }, []);

    const handleDelete = useCallback((record: CastRow) => {
        Modal.confirm({
            title: "Delete Cast Member",
            content: <span>Are you sure you want to delete <b>{record.name}</b>?</span>,
            okText: "Delete",
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const response = await castCtrl.deleteCastById(record.id || record.uuid);
                    if (response.status === 200) {
                        message.success(`Cast member "${record.name}" deleted successfully`);
                        await fetchCast();
                    } else {
                        message.error(`Error deleting cast member "${record.name}"`);
                    }
                } catch (error) {
                    const errorMsg = axios.isAxiosError(error)
                        ? error.response?.data?.message
                        : undefined;
                    message.error(errorMsg || `Error deleting cast member "${record.name}"`);
                }
            },
        });
    }, [fetchCast]);

    useEffect(() => {
        fetchCast();
    }, [fetchCast]);

    const handleModalOpenChange = useCallback((nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) {
            setEditingMember(null);
        }
    }, []);

    const columns: ColumnsType<CastRow> = [
        {
            title: "ID",
            dataIndex: "id",
            key: "id",
        },
        {
            title: "Name",
            dataIndex: "name",
            key: "name",
        },
        {
            title: "Birth Date",
            dataIndex: "birth_date",
            key: "birth_date",
            render: (birthDate?: string) => birthDate || "-",
        },
        {
            title: "Nationality",
            dataIndex: "nationality",
            key: "nationality",
            render: (nationality?: string) => nationality || "-",
        },
        {
            title: "Gender",
            dataIndex: "gender",
            key: "gender",
            render: (gender?: string) => {
                if (!gender) return "-";
                const color =
                    gender === "male" ? "blue" : gender === "female" ? "magenta" : "default";
                return <Tag color={color}>{gender}</Tag>;
            },
        },
        {
            title: "Created",
            dataIndex: "created_at",
            key: "created_at",
            render: (createdAt?: string) =>
                createdAt ? dayjs(createdAt).format("YYYY-MM-DD") : "-",
        },
        ...(canUpdate || canDelete
            ? [
                {
                    title: "Action",
                    key: "action",
                    render: (_: unknown, record: CastRow) => (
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
                title="Cast"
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
                            onClick={fetchCast}
                            loading={loading}
                        />
                    </Space>
                }
            >
                <SearchTable columns={columns} dataSource={dataSource} />
            </MainBlock>
            {(canCreate || canUpdate) && (
                <CastForm
                    title={editingMember ? "Edit Cast Member" : "Add Cast Member"}
                    open={open}
                    setOpen={handleModalOpenChange}
                    member={editingMember}
                    okText={editingMember ? "Save Changes" : "Save"}
                    cancelText="Cancel"
                    onSaved={fetchCast}
                />
            )}
        </>
    );
};
