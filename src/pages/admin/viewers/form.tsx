import React, { useEffect, useState } from "react";
import {
    Avatar,
    Divider,
    Form,
    Input,
    Modal,
    Select,
    Space,
    Switch,
    Typography,
    message,
    notification,
} from "antd";
import { UserOutlined } from "@ant-design/icons";
import axios from "axios";
import {
    CreateViewerRequest,
    UpdateViewerRequest,
    Viewer,
    ViewersController,
} from "../../../controllers";
import { useAuth } from "../../../components/authentication/authProvider";

const { Option } = Select;
const { Text } = Typography;

const VIEWER_PROFILE_COLORS = [
    "#1890ff",
    "#52c41a",
    "#fa8c16",
    "#eb2f96",
    "#722ed1",
    "#13c2c2",
    "#f5222d",
    "#faad14",
    "#2f54eb",
    "#fa541c",
];

const MATURITY_RATING_OPTIONS = [
    "G",
    "PG",
    "PG-13",
    "R",
    "NC-17",
    "TV-Y",
    "TV-G",
    "TV-PG",
    "TV-14",
    "TV-MA",
];

interface ViewerFormValues {
    name: string;
    color?: string;
    use_pin?: boolean;
    pin?: string;
    status?: string;
    max_maturity_rating?: string;
    preferred_audio_lang?: string;
    preferred_subtitle_lang?: string;
}

export interface ViewerFormProps {
    title: string;
    open: boolean;
    okText: string;
    cancelText: string;
    viewer?: Viewer | null;
    setOpen: (open: boolean) => void;
    onSaved?: () => void;
}

const viewersCtrl = new ViewersController();

