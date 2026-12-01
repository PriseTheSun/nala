import { useRef, useState } from "react";
import { Upload, Shuffle } from "lucide-react";
import {
  avatars,
  randomAvatar,
  suggestedAvatarGroup,
  type AvatarGroup,
} from "../lib/avatars";
import { prepareProfileImage } from "../lib/profile-image";
import { Avatar } from "./Avatar";
import { Button } from "./ui";
import { Tooltip } from "./Tooltip";

export function ProfilePictureEditor({
  name,
  value,
  onChange,
  disabled,
  onBusyChange,
}: {
  name: string;
  value?: string;
  onChange: (value: string) => void;
  disabled: boolean;
  onBusyChange: (value: boolean) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [group, setGroup] = useState<AvatarGroup | "all">(
    suggestedAvatarGroup(name) || "all",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(selected?: File) {
    if (!selected) return;
    setBusy(true);
    onBusyChange(true);
    setError("");
    try {
      onChange(await prepareProfileImage(selected));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      onBusyChange(false);
      if (file.current) file.current.value = "";
    }
  }
  return (
    <div className="profile-picture-editor">
      <div className="profile-picture-heading">
        <Avatar profile={{ name, avatar: value }} className="large" />
        <div>
          <h3>Sua imagem de perfil</h3>
          <p>Envie uma foto ou escolha uma das ilustrações.</p>
          <div className="profile-picture-actions">
            <Button
              type="button"
              variant="outline"
              disabled={disabled || busy}
              onClick={() => file.current?.click()}
            >
              <Upload size={16} />
              {busy ? "Preparando imagem…" : "Enviar foto"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={disabled || busy}
              onClick={() => onChange(randomAvatar(name))}
            >
              <Shuffle size={16} />
              Avatar aleatório
            </Button>
          </div>
          <small>
            JPG, PNG ou WebP · até 5 MB. A imagem será recortada ao centro.
          </small>
        </div>
      </div>
      <input
        type="file"
        ref={file}
        hidden
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => void upload(e.target.files?.[0])}
      />
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <fieldset className="avatar-library">
        <legend>Escolha um avatar</legend>
        <div
          className="avatar-filters"
          role="group"
          aria-label="Filtrar avatares"
        >
          {(
            [
              ["all", "Todos"],
              ["male", "Masculinos"],
              ["female", "Femininos"],
            ] as const
          ).map(([id, label]) => (
            <button
              type="button"
              key={id}
              aria-pressed={group === id}
              onClick={() => setGroup(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="avatar-grid">
          {avatars
            .filter((avatar) => group === "all" || group === avatar.group)
            .map((avatar) => (
              <Tooltip key={avatar.id} content={avatar.label}>
                <button
                  type="button"
                  disabled={disabled || busy}
                  className={value === avatar.id ? "selected" : ""}
                  aria-label={avatar.label}
                  aria-pressed={value === avatar.id}
                  onClick={() => onChange(avatar.id)}
                >
                  <img src={avatar.src} alt="" loading="lazy" />
                </button>
              </Tooltip>
            ))}
        </div>
        <p className="field-help">
          A sugestão inicial usa o primeiro nome quando reconhecido. Você pode
          escolher qualquer avatar.
        </p>
      </fieldset>
    </div>
  );
}
