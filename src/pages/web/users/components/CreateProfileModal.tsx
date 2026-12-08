import { Modal, Form, Input, Switch, Select, Button, Space, message } from "antd";
import { useEffect, useState } from "react";
import axios from "axios";
import {
    CreateViewerRequest,
    UpdateViewerRequest,
    Viewer,
    ViewersController,
} from "../../../../controllers";
import { useAuth } from "../../../../components/authentication/authProvider";

const { Option } = Select;

interface ViewerFormData {
    name: string;
    color?: string;
    pin?: string;
    status?: string;
    use_pin?: boolean;
    max_maturity_rating?: string;
    preferred_audio_lang?: string;
    preferred_subtitle_lang?: string;
}

interface CreateProfileModalProps {
    visible: boolean;
    viewer?: Viewer | null;
    onCancel: () => void;
    onSuccess: (mode: "create" | "edit") => void;
}

const PROFILE_COLORS = [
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

const getRandomColor = (): string => {
    return PROFILE_COLORS[Math.floor(Math.random() * PROFILE_COLORS.length)];
};

const viewersController = new ViewersController();

export const CreateProfileModal: React.FC<CreateProfileModalProps> = ({
    visible,
    viewer,
    onCancel,
    onSuccess,
}) => {
    const isEdit = Boolean(viewer);
    const { hasPrivilege } = useAuth();
    const canUpdate = hasPrivilege("viewer:update");
    const showPreferences = isEdit || canUpdate;
    const [formLoading, setFormLoading] = useState(false);
    const [form] = Form.useForm<ViewerFormData>();
    const selectedColor = Form.useWatch("color", form);

    useEffect(() => {
        if (!visible) return;

        if (viewer) {
            form.setFieldsValue({
                name: viewer.name,
                color: viewer.color || "#1890ff",
                use_pin: viewer.use_pin,
                pin: "",
                status: viewer.status || "active",
                max_maturity_rating: viewer.max_maturity_rating || undefined,
                preferred_audio_lang: viewer.preferred_audio_lang || undefined,
                preferred_subtitle_lang: viewer.preferred_subtitle_lang || undefined,
            });
        } else {
            form.resetFields();
            form.setFieldsValue({
                use_pin: false,
                status: "active",
                color: getRandomColor(),
            });
        }
    }, [visible, viewer, form]);

    const handleModalCancel = () => {
        onCancel();
        form.resetFields();
    };

    const handleSubmit = async (values: ViewerFormData) => {
        try {
            setFormLoading(true);
            const trimmedName = values.name.trim();
            const usePin = Boolean(values.use_pin);
            const color = values.color || getRandomColor();

            if (isEdit && viewer) {
                const updatePayload: UpdateViewerRequest = {
                    name: trimmedName,
                    color,
                    use_pin: usePin,
                    status: values.status || "active",
                    max_maturity_rating: values.max_maturity_rating ?? "",
                    preferred_audio_lang: values.preferred_audio_lang?.trim() ?? "",
                    preferred_subtitle_lang: values.preferred_subtitle_lang?.trim() ?? "",
                };

                if (usePin && values.pin?.trim()) {
                    updatePayload.pin = values.pin.trim();
                }

                const response = await viewersController.updateViewer(
                    viewer.uuid || viewer.id,
                    updatePayload
                );

                if (response.status === 200) {
                    onSuccess("edit");
                    handleModalCancel();
                }
                return;
            }

            const createPayload: CreateViewerRequest = {
                name: trimmedName,
                color,
                use_pin: usePin,
                status: values.status || "active",
            };

            if (usePin && values.pin?.trim()) {
                createPayload.pin = values.pin.trim();
            }

            const response = await viewersController.createViewer(createPayload);

            if (response.status === 201 || response.status === 200) {
                const createdId = response.data?.id;
                const hasPreferences = Boolean(
                    values.max_maturity_rating ||
                    values.preferred_audio_lang?.trim() ||
                    values.preferred_subtitle_lang?.trim()
                );

                if (createdId && canUpdate && hasPreferences) {
                    try {
                        await viewersController.updateViewer(createdId, {
                            max_maturity_rating: values.max_maturity_rating || undefined,
                            preferred_audio_lang: values.preferred_audio_lang?.trim() || undefined,
                            preferred_subtitle_lang: values.preferred_subtitle_lang?.trim() || undefined,
                        });
                    } catch (prefError) {
                        console.error("Failed to save viewer preferences:", prefError);
                        message.warning("Profile created, but preferences could not be saved.");
                    }
                }

                onSuccess("create");
                handleModalCancel();
            } else {
                message.error("Failed to create profile");
            }
        } catch (error) {
            console.error("Error saving viewer:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(
                errorMsg || (isEdit ? "Failed to update profile" : "Failed to create profile")
            );
        } finally {
            setFormLoading(false);
        }
    };

    return (
        <Modal
            title={isEdit ? "Edit Profile" : "Create New Profile"}
            open={visible}
            onCancel={handleModalCancel}
            footer={null}
            width={500}
            style={{ top: 20 }}
        >
            <Form<ViewerFormData>
                form={form}
                layout="vertical"
                onFinish={handleSubmit}
                initialValues={{
                    use_pin: false,
                    status: "active",
                }}
            >
                <Form.Item
                    name="name"
                    label="Profile Name"
                    rules={[
                        { required: true, message: "Please enter a profile name!" },
                        { min: 2, message: "Name must be at least 2 characters!" },
                        { max: 50, message: "Name must be less than 50 characters!" },
                    ]}
                >
                    <Input placeholder="Enter profile name" />
                </Form.Item>

                <Form.Item name="color" label="Profile Color">
                    <Space wrap size="small">
                        {PROFILE_COLORS.map((color) => (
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

                <Form.Item
                    name="use_pin"
                    label="Use PIN Protection"
                    valuePropName="checked"
                >
                    <Switch />
                </Form.Item>

                <Form.Item
                    noStyle
                    shouldUpdate={(prevValues, currentValues) =>
                        prevValues.use_pin !== currentValues.use_pin
                    }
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

                <Form.Item name="status" label="Status">
                    <Select>
                        <Option value="active">Active</Option>
                        <Option value="inactive">Inactive</Option>
                    </Select>
                </Form.Item>

                {showPreferences && (
                    <>
                        <Form.Item name="max_maturity_rating" label="Max Maturity Rating">
                            <Select placeholder="No restriction" allowClear>
                                <Option value="G">G</Option>
                                <Option value="PG">PG</Option>
                                <Option value="PG-13">PG-13</Option>
                                <Option value="R">R</Option>
                                <Option value="NC-17">NC-17</Option>
                                <Option value="TV-Y">TV-Y</Option>
                                <Option value="TV-G">TV-G</Option>
                                <Option value="TV-PG">TV-PG</Option>
                                <Option value="TV-14">TV-14</Option>
                                <Option value="TV-MA">TV-MA</Option>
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

                <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
                    <Button onClick={handleModalCancel} style={{ marginRight: 8 }}>
                        Cancel
                    </Button>
                    <Button type="primary" htmlType="submit" loading={formLoading}>
                        {isEdit ? "Save Changes" : "Create Profile"}
                    </Button>
                </Form.Item>
            </Form>
        </Modal>
    );
};
