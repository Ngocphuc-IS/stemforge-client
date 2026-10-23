export default function TrackCard({ track, onSelect }) {
  const authorName = track.artist?.username ?? "Unknown author";
  const avatar = track.artist?.avatarUrl ?? null;

  return (
    <article
      onClick={() => onSelect?.(track._id)}
      className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
    >
      <div className="aspect-square bg-gradient-to-br from-indigo-500 to-fuchsia-500">
        {track.coverImageUrl ? (
          <img src={track.coverImageUrl} alt={`Cover of ${track.title}`} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-4xl text-white/80">♪</div>
        )}
      </div>
      <div className="space-y-2 p-3">
        <h3 className="truncate font-semibold text-slate-900" title={track.title}>{track.title}</h3>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          {avatar ? (
            <img src={avatar} alt="" className="h-5 w-5 rounded-full object-cover" />
          ) : (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-300 text-[10px] text-white">
              {authorName[0]?.toUpperCase()}
            </span>
          )}
          <span className="truncate">{authorName}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
          <span>{track.genre}</span>
          <span>{track.bpm} BPM</span>
          <span>{track.key}</span>
          <span>{track.stems.length} stems</span>
          <span className="ml-auto">♥ {track.likesCount}</span>
        </div>
      </div>
    </article>
  );
}
