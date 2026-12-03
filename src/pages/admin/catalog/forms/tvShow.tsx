import React, { useState } from "react";
import { Button, Card, Form, FormInstance, Input, InputNumber, message, Progress, Select, Space, TimePicker, Upload, UploadFile, UploadProps } from "antd";
import { MinusCircleOutlined, PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { Dayjs } from "dayjs";
import { SelectOption } from "./movies";

export interface EpisodeDetailFormItem {
    title: string;
    season: number;
    episode: number;
    skip_intro_display_message?: string;
    intro_start_time?: Dayjs | null;
    intro_end_time?: Dayjs | null;
    next_episode_time?: Dayjs | null;
    file_path: UploadFile | File;
}

export interface TvShowFormValues {
    title: string;
    type: "tvshow";
    release_year: number;
    genre: string[];
    rating: number;
    cast?: string[];
    description?: string;
    default_next_episode_offset_seconds?: number | null;
    bg_image?: UploadFile | File;
    show_details: EpisodeDetailFormItem[];
}

interface TvShowFormProps {
    form: FormInstance<TvShowFormValues>;
    onCreate: (values: TvShowFormValues) => void;
    saving: boolean;
    disabled: boolean;
    isExistingShow?: boolean;
    existingShowUuid?: string;
    existingPosterUrl?: string;
    uploadProgress?: number;
    uploadStatusText?: string;
    genres: SelectOption[];
    cast: SelectOption[];
}

const MAX_POSTER_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/jpg"];

const getBase64 = (img: Blob, callback: (url: string) => void) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => callback(reader.result as string));
    reader.readAsDataURL(img);
};

const currentYear = new Date().getFullYear() + 1;
const yearOptions = Array.from({ length: currentYear - 1900 }, (_v, k) => ({
    label: k + 1900,
    value: k + 1900,
})).reverse();

const normFile = (e: { file?: UploadFile; fileList?: UploadFile[] } | UploadFile[]) => {
    if (Array.isArray(e)) {
        return e[0];
    }
    if (e?.fileList && e.fileList.length === 0) {
        return undefined;
    }
    return e?.file;
};

