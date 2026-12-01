import { useState } from "react";
import { avatarSource } from "../lib/avatars";

export function Avatar({ profile, className = "" }: { profile: { name: string; avatar?: string }; className?: string }) {
  const src = avatarSource(profile);
  const [failed, setFailed] = useState<string>();
  return (
    <span className={`profile-avatar ${className}`}>
      {src && failed !== src ? <img src={src} alt={`Perfil de ${profile.name}`} onError={() => setFailed(src)} /> : profile.name.slice(0, 2).toUpperCase()}
    </span>
  );
}
