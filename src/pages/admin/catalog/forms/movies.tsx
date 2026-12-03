import React, { useState } from "react";
import { Button, Form, FormInstance, Input, InputNumber, message, Progress, Select, Upload, UploadFile, UploadProps } from "antd";
import { PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";

export interface SelectOption {
    label: string;
    value: string;
}

export interface MovieFormValues {
    title: string;
    type: "movie";
    release_year: number;
    genre: string[];
    rating: number;
    cast?: string[];
    description?: string;
    bg_image?: UploadFile | File;
    file_path: UploadFile | File;
}

interface MovieFormProps {
    form: FormInstance<MovieFormValues>;
    onCreate: (values: MovieFormValues) => void;
    saving: boolean;
    disabled: boolean;
    uploadProgress?: number;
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

export const MoviesForm: React.FC<MovieFormProps> = ({
    form,
    onCreate,
    saving,
    disabled,
    uploadProgress = 0,
    genres,
    cast,
}) => {
    const [imageUrl, setImageUrl] = useState<string>();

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

    return (
        <Form<MovieFormValues>
            form={form}
            layout="vertical"
            name="movieForm"
            onFinish={onCreate}
            initialValues={{
                type: "movie",
                rating: 5,
                release_year: new Date().getFullYear(),
            }}
            disabled={disabled || saving}
        >
            <Form.Item
                name="title"
                label="Title"
                rules={[{ required: true, whitespace: true, message: "Please input the title!" }]}
            >
                <Input placeholder="Enter the movie title" autoComplete="off" />
            </Form.Item>
            <Form.Item name="type" label="Type" hidden>
                <Input />
            </Form.Item>
            <Form.Item
                name="release_year"
                label="Release Year"
                rules={[{ required: true, message: "Please select the release year!" }]}
            >
                <Select
                    placeholder="Select release year"
                    showSearch
                    optionFilterProp="label"
                    options={yearOptions}
                    allowClear
                />
            </Form.Item>
            <Form.Item
                name="genre"
                label="Genre"
                rules={[{ required: true, message: "Please select at least one genre!" }]}
            >
                <Select
                    mode="multiple"
                    placeholder="Select genre"
                    options={genres}
                    allowClear
                />
            </Form.Item>
            <Form.Item
                name="rating"
                label="Rating"
                rules={[
                    { required: true, message: "Please input the rating!" },
                    { type: "number", min: 0, max: 10, message: "Rating must be between 0 and 10" },
                ]}
            >
                <InputNumber
                    min={0}
                    max={10}
                    step={0.1}
                    style={{ width: "100%" }}
                    placeholder="Enter rating (0.0 - 10.0)"
                />
            </Form.Item>
            <Form.Item name="cast" label="Cast">
                <Select
                    mode="tags"
                    placeholder="Select cast"
                    options={cast}
                    allowClear
                />
            </Form.Item>
            <Form.Item
                name="description"
                label="Description"
                rules={[{ max: 500, message: "Description cannot exceed 500 characters" }]}
            >
                <Input.TextArea
                    rows={4}
                    placeholder="Enter the movie description"
                    showCount
                    maxLength={500}
                />
            </Form.Item>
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
            <Form.Item
                name="file_path"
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
            {saving && (
                <Form.Item label="Upload Progress">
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
                <Link to="/dashboard/catalog/movies" style={{ marginLeft: 8 }}>
                    <Button disabled={saving}>Cancel</Button>
                </Link>
            </Form.Item>
        </Form>
    );
};
