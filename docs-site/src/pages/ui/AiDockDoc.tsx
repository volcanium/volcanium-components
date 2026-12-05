import DocPage, { CodeBlock, PropsTable } from "../../components/DocPage";

export default function AiDockDoc() {
  return (
    <DocPage
      name="AiDock"
      description={"Chatbot flottant Volcanium IA (3.34.0), mode standard de l'IA dans les apps : bouton rond en bas à droite, panneau ancré (~400×600 px, plein écran sur téléphone) contenant le panel du hub en iframe. Invisible si l'IA n'est pas active ou si la personne l'a désactivé."}
    >
      <CodeBlock
        code={`// Mise en page connectée, une seule fois
<AiProvider orgApps={orgApps} appUrl={iaUrl} compteUrl={compteUrl}>
  <AiDock
    label={t("ai.ask")} title={t("ai.title")} closeLabel={t("ai.close")}
    openHubLabel={t("ai.openHub")} failedLabel={t("ai.failed")}
    changedLabel={t("ai.changed")} reloadLabel={t("ai.reload")}
    onChanged={() => queryClient.invalidateQueries()}
  />
</AiProvider>

// Dans chaque écran : ce que la personne regarde
useAiPageContext({ app: "mail", kind: "message", id: message.id, title: message.subject });`}
      />
      <PropsTable
        rows={[
          { name: "label", type: "string", description: "Nom accessible du bouton flottant (traduit par l'app)." },
          { name: "title", type: "string", description: "Titre du panneau." },
          { name: "closeLabel", type: "string", description: "Libellé du bouton de fermeture." },
          { name: "openHubLabel", type: "string", description: "Libellé du lien « Ouvrir dans Volcanium IA » (nouvel onglet)." },
          { name: "failedLabel", type: "string", description: "Message quand l'iframe ne charge pas en 15 s (refus frame-ancestors, hub injoignable)." },
          { name: "frameTitle", type: "string", description: "Titre accessible de l'iframe. Défaut : title." },
          { name: "changedLabel / reloadLabel", type: "string", description: "Carte « L'IA a modifié des données. [Actualiser] » (recharge la page), affichée seulement sans onChanged et si les deux sont fournis." },
          { name: "onChanged", type: "(e: { app: string; tool: string }) => void", description: "Un outil d'écriture du hub vient de réussir : relire les données depuis l'API de l'app. Remplace la carte." },
          { name: "className", type: "string", description: "Classes du bouton flottant (ajustements simples)." },
        ]}
      />
      <h2 className="text-2xl font-title text-main">Préférence personnelle</h2>
      <p className="text-white/70 max-w-2xl">
        {"Le dock lit GET {compteUrl}/user/preferences/ai-assistant -> { enabled: boolean } (cookies inclus). Il reste caché tant que la réponse n'est pas arrivée ; enabled:false le masque ; une erreur réseau ou un 401 vaut « activé ». Le dernier état est gardé en sessionStorage. useAiAssistantPreference() renvoie { enabled, loading }. L'adresse de Compte vient de AiProvider (compteUrl), à défaut de PresenceProvider."}
      </p>
      <h2 className="text-2xl font-title text-main">AiLauncher</h2>
      <p className="text-white/70 max-w-2xl">
        {"AiLauncher (bouton qui ouvre le hub dans un onglet) reste exporté pour un usage ponctuel dans une page précise, mais le chatbot flottant est le mode standard."}
      </p>
    </DocPage>
  );
}