export const ViewerForm: React.FC<ViewerFormProps> = ({
    title,
    open,
    okText,
    cancelText,
    viewer,
    setOpen,
    onSaved,
}) => {
    const isEdit = Boolean(viewer);
    const { hasPrivilege } = useAuth();
    const canUpdate = hasPrivilege("viewer:update");
    const showPreferences = isEdit || canUpdate;

    const [form] = Form.useForm<ViewerFormValues>();
    const [submitting, setSubmitting] = useState(false);
    const selectedColor = Form.useWatch("color", form) || "#1890ff";
    const watchedName = Form.useWatch("name", form);

    useEffect(() => {
        if (!open) return;

        if (viewer) {
            form.setFieldsValue({
                name: viewer.name,
                color: viewer.color || "#1890ff",
                use_pin: viewer.use_pin,
                pin: "",
                status: viewer.status || "active",
                max_maturity_rating: viewer.max_maturity_rating || undefined,
                preferred_audio_lang: viewer.preferred_audio_lang || "",
                preferred_subtitle_lang: viewer.preferred_subtitle_lang || "",
            });
        } else {
            form.resetFields();
            form.setFieldsValue({
                color: "#1890ff",
                use_pin: false,
                status: "active",
            });
        }
    }, [open, viewer, form]);

    const handleClose = () => {
        form.resetFields();
        setOpen(false);
    };

    const handleSubmit = async (values: ViewerFormValues) => {
        setSubmitting(true);
        try {
            const trimmedName = values.name.trim();
            const color = values.color || "#1890ff";
            const usePin = Boolean(values.use_pin);
            const status = values.status || "active";

            if (isEdit && viewer) {
                const payload: UpdateViewerRequest = {
                    name: trimmedName,
                    color,
                    use_pin: usePin,
                    status,
                    max_maturity_rating: values.max_maturity_rating ?? "",
                    preferred_audio_lang: values.preferred_audio_lang?.trim() ?? "",
                    preferred_subtitle_lang: values.preferred_subtitle_lang?.trim() ?? "",
                };

                if (usePin && values.pin?.trim()) {
                    payload.pin = values.pin.trim();
                }

                const response = await viewersCtrl.updateViewer(
                    viewer.uuid || viewer.id,
                    payload
                );

                if (response.status === 200) {
                    notification.success({
                        message: "Viewer profile updated",
                        description: `Profile "${trimmedName}" has been updated.`,
                    });
                    handleClose();
                    onSaved?.();
                }
                return;
            }

            const createPayload: CreateViewerRequest = {
                name: trimmedName,
                color,
                use_pin: usePin,
                status,
            };

            if (usePin && values.pin?.trim()) {
                createPayload.pin = values.pin.trim();
            }

            const response = await viewersCtrl.createViewer(createPayload);

            if (response.status === 201 || response.status === 200) {
                const createdId = response.data?.id;
                const hasPreferences = Boolean(
                    values.max_maturity_rating ||
                    values.preferred_audio_lang?.trim() ||
                    values.preferred_subtitle_lang?.trim()
                );

                if (createdId && canUpdate && hasPreferences) {
                    try {
                        await viewersCtrl.updateViewer(createdId, {
                            max_maturity_rating: values.max_maturity_rating || undefined,
                            preferred_audio_lang: values.preferred_audio_lang?.trim() || undefined,
                            preferred_subtitle_lang: values.preferred_subtitle_lang?.trim() || undefined,
                        });
                    } catch (prefError) {
                        console.error("Failed to save viewer preferences:", prefError);
                        message.warning("Profile created, but preferences could not be saved.");
                    }
                }

                notification.success({
                    message: "Viewer profile created",
                    description: `Profile "${trimmedName}" has been created.`,
                });
                handleClose();
                onSaved?.();
            }
        } catch (error) {
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            notification.error({
                message: isEdit ? "Failed to update viewer profile" : "Failed to create viewer profile",
                description: errorMsg || "Please review the fields and try again.",
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            title={title}
            open={open}
            onCancel={handleClose}
            width={560}
            okText={okText}
            cancelText={cancelText}
            okButtonProps={{ htmlType: "submit", loading: submitting }}
            modalRender={(dom) => (
                <Form<ViewerFormValues>
                    form={form}
                    layout="vertical"
                    name="adminViewerForm"
                    onFinish={handleSubmit}
                    initialValues={{
                        color: "#1890ff",
                        use_pin: false,
                        status: "active",
                    }}
                >
                    {dom}
                </Form>
            )}
        >
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                <Avatar
                    size={56}
                    icon={<UserOutlined />}
                    style={{ backgroundColor: selectedColor, flexShrink: 0 }}
                />
                <div>
                    <Text strong style={{ display: "block", fontSize: 15 }}>
                        {watchedName?.trim() || "New Viewer Profile"}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        Viewer profiles belong to your account and store watch progress and preferences.
                    </Text>
                </div>
            </div>

            <Form.Item
                name="name"
                label="Profile Name"
                rules={[
                    { required: true, whitespace: true, message: "Please enter a profile name!" },
                    { min: 2, message: "Name must be at least 2 characters!" },
                    { max: 50, message: "Name must be less than 50 characters!" },
                ]}
            >
                <Input placeholder="Enter profile name" />
            </Form.Item>

            <Form.Item name="color" label="Profile Color">
                <Space wrap size="small">
                    {VIEWER_PROFILE_COLORS.map((color) => (
                        <button
                            key={color}
                            type="button"
                            aria-label={`Select color ${color}`}
                            onClick={() => form.setFieldValue("color", color)}
                            style={{
                                width: 28,
                                height: 28,
                                borderRadius: "50%",
                                backgroundColor: color,
                                border:
                                    selectedColor === color
                                        ? "3px solid #ffffff"
                                        : "2px solid transparent",
                                boxShadow:
                                    selectedColor === color
                                        ? `0 0 0 2px ${color}`
                                        : "none",
                                cursor: "pointer",
                                padding: 0,
                            }}
                        />
                    ))}
                </Space>
            </Form.Item>

            <Space size="large" align="start" wrap style={{ width: "100%" }}>
                <Form.Item name="status" label="Status" style={{ minWidth: 180 }}>
                    <Select>
                        <Option value="active">Active</Option>
                        <Option value="inactive">Inactive</Option>
                    </Select>
                </Form.Item>

                <Form.Item
                    name="use_pin"
                    label="PIN Protection"
                    valuePropName="checked"
                >
                    <Switch checkedChildren="On" unCheckedChildren="Off" />
                </Form.Item>
            </Space>

            <Form.Item
                noStyle
                shouldUpdate={(prev, cur) => prev.use_pin !== cur.use_pin}
            >
                {({ getFieldValue }) =>
                    getFieldValue("use_pin") ? (
                        <Form.Item
                            name="pin"
                            label={isEdit ? "New PIN Code" : "PIN Code"}
                            rules={
                                isEdit && viewer?.use_pin
                                    ? [
                                        {
                                            pattern: /^\d{4,6}$/,
                                            message: "PIN must be 4-6 digits!",
                                        },
                                    ]
                                    : [
                                        { required: true, message: "Please enter a PIN code!" },
                                        {
                                            pattern: /^\d{4,6}$/,
                                            message: "PIN must be 4-6 digits!",
                                        },
                                    ]
                            }
                        >
                            <Input.Password
                                placeholder={
                                    isEdit && viewer?.use_pin
                                        ? "Leave blank to keep current PIN"
                                        : "Enter 4-6 digit PIN"
                                }
                            />
                        </Form.Item>
                    ) : null
                }
            </Form.Item>

            {showPreferences && (
                <>
                    <Divider orientation="left" plain style={{ margin: "12px 0" }}>
                        Playback & Maturity Preferences
                    </Divider>

                    <Form.Item name="max_maturity_rating" label="Max Maturity Rating">
                        <Select placeholder="No restriction" allowClear>
                            {MATURITY_RATING_OPTIONS.map((rating) => (
                                <Option key={rating} value={rating}>
                                    {rating}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item name="preferred_audio_lang" label="Preferred Audio Language">
                        <Input placeholder="e.g. en, es, ja (optional)" maxLength={16} />
                    </Form.Item>

                    <Form.Item name="preferred_subtitle_lang" label="Preferred Subtitle Language">
                        <Input placeholder="e.g. en, es, off (optional)" maxLength={16} />
                    </Form.Item>
                </>
            )}
        </Modal>
    );
};
