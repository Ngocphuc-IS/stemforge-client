export default function TrackRoomStatus({ room }) {
  const connected = room.status === "connected";
  const label = connected ? "Live updates connected" : room.status === "auth-expired"
    ? "Live updates need a valid session" : ["connecting", "joining"].includes(room.status)
      ? "Connecting live updates…" : "Live updates offline — REST and mixer remain available";
  return (
    <div className="space-y-1 text-sm text-graphite" aria-live="polite" data-testid="track-room-status">
      <p>{label}</p>
      {connected && <p data-testid="room-connections">{room.listenersCount} {room.listenersCount === 1 ? "connection" : "connections"} in this Track room</p>}
      <p className="text-xs">Room connections include separate tabs; they do not measure audio playback.</p>
      {["offline", "error"].includes(room.status) && <button type="button" onClick={room.retry} className="underline">Reconnect live updates</button>}
    </div>
  );
}
