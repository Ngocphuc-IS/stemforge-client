import {useAuth} from "../auth/useAuth";
import {useRef} from "react";
import TrackMenu from "./menus/TrackMenu";
import { formatTime } from "../lib/visual";
import { publicName } from "../lib/publicName";
import CoverArt from "./CoverArt";
import LikeButton from "./LikeButton";

function CatalogActions({track,card,onEdit,onDelete,liked,count,busy,toggle,message}) {
  return <TrackMenu track={track} card={card} onEdit={onEdit} onDelete={onDelete} likeControl={{liked,count,busy,toggle,message}}/>;
}

function Chip({ children }) {
  return <span className="rounded-sm border border-line px-2 py-0.5 text-xs text-graphite">{children}</span>;
}

// onLikeSettled: optional, called after a Like/Unlike on this card finished (lists that depend on likes refetch).
// onLikeSuccess(data, gone): optional, called when the request succeeded, also when this card was already unmounted.
export default function TrackCard({ track, showVisibility = false, onLikeSettled, onLikeSuccess, catalog = false, onEdit, onDelete }) {
  const card=useRef(null);
  const {epoch}=useAuth();
  const authorName = publicName(track.artist);
  const duration = formatTime(Math.max(0,...track.stems.map(stem=>stem.duration??0)));
  const avatar = track.artist?.avatarUrl ?? null;
  const Author = track.artist?._id ? "a" : "div";

  return (
    <article ref={card} className={"track-card studio-card-reveal group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-paper transition-colors hover:border-ink" + (catalog ? " catalog-track-card" : "")}>
      {catalog ? <LikeButton key={epoch} trackId={track._id} initialLiked={track.likedByMe} initialCount={track.likesCount}
        onMutationSettled={onLikeSettled} onMutationSuccess={onLikeSuccess}
        renderControl={CatalogActions} controlProps={{track,card,onEdit,onDelete}}/>
        : <TrackMenu track={track} card={card} onEdit={onEdit} onDelete={onDelete}/>}
      {/* The whole card opens the track. The Like button sits above this link (z-20). */}
      <a
        href={`#/tracks/${track._id}`}
        aria-label={`Open ${track.title}`}
        className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-offset-[-3px]!"
      />

      <div className="relative overflow-hidden">
        <CoverArt track={track} className="track-card-cover aspect-square w-full" />
        <span aria-hidden="true" className="track-card-open pointer-events-none absolute right-2 bottom-2 z-[5] inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold">
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor"><path d="M5 3v10l8-5Z" /></svg>
          Open mixer
        </span>
        {showVisibility && typeof track.isPublic === "boolean" && (
          <span
            className={`pointer-events-none absolute left-2 top-2 z-[5] rounded-sm px-2 py-0.5 text-[11px] font-medium tracking-wide ${
              track.isPublic ? "bg-paper text-ink" : "bg-ochre text-white"
            }`}
          >
            {track.isPublic ? "Public" : "Private"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug wrap-anywhere sm:text-base" title={track.title}>
          {track.title}
        </h3>

        <Author href={track.artist?._id ? "#/users/" + track.artist._id : undefined} className={"flex min-w-0 items-center gap-2 text-xs text-graphite sm:text-sm " + (track.artist?._id ? "relative z-20 hover:underline" : "")}>
          {avatar ? (
            <img src={avatar} alt="" className="h-5 w-5 rounded-full object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-graphite text-[10px] font-bold text-paper"
            >
              {authorName[0]?.toUpperCase()}
            </span>
          )}
          <span className="truncate">{authorName}</span>
        </Author>

        <div className="flex flex-wrap gap-1.5">
          <Chip>{track.genre}</Chip>
          <Chip>{track.bpm} BPM</Chip>
          <Chip>{track.key}</Chip>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs font-medium text-graphite">
          <span>{track.stems.length} {track.stems.length === 1 ? "stem" : "stems"}</span>
          {catalog && <span className="catalog-duration tnum" aria-label={"Duration " + duration}>{duration}</span>}
          {!catalog && <span data-track-like className="z-20">
            <LikeButton compact trackId={track._id} initialLiked={track.likedByMe} initialCount={track.likesCount} onMutationSettled={onLikeSettled} onMutationSuccess={onLikeSuccess} />
          </span>}
        </div>
      </div>
    </article>
  );
}
