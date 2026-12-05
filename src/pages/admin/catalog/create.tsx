import React, { useCallback, useEffect, useState } from "react";
import { MainBlock } from "../../../components";
import { Form, message, notification, UploadFile } from "antd";
import { MoviesForm, TvShowForm } from "./forms";
import type { MovieFormValues, SelectOption } from "./forms/movies";
import type { EpisodeDetailFormItem, TvShowFormValues } from "./forms/tvShow";
import {
    CastController,
    CatalogController,
    GenresController,
    UpdateEpisodeRequest,
} from "../../../controllers";
import { useNavigate, useParams } from "react-router-dom";
import axios, { AxiosProgressEvent } from "axios";
import { Dayjs } from "dayjs";
import { env } from "../../../env";
import { resolveVType } from "./vtypes";
import { useAuth } from "../../../components/authentication/authProvider";

const catalogCtrl = new CatalogController();
const genreCtrl = new GenresController();
const castCtrl = new CastController();

const extractRawFile = (value?: UploadFile | File): File | null => {
    if (!value) return null;
    if (value instanceof File) return value;
    if ("originFileObj" in value && value.originFileObj instanceof File) {
        return value.originFileObj;
    }
    return null;
};

const formatTime = (time?: Dayjs | null): string => {
    return time ? time.format("HH:mm:ss") : "";
};

const buildEpisodeMetadataPatch = (ep: EpisodeDetailFormItem): UpdateEpisodeRequest | null => {
    const patch: UpdateEpisodeRequest = {};
    if (ep.skip_intro_display_message?.trim()) {
        patch.skip_intro_display_message = ep.skip_intro_display_message.trim();
    }
    const introStart = formatTime(ep.intro_start_time);
    const introEnd = formatTime(ep.intro_end_time);
    const nextEp = formatTime(ep.next_episode_time);
    if (introStart) patch.intro_start_time = introStart;
    if (introEnd) patch.intro_end_time = introEnd;
    if (nextEp) patch.next_episode_time = nextEp;

    return Object.keys(patch).length > 0 ? patch : null;
};

