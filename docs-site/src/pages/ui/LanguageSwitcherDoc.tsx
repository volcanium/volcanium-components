import DocPage, { Example, PropsTable } from "../../components/DocPage";
import { LanguageSwitcher } from "@lib";

export default function LanguageSwitcherDoc() {
  return (
    <DocPage name="LanguageSwitcher" description={"Sélecteur de langue (français, anglais, espagnol), pendant de ThemeToggle. Le choix est mémorisé sous volcanium-lang et partagé par toutes les applications Volcanium ; tant que la personne n'a rien choisi, c'est la langue de son navigateur qui s'applique (français à défaut). Désactivable avec languageStorage={false} sur le fournisseur."}>
      <Example title={"Exemple de base"} code={`<LanguageSwitcher />`}>
        <LanguageSwitcher />
      </Example>
      <Example title={"Brancher les textes de l'application"} code={`<LanguageSwitcher onChange={(lang) => setLocale(lang)} />`}>
        <LanguageSwitcher onChange={() => {}} />
      </Example>
      <PropsTable rows={[
        { name: "className", type: "string", description: "Classes supplémentaires." },
        { name: "languages", type: "readonly SupportedLanguage[]", description: "Langues proposées (par défaut fr, en, es)." },
        { name: "onChange", type: "(language) => void", description: "Appelé après la mise à jour du fournisseur, pour changer les textes propres à l'application." },
      ]} />
    </DocPage>
  );
}
