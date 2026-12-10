import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import UndoToast, { useUndoToast } from "./UndoToast";
import Button from "./Button";

const meta = { title: "UI/UndoToast", component: UndoToast, tags: ["autodocs"] } satisfies Meta<typeof UndoToast>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Static: Story = {
  args: { message: "1 tâche déplacée : lundi 14 déc.", onUndo: () => undefined, onClose: () => undefined },
  render: (args) => (
    <div className="p-10 bg-vc-back min-h-40 text-vc-text">
      <UndoToast {...args} />
    </div>
  ),
};

function Demo() {
  const { show, element } = useUndoToast();
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className="p-10 bg-vc-back min-h-80 text-vc-text flex flex-col gap-4">
      <div className="flex gap-2">
        <Button onClick={() => {
          const name = `Relancer le fournisseur ${done.length + 1}`;
          setDone((d) => [...d, name]);
          show({ message: `« ${name} » terminée`, undo: () => setDone((d) => d.filter((x) => x !== name)) });
        }}>Terminer une tâche</Button>
      </div>
      <ul className="text-sm text-vc-text/70">{done.map((d) => <li key={d}>{d}</li>)}</ul>
      {element}
    </div>
  );
}

export const WithHook: Story = {
  args: { message: "", onUndo: () => undefined, onClose: () => undefined },
  render: () => <Demo />,
};
