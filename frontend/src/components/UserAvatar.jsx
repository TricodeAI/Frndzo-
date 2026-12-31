import { useState } from 'react';

export default function UserAvatar({
  src,
  name = 'User',
  size = 'md',
  rounded = 'full',
  online = null,
  className = '',
}) {
  const [failed, setFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
      ? 'w-14 h-14 text-base'
      : size === 'xl'
      ? 'w-20 h-20 text-xl'
      : 'w-10 h-10 text-xs';

  const radiusClass = rounded === '2xl' ? 'rounded-2xl' : 'rounded-full';
  const showImage = Boolean(src) && !failed;
  const initials = String(name || 'U').trim().slice(0, 2).toUpperCase();

  return (
    <div className={`relative shrink-0 ${sizeClass} ${className}`}>
      {showImage ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover ${radiusClass} ring-2 ring-purple-500/30 bg-[#1a1338]`}
        />
      ) : (
        <div
          className={`w-full h-full ${radiusClass} bg-gradient-to-br from-[#f43fa5] via-[#a855f7] to-[#38bdf8] flex items-center justify-center font-extrabold text-white ring-2 ring-purple-500/25 select-none`}
        >
          {initials}
        </div>
      )}
      {online !== null && (
        <span
          className={`absolute -right-0.5 -bottom-0.5 w-3 h-3 rounded-full ring-2 ring-[#120c27] ${
            online ? 'bg-emerald-400' : 'bg-slate-500'
          }`}
        />
      )}
    </div>
  );
}
