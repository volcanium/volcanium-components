import DocPage, { CodeBlock, PropsTable } from "../../components/DocPage";

export default function AiDockDoc() {
  return (
    <DocPage
      name="AiDock"
      description={"Chatbot flottant Volcanium IA (3.34.0, 3.35.0, 3.36.0), mode standard de l'IA dans les apps : bouton rond en bas à droite, panneau ancré (~400×600 px, plein écran sur téléphone) contenant le panel du hub en iframe. Invisible si l'IA n'est pas active ou si la personne l'a désactivé."}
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
          { name: "selectionAsk", type: "boolean", description: "Affiche aussi la bulle « Demander à l'IA » sur les sélections de texte (AiSelectionAsk). Défaut : false." },
          { name: "selectionAskLabel", type: "string", description: "Texte de la bulle de sélection. Défaut : label." },
          { name: "className", type: "string", description: "Classes du bouton flottant (ajustements simples)." },
          { name: "offset", type: "{ bottom?: string; right?: string }", description: "Décalage du bouton (et du panneau sur grand écran), ex. { bottom: \"4.5rem\" } au-dessus d'une barre d'onglets. Pose --vc-ai-dock-bottom / --vc-ai-dock-right (réglables en CSS). Défaut 1rem ; la zone sûre reste un plancher. (3.36.0)" },
          { name: "closeOnFill", type: "boolean", description: "Refermer le panneau après un remplissage par l'IA. Défaut : true sur mobile, false sinon. (3.36.0)" },
        ]}
      />
      <h2 className="text-2xl font-title text-main">Ouvrir le chatbot par programme : openAiAssistant (3.35.0)</h2>
      <p className="text-white/70 max-w-2xl">
        {"openAiAssistant({ prompt?, send?, newChat?, context? }) ouvre le panneau et pré-remplit le champ de saisie (postMessage volcanium-ia:prefill vers l'origine du hub), sans dépendance de rendu : il émet un évènement navigateur que AiDock écoute. Retourne true si un AiDock actif a pris la demande, false sinon (IA inactive, préférence désactivée, aucun dock monté) : jamais d'erreur, aucun effet. Sans send, la personne relit et complète ; avec send, la demande part tout de suite. context prime sur le contexte de la page (ex. brouillon en cours de rédaction) jusqu'à la fermeture du panneau, puis useCurrentAiContext reprend. Si l'iframe n'existe pas encore, elle est créée et le pré-remplissage part dès qu'elle a chargé."}
      </p>
      <CodeBlock
        code={`// Rédaction d'un mail : bouton « Demander à l'IA ce qu'elle pense de mon mail »
<Button onClick={() => {
  const ok = openAiAssistant({
    prompt: \`Que penses-tu de ce mail ?\\n\\n\${draft.body}\`,
    send: true,
    newChat: true,
    context: { app: "mail", kind: "draft", id: draft.id, title: draft.subject },
  });
  if (!ok) toast("L'assistant n'est pas disponible"); // IA inactive ou désactivée
}}>Demander à l'IA</Button>`}
      />
      <PropsTable
        rows={[
          { name: "prompt", type: "string", description: "Texte placé dans le champ de saisie (borné à 8000 caractères)." },
          { name: "send", type: "boolean", description: "Envoyer tout de suite. Défaut : false." },
          { name: "newChat", type: "boolean", description: "Commencer une nouvelle conversation." },
          { name: "context", type: "AiPageContext", description: "Élément regardé ; prime sur le contexte de la page tant que le panneau reste lié à la demande." },
        ]}
      />
      <h2 className="text-2xl font-title text-main">Surligner du texte et demander à l'IA : AiSelectionAsk (3.35.0)</h2>
      <p className="text-white/70 max-w-2xl">
        {"AiSelectionAsk ({ label }) est à monter une fois (ou via <AiDock selectionAsk />). Quand la personne sélectionne 3 à 4000 caractères de texte dans la page, une petite barre (role=toolbar, bouton labellisé) apparaît sous la sélection (au-dessus sur tactile, pour laisser le menu natif), toujours dans l'écran. Au clic : openAiAssistant({ prompt: « Sur ce texte : « … » », send: false }), la personne complète sa demande. Rien n'apparaît dans les champs de saisie modifiables, les zones contenteditable, les zones marquées data-vc-ai-ignore, le panneau du chatbot, ni si l'IA est inactive, désactivée, ou sans AiDock monté. La bulle disparaît à la perte de la sélection, à Échap et au défilement marqué."}
      </p>
      <CodeBlock
        code={`// Le plus simple
<AiDock {...labels} selectionAsk selectionAskLabel={t("ai.askSelection")} />

// Ou séparément (un AiDock doit être monté pour que le clic ait un effet)
<AiSelectionAsk label={t("ai.askSelection")} />

// Exclure une zone
<div data-vc-ai-ignore>…</div>`}
      />
      <PropsTable rows={[{ name: "label", type: "string", description: "Texte de la bulle et nom accessible du bouton (traduit par l'app)." }]} />
      <h2 className="text-2xl font-title text-main">Mobile, couches et focus (3.36.0)</h2>
      <p className="text-white/70 max-w-2xl">
        {"Sous 640 px (ou en paysage bas tactile) le panneau est plein écran : en-tête fixe, bouton fermer de 44 px, hauteur suivant visualViewport (le champ du hub reste visible avec le clavier virtuel), arrière-plan verrouillé, geste ou bouton retour = fermer, focus rendu à l'élément d'origine. Couches : Modal 50, popovers 999, FilePreviewModal / FullPageLoader 1000, AiDock 1100 (bouton et panneau, donc utilisable dans une modale de rédaction), notifications et toasts 1200. Le dock porte data-vc-ai-allow : les pièges de focus de Modal et FilePreviewModal l'incluent dans leur cycle de Tab, et Échap / Entrée venant du dock n'agissent pas sur la modale."}
      </p>
      <CodeBlock
        code={`:root { --vc-ai-dock-bottom: 4.5rem; } /* au-dessus d'une barre d'onglets */
// ou <AiDock offset={{ bottom: "4.5rem" }} />`}
      />
      <h2 className="text-2xl font-title text-main">Champs inscriptibles par l'IA : useAiTarget (3.36.0)</h2>
      <p className="text-white/70 max-w-2xl">
        {"useAiTarget({ id, label, getText, setText }) déclare un champ tant que le composant est monté (registerAiTarget(...) en impératif, retourne la fonction de désenregistrement). AiDock envoie au hub, avec le contexte, un instantané { type: \"volcanium-ia:context\", ctx, fields: [{ id, label, text }] } (3 champs au plus, texte tronqué à 4000 caractères, ré-envoi anti-rebond de 800 ms quand le texte change et que le panneau est ouvert ; jamais de champ type=password ni de champ non déclaré). Le hub répond { type: \"volcanium-ia:fill\", target, text, mode?: \"replace\" | \"append\" } (origine du hub ET fenêtre de l'iframe contrôlées, texte borné à 20000 caractères, id inconnu ignoré) : setText est appelé, puis l'évènement window volcanium-ia:filled ({ target }) est émis. Rien n'est jamais envoyé ni soumis. Sur mobile le panneau se referme après le remplissage (closeOnFill)."}
      </p>
      <CodeBlock
        code={`// Rédaction d'un mail
useAiTarget({
  id: "mail-compose-body", label: "Corps du message",
  getText: () => body,
  setText: (text, mode) => setBody((b) => (mode === "append" ? b + text : text)),
});`}
      />
      <PropsTable
        rows={[
          { name: "id", type: "string", description: "Identifiant stable (mail-compose-body, chat-input)." },
          { name: "label", type: "string", description: "Nom lisible du champ, montré à l'IA." },
          { name: "getText", type: "() => string", description: "Texte actuel." },
          { name: "setText", type: "(text: string, mode: \"replace\" | \"append\") => void", description: "Écrit dans le champ ; l'app décide du focus." },
          { name: "type", type: "string", description: "\"password\" : jamais enregistré (facultatif)." },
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