export const CatalogCreate: React.FC = () => {
    const { hasPrivilege } = useAuth();
    const canReadGenres = hasPrivilege("genres:read");
    const canReadCast = hasPrivilege("cast:read");
    const canUpdateCatalog = hasPrivilege("catalog:update");
    const [movieForm] = Form.useForm<MovieFormValues>();
    const [tvForm] = Form.useForm<TvShowFormValues>();
    const navigate = useNavigate();
    const { uuid, vtype } = useParams();
    const { type, singular } = resolveVType(vtype);
    const vtypeSlug = type === "tvshow" ? "tvshows" : "movies";

    const [loadingExisting, setLoadingExisting] = useState<boolean>(Boolean(uuid));
    const [uploading, setUploading] = useState<boolean>(false);
    const [uploadProgress, setUploadProgress] = useState<number>(0);
    const [uploadStatusText, setUploadStatusText] = useState<string>("");
    const [existingShowTitle, setExistingShowTitle] = useState<string>("");
    const [existingPosterUrl, setExistingPosterUrl] = useState<string | undefined>();
    const [genres, setGenres] = useState<SelectOption[]>([]);
    const [cast, setCast] = useState<SelectOption[]>([]);

    const onUploadProgress = (event: AxiosProgressEvent) => {
        if (event.total) {
            setUploadProgress(Math.round((event.loaded * 100) / event.total));
        }
    };

    const fetchExistingShow = useCallback(async () => {
        if (!uuid) return;
        setLoadingExisting(true);
        try {
            const response = await catalogCtrl.getCatalog(uuid);
            const item = response.data;
            setExistingShowTitle(item.title);
            setExistingPosterUrl(
                item.bg_image
                    ? `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}/videos/image/${item.bg_image}`
                    : undefined
            );

            // Suggest the next episode number based on the highest existing season/episode
            let nextSeason = 1;
            let nextEpisode = 1;
            if (item.seasons && item.seasons.length > 0) {
                const sortedSeasons = [...item.seasons].sort(
                    (a, b) => a.season_number - b.season_number
                );
                const latestSeason = sortedSeasons[sortedSeasons.length - 1];
                nextSeason = latestSeason.season_number;
                const maxEp = (latestSeason.episodes || []).reduce(
                    (max, ep) => Math.max(max, ep.episode_number),
                    0
                );
                nextEpisode = maxEp + 1;
            }

            tvForm.setFieldsValue({
                title: item.title,
                type: "tvshow",
                description: item.description || "",
                release_year: item.release_year,
                genre: item.genre || [],
                rating: item.rating,
                cast: item.cast || [],
                show_details: [
                    {
                        title: "",
                        season: nextSeason,
                        episode: nextEpisode,
                        skip_intro_display_message: "Skip Intro",
                        file_path: undefined as unknown as File,
                    },
                ],
            });
        } catch (error) {
            console.error("Error fetching catalog:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to load TV show details.");
        } finally {
            setLoadingExisting(false);
        }
    }, [uuid, tvForm]);

    const fetchGenres = useCallback(async () => {
        try {
            const { data } = await genreCtrl.listGenres();
            setGenres((Array.isArray(data) ? data : []).map((item) => ({
                label: item.genre,
                value: item.genre,
            })));
        } catch (error) {
            console.error("Failed to fetch genres:", error);
        }
    }, []);

    const fetchCast = useCallback(async () => {
        try {
            const { data } = await castCtrl.listCast();
            setCast((Array.isArray(data) ? data : []).map((item) => ({
                value: item.name,
                label: item.name,
            })));
        } catch (error) {
            console.error("Failed to fetch cast:", error);
        }
    }, []);

    useEffect(() => {
        if (uuid && type === "tvshow") {
            fetchExistingShow();
        }
    }, [uuid, type, fetchExistingShow]);

    useEffect(() => {
        if (canReadGenres) {
            fetchGenres();
        }
        if (canReadCast) {
            fetchCast();
        }
    }, [canReadGenres, canReadCast, fetchGenres, fetchCast]);

    const uploadSingleNewEpisode = async (
        showId: string,
        episode: EpisodeDetailFormItem,
        index: number,
        totalCount: number
    ) => {
        const rawFile = extractRawFile(episode.file_path);
        if (!rawFile) {
            throw new Error(`Missing video file for S${episode.season}E${episode.episode}`);
        }

        const formData = new FormData();
        formData.append("file", rawFile);
        formData.append(
            "metadata",
            JSON.stringify({
                season: episode.season,
                episode: episode.episode,
                title: episode.title.trim(),
            })
        );

        setUploadProgress(0);
        setUploadStatusText(
            `Uploading episode ${index + 1} of ${totalCount} (S${episode.season}E${episode.episode})...`
        );

        await catalogCtrl.addEpisode(showId, formData, onUploadProgress);

        const metadataPatch = buildEpisodeMetadataPatch(episode);
        if (metadataPatch && canUpdateCatalog) {
            await catalogCtrl.updateEpisode(
                showId,
                episode.season,
                episode.episode,
                metadataPatch
            );
        }
    };

    const handleMovieUpload = async (values: MovieFormValues) => {
        const videoFile = extractRawFile(values.file_path);
        if (!videoFile) {
            message.error("Please select a video file before uploading.");
            return;
        }

        const formData = new FormData();
        formData.append("type", "movie");
        formData.append("file", videoFile);

        const posterFile = extractRawFile(values.bg_image);
        if (posterFile) {
            formData.append("bg_image", posterFile);
        }

        formData.append(
            "values",
            JSON.stringify({
                title: values.title.trim(),
                release_year: values.release_year,
                genre: values.genre || [],
                rating: values.rating,
                cast: values.cast || [],
                description: values.description?.trim() || "",
            })
        );

        try {
            setUploading(true);
            setUploadProgress(0);
            const response = await catalogCtrl.uploadFile(formData, onUploadProgress);
            if (response.status === 201) {
                notification.success({
                    message: "Upload successful.",
                    description: `Movie "${values.title.trim()}" has been queued for processing.`,
                });
                navigate(`/dashboard/catalog/${vtypeSlug}`);
            }
        } catch (error) {
            console.error("Error during upload:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            notification.error({
                message: "Upload failed.",
                description: errorMsg || "An unexpected error occurred during the upload.",
            });
        } finally {
            setUploading(false);
        }
    };

    const handleTvShowUpload = async (values: TvShowFormValues) => {
        const episodes = values.show_details || [];
        if (episodes.length === 0) {
            message.error("Please add at least one episode before uploading.");
            return;
        }

        try {
            setUploading(true);
            setUploadProgress(0);

            if (uuid) {
                for (let i = 0; i < episodes.length; i++) {
                    await uploadSingleNewEpisode(uuid, episodes[i], i, episodes.length);
                }

                notification.success({
                    message: "Episodes uploaded.",
                    description: `${episodes.length} episode(s) queued for processing.`,
                });
                navigate(`/dashboard/catalog/${vtypeSlug}/view/${uuid}`);
                return;
            }

            // Create the show with the first episode via POST /v1/api/videos/upload
            const firstEpisode = episodes[0];
            const firstFile = extractRawFile(firstEpisode.file_path);
            if (!firstFile) {
                message.error("Please select a video file for the first episode.");
                return;
            }

            const firstFormData = new FormData();
            firstFormData.append("type", "tvshow");
            firstFormData.append("file", firstFile);

            const posterFile = extractRawFile(values.bg_image);
            if (posterFile) {
                firstFormData.append("bg_image", posterFile);
            }

            firstFormData.append(
                "metadata",
                JSON.stringify({
                    season: firstEpisode.season,
                    episode: firstEpisode.episode,
                    title: firstEpisode.title.trim(),
                })
            );

            const payloadValues: Record<string, unknown> = {
                title: values.title.trim(),
                release_year: values.release_year,
                genre: values.genre || [],
                rating: values.rating,
                cast: values.cast || [],
                description: values.description?.trim() || "",
                show_details: [
                    {
                        title: firstEpisode.title.trim(),
                        skip_intro_display_message: firstEpisode.skip_intro_display_message?.trim() || "",
                        intro_start_time: formatTime(firstEpisode.intro_start_time),
                        intro_end_time: formatTime(firstEpisode.intro_end_time),
                        next_episode_time: formatTime(firstEpisode.next_episode_time),
                    },
                ],
            };

            if (
                typeof values.default_next_episode_offset_seconds === "number" &&
                values.default_next_episode_offset_seconds >= 0
            ) {
                payloadValues.default_next_episode_offset_seconds =
                    values.default_next_episode_offset_seconds;
            }

            firstFormData.append("values", JSON.stringify(payloadValues));

            setUploadStatusText(
                episodes.length > 1
                    ? `Uploading episode 1 of ${episodes.length} (S${firstEpisode.season}E${firstEpisode.episode})...`
                    : `Uploading S${firstEpisode.season}E${firstEpisode.episode}...`
            );

            const createResponse = await catalogCtrl.uploadFile(firstFormData, onUploadProgress);
            const createdShowId = createResponse.data?.id;

            // Upload any additional episodes via PUT /v1/api/videos/{id}/new-episode
            if (createdShowId && episodes.length > 1) {
                for (let i = 1; i < episodes.length; i++) {
                    await uploadSingleNewEpisode(createdShowId, episodes[i], i, episodes.length);
                }
            }

            notification.success({
                message: "Upload successful.",
                description: `TV show "${values.title.trim()}" (${episodes.length} episode(s)) queued for processing.`,
            });
            navigate(
                createdShowId
                    ? `/dashboard/catalog/${vtypeSlug}/view/${createdShowId}`
                    : `/dashboard/catalog/${vtypeSlug}`
            );
        } catch (error) {
            console.error("Error during TV show upload:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : error instanceof Error
                    ? error.message
                    : undefined;
            notification.error({
                message: "Upload failed.",
                description: errorMsg || "An unexpected error occurred during the upload.",
            });
        } finally {
            setUploading(false);
            setUploadStatusText("");
        }
    };

    const pageTitle =
        type === "tvshow" && uuid
            ? existingShowTitle
                ? `Add Episode — ${existingShowTitle}`
                : "Add Episode"
            : `Add ${singular}`;

    return (
        <MainBlock title={pageTitle} showBreadcrumb={true} loading={loadingExisting}>
            {type === "movie" && (
                <MoviesForm
                    form={movieForm}
                    onCreate={handleMovieUpload}
                    saving={uploading}
                    uploadProgress={uploadProgress}
                    disabled={false}
                    genres={genres}
                    cast={cast}
                />
            )}
            {type === "tvshow" && (
                <TvShowForm
                    form={tvForm}
                    onCreate={handleTvShowUpload}
                    saving={uploading}
                    disabled={false}
                    isExistingShow={Boolean(uuid)}
                    existingShowUuid={uuid}
                    existingPosterUrl={existingPosterUrl}
                    uploadProgress={uploadProgress}
                    uploadStatusText={uploadStatusText}
                    genres={genres}
                    cast={cast}
                />
            )}
        </MainBlock>
    );
};
