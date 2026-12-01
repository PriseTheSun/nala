import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";
import { Tooltip } from "./Tooltip";
export function ConversationActions({
  title,
  favorite,
  disabled,
  onRename,
  onFavorite,
  onDelete,
}: {
  title: string;
  favorite: boolean;
  disabled: boolean;
  onRename: () => void;
  onFavorite: () => void;
  onDelete: () => void;
}) {
  return (
    <Dropdown.Root>
      <Tooltip content={`Opções de ${title}`}>
        <Dropdown.Trigger
          type="button"
          className="conversation-actions-trigger"
          aria-label={`Opções de ${title}`}
          disabled={disabled}
        >
          <MoreHorizontal size={18} />
        </Dropdown.Trigger>
      </Tooltip>
      <Dropdown.Portal>
        <Dropdown.Content
          className="conversation-menu"
          align="end"
          sideOffset={6}
        >
          <Dropdown.Item onSelect={onFavorite}>
            <Star size={16} fill={favorite ? "currentColor" : "none"} />
            {favorite ? "Remover dos favoritos" : "Favoritar"}
          </Dropdown.Item>
          <Dropdown.Item onSelect={onRename}>
            <Pencil size={16} />
            Renomear
          </Dropdown.Item>
          <Dropdown.Separator />
          <Dropdown.Item className="destructive" onSelect={onDelete}>
            <Trash2 size={16} />
            Excluir conversa
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
