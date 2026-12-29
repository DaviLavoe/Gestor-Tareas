import { Avatar } from '../../../shared/components/Avatar';
import type { PresenceUser } from '../types/board.types';

interface PresenceAvatarsProps {
  users: PresenceUser[];
}

export function PresenceAvatars({ users }: PresenceAvatarsProps) {
  if (users.length === 0) return null;
  const visible = users.slice(0, 4);
  const extra = users.length - visible.length;

  return (
    <div className="flex items-center gap-2" title={`${users.length} en línea ahora`}>
      <div className="flex items-center -space-x-2">
        {visible.map((u) => (
          <div key={u.id} className="relative">
            <Avatar
              name={u.name}
              color={u.avatarColor}
              avatarUrl={u.avatarUrl}
              size="md"
              title={`${u.name} (en línea)`}
            />
            <span className="h-2 w-2 rounded-full bg-[#10B981] ring-2 ring-white absolute bottom-0 right-0" />
          </div>
        ))}
        {extra > 0 ? (
          <span className="h-8 w-8 rounded-full bg-[#F1F0EC] border border-[#E6E4DF] ring-2 ring-white flex items-center justify-center text-[11px] font-semibold text-[#64635E]">
            +{extra}
          </span>
        ) : null}
      </div>
      <span className="text-[11px] text-[#64635E] hidden xl:inline tabular-nums">
        {users.length} en vivo
      </span>
    </div>
  );
}