export const TvShowForm: React.FC<TvShowFormProps> = ({
    form,
    onCreate,
    saving,
    disabled,
    isExistingShow = false,
    existingShowUuid,
    existingPosterUrl,
    uploadProgress = 0,
    uploadStatusText,
    genres,
    cast,
}) => {
    const [imageUrl, setImageUrl] = useState<string>();
    const showDetailsWatch = Form.useWatch("show_details", form);

    const uploadButton = (
        <button style={{ border: 0, background: "none" }} type="button">
            <PlusOutlined />
            <div style={{ marginTop: 8 }}>Upload</div>
        </button>
    );

    const handleBeforePosterUpload: UploadProps["beforeUpload"] = (file) => {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
            message.error("Unsupported file format. Please upload JPEG or PNG.");
            return Upload.LIST_IGNORE;
        }
        if (file.size > MAX_POSTER_BYTES) {
            message.error("Poster file size exceeds the 2MB limit.");
            return Upload.LIST_IGNORE;
        }
        getBase64(file, (url) => setImageUrl(url));
        return false;
    };

    const cancelTo = existingShowUuid
        ? `/dashboard/catalog/tvshows/view/${existingShowUuid}`
        : "/dashboard/catalog/tvshows";

    return (
        <Form<TvShowFormValues>
            form={form}
            layout="vertical"
            name="tvShowForm"
            onFinish={onCreate}
            initialValues={{
                type: "tvshow",
                rating: 5,
                release_year: new Date().getFullYear(),
                show_details: [
                    {
                        season: 1,
                        episode: 1,
                        skip_intro_display_message: "Skip Intro",
                    },
                ],
            }}
            disabled={disabled || saving}
        >
            <Form.Item
                name="title"
                label="Title"
                rules={[{ required: true, whitespace: true, message: "Please input the title!" }]}
            >
                <Input placeholder="Enter TV show title" disabled={isExistingShow} />
            </Form.Item>
            <Form.Item
                name="description"
                label="Description"
                rules={[{ max: 500, message: "Description cannot exceed 500 characters" }]}
            >
                <Input.TextArea
                    rows={4}
                    placeholder="Enter the TV show description"
                    showCount
                    maxLength={500}
                    disabled={isExistingShow}
                />
            </Form.Item>
            <Form.Item name="type" label="Type" hidden>
                <Input />
            </Form.Item>
            <Form.Item
                name="release_year"
                label="Release Year"
                rules={[{ required: !isExistingShow, message: "Please select the release year!" }]}
            >
                <Select
                    placeholder="Select release year"
                    showSearch
                    optionFilterProp="label"
                    options={yearOptions}
                    allowClear
                    disabled={isExistingShow}
                />
            </Form.Item>
            <Form.Item
                name="genre"
                label="Genre"
                rules={[{ required: !isExistingShow, message: "Please select at least one genre!" }]}
            >
                <Select
                    mode="multiple"
                    placeholder="Select genre"
                    options={genres}
                    allowClear
                    disabled={isExistingShow}
                />
            </Form.Item>
            <Form.Item
                name="rating"
                label="Rating"
                rules={[
                    { required: !isExistingShow, message: "Please input the rating!" },
                    { type: "number", min: 0, max: 10, message: "Rating must be between 0 and 10" },
                ]}
            >
                <InputNumber
                    min={0}
                    max={10}
                    step={0.1}
                    style={{ width: "100%" }}
                    placeholder="Enter rating (0.0 - 10.0)"
                    disabled={isExistingShow}
                />
            </Form.Item>
            <Form.Item name="cast" label="Cast">
                <Select
                    mode="tags"
                    placeholder="Select cast"
                    options={cast}
                    allowClear
                    disabled={isExistingShow}
                />
            </Form.Item>
            {!isExistingShow && (
                <Form.Item
                    name="default_next_episode_offset_seconds"
                    label="Default Next Episode Offset (seconds)"
                    tooltip="Seconds before the end of an episode to show the Next Episode prompt when an episode does not specify next_episode_time"
                >
                    <InputNumber
                        min={0}
                        precision={0}
                        style={{ width: "100%" }}
                        placeholder="e.g. 15 (optional)"
                    />
                </Form.Item>
            )}
            {!isExistingShow ? (
                <Form.Item
                    name="bg_image"
                    label="Poster / Background Image (Optional, max 2MB)"
                    valuePropName="file"
                    getValueFromEvent={normFile}
                >
                    <Upload
                        listType="picture-card"
                        accept=".png,.jpg,.jpeg"
                        showUploadList={false}
                        maxCount={1}
                        beforeUpload={handleBeforePosterUpload}
                    >
                        {imageUrl ? (
                            <img
                                draggable={false}
                                src={imageUrl}
                                alt="background"
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                        ) : (
                            uploadButton
                        )}
                    </Upload>
                </Form.Item>
            ) : existingPosterUrl ? (
                <Form.Item label="Show Poster">
                    <img
                        src={existingPosterUrl}
                        alt="Show poster"
                        style={{ maxHeight: 140, borderRadius: 8 }}
                    />
                </Form.Item>
            ) : null}

            <Form.List name="show_details">
                {(fields, { add, remove }) => (
                    <Space direction="vertical" size="middle" style={{ display: "flex", width: "100%" }}>
                        {fields.map(({ key, name }) => {
                            const currentItem = showDetailsWatch?.[name];
                            const cardTitle = `S${currentItem?.season ?? ""}E${currentItem?.episode ?? ""}`;
                            return (
                                <Card
                                    key={key}
                                    title={cardTitle}
                                    extra={
                                        <MinusCircleOutlined
                                            onClick={() => fields.length > 1 && remove(name)}
                                            style={{
                                                color: fields.length === 1 ? "#ccc" : "#ff4d4f",
                                                cursor: fields.length === 1 ? "not-allowed" : "pointer",
                                            }}
                                        />
                                    }
                                >
                                    <Form.Item
                                        name={[name, "title"]}
                                        label="Episode Title"
                                        rules={[{ required: true, whitespace: true, message: "Please input the episode title!" }]}
                                    >
                                        <Input placeholder="Episode title" />
                                    </Form.Item>
                                    <Space direction="horizontal" style={{ width: "100%", gap: "16px" }}>
                                        <Form.Item
                                            name={[name, "season"]}
                                            label="Season"
                                            rules={[
                                                { required: true, message: "Season required!" },
                                                { type: "number", min: 1 },
                                            ]}
                                        >
                                            <InputNumber min={1} precision={0} style={{ width: "100%" }} />
                                        </Form.Item>
                                        <Form.Item
                                            name={[name, "episode"]}
                                            label="Episode"
                                            rules={[
                                                { required: true, message: "Episode required!" },
                                                { type: "number", min: 1 },
                                            ]}
                                        >
                                            <InputNumber min={1} precision={0} style={{ width: "100%" }} />
                                        </Form.Item>
                                    </Space>
                                    <Form.Item
                                        name={[name, "skip_intro_display_message"]}
                                        label="Skip Intro Display Message"
                                    >
                                        <Input placeholder="Skip Intro" autoComplete="off" />
                                    </Form.Item>
                                    <Space wrap size="middle">
                                        <Form.Item
                                            name={[name, "intro_start_time"]}
                                            label="Intro Start Time"
                                            tooltip="Time when the intro starts"
                                        >
                                            <TimePicker showNow={false} format="HH:mm:ss" />
                                        </Form.Item>
                                        <Form.Item
                                            name={[name, "intro_end_time"]}
                                            label="Intro End Time"
                                            dependencies={[["show_details", name, "intro_start_time"]]}
                                            rules={[
                                                ({ getFieldValue }) => ({
                                                    validator(_, value?: Dayjs | null) {
                                                        const start: Dayjs | null | undefined = getFieldValue([
                                                            "show_details",
                                                            name,
                                                            "intro_start_time",
                                                        ]);
                                                        if (!value || !start) {
                                                            return Promise.resolve();
                                                        }
                                                        if (value.isBefore(start)) {
                                                            return Promise.reject(
                                                                new Error("End time must be after start time!")
                                                            );
                                                        }
                                                        return Promise.resolve();
                                                    },
                                                }),
                                            ]}
                                        >
                                            <TimePicker showNow={false} format="HH:mm:ss" />
                                        </Form.Item>
                                        <Form.Item
                                            name={[name, "next_episode_time"]}
                                            label="Next Episode Time"
                                            tooltip="Time when the next episode prompt appears"
                                        >
                                            <TimePicker showNow={false} format="HH:mm:ss" />
                                        </Form.Item>
                                    </Space>
                                    <Form.Item
                                        name={[name, "file_path"]}
                                        label="Video File"
                                        valuePropName="file"
                                        rules={[{ required: true, message: "Please select a video file!" }]}
                                        getValueFromEvent={normFile}
                                    >
                                        <Upload
                                            listType="picture"
                                            accept=".mp4,.avi,.flv,.mkv,.mov,.wmv,.webm"
                                            maxCount={1}
                                            beforeUpload={() => false}
                                        >
                                            <Button type="primary" icon={<UploadOutlined />}>
                                                Select Video
                                            </Button>
                                        </Upload>
                                    </Form.Item>
                                </Card>
                            );
                        })}
                        <Form.Item>
                            <Button
                                type="dashed"
                                onClick={() => {
                                    const lastIndex = fields.length - 1;
                                    const lastSeason = form.getFieldValue(["show_details", lastIndex, "season"]) || 1;
                                    const lastEpisode = form.getFieldValue(["show_details", lastIndex, "episode"]) || 0;
                                    add({
                                        season: lastSeason,
                                        episode: lastEpisode + 1,
                                        skip_intro_display_message: "Skip Intro",
                                    });
                                }}
                                block
                                icon={<PlusOutlined />}
                            >
                                Add Episode
                            </Button>
                        </Form.Item>
                    </Space>
                )}
            </Form.List>

            {saving && (
                <Form.Item label={uploadStatusText || "Upload Progress"}>
                    <Progress
                        percent={uploadProgress}
                        status={uploadProgress < 100 ? "active" : "success"}
                    />
                </Form.Item>
            )}

            <Form.Item style={{ textAlign: "center" }}>
                <Button type="primary" htmlType="submit" loading={saving}>
                    {saving ? "Uploading..." : "Save"}
                </Button>
                <Link to={cancelTo} style={{ marginLeft: 8 }}>
                    <Button disabled={saving}>Cancel</Button>
                </Link>
            </Form.Item>
        </Form>
    );
};
