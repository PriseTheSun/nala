export type AvatarGroup = "male" | "female";
export const avatars = (["male", "female"] as const).flatMap((group) =>
  Array.from({ length: 10 }, (_, index) => ({
    id: `${group}-${String(index + 1).padStart(2, "0")}`,
    group,
    src: `/avatars/${group}-${String(index + 1).padStart(2, "0")}.png`,
    label: `Avatar ${group === "male" ? "masculino" : "feminino"} ${index + 1}`,
  })),
);
const maleNames = new Set("aaron abel adriano afonso alan alberto alexandre alfredo andre antonio arthur augusto benicio benjamin bernardo breno bruno caio carlos cesar christian claudio daniel davi david diego diogo eduardo elias emanuel enzo eric erick erik estevao fabio felipe fernando francisco frederico gabriel gael guilherme gustavo heitor henrique hugo igor isaac israel ivan joao joaquim jonas jorge jose julio kaique leonardo levi liam lorenzo lucas luciano luiz luis manuel marcelo marcio marcos mario mateus matheus miguel murilo nathan nicolas otavio paulo pedro rafael raul renan renato ricardo roberto rodrigo samuel sergio theo thiago tiago tomas valter victor vinicius vitor wallace wesley william yuri".split(" "));
const femaleNames = new Set("adriana agatha alana alessandra alice aline amanda ana antonella antonia beatriz bernadete bianca bruna camila carla carolina catarina cecilia clara clarice claudia cristiane daniela debora eduarda elena elisa elisabeth eloah eloisa emanuela emilia erica erika estela eva fabiana fatima fernanda flavia francisca gabriela giovanna helena heloisa iris isabel isabela isabella isadora jessica joana julia juliana lais lara larissa laura lavinia leticia lia livia lorena luana lucia luiza luma luna madalena maite manuela marcela marcia maria mariana marina marisa marlene marta melissa milena mirela monica natalia nicole olivia patricia paula pietra rafaela raissa rebeca regina renata rosa roberta rosana sabrina sandra sara sarah silvia sofia sophia sueli taina talita tatiana teresa valentina vanessa vera vitoria viviane yasmin".split(" "));
export function suggestedAvatarGroup(name: string): AvatarGroup | undefined {
  const first = name.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[\s-]+/)[0];
  if (maleNames.has(first)) return "male";
  if (femaleNames.has(first)) return "female";
  // Names are ambiguous. This is a visual suggestion, never a gender profile.
  return undefined;
}
export function randomAvatar(name: string, random = Math.random): string {
  const group = suggestedAvatarGroup(name);
  const choices = avatars.filter((avatar) => !group || avatar.group === group);
  return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))].id;
}
export function avatarSource(profile: { avatar?: string; name: string }) {
  if (profile.avatar?.startsWith("data:image/")) return profile.avatar;
  return avatars.find((item) => item.id === profile.avatar)?.src;
}
