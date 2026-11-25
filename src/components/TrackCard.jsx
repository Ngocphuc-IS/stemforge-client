import CoverArt from "./CoverArt";
import LikeButton from "./LikeButton";

function Chip({ children }) {
  return <span className="rounded-sm border border-line px-2 py-0.5 text-xs text-graphite">{children}</span>;
}

// onLikeSettled: optional, called after a Like/Unlike on this card finished (lists that depend on likes refetch).
// onLikeSuccess(data, gone): optional, called when the request succeeded, also when this card was already unmounted.
export default function TrackCard({ track, showVisibility = false, onLikeSettled, onLikeSuccess }) {
  const authorName = track.artist?.username ?? "Unknown author";
  const avatar = track.artist?.avatarUrl ?? null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-sm border border-line bg-paper transition-colors hover:border-ink">
      {/* The whole card opens the track. The Like button sits above this link (z-20). */}
      <a
        href={`#/tracks/${track._id}`}
        aria-label={`Open ${track.title}`}
        className="absolute inset-0 z-10 rounded-sm focus-visible:outline-offset-[-3px]!"
      />

      <div className="relative">
        <CoverArt track={track} className="aspect-square w-full" />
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

      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug tracking-wide" title={track.title}>
          {track.title}
        </h3>

        <div className="flex items-center gap-2 text-sm text-graphite">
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
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Chip>{track.genre}</Chip>
          <Chip>{track.bpm} BPM</Chip>
          <Chip>{track.key}</Chip>
        </div>

        <div className="mt-auto flex items-center justify-between pt-1 text-xs text-graphite">
          <span>{track.stems.length} {track.stems.length === 1 ? "stem" : "stems"}</span>
          <span className="z-20">
            <LikeButton compact trackId={track._id} initialLiked={track.likedByMe} initialCount={track.likesCount} onMutationSettled={onLikeSettled} onMutationSuccess={onLikeSuccess} />
          </span>
        </div>
      </div>
    </article>
  );
}
