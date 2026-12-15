import React, { useCallback, useEffect, useMemo, useState } from "react";
import { VideoCard, HeroCard, VideoCardProps } from "../../../components/video/videoCard";
import {
    CatalogController,
    CatalogItem,
    ContinueWatchingItem,
    Genre,
    GenresController,
    WatchProgressController,
} from "../../../controllers";
import { useParams } from "react-router-dom";
import { message, Spin } from "antd";
import { formatTimestamp, getActiveViewerId, getProgressPercent } from "../../../utils/viewer";

const catalogCtrl = new CatalogController();
const genreCtrl = new GenresController();
const watchProgressCtrl = new WatchProgressController();

export const Movies: React.FC = () => {
    const { type } = useParams();
    const [videos, setVideos] = useState<CatalogItem[]>([]);
    const [mainGenres, setMainGenres] = useState<Genre[]>([]);
    const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        setLoading(true);
        const viewerId = getActiveViewerId();

        const catalogPromise = catalogCtrl
            .listVideosByType(type || "movie")
            .then((res) => (Array.isArray(res.data?.data) ? res.data.data : []))
            .catch(() => []);

        const mainGenresPromise = genreCtrl
            .listGenres({ main: true })
            .then((res) => (Array.isArray(res.data) ? res.data : []))
            .catch(() => []);

        const continuePromise = viewerId
            ? watchProgressCtrl
                .getContinueWatching(viewerId, 20)
                .then((res) => (Array.isArray(res.data) ? res.data : []))
                .catch(() => [])
            : Promise.resolve<ContinueWatchingItem[]>([]);

        Promise.all([catalogPromise, mainGenresPromise, continuePromise])
            .then(([catalogItems, genreItems, cwItems]) => {
                if (!active) return;
                setVideos(catalogItems);
                setMainGenres(genreItems);
                setContinueWatching(cwItems);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [type]);

    const handleRemoveContinueWatching = useCallback(async (card: VideoCardProps) => {
        const viewerId = getActiveViewerId();
        if (!viewerId) return;

        const previous = continueWatching;
        setContinueWatching((prev) => prev.filter((item) => item.catalog_item_id !== card.uuid));

        try {
            await watchProgressCtrl.deleteProgress(viewerId, card.uuid);
        } catch (error) {
            console.error("Failed to remove from Continue Watching:", error);
            setContinueWatching(previous);
            message.error("Could not remove item from Continue Watching");
        }
    }, [continueWatching]);

    const continueWatchingCards: VideoCardProps[] = useMemo(() => {
        const filtered = type
            ? continueWatching.filter((item) => item.type === type)
            : continueWatching;

        return filtered.map((item) => {
            const isEpisode = item.type === "tvshow" && item.season_number > 0 && item.episode_number > 0;
            const linkTo = isEpisode
                ? `/web/play/${item.catalog_item_id}/season/${item.season_number}/episode/${item.episode_number}`
                : `/web/play/${item.catalog_item_id}`;
            const timeLabel = formatTimestamp(item.position_seconds);
            const subtitle = isEpisode
                ? `S${item.season_number} E${item.episode_number} · ${timeLabel}`
                : timeLabel;

            return {
                uuid: item.catalog_item_id,
                title: item.title,
                bg_image: item.bg_image,
                type: item.type,
                linkTo,
                subtitle,
                progressPercent: getProgressPercent(item.position_seconds, item.duration_seconds),
            };
        });
    }, [continueWatching, type]);

    const featured = useMemo(() => {
        if (videos.length === 0) return null;
        return videos[Math.floor(Math.random() * Math.min(videos.length, 5))];
    }, [videos]);

    const recentlyAdded = useMemo(() => videos.slice(0, 10), [videos]);
    const trending = useMemo(
        () => [...videos].sort(() => Math.random() - 0.5).slice(0, 10),
        [videos]
    );

    const mainGenreRows = useMemo(() => {
        return mainGenres
            .map((g) => {
                const target = g.genre.trim().toLowerCase();
                const matching = videos.filter((video) =>
                    video.genre?.some((vg) => vg.trim().toLowerCase() === target)
                );
                return {
                    id: g.id || g.uuid || g.genre,
                    genre: g.genre,
                    videos: matching,
                };
            })
            .filter((row) => row.videos.length > 0);
    }, [mainGenres, videos]);

    if (loading) {
        return (
            <div className="stream-loading">
                <Spin size="large" />
            </div>
        );
    }

    if (videos.length === 0 && continueWatchingCards.length === 0) {
        return (
            <div className="stream-empty">
                <div className="stream-empty-icon">🎬</div>
                <h2>Nothing here yet</h2>
                <p>Check back later for new content</p>
            </div>
        );
    }

    return (
        <div className="stream-catalog">
            {featured && <HeroCard video={featured} />}
            <div className="stream-catalog-rows">
                {continueWatchingCards.length > 0 && (
                    <VideoCard
                        videos={continueWatchingCards}
                        title="Continue Watching"
                        onRemove={handleRemoveContinueWatching}
                    />
                )}
                {recentlyAdded.length > 0 && (
                    <VideoCard videos={recentlyAdded} title="Recently Added" />
                )}
                {videos.length > 5 && (
                    <VideoCard videos={trending} title="Trending Now" />
                )}
                {mainGenreRows.map((row) => (
                    <VideoCard key={row.id} videos={row.videos} title={row.genre} />
                ))}
                {videos.length > 0 && (
                    <VideoCard videos={videos} title={type === "tvshow" ? "All TV Shows" : "All Movies"} />
                )}
            </div>
        </div>
    );
};
