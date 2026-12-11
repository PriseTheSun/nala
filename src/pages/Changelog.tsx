import releases from "../data/releases.json";
import { Badge, PageHeading, Panel } from "../components/ui";
export function Changelog() {
  return <div className="changelog-page financial-page">
    <PageHeading title="Changelog e versão do app" description="Acompanhe o que mudou na Nala." action={<Badge tone="green">Versão {releases[0].version}</Badge>} />
    {releases.map((release, index) => <Panel key={release.version} title={`Versão ${release.version}`} description={new Date(release.date + "T12:00:00").toLocaleDateString("pt-BR")} action={index === 0 ? <Badge tone="green">Atual</Badge> : undefined}>
      <ul className="release-changes">{release.changes.map(change => <li key={change}>{change}</li>)}</ul>
    </Panel>)}
  </div>;
}
